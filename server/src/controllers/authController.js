const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const pool = require("../config/db");
const { sendInviteEmail } = require("../config/email");

// Helper: generate JWT token
const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};

// ==========================================
// POST /api/auth/register-gym
// Register a new gym + create admin account
// ==========================================
const registerGym = async (req, res, next) => {
  try {
    const { gymName, adminName, adminEmail, password } = req.body;

    // Check if admin email already exists
    const [existingAdmin] = await pool.query(
      "SELECT id FROM admins WHERE email = ?",
      [adminEmail],
    );

    if (existingAdmin.length > 0) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // Hash password — never store plaintext
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Insert gym first (admin references gym via foreign key)
    const [gymResult] = await pool.query(
      "INSERT INTO gyms (name, owner_email) VALUES (?, ?)",
      [gymName, adminEmail],
    );

    const gymId = gymResult.insertId;

    // Insert admin
    const [adminResult] = await pool.query(
      "INSERT INTO admins (gym_id, name, email, password_hash) VALUES (?, ?, ?, ?)",
      [gymId, adminName, adminEmail, passwordHash],
    );

    // Generate JWT
    const token = generateToken({
      id: adminResult.insertId,
      role: "admin",
      gym_id: gymId,
    });

    res.status(201).json({
      success: true,
      message: "Gym registered successfully.",
      token,
      user: {
        id: adminResult.insertId,
        name: adminName,
        email: adminEmail,
        role: "admin",
        gym_id: gymId,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// POST /api/auth/admin/login
// ==========================================
const adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find admin by email
    const [admins] = await pool.query("SELECT * FROM admins WHERE email = ?", [
      email,
    ]);

    if (admins.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const admin = admins[0];

    // Compare password with hash
    const passwordMatch = await bcrypt.compare(password, admin.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Generate JWT
    const token = generateToken({
      id: admin.id,
      role: "admin",
      gym_id: admin.gym_id,
    });

    res.json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: "admin",
        gym_id: admin.gym_id,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// POST /api/auth/client/login
// ==========================================
const clientLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find client by email
    const [clients] = await pool.query(
      "SELECT * FROM clients WHERE email = ?",
      [email],
    );

    if (clients.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const client = clients[0];

    // Check if client has set their password yet
    if (!client.password_hash) {
      return res.status(401).json({
        success: false,
        message:
          "Please set your password using the invite link sent to your email.",
      });
    }

    const passwordMatch = await bcrypt.compare(password, client.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = generateToken({
      id: client.id,
      role: "client",
      gym_id: client.gym_id,
    });

    res.json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: client.id,
        name: client.name,
        email: client.email,
        role: "client",
        gym_id: client.gym_id,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// POST /api/auth/invite-client
// Admin adds a client → system sends invite
// Protected: admin only
// ==========================================
const inviteClient = async (req, res, next) => {
  try {
    const { name, email } = req.body;
    const gymId = req.user.gym_id; // From JWT payload

    // Check duplicate email within this gym
    const [existing] = await pool.query(
      "SELECT id FROM clients WHERE email = ? AND gym_id = ?",
      [email, gymId],
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "A client with this email already exists in your gym.",
      });
    }

    // Create client (no password yet)
    const [clientResult] = await pool.query(
      "INSERT INTO clients (gym_id, name, email) VALUES (?, ?, ?)",
      [gymId, name, email],
    );

    const clientId = clientResult.insertId;

    // Generate secure random token
    const token = crypto.randomBytes(32).toString("hex");

    // Token expires in 24 hours
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Invalidate any existing unused tokens for this client
    await pool.query(
      "UPDATE invite_tokens SET used = 1 WHERE client_id = ? AND used = 0",
      [clientId],
    );

    // Store new token
    await pool.query(
      "INSERT INTO invite_tokens (client_id, token, expires_at) VALUES (?, ?, ?)",
      [clientId, token, expiresAt],
    );

    // Send invite email — non-blocking. The client record already exists;
    // email delivery shouldn't hold up the admin's request or fail the
    // whole operation if the mail server is slow or unreachable.
    sendInviteEmail(email, name, token).catch((err) => {
      console.error(`❌ Failed to send invite email to ${email}:`, err.message);
    });

    res.status(201).json({
      success: true,
      message: `Invite created for ${email}. Email delivery in progress.`,
      clientId,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// POST /api/auth/set-password
// Client sets password via invite token
// ==========================================
const setPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    // Find valid token
    const [tokens] = await pool.query(
      `SELECT it.*, c.id as client_id, c.gym_id, c.name, c.email 
       FROM invite_tokens it
       JOIN clients c ON it.client_id = c.id
       WHERE it.token = ? 
       AND it.used = 0 
       AND it.expires_at > NOW()`,
      [token],
    );

    if (tokens.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired invite link. Please request a new one.",
      });
    }

    const tokenRecord = tokens[0];

    // Hash the new password
    const passwordHash = await bcrypt.hash(password, 12);

    // Update client's password
    await pool.query("UPDATE clients SET password_hash = ? WHERE id = ?", [
      passwordHash,
      tokenRecord.client_id,
    ]);

    // Mark token as used
    await pool.query("UPDATE invite_tokens SET used = 1 WHERE id = ?", [
      tokenRecord.id,
    ]);

    // Generate JWT so client is immediately logged in
    const jwtToken = generateToken({
      id: tokenRecord.client_id,
      role: "client",
      gym_id: tokenRecord.gym_id,
    });

    res.json({
      success: true,
      message: "Password set successfully. You are now logged in.",
      token: jwtToken,
      user: {
        id: tokenRecord.client_id,
        name: tokenRecord.name,
        email: tokenRecord.email,
        role: "client",
        gym_id: tokenRecord.gym_id,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerGym,
  adminLogin,
  clientLogin,
  inviteClient,
  setPassword,
};
