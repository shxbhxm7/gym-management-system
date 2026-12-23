# GymFlow | Local release candidate

See docs/PUBLIC-DEMO.md for the public tour, video and Resend setup.

## Preview in under a minute

Extract the complete ZIP to a fresh directory outside OneDrive. Keep your original GymFlow-Hardened directory intact. With Node 22.12+ installed, double-click Preview.cmd on Windows or run `node demo.cjs` from the extracted folder. Open http://127.0.0.1:4180 and select **Explore read-only demo**. Stop with Ctrl+C.

The ZIP includes the built client. No npm install, account, server secrets or MySQL are needed for this preview. This local server rejects real sign-ins and writes. Use synthetic data only. A source checkout without dist requires a client build first.

Try Dashboard → Expiring today → Renew to preview dates and amount. Open Clients → Profile, Payments → Receipt → Print / Save PDF, and Settings. The demo includes 150 synthetic members and five plans. It uses a tab-specific read-only data adapter. Exit demo before using real accounts.

## Full app on Windows

Use a separate local MySQL 8 database for testing. Run the following SQL in Workbench on your local server with a previously unused database name.

```sql
CREATE DATABASE gymflow_rc CHARACTER SET utf8mb4;
USE gymflow_rc;
```

Select gymflow_rc as the default schema, then open and execute server/db/schema.sql in Workbench on that schema. Verify with SELECT DATABASE() and SHOW TABLES. Run these commands in Command Prompt from the extracted project root.

```bat
cd server
npm ci
copy .env.example .env
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
notepad .env
```

Use the generated value for JWT_SECRET. Set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME=gymflow_rc. Use NODE_ENV=development and CLIENT_URL=http://localhost:5000 for the bundled build. Never publish .env or tokens. Set RESEND_API_KEY and EMAIL_FROM only if you have a verified sender. Save and close Notepad. In the same server directory run

```bat
set RUN_DB_TESTS=1
npm test -- --runInBand
set RUN_DB_TESTS=
npm start
```

Open http://localhost:5000/admin/register. A copy of the frontend is included. To edit the client with Vite, use CLIENT_URL=http://localhost:5173 instead, restart Express and run npm ci and npm run dev in client. See README.md for CI, Docker and hosting details.

## Optional Git patch for the previous hardened motion and revenue build

Keep a backup of your current work. The full ZIP already contains all changes. Use the separate patch only on the matching previous version. Run from the project root in Windows CMD.

```bat
git apply --check "%USERPROFILE%\Downloads\GymFlow-SaaS.patch" && git apply "%USERPROFILE%\Downloads\GymFlow-SaaS.patch"
```

If the check fails, use the full ZIP separately. Never force partial hunks. Stop the dev servers and run npm ci and npm run build in client. On a backed-up **copy** of an already hardened schema with auth_sessions, payment_method and reference_note, run only server/db/migrations/002_operations.sql. It adds tables. Do not replay migration 001 or run the legacy dump. Test and verify before migrating anything live. Roll back by restoring the saved source and separate database backup.

## Operating assumptions

- Indian Standard Time defines the business day. One visit per member per date. QR passes expire after 90 seconds and refresh every minute. Camera access needs localhost or HTTPS. Admins can use Clients → Profile → Check in.
- A frozen period blocks check-ins. Resume extends the end by the number of frozen calendar days. Resolve future renewals before freezing. Renewals use the current plan price, start the day after expiry or today for lapsed memberships, and record a payment atomically. Marking a new plan pending grants access before settlement.
- Payment recording is manual. Receipts use current profile details. Email receipts are plain text. Print opens the browser PDF option. No online payment processor or SaaS billing is connected.
- Settings enables expiry reminders for a gym. With email configured, the running server checks every 30 minutes for 7, 3 and 0 days remaining. The database tracks attempts. Missed days during downtime are not backfilled. The front desk shows live queues on page load. There is no persistent unread inbox.
- Browser sign-in remembers the selected role and gym ID. Signing out everywhere invalidates stored sessions. Desktop browsers play a silent MP4. Small screens, data saver and reduced motion start with a poster.
- Before public use, verify a sending domain, test reset and invitations with a second inbox, test a physical camera, run CI on your own branch, enable HTTPS, set production secrets, schedule encrypted backups and restore drills, review privacy/retention, add uptime and error alerts and test capacity. Rate limiting is per process. Use shared limits before scaling horizontally. Keep sign-up closed until ready. No cloud resources are included.
