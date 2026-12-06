# Automated Support Ticket System 🎫

A full-stack **Automated Support Ticket System** built on a 3-tier architecture (Node.js REST API, 3NF SQLite relational database, and responsive HTML/CSS/JavaScript portals) with Role-Based Access Control (RBAC), intelligent technician routing, background SLA escalation, 48-hour auto-close automation, real-time Server-Sent Events (SSE), and activity audit trails.

---

## 🏗️ System Architecture

- **Presentation Layer (`index.html`, `admin-dashboard.html`, `member-dashboard.html`, `api.js`):**
  - Role-protected Admin Operations Dashboard and Member Workspace.
  - Real-time cross-browser updates via Server-Sent Events (`/api/events`).
  - Dark/Light mode, keyboard shortcuts (`?`, `/`, `Ctrl+K`, `N`, `R`, `Alt+T`, `Alt+S`), Web Audio API chimes, and printable ticket dossiers.
- **Application Layer (`server.js`, `src/`):**
  - Zero-dependency Node.js HTTP server (`>=22.5.0`) with security headers, CSP, and sliding-window auth rate limiting.
  - `scrypt` per-user salted password hashing and `HttpOnly; SameSite=Lax` DB-backed sessions.
  - Strict RBAC & privacy isolation: members can only access their own tickets, and `is_private` staff notes and internal audit entries are stripped server-side.
  - Validated image uploads (`/api/uploads`) checking magic bytes and file size (`<= 2MB`).
  - Background worker (`src/jobs/slaWorker.js`) running periodic SLA breach escalation and 48-hour auto-closure.
- **Data Layer (`src/db/schema.sql`, `src/db/database.js`):**
  - Normalized **3NF SQLite** schema following [`SRS_AND_ERD.md`](SRS_AND_ERD.md): `roles`, `departments`, `users`, `categories`, `tickets`, `ticket_comments`, `ticket_feedback`, `audit_logs`, `notifications`, `system_settings`, `sessions`, and `password_resets`.

---

## 🚀 Key Features

### 1. 🔐 Authentication, Registration & RBAC (`index.html`)
- **Email & Password Authentication:** Verified against salted `scrypt` password hashes in SQLite.
- **Route Guards:** Unauthenticated requests to `/api/*` return `401 Unauthorized`, and dashboard portals redirect unauthenticated/unauthorized users back to `index.html`.
- **Member Self-Registration & Password Reset:** Configurable open registration and token-based password reset flow (`/api/auth/register`, `/api/auth/forgot-password`, `/api/auth/reset-password`).
- **Environment-Gated Demo Switcher:** Controlled by `ENABLE_DEMO_LOGIN` (`true` in development, set `false` in production).

### 2. 🛡️ Admin Operations Dashboard (`admin-dashboard.html`)
- **Analytics & Live Stats:** Real-time counts (Pending, In Process, Assigned To Me, Resolved, Closed), satisfaction score, and Chart.js visualizations.
- **Intelligent Auto-Assignment Engine:**
  - **Load Balancing (Least Workload):** Routes to the active engineer with the fewest open tickets.
  - **Round-Robin:** Cycles sequentially across active administrators.
  - **Domain Specialization:** Routes tickets by category (`Network`, `Hardware`, `Software`, `Account & Access`, `Billing`).
- **Server-Side Search, Filtering & Pagination:** Query by keyword, status, priority, or "Assigned To Me" with paginated results.
- **Staff Internal Notes & Canned Responses:** Toggle between Public Replies and Staff-Only Private Notes (`isPrivate: true`), plus quick canned templates.
- **Exports & Backup:** Formula-safe CSV export (`/api/tickets/export/csv`), printable ticket dossier, and full database JSON backup export (`/api/backup`).
- **System Settings & SLA Targets:** Configure brand name, routing strategy, registration policy, audio chimes, auto-escalation, and priority SLA hour limits.

### 3. 👤 Member Workspace (`member-dashboard.html`)
- **Create Tickets & Attachments:** Submit tickets with category, priority, tags, character-limited description, and validated screenshot uploads stored in `uploads/`.
- **Smart Auto-Help & Knowledge Base:** Real-time troubleshooting suggestions while typing ticket titles and a searchable self-service Knowledge Base.
- **Live Pipeline, Replies & Audit Trail:** Track `Submitted ➔ Pending Review ➔ In Process ➔ Resolved`, exchange public replies, and print privacy-safe ticket summaries.
- **48-Hour Reopen & 5-Star Feedback:** Reopen `Resolved` tickets within 48 hours if an issue persists, and submit 1–5★ satisfaction ratings.

---

## 📁 Project Structure

