const pool = require("../config/db");

// ==========================================
// POST /api/subscriptions
// Assign a plan to a client
// ==========================================
const createSubscription = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const { client_id, plan_id, start_date, payment_method, reference_note } =
      req.body;

    // Verify client belongs to this gym
    const [clients] = await pool.query(
      "SELECT id, name FROM clients WHERE id = ? AND gym_id = ?",
      [client_id, gymId],
    );

    if (clients.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Client not found.",
      });
    }

    // Verify plan belongs to this gym and is active
    const [plans] = await pool.query(
      "SELECT id, duration_in_months, price FROM membership_plans WHERE id = ? AND gym_id = ? AND is_active = 1",
      [plan_id, gymId],
    );

    if (plans.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Plan not found or inactive.",
      });
    }

    const plan = plans[0];

    // Check if client already has an active subscription
    // Check if client already has an active subscription
    const [activeSubscriptions] = await pool.query(
      `SELECT id FROM subscriptions 
   WHERE client_id = ? 
   AND status = 'active'
   AND end_date IS NOT NULL
   AND end_date >= CURDATE()`,
      [client_id],
    );

    if (activeSubscriptions.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Client already has an active subscription.",
      });
    }

    // Calculate end date based on plan duration
    const startDate = new Date(start_date);
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + plan.duration_in_months);

    // Format dates for MySQL
    const formatDate = (date) => date.toISOString().split("T")[0];

    // Create subscription
    const [subResult] = await pool.query(
      `INSERT INTO subscriptions 
       (client_id, plan_id, start_date, end_date, status)
       VALUES (?, ?, ?, ?, 'active')`,
      [client_id, plan_id, formatDate(startDate), formatDate(endDate)],
    );

    // Create payment record — now with method + reference
    await pool.query(
      `INSERT INTO payments 
       (subscription_id, amount, status, payment_method, reference_note)
       VALUES (?, ?, 'paid', ?, ?)`,
      [
        subResult.insertId,
        plan.price,
        payment_method || "cash",
        reference_note || null,
      ],
    );

    res.status(201).json({
      success: true,
      message: "Subscription created successfully.",
      data: {
        subscriptionId: subResult.insertId,
        clientName: clients[0].name,
        startDate: formatDate(startDate),
        endDate: formatDate(endDate),
        amount: plan.price,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET /api/subscriptions/:clientId
// Get subscription history with computed status
// ==========================================
const getClientSubscriptions = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const clientId = req.params.clientId;

    // Verify client belongs to this gym
    const [clients] = await pool.query(
      "SELECT id, name, email FROM clients WHERE id = ? AND gym_id = ?",
      [clientId, gymId],
    );

    if (clients.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Client not found.",
      });
    }

    // Fetch subscriptions with computed status
    const [subscriptions] = await pool.query(
      `SELECT 
        s.id,
        s.start_date,
        s.end_date,
        mp.name as plan_name,
        mp.price,
        mp.duration_in_months,
        CASE
          WHEN s.status = 'cancelled' THEN 'cancelled'
          WHEN s.end_date < CURDATE() THEN 'expired'
          ELSE 'active'
        END as status,
        CASE
          WHEN s.status != 'cancelled' AND s.end_date >= CURDATE()
          THEN DATEDIFF(s.end_date, CURDATE())
          ELSE 0
        END as days_remaining,
        p.amount,
        p.status as payment_status,
        p.payment_date,
        p.payment_method,
        p.reference_note
       FROM subscriptions s
       JOIN membership_plans mp ON s.plan_id = mp.id
       LEFT JOIN payments p ON p.subscription_id = s.id
       WHERE s.client_id = ?
       ORDER BY s.created_at DESC`,
      [clientId],
    );

    res.json({
      success: true,
      data: {
        client: clients[0],
        subscriptions,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET /api/subscriptions/active
// Get all active subscriptions for this gym
// (Admin dashboard overview)
// ==========================================
const getActiveSubscriptions = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;

    const [subscriptions] = await pool.query(
      `SELECT 
        s.id,
        c.name as client_name,
        c.email as client_email,
        mp.name as plan_name,
        s.start_date,
        s.end_date,
        DATEDIFF(s.end_date, CURDATE()) as days_remaining,
        CASE
          WHEN s.end_date < CURDATE() THEN 'expired'
          ELSE 'active'
        END as status
       FROM subscriptions s
       JOIN clients c ON s.client_id = c.id
       JOIN membership_plans mp ON s.plan_id = mp.id
       WHERE c.gym_id = ?
       AND s.status != 'cancelled'
       ORDER BY s.end_date ASC`,
      [gymId],
    );

    // Separate active from expired for dashboard stats
    const active = subscriptions.filter((s) => s.status === "active");
    const expired = subscriptions.filter((s) => s.status === "expired");
    const expiringSoon = active.filter((s) => s.days_remaining <= 7);

    res.json({
      success: true,
      data: {
        stats: {
          totalActive: active.length,
          totalExpired: expired.length,
          expiringSoon: expiringSoon.length,
        },
        subscriptions,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// PUT /api/subscriptions/:id/cancel
// Cancel a subscription
// ==========================================
const cancelSubscription = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const subscriptionId = req.params.id;

    // Verify subscription belongs to this gym
    const [subscriptions] = await pool.query(
      `SELECT s.id, s.status 
       FROM subscriptions s
       JOIN clients c ON s.client_id = c.id
       WHERE s.id = ? AND c.gym_id = ?`,
      [subscriptionId, gymId],
    );

    if (subscriptions.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Subscription not found.",
      });
    }

    if (subscriptions[0].status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Subscription is already cancelled.",
      });
    }

    await pool.query(
      "UPDATE subscriptions SET status = 'cancelled' WHERE id = ?",
      [subscriptionId],
    );

    res.json({
      success: true,
      message: "Subscription cancelled successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET /api/subscriptions/dashboard
// Dashboard stats for admin
// ==========================================
const getDashboardStats = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;

    // Total clients
    const [clientCount] = await pool.query(
      "SELECT COUNT(*) as total FROM clients WHERE gym_id = ? AND is_active = 1",
      [gymId],
    );

    // Active subscriptions
    const [activeCount] = await pool.query(
      `SELECT COUNT(*) as total 
       FROM subscriptions s
       JOIN clients c ON s.client_id = c.id
       WHERE c.gym_id = ?
       AND s.status = 'active'
       AND s.end_date >= CURDATE()`,
      [gymId],
    );

    // Expired subscriptions
    const [expiredCount] = await pool.query(
      `SELECT COUNT(*) as total 
       FROM subscriptions s
       JOIN clients c ON s.client_id = c.id
       WHERE c.gym_id = ?
       AND s.status = 'active'
       AND s.end_date < CURDATE()`,
      [gymId],
    );

    // Monthly revenue (current month)
    const [revenue] = await pool.query(
      `SELECT COALESCE(SUM(p.amount), 0) as total
       FROM payments p
       JOIN subscriptions s ON p.subscription_id = s.id
       JOIN clients c ON s.client_id = c.id
       WHERE c.gym_id = ?
       AND p.status = 'paid'
       AND MONTH(p.payment_date) = MONTH(CURDATE())
       AND YEAR(p.payment_date) = YEAR(CURDATE())`,
      [gymId],
    );

    res.json({
      success: true,
      data: {
        totalClients: clientCount[0].total,
        activeSubscriptions: activeCount[0].total,
        expiredSubscriptions: expiredCount[0].total,
        monthlyRevenue: revenue[0].total,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSubscription,
  getClientSubscriptions,
  getActiveSubscriptions,
  cancelSubscription,
  getDashboardStats,
};
