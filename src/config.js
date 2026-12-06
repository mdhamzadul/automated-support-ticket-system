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
const isProd = nodeEnv === 'production';
const dbPath = path.resolve(ROOT_DIR, process.env.DB_PATH || './data/support_desk.db');

function resolveSessionSecret() {
  const configured = (process.env.SESSION_SECRET || '').trim();
  const weakPlaceholders = new Set([
    '',
    'change-this-to-a-long-random-secret-in-production',
    'secret',
    'changeme'
  ]);
  if (configured && !weakPlaceholders.has(configured) && configured.length >= 24) {
    return configured;
  }
  if (isProd) {
    console.warn('[Config Warning] Strong SESSION_SECRET (>=24 chars) is recommended in production.');
  }
  // Persist a generated secret next to the DB so restarts do not invalidate all active sessions
  if (dbPath !== ':memory:') {
    const secretFile = path.join(path.dirname(dbPath), '.session_secret');
    try {
      if (fs.existsSync(secretFile)) {
        const saved = fs.readFileSync(secretFile, 'utf8').trim();
        if (saved.length >= 32) return saved;
      }
      fs.mkdirSync(path.dirname(secretFile), { recursive: true });
      const generated = crypto.randomBytes(32).toString('hex');
      fs.writeFileSync(secretFile, generated, { mode: 0o600 });
      return generated;
    } catch {
      // fall back to ephemeral secret
    }
  }
  return crypto.randomBytes(32).toString('hex');
}

const config = {
  rootDir: ROOT_DIR,
  nodeEnv,
  isProd,
  host: process.env.HOST || (isProd ? '0.0.0.0' : '127.0.0.1'),
  port: parseIntSafe(process.env.PORT, 8080),
  sessionSecret: resolveSessionSecret(),
  sessionTtlMs: parseIntSafe(process.env.SESSION_TTL_HOURS, 24) * 60 * 60 * 1000,
  cookieSecure: parseBool(process.env.COOKIE_SECURE, isProd),
  enableDemoLogin: parseBool(process.env.ENABLE_DEMO_LOGIN, !isProd),
  seedDemoData: parseBool(process.env.SEED_DEMO_DATA, !isProd),
  adminSeed: {
    name: (process.env.ADMIN_NAME || 'System Administrator').trim(),
    email: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || ''
  },
  dbPath,
  uploadDir: path.resolve(ROOT_DIR, process.env.UPLOAD_DIR || './uploads'),
  maxUploadBytes: parseIntSafe(process.env.MAX_UPLOAD_BYTES, 2 * 1024 * 1024),
  slaCheckIntervalMs: parseIntSafe(process.env.SLA_CHECK_INTERVAL_MS, 30000),
  corsOrigin: (process.env.CORS_ORIGIN || '').trim(),
  trustProxy: parseBool(process.env.TRUST_PROXY, false),
  smtp: {
    host: (process.env.SMTP_HOST || '').trim(),
    port: parseIntSafe(process.env.SMTP_PORT, 587),
    secure: parseBool(process.env.SMTP_SECURE, false),
    user: (process.env.SMTP_USER || '').trim(),
    pass: (process.env.SMTP_PASS || '').trim(),
    from: (process.env.SMTP_FROM || 'support@company.com').trim()
  }
};

module.exports = config;
