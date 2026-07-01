const app = require('./app');
const pool = require('./config/db');
const { verifyEmailConnection } = require('./config/config/email');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Test database connection
    const connection = await pool.getConnection();
    console.log('✅ Database connected successfully');
    connection.release();

    // Test email connection — non-blocking, won't crash server if it fails
    verifyEmailConnection().catch(err => {
      console.error('❌ Email service connection failed:', err.message);
    });

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
    });

  } catch (error) {
    console.error('❌ Failed to connect to database:', error.message);
    process.exit(1);
  }
};

startServer();