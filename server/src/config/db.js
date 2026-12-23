const mysql = require("mysql2/promise");
require("dotenv").config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  timezone: "Z",
  dateStrings: true,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 100,
  ...(process.env.DATABASE_URL ? require("./hosted").hostedDatabase(process.env.DATABASE_URL) : {}),
});

// Use the same business day for billing, attendance and reminders. Sessions use UTC_TIMESTAMP.
pool.on("connection", connection => connection.query("SET time_zone = '+05:30'"));
module.exports = pool;
