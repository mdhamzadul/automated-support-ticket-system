// Shared Data Storage & Helpers for Support Ticket System
const STORAGE_KEYS = {
  TICKETS: 'support_tickets_data',
  MEMBERS: 'support_members_data',
  SETTINGS: 'support_system_settings',
  CURRENT_USER: 'support_current_user',
  THEME: 'support_ui_theme'
};

// 48 hours in milliseconds (2 days)
const TWO_DAYS_MS = 48 * 60 * 60 * 1000;

const SUPPORT_TECHNICIANS = [
  'Rafiq Ahmed (DevOps & IT)',
  'Tariq Hasan (Backend Engineering)',
  'Admin Support Team'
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
    feedback: null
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
    feedback: null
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
    autoCloseAt: new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString(), // 36 hours remaining out of 48h
    adminNote: 'Replaced faulty HDMI cable and updated GPU driver.',
    attachment: null,
    comments: [
      { sender: 'Rafiq Ahmed (DevOps & IT)', role: 'admin', text: 'Cable swapped and driver updated. Please verify over the next 48 hours.', time: '2026-11-09 09:45' }
    ],
    feedback: {
      rating: 5,
      comment: 'Super fast response! Driver update fixed it completely.'
    }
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
    }
  }
];

// Default 10 Registered Members
const DEFAULT_MEMBERS = [
  {
    id: 'MEM-001',
    name: 'Alex Rivera',
    email: 'alex@company.com',
    department: 'Engineering',
    role: 'Standard Member',
    status: 'Active',
    joinedAt: '2026-01-15'
  },
  {
    id: 'MEM-002',
    name: 'Sarah Jenkins',
    email: 'sarah@company.com',
    department: 'Finance',
    role: 'Standard Member',
    status: 'Active',
    joinedAt: '2026-02-02'
  },
  {
    id: 'MEM-003',
    name: 'David Chen',
    email: 'david@company.com',
    department: 'Operations',
    role: 'Standard Member',
    status: 'Active',
    joinedAt: '2026-02-18'
  },
  {
    id: 'MEM-004',
    name: 'Nadia Rahman',
    email: 'nadia@company.com',
    department: 'Product Design',
    role: 'Standard Member',
    status: 'Active',
    joinedAt: '2026-03-10'
  },
  {
    id: 'MEM-005',
    name: 'Tariq Hasan',
    email: 'tariq@company.com',
    department: 'Backend Engineering',
    role: 'Team Lead',
    status: 'Active',
    joinedAt: '2026-03-22'
  },
  {
    id: 'MEM-006',
    name: 'Maya Patel',
    email: 'maya@company.com',
    department: 'Human Resources',
    role: 'Standard Member',
    status: 'Active',
    joinedAt: '2026-04-05'
  },
  {
    id: 'MEM-007',
    name: "Liam O'Connor",
    email: 'liam@company.com',
    department: 'Sales & Growth',
    role: 'Standard Member',
    status: 'Active',
    joinedAt: '2026-05-12'
  },
  {
    id: 'MEM-008',
    name: 'Sofia Martinez',
    email: 'sofia@company.com',
    department: 'Customer Success',
    role: 'Standard Member',
    status: 'Active',
    joinedAt: '2026-06-19'
  },
  {
    id: 'MEM-009',
    name: 'Rafiq Ahmed',
    email: 'rafiq@company.com',
    department: 'DevOps & IT',
    role: 'Team Lead',
    status: 'Active',
    joinedAt: '2026-07-08'
  },
  {
    id: 'MEM-010',
    name: 'Chloe Bennett',
    email: 'chloe@company.com',
    department: 'Marketing',
    role: 'Standard Member',
    status: 'Active',
    joinedAt: '2026-08-25'
  }
];

// Default system settings
const DEFAULT_SETTINGS = {
  systemName: 'Automated Support Ticket System',
  supportEmail: 'support@company.com',
  autoAssign: true,
  emailNotifications: true,
  slaHoursHigh: 4,
  slaHoursMedium: 24,
  slaHoursLow: 48,
  allowMemberRegistration: true
};

