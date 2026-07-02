const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();
const {
  registerGym,
  adminLogin,
  clientLogin,
  inviteClient,
  setPassword,
} = require("../controllers/authController");
const { verifyToken, requireRole } = require("../middleware/auth");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: "Too many login attempts. Please try again in 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Public routes (no auth needed)
router.post("/register-gym", registerGym);
router.post("/admin/login", loginLimiter, adminLogin);
router.post("/client/login", clientLogin);
router.post("/set-password", setPassword);

// Protected routes (auth required)
router.post("/invite-client", verifyToken, requireRole("admin"), inviteClient);

module.exports = router;
