const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const pool = require("../config/db");
const transaction = require("../utils/transaction");
const HttpError = require("../utils/errors");
const { publicUser, createSession } = require("./sessionService");
const { sendInviteEmail } = require("../config/email");

const rounds = 12;
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
// One valid bcrypt hash for missing accounts; avoids a fast path for email probing.
const dummyHash = bcrypt.hashSync("not-a-real-account-" + crypto.randomUUID(), rounds);

async function registerGym({ gymName, adminName, adminEmail, password }) {
  const passwordHash = await bcrypt.hash(password, rounds);
  return transaction(async (db) => {
    const [gym] = await db.query("INSERT INTO gyms (name, owner_email) VALUES (?, ?)", [gymName, adminEmail]);
    const [admin] = await db.query(
      "INSERT INTO admins (gym_id, name, email, password_hash) VALUES (?, ?, ?, ?)",
      [gym.insertId, adminName, adminEmail, passwordHash]);
    const user = publicUser({ id: admin.insertId, gym_id: gym.insertId, name: adminName, email: adminEmail }, "admin");
    return { user, session: await createSession(user, db) };
  });
}

async function login(role, { email, password, gymId }) {
  const isAdmin = role === "admin";
  const [rows] = await pool.query(
    isAdmin ? "SELECT id, gym_id, name, email, password_hash FROM admins WHERE email = ?" :
      "SELECT id, gym_id, name, email, password_hash, is_active FROM clients WHERE email = ? AND gym_id = ?",
    isAdmin ? [email] : [email, gymId]);
  const account = rows[0];
  const matches = await bcrypt.compare(password, account?.password_hash || dummyHash);
  if (!account?.password_hash || !matches || (!isAdmin && !account.is_active)) {
    throw new HttpError(401, "Invalid email or password.");
  }
  const user = publicUser(account, role);
  return { user, session: await createSession(user) };
}

async function inviteClient(gymId, { name, email },actor) {
  const token = crypto.randomBytes(32).toString("hex");
  const clientId = await transaction(async (db) => {
    // Permit a retry only for invited clients who have not set a password.
    const [existing] = await db.query("SELECT id, password_hash, is_active FROM clients WHERE gym_id = ? AND email = ? FOR UPDATE", [gymId, email]);
    let id;
    if (existing.length) {
      if (existing[0].password_hash || !existing[0].is_active) throw new HttpError(409, "Client already exists. Use client management instead.");
      id = existing[0].id;
    } else {
      const [result] = await db.query("INSERT INTO clients (gym_id, name, email) VALUES (?, ?, ?)", [gymId, name, email]);
      id = result.insertId;
    }
    await db.query("UPDATE invite_tokens SET used = 1 WHERE client_id = ? AND used = 0", [id]);
    await db.query("INSERT INTO invite_tokens (client_id, token, expires_at) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 24 HOUR))", [id, hashToken(token)]);
    await require("./desk").record(db,actor,(existing.length?"Reissued invitation for ":"Added member ")+name);
    return id;
  });
  if (process.env.MANUAL_INVITES === "true" && !process.env.RESEND_API_KEY) {
    const link = new URL("/set-password", process.env.CLIENT_URL);
    link.hash = new URLSearchParams({token}).toString();
    return {clientId, emailSent:false, activationLink:link.href};
  }
  // Email happens after commit; failure is explicit, and an admin can safely retry.
  try {
    await sendInviteEmail(email, name, token, gymId);
    return { clientId, emailSent: true };
  } catch {
    console.error("Invite email delivery failed");
    return { clientId, emailSent: false };
  }
}

async function setPassword({ token, password }) {
  const passwordHash = await bcrypt.hash(password, rounds);
  return transaction(async (db) => {
    const [rows] = await db.query(
      `SELECT it.id AS invite_id, c.id, c.name, c.email, c.gym_id
       FROM invite_tokens it JOIN clients c ON c.id = it.client_id
       WHERE it.token = ? AND it.used = 0 AND it.expires_at > UTC_TIMESTAMP()
       AND c.is_active = 1 AND c.password_hash IS NULL FOR UPDATE`, [hashToken(token)]);
    if (!rows.length) throw new HttpError(400, "Invalid or expired invite link. Please request a new one.");
    const account = rows[0];
    await db.query("UPDATE clients SET password_hash = ? WHERE id = ?", [passwordHash, account.id]);
    await db.query("UPDATE invite_tokens SET used = 1 WHERE client_id = ?", [account.id]);
    const user = publicUser(account, "client");
    return { user, session: await createSession(user, db) };
  });
}

async function logout(sessionId) {
  await pool.query("DELETE FROM auth_sessions WHERE id = ?", [sessionId]);
}
module.exports = { registerGym, login, inviteClient, setPassword, logout };
