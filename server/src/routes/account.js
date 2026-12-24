const router = require("express").Router();
const { rateLimit } = require("express-rate-limit");
const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const pool = require("../config/db");
const mail = require("../config/email");
const transaction = require("../utils/transaction");
const HttpError = require("../utils/errors");
const { verifyToken } = require("../middleware/auth");
const { clearSessionCookie } = require("../services/sessionService");
const {
  validate,
  body,
  email,
  password,
  name,
} = require("../middleware/validation");
const throttle = rateLimit({ windowMs: 900000, limit: 12 });
const digest = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");
const table = (role) => (role === "admin" ? "admins" : "clients");
const identity = (u) => [u.gym_id, u.role, u.id];
const match = "gym_id=? AND role=? AND user_id=?";

async function issue({ role, email, gymId }) {
  const member = role === "client";
  const [rows] = await pool.query(
    "SELECT id,gym_id FROM " +
      table(role) +
      " WHERE email=? AND password_hash IS NOT NULL" +
      (member ? " AND gym_id=? AND is_active=1" : ""),
    member ? [email, gymId] : [email],
  );
  if (!rows.length) return;
  const token = crypto.randomBytes(32).toString("hex");
  await pool.query(
    `INSERT INTO recovery(gym_id,role,user_id,digest,expires)
    VALUES(?,?,?, ?, UTC_TIMESTAMP()+INTERVAL 20 MINUTE)
    ON DUPLICATE KEY UPDATE digest=?,expires=UTC_TIMESTAMP()+INTERVAL 20 MINUTE`,
    [rows[0].gym_id, role, rows[0].id, digest(token), digest(token)],
  );
  const url = new URL("/reset", process.env.CLIENT_URL);
  url.hash = new URLSearchParams({ token }).toString();
  await mail.sendText(
    email,
    "Reset your GymFlow password",
    "This link expires in 20 minutes. Ignore it if you did not request it.\n" +
      url,
  );
}
router.post(
  "/forgot",
  throttle,
  validate(
    email(),
    body("role").isString().isIn(["admin", "client"]),
    body("gymId").if(body("role").equals("client")).isInt({ min: 1 }).toInt(),
  ),
  (req, res) => {
    res
      .status(202)
      .json({
        message:
          "If the account is eligible, check your email for a reset link.",
      });
    issue(req.body).catch(() =>
      console.error("Password recovery delivery failed"),
    );
  },
);

