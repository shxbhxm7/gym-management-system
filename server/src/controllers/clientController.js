const pool = require("../config/db");
const transaction = require("../utils/transaction");
const HttpError = require("../utils/errors");

// ==========================================
// GET /api/clients
// Get all clients for this gym
// Supports: search, status filter, pagination
// ==========================================
const getClients = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const { search = "", status = "all", page = 1, limit = 10 } = req.query;

    const offset = (page - 1) * limit;

    // Page clients first. TiDB rejects correlated subqueries in JOIN conditions.
    let source = `FROM clients c
      LEFT JOIN client_contacts cc ON cc.client_id = c.id
      WHERE c.gym_id = ?`;
    const params = [gymId];
    if (search) {
      source += " AND (c.name LIKE ? OR c.email LIKE ? OR cc.phone LIKE ?)";
      params.push(...Array(3).fill(`%${search}%`));
    }
    if (status !== "all") {
      source += " AND c.is_active = ?";
      params.push(status === "active" ? 1 : 0);
    }

    const [[{ total }]] = await pool.query("SELECT COUNT(*) AS total " + source, params);
    const [pageRows] = await pool.query(
      `SELECT c.id, c.name, c.email, c.is_active, c.created_at, cc.phone,
              c.password_hash IS NULL AS pending_invite
       ${source} ORDER BY c.created_at DESC, c.id DESC LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset],
    );

    // Rank only this page's memberships. Prefer current, then upcoming, then expired.
    const periods = new Map();
    if (pageRows.length) {
      const [rows] = await pool.query(
        `SELECT ranked.client_id, ranked.id AS period, ranked.end_date AS subscription_end_date,
                mp.name AS plan_name,
                CASE WHEN h.subscription_id IS NOT NULL THEN 'frozen'
                     WHEN ranked.end_date < CURDATE() THEN 'expired'
                     WHEN ranked.start_date > CURDATE() THEN 'upcoming'
                     ELSE 'active' END AS subscription_status
         FROM (
           SELECT s.*, ROW_NUMBER() OVER (
             PARTITION BY s.client_id ORDER BY
               CASE WHEN CURDATE() BETWEEN s.start_date AND s.end_date THEN 0
                    WHEN s.start_date > CURDATE() THEN 1 ELSE 2 END,
               s.end_date DESC, s.id DESC
           ) AS position_in_history
           FROM subscriptions s WHERE s.client_id IN (?) AND s.status = 'active'
         ) ranked
         JOIN membership_plans mp ON mp.id = ranked.plan_id AND mp.gym_id = ?
         LEFT JOIN holds h ON h.subscription_id = ranked.id
         WHERE ranked.position_in_history = 1`,
        [pageRows.map(row => row.id), gymId],
      );
      for (const { client_id, ...details } of rows) periods.set(client_id, details);
    }
    const clients = pageRows.map(row => ({
      ...row,
      ...(periods.get(row.id) || {
        period: null, subscription_status: null, subscription_end_date: null, plan_name: null,
      }),
    }));

    res.json({
      success: true,
      data: clients,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET /api/clients/:id
// Get single client with subscription history
// ==========================================
const getClient = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const clientId = req.params.id;

    // Get client — must belong to this gym
    const [clients] = await pool.query(
      `SELECT id, name, email, is_active, created_at
       FROM clients
       WHERE id = ? AND gym_id = ?`,
      [clientId, gymId],
    );

    if (clients.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Client not found.",
      });
    }

    // Get subscription history
    const [subscriptions] = await pool.query(
      `SELECT
        s.id,
        s.start_date,
        s.end_date,
        s.status,
        mp.name as plan_name,
        mp.price,
        mp.duration_in_months
       FROM subscriptions s
       JOIN membership_plans mp ON s.plan_id = mp.id
       WHERE s.client_id = ?
       ORDER BY s.created_at DESC`,
      [clientId],
    );

    res.json({
      success: true,
      data: {
        ...clients[0],
        subscriptions,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// PUT /api/clients/:id
// Update client name or active status
// ==========================================
async function changeClient(actor, clientId, { name, is_active }) {
  const gymId=actor.gym_id;
  await transaction(async db => {
    const [rows] = await db.query("SELECT id, name FROM clients WHERE id = ? AND gym_id = ? FOR UPDATE", [clientId, gymId]);
    if (!rows.length) throw new HttpError(404, "Client not found.");
    await db.query("UPDATE clients SET name = ?, is_active = ? WHERE id = ? AND gym_id = ?",
      [name ?? rows[0].name, is_active, clientId, gymId]);
    await require("../services/desk").record(db,actor,(Number(is_active)?"Updated ":"Deactivated ")+rows[0].name);
    if (Number(is_active) === 0) {
      await db.query("UPDATE subscriptions SET status = 'cancelled' WHERE client_id = ? AND status = 'active'", [clientId]);
      await db.query("DELETE FROM auth_sessions WHERE gym_id = ? AND role = 'client' AND user_id = ?", [gymId, clientId]);
      await db.query("DELETE FROM recovery WHERE gym_id=? AND role='client' AND user_id=?",[gymId,clientId]);
      await db.query("UPDATE invite_tokens SET used = 1 WHERE client_id = ?", [clientId]);
    }
  });
}

const updateClient = async (req, res) => {
  await changeClient(req.user, req.params.id, req.body);
  res.json({ success: true, message: "Client updated successfully." });
};

const deleteClient = async (req, res) => {
  await changeClient(req.user, req.params.id, { is_active: 0 });
  res.json({ success: true, message: "Client deactivated successfully." });
};

module.exports = {
  getClients,
  getClient,
  updateClient,
  deleteClient,
};
