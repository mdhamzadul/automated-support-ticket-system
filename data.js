// Shared Data Storage & Helpers for Support Ticket System
const STORAGE_KEYS = {
  TICKETS: 'support_tickets_data',
  SETTINGS: 'support_system_settings',
  CURRENT_USER: 'support_current_user'
};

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
    createdAt: '2026-11-08 09:30',
    updatedAt: '2026-11-09 11:15',
    feedback: null
  },
  {
    id: 'TCK-1002',
    title: 'Request access to Financial Reporting Tool',
    category: 'Account & Access',
    priority: 'Medium',
    status: 'Open',
    description: 'Need read and export permissions for Q4 revenue reports on Tableau.',
    memberEmail: 'sarah@company.com',
    memberName: 'Sarah Jenkins',
    createdAt: '2026-11-09 08:15',
    updatedAt: '2026-11-09 08:15',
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
    createdAt: '2026-11-05 14:20',
    updatedAt: '2026-11-07 16:45',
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
    status: 'Resolved',
    description: 'Outlook search returns zero results for emails older than 1 week. Rebuilt search index.',
    memberEmail: 'david@company.com',
    memberName: 'David Chen',
    createdAt: '2026-11-04 10:00',
    updatedAt: '2026-11-06 12:00',
    feedback: {
      rating: 4,
      comment: 'Resolved quickly, thank you!'
    }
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
    }
    if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    }
  },

  // Tickets
  getTickets() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.TICKETS)) || [];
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

  createTicket(data) {
    const tickets = this.getTickets();
    const newId = `TCK-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newTicket = {
      id: newId,
      title: data.title,
      category: data.category || 'General',
      priority: data.priority || 'Medium',
      status: 'Open',
      description: data.description,
      memberEmail: data.memberEmail || 'alex@company.com',
      memberName: data.memberName || 'Alex Rivera',
      createdAt: formattedDate,
      updatedAt: formattedDate,
      feedback: null
    };

    tickets.unshift(newTicket);
    this.saveTickets(tickets);
    return newTicket;
  },

  updateTicketStatus(ticketId, newStatus) {
    const tickets = this.getTickets();
    const ticket = tickets.find(t => t.id === ticketId);
    if (ticket) {
      ticket.status = newStatus;
      const now = new Date();
      ticket.updatedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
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
  }
};

// Initialize right away
DataStore.init();