async function replacePassword(db, user, hash) {
  await db.query(
    "UPDATE " +
      table(user.role) +
      " SET password_hash=? WHERE id=? AND gym_id=?",
    [hash, user.id, user.gym_id],
  );
  await db.query("DELETE FROM recovery WHERE " + match, identity(user));
  await db.query("DELETE FROM auth_sessions WHERE " + match, identity(user));
}
router.post(
  "/reset",
  throttle,
  validate(
    body("token")
      .isString()
      .matches(/^[a-f0-9]{64}$/),
    password(10),
  ),
  async (req, res) => {
    const hash = await bcrypt.hash(req.body.password, 12);
    const user = await transaction(async (db) => {
      const [[row]] = await db.query(
        "SELECT role,gym_id,user_id AS id FROM recovery WHERE digest=? AND expires>UTC_TIMESTAMP() FOR UPDATE",
        [digest(req.body.token)],
      );
      if (!row)
        throw new HttpError(400, "Invalid or expired link. Request a new one.");
      if (row.role === "client") {
        const [[member]] = await db.query(
          "SELECT id FROM clients WHERE gym_id=? AND id=? AND is_active=1 FOR UPDATE",
          [row.gym_id, row.id],
        );
        if (!member) throw new HttpError(400, "Account inactive.");
      }
      await replacePassword(db, row, hash);
      return row;
    });
    clearSessionCookie(res);
    res.json({ role: user.role, gymId: user.gym_id });
  },
);
router.use(verifyToken);
router.post(
  "/password",
  throttle,
  validate(
    password(10),
    body("current").isString().isLength({ min: 1, max: 72 }),
  ),
  async (req, res) => {
    const u = req.user;
    const [[row]] = await pool.query(
      "SELECT password_hash FROM " + table(u.role) + " WHERE id=? AND gym_id=?",
      [u.id, u.gym_id],
    );
    if (!(await bcrypt.compare(req.body.current, row.password_hash)))
      throw new HttpError(400, "Current password is incorrect.");
    const hash = await bcrypt.hash(req.body.password, 12);
    await transaction(async (db) => {
      const [[locked]] = await db.query(
        "SELECT password_hash FROM " + table(u.role) + " WHERE id=? FOR UPDATE",
        [u.id],
      );
      if (locked.password_hash !== row.password_hash)
        throw new HttpError(409, "Account changed. Sign in again.");
      await replacePassword(db, u, hash);
    });
    clearSessionCookie(res);
    res.sendStatus(204);
  },
);
router.post("/logout-all", async (req, res) => {
  await pool.query(
    "DELETE FROM auth_sessions WHERE " + match,
    identity(req.user),
  );
  clearSessionCookie(res);
  res.sendStatus(204);
});
router.get("/", async (req, res) => {
  const [[gym]] = await pool.query(
    "SELECT g.name,contact,hours,reminders,logo FROM gyms g LEFT JOIN gym_logos l ON l.gym_id=g.id LEFT JOIN gym_settings t ON t.gym_id=g.id WHERE g.id=?",
    [req.user.gym_id],
  );
  const [sessions] = await pool.query(
    "SELECT expires_at,id=? AS current_session FROM auth_sessions WHERE " +
      match +
      " AND expires_at>UTC_TIMESTAMP()",
    [req.sessionId, ...identity(req.user)],
  );
  const [[contact]] =
    req.user.role === "client"
      ? await pool.query(
          "SELECT phone FROM client_contacts WHERE client_id=?",
          [req.user.id],
        )
      : [[]];
  res.json({ gym, sessions, phone: contact?.phone || "", emailDeliveryConfigured: require("../services/renewalScheduler").emailConfigured() });
});
router.put(
  "/",
  validate(
    name(),
    name("gymName"),
    body("logo")
      .optional()
      .isString()
      .bail()
      .isLength({ max: 82000 })
      .matches(/^(?:data:image\/webp;base64,[A-Za-z0-9+/=]+)?$/),
    body("phone")
      .optional()
      .isString()
      .matches(/^[0-9+ ()-]{0,20}$/),
    ...["hours", "contact"].map((k) =>
      body(k).isString().trim().isLength({ max: 150 }),
    ),
    body("reminders").isBoolean().toBoolean(),
  ),
  async (req, res) => {
    const { name, gymName, hours, contact, reminders } = req.body;
    const u = req.user;
    await transaction(async (db) => {
      await db.query(
        "UPDATE " + table(u.role) + " SET name=? WHERE id=? AND gym_id=?",
        [name, u.id, u.gym_id],
      );
      if (u.role === "client" && typeof req.body.phone === "string")
        await db.query(
          "INSERT INTO client_contacts VALUES(?,?) ON DUPLICATE KEY UPDATE phone=?",
          [u.id, req.body.phone, req.body.phone],
        );
      if (u.role === "admin") {
        if (typeof req.body.logo === "string")
          await db.query(
            "INSERT INTO gym_logos VALUES(?,?) ON DUPLICATE KEY UPDATE logo=?",
            [u.gym_id, req.body.logo, req.body.logo],
          );
        await db.query("UPDATE gyms SET name=? WHERE id=?", [
          gymName,
          u.gym_id,
        ]);
        await db.query(
          "INSERT INTO gym_settings(gym_id,contact,hours,reminders) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE contact=?,hours=?,reminders=?",
          [u.gym_id, contact, hours, reminders, contact, hours, reminders],
        );
      }
    });
    res.sendStatus(204);
  },
);
module.exports = router;
