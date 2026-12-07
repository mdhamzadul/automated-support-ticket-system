'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { hashPassword, formatDateTime } = require('../utils/security');

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

function ensureDirForFile(filePath) {
  if (!filePath || filePath === ':memory:') return;
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function runInTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // ignore rollback failure if already rolled back
    }
    throw err;
  }
}

function getOrCreateRole(db, roleName) {
  db.prepare('INSERT OR IGNORE INTO roles (role_name) VALUES (?)').run(roleName);
  return db.prepare('SELECT role_id FROM roles WHERE role_name = ?').get(roleName).role_id;
}

function getOrCreateDepartment(db, deptName) {
  const clean = (deptName || 'General').trim() || 'General';
  db.prepare('INSERT OR IGNORE INTO departments (dept_name) VALUES (?)').run(clean);
  return db.prepare('SELECT dept_id FROM departments WHERE dept_name = ?').get(clean).dept_id;
}

function applyMigrations(db) {
  const applied = new Set(
    db.prepare('SELECT version FROM schema_migrations').all().map(r => Number(r.version))
  );

  const migrations = [
    {
      version: 1,
      name: 'add_ticket_seq_to_system_settings',
      up: () => {
        const cols = db.prepare('PRAGMA table_info(system_settings)').all().map(c => c.name);
        if (!cols.includes('ticket_seq')) {
          db.exec('ALTER TABLE system_settings ADD COLUMN ticket_seq INTEGER NOT NULL DEFAULT 1004;');
        }
      }
    },
    {
      version: 2,
      name: 'add_field_support_columns',
      up: () => {
        const userCols = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
        if (!userCols.includes('phone')) {
          db.exec("ALTER TABLE users ADD COLUMN phone TEXT NOT NULL DEFAULT '';");
        }
        const ticketCols = db.prepare('PRAGMA table_info(tickets)').all().map(c => c.name);
        if (!ticketCols.includes('location')) {
          db.exec("ALTER TABLE tickets ADD COLUMN location TEXT NOT NULL DEFAULT '';");
        }
        if (!ticketCols.includes('asset_tag')) {
          db.exec("ALTER TABLE tickets ADD COLUMN asset_tag TEXT NOT NULL DEFAULT '';");
        }
        if (!ticketCols.includes('contact_phone')) {
          db.exec("ALTER TABLE tickets ADD COLUMN contact_phone TEXT NOT NULL DEFAULT '';");
        }
        if (!ticketCols.includes('resolution_summary')) {
          db.exec("ALTER TABLE tickets ADD COLUMN resolution_summary TEXT NOT NULL DEFAULT '';");
        }
      }
    }
  ];

  for (const m of migrations) {
    if (applied.has(m.version)) continue;
    runInTransaction(db, () => {
      m.up();
      db.prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)')
        .run(m.version, m.name, new Date().toISOString());
    });
  }
}

function ensureBaselineCatalog(db) {
  getOrCreateRole(db, 'Admin');
  getOrCreateRole(db, 'Team Lead');
  getOrCreateRole(db, 'Member');

  for (const dept of ['IT Operations', 'General', 'Engineering', 'Support']) {
    getOrCreateDepartment(db, dept);
  }

  for (const cat of ['Software', 'Hardware', 'Network', 'Account & Access', 'Billing', 'General']) {
    db.prepare('INSERT OR IGNORE INTO categories (category_name) VALUES (?)').run(cat);
  }

  const hasSettings = db.prepare('SELECT 1 FROM system_settings WHERE setting_id = 1').get();
  if (!hasSettings) {
    db.prepare(`
      INSERT INTO system_settings (
        setting_id, system_name, support_email, auto_assign, routing_strategy,
        email_notifications, sound_enabled, auto_escalate, allow_member_registration,
        sla_hours_high, sla_hours_medium, sla_hours_low, round_robin_index, ticket_seq, updated_by
      ) VALUES (1, 'Support Desk', 'support@company.com', 1, 'least-workload', 1, 1, 1, 0, 4, 24, 48, 0, 1000, NULL)
    `).run();
  }
}

