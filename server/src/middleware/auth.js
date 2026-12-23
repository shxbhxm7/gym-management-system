const pool = require("../config/db");
const { readToken, verifySessionToken, clearSessionCookie, publicUser } = require("../services/sessionService");

const unauthorized = (res) => {
  if (res.locals.optionalSession) return res.json({ success: true, user: null });
  clearSessionCookie(res);
  return res.status(401).json({ success: false, message: "Authentication required. Please log in." });
};

async function verifyToken(req, res, next) {
  const token = readToken(req);
  if (!token) return unauthorized(res);
  let claims;
  try {
    claims = verifySessionToken(token);
    if (!["admin", "client"].includes(claims.role) || !claims.jti ||
        !Number.isInteger(claims.id) || !Number.isInteger(claims.gym_id)) return unauthorized(res);
  } catch {
    return unauthorized(res);
  }
  try {
    const table = claims.role === "admin" ? "admins" : "clients";
    const [rows] = await pool.query(
      `SELECT u.id, u.gym_id, u.name, u.email
       FROM auth_sessions s JOIN ${table} u ON u.id = s.user_id AND u.gym_id = s.gym_id
       WHERE s.id = ? AND s.user_id = ? AND s.gym_id = ? AND s.role = ?
       AND s.expires_at > UTC_TIMESTAMP() ${claims.role === "client" ? "AND u.is_active = 1" : ""}`,
      [claims.jti, claims.id, claims.gym_id, claims.role]);
    if (!rows.length) return unauthorized(res);
    req.user = publicUser(rows[0], claims.role);
    req.sessionId = claims.jti;
    next();
  } catch (error) {
    next(error);
  }
}

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return unauthorized(res);
  if (!roles.includes(req.user.role)) return res.status(403).json({ success: false, message: "Access denied." });
  next();
};

function requireClientSelfOrAdmin(req, res, next) {
  if (req.user.role === "admin" ||
      (req.user.role === "client" && String(req.user.id) === req.params.clientId)) return next();
  return res.status(403).json({ success: false, message: "Access denied." });
}

module.exports = { verifyToken, requireRole, requireClientSelfOrAdmin };
