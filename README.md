# Automated Support Ticket System 🎫

An intuitive, responsive, and lightweight **Automated Support Ticket System** designed to streamline issue tracking, technician assignment, SLA monitoring, resolution workflows, visual analytics, activity audit trails, and user feedback between team members and administrators.

---

## 🚀 Key Features

### 1. 🔐 Authentication & Multi-Role Profile Switcher (`index.html`)
- **Dual-Profile Fast Login Switcher:** 1-click tab toggle between **🛡️ Admin Team (4 Specialists)** and **👤 Members (10 Accounts)**.
- **Admin Team Profiles (4 Specialists):** Quick-login as `Md Hamzadul Islam` (Super Admin), `MD. Deloyer Hossain` (Lead Support Engineer), `Rafiq Ahmed` (DevOps & Cloud), or `Tariq Hasan` (Hardware Specialist).
- **10 Pre-Registered Members:** Quick-pick dropdown to sign in as any of the 10 team members (`alex@company.com`, `sarah@company.com`, `david@company.com`, `nadia@company.com`, `tariq@company.com`, `maya@company.com`, `liam@company.com`, `sofia@company.com`, `rafiq@company.com`, `chloe@company.com`).
- **Role Selection & Auto-Detection:** Automatically detects administrator accounts and switches portal destination accordingly.
- **Dark / Light Mode Toggle (`🌙 / ☀️`):** Synced across all portals in real-time.
- Pre-filled credentials, password visibility toggle (`👁️ / 🙈`), and session persistence.

### 2. 🛡️ Admin Operations Dashboard (`admin-dashboard.html`)
- **Multi-Admin Profile & Personalized Portal:** Displays active logged-in administrator (`Md Hamzadul Islam`, `MD. Deloyer Hossain`, `Rafiq Ahmed`, or `Tariq Hasan`) with personalized avatar initials, designation, and color themes.
- **"Assigned To Me" Quick Filter:** Dedicated stat card filtering tickets assigned directly to the logged-in administrator.
- **Intelligent Auto-Assignment Decision Engine:**
  - **Load Balancing (Least Workload - Default):** Automatically assigns new tickets to the technician with the fewest active tickets.
  - **Round-Robin (Sequential Cycling):** Distributes tickets equally in rotation (`Admin 1 ➔ Admin 2 ➔ Admin 3 ➔ Admin 4`).
  - **Domain Specialization:** Routes by technical expertise (Software, Hardware, Network, Billing/Access).
- **Keyboard Shortcuts & Productivity Bar (⌨️):**
  - Instant shortcuts guide modal accessible via `?` (or `Shift + /`) and the topbar keyboard button (`⌨️`).
  - `/` or `Ctrl + K`: Instantly focuses and selects the search bar.
  - `Esc`: Closes any open modal or dropdown.
  - `R`: Refreshes dashboard data and recalculates SLA metrics with audio chime.
  - `Alt + T`: Toggles between Dark and Light mode.
  - `Alt + S`: Toggles audio chime alerts.
- **1-Click Copy Ticket ID Reference (📋):**
  - Clickable `📋 Copy ID` buttons next to ticket IDs in table rows, active cards, and modal headers.
  - Copies formatted ticket reference directly to clipboard with visual toast confirmation and a subtle confirmation chime.
- **Staff-Only Private Internal Notes (🔒):** Dedicated "Public Reply" vs "Private Note" mode toggle in ticket conversations. Private notes are securely stored with `isPrivate: true` and strictly scrubbed from member views, enabling internal staff collaboration.
- **Canned Quick Responses (⚡):** Pre-built templated replies for common scenarios (Credential resets, Router restart, Replacement approved, SLA 48h window, Senior escalation, Screenshot requests).
- **Automated SLA Priority Escalation (🚨):** Periodically evaluates pending/in-progress tickets against configured SLA limits and automatically escalates overdue tickets to **Urgent** blocker priority while logging the escalation in the audit trail and notifying staff.
- **Ticket Tags & Labels (🏷️):** Visual tags (e.g. `#Network`, `#VPN`, `#Wi-Fi`, `#Hardware`) rendered across admin lists, member cards, and modal details.
- **Data Backup & Disaster Recovery (💾):** 1-click full system JSON backup export (`support-desk-backup-YYYY-MM-DD.json`), instant JSON restore, and emergency factory reset.
- **Administrators & Engineering Team Directory:** Live overview of all 4 admins showing current active workload, specialized domain, and system access.
- **Visual Analytics with Chart.js:**
  - **Tickets by Category (Doughnut Chart):** Real-time distribution across Network, Hardware, Software, Account & Access, Billing.
  - **Technician Workload & Performance (Bar Chart):** Active vs. Resolved distribution per support engineer.
- **In-App Notification Center (🔔):** Live alert bell with unread badge counter, ticket jump links, and mark-all-as-read.
- **Workflow Overview Cards:** Clickable stat cards for **Pending**, **Process Tasks**, **Assigned To Me**, **Resolved (48h Window)**, and **All-Time Finished**.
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
- **System Settings & SLA Targets:** Configure portal name, support email, auto-assignment, notifications, audio chimes, SLA escalation, self-registration, and priority-based SLA hours.
- **Members & Teams Directory:** View all 10+ members with ticket counts, search, and add new members.

### 3. 👤 Member Workspace (`member-dashboard.html`)
- **Keyboard Shortcuts & 1-Click Ticket Copy (⌨️ / 📋):**
  - Press `N` to instantly pop up the "Create New Ticket" form.
  - Press `/` or `Ctrl + K` to jump directly into the ticket search box.
  - 1-click `📋` button to copy Ticket IDs straight to clipboard.
