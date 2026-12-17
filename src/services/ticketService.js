'use strict';

const crypto = require('node:crypto');
const { formatDateTime, hashPassword } = require('../utils/security');
const { runInTransaction, getOrCreateRole, getOrCreateDepartment } = require('../db/database');

const TWO_DAYS_MS = 48 * 60 * 60 * 1000;
const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High', 'Urgent']);
const VALID_STATUSES = new Set(['Pending', 'In Progress', 'Resolved', 'Closed']);

class TicketService {
  constructor(db, sseService = null, emailService = null, uploadService = null) {
    this.db = db;
    this.sse = sseService;
    this.email = emailService;
    this.upload = uploadService;
  }

  isStaff(user) {
    return Boolean(user && (user.roleName === 'Admin' || user.roleName === 'Team Lead'));
  }

  getSettings() {
    const row = this.db.prepare('SELECT * FROM system_settings WHERE setting_id = 1').get();
    if (!row) {
      return {
        systemName: 'Support Desk',
        supportEmail: 'support@company.com',
        autoAssign: true,
        routingStrategy: 'least-workload',
        emailNotifications: true,
        soundEnabled: true,
        autoEscalate: true,
        allowMemberRegistration: true,
        slaHoursHigh: 4,
        slaHoursMedium: 24,
        slaHoursLow: 48
      };
    }
    return {
      systemName: row.system_name,
      supportEmail: row.support_email,
      autoAssign: Boolean(row.auto_assign),
      routingStrategy: row.routing_strategy,
      emailNotifications: Boolean(row.email_notifications),
      soundEnabled: Boolean(row.sound_enabled),
      autoEscalate: Boolean(row.auto_escalate),
      allowMemberRegistration: Boolean(row.allow_member_registration),
      slaHoursHigh: Number(row.sla_hours_high),
      slaHoursMedium: Number(row.sla_hours_medium),
      slaHoursLow: Number(row.sla_hours_low)
    };
  }

  updateSettings(userId, patch) {
    const current = this.getSettings();
    const strategy = ['least-workload', 'round-robin', 'specialization'].includes(patch.routingStrategy)
      ? patch.routingStrategy
      : current.routingStrategy;

    const next = {
      systemName: String(patch.systemName ?? current.systemName).trim().slice(0, 80) || 'Support Desk',
      supportEmail: String(patch.supportEmail ?? current.supportEmail).trim().slice(0, 120) || 'support@company.com',
      autoAssign: patch.autoAssign !== undefined ? Boolean(patch.autoAssign) : current.autoAssign,
      routingStrategy: strategy,
      emailNotifications: patch.emailNotifications !== undefined ? Boolean(patch.emailNotifications) : current.emailNotifications,
      soundEnabled: patch.soundEnabled !== undefined ? Boolean(patch.soundEnabled) : current.soundEnabled,
      autoEscalate: patch.autoEscalate !== undefined ? Boolean(patch.autoEscalate) : current.autoEscalate,
      allowMemberRegistration: patch.allowMemberRegistration !== undefined ? Boolean(patch.allowMemberRegistration) : current.allowMemberRegistration,
      slaHoursHigh: Math.min(168, Math.max(1, Number(patch.slaHoursHigh ?? current.slaHoursHigh) || 4)),
      slaHoursMedium: Math.min(168, Math.max(1, Number(patch.slaHoursMedium ?? current.slaHoursMedium) || 24)),
      slaHoursLow: Math.min(168, Math.max(1, Number(patch.slaHoursLow ?? current.slaHoursLow) || 48))
    };

    this.db.prepare(`
      UPDATE system_settings
      SET system_name = ?, support_email = ?, auto_assign = ?, routing_strategy = ?,
          email_notifications = ?, sound_enabled = ?, auto_escalate = ?,
          allow_member_registration = ?, sla_hours_high = ?, sla_hours_medium = ?,
          sla_hours_low = ?, updated_by = ?
      WHERE setting_id = 1
    `).run(
      next.systemName,
      next.supportEmail,
      next.autoAssign ? 1 : 0,
      next.routingStrategy,
      next.emailNotifications ? 1 : 0,
      next.soundEnabled ? 1 : 0,
      next.autoEscalate ? 1 : 0,
      next.allowMemberRegistration ? 1 : 0,
      next.slaHoursHigh,
      next.slaHoursMedium,
      next.slaHoursLow,
      userId
    );

    if (this.sse) {
      this.sse.broadcast('settings:updated', { systemName: next.systemName });
    }
    return next;
  }

  getStaffAdmins() {
    return this.db.prepare(`
      SELECT u.user_id, u.code, u.full_name, u.email, u.designation, u.specialty,
             u.avatar, u.color, u.bg, u.status, u.joined_at, r.role_name, d.dept_name
      FROM users u
      JOIN roles r ON r.role_id = u.role_id
      JOIN departments d ON d.dept_id = u.dept_id
      WHERE r.role_name = 'Admin' AND u.status = 'Active'
      ORDER BY u.user_id ASC
    `).all().map(row => ({
      userId: row.user_id,
      id: row.code || `ADM-${row.user_id}`,
      name: row.full_name,
      email: row.email,
      role: row.designation,
      systemRole: row.role_name,
      department: row.dept_name,
      specialty: row.specialty,
      avatar: row.avatar,
      color: row.color,
      bg: row.bg,
      status: row.status,
      joinedAt: row.joined_at
    }));
  }

  getMembers() {
    return this.db.prepare(`
      SELECT u.user_id, u.code, u.full_name, u.email, u.designation, u.phone, u.status, u.joined_at,
             r.role_name, d.dept_name,
             (SELECT COUNT(*) FROM tickets t WHERE t.member_id = u.user_id) AS ticket_count
      FROM users u
      JOIN roles r ON r.role_id = u.role_id
      JOIN departments d ON d.dept_id = u.dept_id
      WHERE r.role_name != 'Admin'
      ORDER BY u.user_id ASC
    `).all().map(row => ({
      userId: row.user_id,
      id: row.code || `MEM-${String(row.user_id).padStart(3, '0')}`,
      name: row.full_name,
      email: row.email,
      phone: row.phone || '',
      department: row.dept_name,
      role: row.designation,
      systemRole: row.role_name,
      status: row.status,
      joinedAt: row.joined_at,
      ticketCount: Number(row.ticket_count || 0)
    }));
  }

