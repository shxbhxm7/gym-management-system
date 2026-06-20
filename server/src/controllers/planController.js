const pool = require("../config/db");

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
const updatePlan = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const planId = req.params.id;
    const { name, duration_in_months, price, is_active } = req.body;

    // Verify plan belongs to this gym
    const [existing] = await pool.query(
      "SELECT id FROM membership_plans WHERE id = ? AND gym_id = ?",
      [planId, gymId],
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Plan not found.",
      });
    }

    await pool.query(
      `UPDATE membership_plans 
       SET name = ?, duration_in_months = ?, price = ?, is_active = ?
       WHERE id = ? AND gym_id = ?`,
      [name, duration_in_months, price, is_active, planId, gymId],
    );

    res.json({
      success: true,
      message: "Plan updated successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// DELETE /api/plans/:id
// Soft delete — set is_active to false
// ==========================================
const deletePlan = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const planId = req.params.id;

    // Check if plan has active subscriptions
    const [activeSubscriptions] = await pool.query(
      `SELECT COUNT(*) as count 
       FROM subscriptions 
       WHERE plan_id = ? AND status = 'active'`,
      [planId],
    );

    if (activeSubscriptions[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete plan with ${activeSubscriptions[0].count} active subscriptions. Deactivate subscriptions first.`,
      });
    }

    await pool.query(
      "UPDATE membership_plans SET is_active = 0 WHERE id = ? AND gym_id = ?",
      [planId, gymId],
    );

    res.json({
      success: true,
      message: "Plan deactivated successfully.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPlans,
  createPlan,
  updatePlan,
  deletePlan,
};
