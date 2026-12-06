'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const ROOT_DIR = path.resolve(__dirname, '..');
loadEnvFile(path.join(ROOT_DIR, '.env'));

function parseBool(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value).toLowerCase() === 'true';
}

function parseIntSafe(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const defaultSecret = crypto.randomBytes(32).toString('hex');
if (nodeEnv === 'production' && !process.env.SESSION_SECRET) {
  console.warn('[Config Warning] SESSION_SECRET is not set in production; sessions will invalidate on server restart.');
}

const config = {
  rootDir: ROOT_DIR,
  nodeEnv,
  isProd: nodeEnv === 'production',
  host: process.env.HOST || '127.0.0.1',
  port: parseIntSafe(process.env.PORT, 8080),
  sessionSecret: process.env.SESSION_SECRET || defaultSecret,
  sessionTtlMs: parseIntSafe(process.env.SESSION_TTL_HOURS, 24) * 60 * 60 * 1000,
  cookieSecure: parseBool(process.env.COOKIE_SECURE, nodeEnv === 'production'),
  enableDemoLogin: parseBool(process.env.ENABLE_DEMO_LOGIN, nodeEnv !== 'production'),
  dbPath: path.resolve(ROOT_DIR, process.env.DB_PATH || './data/support_desk.db'),
  uploadDir: path.resolve(ROOT_DIR, process.env.UPLOAD_DIR || './uploads'),
  maxUploadBytes: parseIntSafe(process.env.MAX_UPLOAD_BYTES, 2 * 1024 * 1024),
  slaCheckIntervalMs: parseIntSafe(process.env.SLA_CHECK_INTERVAL_MS, 30000),
  corsOrigin: (process.env.CORS_ORIGIN || '').trim(),
  smtp: {
    host: (process.env.SMTP_HOST || '').trim(),
    port: parseIntSafe(process.env.SMTP_PORT, 587),
    user: (process.env.SMTP_USER || '').trim(),
    pass: (process.env.SMTP_PASS || '').trim(),
    from: (process.env.SMTP_FROM || 'support@company.com').trim()
  }
};

module.exports = config;
