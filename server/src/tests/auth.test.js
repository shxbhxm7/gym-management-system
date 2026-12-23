// Runs without a live database; SQL and transaction logic are also covered by integration.test.js.
process.env.JWT_SECRET = "unit-test-secret-not-for-production-123456789";
process.env.JWT_EXPIRES_IN = "1h";
process.env.CLIENT_URL = "http://localhost:5173";

jest.mock("../config/db", () => ({ query: jest.fn(), getConnection: jest.fn() }));
jest.mock("../config/email", () => ({ sendInviteEmail: jest.fn() }));
const request = require("supertest");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const pool = require("../config/db");
const mail = require("../config/email");
const app = require("../app");
const { createSession } = require("../services/sessionService");
const transaction = require("../utils/transaction");

const account = { id: 5, gym_id: 2, name: "Test User", email: "member@example.test" };
const write = (req) => req.set("X-GymFlow-Request", "1");
const fakeConnection = () => ({
  query: jest.fn(), beginTransaction: jest.fn(), commit: jest.fn(), rollback: jest.fn(), release: jest.fn(),
});
const cookie = async role => {
  pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
  const session = await createSession({ ...account, role });
  return "gymflow_session=" + session.token;
};
beforeEach(() => jest.resetAllMocks());

test("health route is mounted and checks the database", async () => {
  pool.query.mockResolvedValueOnce([[{ "1": 1 }]]);
  expect((await request(app).get("/api/health")).status).toBe(200);
});
test("database failure returns 503 without SQL error", async () => {
  pool.query.mockRejectedValueOnce(new Error("private connection details"));
  const res = await request(app).get("/api/health");
  expect(res.status).toBe(503);
  expect(res.text).not.toContain("private");
});
test("unknown API route returns 404", async () => {
  expect((await request(app).get("/api/no-such-route")).status).toBe(404);
});
test("rejects arbitrary origins", async () => {
  const res = await request(app).get("/api/health").set("Origin", "https://evil.vercel.app");
  expect(res.status).toBe(403);
  expect(res.headers["access-control-allow-origin"]).toBeUndefined();
});
test("accepts configured frontend origin", async () => {
  pool.query.mockResolvedValueOnce([[{ "1": 1 }]]);
  const res = await request(app).get("/api/health").set("Origin", "http://localhost:5173");
  expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
});
test("requires CSRF header on state-changing routes", async () => {
  expect((await request(app).post("/api/auth/admin/login").send({})).status).toBe(403);
});
test("validates registration before querying the database", async () => {
  const res = await write(request(app).post("/api/auth/register-gym")).send({ gymName: "X", password: "short" });
  expect(res.status).toBe(400);
  expect(pool.query).not.toHaveBeenCalled();
});
test("admin login issues HttpOnly cookie without JWT in response", async () => {
  pool.query.mockResolvedValueOnce([[{ ...account, password_hash: await bcrypt.hash("correct-password", 4) }]])
    .mockResolvedValueOnce([{ affectedRows: 1 }]);
  const res = await write(request(app).post("/api/auth/admin/login")).send({ email: account.email, password: "correct-password" });
  expect(res.status).toBe(200);
  expect(res.body.user.role).toBe("admin");
  expect(res.body.token).toBeUndefined();
  expect(res.headers["set-cookie"][0]).toMatch(/HttpOnly/i);
  expect(res.headers["set-cookie"][0]).toMatch(/SameSite=Lax/i);
});
test("invalid credentials rejected", async () => {
  pool.query.mockResolvedValueOnce([[{ ...account, password_hash: await bcrypt.hash("correct-password", 4) }]]);
  expect((await write(request(app).post("/api/auth/admin/login")).send({ email: account.email, password: "wrong" })).status).toBe(401);
});
test("member login requires gym ID", async () => {
  expect((await write(request(app).post("/api/auth/client/login")).send({ email: account.email, password: "correct-password" })).status).toBe(400);
});
test("member login is gym scoped and inactive accounts denied", async () => {
  pool.query.mockResolvedValueOnce([[{ ...account, password_hash: await bcrypt.hash("correct-password", 4), is_active: 0 }]]);
  const res = await write(request(app).post("/api/auth/client/login")).send({ email: account.email, password: "correct-password", gymId: 2 });
  expect(res.status).toBe(401);
  expect(pool.query.mock.calls[0][1]).toEqual([account.email, 2]);
});
test("rejects missing, invalid, expired and revoked credentials", async () => {
  expect((await request(app).get("/api/auth/me")).status).toBe(401);
  expect((await request(app).get("/api/auth/me").set("Cookie", "gymflow_session=bogus")).status).toBe(401);
  const expired = jwt.sign({ id: 5, gym_id: 2, role: "client" }, process.env.JWT_SECRET, {
    algorithm: "HS256", issuer: "gymflow", audience: "gymflow-web", jwtid: "x", expiresIn: -1 });
  expect((await request(app).get("/api/auth/me").set("Cookie", "gymflow_session=" + expired)).status).toBe(401);
  const c = await cookie("client");
  pool.query.mockResolvedValueOnce([[]]);
  expect((await request(app).get("/api/auth/me").set("Cookie", c)).status).toBe(401);
});
test("member cannot access admin-only data", async () => {
  const c = await cookie("client");
  pool.query.mockResolvedValueOnce([[account]]);
  expect((await request(app).get("/api/clients").set("Cookie", c)).status).toBe(403);
});
test("member cannot read a different member's subscriptions or payments", async () => {
  const c = await cookie("client");
  pool.query.mockResolvedValueOnce([[account]]).mockResolvedValueOnce([[account]]);
  expect((await request(app).get("/api/subscriptions/6").set("Cookie", c)).status).toBe(403);
  expect((await request(app).get("/api/payments/client/6").set("Cookie", c)).status).toBe(403);
});
test("member can read own subscriptions", async () => {
  const c = await cookie("client");
  pool.query.mockResolvedValueOnce([[account]]).mockResolvedValueOnce([[account]]).mockResolvedValueOnce([[]]);
  const r = await request(app).get("/api/subscriptions/5").set("Cookie", c);
  expect(r.status).toBe(200);
  expect(r.body.data.subscriptions).toEqual([]);
});
test("admin can't read another gym's client", async () => {
  const c = await cookie("admin");
  pool.query.mockResolvedValueOnce([[account]]).mockResolvedValueOnce([[]]);
  expect((await request(app).get("/api/clients/999").set("Cookie", c)).status).toBe(404);
  expect(pool.query.mock.calls.at(-1)[1]).toEqual(["999", 2]);
});
test("logout deletes the server session and clears cookie", async () => {
  const c = await cookie("admin");
  pool.query.mockResolvedValueOnce([[account]]).mockResolvedValueOnce([{ affectedRows: 1 }]);
  const res = await write(request(app).post("/api/auth/logout").set("Cookie", c));
  expect(res.status).toBe(200);
  expect(pool.query.mock.calls.at(-1)[0]).toContain("DELETE FROM auth_sessions");
  expect(res.headers["set-cookie"][0]).toContain("gymflow_session=;");
});
test("invite creation hashes token and reports mail failure", async () => {
  const c = await cookie("admin");
  const db = fakeConnection();
  pool.query.mockResolvedValueOnce([[account]]);
  pool.getConnection.mockResolvedValueOnce(db);
  db.query.mockResolvedValueOnce([[]]).mockResolvedValueOnce([{ insertId: 42 }])
    .mockResolvedValueOnce([{}]).mockResolvedValueOnce([{}]);
  mail.sendInviteEmail.mockRejectedValueOnce(new Error("email failure"));
  const res = await write(request(app).post("/api/auth/invite-client").set("Cookie", c)).send({ name: "Member", email: "new@example.test" });
  expect(res.status).toBe(201);
  expect(res.body.emailSent).toBe(false);
  const rawToken = mail.sendInviteEmail.mock.calls[0][2];
  expect(db.query.mock.calls[3][1][1]).toBe(crypto.createHash("sha256").update(rawToken).digest("hex"));
  expect(res.text).not.toContain(rawToken);
  expect(db.commit).toHaveBeenCalledTimes(1);
});
test("password activation uses a transaction and invalidates consumed tokens", async () => {
  const db = fakeConnection();
  pool.getConnection.mockResolvedValueOnce(db);
  db.query.mockResolvedValueOnce([[{ ...account, invite_id: 3 }]]).mockResolvedValueOnce([{}]).mockResolvedValueOnce([{}]).mockResolvedValueOnce([{}]);
  const res = await write(request(app).post("/api/auth/set-password")).send({ token: "a".repeat(64), password: "new-password" });
  expect(res.status).toBe(200);
  expect(db.query.mock.calls[2][0]).toContain("used = 1");
  expect(db.commit).toHaveBeenCalled();
  expect(db.release).toHaveBeenCalled();
});
test("transaction rolls back and releases on failure", async () => {
  const db = fakeConnection();
  pool.getConnection.mockResolvedValueOnce(db);
  await expect(transaction(async () => { throw new Error("insert failed"); })).rejects.toThrow("insert failed");
  expect(db.commit).not.toHaveBeenCalled();
  expect(db.rollback).toHaveBeenCalled();
  expect(db.release).toHaveBeenCalled();
});
test("payment failure rolls back membership assignment", async () => {
  const c = await cookie("admin");
  pool.query.mockResolvedValueOnce([[account]]);
  const db = fakeConnection();
  pool.getConnection.mockResolvedValueOnce(db);
  db.query.mockResolvedValueOnce([[{ id: 5, name: "Member", is_active: 1 }]])
    .mockResolvedValueOnce([[{ id: 1, duration_in_months: 1, price: "1000.00" }]])
    .mockResolvedValueOnce([[]]).mockResolvedValueOnce([[]]).mockResolvedValueOnce([{ insertId: 9 }])
    .mockRejectedValueOnce(new Error("payment failed"));
  const res = await write(request(app).post("/api/subscriptions").set("Cookie", c))
    .send({ client_id: 5, plan_id: 1, start_date: "2027-01-31", payment_method: "cash" });
  expect(res.status).toBe(500);
  expect(db.query.mock.calls[4][1][3]).toBe("2027-02-28");
  expect(db.rollback).toHaveBeenCalled();
  expect(db.commit).not.toHaveBeenCalled();
});

test("admin payment listing selects the stored method and note for the signed-in gym", async () => {
  const c = await cookie("admin");
  const payment = { id: 7, payment_method: "upi", reference_note: "Receipt 123" };
  pool.query.mockResolvedValueOnce([[account]]).mockResolvedValueOnce([[{total: 1}]]).mockResolvedValueOnce([[payment]]);
  const response = await request(app).get("/api/payments").set("Cookie", c);
  expect(response.status).toBe(200);
  expect(response.body.data).toEqual([payment]);
  const [sql, params] = pool.query.mock.calls.at(-1);
  expect(sql).toContain("p.reference_note");
  expect(sql).toContain("p.payment_method");
  expect(params[0]).toBe(account.gym_id);
});

test("guest session lookup never grants access to protected routes", async () => {
  for (const cookie of ["", "gymflow_session=bad"]) {
    await request(app).get("/api/auth/session").set("Cookie", cookie)
      .expect(200, {success: true, user: null});
    await request(app).get("/api/clients").set("Cookie", cookie).expect(401);
  }
});
