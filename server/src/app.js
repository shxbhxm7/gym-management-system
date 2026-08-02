const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
require("dotenv").config();

const app = express();

// Skip ngrok browser warning
app.use((req, res, next) => {
  res.setHeader('ngrok-skip-browser-warning', 'true');
  next();
});

// Security middleware
app.use(helmet());

// CORS - allow requests from React frontend (local + Vercel prod/preview)
const staticAllowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "https://gym-management-system-ashen-one.vercel.app",
  "https://gym-management-system-git-main-shubhp1.vercel.app", // your main production frontend URL
].filter(Boolean); // removes undefined if CLIENT_URL isn't set

const isVercelPreview = (origin) => {
  try {
    const hostname = new URL(origin).hostname;
    // Matches any *.vercel.app subdomain (previews + prod if hosted on vercel.app)
    return hostname.endsWith(".vercel.app");
  } catch {
    return false;
  }
};

app.use(cors({
  origin: function(origin, callback) {
    if (!origin) return callback(null, true);
    const allowedOrigins = [
      'https://gym-management-system-ashen-one.vercel.app',
      'https://gym-management-system-git-main-shubhp1.vercel.app',
      'http://localhost:5173',
      'http://localhost:3000'
    ];
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true); // temporarily allow all
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'ngrok-skip-browser-warning']
}));
// 404 handler - must be after all routes
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.url} not found`,
  });
});

// Global error handler - must be last
const errorHandler = require("./middleware/error");
app.use(errorHandler);

module.exports = app;
