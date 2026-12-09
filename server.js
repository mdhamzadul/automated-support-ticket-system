const express = require('express');
const path = require('path');
const {
  TWO_DAYS_MS,
  formatNow,
  hashPassword,
  verifyPassword
} = require('./server/seed');
const {
  readDb,
  writeDb,
  signToken,
  verifyToken,
  sanitizeMember,
  checkAutoClose,
  getAutoAssignee,
  addNotification
} = require('./server/db');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Parse JSON payloads (supports up to 6MB for base64 image attachments)
app.use(express.json({ limit: '6mb' }));

// CORS support for local development
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// Block direct static access to backend internals & package files
app.use((req, res, next) => {
  if (/^\/(server|node_modules|\.git|package)/i.test(req.path)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  next();
});

// Extract authenticated user from Bearer token if present
function getRequestUser(req, db) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const payload = verifyToken(token, db.authSecret);
    if (payload) return payload;
  }
  return null;
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'automated-support-ticket-backend', timestamp: new Date().toISOString() });
});

// Public configuration & member list (for login & registration pages)
app.get('/api/public-info', (req, res) => {
  const db = readDb();
  res.json({
    settings: db.settings,
    members: (db.members || []).map(sanitizeMember)
  });
});

// Register a new member
app.post('/api/auth/register', (req, res) => {
  const db = readDb();
  if (db.settings && db.settings.allowMemberRegistration === false) {
    return res.status(403).json({ error: 'Member self-registration is currently disabled by the administrator.' });
  }

  const { name, email, department, role, password } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid work email address.' });
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  const exists = (db.members || []).some(m => m.email.toLowerCase() === cleanEmail);
  if (exists) {
    return res.status(409).json({ error: 'An account with this email already exists. Please sign in instead.' });
  }

  const now = new Date();
  const joinedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const newMember = {
    id: `MEM-${String((db.members || []).length + 1).padStart(3, '0')}`,
    name: cleanName,
    email: cleanEmail,
    department: String(department || 'General').trim() || 'General',
    role: role === 'Team Lead' ? 'Team Lead' : 'Standard Member',
    status: 'Active',
    joinedAt,
    passwordHash: hashPassword(String(password))
  };

  db.members.push(newMember);
  addNotification(db, {
    title: 'New Member Registered',
    message: `${newMember.name} (${newMember.department}) registered a new member account.`,
    ticketId: null,
    targetRole: 'admin',
    targetEmail: null
  });
  writeDb(db);

  const user = {
    email: newMember.email,
    name: newMember.name,
    role: 'member'
  };
  const token = signToken(user, db.authSecret);

  res.status(201).json({
    token,
    user,
    member: sanitizeMember(newMember)
  });
});

// Login (supports credential verification & quick demo mode)
app.post('/api/auth/login', (req, res) => {
  const db = readDb();
  const { email, password, role, isQuickDemo } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const effectiveRole = cleanEmail.includes('admin') ? 'admin' : (role === 'admin' ? 'admin' : 'member');

  if (effectiveRole === 'admin') {
    const adminEmail = (db.admin && db.admin.email) || 'admin@support.com';
    if (!isQuickDemo) {
      if (cleanEmail !== adminEmail && cleanEmail !== 'admin') {
        return res.status(401).json({ error: 'Invalid administrator email or username.' });
      }
      const valid = db.admin && db.admin.passwordHash
        ? verifyPassword(String(password || ''), db.admin.passwordHash)
        : password === 'admin123';
      if (!valid) {
        return res.status(401).json({ error: 'Incorrect administrator password. (Demo: admin123)' });
      }
    }

    const user = {
      email: adminEmail,
      name: (db.admin && db.admin.name) || 'Administrator',
      role: 'admin'
    };
    const token = signToken(user, db.authSecret);
    return res.json({ token, user });
  }

  const member = (db.members || []).find(m => m.email.toLowerCase() === cleanEmail);
  if (!member) {
    return res.status(404).json({ error: 'No account found with this email. Please create an account first.' });
  }

  if (!isQuickDemo) {
    const valid = member.passwordHash
      ? verifyPassword(String(password || ''), member.passwordHash)
      : password === 'password123';
    if (!valid) {
      return res.status(401).json({ error: 'Incorrect password. Please try again.' });
    }
  }

  const user = {
    email: member.email,
    name: member.name,
    role: 'member'
  };
  const token = signToken(user, db.authSecret);
  res.json({ token, user });
});

// Verify current session
app.get('/api/auth/me', (req, res) => {
  const db = readDb();
  const user = getRequestUser(req, db);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized or expired session' });
  }
  res.json({ user });
});

