'use strict';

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

const CANNED_RESPONSES = [
  { id: 'cr1', title: '🔑 Credential Reset Link', text: 'We have dispatched a secure password and credential reset link to your registered email address. Please follow the link within 24 hours to regain access.' },
  { id: 'cr2', title: '🔄 Restart Workstation & Router', text: 'Please restart your workstation and power-cycle your network equipment (router/modem). Test connectivity again after 2 minutes.' },
  { id: 'cr3', title: '📦 Hardware Replacement Approved', text: 'Your hardware replacement request has been approved by IT Management. The replacement equipment is being prepared for dispatch.' },
  { id: 'cr4', title: '⚡ Senior Engineering Escalation', text: 'We have escalated this issue to our senior infrastructure specialists for deep diagnostics. You will receive an update within 2 hours.' },
  { id: 'cr5', title: '✅ Resolved & 48h Window', text: 'This issue has been addressed and marked as Resolved. You have a 48-hour verification window to reopen if the problem resurfaces.' },
  { id: 'cr6', title: '📸 Screenshot & Details Request', text: 'To help us troubleshoot effectively, could you please provide a screenshot of the error message along with the exact steps to reproduce it?' }
];

const KNOWLEDGE_BASE_ARTICLES = [
  {
    id: 'kb-1',
    category: 'Network',
    title: 'VPN Connecting / Intermittent Disconnection Fix',
    icon: '🌐',
    summary: 'Fix frequent disconnects, authentication timeouts, and DNS gateway errors on corporate VPN.',
    content: '1. Open Command Prompt as Administrator and run `ipconfig /flushdns` followed by `ipconfig /renew`.\n2. In Windows Network Connections, right click your Wi-Fi/Ethernet adapter, select Properties, and uncheck "Internet Protocol Version 6 (IPv6)".\n3. Log into auth.company.com to ensure your corporate SSO token has not expired.\n4. If using home Wi-Fi, ensure UDP port 500 and port 4500 are not blocked by router firewall.',
    tags: ['VPN', 'Network', 'DNS']
  },
  {
    id: 'kb-2',
    category: 'Software',
    title: 'Outlook Email Search & Indexing Repair',
    icon: '✉️',
    summary: 'Restore missing search results, search catalog freeze, and mailbox synchronization.',
    content: '1. In Outlook, navigate to File > Options > Search.\n2. Click "Indexing Options" then click "Advanced".\n3. Under Troubleshooting, click "Rebuild" to regenerate the Windows Search catalog (takes 10-15 mins).\n4. Restart Outlook once indexing status indicates complete.',
    tags: ['Outlook', 'Email']
  },
  {
    id: 'kb-3',
    category: 'Security',
    title: 'Self-Service Password & 2FA Recovery',
    icon: '🔑',
    summary: 'Unlock your company account and reset password without waiting for admin approval.',
    content: '1. Visit identity.company.com/recovery on any mobile or desktop browser.\n2. Enter your work email and verify your identity using Microsoft/Google Authenticator OTP or backup SMS code.\n3. Create a new strong password (at least 12 characters, including uppercase, lowercase, numbers, and symbols).\n4. After saving, re-authenticate on all local corporate apps.',
    tags: ['Password', '2FA', 'Security']
  },
  {
    id: 'kb-4',
    category: 'Hardware',
    title: 'Dual Monitor & USB-C Dock Troubleshooting',
    icon: '🖥️',
    summary: 'Solve external display flickering, black screen on docking station, and resolution issues.',
    content: '1. In Windows Settings > System > Display > Advanced Display, confirm the refresh rate is set to 60Hz (not 30Hz or 59.9Hz).\n2. Disconnect the USB-C dock power cable for 30 seconds to discharge capacitors, then reconnect.\n3. Ensure display cables (HDMI / DisplayPort) are plugged directly into the dock without daisy-chained USB dongles.\n4. Check Device Manager for any yellow warning icons under Display Adapters.',
    tags: ['Monitor', 'Dock', 'Hardware']
  },
  {
    id: 'kb-5',
    category: 'General',
    title: 'Software License & Tool Access Request Procedure',
    icon: '💳',
    summary: 'How to get licenses approved for Tableau, Figma, JetBrains, and GitHub Copilot.',
    content: '1. Open internal portal at workday.company.com/software-requests.\n2. Select your required software tier and enter your manager’s approval email.\n3. Once your manager approves, the IT license provisioning engine assigns the seat within 2 business hours.\n4. You will receive an activation email directly from the vendor.',
    tags: ['Access', 'License', 'Billing']
  }
];

function getSmartSuggestions(query) {
  if (!query || query.trim().length < 3) return [];
  const q = query.toLowerCase();
  return SMART_SOLUTIONS.filter(sol => sol.keywords.some(k => q.includes(k)));
}

function getKnowledgeBase(query, category) {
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
}

module.exports = {
  SMART_SOLUTIONS,
  CANNED_RESPONSES,
  KNOWLEDGE_BASE_ARTICLES,
  getSmartSuggestions,
  getKnowledgeBase
};
