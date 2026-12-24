const pool = require("../config/db");
const transaction = require("../utils/transaction");
const HttpError = require("../utils/errors");

// ==========================================
// POST /api/subscriptions
// Assign a plan to a client
// ==========================================
const createSubscription = async (req, res) => {
  const gymId = req.user.gym_id;
  const { client_id, plan_id, start_date, payment_method = "cash", reference_note } = req.body;
  const result = await transaction(async db => {
    // Lock rows before checking for overlapping memberships.
    const [clients] = await db.query(
      "SELECT id, name, is_active FROM clients WHERE id = ? AND gym_id = ? FOR UPDATE", [client_id, gymId]);
    if (!clients.length) throw new HttpError(404, "Client not found.");
    const [plans] = await db.query(
      "SELECT id, duration_in_months, price FROM membership_plans WHERE id = ? AND gym_id = ? AND is_active = 1 FOR UPDATE", [plan_id, gymId]);
    if (!plans.length) throw new HttpError(404, "Plan not found or inactive.");
    const plan = plans[0];
    const [[frozen]]=await db.query("SELECT s.id FROM subscriptions s JOIN holds h ON h.subscription_id=s.id WHERE s.client_id=? AND s.status='active' FOR UPDATE",[client_id]);
    if(frozen) throw new HttpError(409,"Resume the frozen membership first.");
    if(req.body.renew_period){
      const [[prior]]=await db.query("SELECT id,plan_id,GREATEST(CURDATE(),DATE_ADD(end_date,INTERVAL 1 DAY)) AS next_start FROM subscriptions WHERE client_id=? AND status='active' ORDER BY end_date DESC LIMIT 1 FOR UPDATE",[client_id]);
      if(!clients[0].is_active || prior?.id!==req.body.renew_period || prior.plan_id!==plan_id || prior.next_start!==start_date || String(plan.price)!==req.body.quote) throw new HttpError(409,"Membership or price changed. Refresh before renewing.");
    }
    const endDate = new Date(start_date + "T00:00:00Z");
    const day = endDate.getUTCDate();
    endDate.setUTCDate(1);
    endDate.setUTCMonth(endDate.getUTCMonth() + plan.duration_in_months);
    const lastDay = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth()+1, 0)).getUTCDate();
    endDate.setUTCDate(Math.min(day, lastDay));
    const end = endDate.toISOString().slice(0, 10);
    const [overlaps] = await db.query(
      "SELECT id FROM subscriptions WHERE client_id = ? AND status = 'active' AND start_date <= ? AND end_date >= ? FOR UPDATE",
      [client_id, end, start_date]);
    if (overlaps.length) throw new HttpError(409, "Client already has an overlapping subscription.");
    const [sub] = await db.query(
      "INSERT INTO subscriptions (client_id, plan_id, start_date, end_date, status) VALUES (?, ?, ?, ?, 'active')",
      [client_id, plan_id, start_date, end]);
    await db.query(
      "INSERT INTO payments (subscription_id, amount, status, payment_method, reference_note) VALUES (?, ?, ?, ?, ?)",
      [sub.insertId, plan.price, req.body.payment_status||"paid", payment_method, reference_note || null]);
    if (!clients[0].is_active) await db.query("UPDATE clients SET is_active = 1 WHERE id = ? AND gym_id = ?", [client_id, gymId]);
    await require("../services/desk").record(db,req.user,(req.body.renew_period?"Renewed ":"Assigned plan to ")+clients[0].name+" · ₹"+plan.price+" "+(req.body.payment_status||"paid"));
    return { subscriptionId: sub.insertId, clientName: clients[0].name, startDate: start_date, endDate: end, amount: plan.price, clientActivated: !clients[0].is_active };
  });
  res.status(201).json({ success: true, message: "Subscription created successfully.", data: result });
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
        EXISTS(SELECT 1 FROM renewal_notices rn WHERE rn.subscription_id=s.id AND rn.due=s.end_date) AS notice_ready,
        mp.name as plan_name,
        COALESCE(p.amount, mp.price) AS price,
        mp.duration_in_months,
        CASE
          WHEN s.status = 'cancelled' THEN 'cancelled'
          WHEN EXISTS(SELECT 1 FROM holds WHERE subscription_id=s.id) THEN 'frozen'
          WHEN s.end_date < CURDATE() THEN 'expired'
          WHEN s.start_date > CURDATE() THEN 'upcoming'
          ELSE 'active'
        END as status,
        CASE
          WHEN s.status != 'cancelled' AND s.start_date <= CURDATE() AND s.end_date >= CURDATE()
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
          WHEN EXISTS(SELECT 1 FROM holds WHERE subscription_id=s.id) THEN 'frozen'
          WHEN s.end_date < CURDATE() THEN 'expired'
          WHEN s.start_date > CURDATE() THEN 'upcoming'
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
       AND NOT EXISTS(SELECT 1 FROM holds WHERE subscription_id=s.id) AND s.start_date <= CURDATE() AND s.end_date >= CURDATE()`,
      [gymId],
    );

    // Expired subscriptions
    const [expiredCount] = await pool.query(
      `SELECT COUNT(*) as total
       FROM subscriptions s
       JOIN clients c ON s.client_id = c.id
       WHERE c.gym_id = ?
       AND s.status = 'active'
       AND s.end_date < CURDATE() AND NOT EXISTS(SELECT 1 FROM holds WHERE subscription_id=s.id)
       AND NOT EXISTS(SELECT 1 FROM subscriptions n WHERE n.client_id=c.id AND n.status='active' AND n.end_date>s.end_date)`,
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

    const [[previous]]=await pool.query("SELECT COALESCE(SUM(p.amount),0) AS total FROM payments p JOIN subscriptions s ON p.subscription_id=s.id JOIN clients c ON c.id=s.client_id WHERE c.gym_id=? AND p.status='paid' AND EXTRACT(YEAR_MONTH FROM p.payment_date)=EXTRACT(YEAR_MONTH FROM DATE_SUB(CURDATE(), INTERVAL 1 MONTH))",[gymId]);
    res.json({
      success: true,
      data: {
        previousRevenue:previous.total,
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
