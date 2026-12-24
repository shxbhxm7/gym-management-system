const router = require("express").Router();
const pool = require("../config/db");
const transaction = require("../utils/transaction");
const HttpError = require("../utils/errors");
const jwt = require("jsonwebtoken");
const { verifyToken, requireRole } = require("../middleware/auth");
const { latest, record } = require("../services/desk");
const v = require("../middleware/validation");
const { rateLimit } = require("express-rate-limit");
router.use(verifyToken);
const admin = requireRole("admin");

router.get("/pass", requireRole("client"), async (req, res) => {
  const u = req.user;
  const code = jwt.sign(
    { member: u.id, gym: u.gym_id },
    process.env.JWT_SECRET,
    { audience: "gymflow-checkin", expiresIn: "90s" },
  );
  const [visits] = await pool.query(
    "SELECT visit_day FROM visits WHERE client_id=? ORDER BY visit_day DESC LIMIT 90",
    [u.id],
  );
  res.json({ code, visits });
});
router.post(
  "/visit",
  admin,
  rateLimit({ windowMs: 60000, limit: 90 }),
  async (req, res) => {
    const u = req.user;
    let id = req.body?.id;
    if (req.body?.code) {
      try {
        const pass = jwt.verify(req.body.code, process.env.JWT_SECRET, {
          algorithms: ["HS256"],
          audience: "gymflow-checkin",
        });
        if (pass.gym !== u.gym_id) throw Error();
        id = pass.member;
      } catch {
        throw new HttpError(
          400,
          "Invalid or expired pass. Refresh the member pass.",
        );
      }
    }
    if (!Number.isSafeInteger(id) || id < 1)
      throw new HttpError(400, "Choose a member.");
    await transaction(async (db) => {
      const [[member]] = await db.query(
        `SELECT c.name FROM clients c JOIN subscriptions s ON c.id=s.client_id
      LEFT JOIN holds h ON h.subscription_id=s.id WHERE c.id=? AND c.gym_id=? AND c.is_active=1
      AND s.status='active' AND CURDATE() BETWEEN s.start_date AND s.end_date AND h.subscription_id IS NULL FOR UPDATE`,
        [id, u.gym_id],
      );
      if (!member)
        throw new HttpError(409, "An active membership is required.");
      try {
        await db.query("INSERT INTO visits VALUES(?,CURDATE(),NOW())", [id]);
      } catch (e) {
        if (e.code === "ER_DUP_ENTRY")
          throw new HttpError(409, "Already checked in today.");
        throw e;
      }
      await record(db, u, "Checked in " + member.name);
    });
    res.sendStatus(201);
  },
);
router.get("/", admin, async (req, res) => {
  const g = req.user.gym_id;
  const query = async (sql) => (await pool.query(sql, [g]))[0];
  const [due, visits, history, quiet, summary] = await Promise.all([
    query(`SELECT c.id,c.name,p.name AS plan,p.id AS plan_id,p.price,p.is_active,p.duration_in_months,
      DATE_ADD(GREATEST(CURDATE(),DATE_ADD(s.end_date,INTERVAL 1 DAY)),INTERVAL p.duration_in_months MONTH) AS next_end,
      s.id AS period,s.end_date,h.frozen_on,DATEDIFF(s.end_date,CURDATE()) AS remaining,
      EXISTS(SELECT 1 FROM renewal_notices rn WHERE rn.subscription_id=s.id AND rn.due=s.end_date) AS notice_ready,
      GREATEST(CURDATE(),DATE_ADD(s.end_date,INTERVAL 1 DAY)) AS next_start
      ${latest} AND c.gym_id=? AND s.start_date<=CURDATE() AND (s.end_date<=CURDATE()+INTERVAL 7 DAY OR h.subscription_id IS NOT NULL)
      ORDER BY s.end_date DESC`),
    query(`SELECT visit_day,HOUR(checked_at) AS hr,COUNT(*) AS total FROM visits v JOIN clients c ON c.id=v.client_id
      WHERE c.gym_id=? AND visit_day>=CURDATE()-INTERVAL 6 DAY GROUP BY visit_day,HOUR(checked_at) ORDER BY visit_day DESC`),
    query(
      "SELECT actor,action_name,happened,id FROM activity WHERE gym_id=? ORDER BY id DESC LIMIT 30",
    ),
    query(`SELECT c.id,c.name FROM clients c JOIN subscriptions s ON s.client_id=c.id
      WHERE c.gym_id=? AND c.is_active=1 AND s.status='active' AND s.start_date<=CURDATE()-INTERVAL 14 DAY AND s.end_date>=CURDATE()
      AND NOT EXISTS(SELECT 1 FROM holds WHERE subscription_id=s.id)
      AND NOT EXISTS(SELECT 1 FROM visits WHERE client_id=c.id AND visit_day>=CURDATE()-INTERVAL 13 DAY) LIMIT 100`),
    query(
      "SELECT CURDATE() AS today,COUNT(*) AS total FROM visits v JOIN clients c ON c.id=v.client_id WHERE c.gym_id=? AND visit_day=CURDATE()",
    ),
  ]);
  res.json({ due, visits, history, quiet, ...summary[0] });
});
router.get("/member/:id", admin, v.validate(v.id()), async (req, res) => {
  const [visits] = await pool.query(
    "SELECT visit_day FROM visits v JOIN clients c ON c.id=v.client_id WHERE c.gym_id=? AND client_id=? ORDER BY visit_day DESC LIMIT 90",
    [req.user.gym_id, req.params.id],
  );
  res.json({ visits });
});
router.post(
  "/hold/:id",
  admin,
  v.validate(v.id(), v.body("freeze").isBoolean({ strict: true })),
  async (req, res) => {
    await transaction(async (db) => {
      const [[row]] = await db.query(
        `SELECT c.name,s.id,s.end_date,h.frozen_on,DATEDIFF(CURDATE(),s.end_date) AS past
      ${latest} AND s.id=? AND c.gym_id=? AND s.start_date<=CURDATE() FOR UPDATE`,
        [req.params.id, req.user.gym_id],
      );
      if (
        !row ||
        Boolean(row.frozen_on) === req.body.freeze ||
        (!row.frozen_on && row.past > 0)
      )
        throw new HttpError(
          409,
          "Only the current plan without a future renewal can be frozen or resumed.",
        );
      if (req.body.freeze)
        await db.query("INSERT INTO holds VALUES(?,CURDATE())", [row.id]);
      else {
        await db.query(
          "UPDATE subscriptions s JOIN holds h ON h.subscription_id=s.id SET s.end_date=ADDDATE(s.end_date,DATEDIFF(CURDATE(),h.frozen_on)) WHERE s.id=?",
          [row.id],
        );
        await db.query("DELETE FROM holds WHERE subscription_id=?", [row.id]);
      }
      await record(
        db,
        req.user,
        (req.body.freeze ? "Froze plan for " : "Resumed plan for ") + row.name,
      );
    });
    res.sendStatus(204);
  },
);
module.exports = router;
