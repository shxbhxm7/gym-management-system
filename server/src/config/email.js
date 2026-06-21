const { Resend } = require("resend");
require("dotenv").config();

const resend = new Resend(process.env.RESEND_API_KEY);

// Verify config on startup (no live connection needed — just check the key exists)
const verifyEmailConnection = async () => {
  try {
    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not set");
    }
    console.log("✅ Email service (Resend) configured");
  } catch (error) {
    console.error("❌ Email service configuration failed:", error.message);
  }
};

// Sends the invite email to a new client
const sendInviteEmail = async (email, name, token) => {
  const inviteLink = `${process.env.CLIENT_URL}/set-password?token=${token}`;

  try {
    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev",
      to: email,
      subject: "You're invited to join your gym!",
      html: `
        <p>Hi ${name},</p>
        <p>You've been invited to set up your account. Click the link below to set your password:</p>
        <p><a href="${inviteLink}">${inviteLink}</a></p>
        <p>This link expires in 24 hours.</p>
      `,
    });
  } catch (error) {
    console.error("❌ Failed to send invite email:", error.message);
    throw error;
  }
};

module.exports = { sendInviteEmail, verifyEmailConnection };
