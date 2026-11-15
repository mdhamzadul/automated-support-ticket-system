# Automated Support Ticket System 🎫

An intuitive, responsive, and lightweight **Automated Support Ticket System** designed to streamline issue tracking, technician assignment, SLA monitoring, resolution workflows, and user feedback between team members and administrators.

---

## 🚀 Key Features

### 1. 🔐 Simple & Role-Based Authentication (`index.html`)
- Clean, responsive login interface with zero external dependencies.
- **Role Selection:** Switch between Administrator and Member accounts.
- **10 Pre-Registered Members:** Quick-pick dropdown to sign in as any of the 10 team members (`alex@company.com`, `sarah@company.com`, `david@company.com`, `nadia@company.com`, `tariq@company.com`, `maya@company.com`, `liam@company.com`, `sofia@company.com`, `rafiq@company.com`, `chloe@company.com`).
- **Dark / Light Mode Toggle (`🌙 / ☀️`):** Synced across all portals.

### 2. 🛡️ Admin Dashboard (`admin-dashboard.html`)
- **Workflow Overview Cards:** Clickable stat cards for **Pending**, **Process Tasks**, **Resolved (48h Window)**, and **All-Time Finished**.
- **Ticket Management & Technician Assignment:**
  - Search by keyword, ID, requester, or category, and filter by status (`Pending`, `In Process`, `Resolved`, `Closed`) or priority.
  - Assign tickets to support technicians (`Rafiq Ahmed`, `Tariq Hasan`, `Admin Support Team`) or let the Auto-Assignment engine route by category.
  - **Filter & Search:** Live search by ID, title, or requester name, with status, priority filters, and a **1-click ↺ Reset Filters** shortcut.
  - Add **Technician / Admin Notes**, view attached **screenshots**, exchange **conversation replies**, or delete tickets.
  - **Live SLA Monitoring:** Automatically flags active tickets against configured SLA response limits (`⚠️ SLA Overdue` / `SLA: Xh left`).
  - **48-Hour Auto-Close Countdown:** Resolved tickets show a live countdown and automatically transition to `Closed` after 48 hours unless reactivated by the member.
  - **Export CSV:** Download currently filtered tickets as a `.csv` report.
- **System Settings & SLA Targets:** Configure portal name, support email, auto-assignment, notifications, self-registration, and priority-based SLA hours.
- **Members & Teams Directory:** View all 10+ members with ticket counts, search, and add new members.

### 3. 👤 Member Dashboard (`member-dashboard.html`)
- **Create Support Tickets:** Submit issues with Title, Category, Priority, Description with **live character counter (1000 max)**, and an **optional Screenshot Attachment** (auto-compressed for smooth storage).
- **Tab Badges & Fast Navigation:** View exact counts of active requests and past history directly on tab buttons.
- **Live Work Status & Conversation Thread:**
  - Step-by-step progress pipeline: `Ticket Submitted` ➔ `Pending Review` ➔ `In Process` ➔ `Resolved`.
  - View assigned technician, admin notes, attached screenshots, and send back-and-forth replies.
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
├── index.html              # Login page with role-based routing & member picker
├── style.css               # Styling for login interface (Light & Dark mode)
├── script.js               # Login logic, member lookup & redirection
├── admin-dashboard.html    # Admin portal (Tickets, Settings, SLA, Members)
├── admin.js                # Admin logic, assignments, SLA, CSV export & replies
├── member-dashboard.html   # Member portal (Tickets, attachments, history)
├── member.js               # Member logic, timeline, replies, reopen & ratings
├── dashboard.css           # Shared responsive styling (Light & Dark mode)
├── data.js                 # Central state manager, auto-close & SLA engine
└── README.md               # Project documentation
```

---

## 💻 How to Run

No build tools, Node.js, or backend servers are required!

1. Clone or download this repository.
2. Open [`index.html`](index.html) by double-clicking it in your browser (Chrome, Edge, Firefox, etc.).
3. Choose **🛡️ Admin Portal** or select any of the 10 members and click **👤 Member Portal**.

---

## 🧪 Demo Credentials

| Role | Email / Username | Password | Default Portal |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@support.com` | `admin123` | [`admin-dashboard.html`](admin-dashboard.html) |
| **Member (10 accounts)** | `alex@company.com` *(or any of the 10 members)* | `password123` | [`member-dashboard.html`](member-dashboard.html) |
