const run = process.env.RUN_DB_TESTS === "1" ? describe : describe.skip;
jest.mock("../config/email", () => ({
  sendText: jest.fn(),
  sendInviteEmail: jest.fn(),
}));
const request = require("supertest");
const app = require("../app");
const pool = require("../config/db");
const mail = require("../config/email");
const { reminders } = require("../services/desk");
const { runRenewalScan } = require("../services/renewalScheduler");
const { randomUUID } = require("crypto");
const post = (a, url, data = {}) =>
  a
    .post("/api/" + url)
    .set("X-GymFlow-Request", "1")
    .send(data);
run("Membership operations", () => {
  jest.setTimeout(30000);
  const a = request.agent(app),
    b = request.agent(app),
    m = request.agent(app),
    ids = [];
  const email = randomUUID() + "@example.test",
    password = "Local-test-pass-123";
  let id, plan, period, day;
  beforeAll(async () => {
    for (const agent of [a, b]) {
      const r = await post(agent, "auth/register-gym", {
        gymName: "Test",
        adminName: "Owner",
        adminEmail: randomUUID() + "@example.test",
        password,
      });
      ids.push(r.body.user.gym_id);
    }
    id = (await post(a, "auth/invite-client", { email, name: "Tess" })).body
      .clientId;
    await post(m, "auth/set-password", {
      token: mail.sendInviteEmail.mock.calls.at(-1)[2],
      password,
    }).expect(200);
    plan = (
      await post(a, "plans", {
        name: "Basic",
        price: "1500.00",
        duration_in_months: 1,
      })
    ).body.planId;
    day = (await a.get("/api/desk")).body.today;
    period = (
      await post(a, "subscriptions", {
        client_id: id,
        plan_id: plan,
        start_date: day,
      }).expect(201)
    ).body.data.subscriptionId;
  });
  afterAll(async () => {
    if (ids.length) await pool.query("DELETE FROM gyms WHERE id IN (?)", [ids]);
    await pool.end();
  });
  test("session and paged client list preserve membership details and gym scope", async () => {
    const session = await a.get("/api/auth/session").expect(200);
    expect(session.body.user.gym_id).toBe(ids[0]);
    for (const query of ["limit=5", "search=&status=active&page=1&limit=10", "search=&status=active&page=1&limit=100"]) {
      const { body } = await a.get("/api/clients?" + query).expect(200);
      expect(body.pagination.total).toBe(1);
      expect(body.data).toMatchObject([{id, period, plan_name: "Basic", subscription_status: "active"}]);
    }
    for (const query of ["page=2", "status=inactive", "search=NoMatch"]) {
      expect((await a.get("/api/clients?" + query).expect(200)).body.data).toEqual([]);
    }
    expect((await b.get("/api/clients?search=Tess").expect(200)).body.data).toEqual([]);
  });
  test("QR is gym-bound, check-ins require active membership and are unique", async () => {
    const { code } = (await m.get("/api/desk/pass")).body;
    await post(b, "desk/visit", { code }).expect(400);
    await post(m, "desk/visit", { code }).expect(403);
    await post(b, "desk/hold/" + period, { freeze: true }).expect(409);
    await post(a, "desk/hold/" + period, { freeze: true }).expect(204);
    expect((await a.get("/api/clients")).body.data[0].subscription_status).toBe("frozen");
    await post(a, "desk/visit", { code }).expect(409);
    await post(a, "desk/hold/" + period, { freeze: false }).expect(204);
    await post(a, "desk/visit", { code }).expect(201);
    await post(a, "desk/visit", { id }).expect(409);
    expect((await a.get("/api/desk")).body.total).toBe(1);
    expect((await b.get("/api/desk")).body.history).toHaveLength(0);
  });
  test("reminder opt-in, deduplication and concurrent renewal", async () => {
    await pool.query(
      "UPDATE subscriptions SET end_date=CURDATE()+INTERVAL 3 DAY WHERE id=?",
      [period],
    );
    expect(await runRenewalScan({ gymId: ids[0], sendEmail:false })).toMatchObject({created:1});
    expect(await runRenewalScan({ gymId: ids[0], sendEmail:false })).toMatchObject({created:0});
    expect((await a.get("/api/desk")).body.due[0]).toMatchObject({ notice_ready:1 });
    expect((await b.get("/api/desk")).body.due).toHaveLength(0);
    expect((await m.get("/api/subscriptions/" + id)).body.data.subscriptions[0]).toMatchObject({notice_ready:1});
    await reminders(ids[0]);
    expect(mail.sendText).not.toHaveBeenCalled();
    await a
      .put("/api/account")
      .set("X-GymFlow-Request", "1")
      .send({
        name: "Owner",
        gymName: "Fit",
        contact: "",
        hours: "",
        reminders: true,
      })
      .expect(204);
    await reminders(ids[0]);
    await reminders(ids[0]);
    expect(mail.sendText).toHaveBeenCalledTimes(1);
    const row = (await a.get("/api/desk")).body.due[0];
    const data = {
      client_id: id,
      plan_id: plan,
      start_date: row.next_start,
      quote: row.price,
      renew_period: period,
    };
    await post(a, "subscriptions", { ...data, quote: "1.00" }).expect(409);
    const results = await Promise.all([
      post(a, "subscriptions", data),
      post(a, "subscriptions", data),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await a.get("/api/desk")).body.due).toHaveLength(0);
    expect(
      (await a.get("/api/payments?method=cash&search=Tess")).body.data,
    ).toHaveLength(2);
  });
  test("pending payments can be settled once by their own gym and emailed to the member", async () => {
    const res = await post(a, "auth/invite-client", {
      name: "Bea",
      email: randomUUID() + "@example.test",
    });
    const member = res.body.clientId;
    await post(a, "subscriptions", {
      client_id: member,
      plan_id: plan,
      start_date: day,
      payment_status: "pending",
    }).expect(201);
    const pending = (await a.get("/api/payments?status=pending")).body.data[0];
    const path = "payments/" + pending.id;
    await post(b, path + "/settle", { method: "upi" }).expect(409);
    await post(a, path + "/receipt").expect(404);
    await post(a, path + "/settle", { method: "upi" }).expect(204);
    await post(a, path + "/settle", { method: "upi" }).expect(409);
    await post(b, path + "/receipt").expect(404);
    await post(a, path + "/receipt").expect(204);
    expect(mail.sendText.mock.calls.at(-1)[0]).toBe(pending.client_email);
    await a.get("/api/subscriptions/dashboard").expect(200);
    await a.get("/api/payments/revenue").expect(200);
    await a.get("/api/clients?search=Bea").expect(200);
  });
  test("profile updates, active sessions and current password verification", async () => {
    await m
      .put("/api/account")
      .set("X-GymFlow-Request", "1")
      .send({
        name: "Tess",
        gymName: "Do not change",
        phone: "6123456789",
        hours: "",
        contact: "",
        reminders: false,
      })
      .expect(204);
    expect(
      (await a.get("/api/clients?search=6123456789")).body.data[0].id,
    ).toBe(id);
    const data = (await m.get("/api/account")).body;
    expect(data.gym.name).toBe("Fit");
    expect(data.sessions).toHaveLength(1);
    await post(m, "account/password", {
      current: "incorrect",
      password,
    }).expect(400);
  });
  test("single-use recovery revokes existing sessions and respects gym", async () => {
    const data = { email, role: "client", gymId: ids[0] };
    mail.sendText.mockClear();
    const unknown = await post(a, "account/forgot", {
      ...data,
      gymId: ids[1],
    }).expect(202);
    const known = await post(a, "account/forgot", data).expect(202);
    expect(known.body).toEqual(unknown.body);
    for (let i = 0; i < 50 && !mail.sendText.mock.calls.length; i++)
      await new Promise((r) => setTimeout(r, 20));
    expect(mail.sendText).toHaveBeenCalledTimes(1);
    const token = mail.sendText.mock.calls[0][2].split("token=")[1];
    const changed = { token, password: "A-new-password-123" };
    await post(request(app), "account/reset", changed).expect(200);
    await post(request(app), "account/reset", changed).expect(400);
    await m.get("/api/auth/me").expect(401);
    await post(m, "auth/client/login", {
      ...data,
      password: changed.password,
    }).expect(200);
    await post(m, "account/logout-all").expect(204);
    await m.get("/api/auth/me").expect(401);
  });
});
