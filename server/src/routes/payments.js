const express = require("express");
const router = express.Router();
const {
  getPayments,
  getRevenueReport,
  getPayment,
  getClientPayments,
} = require("../controllers/paymentController");
const { verifyToken, requireRole } = require("../middleware/auth");

router.use(verifyToken, requireRole("admin"));

router.get("/", getPayments);
router.get("/revenue", getRevenueReport);
router.get("/client/:clientId", getClientPayments);
router.get("/:id", getPayment);

module.exports = router;
