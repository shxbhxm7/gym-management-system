# GymFlow — Gym Membership Management

See [START-HERE.md](START-HERE.md) for this release, the local preview, and migration 002. Earlier audit and test documents describe the previous build.

A React + Express + MySQL application for gym owners and members. Gym owners manage plans, enroll members and record payments; members view their own memberships and payment history.

## Architecture

```
Browser (React + React Router)
     | HTTPS, same-origin /api
     | HttpOnly session cookie + CSRF header
Express routes -> validation -> auth / role / tenant guards
     | controllers -> auth/session services -> transaction helper
MySQL (gyms, admins, clients, plans, subscriptions, payments,
       invite token hashes, revocable sessions)
     |
Resend API — member invitation emails
```

Authentication uses bcrypt password hashes, signed HS256 JWTs with a persisted server-side session ID, and HttpOnly/SameSite cookies. Production cookies require HTTPS. Every protected request checks that the session still exists and the account is active; logout and member deactivation revoke sessions. Member login includes the gym ID because the same email may belong to different gyms. Admin operations are scoped to the authenticated gym, and members may read only their own subscription and payment records.

## Local setup (Windows / Linux / macOS)

Prerequisites: Node.js 22.12+ and MySQL 8.0+. Create a **new** non-production database and preferably a least-privilege MySQL user.

1. Initialize a fresh database:

   ```sql
   CREATE DATABASE gymflow CHARACTER SET utf8mb4;
   ```

   Load `server/db/schema.sql` using MySQL Workbench, or from a command prompt:
   ```bash
   mysql -u root -p gymflow < server/db/schema.sql
   ```

   In PowerShell, run the file using MySQL Workbench or CMD for the input-redirection command. The old Workbench export in `docs/legacy-schema.sql.txt` is historical and contains destructive DROP statements; **do not run it**.

2. In `server`, copy `.env.example` to `.env`. Add the database credentials, set `DB_NAME=gymflow` and generate a fresh secret:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   Paste the output only into your local JWT_SECRET or your host's secret settings. Do not commit it.

3. Start the server:
   ```bash
   cd server
   npm ci
   npm run dev
   ```

4. In a second terminal:
   ```bash
   cd client
   npm ci
   npm run dev
   ```
   Open http://localhost:5173. Vite proxies /api to http://localhost:5000. Create a gym owner account via the admin signup screen. The gym ID is visible in the sidebar and included in invitations.

5. To send email, provision your own Resend API key and a verified sender domain. Set RESEND_API_KEY and EMAIL_FROM. An unsent invite is reported explicitly; retry by submitting the same unactivated member email. Invite links expire after 24 hours; each retry replaces the previous token.

## Existing database

Back up your database before changing it. Do not drop data. For unmodified legacy installs only, run `server/db/migrations/001_auth_hardening.sql` once, then inspect payments and add missing fields per the migration comments. Old plaintext invitations will be invalidated and old bearer-token JWTs will no longer work: users must log in again and pending members need new invitations. Then apply `server/db/migrations/002_operations.sql`. Verify both migrations in a staging database before applying to real records.

## Tests

```bash
cd server
npm ci
npm test -- --runInBand
```

Unit/API regression tests use a mocked MySQL pool. For the integration suite, configure a disposable MySQL database with the fresh schema and the same environment configuration, then enable `RUN_DB_TESTS=1` (PowerShell: `$env:RUN_DB_TESTS="1"`; Bash: `export RUN_DB_TESTS=1`). The suite creates isolated gym accounts and cleans them up. Never run the suite on production.

```bash
cd client
npm ci
npm run build
npx playwright install chromium
npm run test:browser
```

The browser smoke suite intercepts API responses to validate the React login/logout/session and role-navigation flows. It is separate from the MySQL integration suite. GitHub Actions is configured to run both suites plus dependency checks on pushes and pull requests.

## Deploy (single origin)

The included multi-stage Dockerfile builds React and serves the production bundle and API from Express on one port. This approach avoids cross-site cookie restrictions between separate frontend and backend hosting domains.

1. Provision MySQL 8 with private networking and persistent storage. Apply the fresh schema or validated migration.
2. Deploy the repository root using the Dockerfile to a container host; set a public HTTPS URL and health check at `/api/health`.
3. Set runtime environment variables in the host dashboard: `NODE_ENV=production`, `PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET` (fresh 32+ characters), `JWT_EXPIRES_IN=1h`, `CLIENT_URL=https://your-verified-hostname` (exact origin without trailing slash), and Resend settings if using invites.
4. Set `TRUST_PROXY=1` only if there is exactly one trusted proxy between Express and clients; verify the host's proxy topology. Keep production signup closed unless intended (`ALLOW_GYM_REGISTRATION=true` opens it). For a demo, temporarily enable signup to make isolated synthetic accounts and then close it. Do not publish a shared administrator password for a real gym.
5. Verify HTTPS login, reload, logout, admin/member permissions, invitations, plans, subscription/payment assignment, and database persistence. Take backups and configure availability monitoring.

## API contract changes from original project

- Login and registration return a user object and set an HttpOnly session cookie, rather than returning a token for localStorage.
- State-changing API requests need header `X-GymFlow-Request: 1`; send cookies. `GET /api/auth/me` restores the user and `POST /api/auth/logout` revokes the session.
- Member login requires numeric `gymId` in addition to email and password.
- Invitation activation requires a new 64-hex-character token and a password of at least 10 characters (maximum 72 UTF-8 bytes).
- Production hosting is intentionally same-origin; the standalone Vercel rewrite config is removed.

## Security scope

This is a hardened release candidate, not an independently audited or already-deployed production service. Real email provider delivery, database migration, host proxy/security settings, backups and restore, and load behavior need validation. For real customer data, add admin email verification/password reset, privacy/retention rules, operational logging, shared rate limiting for multi-instance hosting, scheduled expired-session cleanup, and database TLS where networking is not trusted. Payment records represent manual/offline payment tracking, **not** a payment gateway or charge processing.
