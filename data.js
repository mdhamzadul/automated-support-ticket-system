// Shared Data Storage & Helpers for Support Ticket System
const STORAGE_KEYS = {
  TICKETS: 'support_tickets_data',
  MEMBERS: 'support_members_data',
  SETTINGS: 'support_system_settings',
  CURRENT_USER: 'support_current_user',
  THEME: 'support_ui_theme',
  NOTIFICATIONS: 'support_notifications_data'
};

// 48 hours in milliseconds (2 days)
const TWO_DAYS_MS = 48 * 60 * 60 * 1000;

const SUPPORT_TECHNICIANS = [
  'Rafiq Ahmed (DevOps & IT)',
  'Tariq Hasan (Backend Engineering)',
  'Admin Support Team'
];

// Smart self-help solutions database
const SMART_SOLUTIONS = [
  {
    keywords: ['vpn', 'disconnect', 'network', 'gateway', 'wifi', 'internet'],
    title: 'VPN Intermittent Disconnection Fix',
    steps: '1. Flush DNS cache (run `ipconfig /flushdns` in terminal).\n2. Disable IPv6 on your network adapter properties.\n3. Verify corporate SSO re-authentication at auth.company.com.'
  },
  {
    keywords: ['outlook', 'email', 'search', 'indexing', 'mail'],
    title: 'Outlook / Mail Indexing Rebuild',
    steps: '1. In Outlook, navigate to File > Options > Search.\n2. Click "Indexing Options" > "Advanced".\n3. Click "Rebuild" to regenerate the local search catalog.'
  },
  {
    keywords: ['password', 'reset', 'login', 'account', 'locked', 'credentials'],
    title: 'Self-Service Account Recovery',
    steps: '1. Open identity.company.com/recovery.\n2. Verify identity using Authenticator OTP.\n3. Create a new 12+ character passphrase with uppercase and symbol.'
  },
  {
    keywords: ['monitor', 'screen', 'display', 'flicker', 'hdmi', 'dock'],
    title: 'External Display Flickering Fix',
    steps: '1. In Windows Display Settings, set refresh rate to 60Hz.\n2. Update Thunderbolt / USB-C dock firmware.\n3. Test with a direct HDMI cable rather than multi-port dongles.'
  },
  {
    keywords: ['tableau', 'access', 'permission', 'financial', 'report', 'analytics'],
    title: 'Tableau & Data Analytics Permission Procedure',
    steps: '1. Manager authorization is required via Workday self-service.\n2. Access role auto-provisions within 2 business hours following approval.'
  }
];

// Default initial notifications
const DEFAULT_NOTIFICATIONS = [
  {
    id: 'NOTIF-101',
    title: 'Technician Assigned',
    message: 'Rafiq Ahmed (DevOps & IT) was assigned to investigate TCK-1001.',
    ticketId: 'TCK-1001',
    targetRole: 'member',
    targetEmail: 'alex@company.com',
    time: '2026-11-09 11:15',
    read: false
  },
  {
    id: 'NOTIF-102',
    title: 'Ticket Resolved (48h Window)',
    message: 'TCK-1003 has been marked as Resolved. 48-hour auto-close window started.',
    ticketId: 'TCK-1003',
    targetRole: 'member',
    targetEmail: 'alex@company.com',
    time: '2026-11-09 09:45',
    read: false
  },
  {
    id: 'NOTIF-103',
    title: '5-Star Feedback Received',
    message: 'Alex Rivera submitted 5-star rating for TCK-1003 ("Super fast response! Driver update fixed it completely.").',
    ticketId: 'TCK-1003',
    targetRole: 'admin',
    targetEmail: null,
    time: '2026-11-09 10:00',
    read: false
  },
  {
    id: 'NOTIF-104',
    title: 'New Support Ticket Created',
    message: 'Sarah Jenkins submitted TCK-1002 ("Request access to Financial Reporting Tool").',
    ticketId: 'TCK-1002',
    targetRole: 'admin',
    targetEmail: null,
    time: '2026-11-09 08:15',
    read: false
  }
];

