const express = require("express");
const { rateLimit } = require("express-rate-limit");
const auth = require("../controllers/authController");
const { verifyToken, requireRole } = require("../middleware/auth");
const { body, validate, name, email, password, integer } = require("../middleware/validation");
const router = express.Router();

const throttle = (max) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === "test" ? 1000 : max,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many requests. Please try again later." },
});
const loginLimiter = throttle(10);
const registrationOpen = () => process.env.NODE_ENV !== "production" || process.env.ALLOW_GYM_REGISTRATION === "true";
router.get("/config", (req, res) => res.json({ registrationOpen: registrationOpen(), recoveryAvailable: !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM) }));
router.post("/register-gym", (req, res, next) => registrationOpen() ? next() : res.status(403).json({ success: false, message: "Gym registration is closed." }), throttle(5), validate(name("gymName"), name("adminName"), email("adminEmail"), password(10)), auth.registerGym);
router.post("/admin/login", loginLimiter, validate(email(), password()), auth.adminLogin);
router.post("/client/login", loginLimiter, validate(email(), password(), integer("gymId")), auth.clientLogin);
router.post("/set-password", throttle(10), validate(body("token").isHexadecimal().isLength({ min: 64, max: 64 }).withMessage("Invalid invitation token."), password(10)), auth.setPassword);
router.post("/invite-client", verifyToken, requireRole("admin"), throttle(25), validate(name(), email()), auth.inviteClient);
// The sign-in screen needs to distinguish a guest from a failed request.
router.get("/session", (req, res, next) => {
  res.locals.optionalSession = true;
  return verifyToken(req, res, next);
}, auth.me);
router.get("/me", verifyToken, auth.me);
router.post("/logout", verifyToken, auth.logout);
module.exports = router;
