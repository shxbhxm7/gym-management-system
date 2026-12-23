require("dotenv").config();
if(!process.env.CLIENT_URL && process.env.RENDER_EXTERNAL_URL) process.env.CLIENT_URL=process.env.RENDER_EXTERNAL_URL.replace(/\/$/,"");
const required = ["JWT_SECRET","CLIENT_URL",...(process.env.DATABASE_URL ? [] : ["DB_HOST","DB_USER","DB_NAME"])];
const missing = required.filter(key => !process.env[key]);
if (missing.length) throw new Error("Missing environment variables: " + missing.join(", "));
if (process.env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET must be at least 32 characters.");
if (!/^\d+[smhd]$/.test(process.env.JWT_EXPIRES_IN || "1h")) throw new Error("Set JWT_EXPIRES_IN, e.g. 1h.");
const origin = new URL(process.env.CLIENT_URL);
if (origin.origin !== process.env.CLIENT_URL || !["http:", "https:"].includes(origin.protocol) ||
    (process.env.NODE_ENV === "production" && origin.protocol !== "https:")) throw new Error("CLIENT_URL must be an origin; use HTTPS in production.");
if(process.env.NODE_ENV==="production" && (process.env.RESEND_API_KEY || process.env.EMAIL_FROM)) require("./config/sender")();
const app = require("./app");
const pool = require("./config/db");
async function start() {
  if(process.env.INIT_SCHEMA==="true") await require("./config/hosted").initialize(pool);
  await pool.query("SELECT 1 FROM gym_settings LIMIT 1");
  if(process.env.RESEND_API_KEY && process.env.EMAIL_FROM){
    const tick = () => require("./services/desk").reminders().catch(()=>console.error("Reminder worker failed"));
    tick();
    setInterval(tick, 1800000).unref();
  }
  const server = app.listen(Number(process.env.PORT || 5000), "0.0.0.0", () => console.log("GymFlow API listening"));
  const shutdown = () => server.close(async () => { await pool.end(); process.exit(0); });
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}
start().catch(error => { console.error("Server startup failed:", error.code || error.name); process.exit(1); });
