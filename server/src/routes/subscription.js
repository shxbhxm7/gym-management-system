const express = require("express");
const router = express.Router();
const {
  createSubscription,
  getClientSubscriptions,
  getActiveSubscriptions,
  cancelSubscription,
  getDashboardStats,
} = require("../controllers/subscriptionController");
const { verifyToken, requireRole } = require("../middleware/auth");

router.use(verifyToken, requireRole("admin"));

router.get("/dashboard", getDashboardStats);
router.get("/active", getActiveSubscriptions);
router.post("/", createSubscription);
router.get("/:clientId", getClientSubscriptions);
router.put("/:id/cancel", cancelSubscription);

module.exports = router;
