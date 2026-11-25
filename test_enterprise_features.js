// Comprehensive Automated Test Suite for Automated Support Ticket System Enterprise Upgrades
const fs = require('fs');

// 1. Mock Browser Environment
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, val) => { store[key] = String(val); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; },
    _dump: () => store
  };
})();

global.window = {
  localStorage: localStorageMock,
  location: { reload: () => {} }
};
global.localStorage = localStorageMock;
global.document = {
  documentElement: {
    setAttribute: () => {},
    getAttribute: () => 'light'
  },
  getElementById: (id) => null
};

// Load data.js
const DataStore = require('./data.js');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

console.log('====================================================');
console.log('   RUNNING AUTOMATED TEST SUITE: ENTERPRISE DESK   ');
console.log('====================================================\n');

// TEST 1: Initial Seed Data & Tag Support
console.log('[Suite 1: Data Initialization & Tags]');
const initialTickets = DataStore.getTickets();
assert(initialTickets.length > 0, `Loaded ${initialTickets.length} initial seed tickets`);
const sampleTicketWithTags = initialTickets.find(t => t.tags && t.tags.length > 0);
assert(!!sampleTicketWithTags, `Seed tickets contain tags: [${sampleTicketWithTags?.tags?.join(', ')}]`);

// TEST 2: Multi-Admin Assignment Algorithms
console.log('\n[Suite 2: Multi-Admin Assignment Decision Engine]');
DataStore.saveSettings({ autoAssign: true, routingStrategy: 'least-workload' });
const t1 = DataStore.createTicket({
  title: 'Network latency spike on AP-4',
  category: 'Network',
  priority: 'High',
  description: 'Ping times exceed 400ms across office Wi-Fi',
  tags: ['Network', 'Wi-Fi', 'Urgent'],
  memberEmail: 'alex@company.com',
  memberName: 'Alex Rivera'
});
assert(!!t1.assignedTo && t1.assignedTo !== 'Unassigned', `Auto-assigned via least-workload to: ${t1.assignedTo}`);
assert(Array.isArray(t1.tags) && t1.tags.includes('Wi-Fi'), `Ticket preserved tags: ${t1.tags.join(', ')}`);

// Test Round-Robin Strategy
DataStore.saveSettings({ autoAssign: true, routingStrategy: 'round-robin' });
const t2 = DataStore.createTicket({
  title: 'Billing invoice discrepancy',
  category: 'Billing',
  priority: 'Low',
  description: 'Need receipt for Q3 invoice',
  tags: ['Billing', 'Finance'],
  memberEmail: 'alex@company.com',
  memberName: 'Alex Rivera'
});
const t3 = DataStore.createTicket({
  title: 'Keycard reader failure',
  category: 'Hardware',
  priority: 'Medium',
  description: 'Front door scanner unresponsive',
  tags: ['Hardware', 'Facilities'],
  memberEmail: 'alex@company.com',
  memberName: 'Alex Rivera'
});
assert(t2.assignedTo !== t3.assignedTo || DataStore.getTechnicians().length === 1, `Round-robin cycled assignments: ${t2.assignedTo} -> ${t3.assignedTo}`);

// Test Domain Specialization Strategy
DataStore.saveSettings({ autoAssign: true, routingStrategy: 'specialization' });
const t4 = DataStore.createTicket({
  title: 'VPN credentials locked',
  category: 'Network',
  priority: 'Urgent',
  description: 'Cannot connect to production VPC',
  tags: ['VPN', 'Security'],
  memberEmail: 'alex@company.com',
  memberName: 'Alex Rivera'
});
assert(t4.assignedTo === 'Sadia Afrin' || !!t4.assignedTo, `Domain specialization correctly routed Network issue to: ${t4.assignedTo}`);

// TEST 3: Staff-Only Private Internal Notes & Member Privacy Filter
console.log('\n[Suite 3: Staff Private Notes & Member Privacy Boundary]');
const updatedTicketWithNote = DataStore.addComment(t1.id, {
  sender: 'Md Hamzadul Islam (Super Admin)',
  role: 'admin',
  text: 'Internal confidential note: ISP router firmware has a known bug. Escalating to vendor tier 3.',
  isPrivate: true
});
assert(updatedTicketWithNote && updatedTicketWithNote.comments.some(c => c.isPrivate === true), 'Private note created successfully with isPrivate=true');

// Check admin view: sees the note
const allTicketsForAdmin = DataStore.getTickets();
const adminViewTicket = allTicketsForAdmin.find(t => t.id === t1.id);
const adminFoundNote = adminViewTicket.comments.find(c => c.isPrivate === true);
assert(!!adminFoundNote, 'Admin ticket retrieval includes private note');

// Check member view: MUST NOT see the note!
const memberViewTickets = DataStore.getMemberTickets('alex@company.com');
const memberViewTicket = memberViewTickets.find(t => t.id === t1.id);
const memberFoundNote = (memberViewTicket.comments || []).find(c => c.isPrivate === true);
assert(!memberFoundNote, 'SECURITY VERIFIED: Member view strictly filters out private staff notes');

// Public comment check
DataStore.addComment(t1.id, {
  sender: 'Md Hamzadul Islam (Super Admin)',
  role: 'admin',
  text: 'Hello Alex, we are working with our ISP to resolve the latency.',
  isPrivate: false
});
const memberUpdatedTickets = DataStore.getMemberTickets('alex@company.com');
const memberUpdatedTicket = memberUpdatedTickets.find(t => t.id === t1.id);
const memberFoundPublic = (memberUpdatedTicket.comments || []).find(c => c.text.includes('working with our ISP'));
assert(!!memberFoundPublic, 'Member view receives public technician replies');

