'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const SIGNATURES = [
  { ext: '.png', mime: 'image/png', match: (buf) => buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: '.jpg', mime: 'image/jpeg', match: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff },
  { ext: '.gif', mime: 'image/gif', match: (buf) => buf.length >= 6 && (buf.subarray(0, 6).toString('ascii') === 'GIF87a' || buf.subarray(0, 6).toString('ascii') === 'GIF89a') },
  { ext: '.webp', mime: 'image/webp', match: (buf) => buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP' }
];

class UploadService {
  constructor(uploadDir, maxBytes = 2 * 1024 * 1024) {
    this.uploadDir = uploadDir;
    this.maxBytes = maxBytes;
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  saveBase64Image(dataUrl) {
    const badRequest = (msg, code = 400) => {
      const err = new Error(msg);
      err.statusCode = code;
      return err;
    };

    if (!dataUrl || typeof dataUrl !== 'string') {
      throw badRequest('Missing image data.');
    }
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
    if (!match) {
      throw badRequest('Invalid image encoding. Only PNG, JPEG, GIF, and WebP images are supported.');
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0) {
      throw badRequest('Uploaded file is empty.');
    }
    if (buffer.length > this.maxBytes) {
      throw badRequest(`File size exceeds ${Math.round(this.maxBytes / (1024 * 1024))}MB limit.`, 413);
    }

    const detected = SIGNATURES.find(s => s.match(buffer));
    if (!detected) {
      throw badRequest('Unsupported image signature. Allowed formats: PNG, JPEG, GIF, WebP.');
    }

    const filename = `${crypto.randomUUID()}${detected.ext}`;
    const targetPath = path.join(this.uploadDir, filename);
    fs.writeFileSync(targetPath, buffer);
    return {
      filename,
      mime: detected.mime,
      size: buffer.length,
      url: `/uploads/${filename}`
    };
  }

  resolveSafeFile(filename) {
    if (!/^[a-zA-Z0-9_-]+\.(png|jpg|gif|webp)$/.test(filename)) {
      return null;
    }
    const fullPath = path.join(this.uploadDir, filename);
    if (!fs.existsSync(fullPath)) return null;
    const ext = path.extname(filename).toLowerCase();
    const sig = SIGNATURES.find(s => s.ext === ext);
    return { fullPath, mime: sig ? sig.mime : 'application/octet-stream' };
  }

  deleteByUrl(url) {
    if (!url || typeof url !== 'string' || !url.startsWith('/uploads/')) return false;
    const filename = url.slice('/uploads/'.length);
    const info = this.resolveSafeFile(filename);
    if (!info) return false;
    try {
      fs.unlinkSync(info.fullPath);
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = UploadService;
