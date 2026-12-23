const jwt = require("jsonwebtoken");
const crypto = require("node:crypto");
const pool = require("../config/db");

const COOKIE = "gymflow_session";
const options = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api",
});
const signOptions = { algorithm: "HS256", issuer: "gymflow", audience: "gymflow-web" };

const publicUser = (account, role) => ({
  id: account.id, gym_id: account.gym_id, name: account.name,
  email: account.email, role,
});

async function createSession(user, db = pool) {
  const jti = crypto.randomUUID();
  const token = jwt.sign({ id: user.id, role: user.role, gym_id: user.gym_id },
    process.env.JWT_SECRET, {
      ...signOptions, jwtid: jti, expiresIn: process.env.JWT_EXPIRES_IN || "1h",
    });
  const expiresAt = new Date(jwt.decode(token).exp * 1000);
  await db.query("INSERT INTO auth_sessions (id, user_id, gym_id, role, expires_at) VALUES (?, ?, ?, ?, ?)",
    [jti, user.id, user.gym_id, user.role, expiresAt]);
  return { token, expiresAt };
}

function setSessionCookie(res, session) {
  res.cookie(COOKIE, session.token, { ...options(), expires: session.expiresAt });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE, options());
}

function readToken(req) {
  const cookies = (req.headers.cookie || "").split(";");
  const entry = cookies.find((part) => part.trim().startsWith(COOKIE + "="));
  if (!entry) return null;
  return entry.trim().slice(COOKIE.length + 1);
}

function verifySessionToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: [signOptions.algorithm], issuer: signOptions.issuer, audience: signOptions.audience,
  });
}

module.exports = { publicUser, createSession, setSessionCookie, clearSessionCookie, readToken, verifySessionToken };
