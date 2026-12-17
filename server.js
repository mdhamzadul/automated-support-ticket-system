'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { URL } = require('node:url');

const defaultConfig = require('./src/config');
const { initDatabase } = require('./src/db/database');
const TicketService = require('./src/services/ticketService');
const UploadService = require('./src/services/uploadService');
const SSEService = require('./src/services/sseService');
const EmailService = require('./src/services/emailService');
const SlaWorker = require('./src/jobs/slaWorker');
const { createApiHandler } = require('./src/routes/api');
const { getAuthenticatedUser } = require('./src/middleware/auth');

const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

const PUBLIC_FILES = new Set([
  '/',
  '/index.html',
  '/admin-dashboard.html',
  '/member-dashboard.html',
  '/style.css',
  '/dashboard.css',
  '/api.js',
  '/script.js',
  '/admin.js',
  '/member.js',
  '/data.js',
  '/manifest.json',
  '/sw.js',
  '/icon.svg',
  '/vendor/chart.umd.min.js'
]);

function applySecurityHeaders(res, config) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self';"
  );
  if (config.corsOrigin) {
    res.setHeader('Access-Control-Allow-Origin', config.corsOrigin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  }
}

function createApp(overrides = {}) {
  const config = { ...defaultConfig, ...overrides };
  const db = initDatabase(config.dbPath, {
    seedDemoData: config.seedDemoData,
    adminSeed: config.adminSeed
  });
  const sseService = new SSEService();
  const emailService = new EmailService(config.smtp);
  const uploadService = new UploadService(config.uploadDir, config.maxUploadBytes);
  const ticketService = new TicketService(db, sseService, emailService, uploadService);
  const slaWorker = new SlaWorker(ticketService, config.slaCheckIntervalMs);
  const handleApi = createApiHandler({
    db,
    config,
    ticketService,
    uploadService,
    sseService,
    emailService
  });

  const requestHandler = async (req, res) => {
    try {
      applySecurityHeaders(res, config);

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      let urlObj;
      try {
        urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Malformed request URL.' }));
        return;
      }
      const pathname = urlObj.pathname;

      if (pathname.startsWith('/api/')) {
        await handleApi(req, res, urlObj);
        return;
      }

      if (pathname.startsWith('/uploads/') && req.method === 'GET') {
        const user = getAuthenticatedUser(req, db, config);
        if (!user) {
          res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'Authentication required.' }));
          return;
        }
        const filename = pathname.slice('/uploads/'.length);
        const fileInfo = uploadService.resolveSafeFile(filename);
        if (!fileInfo) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
          return;
        }
        res.writeHead(200, {
          'Content-Type': fileInfo.mime,
          'Cache-Control': 'private, max-age=3600'
        });
        fs.createReadStream(fileInfo.fullPath).pipe(res);
        return;
      }

      if (req.method === 'GET' && PUBLIC_FILES.has(pathname)) {
        const relFile = pathname === '/' ? 'index.html' : pathname.slice(1);
        const fullPath = path.join(config.rootDir, relFile);
        if (!fs.existsSync(fullPath)) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
          return;
        }
        const ext = path.extname(fullPath);
        res.writeHead(200, { 'Content-Type': STATIC_MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(fullPath).pipe(res);
        return;
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
    } catch (err) {
      console.error('[HTTP Error]', err);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Internal server error.' }));
      }
    }
  };

  const server = http.createServer(requestHandler);

  server.requestTimeout = 30000;
  server.headersTimeout = 15000;
  server.keepAliveTimeout = 5000;

  return {
    server,
    requestHandler,
    db,
    config,
    ticketService,
    uploadService,
    sseService,
    slaWorker,
    close() {
      slaWorker.stop();
      sseService.closeAll();
      return new Promise((resolve) => {
        server.close(() => {
          try {
            if (config.dbPath !== ':memory:') {
              db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
            }
            db.close();
          } catch {
            // ignore
          }
          resolve();
        });
      });
    }
  };
}

if (require.main === module) {
  const app = createApp();
  app.slaWorker.start();
  app.server.listen(app.config.port, app.config.host, () => {
    console.log(`Support Desk Server running at http://${app.config.host}:${app.config.port} (${app.config.nodeEnv})`);
  });

  const shutdown = async () => {
    await app.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

let cachedVercelApp = null;
function vercelHandler(req, res) {
  if (!cachedVercelApp) {
    const isVercel = Boolean(process.env.VERCEL);
    cachedVercelApp = createApp(isVercel ? {
      dbPath: process.env.DB_PATH || '/tmp/support_desk.db',
      uploadDir: process.env.UPLOAD_DIR || '/tmp/uploads',
      trustProxy: true,
      cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : true,
      enableDemoLogin: process.env.ENABLE_DEMO_LOGIN ? process.env.ENABLE_DEMO_LOGIN === 'true' : true,
      seedDemoData: process.env.SEED_DEMO_DATA ? process.env.SEED_DEMO_DATA === 'true' : true,
      statelessSessionFallback: true
    } : {});
  }
  return cachedVercelApp.requestHandler(req, res);
}
vercelHandler.createApp = createApp;

module.exports = vercelHandler;