  createMember({ name, email, department, designation, phone, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();
    if (!cleanName || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      const err = new Error('Valid name and email address are required.');
      err.statusCode = 400;
      throw err;
    }

    const existing = this.db.prepare('SELECT user_id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      const err = new Error('A user with this email already exists.');
      err.statusCode = 409;
      throw err;
    }

    const roleName = designation === 'Team Lead' ? 'Team Lead' : 'Member';
    const roleId = getOrCreateRole(this.db, roleName);
    const deptId = getOrCreateDepartment(this.db, department || 'General');
    const joinedAt = new Date().toISOString().slice(0, 10);
    const initials = cleanName.split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase() || 'US';
    const count = this.db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt + 1;
    const code = `MEM-${String(count).padStart(3, '0')}`;
    const passHash = hashPassword(password || 'password123');

    const cleanPhone = String(phone || '').trim().slice(0, 30);
    const res = this.db.prepare(`
      INSERT INTO users (
        code, full_name, email, password_hash, role_id, dept_id,
        designation, specialty, avatar, color, bg, phone, status, joined_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, '#1e40af', '#dbeafe', ?, 'Active', ?)
    `).run(code, cleanName, cleanEmail, passHash, roleId, deptId, designation || 'Standard Member', initials, cleanPhone, joinedAt);

    return {
      userId: Number(res.lastInsertRowid),
      id: code,
      name: cleanName,
      email: cleanEmail,
      department: department || 'General',
      role: designation || 'Standard Member',
      systemRole: roleName,
      status: 'Active',
      joinedAt,
      ticketCount: 0
    };
  }

  nextTicketId() {
    this.db.prepare('UPDATE system_settings SET ticket_seq = ticket_seq + 1 WHERE setting_id = 1').run();
    const row = this.db.prepare('SELECT ticket_seq FROM system_settings WHERE setting_id = 1').get();
    let seq = row ? Number(row.ticket_seq) : 1005;
    let candidate = `TCK-${seq}`;
    while (this.db.prepare('SELECT 1 FROM tickets WHERE ticket_id = ?').get(candidate)) {
      seq++;
      candidate = `TCK-${seq}`;
    }
    this.db.prepare('UPDATE system_settings SET ticket_seq = ? WHERE setting_id = 1').run(seq);
    return candidate;
  }

  setUserStatus(adminUser, targetUserId, nextStatus) {
    if (!adminUser || adminUser.roleName !== 'Admin') {
      const err = new Error('Forbidden: Only administrators can change user status.');
      err.statusCode = 403;
      throw err;
    }
    if (!['Active', 'Inactive'].includes(nextStatus)) {
      const err = new Error('Status must be Active or Inactive.');
      err.statusCode = 400;
      throw err;
    }
    const idNum = Number(targetUserId);
    if (!Number.isInteger(idNum) || idNum <= 0) {
      const err = new Error('Invalid user ID.');
      err.statusCode = 400;
      throw err;
    }
    if (idNum === adminUser.userId && nextStatus === 'Inactive') {
      const err = new Error('You cannot deactivate your own active administrator account.');
      err.statusCode = 400;
      throw err;
    }

    const existing = this.db.prepare('SELECT user_id, full_name, email, status FROM users WHERE user_id = ?').get(idNum);
    if (!existing) {
      const err = new Error('User not found.');
      err.statusCode = 404;
      throw err;
    }

    runInTransaction(this.db, () => {
      this.db.prepare('UPDATE users SET status = ? WHERE user_id = ?').run(nextStatus, idNum);
      if (nextStatus === 'Inactive') {
        this.db.prepare('DELETE FROM sessions WHERE user_id = ?').run(idNum);
      }
    });

    return { userId: idNum, name: existing.full_name, email: existing.email, status: nextStatus };
  }

  getAutoAssignee(categoryName) {
    const settings = this.getSettings();
    if (!settings.autoAssign) {
      return {
        userId: null,
        name: 'Unassigned',
        admin: null,
        strategy: 'Manual Routing',
        explanation: 'Auto-assignment is disabled in system settings. Ticket awaiting admin triage.'
      };
    }

    const admins = this.getStaffAdmins();
    if (!admins.length) {
      return {
        userId: null,
        name: 'Admin Support Team',
        admin: null,
        strategy: 'Default Team',
        explanation: 'Routed to central admin support team.'
      };
    }

    const strategy = settings.routingStrategy || 'least-workload';

    if (strategy === 'least-workload') {
      const loadRows = this.db.prepare(`
        SELECT assigned_to_id, COUNT(*) AS cnt
        FROM tickets
        WHERE status IN ('Pending', 'In Progress') AND assigned_to_id IS NOT NULL
        GROUP BY assigned_to_id
      `).all();
      const loadMap = {};
      for (const r of loadRows) loadMap[r.assigned_to_id] = Number(r.cnt);

      const sorted = [...admins].sort((a, b) => (loadMap[a.userId] || 0) - (loadMap[b.userId] || 0));
      const chosen = sorted[0];
      const count = loadMap[chosen.userId] || 0;
      return {
        userId: chosen.userId,
        name: `${chosen.name} (${chosen.role})`,
        admin: chosen,
        strategy: 'Load Balancing (Least Workload)',
        explanation: `Auto-assigned via Load Balancing to ${chosen.name} (lowest active load: ${count} ticket${count === 1 ? '' : 's'}).`
      };
    }

    if (strategy === 'round-robin') {
      const row = this.db.prepare('SELECT round_robin_index FROM system_settings WHERE setting_id = 1').get();
      let idx = row ? Number(row.round_robin_index) : 0;
      if (!Number.isFinite(idx) || idx < 0 || idx >= admins.length) idx = 0;
      const chosen = admins[idx];
      const nextIdx = (idx + 1) % admins.length;
      this.db.prepare('UPDATE system_settings SET round_robin_index = ? WHERE setting_id = 1').run(nextIdx);
      return {
        userId: chosen.userId,
        name: `${chosen.name} (${chosen.role})`,
        admin: chosen,
        strategy: 'Round-Robin Sequential',
        explanation: `Auto-assigned via Round-Robin rotation (Slot ${idx + 1} of ${admins.length} to ${chosen.name}).`
      };
    }

    if (strategy === 'specialization') {
      const catRow = this.db.prepare(`
        SELECT c.default_tech_id
        FROM categories c
        WHERE c.category_name = ?
      `).get(categoryName);

      let chosen = catRow && catRow.default_tech_id
        ? admins.find(a => a.userId === catRow.default_tech_id)
        : null;
      if (!chosen) chosen = admins[0];

      return {
        userId: chosen.userId,
        name: `${chosen.name} (${chosen.role})`,
        admin: chosen,
        strategy: `Domain Specialization (${categoryName})`,
        explanation: `Auto-assigned via Skill Specialization to ${chosen.name} (${chosen.specialty || chosen.role}).`
      };
    }

    const fallback = admins[0];
    return {
      userId: fallback.userId,
      name: `${fallback.name} (${fallback.role})`,
      admin: fallback,
      strategy: 'Standard Routing',
      explanation: `Auto-assigned to ${fallback.name}.`
    };
  }

  computeSlaStatus(ticketRow, settings) {
    if (!ticketRow || (ticketRow.status !== 'Pending' && ticketRow.status !== 'In Progress')) {
      return null;
    }
    let limitHours = settings.slaHoursMedium || 24;
    if (ticketRow.priority === 'Urgent' || ticketRow.priority === 'High') {
      limitHours = settings.slaHoursHigh || 4;
    } else if (ticketRow.priority === 'Low') {
      limitHours = settings.slaHoursLow || 48;
    }

    const createdMs = new Date(ticketRow.created_at_iso || ticketRow.created_at.replace(' ', 'T')).getTime();
    if (Number.isNaN(createdMs)) return null;

    const elapsedHours = (Date.now() - createdMs) / (1000 * 60 * 60);
    if (elapsedHours > limitHours) {
      const overdueHrs = Math.floor(elapsedHours - limitHours);
      return {
        isOverdue: true,
        label: overdueHrs > 0 ? `SLA Overdue (+${overdueHrs}h)` : 'SLA Overdue'
      };
    }
    const leftHours = Math.max(0, Math.ceil(limitHours - elapsedHours));
    return {
      isOverdue: false,
      label: `SLA: ${leftHours}h left`
    };
  }

  computeRemainingAutoClose(ticketRow) {
    if (ticketRow.status !== 'Resolved' || !ticketRow.auto_close_at) return null;
    const diff = new Date(ticketRow.auto_close_at).getTime() - Date.now();
    if (diff <= 0) return 'Auto-closing...';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (hours >= 24) {
      return `${Math.floor(hours / 24)}d ${hours % 24}h left`;
    }
    if (hours > 0) return `${hours}h ${minutes}m left`;
    return `${minutes}m left`;
  }

  formatDurationMs(diffMs) {
    const ms = Math.max(0, Number(diffMs) || 0);
    if (ms < 60000) return '< 1m';
    const totalMins = Math.floor(ms / 60000);
    if (totalMins < 60) return `${totalMins}m`;
    if (totalMins < 1440) {
      const hours = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
    const days = Math.floor(totalMins / 1440);
    const hours = Math.floor((totalMins % 1440) / 60);
    return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  }

  computeDuration(ticketRow) {
    const createdMs = new Date(ticketRow.created_at_iso || (ticketRow.created_at || '').replace(' ', 'T')).getTime();
    if (Number.isNaN(createdMs)) return null;
    const isFinal = ticketRow.status === 'Resolved' || ticketRow.status === 'Closed';
    const endIso = isFinal ? (ticketRow.resolved_at || ticketRow.closed_at) : null;
    const endMs = endIso ? new Date(endIso).getTime() : Date.now();
    if (Number.isNaN(endMs)) return null;
    const diffMs = Math.max(0, endMs - createdMs);
    return {
      minutes: Math.round(diffMs / 60000),
      label: this.formatDurationMs(diffMs),
      isFinal
    };
  }

  hydrateTicket(row, isStaffUser, settings) {
    let tags = [];
    try {
      tags = JSON.parse(row.tags_json || '[]');
    } catch {
      tags = [];
    }

    const commentsSql = isStaffUser
      ? `SELECT c.comment_id, c.message, c.is_private, c.created_at, u.full_name, u.designation, r.role_name
         FROM ticket_comments c
         JOIN users u ON u.user_id = c.sender_id
         JOIN roles r ON r.role_id = u.role_id
         WHERE c.ticket_id = ?
         ORDER BY c.comment_id ASC`
      : `SELECT c.comment_id, c.message, c.is_private, c.created_at, u.full_name, u.designation, r.role_name
         FROM ticket_comments c
         JOIN users u ON u.user_id = c.sender_id
         JOIN roles r ON r.role_id = u.role_id
         WHERE c.ticket_id = ? AND c.is_private = 0
         ORDER BY c.comment_id ASC`;

    const comments = this.db.prepare(commentsSql).all(row.ticket_id).map(c => ({
      id: c.comment_id,
      sender: c.role_name === 'Admin' ? `${c.full_name} (${c.designation})` : c.full_name,
      role: c.role_name === 'Admin' || c.role_name === 'Team Lead' ? 'admin' : 'member',
      text: c.message,
      time: c.created_at,
      isPrivate: Boolean(c.is_private)
    }));

    const auditSql = isStaffUser
      ? `SELECT action, actor_name, actor_role, detail, is_private, created_at
         FROM audit_logs
         WHERE ticket_id = ?
         ORDER BY audit_id DESC`
      : `SELECT action, actor_name, actor_role, detail, is_private, created_at
         FROM audit_logs
         WHERE ticket_id = ? AND is_private = 0
         ORDER BY audit_id DESC`;

    const auditTrail = this.db.prepare(auditSql).all(row.ticket_id).map(a => ({
      action: a.action,
      by: a.actor_name,
      role: a.actor_role,
      time: a.created_at,
      detail: a.detail,
      isPrivate: Boolean(a.is_private)
    }));

    const feedbackRow = this.db.prepare(
      'SELECT rating, comment, submitted_at FROM ticket_feedback WHERE ticket_id = ?'
    ).get(row.ticket_id);

    const assignedLabel = row.assigned_name
      ? `${row.assigned_name} (${row.assigned_designation})`
      : 'Unassigned';

    const duration = this.computeDuration(row);

    return {
      id: row.ticket_id,
      title: row.title,
      category: row.category_name,
      tags,
      priority: row.priority,
      status: row.status,
      description: row.description,
      memberId: row.member_id,
      memberEmail: row.member_email,
      memberName: row.member_name,
      assignedToId: row.assigned_to_id || null,
      assignedTo: assignedLabel,
      createdAt: row.created_at,
      createdAtIso: row.created_at_iso,
      updatedAt: row.updated_at,
      resolvedAt: row.resolved_at,
      autoCloseAt: row.auto_close_at,
      closedAt: row.closed_at,
      autoClosed: Boolean(row.auto_closed),
      adminNote: row.admin_note || '',
      location: row.location || '',
      assetTag: row.asset_tag || '',
      contactPhone: row.contact_phone || row.member_phone || '',
      resolutionSummary: row.resolution_summary || '',
      attachment: row.attachment_url || null,
      comments,
      feedback: feedbackRow ? {
        rating: Number(feedbackRow.rating),
        comment: feedbackRow.comment,
        submittedAt: feedbackRow.submitted_at
      } : null,
      auditTrail,
      slaStatus: this.computeSlaStatus(row, settings),
      remainingAutoClose: this.computeRemainingAutoClose(row),
      durationMinutes: duration ? duration.minutes : null,
      durationLabel: duration ? duration.label : '',
      durationIsFinal: duration ? duration.isFinal : false
    };
  }

  listTickets(user, filters = {}) {
    const isStaffUser = this.isStaff(user);
    const settings = this.getSettings();

    const conditions = [];
    const params = [];

    if (!isStaffUser) {
      conditions.push('t.member_id = ?');
      params.push(user.userId);
    }

    if (filters.status && filters.status !== 'ALL') {
      conditions.push('t.status = ?');
      params.push(filters.status);
    }

    if (filters.priority && filters.priority !== 'ALL') {
      conditions.push('t.priority = ?');
      params.push(filters.priority);
    }

    if (filters.category && filters.category !== 'ALL') {
      conditions.push('c.category_name = ?');
      params.push(filters.category);
    }

    if (filters.assignedToMe && isStaffUser) {
      conditions.push('t.assigned_to_id = ?');
      params.push(user.userId);
    }

    if (filters.search && filters.search.trim()) {
      const q = `%${filters.search.trim().toLowerCase()}%`;
      conditions.push(`(
        LOWER(t.ticket_id) LIKE ? OR
        LOWER(t.title) LIKE ? OR
        LOWER(t.description) LIKE ? OR
        LOWER(t.location) LIKE ? OR
        LOWER(t.asset_tag) LIKE ? OR
        LOWER(c.category_name) LIKE ? OR
        LOWER(m.full_name) LIKE ? OR
        LOWER(m.email) LIKE ? OR
        LOWER(COALESCE(a.full_name, '')) LIKE ?
      )`);
      params.push(q, q, q, q, q, q, q, q, q);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const page = Math.max(1, Number.parseInt(filters.page, 10) || 1);
    const limit = Math.min(200, Math.max(1, Number.parseInt(filters.limit, 10) || 50));
    const offset = (page - 1) * limit;

    const baseJoin = `
      FROM tickets t
      JOIN users m ON m.user_id = t.member_id
      LEFT JOIN users a ON a.user_id = t.assigned_to_id
      JOIN categories c ON c.category_id = t.category_id
      ${whereClause}
    `;

    const total = this.db.prepare(`SELECT COUNT(*) AS cnt ${baseJoin}`).get(...params).cnt;

    const rows = this.db.prepare(`
      SELECT t.*, m.full_name AS member_name, m.email AS member_email, m.phone AS member_phone,
             a.full_name AS assigned_name, a.designation AS assigned_designation,
             c.category_name
      ${baseJoin}
      ORDER BY t.created_at_iso DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    return {
      items: rows.map(r => this.hydrateTicket(r, isStaffUser, settings)),
      pagination: {
        page,
        limit,
        total: Number(total),
        totalPages: Math.max(1, Math.ceil(Number(total) / limit))
      }
    };
  }

  getTicketById(user, ticketId) {
    const row = this.db.prepare(`
      SELECT t.*, m.full_name AS member_name, m.email AS member_email, m.phone AS member_phone,
             a.full_name AS assigned_name, a.designation AS assigned_designation,
             c.category_name
      FROM tickets t
      JOIN users m ON m.user_id = t.member_id
      LEFT JOIN users a ON a.user_id = t.assigned_to_id
      JOIN categories c ON c.category_id = t.category_id
      WHERE t.ticket_id = ?
    `).get(ticketId);

    if (!row) {
      const err = new Error('Ticket not found.');
      err.statusCode = 404;
      throw err;
    }

    const isStaffUser = this.isStaff(user);
    if (!isStaffUser && row.member_id !== user.userId) {
      const err = new Error('Forbidden: You can only access your own tickets.');
      err.statusCode = 403;
      throw err;
    }

    return this.hydrateTicket(row, isStaffUser, this.getSettings());
  }

  createTicket(user, payload) {
    const title = String(payload.title || '').trim();
    const description = String(payload.description || '').trim();
    const categoryName = String(payload.category || 'Software').trim();
    const priority = VALID_PRIORITIES.has(payload.priority) ? payload.priority : 'Medium';

    if (title.length < 3 || title.length > 160) {
      const err = new Error('Title must be between 3 and 160 characters.');
      err.statusCode = 400;
      throw err;
    }
    if (description.length < 5 || description.length > 2000) {
      const err = new Error('Description must be between 5 and 2000 characters.');
      err.statusCode = 400;
      throw err;
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const nowStr = formatDateTime(now);

    let tags = Array.isArray(payload.tags)
      ? payload.tags.map(t => String(t).trim()).filter(Boolean).slice(0, 8)
      : [];
    if (!tags.length) {
      tags = [`#${categoryName.replace(/\s+/g, '')}`];
    }

    const attachmentUrl = (typeof payload.attachmentUrl === 'string' && payload.attachmentUrl.startsWith('/uploads/'))
      ? payload.attachmentUrl
      : null;

    const location = String(payload.location || '').trim().slice(0, 120);
    const assetTag = String(payload.assetTag || '').trim().slice(0, 60);
    const contactPhone = String(payload.contactPhone || '').trim().slice(0, 30);

    // Allow staff to log Walk-in / Phone Call tickets on behalf of a member
    let requesterId = user.userId;
    let requesterName = user.name;
    const isWalkIn = this.isStaff(user) && (payload.memberId || payload.memberEmail);
    if (isWalkIn) {
      const targetMember = payload.memberId
        ? this.db.prepare('SELECT user_id, full_name FROM users WHERE user_id = ?').get(Number(payload.memberId))
        : this.db.prepare('SELECT user_id, full_name FROM users WHERE email = ?').get(String(payload.memberEmail).trim().toLowerCase());
      if (!targetMember) {
        const err = new Error('Selected requester member was not found.');
        err.statusCode = 400;
        throw err;
      }
      requesterId = targetMember.user_id;
      requesterName = targetMember.full_name;
    }

    const ticketId = runInTransaction(this.db, () => {
      let catRow = this.db.prepare('SELECT category_id FROM categories WHERE category_name = ?').get(categoryName);
      if (!catRow) {
        this.db.prepare('INSERT OR IGNORE INTO categories (category_name) VALUES (?)').run(categoryName);
        catRow = this.db.prepare('SELECT category_id FROM categories WHERE category_name = ?').get(categoryName);
      }

      const newId = this.nextTicketId();
      const assignment = this.getAutoAssignee(categoryName);

      this.db.prepare(`
        INSERT INTO tickets (
          ticket_id, title, description, priority, status, admin_note,
          location, asset_tag, contact_phone, resolution_summary, attachment_url,
          member_id, assigned_to_id, category_id, tags_json, created_at, created_at_iso, updated_at
        ) VALUES (?, ?, ?, ?, 'Pending', '', ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        newId, title, description, priority,
        location, assetTag, contactPhone, attachmentUrl,
        requesterId, assignment.userId, catRow.category_id, JSON.stringify(tags),
        nowStr, nowIso, nowStr
      );

      const insertAudit = this.db.prepare(`
        INSERT INTO audit_logs (ticket_id, actor_id, actor_name, actor_role, action, detail, is_private, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?)
      `);
      const locNote = location ? ` Location: ${location}.` : '';
      const assetNote = assetTag ? ` Device/Asset: ${assetTag}.` : '';
      insertAudit.run(
        newId, user.userId, user.name, isWalkIn ? 'admin' : 'member',
        isWalkIn ? 'Logged via Phone / Walk-in' : 'Ticket Created',
        isWalkIn
          ? `Logged on behalf of ${requesterName} (${categoryName}, ${priority}).${locNote}${assetNote}`
          : `Submitted issue in category: ${categoryName} with priority: ${priority}.${locNote}${assetNote}`,
        nowStr
      );
      insertAudit.run(
        newId, assignment.userId, 'System Decision Engine', 'admin', 'Technician Assigned',
        assignment.explanation, nowStr
      );

      this.createNotification({
        title: isWalkIn ? 'Phone / Walk-in Ticket Logged' : 'New Support Ticket Created',
        message: `${requesterName} - ${newId} ("${title}"). ${assignment.explanation}`,
        ticketId: newId,
        targetRole: 'admin',
        targetUserId: assignment.userId
      });

      return newId;
    });

    if (this.sse) {
      this.sse.broadcast('tickets:updated', { ticketId, action: 'created' });
    }

    return this.getTicketById(user, ticketId);
  }

  resolveTechnicianId(assignedTo) {
    if (!assignedTo || assignedTo === 'Unassigned' || assignedTo === 'Admin Support Team') {
      return null;
    }
    if (typeof assignedTo === 'number' || /^\d+$/.test(String(assignedTo))) {
      const row = this.db.prepare('SELECT user_id FROM users WHERE user_id = ?').get(Number(assignedTo));
      return row ? row.user_id : null;
    }
    const clean = String(assignedTo).trim();
    const admins = this.getStaffAdmins();
    const match = admins.find(a => clean === `${a.name} (${a.role})` || clean.includes(a.name) || clean.toLowerCase() === a.email.toLowerCase());
    return match ? match.userId : null;
  }

  updateTicket(user, ticketId, payload) {
    if (!this.isStaff(user)) {
      const err = new Error('Forbidden: Only support staff can update ticket status or assignment.');
      err.statusCode = 403;
      throw err;
    }

    const row = this.db.prepare('SELECT * FROM tickets WHERE ticket_id = ?').get(ticketId);
    if (!row) {
      const err = new Error('Ticket not found.');
      err.statusCode = 404;
      throw err;
    }

    const newStatus = payload.status && VALID_STATUSES.has(payload.status) ? payload.status : row.status;
    const newPriority = payload.priority && VALID_PRIORITIES.has(payload.priority) ? payload.priority : row.priority;
    const newNote = typeof payload.adminNote === 'string' ? payload.adminNote.trim().slice(0, 2000) : row.admin_note;
    const newResolutionSummary = typeof payload.resolutionSummary === 'string'
      ? payload.resolutionSummary.trim().slice(0, 1000)
      : (row.resolution_summary || '');
    const newAssignedId = payload.assignedTo !== undefined
      ? this.resolveTechnicianId(payload.assignedTo)
      : row.assigned_to_id;

    const now = new Date();
    const nowStr = formatDateTime(now);
    let resolvedAt = row.resolved_at;
    let autoCloseAt = row.auto_close_at;
    let closedAt = row.closed_at;
    let autoClosed = row.auto_closed;

    if (newStatus === 'Resolved' && row.status !== 'Resolved') {
      resolvedAt = now.toISOString();
      autoCloseAt = new Date(now.getTime() + TWO_DAYS_MS).toISOString();
      closedAt = null;
      autoClosed = 0;
    } else if (newStatus === 'Closed') {
      resolvedAt = resolvedAt || now.toISOString();
      closedAt = now.toISOString();
      autoCloseAt = null;
    } else if (newStatus === 'Pending' || newStatus === 'In Progress') {
      resolvedAt = null;
      autoCloseAt = null;
      closedAt = null;
      autoClosed = 0;
    }

    runInTransaction(this.db, () => {
      this.db.prepare(`
        UPDATE tickets
        SET status = ?, priority = ?, admin_note = ?, resolution_summary = ?, assigned_to_id = ?,
            updated_at = ?, resolved_at = ?, auto_close_at = ?, closed_at = ?, auto_closed = ?
        WHERE ticket_id = ?
      `).run(newStatus, newPriority, newNote, newResolutionSummary, newAssignedId, nowStr, resolvedAt, autoCloseAt, closedAt, autoClosed, ticketId);

      const insertAudit = this.db.prepare(`
        INSERT INTO audit_logs (ticket_id, actor_id, actor_name, actor_role, action, detail, is_private, created_at)
        VALUES (?, ?, ?, 'admin', ?, ?, 0, ?)
      `);

      if (newAssignedId !== row.assigned_to_id) {
        const tech = newAssignedId ? this.db.prepare('SELECT full_name, designation FROM users WHERE user_id = ?').get(newAssignedId) : null;
        const techLabel = tech ? `${tech.full_name} (${tech.designation})` : 'Unassigned';
        insertAudit.run(ticketId, user.userId, user.name, 'Technician Reassigned', `Assigned technician changed to ${techLabel}.`, nowStr);
      }

      if (newStatus !== row.status) {
        const summaryPart = newResolutionSummary ? ` Resolution: ${newResolutionSummary}` : '';
        insertAudit.run(
          ticketId, user.userId, user.name, `Status Changed to ${newStatus}`,
          (newNote ? `Admin Note: ${newNote}` : `Status transitioned from ${row.status} to ${newStatus}.`) + summaryPart,
          nowStr
        );
      } else if (newNote !== row.admin_note && newNote) {
        insertAudit.run(ticketId, user.userId, user.name, 'Admin Note Updated', newNote, nowStr);
      } else if (newResolutionSummary !== (row.resolution_summary || '') && newResolutionSummary) {
        insertAudit.run(ticketId, user.userId, user.name, 'Resolution Summary Updated', newResolutionSummary, nowStr);
      }

      if (newStatus === 'Resolved' && row.status !== 'Resolved') {
        this.createNotification({
          title: 'Ticket Marked as Resolved',
          message: `Your ticket ${ticketId} has been resolved. 48h verification window active.`,
          ticketId,
          targetRole: 'member',
          targetUserId: row.member_id
        });
      } else if (newStatus !== row.status) {
        this.createNotification({
          title: `Ticket Status Updated: ${newStatus}`,
          message: `Ticket ${ticketId} is now ${newStatus}.`,
          ticketId,
          targetRole: 'member',
          targetUserId: row.member_id
        });
      }
    });

    if (this.sse) {
      this.sse.broadcast('tickets:updated', { ticketId, action: 'updated' });
    }

    return this.getTicketById(user, ticketId);
  }

  addComment(user, ticketId, { text, isPrivate }) {
    const cleanText = String(text || '').trim();
    if (!cleanText || cleanText.length > 2000) {
      const err = new Error('Reply text must be between 1 and 2000 characters.');
      err.statusCode = 400;
      throw err;
    }

    const row = this.db.prepare('SELECT * FROM tickets WHERE ticket_id = ?').get(ticketId);
    if (!row) {
      const err = new Error('Ticket not found.');
      err.statusCode = 404;
      throw err;
    }

    const isStaffUser = this.isStaff(user);
    if (!isStaffUser && row.member_id !== user.userId) {
      const err = new Error('Forbidden: You cannot reply to another member’s ticket.');
      err.statusCode = 403;
      throw err;
    }

    // Security guarantee: Members can NEVER create private staff notes
    const staffPrivate = isStaffUser ? Boolean(isPrivate) : false;
    const nowStr = formatDateTime(new Date());

    runInTransaction(this.db, () => {
      this.db.prepare(`
        INSERT INTO ticket_comments (ticket_id, sender_id, message, is_private, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(ticketId, user.userId, cleanText, staffPrivate ? 1 : 0, nowStr);

      this.db.prepare('UPDATE tickets SET updated_at = ? WHERE ticket_id = ?').run(nowStr, ticketId);

      this.db.prepare(`
        INSERT INTO audit_logs (ticket_id, actor_id, actor_name, actor_role, action, detail, is_private, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        ticketId,
        user.userId,
        user.name,
        isStaffUser ? 'admin' : 'member',
        staffPrivate ? 'Internal Note Added' : `${isStaffUser ? 'Admin' : 'Member'} Replied`,
        (staffPrivate ? '🔒 [Staff Only]: ' : '') + (cleanText.length > 80 ? `${cleanText.slice(0, 80)}...` : cleanText),
        staffPrivate ? 1 : 0,
        nowStr
      );

      if (!staffPrivate) {
        if (isStaffUser) {
          this.createNotification({
            title: `Reply on ${ticketId}`,
            message: `${user.name}: "${cleanText.slice(0, 45)}${cleanText.length > 45 ? '...' : ''}"`,
            ticketId,
            targetRole: 'member',
            targetUserId: row.member_id
          });
        } else {
          this.createNotification({
            title: `Member Reply on ${ticketId}`,
            message: `${user.name} replied on ticket ${ticketId}.`,
            ticketId,
            targetRole: 'admin',
            targetUserId: row.assigned_to_id || null
          });
        }
      }
    });

    if (this.sse) {
      this.sse.broadcast('tickets:updated', { ticketId, action: 'commented' });
    }

    return this.getTicketById(user, ticketId);
  }

  reactivateTicket(user, ticketId, reason) {
    const row = this.db.prepare('SELECT * FROM tickets WHERE ticket_id = ?').get(ticketId);
    if (!row) {
      const err = new Error('Ticket not found.');
      err.statusCode = 404;
      throw err;
    }

    const isStaffUser = this.isStaff(user);
    if (!isStaffUser && row.member_id !== user.userId) {
      const err = new Error('Forbidden: You can only reopen your own tickets.');
      err.statusCode = 403;
      throw err;
    }
    if (!isStaffUser && row.status !== 'Resolved') {
      const err = new Error('Only Resolved tickets within the 48-hour window can be reopened by a member.');
      err.statusCode = 400;
      throw err;
    }

    const note = String(reason || '').trim() || 'Problem resurfaced or was not completely fixed.';
    const nowStr = formatDateTime(new Date());
    const nextDesc = `${row.description}\n\n[🔄 Reactivated by ${user.name} on ${nowStr}]: ${note}`;

    runInTransaction(this.db, () => {
      this.db.prepare(`
        UPDATE tickets
        SET status = 'In Progress', description = ?, resolved_at = NULL, auto_close_at = NULL, updated_at = ?
        WHERE ticket_id = ?
      `).run(nextDesc, nowStr, ticketId);

      this.db.prepare(`
        INSERT INTO audit_logs (ticket_id, actor_id, actor_name, actor_role, action, detail, is_private, created_at)
        VALUES (?, ?, ?, ?, 'Reactivated by Member', ?, 0, ?)
      `).run(ticketId, user.userId, user.name, isStaffUser ? 'admin' : 'member', `Issue reopened: ${note}`, nowStr);

      this.createNotification({
        title: `Ticket ${ticketId} Reactivated`,
        message: `${user.name} reactivated resolved ticket ${ticketId}. Reason: "${note.slice(0, 40)}"`,
        ticketId,
        targetRole: 'admin',
        targetUserId: row.assigned_to_id || null
      });
    });

    if (this.sse) {
      this.sse.broadcast('tickets:updated', { ticketId, action: 'reactivated' });
    }

    return this.getTicketById(user, ticketId);
  }

  submitFeedback(user, ticketId, rating, comment) {
    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      const err = new Error('Rating must be an integer between 1 and 5.');
      err.statusCode = 400;
      throw err;
    }

    const row = this.db.prepare('SELECT * FROM tickets WHERE ticket_id = ?').get(ticketId);
    if (!row) {
      const err = new Error('Ticket not found.');
      err.statusCode = 404;
      throw err;
    }

    if (!this.isStaff(user) && row.member_id !== user.userId) {
      const err = new Error('Forbidden: You can only rate your own tickets.');
      err.statusCode = 403;
      throw err;
    }
    if (row.status !== 'Resolved' && row.status !== 'Closed') {
      const err = new Error('Feedback can only be submitted for Resolved or Closed tickets.');
      err.statusCode = 400;
      throw err;
    }

    const cleanComment = String(comment || '').trim().slice(0, 1000);
    const nowIso = new Date().toISOString();
    const nowStr = formatDateTime(new Date());

    runInTransaction(this.db, () => {
      this.db.prepare(`
        INSERT INTO ticket_feedback (ticket_id, rating, comment, submitted_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(ticket_id) DO UPDATE SET rating = excluded.rating, comment = excluded.comment, submitted_at = excluded.submitted_at
      `).run(ticketId, numRating, cleanComment, nowIso);

      this.db.prepare(`
        INSERT INTO audit_logs (ticket_id, actor_id, actor_name, actor_role, action, detail, is_private, created_at)
        VALUES (?, ?, ?, 'member', 'Member Feedback Submitted', ?, 0, ?)
      `).run(ticketId, user.userId, user.name, `Rated ${numRating} ★: "${cleanComment}"`, nowStr);

      this.createNotification({
        title: `New Rating for ${ticketId} (${numRating} ★)`,
        message: `${user.name} left a ${numRating}-star review: "${cleanComment.slice(0, 40)}"`,
        ticketId,
        targetRole: 'admin',
        targetUserId: row.assigned_to_id || null
      });
    });

    if (this.sse) {
      this.sse.broadcast('tickets:updated', { ticketId, action: 'feedback' });
    }

    return this.getTicketById(user, ticketId);
  }

  deleteTicket(user, ticketId) {
    if (user.roleName !== 'Admin') {
      const err = new Error('Forbidden: Only administrators can delete tickets.');
      err.statusCode = 403;
      throw err;
    }
    const existing = this.db.prepare('SELECT attachment_url FROM tickets WHERE ticket_id = ?').get(ticketId);
    if (!existing) {
      const err = new Error('Ticket not found.');
      err.statusCode = 404;
      throw err;
    }
    this.db.prepare('DELETE FROM tickets WHERE ticket_id = ?').run(ticketId);
    if (existing.attachment_url && this.upload) {
      this.upload.deleteByUrl(existing.attachment_url);
    }
    if (this.sse) {
      this.sse.broadcast('tickets:updated', { ticketId, action: 'deleted' });
    }
    return { deleted: true, ticketId };
  }

  getNotifications(user) {
    const isStaffUser = this.isStaff(user);
    const rows = isStaffUser
      ? this.db.prepare(`
          SELECT * FROM notifications
          WHERE target_role IN ('admin', 'all') AND (target_user_id IS NULL OR target_user_id = ?)
          ORDER BY rowid DESC
          LIMIT 40
        `).all(user.userId)
      : this.db.prepare(`
          SELECT * FROM notifications
          WHERE target_role IN ('member', 'all') AND (target_user_id IS NULL OR target_user_id = ?)
          ORDER BY rowid DESC
          LIMIT 40
        `).all(user.userId);

    return rows.map(r => ({
      id: r.notif_id,
      title: r.title,
      message: r.message,
      ticketId: r.ticket_id,
      targetRole: r.target_role,
      time: r.created_at,
      read: Boolean(r.is_read)
    }));
  }

  createNotification({ title, message, ticketId = null, targetRole = 'all', targetUserId = null }) {
    const id = `NOTIF-${Date.now()}-${crypto.randomInt(100, 999)}`;
    const timeStr = formatDateTime(new Date());
    this.db.prepare(`
      INSERT INTO notifications (notif_id, title, message, ticket_id, target_role, target_user_id, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    `).run(id, title, message, ticketId, targetRole, targetUserId, timeStr);

    if (this.email && targetUserId && this.getSettings().emailNotifications) {
      const targetUser = this.db.prepare('SELECT email FROM users WHERE user_id = ?').get(targetUserId);
      if (targetUser) {
        this.email.sendMail({ to: targetUser.email, subject: title, text: message }).catch(() => {});
      }
    }
    return id;
  }

  markNotificationsRead(user, notifId = null) {
    if (notifId) {
      this.db.prepare('UPDATE notifications SET is_read = 1 WHERE notif_id = ?').run(notifId);
      return;
    }
    if (this.isStaff(user)) {
      this.db.prepare(`
        UPDATE notifications SET is_read = 1
        WHERE target_role IN ('admin', 'all') AND (target_user_id IS NULL OR target_user_id = ?)
      `).run(user.userId);
    } else {
      this.db.prepare(`
        UPDATE notifications SET is_read = 1
        WHERE target_role IN ('member', 'all') AND (target_user_id IS NULL OR target_user_id = ?)
      `).run(user.userId);
    }
  }

  getStats(user, period = 'all') {
    if (!this.isStaff(user)) {
      const counts = this.db.prepare(`
        SELECT status, COUNT(*) AS cnt FROM tickets WHERE member_id = ? GROUP BY status
      `).all(user.userId);
      const map = Object.fromEntries(counts.map(r => [r.status, Number(r.cnt)]));
      const active = (map['Pending'] || 0) + (map['In Progress'] || 0);
      const resolved = (map['Resolved'] || 0) + (map['Closed'] || 0);
      return {
        active,
        resolved,
        total: active + resolved
      };
    }

    const cleanPeriod = ['today', 'week', 'month', 'all'].includes(period) ? period : 'all';
    let periodCutoffIso = null;
    if (cleanPeriod !== 'all') {
      const d = new Date();
      if (cleanPeriod === 'today') {
        d.setHours(0, 0, 0, 0);
      } else if (cleanPeriod === 'week') {
        d.setDate(d.getDate() - 7);
        d.setHours(0, 0, 0, 0);
      } else if (cleanPeriod === 'month') {
        d.setDate(d.getDate() - 30);
        d.setHours(0, 0, 0, 0);
      }
      periodCutoffIso = d.toISOString();
    }

    const statusRows = this.db.prepare('SELECT status, COUNT(*) AS cnt FROM tickets GROUP BY status').all();
    const statusMap = Object.fromEntries(statusRows.map(r => [r.status, Number(r.cnt)]));

    const myAssignedCount = this.db.prepare(`
      SELECT COUNT(*) AS cnt FROM tickets
      WHERE status IN ('Pending', 'In Progress') AND assigned_to_id = ?
    `).get(user.userId).cnt;

    const ratingRow = this.db.prepare('SELECT AVG(rating) AS avg_rating, COUNT(*) AS cnt FROM ticket_feedback').get();

    const categoryRows = this.db.prepare(`
      SELECT c.category_name, COUNT(t.ticket_id) AS cnt
      FROM categories c
      LEFT JOIN tickets t ON t.category_id = c.category_id
      GROUP BY c.category_id
      ORDER BY c.category_id ASC
    `).all();

    const admins = this.getStaffAdmins();
    const techWorkload = admins.map(a => {
      const counts = periodCutoffIso
        ? this.db.prepare(`
            SELECT
              SUM(CASE WHEN status IN ('Pending', 'In Progress') AND created_at_iso >= ? THEN 1 ELSE 0 END) AS active_cnt,
              SUM(CASE WHEN status IN ('Resolved', 'Closed') AND COALESCE(closed_at, resolved_at, created_at_iso) >= ? THEN 1 ELSE 0 END) AS resolved_cnt
            FROM tickets WHERE assigned_to_id = ?
          `).get(periodCutoffIso, periodCutoffIso, a.userId)
        : this.db.prepare(`
            SELECT
              SUM(CASE WHEN status IN ('Pending', 'In Progress') THEN 1 ELSE 0 END) AS active_cnt,
              SUM(CASE WHEN status IN ('Resolved', 'Closed') THEN 1 ELSE 0 END) AS resolved_cnt
            FROM tickets WHERE assigned_to_id = ?
          `).get(a.userId);
      return {
        userId: a.userId,
        name: a.name,
        active: Number(counts.active_cnt || 0),
        resolved: Number(counts.resolved_cnt || 0)
      };
    });

    const periodResolvedCount = periodCutoffIso
      ? this.db.prepare(`
          SELECT COUNT(*) AS cnt FROM tickets
          WHERE status IN ('Resolved', 'Closed') AND COALESCE(closed_at, resolved_at, created_at_iso) >= ?
        `).get(periodCutoffIso).cnt
      : (statusMap['Resolved'] || 0) + (statusMap['Closed'] || 0);

    const periodCreatedCount = periodCutoffIso
      ? this.db.prepare('SELECT COUNT(*) AS cnt FROM tickets WHERE created_at_iso >= ?').get(periodCutoffIso).cnt
      : Object.values(statusMap).reduce((sum, n) => sum + n, 0);

    const total = Object.values(statusMap).reduce((sum, n) => sum + n, 0);

    const durationRows = periodCutoffIso
      ? this.db.prepare(`
          SELECT created_at_iso, COALESCE(resolved_at, closed_at) AS end_iso
          FROM tickets
          WHERE status IN ('Resolved', 'Closed')
            AND created_at_iso IS NOT NULL
            AND COALESCE(resolved_at, closed_at) IS NOT NULL
            AND COALESCE(closed_at, resolved_at, created_at_iso) >= ?
        `).all(periodCutoffIso)
      : this.db.prepare(`
          SELECT created_at_iso, COALESCE(resolved_at, closed_at) AS end_iso
          FROM tickets
          WHERE status IN ('Resolved', 'Closed')
            AND created_at_iso IS NOT NULL
            AND COALESCE(resolved_at, closed_at) IS NOT NULL
        `).all();

    let durationSumMs = 0;
    let durationCount = 0;
    for (const dr of durationRows) {
      const startMs = new Date(dr.created_at_iso).getTime();
      const endMs = new Date(dr.end_iso).getTime();
      if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs >= startMs) {
        durationSumMs += (endMs - startMs);
        durationCount += 1;
      }
    }
    const avgResolutionMinutes = durationCount > 0 ? Math.round((durationSumMs / durationCount) / 60000) : null;
    const avgResolutionLabel = durationCount > 0 ? this.formatDurationMs(durationSumMs / durationCount) : '—';

    return {
      period: cleanPeriod,
      periodCreated: Number(periodCreatedCount || 0),
      periodResolved: Number(periodResolvedCount || 0),
      avgResolutionMinutes,
      avgResolutionLabel,
      pending: statusMap['Pending'] || 0,
      inProgress: statusMap['In Progress'] || 0,
      resolved: statusMap['Resolved'] || 0,
      closed: statusMap['Closed'] || 0,
      assignedToMe: Number(myAssignedCount || 0),
      total,
      avgRating: ratingRow && ratingRow.cnt > 0 ? Number(Number(ratingRow.avg_rating).toFixed(1)) : 0,
      reviewCount: Number(ratingRow ? ratingRow.cnt : 0),
      byCategory: categoryRows.map(r => ({ category: r.category_name, count: Number(r.cnt) })),
      techWorkload
    };
  }

  runMaintenanceCycle() {
    const settings = this.getSettings();
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const nowStr = formatDateTime(new Date(now));
    let changed = 0;

    runInTransaction(this.db, () => {
      // Prune expired sessions and used/expired password reset tokens
      this.db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(nowIso);
      this.db.prepare('DELETE FROM password_resets WHERE used = 1 OR expires_at <= ?').run(nowIso);

      if (settings.autoEscalate) {
        const activeRows = this.db.prepare(`
          SELECT * FROM tickets
          WHERE status IN ('Pending', 'In Progress') AND priority != 'Urgent'
        `).all();

        for (const row of activeRows) {
          const sla = this.computeSlaStatus(row, settings);
          if (sla && sla.isOverdue) {
            this.db.prepare('UPDATE tickets SET priority = ?, updated_at = ? WHERE ticket_id = ?')
              .run('Urgent', nowStr, row.ticket_id);
            this.db.prepare(`
              INSERT INTO audit_logs (ticket_id, actor_id, actor_name, actor_role, action, detail, is_private, created_at)
              VALUES (?, NULL, 'System Automation', 'admin', '🚨 Auto-Escalated by SLA Engine', ?, 0, ?)
            `).run(
              row.ticket_id,
              `SLA breach detected (${sla.label}). Priority automatically escalated from ${row.priority} to Urgent.`,
              nowStr
            );
            this.createNotification({
              title: `🚨 Urgent SLA Escalation: ${row.ticket_id}`,
              message: `Ticket ${row.ticket_id} ("${row.title}") breached SLA and was escalated to Urgent.`,
              ticketId: row.ticket_id,
              targetRole: 'admin',
              targetUserId: row.assigned_to_id || null
            });
            changed++;
          }
        }
      }

      const resolvedRows = this.db.prepare("SELECT * FROM tickets WHERE status = 'Resolved'").all();
      for (const row of resolvedRows) {
        if (!row.auto_close_at) {
          const deadline = new Date(now + TWO_DAYS_MS).toISOString();
          this.db.prepare('UPDATE tickets SET auto_close_at = ? WHERE ticket_id = ?').run(deadline, row.ticket_id);
          changed++;
        } else if (now >= new Date(row.auto_close_at).getTime()) {
          this.db.prepare(`
            UPDATE tickets SET status = 'Closed', closed_at = ?, auto_closed = 1, updated_at = ?
            WHERE ticket_id = ?
          `).run(nowIso, nowStr, row.ticket_id);
          this.db.prepare(`
            INSERT INTO audit_logs (ticket_id, actor_id, actor_name, actor_role, action, detail, is_private, created_at)
            VALUES (?, NULL, 'System Automation', 'admin', 'Auto-Closed', 'Automatically closed after 48-hour resolution window.', 0, ?)
          `).run(row.ticket_id, nowStr);
          changed++;
        }
      }
    });

    if (changed > 0 && this.sse) {
      this.sse.broadcast('tickets:updated', { action: 'maintenance', changed });
    }
    return changed;
  }

  exportBackup(adminUser) {
    if (adminUser.roleName !== 'Admin') {
      const err = new Error('Forbidden');
      err.statusCode = 403;
      throw err;
    }
    const settings = this.getSettings();
    const rows = this.db.prepare(`
      SELECT t.*, m.full_name AS member_name, m.email AS member_email, m.phone AS member_phone,
             a.full_name AS assigned_name, a.designation AS assigned_designation,
             c.category_name
      FROM tickets t
      JOIN users m ON m.user_id = t.member_id
      LEFT JOIN users a ON a.user_id = t.assigned_to_id
      JOIN categories c ON c.category_id = t.category_id
      ORDER BY t.created_at_iso DESC
    `).all();

    return {
      systemVersion: '3.0.0',
      exportedAt: new Date().toISOString(),
      settings,
      admins: this.getStaffAdmins(),
      members: this.getMembers(),
      tickets: rows.map(r => this.hydrateTicket(r, true, settings))
    };
  }
}

module.exports = TicketService;
