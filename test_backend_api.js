'use strict';

const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('./server');
const EmailService = require('./src/services/emailService');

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

async function httpReq(baseUrl, pathname, { method = 'GET', body, cookie, headers: extraHeaders = {} } = {}) {
  const headers = { ...extraHeaders };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers['Cookie'] = cookie;
  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : await res.text();
  const setCookie = res.headers.get('set-cookie');
  return { status: res.status, data, setCookie, headers: res.headers };
}

function extractSessionCookie(setCookieHeader) {
  if (!setCookieHeader) return null;
  const match = /sd_session=([^;]+)/.exec(setCookieHeader);
  return match ? `sd_session=${match[1]}` : null;
}

async function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'support-desk-test-'));
  const dbPath = path.join(tmpDir, 'test.db');
  const uploadDir = path.join(tmpDir, 'uploads');

  const app = createApp({
    host: '127.0.0.1',
    port: 0,
    nodeEnv: 'test',
    dbPath,
    uploadDir,
    sessionSecret: 'test-secret-key-12345',
    enableDemoLogin: true,
    cookieSecure: false
  });

  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  const { port } = app.server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  console.log('====================================================');
  console.log('   RUNNING FULL-STACK API, DB & SECURITY TEST SUITE ');
  console.log('====================================================\n');

  try {
    // 1. Health & Unauthenticated Guards
    console.log('[Suite 1: Health & Auth Guards]');
    const health = await httpReq(baseUrl, '/api/health');
    assert(health.status === 200 && health.data.status === 'ok', 'Health check returns 200 OK');

    const unauthMe = await httpReq(baseUrl, '/api/auth/me');
    assert(unauthMe.status === 401, 'Unauthenticated /api/auth/me returns 401');

    const unauthTickets = await httpReq(baseUrl, '/api/tickets');
    assert(unauthTickets.status === 401, 'Unauthenticated /api/tickets returns 401');

    const badLogin = await httpReq(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'hamzadul@support.com', password: 'wrongpassword' }
    });
    assert(badLogin.status === 401, 'Wrong password rejected with 401');

    // 2. Member Auth & RBAC Boundaries
    console.log('\n[Suite 2: Member Auth, RBAC & Private Note Isolation]');
    const memberLogin = await httpReq(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'alex@company.com', password: 'password123' }
    });
    const alexCookie = extractSessionCookie(memberLogin.setCookie);
    assert(memberLogin.status === 200 && Boolean(alexCookie), 'Member login succeeded and set HttpOnly session cookie');

    const forbiddenUsers = await httpReq(baseUrl, '/api/users', { cookie: alexCookie });
    assert(forbiddenUsers.status === 403, 'Member blocked from /api/users (403)');

    const forbiddenSettings = await httpReq(baseUrl, '/api/settings', {
      method: 'PUT',
      cookie: alexCookie,
      body: { systemName: 'Hacked' }
    });
    assert(forbiddenSettings.status === 403, 'Member blocked from PUT /api/settings (403)');

    const forbiddenOtherTicket = await httpReq(baseUrl, '/api/tickets/TCK-1002', { cookie: alexCookie });
    assert(forbiddenOtherTicket.status === 403, 'Member blocked from viewing another member ticket TCK-1002 (403)');

    const alexTck1001 = await httpReq(baseUrl, '/api/tickets/TCK-1001', { cookie: alexCookie });
    assert(alexTck1001.status === 200, 'Member can view own ticket TCK-1001');
    assert(!alexTck1001.data.ticket.comments.some(c => c.isPrivate), 'Member response strips private comments');
    assert(!alexTck1001.data.ticket.auditTrail.some(a => a.isPrivate), 'Member response strips private audit log entries');

    const forcedPublicComment = await httpReq(baseUrl, '/api/tickets/TCK-1001/comments', {
      method: 'POST',
      cookie: alexCookie,
      body: { text: 'Trying to spoof private flag', isPrivate: true }
    });
    const lastComment = forcedPublicComment.data.ticket.comments.at(-1);
    assert(forcedPublicComment.status === 201 && lastComment.isPrivate === false, 'Member comment cannot spoof isPrivate=true');

    // 3. Upload Validation & Ticket Creation
    console.log('\n[Suite 3: Secure Image Upload & Ticket Creation]');
    const badUpload = await httpReq(baseUrl, '/api/uploads', {
      method: 'POST',
      cookie: alexCookie,
      body: { dataUrl: 'data:image/png;base64,' + Buffer.from('not-a-real-png').toString('base64') }
    });
    assert(badUpload.status === 400, 'Fake PNG magic bytes rejected with 400');

    // Valid 1x1 PNG
    const validPngB64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const goodUpload = await httpReq(baseUrl, '/api/uploads', {
      method: 'POST',
      cookie: alexCookie,
      body: { dataUrl: `data:image/png;base64,${validPngB64}` }
    });
    assert(goodUpload.status === 201 && goodUpload.data.url.startsWith('/uploads/'), `Valid PNG uploaded to ${goodUpload.data.url}`);

    const imgUnauth = await fetch(`${baseUrl}${goodUpload.data.url}`);
    assert(imgUnauth.status === 401, 'Unauthenticated GET /uploads/* rejected with 401');

    const imgFetch = await fetch(`${baseUrl}${goodUpload.data.url}`, {
      headers: { Cookie: alexCookie }
    });
    assert(imgFetch.status === 200 && imgFetch.headers.get('content-type') === 'image/png', 'Authenticated GET /uploads/* served with image/png');

    const createdRes = await httpReq(baseUrl, '/api/tickets', {
      method: 'POST',
      cookie: alexCookie,
      body: {
        title: 'API created network ticket',
        category: 'Network',
        priority: 'High',
        description: 'Testing full-stack ticket creation and auto-assignment.',
        tags: ['Network', 'API'],
        attachmentUrl: goodUpload.data.url
      }
    });
    assert(createdRes.status === 201 && createdRes.data.ticket.id.startsWith('TCK-'), `Created ticket ${createdRes.data.ticket.id}`);
    const createdId = createdRes.data.ticket.id;

    // 4. Admin Operations, Private Notes & Routing Strategies
    console.log('\n[Suite 4: Admin Lifecycle, Private Notes & Stats]');
    const adminLogin = await httpReq(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'hamzadul@support.com', password: 'admin123' }
    });
    const adminCookie = extractSessionCookie(adminLogin.setCookie);
    assert(adminLogin.status === 200 && adminLogin.data.user.role === 'admin', 'Admin login succeeded');

    const privateNoteRes = await httpReq(baseUrl, `/api/tickets/${createdId}/comments`, {
      method: 'POST',
      cookie: adminCookie,
      body: { text: 'Confidential staff diagnostics note', isPrivate: true }
    });
    assert(privateNoteRes.status === 201 && privateNoteRes.data.ticket.comments.some(c => c.isPrivate === true), 'Admin sees private note');

    const memberCheck = await httpReq(baseUrl, `/api/tickets/${createdId}`, { cookie: alexCookie });
    assert(!memberCheck.data.ticket.comments.some(c => c.isPrivate), 'Member still cannot see admin private note');

    const resolveRes = await httpReq(baseUrl, `/api/tickets/${createdId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { status: 'Resolved', adminNote: 'Fixed gateway route.' }
    });
    assert(resolveRes.status === 200 && resolveRes.data.ticket.status === 'Resolved' && Boolean(resolveRes.data.ticket.autoCloseAt), 'Admin resolved ticket and started 48h auto-close timer');

    const reopenRes = await httpReq(baseUrl, `/api/tickets/${createdId}/reactivate`, {
      method: 'POST',
      cookie: alexCookie,
      body: { reason: 'Still dropping packets' }
    });
    assert(reopenRes.status === 200 && reopenRes.data.ticket.status === 'In Progress', 'Member reactivated resolved ticket within 48h window');

    await httpReq(baseUrl, `/api/tickets/${createdId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { status: 'Resolved', adminNote: 'Confirmed stable.' }
    });

    const fbRes = await httpReq(baseUrl, `/api/tickets/${createdId}/feedback`, {
      method: 'POST',
      cookie: alexCookie,
      body: { rating: 5, comment: 'Great fix!' }
    });
    assert(fbRes.status === 200 && fbRes.data.ticket.feedback.rating === 5, 'Member submitted 5-star feedback');

    const csvRes = await httpReq(baseUrl, '/api/tickets/export/csv', { cookie: adminCookie });
    assert(csvRes.status === 200 && csvRes.data.includes(createdId), 'Admin CSV export contains created ticket');

    const statsRes = await httpReq(baseUrl, '/api/stats', { cookie: adminCookie });
    assert(statsRes.status === 200 && statsRes.data.total >= 5, 'Admin stats returns aggregated counts');

    const backupRes = await httpReq(baseUrl, '/api/backup', { cookie: adminCookie });
    assert(backupRes.status === 200 && Array.isArray(backupRes.data.tickets) && backupRes.data.tickets.length >= 5, 'Admin backup returns full JSON snapshot');

    // Routing Strategies: Round-Robin & Specialization
    await httpReq(baseUrl, '/api/settings', {
      method: 'PUT',
      cookie: adminCookie,
      body: { autoAssign: true, routingStrategy: 'round-robin' }
    });
    const rr1 = await httpReq(baseUrl, '/api/tickets', {
      method: 'POST',
      cookie: alexCookie,
      body: { title: 'RR Test One', category: 'Software', priority: 'Low', description: 'Testing round robin rotation 1' }
    });
    const rr2 = await httpReq(baseUrl, '/api/tickets', {
      method: 'POST',
      cookie: alexCookie,
      body: { title: 'RR Test Two', category: 'Software', priority: 'Low', description: 'Testing round robin rotation 2' }
    });
    assert(rr1.data.ticket.assignedToId !== rr2.data.ticket.assignedToId, 'Round-robin rotates assignment across engineers');

    await httpReq(baseUrl, '/api/settings', {
      method: 'PUT',
      cookie: adminCookie,
      body: { autoAssign: true, routingStrategy: 'specialization' }
    });
    const specNet = await httpReq(baseUrl, '/api/tickets', {
      method: 'POST',
      cookie: alexCookie,
      body: { title: 'Specialization Network Test', category: 'Network', priority: 'High', description: 'Testing network specialist routing' }
    });
    assert(specNet.data.ticket.assignedTo.includes('Rafiq Ahmed'), `Specialization routed Network to Rafiq Ahmed (${specNet.data.ticket.assignedTo})`);

    // Static pages & Security Headers + KB / Smart Suggestions
    const homePage = await fetch(`${baseUrl}/`);
    assert(
      homePage.status === 200 &&
      homePage.headers.get('x-content-type-options') === 'nosniff' &&
      homePage.headers.get('x-frame-options') === 'DENY',
      'Static pages served with nosniff and X-Frame-Options: DENY headers'
    );
    const chartBundle = await fetch(`${baseUrl}/vendor/chart.umd.min.js`);
    assert(chartBundle.status === 200 && (chartBundle.headers.get('content-type') || '').includes('javascript'), 'Self-hosted Chart.js bundle served with 200');
    const kbRes = await httpReq(baseUrl, '/api/kb?q=vpn', { cookie: alexCookie });
    assert(kbRes.status === 200 && kbRes.data.items.length >= 1, 'KB search endpoint returns matching articles');
    const sugRes = await httpReq(baseUrl, '/api/smart-suggestions?q=vpn', { cookie: alexCookie });
    assert(sugRes.status === 200 && sugRes.data.items.length >= 1, 'Smart suggestions endpoint returns matching tips');

    // 5. Server-Side SLA Escalation & 48h Auto-Close Worker
    console.log('\n[Suite 5: Background SLA & 48h Auto-Close Worker]');
    const oldIso = new Date(Date.now() - 40 * 60 * 60 * 1000).toISOString();
    app.db.prepare("UPDATE tickets SET status = 'Pending', priority = 'Medium', created_at_iso = ? WHERE ticket_id = ?")
      .run(oldIso, createdId);
    const expiredIso = new Date(Date.now() - 1000).toISOString();
    app.db.prepare("UPDATE tickets SET status = 'Resolved', auto_close_at = ? WHERE ticket_id = 'TCK-1003'")
      .run(expiredIso);

    const changed = app.ticketService.runMaintenanceCycle();
    assert(changed >= 2, `Maintenance worker processed ${changed} ticket updates`);

    const escalatedCheck = await httpReq(baseUrl, `/api/tickets/${createdId}`, { cookie: adminCookie });
    assert(escalatedCheck.data.ticket.priority === 'Urgent', 'SLA worker auto-escalated overdue ticket to Urgent');

    const closedCheck = await httpReq(baseUrl, '/api/tickets/TCK-1003', { cookie: adminCookie });
    assert(closedCheck.data.ticket.status === 'Closed' && closedCheck.data.ticket.autoClosed === true, 'Worker auto-closed expired 48h resolved ticket');

    // 6. Registration, Password Reset & Logout
    console.log('\n[Suite 6: Registration, Password Reset & Logout]');
    const regRes = await httpReq(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Ayesha Khan',
        email: 'ayesha@company.com',
        department: 'QA',
        password: 'strongpassword123'
      }
    });
    assert(regRes.status === 201 && regRes.data.user.email === 'ayesha@company.com', 'New member self-registered');

    const forgotRes = await httpReq(baseUrl, '/api/auth/forgot-password', {
      method: 'POST',
      body: { email: 'ayesha@company.com' }
    });
    assert(forgotRes.status === 200 && Boolean(forgotRes.data.devResetToken), 'Forgot password issued reset token');

    const resetRes = await httpReq(baseUrl, '/api/auth/reset-password', {
      method: 'POST',
      body: { token: forgotRes.data.devResetToken, newPassword: 'newpassword456' }
    });
    assert(resetRes.status === 200, 'Password reset succeeded');

    const newLoginRes = await httpReq(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'ayesha@company.com', password: 'newpassword456' }
    });
    assert(newLoginRes.status === 200, 'Logged in with updated password');

    await httpReq(baseUrl, '/api/auth/logout', { method: 'POST', cookie: alexCookie });
    const afterLogout = await httpReq(baseUrl, '/api/auth/me', { cookie: alexCookie });
    assert(afterLogout.status === 401, 'Session invalidated after logout (401)');

    // 7. Production Hardening: CSRF, Change Password, User Deactivation, Orphan Upload Cleanup, Prod Seeding & SMTP
    console.log('\n[Suite 7: Production Hardening (CSRF, User Lifecycle, Cleanup, Prod Seed & SMTP)]');
    const csrfBlocked = await httpReq(baseUrl, '/api/tickets', {
      method: 'POST',
      cookie: adminCookie,
      headers: { Origin: 'https://attacker.example.com' },
      body: { title: 'CSRF test', category: 'Software', priority: 'Low', description: 'Should fail' }
    });
    assert(csrfBlocked.status === 403, 'Cross-origin POST rejected with 403 (CSRF protection)');

    // Change password
    const chgRes = await httpReq(baseUrl, '/api/auth/change-password', {
      method: 'POST',
      cookie: extractSessionCookie(newLoginRes.setCookie),
      body: { currentPassword: 'newpassword456', newPassword: 'finalpassword789' }
    });
    assert(chgRes.status === 200, 'Authenticated user changed password');
    const oldPwLogin = await httpReq(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'ayesha@company.com', password: 'newpassword456' }
    });
    assert(oldPwLogin.status === 401, 'Old password rejected after change-password');
    const newPwLogin = await httpReq(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'ayesha@company.com', password: 'finalpassword789' }
    });
    const ayeshaCookie = extractSessionCookie(newPwLogin.setCookie);
    assert(newPwLogin.status === 200 && Boolean(ayeshaCookie), 'Login with new password succeeded');

    // User deactivation revokes session immediately
    const ayeshaUserId = newPwLogin.data.user.userId;
    const deactRes = await httpReq(baseUrl, `/api/users/${ayeshaUserId}/status`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { status: 'Inactive' }
    });
    assert(deactRes.status === 200 && deactRes.data.user.status === 'Inactive', 'Admin deactivated member account');
    const ayeshaAfterDeact = await httpReq(baseUrl, '/api/auth/me', { cookie: ayeshaCookie });
    assert(ayeshaAfterDeact.status === 401, 'Deactivated user session immediately revoked (401)');
    const selfDeact = await httpReq(baseUrl, `/api/users/${adminLogin.data.user.userId}/status`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { status: 'Inactive' }
    });
    assert(selfDeact.status === 400, 'Admin prevented from deactivating own active account');

    // Deleting ticket removes uploaded image file from disk
    const uploadedFilename = goodUpload.data.url.slice('/uploads/'.length);
    const uploadedDiskPath = path.join(uploadDir, uploadedFilename);
    assert(fs.existsSync(uploadedDiskPath), 'Uploaded screenshot exists on disk before ticket deletion');
    const delRes = await httpReq(baseUrl, `/api/tickets/${createdId}`, {
      method: 'DELETE',
      cookie: adminCookie
    });
    assert(delRes.status === 200 && !fs.existsSync(uploadedDiskPath), 'Deleting ticket removes orphan attachment file from disk');

    // Production seeding check (seedDemoData=false)
    const prodTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'support-desk-prod-'));
    const prodApp = createApp({
      host: '127.0.0.1',
      port: 0,
      nodeEnv: 'production',
      seedDemoData: false,
      enableDemoLogin: false,
      cookieSecure: false,
      adminSeed: { name: 'Prod Owner', email: 'owner@prod.io', password: 'ProdStrongPassword!99' },
      dbPath: path.join(prodTmpDir, 'prod.db'),
      uploadDir: path.join(prodTmpDir, 'uploads'),
      sessionSecret: 'prod-secret-at-least-32-chars-long-xyz'
    });
    await new Promise(resolve => prodApp.server.listen(0, '127.0.0.1', resolve));
    const prodUrl = `http://127.0.0.1:${prodApp.server.address().port}`;
    try {
      const demoAttempt = await httpReq(prodUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'alex@company.com', password: 'password123' }
      });
      assert(demoAttempt.status === 401, 'Production DB does NOT seed default demo accounts');
      const prodAdminLogin = await httpReq(prodUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'owner@prod.io', password: 'ProdStrongPassword!99' }
      });
      assert(prodAdminLogin.status === 200 && prodAdminLogin.data.user.role === 'admin', 'Production bootstrap Super Admin login succeeded');
      const prodBoot = await httpReq(prodUrl, '/api/bootstrap');
      assert(prodBoot.data.enableDemoLogin === false && !prodBoot.data.demoAdmins, 'Production bootstrap hides demo accounts');
    } finally {
      await prodApp.close();
      fs.rmSync(prodTmpDir, { recursive: true, force: true });
    }

    // Real SMTP client delivery test against local mock SMTP socket server
    let smtpReceived = '';
    const smtpServer = net.createServer((socket) => {
      socket.write('220 mock.smtp.local ESMTP Ready\r\n');
      let inData = false;
      let buf = '';
      socket.on('data', (chunk) => {
        buf += chunk.toString('utf8');
        while (buf.includes('\r\n')) {
          const idx = buf.indexOf('\r\n');
          const line = buf.slice(0, idx);
          buf = buf.slice(idx + 2);
          if (inData) {
            if (line === '.') {
              inData = false;
              socket.write('250 2.0.0 OK queued\r\n');
            } else {
              smtpReceived += line + '\n';
            }
          } else if (/^EHLO/i.test(line)) {
            socket.write('250-mock.smtp.local\r\n250 AUTH PLAIN\r\n');
          } else if (/^AUTH PLAIN/i.test(line)) {
            socket.write('235 2.7.0 Authentication successful\r\n');
          } else if (/^(MAIL FROM|RCPT TO)/i.test(line)) {
            socket.write('250 2.1.0 OK\r\n');
          } else if (/^DATA/i.test(line)) {
            inData = true;
            socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
          } else if (/^QUIT/i.test(line)) {
            socket.write('221 Bye\r\n');
            socket.end();
          }
        }
      });
    });
    await new Promise(resolve => smtpServer.listen(0, '127.0.0.1', resolve));
    const smtpPort = smtpServer.address().port;
    try {
      const mailer = new EmailService({
        host: '127.0.0.1',
        port: smtpPort,
        secure: false,
        user: 'bot',
        pass: 'secret',
        from: 'noreply@prod.io'
      });
      const mailRes = await mailer.sendMail({
        to: 'user@prod.io',
        subject: 'Ticket Resolved',
        text: 'Your issue TCK-1005 is resolved.'
      });
      assert(mailRes.delivered === true && smtpReceived.includes('Subject: Ticket Resolved'), 'Real SMTP transport delivered email over socket');
    } finally {
      await new Promise(resolve => smtpServer.close(resolve));
    }

    // Suite 8: Field Support Features (Location, Asset Tag, Walk-in Call Ticket, Instant Close & Period Stats)
    console.log('\n[Suite 8: Field Support, Walk-in Call Log, Instant Close & Period Stats]');
    const callTicketRes = await httpReq(baseUrl, '/api/tickets', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        memberEmail: 'alex@company.com',
        contactPhone: '01711000000',
        location: '3rd Floor, Room 305',
        assetTag: 'HP-LJ-305',
        title: 'Printer paper jam and offline',
        category: 'Hardware',
        priority: 'High',
        description: 'Called from Accounts desk regarding offline printer.'
      }
    });
    assert(
      callTicketRes.status === 201 &&
      callTicketRes.data.ticket.memberEmail === 'alex@company.com' &&
      callTicketRes.data.ticket.location === '3rd Floor, Room 305' &&
      callTicketRes.data.ticket.assetTag === 'HP-LJ-305' &&
      callTicketRes.data.ticket.contactPhone === '01711000000',
      'Admin logged Walk-in/Call ticket on behalf of member with location, assetTag & contactPhone'
    );

    const instantCloseRes = await httpReq(baseUrl, `/api/tickets/${callTicketRes.data.ticket.id}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: {
        status: 'Closed',
        resolutionSummary: 'Cleared jammed roller and restarted print spooler'
      }
    });
    assert(
      instantCloseRes.status === 200 &&
      instantCloseRes.data.ticket.status === 'Closed' &&
      instantCloseRes.data.ticket.resolutionSummary === 'Cleared jammed roller and restarted print spooler' &&
      Boolean(instantCloseRes.data.ticket.durationLabel) &&
      instantCloseRes.data.ticket.durationIsFinal === true,
      'Admin instantly closed ticket with resolutionSummary and final duration'
    );

    const todayStatsRes = await httpReq(baseUrl, '/api/stats?period=today', { cookie: adminCookie });
    assert(
      todayStatsRes.status === 200 &&
      todayStatsRes.data.period === 'today' &&
      todayStatsRes.data.periodCreated >= 1 &&
      todayStatsRes.data.periodResolved >= 1 &&
      typeof todayStatsRes.data.avgResolutionLabel === 'string' &&
      todayStatsRes.data.avgResolutionLabel !== '—',
      'Period stats (?period=today) returned today created, resolved, and avgResolutionLabel'
    );

    const csvFieldRes = await httpReq(baseUrl, '/api/tickets/export/csv', { cookie: adminCookie });
    assert(
      csvFieldRes.status === 200 &&
      csvFieldRes.data.includes('Resolved At,Time Taken') &&
      csvFieldRes.data.includes('3rd Floor, Room 305') &&
      csvFieldRes.data.includes('HP-LJ-305') &&
      csvFieldRes.data.includes('Cleared jammed roller and restarted print spooler'),
      'CSV export includes Location, Asset Tag, Time Taken, and Resolution Summary'
    );
  } finally {
    await app.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('\n====================================================');
  console.log(`API TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================\n');
  process.exit(failed > 0 ? 1 : 0);
}

run().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
