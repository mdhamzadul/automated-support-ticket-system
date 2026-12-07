// Shared Data Storage & Helpers for Support Ticket System
const STORAGE_KEYS = {
  TICKETS: 'support_tickets_data',
  MEMBERS: 'support_members_data',
  ADMINS: 'support_admins_data',
  SETTINGS: 'support_system_settings',
  CURRENT_USER: 'support_current_user',
  THEME: 'support_ui_theme',
  NOTIFICATIONS: 'support_notifications_data',
  ASSIGN_INDEX: 'support_round_robin_index',
  SOUND: 'support_sound_enabled'
};

// 48 hours in milliseconds (2 days)
const TWO_DAYS_MS = 48 * 60 * 60 * 1000;

// Default System Administrators & Support Engineers
const DEFAULT_ADMINS = [
  {
    id: 'ADM-01',
    name: 'Md Hamzadul Islam',
    email: 'hamzadul@support.com',
    role: 'Super Admin',
    specialty: 'System Architecture & Escalations',
    avatar: 'HI',
    color: '#991b1b',
    bg: '#fee2e2'
  },
  {
    id: 'ADM-02',
    name: 'MD. Deloyer Hossain',
    email: 'deloyer@support.com',
    role: 'Lead Support Engineer',
    specialty: 'Software & Billing Operations',
    avatar: 'DH',
    color: '#075985',
    bg: '#e0f2fe'
  },
  {
    id: 'ADM-03',
    name: 'Rafiq Ahmed',
    email: 'rafiq@support.com',
    role: 'DevOps & Cloud Specialist',
    specialty: 'Network, VPN & Infrastructure',
    avatar: 'RA',
    color: '#15803d',
    bg: '#dcfce7'
  },
  {
    id: 'ADM-04',
    name: 'Tariq Hasan',
    email: 'tariq@support.com',
    role: 'Hardware Support Specialist',
    specialty: 'Hardware, Equipment & Devices',
    avatar: 'TH',
    color: '#854d0e',
    bg: '#fef9c3'
  }
];

