const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false, // true for port 465, false for 587
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Verify connection on startup
const verifyEmailConnection = async () => {
  try {
    await transporter.verify();
    console.log("✅ Email service connected successfully");
  } catch (error) {
    console.error("❌ Email service connection failed:", error.message);
  }
};

// Send invite email
const sendInviteEmail = async (toEmail, clientName, token) => {
  const inviteUrl = `${process.env.CLIENT_URL}/set-password?token=${token}`;

  const mailOptions = {
    from: `"GymFlow" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: "Welcome to GymFlow — Set Your Password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Welcome to GymFlow, ${clientName}!</h2>
        <p>Your gym admin has added you to GymFlow. Click the button below to set your password and access your membership details.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${inviteUrl}" 
             style="background-color: #4CAF50; color: white; padding: 14px 28px; 
                    text-decoration: none; border-radius: 6px; font-size: 16px;">
            Set My Password
          </a>
        </div>
        <p style="color: #666; font-size: 14px;">
          This link expires in 24 hours. If you didn't expect this email, you can safely ignore it.
        </p>
        <p style="color: #666; font-size: 14px;">
          Or copy this link: <a href="${inviteUrl}">${inviteUrl}</a>
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
  console.log(`✅ Invite email sent to ${toEmail}`);
};

// Send password reset email (for future use)
const sendPasswordResetEmail = async (toEmail, name, token) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${token}`;

  const mailOptions = {
    from: `"GymFlow" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: "GymFlow — Password Reset Request",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Password Reset Request</h2>
        <p>Hi ${name}, we received a request to reset your password.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}"
             style="background-color: #2196F3; color: white; padding: 14px 28px;
                    text-decoration: none; border-radius: 6px; font-size: 16px;">
            Reset Password
          </a>
        </div>
        <p style="color: #666; font-size: 14px;">
          This link expires in 1 hour. If you didn't request this, ignore this email.
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
  console.log(`✅ Password reset email sent to ${toEmail}`);
};

module.exports = {
  verifyEmailConnection,
  sendInviteEmail,
  sendPasswordResetEmail,
};
