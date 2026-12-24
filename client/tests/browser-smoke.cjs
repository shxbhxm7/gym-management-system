// UI smoke test with intercepted API responses, not a substitute for MySQL integration.
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const path = require("node:path");
const origin = "http://127.0.0.1:4173";
const server = spawn(process.execPath, [path.resolve("node_modules/vite/bin/vite.js"), "preview", "--host", "127.0.0.1", "--port", "4173", "--strictPort"], { stdio: "pipe" });
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  let browser;
  try {
    for (let attempt = 0; attempt < 60; attempt++) {
      try { if ((await fetch(origin)).ok) break; } catch {}
      if (attempt === 59) throw new Error("Preview did not start");
      await delay(250);
    }
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", err => errors.push(err.message));
    let session = null;
    const admin = { id: 1, name: "Demo Owner", role: "admin", gym_id: 17, email: "admin@example.test" };
    const member = { id: 2, name: "Demo Member", role: "client", gym_id: 17, email: "member@example.test" };
    const requests = [];
    let active = true;
    let membershipNotice = false;
    const payment = { id: 7, client_name: member.name, amount: 500, payment_method: "upi", reference_note: "Receipt 123", payment_date: "2026-12-01", status: "paid" };
    await page.route("**/api/**", async route => {
      const req = route.request();
      const endpoint = new URL(req.url()).pathname;
      requests.push({ endpoint, method: req.method(), payload: req.postDataJSON() });
      const send = (status, json) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(json) });
      if (endpoint === "/api/auth/config") return send(200, { registrationOpen: true });
      if (endpoint === "/api/auth/session") return send(200, { success: true, user: session });
      if (endpoint === "/api/auth/admin/login") {
        if (req.postDataJSON().password === "wrong") return send(401, { message: "Invalid email or password." });
        session = admin; return send(200, { success: true, user: admin });
      }
      if (endpoint === "/api/auth/client/login") {
        session = member; return send(200, { success: true, user: member });
      }
      if (endpoint === "/api/auth/set-password") {
        session = member; return send(200, { success: true, user: member });
      }
      if (endpoint === "/api/auth/logout") { session = null; return send(200, { success: true }); }
      if (endpoint === "/api/subscriptions/dashboard") return send(200, { success: true, data: { totalClients: 184, activeSubscriptions: 0, expiredSubscriptions: 0, monthlyRevenue: "1500.00" } });
      if (endpoint === "/api/payments") return send(200, { data: [payment, {...payment, id: 8, reference_note: null}], pagination: {total: 2} });
      if (endpoint === "/api/payments/revenue") return send(200, { data: { totalRevenue: "1500.00", monthlyBreakdown: [{month:12,month_name:"December",total_revenue:"1500.00",transaction_count:1}] } });
      if (endpoint === "/api/clients/2" && req.method() === "DELETE") { active = false; return send(200, {success:true}); }
      if (endpoint === "/api/clients") {
        const visible = new URL(req.url()).searchParams.get("status") === (active ? "active" : "inactive");
        return send(200, { data: visible ? [{...member, is_active: Number(active), created_at:"2026-12-01"}] : [], pagination: {total: Number(visible)} });
      }
      if (endpoint === "/api/subscriptions/2") return send(200, { success: true, data: { subscriptions: membershipNotice ? [
        {id:9, plan_name:"Monthly", start_date:"2026-12-01", end_date:"2026-12-27", status:"active", notice_ready:1, days_remaining:3, duration_in_months:1, price:"1500"}
      ] : [] } });
      if (endpoint === "/api/payments/client/2") return send(200, { success: true, data: { payments: [] } });
      return send(200, { success: true, data: [] });
    });
    await page.goto(origin + "/admin/login");
    await page.locator('input[name="email"]').fill(admin.email);
    await page.locator('input[name="password"]').fill("wrong");
    await page.getByRole("button", {name:"Show password"}).click();
    assert.equal(await page.locator('input[name="password"]').getAttribute("type"), "text");
    await page.getByRole("button", {name:"Hide password"}).click();
    await page.getByRole("button", {name: "Sign In"}).click();
    await page.getByText("Invalid email or password.").waitFor();
    assert.ok(page.url().endsWith("/admin/login"));
    await page.locator('input[name="password"]').fill("correct-password");
    await page.getByRole("button", {name: "Sign In"}).click();
    await page.waitForURL("**/admin/dashboard");
    await page.getByText("Demo Owner").first().waitFor();
    await page.locator(".spotlight-card").nth(1).hover();
    await page.locator(".metric strong").getByText("184",{exact:true}).waitFor();
    await page.reload();
    await page.getByText("Demo Owner").first().waitFor();
    page.setDefaultTimeout(5000);
    const total = page.locator(".readout strong");
    await total.waitFor();
    const checkTotal = async () => assert.equal(await total.innerText(), "₹1,500");
    const jan = page.getByRole("button",{name:/^Jan /});
    const dec = page.getByRole("button",{name:/^Dec /});
    await dec.click();
    await jan.hover();
    await checkTotal();
    assert.equal(await page.locator(".month-value").innerText(), "Dec · ₹1,500");
    await jan.focus();
    await checkTotal();
    await jan.press("Enter");
    assert.equal(await page.locator(".month-value").innerText(), "Jan · ₹0");
    await checkTotal();
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion:"reduce"});
    const fits = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.getByRole("button", {name:/^Jan /}).click();
    await page.locator(".readout").getByText(/Jan/).waitFor();
    await checkTotal();
    await fits();
    assert.equal(await page.locator(".ridges canvas").evaluate(el => getComputedStyle(el).animationName), "none");
    await page.goto(origin + "/admin/payments");
    await page.locator(".metric strong").getByText("₹1,500").first().waitFor();
    const countReports = () => requests.filter(r => r.endpoint === "/api/payments/revenue").length;
    const reportsBefore = countReports();
    await page.getByLabel("Payment status").selectOption("paid");
    await page.getByRole("button", {name: /View note.*7$/}).click();
    assert.equal(countReports(), reportsBefore);
    await fits();
    await page.getByRole("dialog").getByText("Receipt 123").waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("button", {name: /View note.*8$/}).click();
    await page.getByText("No note was saved for this payment.").waitFor();
    await page.getByRole("button", {name: "Close"}).click();
    await page.goto(origin + "/admin/clients");
    await page.getByRole("button", {name:"Add client", exact:true}).waitFor();
    const remove = page.getByRole("button", {name:"Deactivate", exact:true});
    await remove.click();
    await fits();
    await page.getByRole("button", {name:"Cancel"}).click();
    assert.equal(requests.filter(r => r.method === "DELETE").length, 0);
    await remove.click();
    await page.getByRole("button", {name:"Deactivate client"}).click();
    await page.getByText("No clients yet").waitFor();
    assert.equal(requests.filter(r => r.method === "DELETE").length, 1);
    await page.locator("select").first().selectOption("inactive");
    await page.getByText("Demo Member").waitFor();
    assert.ok(await remove.isDisabled());
    assert.equal(await page.evaluate(() => localStorage.getItem("token")), null);
    await page.getByRole("button", {name: "Logout"}).click();
    await page.waitForURL("**/admin/login");
    await page.getByRole("link", {name:"Member"}).click();
    await page.waitForURL("**/client/login");
    await fits();
    await page.goto(origin + "/client/payments");
    await page.waitForURL("**/client/login");
    await page.locator('input[name="gymId"]').fill("17");
    await page.locator('input[name="email"]').fill(member.email);
    await page.locator('input[name="password"]').fill("member-password");
    await page.locator('button[type="submit"]').click();
    await page.waitForURL("**/client/dashboard");
    await page.getByText("No Active Membership").waitFor();
    await fits();
    membershipNotice = true;
    await page.reload();
    await page.getByRole("heading", {name:"Membership renewal reminder"}).waitFor();
    await page.getByText("Your membership ends on 2026-12-27. Contact your gym to renew.").waitFor();
    await fits();
    await page.goto(origin + "/client/payments");
    await page.getByRole("heading", {name:"Payment History"}).waitFor();
    await fits();
    assert.equal(requests.find(r => r.endpoint === "/api/auth/client/login").payload.gymId, "17");
    await page.goto(origin + "/admin/plans");
    await page.waitForURL("**/client/dashboard");
    await page.getByRole("button", {name: "Logout"}).click();
    await page.waitForURL("**/client/login");
    const token = "a".repeat(64);
    await page.goto(origin + "/set-password#token=" + token);
    await page.locator('input[name="password"]').fill("new-member-password");
    await page.locator('input[name="confirmPassword"]').fill("new-member-password");
    await page.locator('button[type="submit"]').click();
    await page.waitForURL("**/client/dashboard");
    assert.equal(requests.find(r => r.endpoint === "/api/auth/set-password").payload.token, token);
    await page.goto(origin + "/admin/register");
    await page.getByRole("heading", {name: "Create your gym"}).waitFor();
    // Additional navigation coverage
    await page.goto(origin+"/admin/login");
    await page.getByText("Explore read-only demo").click();
    await page.waitForURL("**/admin/dashboard");
    await page.getByText("Check-ins today",{exact:false}).waitFor();
    const calls=requests.length;
    for(const width of [390,1280]){
      await page.setViewportSize({width,height:844});
      for(const [path,selector] of [["admin/dashboard",".bars"],["admin/desk",".desk-grid"],["admin/clients",".row-actions"],["admin/payments","tbody tr"],["admin/plans",".main-content"],["settings","form[name=profile]"]]){
        await page.goto(origin+"/"+path);
        await page.locator(selector).first().waitFor();
        await delay(120);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,path);
        if(process.env.SCREEN_DIR)await page.screenshot({path:process.env.SCREEN_DIR+"/"+path.split("/").pop()+width+".png"});
        if(path==="admin/clients"){
          await page.getByRole("button",{name:"Profile",exact:true}).first().click();
          await page.getByText("Membership history").waitFor();
          await page.keyboard.press("Escape");
          const ready=page.waitForEvent("download");
          await page.getByText("Export CSV").click();
          const file=await ready;
          assert.equal(require("fs").readFileSync(await file.path(),"utf8").split("\r\n").length,151);
        }
        if(path==="admin/payments"){
          await page.getByRole("button",{name:"Receipt",exact:true}).first().click();
          await page.getByText("Summit Fitness").waitFor();
          await page.emulateMedia({media:"print"});
          assert.equal(await page.locator(".receipt").isVisible(),true);
          if(process.env.SCREEN_DIR)await page.pdf({path:process.env.SCREEN_DIR+"/receipt.pdf"});
          await page.emulateMedia({media:"screen"});
          await page.keyboard.press("Escape");
        }
      }
    }
    await page.getByRole("button",{name:"Save changes"}).click();
    await page.getByText(/Read-only demo. Sign in/).waitFor();
    assert.equal(requests.length,calls);
    await page.getByText("Read-only demo · Exit").click();
    await page.waitForURL("**/admin/login");
    await page.getByText("Forgot password?").click();
    await page.getByText("Send reset link").waitFor();
    console.log("PASS — demo isolation, CSV, print layout, mobile and desktop routes, recovery navigation");
    assert.deepEqual(errors, []);
    console.log("PASS — admin failure/success, reload, logout, member login, role redirect, invite activation, registration screen");
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