// Full state sync for dashboards
app.get('/api/sync', (req, res) => {
  const db = readDb();
  checkAutoClose(db);

  const authUser = getRequestUser(req, db);
  const reqRole = authUser ? authUser.role : (req.query.role || 'admin');
  const reqEmail = authUser ? authUser.email : (req.query.email || '');

  const tickets = reqRole === 'member' && reqEmail
    ? (db.tickets || []).filter(t => t.memberEmail.toLowerCase() === reqEmail.toLowerCase())
    : (db.tickets || []);

  const notifications = (db.notifications || []).filter(n => {
    if (reqRole === 'admin') {
      return n.targetRole === 'admin' || n.targetRole === 'all' || !n.targetRole;
    }
    return (n.targetRole === 'member' || n.targetRole === 'all') &&
      (!n.targetEmail || (reqEmail && n.targetEmail.toLowerCase() === reqEmail.toLowerCase()));
  });

  res.json({
    settings: db.settings,
    tickets,
    members: (db.members || []).map(sanitizeMember),
    notifications
  });
});

// Create ticket
app.post('/api/tickets', (req, res) => {
  const db = readDb();
  const data = req.body || {};
  const title = String(data.title || '').trim();
  const description = String(data.description || '').trim();

  if (!title || !description) {
    return res.status(400).json({ error: 'Ticket title and description are required.' });
  }

  let newId;
  do {
    newId = `TCK-${Math.floor(1000 + Math.random() * 9000)}`;
  } while ((db.tickets || []).some(t => t.id === newId));

  const formattedDate = formatNow();
  const category = data.category || 'General';
  const assigned = getAutoAssignee(db, category);

  const newTicket = {
    id: newId,
    title,
    category,
    priority: data.priority || 'Medium',
    status: 'Pending',
    description,
    memberEmail: data.memberEmail || 'alex@company.com',
    memberName: data.memberName || 'Alex Rivera',
    assignedTo: assigned,
    createdAt: formattedDate,
    updatedAt: formattedDate,
    resolvedAt: null,
    autoCloseAt: null,
    adminNote: '',
    attachment: data.attachment || null,
    comments: [],
    feedback: null,
    auditTrail: [
      {
        action: 'Ticket Created',
        by: data.memberName || 'Alex Rivera',
        role: 'member',
        time: formattedDate,
        detail: `Submitted issue in category: ${category} with priority: ${data.priority || 'Medium'}.`
      },
      {
        action: 'Technician Assigned',
        by: 'System Engine',
        role: 'admin',
        time: formattedDate,
        detail: `Auto-routed to ${assigned}.`
      }
    ]
  };

  db.tickets.unshift(newTicket);
  addNotification(db, {
    title: 'New Support Ticket Created',
    message: `${newTicket.memberName} submitted ${newTicket.id} ("${newTicket.title}").`,
    ticketId: newTicket.id,
    targetRole: 'admin',
    targetEmail: null
  });

  writeDb(db);
  res.status(201).json({ ticket: newTicket });
});

