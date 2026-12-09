const crypto = require('crypto');

const TWO_DAYS_MS = 48 * 60 * 60 * 1000;

const SUPPORT_TECHNICIANS = [
  'Rafiq Ahmed (DevOps & IT)',
  'Tariq Hasan (Backend Engineering)',
  'Admin Support Team'
];

function formatNow(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, key] = storedHash.split(':');
  const keyBuffer = Buffer.from(key, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

function createInitialDatabase() {
  const defaultMemberPasswordHash = hashPassword('password123');
  const adminPasswordHash = hashPassword('admin123');

  return {
    authSecret: crypto.randomBytes(32).toString('hex'),
    admin: {
      email: 'admin@support.com',
      name: 'Administrator',
      role: 'admin',
      passwordHash: adminPasswordHash
    },
    settings: {
      systemName: 'Support Desk',
      supportEmail: 'support@company.com',
      autoAssign: true,
      emailNotifications: true,
      allowMemberRegistration: true,
      slaHoursHigh: 4,
      slaHoursMedium: 24,
      slaHoursLow: 48
    },
    members: [
      { id: 'MEM-001', name: 'Alex Rivera', email: 'alex@company.com', department: 'Engineering', role: 'Standard Member', status: 'Active', joinedAt: '2026-01-15', passwordHash: defaultMemberPasswordHash },
      { id: 'MEM-002', name: 'Sarah Jenkins', email: 'sarah@company.com', department: 'Finance', role: 'Standard Member', status: 'Active', joinedAt: '2026-02-02', passwordHash: defaultMemberPasswordHash },
      { id: 'MEM-003', name: 'David Chen', email: 'david@company.com', department: 'Operations', role: 'Standard Member', status: 'Active', joinedAt: '2026-02-18', passwordHash: defaultMemberPasswordHash },
      { id: 'MEM-004', name: 'Nadia Rahman', email: 'nadia@company.com', department: 'Product Design', role: 'Standard Member', status: 'Active', joinedAt: '2026-03-10', passwordHash: defaultMemberPasswordHash },
      { id: 'MEM-005', name: 'Tariq Hasan', email: 'tariq@company.com', department: 'Backend Engineering', role: 'Team Lead', status: 'Active', joinedAt: '2026-03-22', passwordHash: defaultMemberPasswordHash },
      { id: 'MEM-006', name: 'Maya Patel', email: 'maya@company.com', department: 'Human Resources', role: 'Standard Member', status: 'Active', joinedAt: '2026-04-05', passwordHash: defaultMemberPasswordHash },
      { id: 'MEM-007', name: "Liam O'Connor", email: 'liam@company.com', department: 'Sales & Growth', role: 'Standard Member', status: 'Active', joinedAt: '2026-05-12', passwordHash: defaultMemberPasswordHash },
      { id: 'MEM-008', name: 'Sofia Martinez', email: 'sofia@company.com', department: 'Customer Success', role: 'Standard Member', status: 'Active', joinedAt: '2026-06-19', passwordHash: defaultMemberPasswordHash },
      { id: 'MEM-009', name: 'Rafiq Ahmed', email: 'rafiq@company.com', department: 'DevOps & IT', role: 'Team Lead', status: 'Active', joinedAt: '2026-07-08', passwordHash: defaultMemberPasswordHash },
      { id: 'MEM-010', name: 'Chloe Bennett', email: 'chloe@company.com', department: 'Marketing', role: 'Standard Member', status: 'Active', joinedAt: '2026-08-01', passwordHash: defaultMemberPasswordHash }
    ],
    tickets: [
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
    ],
    notifications: [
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
    ]
  };
}

module.exports = {
  TWO_DAYS_MS,
  SUPPORT_TECHNICIANS,
  formatNow,
  hashPassword,
  verifyPassword,
  createInitialDatabase
};
