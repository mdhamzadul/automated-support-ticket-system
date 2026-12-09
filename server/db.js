const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
  TWO_DAYS_MS,
  formatNow,
  createInitialDatabase
} = require('./seed');

const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

function ensureDbExists() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDatabase();
    writeDb(initial);
  }
}

function readDb() {
  ensureDbExists();
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    const initial = createInitialDatabase();
    writeDb(initial);
    return initial;
  }
}

function writeDb(db) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

function signToken(payload, secret) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({
    ...payload,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch (e) {
    return null;
  }
}

function sanitizeMember(member) {
  if (!member) return null;
  const { passwordHash, ...safe } = member;
  return safe;
}

function checkAutoClose(db) {
  let updated = false;
  const now = Date.now();

  (db.tickets || []).forEach(ticket => {
    if (ticket.status === 'Open') {
      ticket.status = 'Pending';
      updated = true;
    }
    if (ticket.status === 'Resolved') {
      if (!ticket.autoCloseAt) {
        ticket.autoCloseAt = new Date(now + TWO_DAYS_MS).toISOString();
        updated = true;
      } else if (now >= new Date(ticket.autoCloseAt).getTime()) {
        ticket.status = 'Closed';
        ticket.closedAt = new Date().toISOString();
        ticket.autoClosed = true;
        if (!Array.isArray(ticket.auditTrail)) ticket.auditTrail = [];
        ticket.auditTrail.unshift({
          action: 'Auto-Closed',
          by: 'System Automation',
          role: 'admin',
          time: formatNow(),
          detail: 'Automatically closed after 48-hour resolution window.'
        });
        updated = true;
      }
    }
  });

  if (updated) {
    writeDb(db);
  }
  return updated;
}

function getAutoAssignee(db, category) {
  if (!db.settings || !db.settings.autoAssign) return 'Unassigned';
  if (category === 'Network' || category === 'Hardware') {
    return 'Rafiq Ahmed (DevOps & IT)';
  }
  if (category === 'Software' || category === 'Account & Access') {
    return 'Tariq Hasan (Backend Engineering)';
  }
  return 'Admin Support Team';
}

function addNotification(db, { title, message, ticketId, targetRole, targetEmail }) {
  if (!Array.isArray(db.notifications)) db.notifications = [];
  const notif = {
    id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title,
    message,
    ticketId: ticketId || null,
    targetRole: targetRole || 'all',
    targetEmail: targetEmail || null,
    time: formatNow(),
    read: false
  };
  db.notifications.unshift(notif);
  if (db.notifications.length > 50) db.notifications.pop();
  return notif;
}

module.exports = {
  DB_PATH,
  readDb,
  writeDb,
  signToken,
  verifyToken,
  sanitizeMember,
  checkAutoClose,
  getAutoAssignee,
  addNotification
};
