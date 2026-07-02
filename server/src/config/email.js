const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

const verifyEmailConnection = async () => {
  if (!process.env.RESEND_API_KEY) {
    console.error("❌ Email service failed: RESEND_API_KEY not set");
    return;
  }
  console.log("✅ Email service (Resend) ready");
};

const sendInviteEmail = async (toEmail, clientName, token) => {
  const inviteUrl = `${process.env.CLIENT_URL}/set-password?token=${token}`;

  await resend.emails.send({
    from: "GymFlow <onboarding@resend.dev>",
    to: toEmail,
    subject: "Welcome to GymFlow — Set Your Password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #F5A623;">Welcome to GymFlow, ${clientName}!</h2>
        <p>Your gym admin has added you. Click below to set your password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${inviteUrl}"
             style="background-color: #F5A623; color: #000; padding: 14px 28px;
                    text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: bold;">
            Set My Password
          </a>
        </div>
        <p style="color: #666; font-size: 14px;">This link expires in 24 hours.</p>
        <p style="color: #666; font-size: 14px;">Or copy: <a href="${inviteUrl}">${inviteUrl}</a></p>
      </div>
    `,
  });

  console.log(`✅ Invite email sent to ${toEmail}`);
};

module.exports = { verifyEmailConnection, sendInviteEmail };