// Update ticket status, assignment & admin note
app.put('/api/tickets/:id', (req, res) => {
  const db = readDb();
  const ticket = (db.tickets || []).find(t => t.id === req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found.' });
  }

  const { status, adminNote, assignedTo } = req.body || {};
  const oldStatus = ticket.status;
  const oldAssignee = ticket.assignedTo;
  const oldNote = ticket.adminNote;

  const normalizedStatus = status === 'Open' ? 'Pending' : (status || ticket.status);
  ticket.status = normalizedStatus;

  let reassigned = false;
  if (typeof assignedTo === 'string' && assignedTo.trim() && assignedTo.trim() !== oldAssignee) {
    ticket.assignedTo = assignedTo.trim();
    reassigned = true;
  }
  if (typeof adminNote === 'string') {
    ticket.adminNote = adminNote.trim();
  }

  const now = new Date();
  ticket.updatedAt = formatNow(now);
  if (!Array.isArray(ticket.auditTrail)) ticket.auditTrail = [];

  if (reassigned) {
    ticket.auditTrail.unshift({
      action: 'Technician Reassigned',
      by: 'Support Admin',
      role: 'admin',
      time: ticket.updatedAt,
      detail: `Assigned technician changed to ${ticket.assignedTo}.`
    });
  }

  if (oldStatus !== ticket.status) {
    ticket.auditTrail.unshift({
      action: `Status Changed to ${ticket.status}`,
      by: 'Support Admin',
      role: 'admin',
      time: ticket.updatedAt,
      detail: ticket.adminNote ? `Admin Note: ${ticket.adminNote}` : `Status transitioned from ${oldStatus} to ${ticket.status}.`
    });
  } else if (typeof adminNote === 'string' && adminNote.trim() && adminNote.trim() !== oldNote) {
    ticket.auditTrail.unshift({
      action: 'Admin Note Updated',
      by: 'Support Admin',
      role: 'admin',
      time: ticket.updatedAt,
      detail: ticket.adminNote
    });
  }

  if (ticket.status === 'Resolved') {
    ticket.resolvedAt = now.toISOString();
    ticket.autoCloseAt = new Date(Date.now() + TWO_DAYS_MS).toISOString();
    addNotification(db, {
      title: 'Ticket Marked as Resolved',
      message: `Your ticket ${ticket.id} has been resolved by ${ticket.assignedTo}. 48h verification window active.`,
      ticketId: ticket.id,
      targetRole: 'member',
      targetEmail: ticket.memberEmail
    });
  } else if (ticket.status === 'Closed') {
    ticket.closedAt = now.toISOString();
    ticket.autoCloseAt = null;
  } else {
    ticket.resolvedAt = null;
    ticket.autoCloseAt = null;
    if (oldStatus !== ticket.status) {
      addNotification(db, {
        title: `Ticket Status Updated: ${ticket.status}`,
        message: `Ticket ${ticket.id} is now ${ticket.status} (Handled by ${ticket.assignedTo}).`,
        ticketId: ticket.id,
        targetRole: 'member',
        targetEmail: ticket.memberEmail
      });
    }
  }

  writeDb(db);
  res.json({ ticket });
});

// Add conversation reply
app.post('/api/tickets/:id/comments', (req, res) => {
  const db = readDb();
  const ticket = (db.tickets || []).find(t => t.id === req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found.' });
  }

  const { sender, role, text } = req.body || {};
  if (!text || !String(text).trim()) {
    return res.status(400).json({ error: 'Reply text cannot be empty.' });
  }

  if (!Array.isArray(ticket.comments)) ticket.comments = [];
  const time = formatNow();
  const commentObj = {
    sender: sender || (role === 'admin' ? 'Support Team' : 'Member'),
    role: role || 'member',
    text: String(text).trim(),
    time
  };

  ticket.comments.push(commentObj);
  ticket.updatedAt = time;

  if (!Array.isArray(ticket.auditTrail)) ticket.auditTrail = [];
  ticket.auditTrail.unshift({
    action: `${commentObj.role === 'admin' ? 'Admin' : 'Member'} Replied`,
    by: commentObj.sender,
    role: commentObj.role,
    time,
    detail: commentObj.text.length > 60 ? `${commentObj.text.substring(0, 60)}...` : commentObj.text
  });

  if (commentObj.role === 'admin') {
    addNotification(db, {
      title: `Reply on ${ticket.id}`,
      message: `${commentObj.sender}: "${commentObj.text.substring(0, 45)}${commentObj.text.length > 45 ? '...' : ''}"`,
      ticketId: ticket.id,
      targetRole: 'member',
      targetEmail: ticket.memberEmail
    });
  } else {
    addNotification(db, {
      title: `Member Reply on ${ticket.id}`,
      message: `${commentObj.sender} replied on ticket ${ticket.id}.`,
      ticketId: ticket.id,
      targetRole: 'admin',
      targetEmail: null
    });
  }

  writeDb(db);
  res.status(201).json({ ticket });
});

// Reactivate resolved/closed ticket
app.post('/api/tickets/:id/reactivate', (req, res) => {
  const db = readDb();
  const ticket = (db.tickets || []).find(t => t.id === req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found.' });
  }

  const { reason } = req.body || {};
  ticket.status = 'In Progress';
  ticket.resolvedAt = null;
  ticket.autoCloseAt = null;
  ticket.updatedAt = formatNow();

  const note = reason ? String(reason).trim() : 'Problem resurfaced or was not completely fixed.';
  ticket.description += `\n\n[🔄 Reactivated by Member on ${ticket.updatedAt}]: ${note}`;

  if (!Array.isArray(ticket.auditTrail)) ticket.auditTrail = [];
  ticket.auditTrail.unshift({
    action: 'Reactivated by Member',
    by: ticket.memberName,
    role: 'member',
    time: ticket.updatedAt,
    detail: `Issue reopened: ${note}`
  });

  addNotification(db, {
    title: `Ticket ${ticket.id} Reactivated`,
    message: `${ticket.memberName} reactivated resolved ticket ${ticket.id}. Reason: "${note.substring(0, 40)}"`,
    ticketId: ticket.id,
    targetRole: 'admin',
    targetEmail: null
  });

  writeDb(db);
  res.json({ ticket });
});

