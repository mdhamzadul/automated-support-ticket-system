# Automated Support Ticket System 🎫

An intuitive, responsive, and lightweight **Automated Support Ticket System** designed to streamline issue tracking, technician assignment, SLA monitoring, resolution workflows, visual analytics, activity audit trails, and user feedback between team members and administrators.

---

## 🚀 Key Features

### 1. 🔐 Simple & Role-Based Authentication (`index.html`)
- Clean, responsive login interface with zero external dependencies.
- **Role Selection:** Switch between Administrator and Member accounts.
- **10 Pre-Registered Members:** Quick-pick dropdown to sign in as any of the 10 team members (`alex@company.com`, `sarah@company.com`, `david@company.com`, `nadia@company.com`, `tariq@company.com`, `maya@company.com`, `liam@company.com`, `sofia@company.com`, `rafiq@company.com`, `chloe@company.com`).
- **Dark / Light Mode Toggle (`🌙 / ☀️`):** Synced across all portals.

### 2. 🛡️ Admin Operations Dashboard (`admin-dashboard.html`)
- **Visual Analytics with Chart.js:**
  - **Tickets by Category (Doughnut Chart):** Real-time distribution across Network, Hardware, Software, Account & Access, Billing.
  - **Technician Workload & Performance (Bar Chart):** Active vs. Resolved distribution per support engineer.
- **In-App Notification Center (🔔):** Live alert bell with unread badge counter, ticket jump links, and mark-all-as-read.
- **Workflow Overview Cards:** Clickable stat cards for **Pending**, **Process Tasks**, **Resolved (48h Window)**, and **All-Time Finished**.
- **Ticket Management & Technician Assignment:**
  - Search by keyword, ID, requester, or category, and filter by status (`Pending`, `In Process`, `Resolved`, `Closed`) or priority.
  - Assign tickets to support technicians (`Rafiq Ahmed`, `Tariq Hasan`, `Admin Support Team`) or let the Auto-Assignment engine route by category.
  - **Filter & Search:** Live search by ID, title, or requester name, with status, priority filters, and a **1-click ↺ Reset Filters** shortcut.
  - Add **Technician / Admin Notes**, view attached **screenshots**, exchange **conversation replies**, or delete tickets.
  - **Live SLA Monitoring:** Automatically flags active tickets against configured SLA response limits (`⚠️ SLA Overdue` / `SLA: Xh left`).
  - **48-Hour Auto-Close Countdown:** Resolved tickets show a live countdown and automatically transition to `Closed` after 48 hours unless reactivated by the member.
  - **Audit Trail & Activity Timeline:** Complete timestamped audit log of every creation, assignment, status change, and note.
  - **Printable Dossier & PDF Export (🖨️):** Generates official formatted ticket summaries with printable layout.
  - **Export CSV:** Download currently filtered tickets as a `.csv` report.
- **System Settings & SLA Targets:** Configure portal name, support email, auto-assignment, notifications, self-registration, and priority-based SLA hours.
- **Members & Teams Directory:** View all 10+ members with ticket counts, search, and add new members.

### 3. 👤 Member Workspace (`member-dashboard.html`)
- **Smart Auto-Help & Self-Help Suggestions (💡):** As users type their problem title, the system automatically checks for known issues (VPN, Outlook, Password recovery, Display flickering, Tableau) and provides instant resolution steps before ticket creation!
- **Create Support Tickets:** Submit issues with Title, Category, Priority, Description with **live character counter (1000 max)**, and an **optional Screenshot Attachment** (auto-compressed for smooth storage).
- **In-App Notification Bell (🔔):** Instant alerts when technicians reply or resolve tickets.
- **Tab Badges & Fast Navigation:** View exact counts of active requests and past history directly on tab buttons.
- **Live Work Status & Conversation Thread:**
  - Step-by-step progress pipeline: `Ticket Submitted` ➔ `Pending Review` ➔ `In Process` ➔ `Resolved`.
  - View assigned technician, admin notes, attached screenshots, and send back-and-forth replies.
- **Detailed Audit Trail Accordion:** Expandable chronological history of each ticket's journey.
- **Printable Ticket Summary (🖨️):** Print official ticket receipt directly from the member portal.
- **Advanced Category & Priority Filters:** Search and filter active issues as well as past tickets.
- **Older Tickets, Reactivation & Feedback:**
  - View resolved/closed ticket history and search past issues.
  - **Reopen Issue:** If a problem persists during the 48-hour grace period, members can reactivate the ticket straight back to `In Process`.
  - **5-Star Rating & Feedback:** Interactive star rating and comments synced directly to the Admin portal.

### 4. 🛠️ Full-Stack Backend & Cross-Browser Persistence (`server.js`, `server/db.js`)
- Powered by **Node.js + Express** REST API with persistent JSON file storage (`server/data/db.json`).
- **Secure Authentication:** Password hashing with `crypto.scryptSync` + random salt and HMAC-SHA256 signed session tokens.
- **Resilient Dual-Mode (`data.js`):** Connects automatically to the Express backend at `http://localhost:5000`, and falls back smoothly to `localStorage` if opened offline via `file://`.

---

## 📁 Project Structure

```text
Automated Support Ticket System/
├── server.js               # Node.js + Express REST API server & static host
├── server/
│   ├── db.js               # Persistent database manager, token signing & auto-close
│   └── seed.js             # Initial seed data & scrypt password hashing helpers
├── package.json            # Backend dependencies & npm scripts
├── index.html              # Login page with role-based routing, auth validation & member picker
├── register.html           # Member registration page with password strength meter
├── style.css               # Styling for login & registration pages (Light & Dark mode)
├── script.js               # Login logic, credential verification, remember-me & redirection
├── register.js             # Registration logic, validation & auto-login to member portal
├── admin-dashboard.html    # Admin portal (Tickets, Charts, Notifications, Settings, SLA, Members)
├── admin.js                # Admin logic, Chart.js analytics, SLA, CSV export, Print & Audit trail
├── member-dashboard.html   # Member portal (Tickets, Smart Auto-Help, Notifications, attachments)
├── member.js               # Member logic, timeline, replies, smart suggestions, reopen & ratings
├── dashboard.css           # Shared responsive styling (Charts, Notifications, Timeline, Light & Dark mode)
├── data.js                 # Central API client & resilient localStorage fallback manager
└── README.md               # Project documentation
```

---

## 💻 How to Run

### Option 1: Full-Stack Backend Mode (Recommended)
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the Node.js + Express server:
   ```bash
   npm start
   ```
3. Open your browser at **[http://localhost:5000](http://localhost:5000)**.

### Option 2: Offline / Static Preview Mode
Open [`index.html`](index.html) directly in your browser (uses `localStorage` fallback automatically).

---

## 🧪 Demo Credentials

| Role | Email / Username | Password | Default Portal |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@support.com` | `admin123` | [`admin-dashboard.html`](admin-dashboard.html) |
| **Member (10 accounts)** | `alex@company.com` *(or any of the 10 members)* | `password123` | [`member-dashboard.html`](member-dashboard.html) |
