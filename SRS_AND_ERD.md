# Software Requirement Specification (SRS) & ERD
**Project:** Automated Support Ticket System  
**Version:** 1.0 (Simple & Concise Edition)

---

## 1. System Overview & Full-Stack Architecture

The **Automated Support Ticket System** streamlines issue reporting, technician assignment, SLA tracking, and feedback collection between organization members and IT support administrators.

### 3-Tier Full-Stack Architecture
```mermaid
flowchart LR
    UI["Presentation Layer (Frontend)<br/>HTML5, CSS3, JavaScript<br/>Login, Member & Admin Portals"]
    API["Application Layer (Backend API)<br/>REST API + RBAC Middleware<br/>Auto-Assign, SLA & 48h Cron"]
    DB["Data Layer (Relational DB)<br/>Normalized 3NF SQL Schema<br/>PostgreSQL / MySQL / SQLite"]

    UI <-->|"HTTPS / JSON"| API
    API <-->|"SQL / ORM"| DB
```

- **Frontend (Current Workspace):** Built with HTML5, CSS3, and modular JavaScript ([`index.html`](index.html), [`admin-dashboard.html`](admin-dashboard.html), [`member-dashboard.html`](member-dashboard.html), [`data.js`](data.js) using `localStorage` for zero-setup prototype execution).
- **Backend (Target Full-Stack Layer):** RESTful API enforcing JWT/session authentication, Role-Based Access Control (RBAC), category-based ticket routing, SLA breach checks, and a scheduled 48-hour auto-close job.
- **Database (Target Relational Layer):** Normalized 3NF relational database replacing flat JSON objects with linked tables.

---

## 2. Role-Based Access Control (RBAC)

| Feature / Permission | Admin | Technician / Team Lead | Member |
| :--- | :---: | :---: | :---: |
| Sign In / Toggle Dark-Light Theme | ✅ | ✅ | ✅ |
| Create Ticket & Attach Screenshot | ✅ | ✅ | ✅ (Own) |
| View All Organization Tickets | ✅ | Assigned / Dept | ❌ (Own Only) |
| Assign Technician & Delete Ticket | ✅ | ❌ | ❌ |
| Update Status (`Pending` → `In Process` → `Resolved`) | ✅ | ✅ | ❌ |
| Reply in Ticket Conversation Thread | ✅ | ✅ | ✅ (Own) |
| Reactivate `Resolved` Ticket (within 48h) | ✅ | ❌ | ✅ (Own) |
| Submit 1–5★ Rating & Feedback | ❌ | ❌ | ✅ (Own) |
| Manage Members, SLA & System Settings | ✅ | ❌ | ❌ |
| Export Filtered Tickets to CSV | ✅ | ❌ | ❌ |

---

## 3. Software Requirement Specification (SRS)

### 3.1 Functional Requirements
- **FR-1 (Authentication & RBAC):** Users authenticate by email/password and are routed to the Admin or Member portal based on assigned role.
- **FR-2 (Ticket Submission):** Members create tickets with Title, Category, Priority (`Low`, `Medium`, `High`, `Urgent`), Description, and an optional compressed screenshot attachment.
- **FR-3 (Auto-Assignment):** When enabled in settings, new tickets auto-route to a technician based on Category (e.g., `Network`/`Hardware` → DevOps & IT; `Software`/`Access` → Backend Engineering).
- **FR-4 (SLA Monitoring):** Active (`Pending` / `In Process`) tickets are tracked against priority-based SLA hour limits (`High/Urgent`, `Medium`, `Low`) and flagged if overdue.
- **FR-5 (Two-Way Communication):** Technicians and members exchange replies in a ticket conversation thread, alongside an Admin resolution note.
- **FR-6 (48-Hour Grace Period & Auto-Close):** Marking a ticket `Resolved` starts a 48-hour countdown. If the member does not reopen it within 48 hours, the system auto-transitions it to `Closed`.
- **FR-7 (Member Reactivation):** Within the 48-hour window, a member can reopen a `Resolved` ticket with a reason, moving it immediately back to `In Process`.
- **FR-8 (Feedback & Reporting):** Members rate resolved/closed tickets (1–5★ + comment). Admins can search, filter, view satisfaction scores, and export CSV reports.

