const pool = require("../config/db");
const mail = require("../config/email");

// Only the last non-cancelled period can need renewal.
const latest = `FROM subscriptions s JOIN clients c ON c.id=s.client_id
 JOIN membership_plans p ON p.id=s.plan_id AND p.gym_id=c.gym_id
 LEFT JOIN holds h ON h.subscription_id=s.id
 WHERE c.is_active=1 AND s.status='active'
 AND NOT EXISTS(SELECT 1 FROM subscriptions n WHERE n.client_id=c.id
 AND n.status='active' AND n.end_date>s.end_date)`;

async function reminders(gymId = null) {
  const [rows] = await pool.query(
    `SELECT s.id,s.end_date,c.email,DATEDIFF(s.end_date,CURDATE()) AS remaining
    ${latest} AND h.subscription_id IS NULL AND s.start_date<=CURDATE()
    AND DATEDIFF(s.end_date,CURDATE()) IN (0,3,7)
    AND EXISTS(SELECT 1 FROM gym_settings g WHERE g.gym_id=c.gym_id AND g.reminders=1) AND (? IS NULL OR c.gym_id=?)`,
    [gymId, gymId],
  );
  for (const r of rows) {
    const key = [r.id, r.end_date, r.remaining];
    const where = "subscription_id=? AND due=? AND days_left=?";
    await pool.query(
      "INSERT IGNORE INTO reminder_log(subscription_id,due,days_left,attempted) VALUES(?,?,?,'2000-01-01')",
      key,
    );
    const [claim] = await pool.query(
      "UPDATE reminder_log SET attempted=UTC_TIMESTAMP() WHERE " +
        where +
        " AND sent=0 AND attempted<UTC_TIMESTAMP()-INTERVAL 30 MINUTE",
      key,
    );
    if (!claim.affectedRows) continue;
    try {
      await mail.sendText(
        r.email,
        "GymFlow membership reminder",
        "Your membership ends on " +
          r.end_date +
          ". Contact your gym to renew.",
        "expiry-" + key.join("-"),
      );
      await pool.query("UPDATE reminder_log SET sent=1 WHERE " + where, key);
    } catch {
      console.error("Membership reminder delivery failed");
    }
  }
}
async function record(db, user, action) {
  await db.query(
    "INSERT INTO activity(gym_id,actor,action_name,happened) VALUES(?,?,?,NOW())",
    [user.gym_id, user.name, action.slice(0, 255)],
  );
}
module.exports = { latest, reminders, record };