```text
automated-support-ticket-system/
├── server.js                   # HTTP server entrypoint & static/API router
├── package.json                # Node.js >=22.5.0 scripts & metadata
├── .env.example                # Environment configuration template
├── src/
│   ├── config.js               # Environment & runtime configuration loader
│   ├── db/
│   │   ├── schema.sql          # 3NF relational schema (SQLite)
│   │   └── database.js         # DB initializer & idempotent seed data
│   ├── middleware/
│   │   └── auth.js             # Session cookies, auth lookup & rate limiter
│   ├── routes/
│   │   └── api.js              # REST API endpoints (/api/*)
│   ├── services/
│   │   ├── ticketService.js    # Ticket lifecycle, routing, RBAC & stats
│   │   ├── uploadService.js    # Magic-byte image upload validator & storage
│   │   ├── sseService.js       # Server-Sent Events real-time broadcaster
│   │   ├── emailService.js     # Outbound email/audit dispatcher
│   │   └── kbData.js           # Knowledge Base, canned replies & smart tips
│   ├── jobs/
│   │   └── slaWorker.js        # Background SLA escalation & 48h auto-close job
│   └── utils/
│       └── security.js         # scrypt hashing, tokens & CSV sanitization
├── index.html                  # Sign In / Register / Password Reset portal
├── admin-dashboard.html        # Admin operations portal
├── member-dashboard.html       # Member self-service portal
├── api.js                      # Frontend fetch & SSE client wrapper
├── script.js                   # Auth portal controller
├── admin.js                    # Admin dashboard controller
├── member.js                   # Member workspace controller
├── data.js                     # Shared UI theme/sound helpers & unit data model
├── style.css                   # Auth portal styles (Light & Dark mode)
├── dashboard.css               # Dashboard styles (Light & Dark mode)
├── uploads/                    # Uploaded ticket screenshots (git-ignored)
├── test_enterprise_features.js # Unit tests for client/data helpers (30 tests)
├── test_backend_api.js         # Full-stack API, DB, RBAC & worker tests (52 tests)
├── SRS_AND_ERD.md              # Software Requirement Specification & 3NF ERD
├── SRS_AND_ERD.docx / .pdf     # SRS & ERD documents
├── Startup_Idea_Proposal.docx / .pdf
└── README.md
```

---

## 💻 Setup & Running

### Prerequisites
- **Node.js `>= 22.5.0`** (uses built-in `node:sqlite`, `node:http`, and `node:crypto` — no external npm packages or C++ build tools required).

### Run Locally
1. Clone the repository and enter the directory:
   ```bash
   git clone https://github.com/mdhamzadul/automated-support-ticket-system.git
   cd automated-support-ticket-system
   ```
2. *(Optional)* Create a `.env` file from `.env.example` to customize port, session secret, or demo mode:
   ```bash
   cp .env.example .env
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open `http://127.0.0.1:8080` in your browser.

---

## ⚙️ Production Deployment

### 1. Environment Variables (`.env`)
Copy `.env.example` to `.env` and set production values:
- `NODE_ENV=production`
- `HOST=0.0.0.0` (or behind reverse proxy)
- `SESSION_SECRET=<long-random-hex-string>` (`openssl rand -hex 32`)
- `COOKIE_SECURE=true` (when served over HTTPS)
- `ENABLE_DEMO_LOGIN=false` (hides 1-click demo switcher on login screen)
- `SEED_DEMO_DATA=false` (prevents seeding default demo users/tickets)
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (bootstraps initial Super Admin on empty DB)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (enables real outbound SMTP email notifications)

### 2. Run with Docker
```bash
cp .env.example .env
# Edit .env with production secrets & bootstrap admin credentials
docker compose up -d --build
```
Persistent SQLite WAL database (`data/support_desk.db`) and uploaded attachments (`uploads/`) are mounted via named Docker volumes, with built-in healthchecks on `GET /api/health`.

---

## 🔌 Core API Endpoints

| Method & Path | Access | Purpose |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Server & SQLite database health check |
| `POST /api/auth/login` | Public | Authenticate user & issue `HttpOnly` session cookie |
| `POST /api/auth/register` | Public | Register member account (if enabled) |
| `POST /api/auth/logout` | Authenticated | Revoke session & clear cookie |
| `GET /api/auth/me` | Authenticated | Get active user profile |
| `POST /api/auth/forgot-password` / `reset-password` | Public | Token-based password reset |
| `POST /api/auth/change-password` | Authenticated | Change current user's password |
| `PATCH /api/users/:id/status` | Admin | Activate or deactivate user account & revoke sessions |
| `GET /api/tickets` / `POST /api/tickets` | Authenticated | List (paginated, RBAC-scoped) / create tickets |
| `GET` / `PATCH` / `DELETE /api/tickets/:id` | Scoped / Staff | View, update status/assignee (Staff), delete (Admin) |
| `POST /api/tickets/:id/comments` | Scoped | Add public reply or staff-only private note |
| `POST /api/tickets/:id/reactivate` | Scoped | Reopen `Resolved` ticket within 48h window |
| `POST /api/tickets/:id/feedback` | Scoped | Submit 1–5★ rating & comment |
| `POST /api/uploads` | Authenticated | Upload validated PNG/JPEG/GIF/WebP screenshot |
| `GET /api/events` | Authenticated | Real-time SSE updates stream |
| `GET /api/stats` / `GET /api/backup` | Staff / Admin | Analytics & full JSON backup export |
| `GET /api/settings` / `PUT /api/settings` | Scoped / Admin | Read or update SLA & system rules |

---

## 🧪 Demo Accounts (Development Seed)

| Role / Name | Email | Password | Specialty / Access |
| :--- | :--- | :--- | :--- |
| **🛡️ Md Hamzadul Islam** *(Super Admin)* | `hamzadul@support.com` | `admin123` | System Architecture & Escalations |
| **🛡️ MD. Deloyer Hossain** *(Lead Engineer)* | `deloyer@support.com` | `admin123` | Software & Billing Operations |
| **🛡️ Rafiq Ahmed** *(DevOps Specialist)* | `rafiq@support.com` | `admin123` | Network, VPN & Infrastructure |
| **🛡️ Tariq Hasan** *(Hardware Specialist)* | `tariq@support.com` | `admin123` | Hardware, Equipment & Devices |
| **👤 Member Portal (10 Accounts)** | `alex@company.com` | `password123` | Standard Member Ticket Portal |

---

## 🧪 Automated Testing

Run both the unit suite and the full-stack API/DB/RBAC integration suite:

```bash
npm test
```

Or run individually:
```bash
npm run test:unit   # Runs test_enterprise_features.js (30 tests)
npm run test:api    # Runs test_backend_api.js (52 tests)
```
