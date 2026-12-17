'use strict';

const fs = require('node:fs');
const { URL } = require('node:url');
const {
  verifyPassword,
  hashPassword,
  generateToken,
  hashToken,
  escapeCsvCell
} = require('../utils/security');
const { runInTransaction } = require('../db/database');
const {
  createSession,
  getAuthenticatedUser,
  destroySession,
  RateLimiter
} = require('../middleware/auth');
const {
  CANNED_RESPONSES,
  getSmartSuggestions,
  getKnowledgeBase
} = require('../services/kbData');

function sendJson(res, statusCode, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > maxBytes) {
        const err = new Error('Request payload too large.');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(parsed && typeof parsed === 'object' ? parsed : {});
      } catch {
        const err = new Error('Invalid JSON body.');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function getClientIp(req, config) {
  if (config && config.trustProxy) {
    const fwd = req.headers['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd.trim()) {
      return fwd.split(',')[0].trim();
    }
  }
  return req.socket?.remoteAddress || '127.0.0.1';
}

function isOriginAllowed(req, config) {
  const origin = req.headers.origin;
  if (!origin) return true;
  if (config.corsOrigin && origin === config.corsOrigin) return true;
  try {
    const originUrl = new URL(origin);
    const hostHeader = (req.headers.host || '').toLowerCase();
    return originUrl.host.toLowerCase() === hostHeader;
  } catch {
    return false;
  }
}

function createApiHandler({ db, config, ticketService, uploadService, sseService, emailService }) {
  const authLimiter = new RateLimiter(60 * 1000, config.isProd ? 20 : 120);

  return async function handleApiRequest(req, res, urlObj) {
    const pathname = urlObj.pathname;
    const method = req.method.toUpperCase();

    try {
      // CSRF protection for browser state-changing requests
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !isOriginAllowed(req, config)) {
        return sendJson(res, 403, { error: 'Forbidden: Cross-origin request rejected.' });
      }

      // 1. Health check (verifies DB + upload storage)
      if (method === 'GET' && pathname === '/api/health') {
        db.prepare('SELECT 1 AS ok').get();
        fs.accessSync(config.uploadDir, fs.constants.R_OK | fs.constants.W_OK);
        return sendJson(res, 200, {
          status: 'ok',
          version: '3.0.0',
          env: config.nodeEnv,
          uptimeSeconds: Math.floor(process.uptime())
        });
      }

      // 2. Public bootstrap metadata (no secrets/passwords)
      if (method === 'GET' && pathname === '/api/bootstrap') {
        const settings = ticketService.getSettings();
        const payload = {
          systemName: settings.systemName,
          allowMemberRegistration: settings.allowMemberRegistration,
          enableDemoLogin: config.enableDemoLogin
        };
        if (config.enableDemoLogin) {
          payload.demoAdmins = ticketService.getStaffAdmins().map(a => ({
            name: a.name,
            email: a.email,
            role: a.role,
            specialty: a.specialty
          }));
          payload.demoMembers = ticketService.getMembers().slice(0, 20).map(m => ({
            name: m.name,
            email: m.email,
            department: m.department
          }));
        }
        return sendJson(res, 200, payload);
      }

      // 3. Authentication routes
      if (method === 'POST' && pathname === '/api/auth/login') {
        if (!authLimiter.check(getClientIp(req, config))) {
          return sendJson(res, 429, { error: 'Too many login attempts. Please wait a minute and try again.' });
        }
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        if (!email || !password || password.length > 128) {
          return sendJson(res, 400, { error: 'Valid email and password are required.' });
        }

        const userRow = db.prepare(`
          SELECT u.*, r.role_name, d.dept_name
          FROM users u
          JOIN roles r ON r.role_id = u.role_id
          JOIN departments d ON d.dept_id = u.dept_id
          WHERE u.email = ?
        `).get(email);

        if (!userRow || userRow.status !== 'Active' || !verifyPassword(password, userRow.password_hash)) {
          return sendJson(res, 401, { error: 'Invalid email or password.' });
        }

        const { cookieHeader } = createSession(db, userRow.user_id, config);
        const user = {
          userId: userRow.user_id,
          code: userRow.code,
          name: userRow.full_name,
          email: userRow.email,
          roleName: userRow.role_name,
          role: userRow.role_name === 'Admin' || userRow.role_name === 'Team Lead' ? 'admin' : 'member',
          title: userRow.designation,
          department: userRow.dept_name,
          specialty: userRow.specialty,
          avatar: userRow.avatar,
          color: userRow.color,
          bg: userRow.bg
        };

        return sendJson(res, 200, { user }, { 'Set-Cookie': cookieHeader });
      }

      if (method === 'POST' && pathname === '/api/auth/register') {
        if (!authLimiter.check(getClientIp(req, config))) {
          return sendJson(res, 429, { error: 'Too many requests. Please wait a minute.' });
        }
        const settings = ticketService.getSettings();
        if (!settings.allowMemberRegistration) {
          return sendJson(res, 403, { error: 'Self-registration is currently disabled by the administrator.' });
        }
        const body = await readJsonBody(req);
        const password = String(body.password || '');
        if (password.length < 8 || password.length > 128) {
          return sendJson(res, 400, { error: 'Password must be between 8 and 128 characters long.' });
        }

        const created = ticketService.createMember({
          name: body.name,
          email: body.email,
          department: body.department || 'General',
          designation: 'Standard Member',
          password
        });
        const { cookieHeader } = createSession(db, created.userId, config);
        return sendJson(res, 201, {
          user: {
            userId: created.userId,
            code: created.id,
            name: created.name,
            email: created.email,
            roleName: 'Member',
            role: 'member',
            title: created.role,
            department: created.department
          }
        }, { 'Set-Cookie': cookieHeader });
      }

      if (method === 'POST' && pathname === '/api/auth/logout') {
        const clearCookie = destroySession(req, db, config);
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearCookie });
      }

      if (method === 'POST' && pathname === '/api/auth/forgot-password') {
        if (!authLimiter.check(getClientIp(req, config))) {
          return sendJson(res, 429, { error: 'Too many requests. Please wait a minute.' });
        }
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const userRow = email ? db.prepare('SELECT user_id, email, full_name FROM users WHERE email = ?').get(email) : null;

        let devResetToken = null;
        if (userRow) {
          const rawToken = generateToken(24);
          const tokenHash = hashToken(rawToken, config.sessionSecret);
          const now = new Date();
          const expiresAt = new Date(now.getTime() + 30 * 60 * 1000).toISOString();
          db.prepare(`
            INSERT INTO password_resets (user_id, token_hash, expires_at, used, created_at)
            VALUES (?, ?, ?, 0, ?)
          `).run(userRow.user_id, tokenHash, expiresAt, now.toISOString());

          await emailService.sendMail({
            to: userRow.email,
            subject: 'Support Desk Password Reset',
            text: `Hello ${userRow.full_name}, use this reset token within 30 minutes: ${rawToken}`
          });
          if (!config.isProd) {
            devResetToken = rawToken;
          }
        }

        const resp = { message: 'If an account matches that email, a password reset instruction has been dispatched.' };
        if (devResetToken) resp.devResetToken = devResetToken;
        return sendJson(res, 200, resp);
      }

      if (method === 'POST' && pathname === '/api/auth/reset-password') {
        if (!authLimiter.check(getClientIp(req, config))) {
          return sendJson(res, 429, { error: 'Too many requests.' });
        }
        const body = await readJsonBody(req);
        const token = String(body.token || '').trim();
        const newPassword = String(body.newPassword || '');
        if (!token || newPassword.length < 8 || newPassword.length > 128) {
          return sendJson(res, 400, { error: 'Valid reset token and password (8-128 chars) are required.' });
        }

        const tokenHash = hashToken(token, config.sessionSecret);
        const resetRow = db.prepare(`
          SELECT * FROM password_resets
          WHERE token_hash = ? AND used = 0
        `).get(tokenHash);

        if (!resetRow || new Date(resetRow.expires_at).getTime() <= Date.now()) {
          return sendJson(res, 400, { error: 'Reset token is invalid or expired.' });
        }

        const newHash = hashPassword(newPassword);
        runInTransaction(db, () => {
          db.prepare('UPDATE users SET password_hash = ? WHERE user_id = ?').run(newHash, resetRow.user_id);
          db.prepare('UPDATE password_resets SET used = 1 WHERE reset_id = ?').run(resetRow.reset_id);
          db.prepare('DELETE FROM sessions WHERE user_id = ?').run(resetRow.user_id);
        });
        return sendJson(res, 200, { ok: true, message: 'Password updated successfully. Please sign in.' });
      }

      // All routes below require authentication
      const user = getAuthenticatedUser(req, db, config);
      if (!user) {
        return sendJson(res, 401, { error: 'Authentication required.' });
      }

      if (method === 'GET' && pathname === '/api/auth/me') {
        return sendJson(res, 200, { user });
      }

      if (method === 'POST' && pathname === '/api/auth/change-password') {
        const body = await readJsonBody(req);
        const currentPassword = String(body.currentPassword || '');
        const newPassword = String(body.newPassword || '');
        if (!currentPassword || newPassword.length < 8 || newPassword.length > 128) {
          return sendJson(res, 400, { error: 'Current password and a new password (8-128 chars) are required.' });
        }
        const userRow = db.prepare('SELECT password_hash FROM users WHERE user_id = ?').get(user.userId);
        if (!userRow || !verifyPassword(currentPassword, userRow.password_hash)) {
          return sendJson(res, 401, { error: 'Current password is incorrect.' });
        }
        const newHash = hashPassword(newPassword);
        runInTransaction(db, () => {
          db.prepare('UPDATE users SET password_hash = ? WHERE user_id = ?').run(newHash, user.userId);
          db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.userId);
        });
        const { cookieHeader } = createSession(db, user.userId, config);
        return sendJson(res, 200, { ok: true, message: 'Password updated successfully.' }, { 'Set-Cookie': cookieHeader });
      }

      // SSE real-time events stream
      if (method === 'GET' && pathname === '/api/events') {
        if (process.env.VERCEL) {
          res.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform'
          });
          res.write('retry: 30000\nevent: connected\ndata: {"mode":"serverless"}\n\n');
          return res.end();
        }
        return sseService.addClient(res, user);
      }

      // Knowledge base, smart suggestions & canned responses
      if (method === 'GET' && pathname === '/api/kb') {
        const q = urlObj.searchParams.get('q') || '';
        const cat = urlObj.searchParams.get('category') || 'ALL';
        return sendJson(res, 200, { items: getKnowledgeBase(q, cat) });
      }

      if (method === 'GET' && pathname === '/api/smart-suggestions') {
        const q = urlObj.searchParams.get('q') || '';
        return sendJson(res, 200, { items: getSmartSuggestions(q) });
      }

      if (method === 'GET' && pathname === '/api/canned-responses') {
        if (!ticketService.isStaff(user)) {
          return sendJson(res, 403, { error: 'Forbidden' });
        }
        return sendJson(res, 200, { items: CANNED_RESPONSES });
      }

      // File upload (images <= 2MB)
      if (method === 'POST' && pathname === '/api/uploads') {
        const body = await readJsonBody(req, Math.ceil(config.maxUploadBytes * 1.6));
        const saved = uploadService.saveBase64Image(body.dataUrl);
        return sendJson(res, 201, saved);
      }

      // Stats
      if (method === 'GET' && pathname === '/api/stats') {
        const period = urlObj.searchParams.get('period') || 'all';
        return sendJson(res, 200, ticketService.getStats(user, period));
      }

      // CSV export (Admin only per SRS RBAC)
      if (method === 'GET' && pathname === '/api/tickets/export/csv') {
        if (user.roleName !== 'Admin') {
          return sendJson(res, 403, { error: 'Forbidden: Only administrators can export CSV reports.' });
        }
        const result = ticketService.listTickets(user, {
          status: urlObj.searchParams.get('status') || 'ALL',
          priority: urlObj.searchParams.get('priority') || 'ALL',
          search: urlObj.searchParams.get('search') || '',
          page: 1,
          limit: 200
        });
        const headers = ['Ticket ID', 'Title', 'Category', 'Priority', 'Status', 'Location', 'Asset Tag', 'Contact Phone', 'Assigned To', 'Requester', 'Email', 'Created', 'Resolved At', 'Time Taken', 'Updated', 'Admin Note', 'Resolution Summary'];
        const rows = result.items.map(t => [
          t.id, t.title, t.category, t.priority,
          t.status === 'In Progress' ? 'In Process' : t.status,
          t.location || '', t.assetTag || '', t.contactPhone || '',
          t.assignedTo || 'Unassigned', t.memberName, t.memberEmail,
          t.createdAt, t.resolvedAt || t.closedAt || '', t.durationLabel || '',
          t.updatedAt, t.adminNote || '', t.resolutionSummary || ''
        ].map(escapeCsvCell).join(','));
        const csv = [headers.join(','), ...rows].join('\n');
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="support-tickets-${new Date().toISOString().slice(0, 10)}.csv"`
        });
        return res.end(csv);
      }

      // Tickets collection
      if (method === 'GET' && pathname === '/api/tickets') {
        const result = ticketService.listTickets(user, {
          status: urlObj.searchParams.get('status') || 'ALL',
          priority: urlObj.searchParams.get('priority') || 'ALL',
          category: urlObj.searchParams.get('category') || 'ALL',
          search: urlObj.searchParams.get('search') || '',
          assignedToMe: urlObj.searchParams.get('assignedToMe') === 'true',
          page: urlObj.searchParams.get('page'),
          limit: urlObj.searchParams.get('limit')
        });
        return sendJson(res, 200, result);
      }

      if (method === 'POST' && pathname === '/api/tickets') {
        const body = await readJsonBody(req);
        const created = ticketService.createTicket(user, body);
        return sendJson(res, 201, { ticket: created });
      }

      // Single ticket & sub-resources: /api/tickets/:id[/action]
      const ticketMatch = /^\/api\/tickets\/([A-Za-z0-9-]+)(?:\/([a-z-]+))?$/.exec(pathname);
      if (ticketMatch) {
        const ticketId = ticketMatch[1];
        const action = ticketMatch[2] || null;

        if (!action && method === 'GET') {
          return sendJson(res, 200, { ticket: ticketService.getTicketById(user, ticketId) });
        }
        if (!action && method === 'PATCH') {
          const body = await readJsonBody(req);
          const updated = ticketService.updateTicket(user, ticketId, body);
          return sendJson(res, 200, { ticket: updated });
        }
        if (!action && method === 'DELETE') {
          return sendJson(res, 200, ticketService.deleteTicket(user, ticketId));
        }
        if (action === 'comments' && method === 'POST') {
          const body = await readJsonBody(req);
          const updated = ticketService.addComment(user, ticketId, body);
          return sendJson(res, 201, { ticket: updated });
        }
        if (action === 'reactivate' && method === 'POST') {
          const body = await readJsonBody(req);
          const updated = ticketService.reactivateTicket(user, ticketId, body.reason);
          return sendJson(res, 200, { ticket: updated });
        }
        if (action === 'feedback' && method === 'POST') {
          const body = await readJsonBody(req);
          const updated = ticketService.submitFeedback(user, ticketId, body.rating, body.comment);
          return sendJson(res, 200, { ticket: updated });
        }
      }

      // Users & Technicians directory
      if (method === 'GET' && pathname === '/api/users') {
        if (!ticketService.isStaff(user)) {
          return sendJson(res, 403, { error: 'Forbidden' });
        }
        return sendJson(res, 200, {
          admins: ticketService.getStaffAdmins(),
          members: ticketService.getMembers()
        });
      }

      if (method === 'POST' && pathname === '/api/users') {
        if (user.roleName !== 'Admin') {
          return sendJson(res, 403, { error: 'Forbidden: Only administrators can add members.' });
        }
        const body = await readJsonBody(req);
        const created = ticketService.createMember({
          name: body.name,
          email: body.email,
          department: body.department,
          designation: body.role || body.designation,
          password: body.password || 'password123'
        });
        return sendJson(res, 201, { member: created });
      }

      const userStatusMatch = /^\/api\/users\/(\d+)\/status$/.exec(pathname);
      if (userStatusMatch && method === 'PATCH') {
        const body = await readJsonBody(req);
        const updated = ticketService.setUserStatus(user, userStatusMatch[1], body.status);
        return sendJson(res, 200, { user: updated });
      }

      // Settings
      if (method === 'GET' && pathname === '/api/settings') {
        const settings = ticketService.getSettings();
        if (!ticketService.isStaff(user)) {
          return sendJson(res, 200, {
            settings: {
              systemName: settings.systemName,
              soundEnabled: settings.soundEnabled,
              allowMemberRegistration: settings.allowMemberRegistration
            }
          });
        }
        return sendJson(res, 200, { settings });
      }

      if (method === 'PUT' && pathname === '/api/settings') {
        if (user.roleName !== 'Admin') {
          return sendJson(res, 403, { error: 'Forbidden: Only administrators can modify system settings.' });
        }
        const body = await readJsonBody(req);
        const updated = ticketService.updateSettings(user.userId, body);
        return sendJson(res, 200, { settings: updated });
      }

      // Notifications
      if (method === 'GET' && pathname === '/api/notifications') {
        return sendJson(res, 200, { items: ticketService.getNotifications(user) });
      }

      if (method === 'POST' && pathname === '/api/notifications/read') {
        const body = await readJsonBody(req);
        ticketService.markNotificationsRead(user, body.notifId || null);
        return sendJson(res, 200, { ok: true });
      }

      // Backup export (Admin only)
      if (method === 'GET' && pathname === '/api/backup') {
        const backup = ticketService.exportBackup(user);
        return sendJson(res, 200, backup);
      }

      return sendJson(res, 404, { error: 'API endpoint not found.' });
    } catch (err) {
      const status = err.statusCode || 500;
      return sendJson(res, status, { error: err.message || 'Internal server error.' });
    }
  };
}

module.exports = {
  createApiHandler,
  sendJson
};