### 3.2 Non-Functional Requirements
- **NFR-1 (Usability):** Clean, responsive UI supporting both desktop and mobile screens with Light/Dark mode.
- **NFR-2 (Security):** Input sanitization/HTML escaping to prevent XSS, strict RBAC checks on every route, and hashed passwords in the backend database.
- **NFR-3 (Reliability):** Real-time state synchronization and automated background checks for SLA alerts and 48-hour auto-closure.
- **NFR-4 (Maintainability):** Modular separation of data layer, business rules, and UI scripts.

---

## 4. Core Business Workflow

```mermaid
flowchart TD
    A["Member Creates Ticket<br/>(Title, Category, Priority, Screenshot)"] --> B["Status: Pending"]
    B --> C{"Auto-Assign<br/>Enabled?"}
    C -- Yes --> D["Assign Technician<br/>by Category"]
    C -- No --> E["Unassigned Queue"]
    D --> F["Technician Picks Up<br/>Status: In Process"]
    E --> F
    F --> G["Admin / Tech Marks<br/>Status: Resolved<br/>(Starts 48h Countdown)"]
    G --> H{"Member Reports Issue<br/>Within 48 Hours?"}
    H -- Yes --> I["Member Reactivates Ticket<br/>(Logs Reason)"]
    I --> F
    H -- No (48h Expired) --> J["System Auto-Closes<br/>Status: Closed"]
    G --> K["Member Submits<br/>1-5★ Feedback"]
    J --> K
```

---

## 5. Relational Database Normalization (1NF → 2NF → 3NF)

Currently, the prototype stores nested objects (`comments[]`, `feedback{}`) inside `localStorage`. In the relational backend, the schema is normalized to **Third Normal Form (3NF)**:

1. **First Normal Form (1NF):**
   - Eliminated repeating groups and multi-valued attributes by moving `comments[]` out of `TICKETS` into a separate `TICKET_COMMENTS` table and ensuring every column holds atomic values.
2. **Second Normal Form (2NF):**
   - Every table uses a single-column Primary Key (`user_id`, `ticket_id`, `comment_id`, etc.), eliminating any partial functional dependencies.
3. **Third Normal Form (3NF):**
   - Removed transitive dependencies by separating `ROLES`, `DEPARTMENTS`, `CATEGORIES`, and `TICKET_FEEDBACK` from `USERS` and `TICKETS` (e.g., department names are stored once in `DEPARTMENTS`, and nullable `feedback` columns are isolated in `TICKET_FEEDBACK`).

---

## 6. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    ROLES ||--o{ USERS : "assigned to"
    DEPARTMENTS ||--o{ USERS : "belongs to"
    USERS ||--o{ TICKETS : "submits (member_id)"
    USERS ||--o{ TICKETS : "handles (assigned_to_id)"
    CATEGORIES ||--o{ TICKETS : "classifies"
    TICKETS ||--o{ TICKET_COMMENTS : "has"
    USERS ||--o{ TICKET_COMMENTS : "writes"
    TICKETS ||--o| TICKET_FEEDBACK : "receives"
    USERS ||--o{ SYSTEM_SETTINGS : "updates"

    ROLES {
        int role_id PK
        string role_name "Admin | Team Lead | Member"
    }

    DEPARTMENTS {
        int dept_id PK
        string dept_name "Engineering, Finance, IT..."
    }

    USERS {
        int user_id PK
        string full_name
        string email UK
        string password_hash
        int role_id FK
        int dept_id FK
        string status "Active | Inactive"
        date joined_at
    }

    CATEGORIES {
        int category_id PK
        string category_name "Network, Hardware, Software..."
        int default_tech_id FK
    }

    TICKETS {
        string ticket_id PK "e.g. TCK-1001"
        string title
        text description
        string priority "Low | Medium | High | Urgent"
        string status "Pending | In Process | Resolved | Closed"
        text admin_note
        text attachment_url
        int member_id FK
        int assigned_to_id FK
        int category_id FK
        datetime created_at
        datetime resolved_at
        datetime auto_close_at
        datetime closed_at
    }

    TICKET_COMMENTS {
        int comment_id PK
        string ticket_id FK
        int sender_id FK
        text message
        datetime created_at
    }

    TICKET_FEEDBACK {
        int feedback_id PK
        string ticket_id FK "Unique"
        int rating "1 to 5"
        text comment
        datetime submitted_at
    }

    SYSTEM_SETTINGS {
        int setting_id PK
        string system_name
        string support_email
        boolean auto_assign
        boolean email_notifications
        int sla_hours_high
        int sla_hours_medium
        int sla_hours_low
        int updated_by FK
    }
```