// Default seed tickets
const DEFAULT_TICKETS = [
  {
    id: 'TCK-1001',
    title: 'VPN Connection drops intermittently',
    category: 'Network',
    priority: 'High',
    status: 'In Progress',
    description: 'Since yesterday afternoon, the corporate VPN keeps disconnecting every 10 minutes when accessing the internal database.',
    memberEmail: 'alex@company.com',
    memberName: 'Alex Rivera',
    assignedTo: 'Rafiq Ahmed (DevOps & IT)',
    createdAt: '2026-11-08 09:30',
    updatedAt: '2026-11-09 11:15',
    resolvedAt: null,
    autoCloseAt: null,
    adminNote: 'Investigating VPN gateway timeout logs.',
    attachment: null,
    comments: [
      { sender: 'Rafiq Ahmed (DevOps & IT)', role: 'admin', text: 'Checking firewall session timeout settings now.', time: '2026-11-09 11:15' }
    ],
    feedback: null,
    auditTrail: [
      { action: 'Ticket Created', by: 'Alex Rivera', role: 'member', time: '2026-11-08 09:30', detail: 'Initial issue reported: VPN dropping every 10 minutes.' },
      { action: 'Technician Assigned', by: 'System Engine', role: 'admin', time: '2026-11-08 09:31', detail: 'Auto-assigned to Rafiq Ahmed (DevOps & IT).' },
      { action: 'Status Updated', by: 'Rafiq Ahmed', role: 'admin', time: '2026-11-09 11:15', detail: 'Moved to In Progress. Note: Investigating VPN gateway timeout logs.' },
      { action: 'Admin Reply', by: 'Rafiq Ahmed', role: 'admin', time: '2026-11-09 11:15', detail: 'Checking firewall session timeout settings now.' }
    ]
  },
  {
    id: 'TCK-1002',
    title: 'Request access to Financial Reporting Tool',
    category: 'Account & Access',
    priority: 'Medium',
    status: 'Pending',
    description: 'Need read and export permissions for Q4 revenue reports on Tableau.',
    memberEmail: 'sarah@company.com',
    memberName: 'Sarah Jenkins',
    assignedTo: 'Tariq Hasan (Backend Engineering)',
    createdAt: '2026-11-09 08:15',
    updatedAt: '2026-11-09 08:15',
    resolvedAt: null,
    autoCloseAt: null,
    adminNote: '',
    attachment: null,
    comments: [],
    feedback: null,
    auditTrail: [
      { action: 'Ticket Created', by: 'Sarah Jenkins', role: 'member', time: '2026-11-09 08:15', detail: 'Requested Tableau Q4 revenue report access.' },
      { action: 'Technician Assigned', by: 'System Engine', role: 'admin', time: '2026-11-09 08:15', detail: 'Auto-assigned to Tariq Hasan (Backend Engineering).' }
    ]
  },
  {
    id: 'TCK-1003',
    title: 'Laptop screen flickers on external monitor',
    category: 'Hardware',
    priority: 'Low',
    status: 'Resolved',
    description: 'When connected to HDMI dock, display flickers black for 2 seconds. Replaced HDMI cable and updated display driver.',
    memberEmail: 'alex@company.com',
    memberName: 'Alex Rivera',
    assignedTo: 'Rafiq Ahmed (DevOps & IT)',
    createdAt: '2026-11-08 14:20',
    updatedAt: '2026-11-09 09:45',
    resolvedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    autoCloseAt: new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString(),
    adminNote: 'Replaced faulty HDMI cable and updated GPU driver.',
    attachment: null,
    comments: [
      { sender: 'Rafiq Ahmed (DevOps & IT)', role: 'admin', text: 'Cable swapped and driver updated. Please verify over the next 48 hours.', time: '2026-11-09 09:45' }
    ],
    feedback: {
      rating: 5,
      comment: 'Super fast response! Driver update fixed it completely.'
    },
    auditTrail: [
      { action: 'Ticket Created', by: 'Alex Rivera', role: 'member', time: '2026-11-08 14:20', detail: 'External monitor flickers black for 2 seconds.' },
      { action: 'Technician Assigned', by: 'System Engine', role: 'admin', time: '2026-11-08 14:21', detail: 'Assigned to Rafiq Ahmed (DevOps & IT).' },
      { action: 'Status Updated', by: 'Rafiq Ahmed', role: 'admin', time: '2026-11-09 09:45', detail: 'Status set to Resolved. 48h grace period active.' },
      { action: 'Feedback Received', by: 'Alex Rivera', role: 'member', time: '2026-11-09 10:00', detail: 'Member left 5-star rating.' }
    ]
  },
  {
    id: 'TCK-1004',
    title: 'Email client search indexing broken',
    category: 'Software',
    priority: 'Medium',
    status: 'Closed',
    description: 'Outlook search returns zero results for emails older than 1 week. Rebuilt search index.',
    memberEmail: 'david@company.com',
    memberName: 'David Chen',
    assignedTo: 'Tariq Hasan (Backend Engineering)',
    createdAt: '2026-11-04 10:00',
    updatedAt: '2026-11-06 12:00',
    resolvedAt: '2026-11-06 12:00',
    autoCloseAt: null,
    closedAt: '2026-11-08 12:00',
    autoClosed: true,
    adminNote: 'Search index rebuilt and verified.',
    attachment: null,
    comments: [],
    feedback: {
      rating: 4,
      comment: 'Resolved quickly, thank you!'
    },
    auditTrail: [
      { action: 'Ticket Created', by: 'David Chen', role: 'member', time: '2026-11-04 10:00', detail: 'Outlook search index broken.' },
      { action: 'Status Updated', by: 'Tariq Hasan', role: 'admin', time: '2026-11-06 12:00', detail: 'Status set to Resolved.' },
      { action: 'Auto-Closed', by: 'System Automation', role: 'admin', time: '2026-11-08 12:00', detail: 'Auto-closed after 48h expiration.' }
    ]
  }
];