// Submit feedback & star rating
app.post('/api/tickets/:id/feedback', (req, res) => {
  const db = readDb();
  const ticket = (db.tickets || []).find(t => t.id === req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found.' });
  }

  const { rating, comment } = req.body || {};
  const numericRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const cleanComment = String(comment || '').trim();

  ticket.feedback = {
    rating: numericRating,
    comment: cleanComment,
    submittedAt: new Date().toISOString()
  };

  if (!Array.isArray(ticket.auditTrail)) ticket.auditTrail = [];
  ticket.auditTrail.unshift({
    action: 'Member Feedback Submitted',
    by: ticket.memberName,
    role: 'member',
    time: formatNow(),
    detail: `Rated ${numericRating} ★: "${cleanComment}"`
  });

  addNotification(db, {
    title: `New Rating for ${ticket.id} (${numericRating} ★)`,
    message: `${ticket.memberName} left a ${numericRating}-star review: "${cleanComment.substring(0, 40)}..."`,
    ticketId: ticket.id,
    targetRole: 'admin',
    targetEmail: null
  });

  writeDb(db);
  res.json({ ticket });
});

// Delete ticket
app.delete('/api/tickets/:id', (req, res) => {
  const db = readDb();
  const beforeCount = (db.tickets || []).length;
  db.tickets = (db.tickets || []).filter(t => t.id !== req.params.id);
  if (db.tickets.length === beforeCount) {
    return res.status(404).json({ error: 'Ticket not found.' });
  }
  writeDb(db);
  res.json({ deleted: true, id: req.params.id });
});

// Members management
app.get('/api/members', (req, res) => {
  const db = readDb();
  res.json({ members: (db.members || []).map(sanitizeMember) });
});

app.post('/api/members', (req, res) => {
  const db = readDb();
  const { name, email, department, role, password } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!cleanName || !cleanEmail) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }
  if ((db.members || []).some(m => m.email.toLowerCase() === cleanEmail)) {
    return res.status(409).json({ error: 'A member with this email already exists!' });
  }

  const now = new Date();
  const joinedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const newMember = {
    id: `MEM-${String((db.members || []).length + 1).padStart(3, '0')}`,
    name: cleanName,
    email: cleanEmail,
    department: String(department || 'General').trim() || 'General',
    role: role === 'Team Lead' ? 'Team Lead' : 'Standard Member',
    status: 'Active',
    joinedAt,
    passwordHash: hashPassword(String(password || 'password123'))
  };

  db.members.push(newMember);
  writeDb(db);
  res.status(201).json({ member: sanitizeMember(newMember) });
});

// Settings
app.get('/api/settings', (req, res) => {
  const db = readDb();
  res.json({ settings: db.settings });
});

app.put('/api/settings', (req, res) => {
  const db = readDb();
  const incoming = req.body || {};
  db.settings = {
    ...db.settings,
    systemName: String(incoming.systemName || db.settings.systemName).trim(),
    supportEmail: String(incoming.supportEmail || db.settings.supportEmail).trim(),
    autoAssign: Boolean(incoming.autoAssign),
    emailNotifications: Boolean(incoming.emailNotifications),
    allowMemberRegistration: Boolean(incoming.allowMemberRegistration),
    slaHoursHigh: Math.max(1, Number(incoming.slaHoursHigh) || 4),
    slaHoursMedium: Math.max(1, Number(incoming.slaHoursMedium) || 24),
    slaHoursLow: Math.max(1, Number(incoming.slaHoursLow) || 48)
  };
  writeDb(db);
  res.json({ settings: db.settings });
});

// Notifications
app.post('/api/notifications/read', (req, res) => {
  const db = readDb();
  const { role, email, id } = req.body || {};

  (db.notifications || []).forEach(n => {
    if (id) {
      if (n.id === id) n.read = true;
      return;
    }
    if (role === 'admin' && (n.targetRole === 'admin' || n.targetRole === 'all' || !n.targetRole)) {
      n.read = true;
    } else if (role === 'member' && (n.targetRole === 'member' || n.targetRole === 'all') && (!n.targetEmail || (email && n.targetEmail.toLowerCase() === email.toLowerCase()))) {
      n.read = true;
    }
  });

  writeDb(db);
  res.json({ ok: true });
});

// Serve static frontend assets
app.use(express.static(path.join(__dirname)));

app.listen(PORT, () => {
  readDb();
  console.log(`\n🎫 Automated Support Ticket System Server running at: http://localhost:${PORT}\n`);
});
