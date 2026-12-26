# GymFlow — Gym Management Platform

GymFlow is a full-stack, multi-tenant gym management application for gym owners and members, with an integrated front-desk view. It streamlines membership administration, renewals, attendance, payment records, and member self-service in one responsive web application.

**[Live application](https://gymflow-fit.onrender.com)** · **[Read-only product demo](https://gymflow-shubham-demo.leaflessjaguar128.chatgpt.site)** · **[API health](https://gymflow-fit.onrender.com/api/health)** · **[GitHub Actions](https://github.com/shxbhxm7/gym-management-system/actions)**

> The live application supports real accounts. The separate public demo contains synthetic data only and does not require an account. Please use synthetic information when exploring the live application. The Free hosting tier may take a moment to wake up.

## What GymFlow does

| Gym owner / front desk | Member |
| --- | --- |
| Register a gym and invite members with single-use activation links | Activate an account and sign in using a gym ID |
| Manage clients, membership plans and subscription periods | View membership status, validity and renewal reminders |
| Assign or renew plans, freeze and resume memberships | View payment history |
| Record manual payments and generate printable receipts | Access a time-limited QR pass for check-in |
| Track revenue, attendance and upcoming expirations | Manage account and session settings |

### Automation and reliability

- **Membership renewal scheduler:** scans on server startup and every hour while running; creates durable notices for the latest, non-frozen memberships due within seven days or already expired.
- **Duplicate prevention:** the database keys renewal notices by subscription and due date. Restarting or running concurrent scans does not create duplicate notices.
- **Daily uptime workflow:** GitHub Actions checks the public health endpoint and login HTML at 09:55 UTC (15:25 IST), with a 60-second retry after failure. Manual dispatch remains available. The health endpoint checks database connectivity.
- **Database-backed authentication:** bcrypt password hashes, signed JWTs with revocable sessions, HttpOnly/SameSite cookies, and gym-scoped authorization. Sensitive member records are restricted to the authenticated tenant or member.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, React Router, Recharts, Motion |
| Backend | Node.js, Express, REST APIs |
| Database | MySQL 8 locally; TiDB Cloud (MySQL-compatible) in the hosted environment |
| Authentication | JWT, bcrypt, persisted sessions, role and tenant guards |
| Testing | Jest, Supertest, Playwright, MySQL integration tests |
| Deployment | Docker, Render, HTTPS |
| CI and monitoring | GitHub Actions, scheduled HTTP health checks |
| Optional email | Resend (requires a verified sending domain) |

## System architecture

```mermaid
flowchart LR
    U[Owner or member] -->|HTTPS| W[React SPA]
    W -->|Same-origin REST API| A[Express API]
    A --> V[Validation and session / tenant guards]
    V --> S[Controllers and services]
    S -->|Queries and transactions| D[(MySQL / TiDB)]
    R[Renewal scheduler] -->|Idempotent notices| D
    S -. Optional email .-> E[Resend]
    G[GitHub Actions] -->|Scheduled GET| A
```

The multi-stage Docker build serves the compiled React application and API from a single Express origin, avoiding cross-site cookie configuration. Database transactions protect membership and payment assignments, and permission checks enforce gym-level isolation.

## Repository branches

- [`deploy/render`](https://github.com/shxbhxm7/gym-management-system/tree/deploy/render) — current deployed application, hardened API, migrations, Docker and Render configuration. **Use this branch to run the live version locally.**
- [`dev`](https://github.com/shxbhxm7/gym-management-system/tree/dev) — default development branch and scheduled health workflow. The earlier application code on this branch is not the current production build.

## Run locally

### Prerequisites

- Node.js **22.12 or newer**, npm and Git
- MySQL 8.0+
- A new, non-production database

Clone the deployment branch:

```bash
git clone -b deploy/render https://github.com/shxbhxm7/gym-management-system.git
cd gym-management-system
```

### 1. Set up MySQL

Create a dedicated local database:

```sql
CREATE DATABASE gymflow CHARACTER SET utf8mb4;
```

Load [`server/db/schema.sql`](https://github.com/shxbhxm7/gym-management-system/blob/deploy/render/server/db/schema.sql) into this database using MySQL Workbench, or run from the project root in Bash or Windows CMD:

```bash
mysql -u root -p gymflow < server/db/schema.sql
```

### 2. Configure the backend

Copy `server/.env.example` to `server/.env` and supply your local credentials. Example:

```dotenv
PORT=5000
NODE_ENV=development
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
DB_NAME=gymflow
JWT_SECRET=your_generated_secret
JWT_EXPIRES_IN=1h
CLIENT_URL=http://localhost:5173
TRUST_PROXY=0
ALLOW_GYM_REGISTRATION=true
MANUAL_INVITES=true
RESEND_API_KEY=
EMAIL_FROM=
```

Generate a fresh JWT secret locally:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never commit `.env`, credentials, JWT secrets, or invitation tokens. Keep Resend variables empty when using manual invitations.

```bash
cd server
npm ci
npm run dev
```

### 3. Start the frontend

Open a second terminal at the project root:

```bash
cd client
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies API requests to Express on port 5000. Create a test gym through `/admin/register` and use synthetic members to explore the workflows.

## Test and verify

**Full local backend test run (25 December 2026): 43 passed across 6 suites; 0 failures or skips.** The frontend production build, mocked-API browser smoke test, and deployed health and login HTML checks were also verified. These checks are not a substitute for a security audit or load test.

Backend unit/API tests:

```bash
cd server
npm ci
npm test -- --runInBand
```

For the complete MySQL integration suite, use a **disposable local database** initialized with the current schema. Set `ALLOW_GYM_REGISTRATION=true`, `MANUAL_INVITES=false` and enable `RUN_DB_TESTS=1` before running the tests. Email is mocked in tests. Never point integration tests at the production database.

```bat
set RUN_DB_TESTS=1
npm test -- --runInBand
set RUN_DB_TESTS=
```

In Bash use `export RUN_DB_TESTS=1`; in PowerShell use `$env:RUN_DB_TESTS="1"`.

Frontend build and browser smoke tests (from the project root):

```bash
cd client
npm ci
npm run build
npx playwright install chromium
npm run test:browser
```

The browser suite uses intercepted API responses; the separate integration suite verifies real MySQL behavior.

## Deployment and operations

GymFlow Fit is deployed as a Docker web service on Render in Singapore, connected to a MySQL-compatible TiDB database using authenticated TLS. The [Render configuration](https://github.com/shxbhxm7/gym-management-system/blob/deploy/render/render-fit.yaml) for the current service reuses the existing hosted database and session secret via service references.

- [Deployment notes](https://github.com/shxbhxm7/gym-management-system/blob/deploy/render/DEPLOY.md)
- [Daily health-check workflow](https://github.com/shxbhxm7/gym-management-system/blob/dev/.github/workflows/gymflow-scheduled-check.yml)
- [Public demo and email configuration](https://github.com/shxbhxm7/gym-management-system/blob/deploy/render/docs/PUBLIC-DEMO.md)

For an existing database, back up and test on a staging copy first. Apply only migrations not already applied: [001 — auth hardening](https://github.com/shxbhxm7/gym-management-system/blob/deploy/render/server/db/migrations/001_auth_hardening.sql), [002 — membership operations](https://github.com/shxbhxm7/gym-management-system/blob/deploy/render/server/db/migrations/002_operations.sql), and [003 — renewal notices](https://github.com/shxbhxm7/gym-management-system/blob/deploy/render/server/db/migrations/003_renewal_notices.sql). Migration 001 invalidates legacy invitations and sessions. Do not run the destructive legacy SQL dump. Hosted initialization creates missing tables, not arbitrary schema upgrades.

### Current limitations

- The free web service can sleep, and scheduled jobs run only while the process is awake (including startup). The external daily GitHub monitor is not a guaranteed real-time job runner.
- Member invitations use manual activation links on the live deployment. Email reminders, invitations and password-reset delivery require a verified Resend domain and configured credentials.
- Payments are recorded offline/manual payments; no online payment gateway is connected.
- Before onboarding real customers, complete backup/restore drills, privacy and retention controls, sending-domain verification, rate-limit scaling, capacity testing and independent security review.

---

**Developed by [Shubham Sharma](https://github.com/shxbhxm7)** — a full-stack project demonstrating REST API design, relational data modeling, authentication, multi-tenant authorization, automated testing and cloud deployment.