// Default 10 Registered Members
const DEFAULT_MEMBERS = [
  { id: 'MEM-001', name: 'Alex Rivera', email: 'alex@company.com', department: 'Engineering', role: 'Standard Member', status: 'Active', joinedAt: '2026-01-15' },
  { id: 'MEM-002', name: 'Sarah Jenkins', email: 'sarah@company.com', department: 'Finance', role: 'Standard Member', status: 'Active', joinedAt: '2026-02-02' },
  { id: 'MEM-003', name: 'David Chen', email: 'david@company.com', department: 'Operations', role: 'Standard Member', status: 'Active', joinedAt: '2026-02-18' },
  { id: 'MEM-004', name: 'Nadia Rahman', email: 'nadia@company.com', department: 'Product Design', role: 'Standard Member', status: 'Active', joinedAt: '2026-03-10' },
  { id: 'MEM-005', name: 'Tariq Hasan', email: 'tariq@company.com', department: 'Backend Engineering', role: 'Team Lead', status: 'Active', joinedAt: '2026-03-22' },
  { id: 'MEM-006', name: 'Maya Patel', email: 'maya@company.com', department: 'Human Resources', role: 'Standard Member', status: 'Active', joinedAt: '2026-04-05' },
  { id: 'MEM-007', name: "Liam O'Connor", email: 'liam@company.com', department: 'Sales & Growth', role: 'Standard Member', status: 'Active', joinedAt: '2026-05-12' },
  { id: 'MEM-008', name: 'Sofia Martinez', email: 'sofia@company.com', department: 'Customer Success', role: 'Standard Member', status: 'Active', joinedAt: '2026-06-19' },
  { id: 'MEM-009', name: 'Rafiq Ahmed', email: 'rafiq@company.com', department: 'DevOps & IT', role: 'Team Lead', status: 'Active', joinedAt: '2026-07-08' },
  { id: 'MEM-010', name: 'Chloe Bennett', email: 'chloe@company.com', department: 'Marketing', role: 'Standard Member', status: 'Active', joinedAt: '2026-08-01' }
];

