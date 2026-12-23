require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("node:path");
const fs = require("node:fs");
const pool = require("./config/db");
const app = express();

if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
app.use(helmet({
  referrerPolicy: { policy: "no-referrer" },
  contentSecurityPolicy: { directives: {
    styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
    fontSrc: ["'self'", "https://fonts.gstatic.com"],
  }},
}));
const allowed = new Set([process.env.CLIENT_URL,
  ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:5173"])].filter(Boolean));
app.use("/api", cors({
  origin(origin, cb) {
    if (!origin || allowed.has(origin)) return cb(null, true);
    return cb(Object.assign(new Error("Origin not allowed."), { status: 403 }));
  },
  credentials: true,
  allowedHeaders: ["Content-Type", "X-GymFlow-Request"],
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
}));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  // Simple cross-site form submissions cannot set this custom header.
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      (req.get("X-GymFlow-Request") !== "1" ||
       (req.get("Origin") && !allowed.has(req.get("Origin"))))) {
    return res.status(403).json({ success: false, message: "Request not allowed." });
  }
  next();
});
app.use("/api",(req,res,next)=>{
  const started=Date.now();
  const id=require("node:crypto").randomUUID();
  res.set("X-Request-ID",id);
  res.on("finish",()=>{
    const duration=Date.now()-started;
    if(process.env.NODE_ENV!=="test"&&(duration>1000||res.statusCode>=500))
      console.warn(JSON.stringify({id,method:req.method,route:req.route?.path,status:res.statusCode,duration}));
  });
  next();
});
app.use(express.json({ limit: "100kb" }));
app.use("/api/account", require("./routes/account"));
app.use("/api/desk", require("./routes/desk"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/clients", require("./routes/clients"));
app.use("/api/plans", require("./routes/plans"));
app.use("/api/subscriptions", require("./routes/subscription"));
app.use("/api/payments", require("./routes/payments"));
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "OK" });
  } catch {
    res.status(503).json({ status: "UNAVAILABLE" });
  }
});
app.use("/api", (req, res) => res.status(404).json({ success: false, message: "Route not found." }));

const dist = path.resolve(__dirname, "../../client/dist");
if (fs.existsSync(path.join(dist, "index.html"))) {
  app.use(express.static(dist));
  app.get(/.*/, (req, res) => res.sendFile(path.join(dist, "index.html")));
}
app.use((req, res) => res.status(404).json({ success: false, message: "Route not found." }));
app.use(require("./middleware/error"));
module.exports = app;
