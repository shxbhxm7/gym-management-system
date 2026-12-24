const pool = require("../config/db");
const { latest, reminders } = require("./desk");

const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

// The due date is part of the primary key: restarts and concurrent instances
// cannot generate duplicate notices, but a changed renewal date can generate a new one.
// Expiry itself remains computed from dates so an outage cannot leave expired access enabled.
async function runRenewalScan({ gymId = null, sendEmail = emailConfigured() } = {}) {
  const [result] = await pool.query(
    `INSERT IGNORE INTO renewal_notices(subscription_id,due,created_at)
     SELECT s.id,s.end_date,UTC_TIMESTAMP()
     ${latest}
     AND h.subscription_id IS NULL AND s.start_date<=CURDATE()
     AND s.end_date<=CURDATE()+INTERVAL 7 DAY
     AND (? IS NULL OR c.gym_id=?)`,
    [gymId, gymId],
  );
  if (sendEmail) await reminders(gymId);
  return { created: result.affectedRows, emailConfigured: sendEmail };
}

// External health checks wake the free service. Every start scans immediately,
// then every hour while running. No privileged HTTP cron endpoint is exposed.
function startRenewalScheduler({ intervalMs = 3600000, scan = runRenewalScan } = {}) {
  let running = null;
  const tick = () => {
    if (running) return running;
    running = Promise.resolve().then(() => scan())
      .then(({ created }) => console.log("Renewal scan completed; notices created:", created))
      .catch(() => console.error("Renewal scan failed"))
      .finally(() => { running = null; });
    return running;
  };
  const timer = setInterval(tick, intervalMs);
  timer.unref();
  tick();
  return async () => { clearInterval(timer); await running; };
}
module.exports = { runRenewalScan, startRenewalScheduler, emailConfigured };
