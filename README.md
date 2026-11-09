# Automated Support Ticket System 🎫

An intuitive, responsive, and lightweight **Automated Support Ticket System** designed to streamline issue tracking, resolution workflows, and user feedback between team members and administrators.

---

## 🚀 Key Features

### 1. 🔐 Simple & Role-Based Authentication (`index.html`)
- Clean, responsive login interface with zero external dependencies.
- **Role Selection:** Switch between Administrator and Member accounts.
- **1-Click Demo Access:** Instant access via **Admin Portal** or **Member Portal** quick buttons.
- Password visibility toggle and client-side validation.

### 2. 🛡️ Admin Dashboard (`admin-dashboard.html`)
- **System Settings & Policy Management:**
  - Configurable system portal name and central support email.
  - Auto-Assignment engine toggle.
  - Email notifications and member self-registration toggles.
  - SLA (Service Level Agreement) response targets for Urgent, Medium, and Low priorities.
- **Ticket Management:**
  - View all tickets submitted across the organization.
  - Search tickets by keyword, title, requester name, or email.
  - Filter by status (`Open`, `In Progress`, `Resolved`, `Closed`) and priority (`Urgent`, `High`, `Medium`, `Low`).
  - Manage individual ticket status in real time.
  - Review member satisfaction ratings and comments.
- **Real-Time Analytics:** Counters for Total, Pending, In Progress, Resolved tickets, and average rating.
- **Members Directory:** Track registered members and their submitted ticket counts.

### 3. 👤 Member Dashboard (`member-dashboard.html`)
- **Create Support Tickets:**
  - Intuitive modal form with problem title, category (`Software`, `Hardware`, `Network`, `Account & Access`, `Billing`), priority urgency, and detailed description.
- **Live Work Status Tracker:**
  - Visual step-by-step resolution pipeline:
    `Ticket Submitted` ➔ `In Review` ➔ `In Progress` ➔ `Resolved`.
- **Older Tickets & History:**
  - Dedicated tab displaying all previous resolved/closed tickets with instant search filtering.
- **Interactive Feedback & Rating:**
  - 5-star rating selector with comment submission for resolved tickets.
  - Feedback automatically updates and reflects in the Admin portal.

### 4. 💾 Shared Data Persistence (`data.js`)
- Client-side storage layer powered by `localStorage`.
- Changes made in the Member portal (e.g., creating a ticket, leaving feedback) immediately sync with the Admin portal and vice-versa.
- Pre-seeded with sample tickets and default settings for immediate testing out of the box.

---

## 📁 Project Structure

```text
Automated Support Ticket System/
├── index.html              # Login page with role-based routing
├── style.css               # Modern styling for the login interface
├── script.js               # Login logic, credentials auto-fill, and redirection
├── admin-dashboard.html    # Full Admin portal (Settings, Tickets, Members)
├── admin.js                # Admin logic, status updating, filtering & SLA controls
├── member-dashboard.html   # Member portal (Ticket creation, tracking, history)
├── member.js               # Member logic, live status timeline & star ratings
├── dashboard.css           # Modern shared styling for both dashboards
├── data.js                 # Central state manager & localStorage repository
└── README.md               # Project documentation
```

---

## 💻 How to Run

No build tools, Node.js, or backend servers are required!

1. Clone or download this repository.
2. Open [`index.html`](index.html) by double-clicking it in your browser (Chrome, Edge, Firefox, etc.).
3. Choose your role:
   - Click **🛡️ Admin Portal** or log in with `admin@support.com` to explore the admin operations.
   - Click **👤 Member Portal** or log in with `alex@company.com` to create tickets, track progress, and give feedback.

---

## 🧪 Demo Credentials

| Role | Email / Username | Password | Default Portal |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@support.com` | `admin123` | [`admin-dashboard.html`](admin-dashboard.html) |
| **Member** | `alex@company.com` | `password123` | [`member-dashboard.html`](member-dashboard.html) |
