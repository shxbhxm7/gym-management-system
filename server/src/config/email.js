const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  // Without these, a slow/unreachable SMTP server can hang the connection
  // indefinitely, which blocks any request that awaits sendMail().
  connectionTimeout: 10000, // 10s to establish TCP connection
  greetingTimeout: 10000, // 10s to receive SMTP greeting
  socketTimeout: 15000, // 15s of inactivity before giving up
});

const verifyEmailConnection = async () => {
  try {
    await transporter.verify();
    console.log("✅ Email service connected successfully");
  } catch (error) {
    console.error("❌ Email service connection failed:", error.message);
  }
};

const sendInviteEmail = async (toEmail, clientName, token) => {
  const inviteUrl = `${process.env.CLIENT_URL}/set-password?token=${token}`;

  const mailOptions = {
    from: `"GymFlow" <${process.env.EMAIL_USER}>`,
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
  };

  await transporter.sendMail(mailOptions);
  console.log(`✅ Invite email sent to ${toEmail}`);
};

module.exports = { verifyEmailConnection, sendInviteEmail };
