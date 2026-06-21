const request = require("supertest");
const app = require("../app");
const pool = require("../config/db"); // added for cleanup

describe("Auth API", () => {
  // Seed the admin account these tests depend on —
  // CI starts with an empty DB, so we can't assume this account exists.
  beforeAll(async () => {
    await request(app).post("/api/auth/register-gym").send({
      gymName: "FitZone",
      adminName: "Shubham",
      adminEmail: "shubham2@fitzone.com",
      password: "Admin123!",
    });
  });

  // Test 1: Health check
  test("GET /api/health should return 200", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("OK");
  });

  // Test 2: Admin login with correct credentials
  test("POST /api/auth/admin/login - correct credentials returns token", async () => {
    const res = await request(app)
      .post("/api/auth/admin/login")
      .send({ email: "shubham2@fitzone.com", password: "Admin123!" });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe("admin");
  });

  // Test 3: Admin login with wrong password
  test("POST /api/auth/admin/login - wrong password returns 401", async () => {
    const res = await request(app)
      .post("/api/auth/admin/login")
      .send({ email: "shubham2@fitzone.com", password: "wrongpassword" });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Invalid email or password.");
  });

  // Test 4: Admin login with wrong email
  test("POST /api/auth/admin/login - wrong email returns 401", async () => {
    const res = await request(app)
      .post("/api/auth/admin/login")
      .send({ email: "nobody@nowhere.com", password: "Admin123!" });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  // Test 5: Protected route without token returns 401
  test("POST /api/auth/invite-client - no token returns 401", async () => {
    const res = await request(app)
      .post("/api/auth/invite-client")
      .send({ name: "Test", email: "test@test.com" });

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe("Access denied. No token provided.");
  });

  // Test 6: Set password with invalid token returns 400
  test("POST /api/auth/set-password - invalid token returns 400", async () => {
    const res = await request(app)
      .post("/api/auth/set-password")
      .send({ token: "fakeinvalidtoken123", password: "NewPass123!" });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  // Test 7: Register gym with duplicate email returns 409
  test("POST /api/auth/register-gym - duplicate email returns 409", async () => {
    const res = await request(app).post("/api/auth/register-gym").send({
      gymName: "Test Gym",
      adminName: "Test Admin",
      adminEmail: "shubham2@fitzone.com",
      password: "Test123!",
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });
});

describe("Clients API", () => {
  let adminToken;

  // Get token before tests
  beforeAll(async () => {
    const res = await request(app)
      .post("/api/auth/admin/login")
      .send({ email: "shubham2@fitzone.com", password: "Admin123!" });

    adminToken = res.body.token;
  });

  // Test 8: Get clients with valid token
  test("GET /api/clients - with token returns client list", async () => {
    const res = await request(app)
      .get("/api/clients")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toBeDefined();
  });

  // Test 9: Get clients without token returns 401
  test("GET /api/clients - without token returns 401", async () => {
    const res = await request(app).get("/api/clients");

    expect(res.statusCode).toBe(401);
  });

  // Test 10: Get single client that doesn't exist returns 404
  test("GET /api/clients/99999 - non-existent client returns 404", async () => {
    const res = await request(app)
      .get("/api/clients/99999")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(404);
  });
});

describe("Plans API", () => {
  let adminToken;

  beforeAll(async () => {
    const res = await request(app)
      .post("/api/auth/admin/login")
      .send({ email: "shubham2@fitzone.com", password: "Admin123!" });

    adminToken = res.body.token;
  });

  // Test 11: Get plans returns array
  test("GET /api/plans - returns plans array", async () => {
    const res = await request(app)
      .get("/api/plans")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

// Cleanup after all tests
afterAll(async () => {
  await pool.end();
});