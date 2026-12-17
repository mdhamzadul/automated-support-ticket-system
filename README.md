# Automated Support Ticket System 🎫

### Why I Built This
In real-world IT & on-site support teams, support engineers are constantly busy—yet because verbal/phone requests have no paper trail, users often walk up assuming staff are sitting idle (*"Why are you busy? Come fix this right now!"*), and there is no permanent record of **who worked on what, where the job was, what was fixed, or how long each task took**.

This system solves that with a simple, end-to-end workflow:
1. **Clients Submit Issues Directly:** Users log in from their phone or desktop, describe the problem (with **Location / Room**, **Device / Asset ID**, **Phone**, and optional camera photo), and submit. Tickets automatically route to available engineers.
2. **1-Click Phone / Walk-in Quick Log:** When someone calls or walks up in person, support staff can immediately log a ticket on their behalf so zero work goes unrecorded.
3. **Full Proof of Work & Time Tracking:** Every visit, status update, resolution summary, and **exact time taken** (plus daily/weekly/monthly per-technician workload & CSV reports) is permanently recorded.

### 🌐 Live Demo (Try Everything Here)
👉 **[https://automated-support-ticket-system.vercel.app](https://automated-support-ticket-system.vercel.app)**  
*(Use the built-in **Admin Team** or **Members** quick-login switcher on the sign-in page to test both portals, field ticket creation, walk-in call logging, instant close, duration tracking, and analytics.)*

---

## 🏗️ System Architecture

- **Presentation Layer & PWA (`index.html`, `admin-dashboard.html`, `member-dashboard.html`, `api.js`, `manifest.json`, `sw.js`):**
  - Installable **Progressive Web App (PWA)** for mobile home screens with offline-ready app shell caching.
  - Real-time cross-browser updates via **Server-Sent Events (`/api/events`)**.
  - Dark/Light theme, keyboard shortcuts (`?`, `/`, `Ctrl+K`, `N`, `R`, `Alt+T`, `Alt+S`), Web Audio API alert chimes, 1-click Ticket ID copy, and printable ticket dossiers.
- **Application Layer (`server.js`, `src/`):**
  - Zero-dependency Node.js HTTP server (`>= 22.5.0`) with security headers, CSP, CSRF origin checks, and sliding-window auth rate limiting.
  - `scrypt` per-user salted password hashing and `HttpOnly; SameSite=Lax` DB-backed sessions.
  - Strict RBAC & privacy isolation: members only see their own tickets, and `is_private` staff notes and internal audit entries are stripped server-side.
  - Magic-byte validated image uploads (`/api/uploads`, `<= 2MB`) with mobile camera capture support.
  - Background worker (`src/jobs/slaWorker.js`) running periodic SLA breach escalation and 48-hour auto-closure.
- **Data Layer (`src/db/schema.sql`, `src/db/database.js`):**
  - Normalized **3NF SQLite** schema with automatic schema migrations (`schema_migrations`): `roles`, `departments`, `users`, `categories`, `tickets`, `ticket_comments`, `ticket_feedback`, `audit_logs`, `notifications`, `system_settings`, `sessions`, and `password_resets`.

---

## 🚀 Key Features

### 1. 🔐 Authentication, Registration & RBAC (`index.html`)
- **Email & Password Authentication:** Verified against salted `scrypt` password hashes in SQLite.
- **Route Guards:** Unauthenticated `/api/*` requests return `401 Unauthorized`; portals verify active sessions and redirect unauthorized roles.
- **Member Self-Registration & Password Reset:** Configurable open registration and token-based password reset (`/api/auth/register`, `/api/auth/forgot-password`, `/api/auth/reset-password`).
- **Environment-Gated Demo Switcher:** Controlled by `ENABLE_DEMO_LOGIN` (`true` in development, `false` in production).

### 2. 🛡️ Admin Operations & Field Support Dashboard (`admin-dashboard.html`)
- **📞 Quick Log Walk-in / Phone Call Ticket:** Staff can immediately log tickets on behalf of callers/walk-in users with location, device/asset tag, and phone number so zero support calls go unrecorded.
- **📍 Field Context & 1-Click Calling:** Every ticket displays **Location / Room / Floor**, **Device / Asset ID**, and a clickable **`tel:` phone link** so engineers know exactly where to go and who to call.
- **✅ Instant Close & Resolution Summary:** Close tickets immediately on-site (without waiting for the 48h timer) and log a **Resolution Summary / Parts Replaced** note for future reference.
- **📅 Daily, Weekly & Monthly Work Reports (`?period=today|week|month|all`):** Track how many tickets were created and resolved today, over the last 7 days, over the last 30 days, or all-time per technician via live Chart.js analytics.
- **Intelligent Auto-Assignment Engine:**
  - **Load Balancing (Least Workload):** Routes to the active engineer with the fewest open tickets.
  - **Round-Robin:** Cycles sequentially across active administrators.
  - **Domain Specialization:** Routes tickets by category (`Network`, `Hardware`, `Software`, `Account & Access`, `Billing`).
- **Staff Internal Notes & Canned Responses:** Toggle between Public Replies and Staff-Only Private Notes (`isPrivate: true`), plus quick canned reply templates.
- **Exports & Backup:** Formula-safe CSV export (`/api/tickets/export/csv` including Location, Asset Tag, Contact Phone, and Resolution Summary), printable ticket dossier, and full database JSON backup (`/api/backup`).

### 3. 👤 Mobile-Ready Member Workspace (`member-dashboard.html`)
- **Create Tickets from Phone + Camera Capture:** Submit issues with Title, Category, Priority, **Location / Room**, **Device / Asset ID**, **Contact Phone**, Tags, and direct mobile camera photo capture (`capture="environment"`).
- **Smart Auto-Help & Knowledge Base:** Real-time troubleshooting suggestions while typing ticket titles and a searchable self-service Knowledge Base.
- **Live Pipeline, Replies & Audit Trail:** Track `Submitted ➔ Pending Review ➔ In Process ➔ Resolved`, exchange public replies, and print privacy-safe ticket summaries.
- **48-Hour Reopen & 5-Star Feedback:** Reopen `Resolved` tickets within 48 hours if an issue persists, and submit 1–5★ satisfaction ratings.

---

## 📁 Project Structure

```text
automated-support-ticket-system/
├── server.js                   # HTTP server entrypoint, security headers & router
├── package.json                # Node.js >=22.5.0 scripts & metadata
├── .env.example                # Environment configuration template
├── Dockerfile & docker-compose.yml
├── manifest.json / sw.js / icon.svg  # Installable PWA manifest & service worker
├── src/
│   ├── config.js               # Environment & runtime configuration loader
│   ├── db/
│   │   ├── schema.sql          # 3NF relational schema (SQLite)
│   │   └── database.js         # DB initializer, migrations & idempotent seed data
│   ├── middleware/
│   │   └── auth.js             # Session cookies, auth lookup & rate limiter
│   ├── routes/
│   │   └── api.js              # REST API endpoints (/api/*)
│   ├── services/
│   │   ├── ticketService.js    # Ticket lifecycle, routing, stats, RBAC & field data
│   │   ├── uploadService.js    # Magic-byte image upload validator & storage
│   │   ├── sseService.js       # Server-Sent Events real-time broadcaster
│   │   ├── emailService.js     # Outbound SMTP / audit email dispatcher
│   │   └── kbData.js           # Knowledge Base, canned replies & smart tips
│   ├── jobs/
│   │   └── slaWorker.js        # Background SLA escalation & 48h auto-close job
│   └── utils/
│       └── security.js         # scrypt hashing, tokens & CSV sanitization
├── index.html                  # Sign In / Register / Password Reset portal
├── admin-dashboard.html        # Admin operations & field dispatch portal
├── member-dashboard.html       # Member self-service portal
├── api.js                      # Frontend fetch & SSE client wrapper
├── script.js / admin.js / member.js / data.js
├── style.css / dashboard.css
├── uploads/                    # Uploaded ticket photos (git-ignored)
├── android-app/                # Ultra-lightweight native Android WebView app (~100-200 KB APK)
├── .github/workflows/          # Automated Android APK build workflow
├── test_enterprise_features.js # Unit tests for client/data helpers (30 tests)
├── test_backend_api.js         # Full-stack API, DB, RBAC & field tests (56 tests)
├── SRS_AND_ERD.md / .docx / .pdf
└── README.md
```

---

## 💻 Setup & Running

### Prerequisites
- **Node.js `>= 22.5.0`** (uses built-in `node:sqlite`, `node:http`, and `node:crypto` — zero external npm packages required).

### Run Locally
1. Clone the repository and enter the directory:
   ```bash
   git clone https://github.com/mdhamzadul/automated-support-ticket-system.git
   cd automated-support-ticket-system
   ```
2. *(Optional)* Copy `.env.example` to `.env` to customize port, session secret, SMTP, or demo mode:
   ```bash
   cp .env.example .env
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open `http://127.0.0.1:8080` in your browser (or install to your phone home screen via browser **"Add to Home Screen / Install App"**).

---

## 📱 Lightweight Android App (`android-app/`)

A minimal native Android app (`com.supportdesk.app`) with **zero external Android dependencies** (no AppCompat/Compose/Capacitor bloat) so the compiled release APK stays ultra-small (~100–200 KB) while supporting every feature of both portals:

- **Unified Role-Based Access:** One app for both Members (opens Member Workspace) and Admins (opens Admin Operations Dashboard).
- **Native Camera & Gallery Upload:** Supports direct Android camera capture (`MediaStore`) for attaching issue photos.
- **1-Tap Phone Dialer (`tel:`):** Tapping any requester's contact number opens the Android dialer.
- **Configurable Server URL (`⚙` button):** Tap the floating gear icon (or the offline screen button) to point the app to your LAN IP (`http://192.168.x.x:8080`), emulator (`http://10.0.2.2:8080`), or live HTTPS domain.

### Building / Downloading the APK
- **GitHub Actions (Automatic):** Every push to `android-app/` triggers `.github/workflows/android-apk.yml` and publishes `SupportDesk-Android-APK` (`app-debug.apk` & `app-release-unsigned.apk`) under the repository's **Actions** tab.
- **Android Studio / Local Gradle:** Open `android-app/` in Android Studio or run `gradle assembleDebug` inside `android-app/` (requires JDK 17 & Android SDK 35).

---

## ⚙️ Production Deployment

### 1. Environment Variables (`.env`)
- `NODE_ENV=production`
- `HOST=0.0.0.0`
- `SESSION_SECRET=<long-random-hex-string>` (`openssl rand -hex 32`)
- `COOKIE_SECURE=true` (when served over HTTPS)
- `ENABLE_DEMO_LOGIN=false` (hides 1-click demo switcher on login screen)
- `SEED_DEMO_DATA=false` (prevents seeding default demo accounts)
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (bootstraps initial Super Admin on empty DB)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (enables real outbound SMTP email notifications)

### 2. Run with Docker
```bash
cp .env.example .env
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
| `GET /api/tickets` / `POST /api/tickets` | Authenticated | List (paginated, RBAC-scoped) or create tickets (supports Walk-in/Call logging by Staff) |
| `GET` / `PATCH` / `DELETE /api/tickets/:id` | Scoped / Staff | View, update status/assignee/resolutionSummary (Staff), delete (Admin) |
| `POST /api/tickets/:id/comments` | Scoped | Add public reply or staff-only private note |
| `POST /api/tickets/:id/reactivate` | Scoped | Reopen `Resolved` ticket within 48h window |
| `POST /api/tickets/:id/feedback` | Scoped | Submit 1–5★ rating & comment |
| `POST /api/uploads` | Authenticated | Upload validated PNG/JPEG/GIF/WebP photo |
| `GET /api/events` | Authenticated | Real-time SSE updates stream |
| `GET /api/stats?period=today\|week\|month\|all` | Staff / Member | Period-filtered workload analytics & summary counts |
| `GET /api/tickets/export/csv` | Admin | Formula-safe CSV export with field metadata |
| `GET /api/backup` | Admin | Full JSON database snapshot export |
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

- `npm run test:unit` — Runs [`test_enterprise_features.js`](test_enterprise_features.js) (**30/30 passing**)
- `npm run test:api` — Runs [`test_backend_api.js`](test_backend_api.js) (**56/56 passing**)
