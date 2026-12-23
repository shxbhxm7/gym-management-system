const express = require("express");
const v = require("../middleware/validation");
const router = express.Router();
const {
  createSubscription,
  getClientSubscriptions,
  getActiveSubscriptions,
  cancelSubscription,
  getDashboardStats,
} = require("../controllers/subscriptionController");
const {
  verifyToken,
  requireRole,
  requireClientSelfOrAdmin,
} = require("../middleware/auth");

router.use(verifyToken);

router.get("/dashboard", requireRole("admin"), getDashboardStats);
router.get("/active", requireRole("admin"), getActiveSubscriptions);
router.post(
  "/",
  requireRole("admin"),
  v.validate(
    v.integer("client_id"),
    v.body("payment_status").optional().isString().isIn(["paid", "pending"]),
    v.body("renew_period").optional().isInt({ min: 1 }).toInt(),
    v.body("quote").optional().isString(),
    v.integer("plan_id"),
    v.body("start_date").isDate({ format: "YYYY-MM-DD", strictMode: true }),
    v
      .body("payment_method")
      .optional()
      .isIn(["cash", "upi", "card", "bank_transfer", "other"]),
    v
      .body("reference_note")
      .optional({ values: "null" })
      .isString()
      .isLength({ max: 255 }),
  ),
  createSubscription,
);
router.get(
  "/:clientId",
  v.validate(v.id("clientId")),
  requireClientSelfOrAdmin,
  getClientSubscriptions,
);
router.put(
  "/:id/cancel",
  requireRole("admin"),
  v.validate(v.id()),
  cancelSubscription,
);

module.exports = router;
