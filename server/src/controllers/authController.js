const auth = require("../services/authService");
const { setSessionCookie, clearSessionCookie } = require("../services/sessionService");

function respondWithSession(res, result, status = 200) {
  setSessionCookie(res, result.session);
  return res.status(status).json({ success: true, user: result.user });
}
const registerGym = async (req, res) => respondWithSession(res, await auth.registerGym(req.body), 201);
const loginFor = (role) => async (req, res) => respondWithSession(res, await auth.login(role, req.body));
const setPassword = async (req, res) => respondWithSession(res, await auth.setPassword(req.body));
const inviteClient = async (req, res) => {
  const result = await auth.inviteClient(req.user.gym_id, req.body,req.user);
  res.status(201).json({ success: true, ...result,
    message: result.activationLink ? "Share the activation link privately." : result.emailSent ? "Invitation sent." : "Client saved, but email delivery failed. Retry the invitation." });
};
const me = (req, res) => res.json({ success: true, user: req.user });
const logout = async (req, res) => {
  await auth.logout(req.sessionId);
  clearSessionCookie(res);
  res.json({ success: true });
};
module.exports = { registerGym, adminLogin: loginFor("admin"), clientLogin: loginFor("client"), setPassword, inviteClient, me, logout };