const SUPPORT_TECHNICIANS = [
  'Md Hamzadul Islam (Super Admin)',
  'MD. Deloyer Hossain (Lead Support Engineer)',
  'Rafiq Ahmed (DevOps & Cloud Specialist)',
  'Tariq Hasan (Hardware Support Specialist)',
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

// Canned quick response templates for technicians & admins
const CANNED_RESPONSES = [
  { id: 'cr1', title: '🔑 Credential Reset Link', text: 'We have dispatched a secure password and credential reset link to your registered email address. Please follow the link within 24 hours to regain access.' },
  { id: 'cr2', title: '🔄 Restart Workstation & Router', text: 'Please restart your workstation and power-cycle your network equipment (router/modem). Test connectivity again after 2 minutes.' },
  { id: 'cr3', title: '📦 Hardware Replacement Approved', text: 'Your hardware replacement request has been approved by IT Management. The replacement equipment is being prepared for dispatch.' },
  { id: 'cr4', title: '⚡ Senior Engineering Escalation', text: 'We have escalated this issue to our senior infrastructure specialists for deep diagnostics. You will receive an update within 2 hours.' },
  { id: 'cr5', title: '✅ Resolved & 48h Window', text: 'This issue has been addressed and marked as Resolved. You have a 48-hour verification window to reopen if the problem resurfaces.' },
  { id: 'cr6', title: '📸 Screenshot & Details Request', text: 'To help us troubleshoot effectively, could you please provide a screenshot of the error message along with the exact steps to reproduce it?' }
];

// Self-Service Knowledge Base / FAQ Articles
const KNOWLEDGE_BASE_ARTICLES = [
  {
    id: 'kb-1',
    category: 'Network',
    title: 'VPN Connecting / Intermittent Disconnection Fix',
    icon: '🌐',
    summary: 'Fix frequent disconnects, authentication timeouts, and DNS gateway errors on corporate VPN.',
    content: '1. Open Command Prompt as Administrator and run `ipconfig /flushdns` followed by `ipconfig /renew`.\n2. In Windows Network Connections, right click your Wi-Fi/Ethernet adapter, select Properties, and uncheck "Internet Protocol Version 6 (IPv6)".\n3. Log into auth.company.com to ensure your corporate SSO token has not expired.\n4. If using home Wi-Fi, ensure UDP port 500 and port 4500 are not blocked by router firewall.'
  },
  {
    id: 'kb-2',
    category: 'Software',
    title: 'Outlook Email Search & Indexing Repair',
    icon: '✉️',
    summary: 'Restore missing search results, search catalog freeze, and mailbox synchronization.',
    content: '1. In Outlook, navigate to File > Options > Search.\n2. Click "Indexing Options" then click "Advanced".\n3. Under Troubleshooting, click "Rebuild" to regenerate the Windows Search catalog (takes 10-15 mins).\n4. Restart Outlook once indexing status indicates complete.'
  },
  {
    id: 'kb-3',
    category: 'Account & Access',
    title: 'Self-Service Password & 2FA Recovery',
    icon: '🔑',
    summary: 'Unlock your company account and reset password without waiting for admin approval.',
    content: '1. Visit identity.company.com/recovery on any mobile or desktop browser.\n2. Enter your work email and verify your identity using Microsoft/Google Authenticator OTP or backup SMS code.\n3. Create a new strong password (at least 12 characters, including uppercase, lowercase, numbers, and symbols).\n4. After saving, re-authenticate on all local corporate apps.'
  },
  {
    id: 'kb-4',
    category: 'Hardware',
    title: 'Dual Monitor & USB-C Dock Troubleshooting',
    icon: '🖥️',
    summary: 'Solve external display flickering, black screen on docking station, and resolution issues.',
    content: '1. In Windows Settings > System > Display > Advanced Display, confirm the refresh rate is set to 60Hz (not 30Hz or 59.9Hz).\n2. Disconnect the USB-C dock power cable for 30 seconds to discharge capacitors, then reconnect.\n3. Ensure display cables (HDMI / DisplayPort) are plugged directly into the dock without daisy-chained USB dongles.\n4. Check Device Manager for any yellow warning icons under Display Adapters.'
  },
  {
    id: 'kb-5',
    category: 'Billing',
    title: 'Software License & Tool Access Request Procedure',
    icon: '💳',
    summary: 'How to get licenses approved for Tableau, Figma, JetBrains, and GitHub Copilot.',
    content: '1. Open internal portal at workday.company.com/software-requests.\n2. Select your required software tier and enter your manager’s approval email.\n3. Once your manager approves, the IT license provisioning engine assigns the seat within 2 business hours.\n4. You will receive an activation email directly from the vendor.'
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
    tags: ['#Network', '#VPN'],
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
      { sender: 'Rafiq Ahmed (DevOps & IT)', role: 'admin', text: 'Checking firewall session timeout settings now.', time: '2026-11-09 11:15', isPrivate: false },
      { sender: 'Rafiq Ahmed (DevOps & IT)', role: 'admin', text: 'Internal Staff Note: Gateway session timeout extended from 300s to 1800s. Monitoring logs.', time: '2026-11-09 11:20', isPrivate: true }
    ],
    feedback: null,
    auditTrail: [
      { action: 'Ticket Created', by: 'Alex Rivera', role: 'member', time: '2026-11-08 09:30', detail: 'Initial issue reported: VPN dropping every 10 minutes.' },
      { action: 'Technician Assigned', by: 'System Engine', role: 'admin', time: '2026-11-08 09:31', detail: 'Auto-assigned to Rafiq Ahmed (DevOps & IT).' },
      { action: 'Status Updated', by: 'Rafiq Ahmed', role: 'admin', time: '2026-11-09 11:15', detail: 'Moved to In Progress. Note: Investigating VPN gateway timeout logs.' },
      { action: 'Admin Reply', by: 'Rafiq Ahmed', role: 'admin', time: '2026-11-09 11:15', detail: 'Checking firewall session timeout settings now.' },
      { action: 'Internal Note Added', by: 'Rafiq Ahmed', role: 'admin', time: '2026-11-09 11:20', isPrivate: true, detail: '🔒 [Private Note]: Gateway session timeout extended from 300s to 1800s.' }
    ]
  },
  {
    id: 'TCK-1002',
    title: 'Request access to Financial Reporting Tool',
    category: 'Account & Access',
    tags: ['#Account', '#Tableau'],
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
    tags: ['#Hardware', '#Monitor'],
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
      { sender: 'Rafiq Ahmed (DevOps & IT)', role: 'admin', text: 'Cable swapped and driver updated. Please verify over the next 48 hours.', time: '2026-11-09 09:45', isPrivate: false }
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
    tags: ['#Software', '#Email'],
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
  routingStrategy: 'least-workload', // 'least-workload' | 'round-robin' | 'specialization'
  emailNotifications: true,
  allowMemberRegistration: true,
  soundEnabled: true,
  autoEscalate: true,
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
    if (!localStorage.getItem(STORAGE_KEYS.ADMINS)) {
      localStorage.setItem(STORAGE_KEYS.ADMINS, JSON.stringify(DEFAULT_ADMINS));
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
      this.checkSlaEscalation();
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

  checkSlaEscalation() {
    const settings = this.getSettings();
    if (settings.autoEscalate === false) return;

    try {
      const tickets = JSON.parse(localStorage.getItem(STORAGE_KEYS.TICKETS)) || [];
      let escalatedCount = 0;

      tickets.forEach(ticket => {
        if (ticket.status === 'Pending' || ticket.status === 'In Progress') {
          const sla = this.getSlaStatus(ticket);
          if (sla && sla.isOverdue && ticket.priority !== 'Urgent') {
            const oldPriority = ticket.priority;
            ticket.priority = 'Urgent';
            if (!Array.isArray(ticket.auditTrail)) ticket.auditTrail = [];
            ticket.auditTrail.unshift({
              action: '🚨 Auto-Escalated by SLA Engine',
              by: 'System Automation',
              role: 'admin',
              time: this.formatNow(),
              detail: `SLA breach detected (${sla.label}). Priority automatically escalated from ${oldPriority} to Urgent blocker!`
            });
            escalatedCount++;

            this.addNotification({
              title: `🚨 Urgent SLA Escalation: ${ticket.id}`,
              message: `Ticket ${ticket.id} ("${ticket.title}") breached SLA and was escalated to Urgent.`,
              ticketId: ticket.id,
              targetRole: 'admin',
              targetEmail: null
            });
          }
        }
      });

      if (escalatedCount > 0) {
        localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(tickets));
        this.playSound('escalate');
      }
    } catch (e) {
      console.error('Escalation error', e);
    }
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
    const filtered = !memberEmail ? tickets : tickets.filter(t => t.memberEmail.toLowerCase() === memberEmail.toLowerCase());
    return filtered.map(t => {
      const copy = { ...t };
      if (Array.isArray(copy.comments)) {
        // Members must NOT see internal staff private notes!
        copy.comments = copy.comments.filter(c => !c.isPrivate);
      }
      if (Array.isArray(copy.auditTrail)) {
        copy.auditTrail = copy.auditTrail.filter(a => !a.isPrivate);
      }
      return copy;
    });
  },

  formatNow() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  },

  getTechnicians() {
    const admins = this.getAdmins();
    return [
      ...admins.map(a => `${a.name} (${a.role})`),
      'Admin Support Team'
    ];
  },

  getAdmins() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMINS)) || DEFAULT_ADMINS;
    } catch (e) {
      return DEFAULT_ADMINS;
    }
  },

  saveAdmins(admins) {
    localStorage.setItem(STORAGE_KEYS.ADMINS, JSON.stringify(admins));
  },

  findAdminByEmail(email) {
    if (!email) return null;
    const clean = email.trim().toLowerCase();
    return this.getAdmins().find(a => a.email.toLowerCase() === clean);
  },

  getAutoAssignee(category) {
    const settings = this.getSettings();
    if (!settings.autoAssign) {
      return {
        name: 'Unassigned',
        admin: null,
        strategy: 'Manual Routing',
        explanation: 'Auto-assignment is disabled in system settings. Ticket awaiting admin triage.'
      };
    }

    const admins = this.getAdmins();
    if (!admins.length) {
      return {
        name: 'Admin Support Team',
        admin: null,
        strategy: 'Default Team',
        explanation: 'Routed to central admin support team.'
      };
    }

    const tickets = this.getTickets();
    const strategy = settings.routingStrategy || 'least-workload';

    // 1. Least-Workload (Load Balancing): Assign to admin with lowest active workload
    if (strategy === 'least-workload') {
      const loadMap = {};
      admins.forEach(a => { loadMap[a.id] = 0; });

      tickets.forEach(t => {
        if (t.status === 'Pending' || t.status === 'In Progress') {
          const matched = admins.find(a => t.assignedTo && t.assignedTo.includes(a.name));
          if (matched) {
            loadMap[matched.id] = (loadMap[matched.id] || 0) + 1;
          }
        }
      });

      const sorted = [...admins].sort((a, b) => (loadMap[a.id] || 0) - (loadMap[b.id] || 0));
      const chosen = sorted[0];
      const count = loadMap[chosen.id] || 0;

      return {
        name: `${chosen.name} (${chosen.role})`,
        admin: chosen,
        strategy: 'Load Balancing (Least Workload)',
        explanation: `Auto-assigned via Load Balancing to ${chosen.name} (currently has lowest active load: ${count} ticket${count === 1 ? '' : 's'}).`
      };
    }

    // 2. Round-Robin: Sequential rotation across admins
    if (strategy === 'round-robin') {
      let currentIndex = parseInt(localStorage.getItem(STORAGE_KEYS.ASSIGN_INDEX) || '0', 10);
      if (isNaN(currentIndex) || currentIndex >= admins.length || currentIndex < 0) {
        currentIndex = 0;
      }
      const chosen = admins[currentIndex];
      const nextIndex = (currentIndex + 1) % admins.length;
      localStorage.setItem(STORAGE_KEYS.ASSIGN_INDEX, String(nextIndex));

      return {
        name: `${chosen.name} (${chosen.role})`,
        admin: chosen,
        strategy: 'Round-Robin Sequential',
        explanation: `Auto-assigned via Round-Robin rotation (Slot ${currentIndex + 1} of ${admins.length} to ${chosen.name}).`
      };
    }

    // 3. Category & Skill Specialization:
    if (strategy === 'specialization') {
      let chosen = admins[0];
      let reason = 'System Architecture & General Escalations';

      if (category === 'Network') {
        chosen = admins.find(a => a.specialty.includes('Network') || a.name.includes('Rafiq')) || admins[2] || admins[0];
        reason = 'DevOps & Network Infrastructure expertise';
      } else if (category === 'Hardware') {
        chosen = admins.find(a => a.specialty.includes('Hardware') || a.name.includes('Tariq')) || admins[3] || admins[0];
        reason = 'Hardware & Equipment Maintenance expertise';
      } else if (category === 'Account & Access' || category === 'Billing') {
        chosen = admins.find(a => a.specialty.includes('Billing') || a.name.includes('Deloyer')) || admins[1] || admins[0];
        reason = 'Software, Accounts & Billing Operations specialization';
      } else {
        chosen = admins.find(a => a.specialty.includes('Architecture') || a.name.includes('Hamzadul')) || admins[0];
        reason = 'System Architecture & Software Engineering expertise';
      }

      return {
        name: `${chosen.name} (${chosen.role})`,
        admin: chosen,
        strategy: `Domain Specialization (${category})`,
        explanation: `Auto-assigned via Skill Specialization to ${chosen.name} (${reason}).`
      };
    }

    const fallback = admins[0];
    return {
      name: `${fallback.name} (${fallback.role})`,
      admin: fallback,
      strategy: 'Standard Routing',
      explanation: `Auto-assigned to ${fallback.name}.`
    };
  },

  createTicket(data) {
    const tickets = this.getTickets();
    let newId;
    do {
      newId = `TCK-${Math.floor(1000 + Math.random() * 9000)}`;
    } while (tickets.some(t => t.id === newId));
    const formattedDate = this.formatNow();
    const category = data.category || 'General';
    const assignment = this.getAutoAssignee(category);
    const assignedName = typeof assignment === 'object' ? assignment.name : assignment;
    const assignAudit = typeof assignment === 'object' && assignment.explanation ? assignment.explanation : `Auto-routed to ${assignedName}.`;

    const newTicket = {
      id: newId,
      title: data.title,
      category,
      tags: Array.isArray(data.tags) && data.tags.length ? data.tags : [`#${(category || 'General').replace(/\s+/g, '')}`],
      priority: data.priority || 'Medium',
      status: 'Pending',
      description: data.description,
      memberEmail: data.memberEmail || 'alex@company.com',
      memberName: data.memberName || 'Alex Rivera',
      assignedTo: assignedName,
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
        { action: 'Technician Assigned', by: 'System Decision Engine', role: 'admin', time: formattedDate, detail: assignAudit }
      ]
    };

    tickets.unshift(newTicket);
    this.saveTickets(tickets);

    // Notify admins of new ticket
    this.addNotification({
      title: 'New Support Ticket Created',
      message: `${newTicket.memberName} submitted ${newTicket.id} ("${newTicket.title}"). ${assignAudit}`,
      ticketId: newTicket.id,
      targetRole: 'admin',
      targetEmail: assignment.admin ? assignment.admin.email : null
    });

    this.playSound('newTicket');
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
        this.playSound('resolve');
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

  addComment(ticketId, { sender, role, text, isPrivate }) {
    if (!text || !text.trim()) return null;
    const tickets = this.getTickets();
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return null;

    if (!Array.isArray(ticket.comments)) {
      ticket.comments = [];
    }
    const time = this.formatNow();
    const isStaffNote = Boolean(isPrivate);
    const commentObj = {
      sender: sender || (role === 'admin' ? 'Support Team' : 'Member'),
      role: role || 'member',
      text: text.trim(),
      time,
      isPrivate: isStaffNote
    };
    ticket.comments.push(commentObj);
    ticket.updatedAt = time;

    if (!Array.isArray(ticket.auditTrail)) ticket.auditTrail = [];
    ticket.auditTrail.unshift({
      action: isStaffNote ? 'Internal Note Added' : `${role === 'admin' ? 'Admin' : 'Member'} Replied`,
      by: commentObj.sender,
      role: commentObj.role,
      time,
      isPrivate: isStaffNote,
      detail: (isStaffNote ? '🔒 [Staff Only]: ' : '') + (commentObj.text.length > 60 ? `${commentObj.text.substring(0, 60)}...` : commentObj.text)
    });

    this.saveTickets(tickets);

    // Cross-notify only if public reply!
    if (!isStaffNote) {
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
    }

    this.playSound(isStaffNote ? 'alert' : 'newTicket');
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
      const toggleBtn = (typeof document.getElementById === 'function') ? document.getElementById('themeToggleBtn') : null;
      if (toggleBtn) {
        toggleBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
        toggleBtn.title = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
      }
    }
  },

  // Sound Engine (Web Audio API synthesis - zero external audio files needed)
  getSoundEnabled() {
    const stored = localStorage.getItem(STORAGE_KEYS.SOUND);
    if (stored !== null) return stored === 'true';
    const settings = this.getSettings();
    return settings && settings.soundEnabled !== false;
  },

  setSoundEnabled(enabled) {
    localStorage.setItem(STORAGE_KEYS.SOUND, String(Boolean(enabled)));
    const settings = this.getSettings();
    settings.soundEnabled = Boolean(enabled);
    this.saveSettings(settings);
    this.applySoundButtonState();
  },

  toggleSound() {
    const current = this.getSoundEnabled();
    this.setSoundEnabled(!current);
    if (!current) this.playSound('success');
    return !current;
  },

  applySoundButtonState() {
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
    const enabled = this.getSoundEnabled();
    const btns = document.querySelectorAll('.sound-toggle-btn');
    if (!btns || typeof btns.forEach !== 'function') return;
    btns.forEach(btn => {
      btn.textContent = enabled ? '🔊' : '🔇';
      btn.title = enabled ? 'Audio Alerts Enabled (Click to Mute)' : 'Audio Alerts Muted (Click to Enable)';
    });
  },

  playSound(type) {
    if (!this.getSoundEnabled()) return;
    try {
      if (typeof window === 'undefined') return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      if (type === 'resolve' || type === 'success') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.35);
      } else if (type === 'newTicket' || type === 'alert') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime);
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.3);
      } else if (type === 'escalate') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.setValueAtTime(330, ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.18, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.4);
      } else if (type === 'copy' || type === 'chime') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.setValueAtTime(1318.51, ctx.currentTime + 0.05);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.15);
      }
    } catch (e) {
      // Audio playback can be deferred until user interaction
    }
  },

  copyToClipboard(text) {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text);
    }
    try {
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
      return Promise.resolve();
    } catch (e) {
      return Promise.reject(e);
    }
  },

  // Canned Responses
  getCannedResponses() {
    return CANNED_RESPONSES;
  },

  // Knowledge Base
  getKnowledgeBase(query, category) {
    let list = KNOWLEDGE_BASE_ARTICLES;
    if (category && category !== 'ALL') {
      list = list.filter(a => a.category.toLowerCase() === category.toLowerCase());
    }
    if (query && query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(a =>
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    }
    return list;
  },

  // System Backup, Restore & Factory Reset
  exportBackup() {
    this.init();
    const backupData = {
      systemVersion: '2.5.0',
      version: '2.5.0',
      exportedAt: new Date().toISOString(),
      tickets: JSON.parse(localStorage.getItem(STORAGE_KEYS.TICKETS) || '[]'),
      members: JSON.parse(localStorage.getItem(STORAGE_KEYS.MEMBERS) || '[]'),
      admins: JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMINS) || '[]'),
      settings: JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}'),
      notifications: JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS) || '[]')
    };
    return JSON.stringify(backupData, null, 2);
  },

  importBackup(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (!data || !Array.isArray(data.tickets)) {
        throw new Error('Invalid backup schema: missing tickets array.');
      }
      if (Array.isArray(data.tickets)) localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(data.tickets));
      if (Array.isArray(data.members)) localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(data.members));
      if (Array.isArray(data.admins)) localStorage.setItem(STORAGE_KEYS.ADMINS, JSON.stringify(data.admins));
      if (data.settings && typeof data.settings === 'object') localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(data.settings));
      if (Array.isArray(data.notifications)) localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(data.notifications));
      return { success: true, count: data.tickets.length };
    } catch (e) {
      return { success: false, error: e.message };
    }
  },

  resetToFactory() {
    localStorage.removeItem(STORAGE_KEYS.TICKETS);
    localStorage.removeItem(STORAGE_KEYS.MEMBERS);
    localStorage.removeItem(STORAGE_KEYS.ADMINS);
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS);
    localStorage.removeItem(STORAGE_KEYS.ASSIGN_INDEX);
    localStorage.removeItem(STORAGE_KEYS.SOUND);
    this.init();
    return true;
  }
};

// Initialize right away
DataStore.init();
DataStore.applyTheme();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DataStore;
}
if (typeof window !== 'undefined') {
  window.DataStore = DataStore;
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
}
DataStore.applySoundButtonState();