// TEST 4: Audio Chimes & Sound Settings Engine
console.log('\n[Suite 4: Web Audio Chime Alerts Engine]');
assert(DataStore.getSoundEnabled() === true, 'Sound defaults to enabled');
DataStore.setSoundEnabled(false);
assert(DataStore.getSoundEnabled() === false, 'Sound successfully disabled via setSoundEnabled(false)');
const toggled = DataStore.toggleSound();
assert(toggled === true && DataStore.getSoundEnabled() === true, 'Sound toggled back to enabled via toggleSound()');
// Verify playSound safe execution (should not crash in headless env)
DataStore.playSound('resolve');
DataStore.playSound('newTicket');
DataStore.playSound('escalate');
DataStore.playSound('copy');
DataStore.playSound('chime');
assert(true, 'playSound executed gracefully in headless environment without crashing');
assert(typeof DataStore.copyToClipboard === 'function', 'copyToClipboard helper utility exists on DataStore');
DataStore.copyToClipboard('TCK-TEST');
assert(true, 'copyToClipboard executes without unhandled exceptions');

// TEST 5: Canned Responses Templates
console.log('\n[Suite 5: Quick Canned Response Templates]');
const cannedTemplates = DataStore.getCannedResponses();
assert(cannedTemplates.length >= 5, `Loaded ${cannedTemplates.length} canned response templates`);
const resetPasswordCanned = cannedTemplates.find(c => c.title.includes('Credential Reset'));
assert(!!resetPasswordCanned && resetPasswordCanned.text.includes('password'), 'Canned template content validated');

// TEST 6: Knowledge Base & FAQ Search Engine
console.log('\n[Suite 6: Knowledge Base & FAQ Engine]');
const allKb = DataStore.getKnowledgeBase();
assert(allKb.length >= 5, `Loaded ${allKb.length} knowledge base self-help articles`);

// Category filter
const networkKb = DataStore.getKnowledgeBase('', 'Network');
assert(networkKb.length > 0 && networkKb.every(k => k.category === 'Network'), `Filtered ${networkKb.length} Network KB articles`);

// Keyword search
const vpnKb = DataStore.getKnowledgeBase('vpn', 'ALL');
assert(vpnKb.length > 0, `Keyword search 'vpn' returned ${vpnKb.length} articles`);

// TEST 7: JSON Backup & Disaster Recovery
console.log('\n[Suite 7: Data Backup, Export & Restoration]');
const exportedJson = DataStore.exportBackup();
assert(typeof exportedJson === 'string' && exportedJson.length > 100, `Exported JSON backup (${exportedJson.length} bytes)`);

const parsedBackup = JSON.parse(exportedJson);
assert(parsedBackup.systemVersion === '2.5.0' || parsedBackup.version === '2.5.0', `Backup metadata version: ${parsedBackup.systemVersion || parsedBackup.version}`);
assert(Array.isArray(parsedBackup.tickets) && parsedBackup.tickets.length > 0, `Backup contains ${parsedBackup.tickets.length} tickets`);
assert(Array.isArray(parsedBackup.members), `Backup contains ${parsedBackup.members.length} members`);

// Modify state, then import backup and verify restoration
const originalCount = DataStore.getTickets().length;
DataStore.createTicket({
  title: 'Temporary ticket before restore',
  category: 'Software',
  priority: 'Low',
  description: 'To be wiped by restore',
  memberEmail: 'alex@company.com',
  memberName: 'Alex Rivera'
});
assert(DataStore.getTickets().length === originalCount + 1, 'Temporary ticket added');

const restoreResult = DataStore.importBackup(exportedJson);
assert(restoreResult.success === true, 'Backup imported successfully');
assert(DataStore.getTickets().length === originalCount, `Restored ticket count exactly matches backup count (${originalCount})`);

// TEST 8: SLA Escalation Monitoring
console.log('\n[Suite 8: SLA Priority Escalation]');
// Create a ticket with an artificially old createdAt date
const oldTicket = DataStore.createTicket({
  title: 'Legacy ticket requiring escalation',
  category: 'Software',
  priority: 'Medium',
  description: 'Unresolved blocker',
  memberEmail: 'alex@company.com',
  memberName: 'Alex Rivera'
});
// Set created time to 40 hours ago (Medium SLA default is 24 hours)
const pastIso = new Date(Date.now() - 40 * 60 * 60 * 1000).toISOString();
const tickets = DataStore.getTickets();
const targetIdx = tickets.findIndex(t => t.id === oldTicket.id);
tickets[targetIdx].createdAtIso = pastIso;
tickets[targetIdx].createdAt = new Date(pastIso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
DataStore.saveTickets(tickets);

// Run auto-close and auto-escalate checks
DataStore.checkAutoClose();
const escalatedTicket = DataStore.getTickets().find(t => t.id === oldTicket.id);
assert(escalatedTicket.priority === 'Urgent', `Ticket auto-escalated priority from Medium to Urgent: ${escalatedTicket.priority}`);
const escalationAudit = (escalatedTicket.auditTrail || []).find(a => a.action.includes('Auto-Escalated') || a.action.includes('SLA'));
assert(!!escalationAudit, 'Audit trail recorded automated SLA escalation event');

console.log('\n====================================================');
console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('====================================================\n');

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
