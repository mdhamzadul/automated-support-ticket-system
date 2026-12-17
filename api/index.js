'use strict';

const path = require('node:path');
const { createApp } = require('../server');

let cachedApp = null;

function getApp() {
  if (cachedApp) return cachedApp;

  const isVercel = Boolean(process.env.VERCEL);
  const dbPath = process.env.DB_PATH || (isVercel ? '/tmp/support_desk.db' : path.join(__dirname, '..', 'data', 'support_desk.db'));
  const uploadDir = process.env.UPLOAD_DIR || (isVercel ? '/tmp/uploads' : path.join(__dirname, '..', 'uploads'));

  cachedApp = createApp({
    dbPath,
    uploadDir,
    trustProxy: true,
    cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isVercel,
    enableDemoLogin: process.env.ENABLE_DEMO_LOGIN ? process.env.ENABLE_DEMO_LOGIN === 'true' : true,
    seedDemoData: process.env.SEED_DEMO_DATA ? process.env.SEED_DEMO_DATA === 'true' : true
  });

  return cachedApp;
}

module.exports = async (req, res) => {
  const app = getApp();
  return app.requestHandler(req, res);
};
