-- Automated Support Ticket System - 3NF Relational Database Schema (SRS_AND_ERD.md)

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS roles (
  role_id INTEGER PRIMARY KEY AUTOINCREMENT,
  role_name TEXT NOT NULL UNIQUE CHECK (role_name IN ('Admin', 'Team Lead', 'Member'))
);

CREATE TABLE IF NOT EXISTS departments (
  dept_id INTEGER PRIMARY KEY AUTOINCREMENT,
  dept_name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS users (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role_id INTEGER NOT NULL REFERENCES roles(role_id),
  dept_id INTEGER NOT NULL REFERENCES departments(dept_id),
  designation TEXT NOT NULL DEFAULT 'Standard Member',
  specialty TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT 'US',
  color TEXT NOT NULL DEFAULT '#1e40af',
  bg TEXT NOT NULL DEFAULT '#dbeafe',
  phone TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  joined_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  category_id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_name TEXT NOT NULL UNIQUE,
  default_tech_id INTEGER REFERENCES users(user_id)
);

CREATE TABLE IF NOT EXISTS tickets (
  ticket_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Resolved', 'Closed')),
  admin_note TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  asset_tag TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  resolution_summary TEXT NOT NULL DEFAULT '',
  attachment_url TEXT,
  member_id INTEGER NOT NULL REFERENCES users(user_id),
  assigned_to_id INTEGER REFERENCES users(user_id),
  category_id INTEGER NOT NULL REFERENCES categories(category_id),
  tags_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  created_at_iso TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  resolved_at TEXT,
  auto_close_at TEXT,
  closed_at TEXT,
  auto_closed INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS ticket_comments (
  comment_id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id TEXT NOT NULL REFERENCES tickets(ticket_id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(user_id),
  message TEXT NOT NULL,
  is_private INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ticket_feedback (
  feedback_id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id TEXT NOT NULL UNIQUE REFERENCES tickets(ticket_id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  submitted_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  audit_id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id TEXT NOT NULL REFERENCES tickets(ticket_id) ON DELETE CASCADE,
  actor_id INTEGER REFERENCES users(user_id),
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  is_private INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  notif_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  ticket_id TEXT REFERENCES tickets(ticket_id) ON DELETE CASCADE,
  target_role TEXT NOT NULL DEFAULT 'all',
  target_user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS system_settings (
  setting_id INTEGER PRIMARY KEY CHECK (setting_id = 1),
  system_name TEXT NOT NULL DEFAULT 'Support Desk',
  support_email TEXT NOT NULL DEFAULT 'support@company.com',
  auto_assign INTEGER NOT NULL DEFAULT 1,
  routing_strategy TEXT NOT NULL DEFAULT 'least-workload' CHECK (routing_strategy IN ('least-workload', 'round-robin', 'specialization')),
  email_notifications INTEGER NOT NULL DEFAULT 1,
  sound_enabled INTEGER NOT NULL DEFAULT 1,
  auto_escalate INTEGER NOT NULL DEFAULT 1,
  allow_member_registration INTEGER NOT NULL DEFAULT 1,
  sla_hours_high INTEGER NOT NULL DEFAULT 4,
  sla_hours_medium INTEGER NOT NULL DEFAULT 24,
  sla_hours_low INTEGER NOT NULL DEFAULT 48,
  round_robin_index INTEGER NOT NULL DEFAULT 0,
  ticket_seq INTEGER NOT NULL DEFAULT 1004,
  updated_by INTEGER REFERENCES users(user_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  session_id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS password_resets (
  reset_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tickets_member ON tickets(member_id);
CREATE INDEX IF NOT EXISTS idx_tickets_assigned ON tickets(assigned_to_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
CREATE INDEX IF NOT EXISTS idx_tickets_created_iso ON tickets(created_at_iso DESC);
CREATE INDEX IF NOT EXISTS idx_comments_ticket ON ticket_comments(ticket_id);
CREATE INDEX IF NOT EXISTS idx_audit_ticket ON audit_logs(ticket_id);
CREATE INDEX IF NOT EXISTS idx_notifications_target ON notifications(target_role, target_user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_resets_token ON password_resets(token_hash);
