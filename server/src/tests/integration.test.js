const run = process.env.RUN_DB_TESTS === "1" ? describe : describe.skip;
jest.mock("../config/email", () => ({ sendInviteEmail: jest.fn().mockResolvedValue(undefined) }));
const request = require("supertest");
const crypto = require("node:crypto");
const pool = require("../config/db");
const app = require("../app");
const mail = require("../config/email");
const write = req => req.set("X-GymFlow-Request", "1");
const unique = () => crypto.randomUUID() + "@example.test";

run("MySQL end-to-end", () => {
  jest.setTimeout(30000);
  const gymIds = [];
  let admin, otherAdmin, member, gymId, memberId, token, planId;
  const email = unique();
  beforeAll(async () => {
    admin = request.agent(app);
    otherAdmin = request.agent(app);
    member = request.agent(app);
    for (const agent of [admin, otherAdmin]) {
      const res = await write(agent.post("/api/auth/register-gym")).send({
        gymName: "Integration gym", adminName: "Owner", adminEmail: unique(), password: "Integration-pass-123"
      });
      expect(res.status).toBe(201);
      gymIds.push(res.body.user.gym_id);
    }
    gymId = gymIds[0];
  });
  afterAll(async () => {
    if (gymIds.length) await pool.query("DELETE FROM gyms WHERE id IN (?)", [gymIds]);
    await pool.end();
  });
  test("create invite, activate account, reject replay and scope member access", async () => {
    const invite = await write(admin.post("/api/auth/invite-client")).send({ name: "Member", email });
    expect(invite.status).toBe(201);
    memberId = invite.body.clientId;
    token = mail.sendInviteEmail.mock.calls.at(-1)[2];
    const setup = await write(member.post("/api/auth/set-password")).send({ token, password: "Member-pass-123" });
    expect(setup.status).toBe(200);
    expect((await write(request(app).post("/api/auth/set-password")).send({ token, password: "Different-pass-123" })).status).toBe(400);
    expect((await member.get("/api/subscriptions/" + memberId)).status).toBe(200);
    expect((await member.get("/api/payments/client/" + memberId)).status).toBe(200);
    expect((await member.get("/api/clients")).status).toBe(403);
    expect((await otherAdmin.get("/api/clients/" + memberId)).status).toBe(404);
  });
  test("plan creation, assignment, payment and tenant isolation", async () => {
    const plan = await write(admin.post("/api/plans")).send({ name: "Monthly", duration_in_months: 1, price: "1200.00" });
    expect(plan.status).toBe(201);
    planId = plan.body.planId;
    const date = new Date().toISOString().slice(0, 10);
    const details = { client_id: memberId, plan_id: planId, start_date: date, payment_method: "cash" };
    expect((await write(otherAdmin.post("/api/subscriptions")).send(details)).status).toBe(404);
    expect((await write(admin.post("/api/subscriptions")).send(details)).status).toBe(201);
    expect((await write(admin.post("/api/subscriptions")).send(details)).status).toBe(409);
    const payments = await member.get("/api/payments/client/" + memberId);
    expect(payments.body.data.payments).toHaveLength(1);
  });
  test("logout invalidates session; login then deactivation revokes access", async () => {
    expect((await write(member.post("/api/auth/logout"))).status).toBe(200);
    expect((await member.get("/api/auth/me")).status).toBe(401);
    expect((await write(member.post("/api/auth/client/login")).send({ email, gymId, password: "Member-pass-123" })).status).toBe(200);
    expect((await write(admin.delete("/api/clients/" + memberId))).status).toBe(200);
    expect((await member.get("/api/auth/me")).status).toBe(401);
    expect((await write(member.post("/api/auth/client/login")).send({ email, gymId, password: "Member-pass-123" })).status).toBe(401);
  });
});