function seedProductionAdmin(db, adminSeed) {
  const existingUsers = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  if (existingUsers > 0) return;

  if (!adminSeed || !adminSeed.email || !adminSeed.password) {
    console.warn('[DB Init] Production database has 0 users. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env to bootstrap an initial Super Admin.');
    return;
  }

  const adminRoleId = getOrCreateRole(db, 'Admin');
  const deptId = getOrCreateDepartment(db, 'IT Operations');
  const initials = adminSeed.name.split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase() || 'AD';

  db.prepare(`
    INSERT INTO users (
      code, full_name, email, password_hash, role_id, dept_id,
      designation, specialty, avatar, color, bg, status, joined_at
    ) VALUES ('ADM-01', ?, ?, ?, ?, ?, 'Super Admin', 'System Architecture & Escalations', ?, '#991b1b', '#fee2e2', 'Active', ?)
  `).run(
    adminSeed.name,
    adminSeed.email,
    hashPassword(adminSeed.password),
    adminRoleId,
    deptId,
    initials,
    new Date().toISOString().slice(0, 10)
  );
}

function seedDemoDatabase(db) {
  const existingUsers = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  if (existingUsers > 0) return;

  const adminRoleId = getOrCreateRole(db, 'Admin');
  getOrCreateRole(db, 'Team Lead');
  const memberRoleId = getOrCreateRole(db, 'Member');

  const insertUser = db.prepare(`
    INSERT INTO users (
      code, full_name, email, password_hash, role_id, dept_id,
      designation, specialty, avatar, color, bg, status, joined_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?)
  `);

  const adminPasswordHash = hashPassword('admin123');
  const memberPasswordHash = hashPassword('password123');

  const adminSeeds = [
    {
      code: 'ADM-01',
      name: 'Md Hamzadul Islam',
      email: 'hamzadul@support.com',
      dept: 'IT Operations',
      designation: 'Super Admin',
      specialty: 'System Architecture & Escalations',
      avatar: 'HI',
      color: '#991b1b',
      bg: '#fee2e2'
    },
    {
      code: 'ADM-02',
      name: 'MD. Deloyer Hossain',
      email: 'deloyer@support.com',
      dept: 'Software & Billing',
      designation: 'Lead Support Engineer',
      specialty: 'Software & Billing Operations',
      avatar: 'DH',
      color: '#075985',
      bg: '#e0f2fe'
    },
    {
      code: 'ADM-03',
      name: 'Rafiq Ahmed',
      email: 'rafiq@support.com',
      dept: 'DevOps & IT',
      designation: 'DevOps & Cloud Specialist',
      specialty: 'Network, VPN & Infrastructure',
      avatar: 'RA',
      color: '#15803d',
      bg: '#dcfce7'
    },
    {
      code: 'ADM-04',
      name: 'Tariq Hasan',
      email: 'tariq@support.com',
      dept: 'Hardware Support',
      designation: 'Hardware Support Specialist',
      specialty: 'Hardware, Equipment & Devices',
      avatar: 'TH',
      color: '#854d0e',
      bg: '#fef9c3'
    }
  ];

  const adminIds = {};
  for (const a of adminSeeds) {
    const deptId = getOrCreateDepartment(db, a.dept);
    const res = insertUser.run(
      a.code, a.name, a.email, adminPasswordHash, adminRoleId, deptId,
      a.designation, a.specialty, a.avatar, a.color, a.bg, '2026-01-01'
    );
    adminIds[a.code] = Number(res.lastInsertRowid);
  }

  const memberSeeds = [
    { code: 'MEM-001', name: 'Alex Rivera', email: 'alex@company.com', dept: 'Engineering', designation: 'Standard Member', joinedAt: '2026-01-15' },
    { code: 'MEM-002', name: 'Sarah Jenkins', email: 'sarah@company.com', dept: 'Finance', designation: 'Standard Member', joinedAt: '2026-02-02' },
    { code: 'MEM-003', name: 'David Chen', email: 'david@company.com', dept: 'Operations', designation: 'Standard Member', joinedAt: '2026-02-18' },
    { code: 'MEM-004', name: 'Nadia Rahman', email: 'nadia@company.com', dept: 'Product Design', designation: 'Standard Member', joinedAt: '2026-03-10' },
    { code: 'MEM-005', name: 'Tariq Hasan', email: 'tariq@company.com', dept: 'Backend Engineering', designation: 'Team Lead', joinedAt: '2026-03-22' },
    { code: 'MEM-006', name: 'Maya Patel', email: 'maya@company.com', dept: 'Human Resources', designation: 'Standard Member', joinedAt: '2026-04-05' },
    { code: 'MEM-007', name: "Liam O'Connor", email: 'liam@company.com', dept: 'Sales & Growth', designation: 'Standard Member', joinedAt: '2026-05-12' },
    { code: 'MEM-008', name: 'Sofia Martinez', email: 'sofia@company.com', dept: 'Customer Success', designation: 'Standard Member', joinedAt: '2026-06-19' },
    { code: 'MEM-009', name: 'Rafiq Ahmed', email: 'rafiq@company.com', dept: 'DevOps & IT', designation: 'Team Lead', joinedAt: '2026-07-08' },
    { code: 'MEM-010', name: 'Chloe Bennett', email: 'chloe@company.com', dept: 'Marketing', designation: 'Standard Member', joinedAt: '2026-08-01' }
  ];

  const memberIds = {};
  for (const m of memberSeeds) {
    const deptId = getOrCreateDepartment(db, m.dept);
    const initials = m.name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
    const res = insertUser.run(
      m.code, m.name, m.email, memberPasswordHash, memberRoleId, deptId,
      m.designation, '', initials, '#1e40af', '#dbeafe', m.joinedAt
    );
    memberIds[m.email] = Number(res.lastInsertRowid);
  }

  const categorySeeds = [
    { name: 'Software', techId: adminIds['ADM-02'] },
    { name: 'Hardware', techId: adminIds['ADM-04'] },
    { name: 'Network', techId: adminIds['ADM-03'] },
    { name: 'Account & Access', techId: adminIds['ADM-02'] },
    { name: 'Billing', techId: adminIds['ADM-02'] },
    { name: 'General', techId: adminIds['ADM-01'] }
  ];
  const upsertCat = db.prepare(`
    INSERT INTO categories (category_name, default_tech_id) VALUES (?, ?)
    ON CONFLICT(category_name) DO UPDATE SET default_tech_id = excluded.default_tech_id
  `);
  const catIds = {};
  for (const c of categorySeeds) {
    upsertCat.run(c.name, c.techId);
    catIds[c.name] = db.prepare('SELECT category_id FROM categories WHERE category_name = ?').get(c.name).category_id;
  }

  db.prepare(`
    UPDATE system_settings
    SET allow_member_registration = 1, ticket_seq = 1004, updated_by = ?
    WHERE setting_id = 1
  `).run(adminIds['ADM-01']);

  const now = Date.now();
  const recentCreatedIso = new Date(now - 2 * 60 * 60 * 1000).toISOString();
  const recentCreatedStr = formatDateTime(new Date(now - 2 * 60 * 60 * 1000));
  const pendingCreatedIso = new Date(now - 1 * 60 * 60 * 1000).toISOString();
  const pendingCreatedStr = formatDateTime(new Date(now - 1 * 60 * 60 * 1000));
  const resolvedAtIso = new Date(now - 12 * 60 * 60 * 1000).toISOString();
  const autoCloseIso = new Date(now + 36 * 60 * 60 * 1000).toISOString();
  const nowStr = formatDateTime(new Date(now));

  const insertTicket = db.prepare(`
    INSERT INTO tickets (
      ticket_id, title, description, priority, status, admin_note, attachment_url,
      member_id, assigned_to_id, category_id, tags_json, created_at, created_at_iso,
      updated_at, resolved_at, auto_close_at, closed_at, auto_closed
    ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertTicket.run(
    'TCK-1001',
    'VPN Connection drops intermittently',
    'Since yesterday afternoon, the corporate VPN keeps disconnecting every 10 minutes when accessing the internal database.',
    'High',
    'In Progress',
    'Investigating VPN gateway timeout logs.',
    memberIds['alex@company.com'],
    adminIds['ADM-03'],
    catIds['Network'],
    JSON.stringify(['#Network', '#VPN']),
    recentCreatedStr,
    recentCreatedIso,
    nowStr,
    null,
    null,
    null,
    0
  );

  insertTicket.run(
    'TCK-1002',
    'Request access to Financial Reporting Tool',
    'Need read and export permissions for Q4 revenue reports on Tableau.',
    'Medium',
    'Pending',
    '',
    memberIds['sarah@company.com'],
    adminIds['ADM-02'],
    catIds['Account & Access'],
    JSON.stringify(['#Account', '#Tableau']),
    pendingCreatedStr,
    pendingCreatedIso,
    pendingCreatedStr,
    null,
    null,
    null,
    0
  );

  insertTicket.run(
    'TCK-1003',
    'Laptop screen flickers on external monitor',
    'When connected to HDMI dock, display flickers black for 2 seconds. Replaced HDMI cable and updated display driver.',
    'Low',
    'Resolved',
    'Replaced faulty HDMI cable and updated GPU driver.',
    memberIds['alex@company.com'],
    adminIds['ADM-04'],
    catIds['Hardware'],
    JSON.stringify(['#Hardware', '#Monitor']),
    '2026-11-08 14:20',
    '2026-11-08T14:20:00.000Z',
    nowStr,
    resolvedAtIso,
    autoCloseIso,
    null,
    0
  );

  insertTicket.run(
    'TCK-1004',
    'Email client search indexing broken',
    'Outlook search returns zero results for emails older than 1 week. Rebuilt search index.',
    'Medium',
    'Closed',
    'Search index rebuilt and verified.',
    memberIds['david@company.com'],
    adminIds['ADM-02'],
    catIds['Software'],
    JSON.stringify(['#Software', '#Email']),
    '2026-11-04 10:00',
    '2026-11-04T10:00:00.000Z',
    '2026-11-06 12:00',
    '2026-11-06T12:00:00.000Z',
    null,
    '2026-11-08T12:00:00.000Z',
    1
  );

  const insertComment = db.prepare(`
    INSERT INTO ticket_comments (ticket_id, sender_id, message, is_private, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertComment.run('TCK-1001', adminIds['ADM-03'], 'Checking firewall session timeout settings now.', 0, nowStr);
  insertComment.run('TCK-1001', adminIds['ADM-03'], 'Internal Staff Note: Gateway session timeout extended from 300s to 1800s. Monitoring logs.', 1, nowStr);
  insertComment.run('TCK-1003', adminIds['ADM-04'], 'Cable swapped and driver updated. Please verify over the next 48 hours.', 0, '2026-11-09 09:45');

  const insertFeedback = db.prepare(`
    INSERT INTO ticket_feedback (ticket_id, rating, comment, submitted_at)
    VALUES (?, ?, ?, ?)
  `);
  insertFeedback.run('TCK-1003', 5, 'Super fast response! Driver update fixed it completely.', '2026-11-09T10:00:00.000Z');
  insertFeedback.run('TCK-1004', 4, 'Resolved quickly, thank you!', '2026-11-06T13:00:00.000Z');

  const insertAudit = db.prepare(`
    INSERT INTO audit_logs (ticket_id, actor_id, actor_name, actor_role, action, detail, is_private, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertAudit.run('TCK-1001', memberIds['alex@company.com'], 'Alex Rivera', 'member', 'Ticket Created', 'Initial issue reported: VPN dropping every 10 minutes.', 0, recentCreatedStr);
  insertAudit.run('TCK-1001', adminIds['ADM-03'], 'System Engine', 'admin', 'Technician Assigned', 'Auto-assigned to Rafiq Ahmed (DevOps & Cloud Specialist).', 0, recentCreatedStr);
  insertAudit.run('TCK-1001', adminIds['ADM-03'], 'Rafiq Ahmed', 'admin', 'Status Updated', 'Moved to In Progress. Note: Investigating VPN gateway timeout logs.', 0, nowStr);
  insertAudit.run('TCK-1001', adminIds['ADM-03'], 'Rafiq Ahmed', 'admin', 'Internal Note Added', '🔒 [Staff Only]: Gateway session timeout extended from 300s to 1800s.', 1, nowStr);
  insertAudit.run('TCK-1002', memberIds['sarah@company.com'], 'Sarah Jenkins', 'member', 'Ticket Created', 'Requested Tableau Q4 revenue report access.', 0, pendingCreatedStr);
  insertAudit.run('TCK-1003', memberIds['alex@company.com'], 'Alex Rivera', 'member', 'Ticket Created', 'External monitor flickers black for 2 seconds.', 0, '2026-11-08 14:20');
  insertAudit.run('TCK-1003', adminIds['ADM-04'], 'Tariq Hasan', 'admin', 'Status Updated', 'Status set to Resolved. 48h grace period active.', 0, '2026-11-09 09:45');
  insertAudit.run('TCK-1004', memberIds['david@company.com'], 'David Chen', 'member', 'Ticket Created', 'Outlook search index broken.', 0, '2026-11-04 10:00');
  insertAudit.run('TCK-1004', null, 'System Automation', 'admin', 'Auto-Closed', 'Auto-closed after 48h expiration.', 0, '2026-11-08 12:00');

  const insertNotif = db.prepare(`
    INSERT INTO notifications (notif_id, title, message, ticket_id, target_role, target_user_id, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `);
  insertNotif.run('NOTIF-101', 'Technician Assigned', 'Rafiq Ahmed (DevOps & Cloud Specialist) was assigned to investigate TCK-1001.', 'TCK-1001', 'member', memberIds['alex@company.com'], nowStr);
  insertNotif.run('NOTIF-102', 'Ticket Resolved (48h Window)', 'TCK-1003 has been marked as Resolved. 48-hour auto-close window started.', 'TCK-1003', 'member', memberIds['alex@company.com'], '2026-11-09 09:45');
  insertNotif.run('NOTIF-103', '5-Star Feedback Received', 'Alex Rivera submitted 5-star rating for TCK-1003.', 'TCK-1003', 'admin', null, '2026-11-09 10:00');
  insertNotif.run('NOTIF-104', 'New Support Ticket Created', 'Sarah Jenkins submitted TCK-1002 ("Request access to Financial Reporting Tool").', 'TCK-1002', 'admin', null, pendingCreatedStr);
}

function initDatabase(dbPath, options = {}) {
  ensureDirForFile(dbPath);
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA synchronous = NORMAL;');
    db.exec('PRAGMA temp_store = MEMORY;');
  }

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);
  applyMigrations(db);

  runInTransaction(db, () => {
    ensureBaselineCatalog(db);
    if (options.seedDemoData !== false) {
      seedDemoDatabase(db);
    } else {
      seedProductionAdmin(db, options.adminSeed);
    }
  });

  return db;
}

module.exports = {
  initDatabase,
  runInTransaction,
  getOrCreateRole,
  getOrCreateDepartment
};
