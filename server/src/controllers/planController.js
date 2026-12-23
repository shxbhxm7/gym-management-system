const pool = require("../config/db");
const transaction = require("../utils/transaction");
const HttpError = require("../utils/errors");

// ==========================================
// GET /api/plans
// ==========================================
const getPlans = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;

    const [plans] = await pool.query(
      `SELECT
        id, name, duration_in_months,
        price, is_active, created_at
       FROM membership_plans
       WHERE gym_id = ?
       ORDER BY price ASC`,
      [gymId],
    );

    res.json({
      success: true,
      data: plans,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// POST /api/plans
// ==========================================
const createPlan = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const { name, duration_in_months, price } = req.body;

    const [result] = await pool.query(
      `INSERT INTO membership_plans
       (gym_id, name, duration_in_months, price)
       VALUES (?, ?, ?, ?)`,
      [gymId, name, duration_in_months, price],
    );

    res.status(201).json({
      success: true,
      message: "Plan created successfully.",
      planId: result.insertId,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// PUT /api/plans/:id
// ==========================================
const updatePlan = async (req, res) => {
  const gymId = req.user.gym_id;
  const planId = req.params.id;
  const { name, duration_in_months, price, is_active } = req.body;
  await transaction(async db => {
    const [plans] = await db.query("SELECT id FROM membership_plans WHERE id = ? AND gym_id = ? FOR UPDATE", [planId, gymId]);
    if (!plans.length) throw new HttpError(404, "Plan not found.");
    if (Number(is_active) === 0) {
      const [active] = await db.query("SELECT COUNT(*) AS count FROM subscriptions WHERE plan_id = ? AND status = 'active' AND end_date >= CURDATE()", [planId]);
      if (active[0].count > 0) throw new HttpError(400, "Cannot deactivate a plan with active memberships.");
    }
    await db.query("UPDATE membership_plans SET name = ?, duration_in_months = ?, price = ?, is_active = ? WHERE id = ? AND gym_id = ?",
      [name, duration_in_months, price, is_active, planId, gymId]);
  });
  res.json({ success: true, message: "Plan updated successfully." });
};

// ==========================================
// DELETE /api/plans/:id
// Soft delete — set is_active to false
// ==========================================
const deletePlan = async (req, res) => {
  const gymId = req.user.gym_id;
  const planId = req.params.id;
  await transaction(async db => {
    const [plans] = await db.query("SELECT id FROM membership_plans WHERE id = ? AND gym_id = ? FOR UPDATE", [planId, gymId]);
    if (!plans.length) throw new HttpError(404, "Plan not found.");
    const [rows] = await db.query("SELECT COUNT(*) AS count FROM subscriptions WHERE plan_id = ? AND status = 'active' AND end_date >= CURDATE()", [planId]);
    if (rows[0].count > 0) throw new HttpError(400, "Cannot deactivate a plan with active memberships.");
    await db.query("UPDATE membership_plans SET is_active = 0 WHERE id = ? AND gym_id = ?", [planId, gymId]);
  });
  res.json({ success: true, message: "Plan deactivated successfully." });
};

module.exports = {
  getPlans,
  createPlan,
  updatePlan,
  deletePlan,
};
