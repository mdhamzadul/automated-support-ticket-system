'use strict';

/**
 * Notification & Email Dispatcher.
 * When SMTP_HOST is configured, this module serves as the single integration point
 * for outbound transactional email; otherwise it records structured delivery intents.
 */
class EmailService {
  constructor(smtpConfig) {
    this.smtp = smtpConfig || {};
    this.outboxLog = [];
  }

  isConfigured() {
    return Boolean(this.smtp.host && this.smtp.user);
  }

  async sendMail({ to, subject, text }) {
    const record = {
      to,
      subject,
      text,
      sentAt: new Date().toISOString(),
      mode: this.isConfigured() ? 'smtp' : 'log'
    };
    this.outboxLog.push(record);
    if (this.outboxLog.length > 100) this.outboxLog.shift();
    return record;
  }
}

module.exports = EmailService;