const DEFAULT_SETTINGS = {
  systemName: 'Support Desk',
  supportEmail: 'support@company.com',
  autoAssign: true,
  emailNotifications: true,
  allowMemberRegistration: true,
  slaHoursHigh: 4,
  slaHoursMedium: 24,
  slaHoursLow: 48
};

const DataStore = {
  init() {
    if (!localStorage.getItem(STORAGE_KEYS.TICKETS)) {
      localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(DEFAULT_TICKETS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.MEMBERS)) {
      localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(DEFAULT_MEMBERS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(DEFAULT_NOTIFICATIONS));
    }
  },

  checkAutoClose() {
    try {
      const tickets = JSON.parse(localStorage.getItem(STORAGE_KEYS.TICKETS)) || [];
      let updated = false;
      const now = Date.now();

      tickets.forEach(ticket => {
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
              time: this.formatNow(),
              detail: 'Automatically closed after 48-hour resolution window.'
            });
            updated = true;
          }
        }
      });

      if (updated) {
        localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(tickets));
      }
    } catch (e) {
      console.error('Auto close check error', e);
    }
  },

  getRemainingAutoCloseTime(ticket) {
    if (ticket.status !== 'Resolved' || !ticket.autoCloseAt) return null;
    const diff = new Date(ticket.autoCloseAt).getTime() - Date.now();
    if (diff <= 0) return 'Auto-closing...';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      const remHours = hours % 24;
      return `${days}d ${remHours}h left`;
    }
    if (hours > 0) {
      return `${hours}h ${minutes}m left`;
    }
    return `${minutes}m left`;
  },

  getSlaStatus(ticket) {
    if (!ticket || (ticket.status !== 'Pending' && ticket.status !== 'In Progress')) {
      return null;
    }
    const settings = this.getSettings();
    let limitHours = settings.slaHoursMedium || 24;
    if (ticket.priority === 'Urgent' || ticket.priority === 'High') {
      limitHours = settings.slaHoursHigh || 4;
    } else if (ticket.priority === 'Low') {
      limitHours = settings.slaHoursLow || 48;
    }

    const createdMs = new Date((ticket.createdAt || '').replace(' ', 'T')).getTime();
    if (isNaN(createdMs)) return null;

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
  },

  getTickets() {
    this.init();
    try {
      this.checkAutoClose();
      const tickets = JSON.parse(localStorage.getItem(STORAGE_KEYS.TICKETS)) || [];
      let normalized = false;
      tickets.forEach(t => {
        if (t.status === 'Open') {
          t.status = 'Pending';
          normalized = true;
        }
        if (!Array.isArray(t.auditTrail)) {
          t.auditTrail = [
            { action: 'Ticket Created', by: t.memberName || 'Member', role: 'member', time: t.createdAt, detail: 'Initial issue reported.' }
          ];
          normalized = true;
        }
      });
      if (normalized) {
        this.saveTickets(tickets);
      }
      return tickets;
    } catch (e) {
      return DEFAULT_TICKETS;
    }
  },

  saveTickets(tickets) {
    localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(tickets));
  },

  getMemberTickets(memberEmail) {
    const tickets = this.getTickets();
    if (!memberEmail) return tickets;
    return tickets.filter(t => t.memberEmail.toLowerCase() === memberEmail.toLowerCase());
  },

  formatNow() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  },

  getTechnicians() {
    return SUPPORT_TECHNICIANS;
  },

  getAutoAssignee(category) {
    const settings = this.getSettings();
    if (!settings.autoAssign) return 'Unassigned';
    if (category === 'Network' || category === 'Hardware') {
      return 'Rafiq Ahmed (DevOps & IT)';
    }
    if (category === 'Software' || category === 'Account & Access') {
      return 'Tariq Hasan (Backend Engineering)';
    }
    return 'Admin Support Team';
  },

  createTicket(data) {
    const tickets = this.getTickets();
    let newId;
    do {
      newId = `TCK-${Math.floor(1000 + Math.random() * 9000)}`;
    } while (tickets.some(t => t.id === newId));
    const formattedDate = this.formatNow();
    const category = data.category || 'General';
    const assigned = this.getAutoAssignee(category);

    const newTicket = {
      id: newId,
      title: data.title,
      category,
      priority: data.priority || 'Medium',
      status: 'Pending',
      description: data.description,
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
        { action: 'Ticket Created', by: data.memberName || 'Alex Rivera', role: 'member', time: formattedDate, detail: `Submitted issue in category: ${category} with priority: ${data.priority || 'Medium'}.` },
        { action: 'Technician Assigned', by: 'System Engine', role: 'admin', time: formattedDate, detail: `Auto-routed to ${assigned}.` }
      ]
    };

    tickets.unshift(newTicket);
    this.saveTickets(tickets);

    // Notify admins of new ticket
    this.addNotification({
      title: 'New Support Ticket Created',
      message: `${newTicket.memberName} submitted ${newTicket.id} ("${newTicket.title}").`,
      ticketId: newTicket.id,
      targetRole: 'admin',
      targetEmail: null
    });

    return newTicket;
  },

  updateTicketStatus(ticketId, newStatus, adminNote, assignedTo) {
    const tickets = this.getTickets();
    const ticket = tickets.find(t => t.id === ticketId);
    if (ticket) {
      const oldStatus = ticket.status;
      const oldAssignee = ticket.assignedTo;
      ticket.status = (newStatus === 'Open') ? 'Pending' : newStatus;

      let reassigned = false;
      if (typeof assignedTo === 'string' && assignedTo.trim() && assignedTo.trim() !== oldAssignee) {
        ticket.assignedTo = assignedTo.trim();
        reassigned = true;
      }
      if (typeof adminNote === 'string') {
        ticket.adminNote = adminNote.trim();
      }
      const now = new Date();
      ticket.updatedAt = this.formatNow();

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
          detail: adminNote ? `Admin Note: ${adminNote}` : `Status transitioned from ${oldStatus} to ${ticket.status}.`
        });
      } else if (adminNote && adminNote !== ticket.adminNote) {
        ticket.auditTrail.unshift({
          action: 'Admin Note Updated',
          by: 'Support Admin',
          role: 'admin',
          time: ticket.updatedAt,
          detail: adminNote
        });
      }

      if (ticket.status === 'Resolved') {
        ticket.resolvedAt = now.toISOString();
        ticket.autoCloseAt = new Date(Date.now() + TWO_DAYS_MS).toISOString();
        this.addNotification({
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
          this.addNotification({
            title: `Ticket Status Updated: ${ticket.status}`,
            message: `Ticket ${ticket.id} is now ${ticket.status} (Handled by ${ticket.assignedTo}).`,
            ticketId: ticket.id,
            targetRole: 'member',
            targetEmail: ticket.memberEmail
          });
        }
      }

      this.saveTickets(tickets);
      return ticket;
    }
    return null;
  },

  addComment(ticketId, { sender, role, text }) {
    if (!text || !text.trim()) return null;
    const tickets = this.getTickets();
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return null;

    if (!Array.isArray(ticket.comments)) {
      ticket.comments = [];
    }
    const time = this.formatNow();
    const commentObj = {
      sender: sender || (role === 'admin' ? 'Support Team' : 'Member'),
      role: role || 'member',
      text: text.trim(),
      time
    };
    ticket.comments.push(commentObj);
    ticket.updatedAt = time;

    if (!Array.isArray(ticket.auditTrail)) ticket.auditTrail = [];
    ticket.auditTrail.unshift({
      action: `${role === 'admin' ? 'Admin' : 'Member'} Replied`,
      by: commentObj.sender,
      role: commentObj.role,
      time,
      detail: commentObj.text.length > 60 ? `${commentObj.text.substring(0, 60)}...` : commentObj.text
    });

    this.saveTickets(tickets);

    // Cross-notify
    if (role === 'admin') {
      this.addNotification({
        title: `Reply on ${ticket.id}`,
        message: `${commentObj.sender}: "${commentObj.text.substring(0, 45)}${commentObj.text.length > 45 ? '...' : ''}"`,
        ticketId: ticket.id,
        targetRole: 'member',
        targetEmail: ticket.memberEmail
      });
    } else {
      this.addNotification({
        title: `Member Reply on ${ticket.id}`,
        message: `${commentObj.sender} replied on ticket ${ticket.id}.`,
        ticketId: ticket.id,
        targetRole: 'admin',
        targetEmail: null
      });
    }

    return ticket;
  },

  reactivateTicket(ticketId, reason) {
    const tickets = this.getTickets();
    const ticket = tickets.find(t => t.id === ticketId);
    if (ticket) {
      ticket.status = 'In Progress';
      ticket.resolvedAt = null;
      ticket.autoCloseAt = null;
      ticket.updatedAt = this.formatNow();

      const note = reason ? reason.trim() : 'Problem resurfaced or was not completely fixed.';
      ticket.description += `\n\n[🔄 Reactivated by Member on ${ticket.updatedAt}]: ${note}`;

      if (!Array.isArray(ticket.auditTrail)) ticket.auditTrail = [];
      ticket.auditTrail.unshift({
        action: 'Reactivated by Member',
        by: ticket.memberName,
        role: 'member',
        time: ticket.updatedAt,
        detail: `Issue reopened: ${note}`
      });

      this.saveTickets(tickets);

      this.addNotification({
        title: `Ticket ${ticket.id} Reactivated`,
        message: `${ticket.memberName} reactivated resolved ticket ${ticket.id}. Reason: "${note.substring(0, 40)}"`,
        ticketId: ticket.id,
        targetRole: 'admin',
        targetEmail: null
      });

      return ticket;
    }
    return null;
  },

  addFeedback(ticketId, rating, comment) {
    const tickets = this.getTickets();
    const ticket = tickets.find(t => t.id === ticketId);
    if (ticket) {
      ticket.feedback = {
        rating: Number(rating),
        comment: comment.trim(),
        submittedAt: new Date().toISOString()
      };
      if (!Array.isArray(ticket.auditTrail)) ticket.auditTrail = [];
      ticket.auditTrail.unshift({
        action: 'Member Feedback Submitted',
        by: ticket.memberName,
        role: 'member',
        time: this.formatNow(),
        detail: `Rated ${rating} ★: "${comment.trim()}"`
      });

      this.saveTickets(tickets);

      this.addNotification({
        title: `New Rating for ${ticket.id} (${rating} ★)`,
        message: `${ticket.memberName} left a ${rating}-star review: "${comment.substring(0, 40)}..."`,
        ticketId: ticket.id,
        targetRole: 'admin',
        targetEmail: null
      });

      return ticket;
    }
    return null;
  },

  deleteTicket(ticketId) {
    let tickets = this.getTickets();
    tickets = tickets.filter(t => t.id !== ticketId);
    this.saveTickets(tickets);
  },

  // Audit helpers
  getAuditTrail(ticketId) {
    const tickets = this.getTickets();
    const ticket = tickets.find(t => t.id === ticketId);
    return ticket && Array.isArray(ticket.auditTrail) ? ticket.auditTrail : [];
  },

  // Notification helpers
  getAllNotifications() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) || DEFAULT_NOTIFICATIONS;
    } catch (e) {
      return DEFAULT_NOTIFICATIONS;
    }
  },

  saveNotifications(notifs) {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifs));
  },

  getNotifications(role, email) {
    const all = this.getAllNotifications();
    return all.filter(n => {
      if (role === 'admin') {
        return n.targetRole === 'admin' || n.targetRole === 'all' || !n.targetRole;
      }
      if (role === 'member') {
        return (n.targetRole === 'member' || n.targetRole === 'all') && (!n.targetEmail || (email && n.targetEmail.toLowerCase() === email.toLowerCase()));
      }
      return true;
    });
  },

  addNotification({ title, message, ticketId, targetRole, targetEmail }) {
    const all = this.getAllNotifications();
    const newNotif = {
      id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title,
      message,
      ticketId: ticketId || null,
      targetRole: targetRole || 'all',
      targetEmail: targetEmail || null,
      time: this.formatNow(),
      read: false
    };
    all.unshift(newNotif);
    if (all.length > 40) all.pop();
    this.saveNotifications(all);
    return newNotif;
  },

  markNotificationsRead(role, email) {
    const all = this.getAllNotifications();
    all.forEach(n => {
      if (role === 'admin' && (n.targetRole === 'admin' || n.targetRole === 'all' || !n.targetRole)) {
        n.read = true;
      } else if (role === 'member' && (n.targetRole === 'member' || n.targetRole === 'all') && (!n.targetEmail || (email && n.targetEmail.toLowerCase() === email.toLowerCase()))) {
        n.read = true;
      }
    });
    this.saveNotifications(all);
  },

  getSmartSuggestions(query) {
    if (!query || query.trim().length < 3) return [];
    const q = query.toLowerCase();
    return SMART_SOLUTIONS.filter(sol => {
      return sol.keywords.some(k => q.includes(k));
    });
  },

  // Members
  getMembers() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.MEMBERS)) || DEFAULT_MEMBERS;
    } catch (e) {
      return DEFAULT_MEMBERS;
    }
  },

  saveMembers(members) {
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members));
  },

  findMemberByEmail(email) {
    if (!email) return null;
    const members = this.getMembers();
    return members.find(m => m.email.toLowerCase() === email.trim().toLowerCase()) || null;
  },

  addMember({ name, email, department, role }) {
    const members = this.getMembers();
    const exists = members.some(m => m.email.toLowerCase() === email.trim().toLowerCase());
    if (exists) return null;

    const now = new Date();
    const joinedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const newMember = {
      id: `MEM-${String(members.length + 1).padStart(3, '0')}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      department: department || 'General',
      role: role || 'Standard Member',
      status: 'Active',
      joinedAt
    };
    members.push(newMember);
    this.saveMembers(members);
    return newMember;
  },

  // Settings
  getSettings() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS)) || DEFAULT_SETTINGS;
    } catch (e) {
      return DEFAULT_SETTINGS;
    }
  },

  saveSettings(settings) {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  },

  // Current session
  getCurrentUser() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER));
    } catch (e) {
      return null;
    }
  },

  setCurrentUser(user) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
  },

  logout() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    window.location.href = 'index.html';
  },

  // Theme (Light / Dark)
  getTheme() {
    return localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  },

  setTheme(theme) {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    this.applyTheme();
  },

  toggleTheme() {
    const next = this.getTheme() === 'dark' ? 'light' : 'dark';
    this.setTheme(next);
    return next;
  },

  applyTheme() {
    const theme = this.getTheme();
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.setAttribute('data-theme', theme);
      const toggleBtn = document.getElementById('themeToggleBtn');
      if (toggleBtn) {
        toggleBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
        toggleBtn.title = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
      }
    }
  }
};

// Initialize right away
DataStore.init();
DataStore.applyTheme();