- **Self-Service Knowledge Base & FAQs (📚):** Comprehensive searchable directory of technical articles, troubleshooting steps, and configuration walkthroughs categorized by Network, Security, Software, Hardware, and General.
- **Audio Chime Alerts (Web Audio API 🔊 / 🔇):** Topbar toggle for sound effects on ticket submissions and responses.
- **Smart Auto-Help & Self-Help Suggestions (💡):** As users type their problem title, the system automatically checks for known issues (VPN, Outlook, Password recovery, Display flickering, Tableau) and provides instant resolution steps before ticket creation!
- **Create Support Tickets:** Submit issues with Title, Category, Priority, Tags/Keywords, Description with **live character counter (1000 max)**, and an **optional Screenshot Attachment** (auto-compressed for smooth storage).
- **In-App Notification Bell (🔔):** Instant alerts when technicians reply or resolve tickets.
- **Tab Badges & Fast Navigation:** View exact counts of active requests, past history, and knowledge base directly on tab buttons.
- **Live Work Status & Conversation Thread:**
  - Step-by-step progress pipeline: `Ticket Submitted` ➔ `Pending Review` ➔ `In Process` ➔ `Resolved`.
  - View assigned technician, admin notes, attached screenshots, tags, and send back-and-forth replies.
  - **Privacy Guarantee:** Members can never see internal staff-only notes.
- **Detailed Audit Trail Accordion:** Expandable chronological history of each ticket's journey.
- **Printable Ticket Summary (🖨️):** Print official ticket receipt directly from the member portal.
- **Advanced Category & Priority Filters:** Search and filter active issues as well as past tickets.
- **Older Tickets, Reactivation & Feedback:**
  - View resolved/closed ticket history and search past issues.
  - **Reopen Issue:** If a problem persists during the 48-hour grace period, members can reactivate the ticket straight back to `In Process`.
  - **5-Star Rating & Feedback:** Interactive star rating and comments synced directly to the Admin portal.

### 4. 💾 Instant Cross-Tab Sync (`data.js`)
- Powered by `localStorage` with `storage` event listeners so changes made in the Member tab reflect immediately in the Admin tab (and vice versa).

---

## 📁 Project Structure

```text
Automated Support Ticket System/
├── index.html                  # Login page with role-based routing & member picker
├── style.css                   # Styling for login interface (Light & Dark mode)
├── script.js                   # Login logic, member lookup & redirection
├── admin-dashboard.html        # Admin portal (Tickets, Charts, Notifications, Settings, SLA, Members)
├── admin.js                    # Admin logic, Chart.js analytics, SLA, CSV export, Print & Audit trail
├── member-dashboard.html       # Member portal (Tickets, Smart Auto-Help, Notifications, attachments)
├── member.js                   # Member logic, timeline, replies, smart suggestions, reopen & ratings
├── dashboard.css               # Shared responsive styling (Charts, Notifications, Timeline, Light & Dark mode)
├── data.js                     # Central state manager, notifications, audit trail, auto-close & SLA engine
├── test_enterprise_features.js # Automated Node.js test suite (28 enterprise test cases)
├── SRS_AND_ERD.docx            # Detailed Software Requirement Specification & ERD (Word)
├── SRS_AND_ERD.pdf             # Software Requirement Specification & ERD (PDF)
├── Startup_Idea_Proposal.docx  # CSE 3292 Startup Idea Proposal (Word)
├── Startup_Idea_Proposal.pdf   # CSE 3292 Startup Idea Proposal (PDF)
└── README.md                   # Project documentation
```

---

## 💻 How to Run

No build tools, Node.js, or backend servers are required!

1. Clone or download this repository.
2. Open [`index.html`](index.html) by double-clicking it in your browser (Chrome, Edge, Firefox, etc.).
3. Choose **🛡️ Admin Portal** or select any of the 10 members and click **👤 Member Portal**.

---

## 🧪 Demo Credentials

| Role / Name | Email | Password | Specialty / Access |
| :--- | :--- | :--- | :--- |
| **🛡️ Md Hamzadul Islam** *(Super Admin)* | `hamzadul@support.com` | `admin123` | System Architecture & Escalations |
| **🛡️ MD. Deloyer Hossain** *(Lead Engineer)* | `deloyer@support.com` | `admin123` | Software & Billing Operations |
| **🛡️ Rafiq Ahmed** *(DevOps Specialist)* | `rafiq@support.com` | `admin123` | Network, VPN & Infrastructure |
| **🛡️ Tariq Hasan** *(Hardware Specialist)* | `tariq@support.com` | `admin123` | Hardware & Equipment Maintenance |
| **👤 Member Portal (10 Accounts)** | `alex@company.com` *(or choose from dropdown)* | `password123` | Standard Member Ticket Portal |

---

## 🧪 Automated Testing

An automated regression test suite covering all data integrity, algorithms, security filters, and SLA rules is included in `test_enterprise_features.js`.

To run the automated tests:
```bash
node test_enterprise_features.js
```

**Verification Results:**
- 30 test cases covering Multi-Admin routing, Private notes privacy filter, Web Audio synthesis, Canned response templates, Knowledge Base lookups, JSON Disaster Recovery, Automated SLA Priority Escalation, and Clipboard copy utilities.
- 100% pass rate (30 Passed, 0 Failed).
