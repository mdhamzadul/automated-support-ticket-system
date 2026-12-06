'use strict';

const { generateToken, hashToken } = require('../utils/security');

const SESSION_COOKIE_NAME = 'sd_session';

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

function buildSessionCookie(token, maxAgeSeconds, secure) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function createSession(db, userId, config) {
  const token = generateToken(32);
  const tokenHash = hashToken(token, config.sessionSecret);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.sessionTtlMs).toISOString();

  db.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
    VALUES (?, ?, ?, ?)
  `).run(tokenHash, userId, expiresAt, now.toISOString());

  return {
    token,
    cookieHeader: buildSessionCookie(token, config.sessionTtlMs / 1000, config.cookieSecure)
  };
}

function getSessionTokenFromRequest(req) {
  const cookies = parseCookies(req);
  if (cookies[SESSION_COOKIE_NAME]) return cookies[SESSION_COOKIE_NAME];
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return null;
}

function getAuthenticatedUser(req, db, config) {
  const token = getSessionTokenFromRequest(req);
  if (!token) return null;
  const tokenHash = hashToken(token, config.sessionSecret);
  const row = db.prepare(`
    SELECT s.session_id, s.expires_at,
           u.user_id, u.code, u.full_name, u.email, u.designation, u.specialty,
           u.avatar, u.color, u.bg, u.status,
           r.role_name, d.dept_name
    FROM sessions s
    JOIN users u ON u.user_id = s.user_id
    JOIN roles r ON r.role_id = u.role_id
    JOIN departments d ON d.dept_id = u.dept_id
    WHERE s.token_hash = ?
  `).get(tokenHash);

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now() || row.status !== 'Active') {
    db.prepare('DELETE FROM sessions WHERE session_id = ?').run(row.session_id);
    return null;
  }

  return {
    userId: row.user_id,
    code: row.code,
    name: row.full_name,
    email: row.email,
    roleName: row.role_name,
    role: row.role_name === 'Admin' || row.role_name === 'Team Lead' ? 'admin' : 'member',
    title: row.designation,
    department: row.dept_name,
    specialty: row.specialty,
    avatar: row.avatar,
    color: row.color,
    bg: row.bg
  };
}

function destroySession(req, db, config) {
  const token = getSessionTokenFromRequest(req);
  if (token) {
    const tokenHash = hashToken(token, config.sessionSecret);
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
  }
  return buildSessionCookie('', 0, config.cookieSecure);
}

class RateLimiter {
  constructor(windowMs = 60000, maxRequests = 40) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
    this.hits = new Map();
  }

  prune(now) {
    for (const [k, list] of this.hits.entries()) {
      const fresh = list.filter(ts => now - ts < this.windowMs);
      if (fresh.length === 0) this.hits.delete(k);
      else this.hits.set(k, fresh);
    }
  }

  check(key) {
    const now = Date.now();
    if (this.hits.size > 1000) this.prune(now);
    const list = (this.hits.get(key) || []).filter(ts => now - ts < this.windowMs);
    if (list.length >= this.maxRequests) {
      this.hits.set(key, list);
      return false;
    }
    list.push(now);
    this.hits.set(key, list);
    return true;
  }
}

module.exports = {
  SESSION_COOKIE_NAME,
  createSession,
  getAuthenticatedUser,
  destroySession,
  RateLimiter
};