const DataStore = {
  // Initialize storage
  init() {
    if (!localStorage.getItem(STORAGE_KEYS.TICKETS)) {
      localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(DEFAULT_TICKETS));
    } else {
      // Run auto close check
      this.checkAutoClose();
    }
    if (!localStorage.getItem(STORAGE_KEYS.MEMBERS)) {
      localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(DEFAULT_MEMBERS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    }
  },

  // Check and transition expired Resolved tickets to Closed
  checkAutoClose() {
    try {
      const tickets = JSON.parse(localStorage.getItem(STORAGE_KEYS.TICKETS)) || [];
      let updated = false;
      const now = Date.now();

      tickets.forEach(ticket => {
        if (ticket.status === 'Resolved') {
          // If no autoCloseAt was set previously, seed it with 48h from resolved date or now
          if (!ticket.autoCloseAt) {
            ticket.autoCloseAt = new Date(now + TWO_DAYS_MS).toISOString();
            updated = true;
          } else if (now >= new Date(ticket.autoCloseAt).getTime()) {
            ticket.status = 'Closed';
            ticket.closedAt = new Date().toISOString();
            ticket.autoClosed = true;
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

  // Human-friendly remaining time helper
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

  // Calculate SLA status for active (Pending / In Progress) tickets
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

  // Tickets
  getTickets() {
    this.init();
    try {
      this.checkAutoClose();
      const tickets = JSON.parse(localStorage.getItem(STORAGE_KEYS.TICKETS)) || [];
      // Normalize any legacy 'Open' status to 'Pending'
      let normalized = false;
      tickets.forEach(t => {
        if (t.status === 'Open') {
          t.status = 'Pending';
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

    const newTicket = {
      id: newId,
      title: data.title,
      category,
      priority: data.priority || 'Medium',
      status: 'Pending',
      description: data.description,
      memberEmail: data.memberEmail || 'alex@company.com',
      memberName: data.memberName || 'Alex Rivera',
      assignedTo: this.getAutoAssignee(category),
      createdAt: formattedDate,
      updatedAt: formattedDate,
      resolvedAt: null,
      autoCloseAt: null,
      adminNote: '',
      attachment: data.attachment || null,
      comments: [],
      feedback: null
    };

    tickets.unshift(newTicket);
    this.saveTickets(tickets);
    return newTicket;
  },

  updateTicketStatus(ticketId, newStatus, adminNote, assignedTo) {
    const tickets = this.getTickets();
    const ticket = tickets.find(t => t.id === ticketId);
    if (ticket) {
      // Normalize 'Open' to 'Pending'
      ticket.status = (newStatus === 'Open') ? 'Pending' : newStatus;
      if (typeof adminNote === 'string') {
        ticket.adminNote = adminNote.trim();
      }
      if (typeof assignedTo === 'string' && assignedTo.trim()) {
        ticket.assignedTo = assignedTo.trim();
      }
      const now = new Date();
      ticket.updatedAt = this.formatNow();

      if (ticket.status === 'Resolved') {
        ticket.resolvedAt = now.toISOString();
        // 2 days (48 hours) grace period for auto-close
        ticket.autoCloseAt = new Date(Date.now() + TWO_DAYS_MS).toISOString();
      } else if (ticket.status === 'Closed') {
        ticket.closedAt = now.toISOString();
        ticket.autoCloseAt = null;
      } else {
        // Reopened / In progress / Pending
        ticket.resolvedAt = null;
        ticket.autoCloseAt = null;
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
    ticket.comments.push({
      sender: sender || (role === 'admin' ? 'Support Team' : 'Member'),
      role: role || 'member',
      text: text.trim(),
      time
    });
    ticket.updatedAt = time;
    this.saveTickets(tickets);
    return ticket;
  },

  // Member can reactivate a resolved ticket within the 2-day period or even if closed
  reactivateTicket(ticketId, reason) {
    const tickets = this.getTickets();
    const ticket = tickets.find(t => t.id === ticketId);
    if (ticket) {
      ticket.status = 'In Progress';
      ticket.resolvedAt = null;
      ticket.autoCloseAt = null;
      const now = new Date();
      ticket.updatedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      const note = reason ? reason.trim() : 'Problem resurfaced or was not completely fixed.';
      ticket.description += `\n\n[🔄 Reactivated by Member on ${ticket.updatedAt}]: ${note}`;

      this.saveTickets(tickets);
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
      this.saveTickets(tickets);
      return ticket;
    }
    return null;
  },

  deleteTicket(ticketId) {
    let tickets = this.getTickets();
    tickets = tickets.filter(t => t.id !== ticketId);
    this.saveTickets(tickets);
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
