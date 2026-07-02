const pool = require("../config/db");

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
        c.created_at,
        s.status as subscription_status,
        s.end_date as subscription_end_date,
        mp.name as plan_name
      FROM clients c
      LEFT JOIN subscriptions s ON c.id = s.client_id 
        AND s.status = 'active'
      LEFT JOIN membership_plans mp ON s.plan_id = mp.id
      WHERE c.gym_id = ?
    `;

    const params = [gymId];

    // Add search filter
    if (search) {
      query += ` AND (c.name LIKE ? OR c.email LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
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
    query += ` ORDER BY c.created_at DESC LIMIT ? OFFSET ?`;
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
const updateClient = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const clientId = req.params.id;
    const { name, is_active } = req.body;

    // Verify client belongs to this gym
    const [existing] = await pool.query(
      "SELECT id FROM clients WHERE id = ? AND gym_id = ?",
      [clientId, gymId],
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Client not found.",
      });
    }

    await pool.query(
      "UPDATE clients SET name = ?, is_active = ? WHERE id = ? AND gym_id = ?",
      [name, is_active, clientId, gymId],
    );

    // If admin is deactivating the client via edit modal, also cancel
    // any active subscription so re-activation/reassignment behaves cleanly.
    if (parseInt(is_active) === 0) {
      await pool.query(
        `UPDATE subscriptions SET status = 'cancelled' 
         WHERE client_id = ? AND status = 'active'`,
        [clientId],
      );
    }

    res.json({
      success: true,
      message: "Client updated successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// DELETE /api/clients/:id
// Soft delete — deactivate client
// ==========================================
const deleteClient = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const clientId = req.params.id;

    const [existing] = await pool.query(
      "SELECT id FROM clients WHERE id = ? AND gym_id = ?",
      [clientId, gymId],
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Client not found.",
      });
    }

    // Soft delete — set is_active to false
    await pool.query(
      "UPDATE clients SET is_active = 0 WHERE id = ? AND gym_id = ?",
      [clientId, gymId],
    );

    // Cancel any active subscription — an inactive client shouldn't be
    // holding a live membership, and this prevents a stale "active"
    // subscription from blocking a future reassignment.
    await pool.query(
      `UPDATE subscriptions SET status = 'cancelled' 
       WHERE client_id = ? AND status = 'active'`,
      [clientId],
    );

    res.json({
      success: true,
      message: "Client deactivated successfully.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getClients,
  getClient,
  updateClient,
  deleteClient,
};