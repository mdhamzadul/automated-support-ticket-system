'use strict';

const net = require('node:net');
const tls = require('node:tls');

function sanitizeHeader(val) {
  return String(val || '').replace(/[\r\n]+/g, ' ').trim();
}

function readSmtpResponse(socket, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    let buffer = '';
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('SMTP response timeout'));
    }, timeoutMs);

    function onData(chunk) {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      // Multi-line SMTP response has '-' after 3-digit code; final line has space
      for (let i = 0; i < lines.length - 1; i++) {
        const line = lines[i];
        if (/^\d{3} /.test(line)) {
          cleanup();
          resolve({ code: Number.parseInt(line.slice(0, 3), 10), raw: buffer });
          return;
        }
      }
    }

    function onError(err) {
      cleanup();
      reject(err);
    }

    function cleanup() {
      clearTimeout(timer);
      socket.off('data', onData);
      socket.off('error', onError);
    }

    socket.on('data', onData);
    socket.on('error', onError);
  });
}

async function sendSmtpCommand(socket, cmd, expectedCodes) {
  socket.write(`${cmd}\r\n`);
  const resp = await readSmtpResponse(socket);
  if (!expectedCodes.includes(resp.code)) {
    throw new Error(`SMTP error on "${cmd.split(' ')[0]}": ${resp.raw.trim()}`);
  }
  return resp;
}

class EmailService {
  constructor(smtpConfig) {
    this.smtp = smtpConfig || {};
    this.outboxLog = [];
  }

  isConfigured() {
    return Boolean(this.smtp.host);
  }

  async sendViaSmtp({ to, subject, text }) {
    const host = this.smtp.host;
    const port = Number(this.smtp.port) || 587;
    const from = sanitizeHeader(this.smtp.from || this.smtp.user || 'support@company.com');
    const recipient = sanitizeHeader(to);
    const cleanSubject = sanitizeHeader(subject);

    let socket = await new Promise((resolve, reject) => {
      const s = this.smtp.secure
        ? tls.connect({ host, port, servername: host }, () => resolve(s))
        : net.connect({ host, port }, () => resolve(s));
      s.once('error', reject);
      s.setTimeout(10000, () => {
        s.destroy(new Error('SMTP connection timeout'));
      });
    });

    try {
      const greeting = await readSmtpResponse(socket);
      if (greeting.code !== 220) {
        throw new Error(`Unexpected SMTP greeting: ${greeting.raw.trim()}`);
      }

      const ehlo = await sendSmtpCommand(socket, 'EHLO supportdesk.local', [250]);

      if (!this.smtp.secure && /STARTTLS/i.test(ehlo.raw)) {
        await sendSmtpCommand(socket, 'STARTTLS', [220]);
        socket = await new Promise((resolve, reject) => {
          const tlsSocket = tls.connect({ socket, servername: host }, () => resolve(tlsSocket));
          tlsSocket.once('error', reject);
        });
        await sendSmtpCommand(socket, 'EHLO supportdesk.local', [250]);
      }

      if (this.smtp.user && this.smtp.pass) {
        const authToken = Buffer.from(`\u0000${this.smtp.user}\u0000${this.smtp.pass}`, 'utf8').toString('base64');
        await sendSmtpCommand(socket, `AUTH PLAIN ${authToken}`, [235]);
      }

      await sendSmtpCommand(socket, `MAIL FROM:<${from}>`, [250]);
      await sendSmtpCommand(socket, `RCPT TO:<${recipient}>`, [250, 251]);
      await sendSmtpCommand(socket, 'DATA', [354]);

      const body = [
        `From: Support Desk <${from}>`,
        `To: <${recipient}>`,
        `Subject: ${cleanSubject}`,
        `Date: ${new Date().toUTCString()}`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=utf-8',
        '',
        String(text || '').replace(/\r?\n\./g, '\r\n..'),
        '.'
      ].join('\r\n');

      await sendSmtpCommand(socket, body, [250]);
      await sendSmtpCommand(socket, 'QUIT', [221]).catch(() => {});
    } finally {
      try {
        socket.end();
      } catch {
        // ignore
      }
    }
  }

  async sendMail({ to, subject, text }) {
    const record = {
      to,
      subject,
      text,
      sentAt: new Date().toISOString(),
      mode: this.isConfigured() ? 'smtp' : 'log',
      delivered: false
    };

    if (this.isConfigured()) {
      await this.sendViaSmtp({ to, subject, text });
      record.delivered = true;
    }

    this.outboxLog.push(record);
    if (this.outboxLog.length > 100) this.outboxLog.shift();
    return record;
  }
}

module.exports = EmailService;
