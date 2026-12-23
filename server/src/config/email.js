const sender=require("./sender");
const { Resend } = require("resend");

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);

async function sendInviteEmail(toEmail, clientName, token, gymId) {
  const from = sender();
  const resend = new Resend(process.env.RESEND_API_KEY);
  const url = new URL("/set-password", process.env.CLIENT_URL);
  // A URL fragment keeps the invitation secret out of HTTP access logs and referrers.
  url.hash = new URLSearchParams({ token }).toString();
  const { error } = await resend.emails.send({
    from,
    to: toEmail,
    subject: "Welcome to GymFlow — Set your password",
    html: `<h2>Welcome to GymFlow, ${escapeHtml(clientName)}!</h2>
      <p>Your Gym ID is <strong>${gymId}</strong>. Use it when signing in.</p>
      <p><a href="${escapeHtml(url.toString())}">Set your password</a> within 24 hours.</p>`,
  });
  if (error) throw new Error("Email provider rejected invitation");
}
module.exports = { sendInviteEmail };

module.exports.sendText = async function(to, subject, text, key) {
  const from = sender();
  const {error} = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from, to, subject, text
  }, key ? {idempotencyKey:key} : {});
  if (error) throw new Error("Mail rejected");
};
