const app = require("./app");
const pool = require("./config/db");
const { verifyEmailConnection } = require("./config/email");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Test database connection
    const connection = await pool.getConnection();
    console.log("✅ Database connected successfully");
    connection.release();
  } catch (error) {
    console.error("❌ Database connection failed:", error.message);
    process.exit(1);
  }

  try {
    // Test email connection, but do not block startup if email is not configured
    await verifyEmailConnection();
  } catch (error) {
    console.warn(
      "⚠️ Email service check failed, continuing without email verification.",
    );
  }

  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  });
};

startServer();
