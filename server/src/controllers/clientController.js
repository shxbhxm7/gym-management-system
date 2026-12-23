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

    // Build query dynamically based on filters
    let query = `
      SELECT
        c.id,
        c.name,
        c.email,
        c.is_active,
        c.created_at,cc.phone, c.password_hash IS NULL AS pending_invite, s.id AS period,
        CASE WHEN EXISTS(SELECT 1 FROM holds WHERE subscription_id=s.id) THEN 'frozen' WHEN s.end_date < CURDATE() THEN 'expired' WHEN s.start_date > CURDATE() THEN 'upcoming' ELSE s.status END as subscription_status,
        s.end_date as subscription_end_date,
        mp.name as plan_name
      FROM clients c
      LEFT JOIN client_contacts cc ON cc.client_id=c.id LEFT JOIN subscriptions s ON s.id = (
        SELECT s2.id FROM subscriptions s2 WHERE s2.client_id = c.id AND s2.status = 'active'
        ORDER BY CASE
          WHEN s2.start_date <= CURDATE() AND s2.end_date >= CURDATE() THEN 0
          WHEN s2.start_date > CURDATE() THEN 1 ELSE 2 END,
          s2.end_date DESC, s2.id DESC LIMIT 1)
      LEFT JOIN membership_plans mp ON s.plan_id = mp.id
      WHERE c.gym_id = ?
    `;

    const params = [gymId];

    // Add search filter
    if (search) {
      query += ` AND (c.name LIKE ? OR c.email LIKE ? OR cc.phone LIKE ?)`;
      params.push(`%${search}%`,`%${search}%`, `%${search}%`);
    }

    // Add status filter
    if (status === "active") {
      query += ` AND c.is_active = 1`;
    } else if (status === "inactive") {
      query += ` AND c.is_active = 0`;
    }

    // Count total for pagination
    const countQuery = `SELECT COUNT(*) as total FROM (${query}) as counted`;
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    // Add pagination
    query += ` ORDER BY c.created_at DESC,c.id DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const [clients] = await pool.query(query, params);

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
