const pool = require('../config/db');

// ==========================================
// GET /api/payments
// All payments for this gym with filters
// ==========================================
const getPayments = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const {
      status = 'all',
      month,
      year,
      page = 1,
      limit = 10
    } = req.query;

    let query = `
      SELECT
        p.id,
        p.amount,
        p.status,
        p.payment_date,
        p.payment_method,
        p.reference_note,s.start_date,s.end_date,
        c.name as client_name,
        c.email as client_email,
        mp.name as plan_name,
        mp.duration_in_months
      FROM payments p
      JOIN subscriptions s ON p.subscription_id = s.id
      JOIN clients c ON s.client_id = c.id
      JOIN membership_plans mp ON s.plan_id = mp.id
      WHERE c.gym_id = ?
    `;

    const params = [gymId];

    // Filter by payment status
    if (status !== 'all') {
      query += ` AND p.status = ?`;
      params.push(status);
    }

    for(const [key,op] of [["from",">="],["to","<="],["method","="],["search","LIKE"]]){
      const value=req.query[key];
      if(!value) continue;
      if(key==="search"){
        query+=" AND (c.name LIKE ? OR c.email LIKE ? OR p.id=?)";
        params.push("%"+value+"%","%"+value+"%",Number(value)||0);
      }else{
        query+=" AND "+(key==="method"?"p.payment_method":"DATE(p.payment_date)")+" "+op+" ?";
        params.push(value);
      }
    }
    // Filter by month
    if (month) {
      query += ` AND MONTH(p.payment_date) = ?`;
      params.push(month);
    }

    // Filter by year
    if (year) {
      query += ` AND YEAR(p.payment_date) = ?`;
      params.push(year);
    }

    // Count for pagination
    const countQuery = `SELECT COUNT(*) as total FROM (${query}) as counted`;
    const [countResult] = await pool.query(countQuery, params);
    const total = countResult[0].total;

    // Add pagination
    query += ` ORDER BY p.payment_date DESC,p.id DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), (page - 1) * parseInt(limit));

    const [payments] = await pool.query(query, params);

    res.json({
      success: true,
      data: payments,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET /api/payments/revenue
// Revenue breakdown by month
// ==========================================
const getRevenueReport = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const { year = new Date().getFullYear() } = req.query;

    // Monthly revenue for the year
    const [monthlyRevenue] = await pool.query(
      `SELECT
        MONTH(p.payment_date) as month,
        MONTHNAME(p.payment_date) as month_name,
        COUNT(*) as transaction_count,
        SUM(p.amount) as total_revenue
       FROM payments p
       JOIN subscriptions s ON p.subscription_id = s.id
       JOIN clients c ON s.client_id = c.id
       WHERE c.gym_id = ?
       AND p.status = 'paid'
       AND YEAR(p.payment_date) = ?
       GROUP BY MONTH(p.payment_date), MONTHNAME(p.payment_date)
       ORDER BY MONTH(p.payment_date)`,
      [gymId, year]
    );

    // Plan-wise revenue breakdown
    const [planRevenue] = await pool.query(
      `SELECT
        mp.name as plan_name,
        COUNT(*) as subscriptions_sold,
        SUM(p.amount) as total_revenue
       FROM payments p
       JOIN subscriptions s ON p.subscription_id = s.id
       JOIN membership_plans mp ON s.plan_id = mp.id
       JOIN clients c ON s.client_id = c.id
       WHERE c.gym_id = ?
       AND p.status = 'paid'
       AND YEAR(p.payment_date) = ?
       GROUP BY mp.id, mp.name
       ORDER BY total_revenue DESC`,
      [gymId, year]
    );

    // Total revenue for the year
    const [yearTotal] = await pool.query(
      `SELECT COALESCE(SUM(p.amount), 0) as total
       FROM payments p
       JOIN subscriptions s ON p.subscription_id = s.id
       JOIN clients c ON s.client_id = c.id
       WHERE c.gym_id = ?
       AND p.status = 'paid'
       AND YEAR(p.payment_date) = ?`,
      [gymId, year]
    );

    res.json({
      success: true,
      data: {
        year,
        totalRevenue: yearTotal[0].total,
        monthlyBreakdown: monthlyRevenue,
        planBreakdown: planRevenue
      }
    });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET /api/payments/:id
// Single payment details
// ==========================================
const getPayment = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const paymentId = req.params.id;

    const [payments] = await pool.query(
      `SELECT
        p.id,
        p.amount,
        p.status,
        p.payment_date,
        p.payment_method,
        p.reference_note,
        c.name as client_name,
        c.email as client_email,
        mp.name as plan_name,
        mp.duration_in_months,
        s.start_date,
        s.end_date
       FROM payments p
       JOIN subscriptions s ON p.subscription_id = s.id
       JOIN clients c ON s.client_id = c.id
       JOIN membership_plans mp ON s.plan_id = mp.id
       WHERE p.id = ? AND c.gym_id = ?`,
      [paymentId, gymId]
    );

    if (payments.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found.'
      });
    }

    res.json({
      success: true,
      data: payments[0]
    });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET /api/payments/client/:clientId
// All payments for a specific client
// ==========================================
const getClientPayments = async (req, res, next) => {
  try {
    const gymId = req.user.gym_id;
    const clientId = req.params.clientId;

    // Verify client belongs to this gym
    const [clients] = await pool.query(
      'SELECT id, name, email FROM clients WHERE id = ? AND gym_id = ?',
      [clientId, gymId]
    );

    if (clients.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Client not found.'
      });
    }

    const [payments] = await pool.query(
      `SELECT
        p.id,
        p.amount,
        p.status,
        p.payment_date,p.payment_method,
        mp.name as plan_name,
        s.start_date,
        s.end_date
       FROM payments p
       JOIN subscriptions s ON p.subscription_id = s.id
       JOIN membership_plans mp ON s.plan_id = mp.id
       WHERE s.client_id = ?
       ORDER BY p.payment_date DESC`,
      [clientId]
    );

    res.json({
      success: true,
      data: {
        client: clients[0],
        payments
      }
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPayments,
  getRevenueReport,
  getPayment,
  getClientPayments
};
