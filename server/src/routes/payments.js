const express = require("express");
const v = require("../middleware/validation");
const router = express.Router();
const {
  getPayments,
  getRevenueReport,
  getPayment,
  getClientPayments,
} = require("../controllers/paymentController");
const {
  verifyToken,
  requireRole,
  requireClientSelfOrAdmin,
} = require("../middleware/auth");

router.use(verifyToken);

router.get(
  "/",
  requireRole("admin"),
  v.validate(
    v.page(),
    v
      .query("method")
      .optional({ values: "falsy" })
      .isIn(["cash", "card", "upi", "bank_transfer", "other"]),
    v.query("search").optional().isString().isLength({ max: 150 }),
    ...["from", "to"].map((k) =>
      v.query(k).optional({ values: "falsy" }).isDate(),
    ),
    v.limit(),
    v.query("year").optional().isInt({ min: 1900, max: 2200 }),
    v.query("month").optional({ values: "falsy" }).isInt({ min: 1, max: 12 }),
    v.query("status").optional().isIn(["all", "paid", "pending", "failed"]),
  ),
  getPayments,
);
router.get(
  "/revenue",
  requireRole("admin"),
  v.validate(v.query("year").optional().isInt({ min: 1900, max: 2200 })),
  getRevenueReport,
);
router.get(
  "/client/:clientId",
  v.validate(v.id("clientId")),
  requireClientSelfOrAdmin,
  getClientPayments,
);
router.get("/:id", requireRole("admin"), v.validate(v.id()), getPayment);

const { rateLimit } = require("express-rate-limit");
const transaction = require("../utils/transaction");
const HttpError = require("../utils/errors");
const { record } = require("../services/desk");
router.post(
  "/:id/settle",
  requireRole("admin"),
  v.validate(
    v.id(),
    v
      .body("method")
      .isString()
      .isIn(["upi", "cash", "bank_transfer", "card", "other"]),
  ),
  async (req, res) => {
    await transaction(async (db) => {
      const [result] = await db.query(
        `UPDATE payments p JOIN subscriptions s ON s.id=p.subscription_id JOIN clients c ON c.id=s.client_id
      SET p.status='paid',p.payment_method=?,p.payment_date=CURRENT_TIMESTAMP WHERE p.id=? AND c.gym_id=? AND p.status='pending'`,
        [req.body.method, req.params.id, req.user.gym_id],
      );
      if (!result.affectedRows)
        throw new HttpError(409, "No matching pending payment.");
      await record(
        db,
        req.user,
        "Recorded payment #" + req.params.id + " via " + req.body.method,
      );
    });
    res.sendStatus(204);
  },
);
router.post(
  "/:id/receipt",
  requireRole("admin"),
  rateLimit({ windowMs: 60000, limit: 10 }),
  v.validate(v.id()),
  async (req, res) => {
    const [[r]] = await require("../config/db").query(
      `SELECT c.email,p.amount,p.payment_date,p.payment_method,g.name,m.name AS plan,s.start_date,s.end_date
    FROM payments p JOIN subscriptions s ON p.subscription_id=s.id JOIN clients c ON c.id=s.client_id JOIN gyms g ON g.id=c.gym_id
    JOIN membership_plans m ON m.id=s.plan_id WHERE p.id=? AND c.gym_id=? AND p.status='paid'`,
      [req.params.id, req.user.gym_id],
    );
    if (!r) throw new HttpError(404, "Paid transaction unavailable.");
    try {
      await require("../config/email").sendText(
        r.email,
        "GymFlow payment receipt",
        [
          r.name,
          "Receipt #" + req.user.gym_id + "-" + req.params.id,
          r.plan + " · " + r.start_date + " to " + r.end_date,
          "Paid ₹" +
            r.amount +
            " via " +
            r.payment_method +
            " on " +
            r.payment_date,
        ].join("\n"),
      );
    } catch {
      throw new HttpError(400, "Delivery failed. Check email configuration.");
    }
    res.sendStatus(204);
  },
);
module.exports = router;
