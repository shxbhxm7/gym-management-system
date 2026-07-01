const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
require("dotenv").config();

const app = express();

// Security middleware
app.use(helmet());

// CORS - allow requests from React frontend (local + Vercel prod/preview)
const staticAllowedOrigins = [
  "http://localhost:5173",
  process.env.CLIENT_URL, // your main production frontend URL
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

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser requests (curl, Postman, server-to-server)
      if (!origin) return callback(null, true);

      if (staticAllowedOrigins.includes(origin) || isVercelPreview(origin)) {
        return callback(null, true);
      }

      console.warn(`❌ Blocked by CORS: ${origin}`);
      return callback(
        new Error("CORS policy does not allow access from this origin"),
      );
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/clients", require("./routes/clients"));
app.use("/api/plans", require("./routes/plans"));
app.use("/api/subscriptions", require("./routes/subscription.js"));
app.use("/api/payments", require("./routes/payments"));

// Health check route
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Gym Management API is running",
    timestamp: new Date().toISOString(),
  });
});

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
