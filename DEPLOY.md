# GymFlow on Render

Deploy the deploy/render branch from the repository root as one Docker web service. The React client and Express API share an origin and a secure HttpOnly session cookie. No local files hold member records. The separate public tour is independent.

1. Create a dedicated, empty MySQL-compatible database with verified TLS, for example TiDB Cloud Starter (MySQL-compatible, Singapore). Use a zero spend limit with no paid upgrades. Use only synthetic data during evaluation.
2. Connect the GitHub repo to a Render Blueprint, choose deploy/render and render.yaml. Check the service is Free, no payment method or metered overages, and select the Singapore region. Paste the database provider's mysql:// connection string into the secret DATABASE_URL in Render. Include the database name at the end, typically /test on a new TiDB cluster. URL-encode credentials. Never post the URI in chat, source code or build logs.
3. Apply the Blueprint. A random JWT secret is generated once. Render supplies RENDER_EXTERNAL_URL. The app verifies the database certificate and hostname, initializes missing tables, and checks /api/health. On a custom domain, set CLIENT_URL to the exact public HTTPS origin. Keep the same JWT secret between deployments.
4. Visit /admin/register on the new service. Use a fresh gym and test accounts. In Clients, create an invitation and share its private single-use link only with the member. It expires after 24 hours and a new invitation revokes the last one. Open the link in a different browser profile. Set a password, sign out and verify sign-in with the gym ID. Confirm memberships and payments survive a restart.
5. Keep Resend variables unset until DNS is verified. No password recovery emails are available before setup. See docs/PUBLIC-DEMO.md. Disable public gym creation with ALLOW_GYM_REGISTRATION=false after onboarding if running a private pilot.

Free services sleep. Background reminders only run while the app is awake. Use scheduled backups, privacy controls, external monitoring, a reliable job runner and tested restoration before onboarding real customers. The database should be empty on first use. Existing installations require the earlier migrations and a backup. This release does not copy localhost data.

### Renewal scheduling (free-tier deployment)

The web process scans memberships on startup and every hour while running. A unique notice key prevents repeat notifications on restarts or simultaneous scans. Member and front-desk UI show notices when the latest non-frozen membership is due within seven days or has expired. Access expiry continues to be date-based; no subscription rows are deleted or rewritten.
For existing local databases apply `server/db/migrations/003_renewal_notices.sql` before starting; hosted initialization creates the table without altering prior records.

Email delivery is opt-in and remains disabled until a verified Resend domain and credentials are configured. An external scheduled, anonymous health check can wake the free Render service, but free-tier spin-down and shared monthly limits still apply. Do not run always-on pings against a shared free workspace.
