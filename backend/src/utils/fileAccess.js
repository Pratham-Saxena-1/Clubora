const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const jwt = require('jsonwebtoken');

let ephemeralDevSecret = null;

function getFileSigningSecret() {
  const configured = process.env.FILE_SIGNING_SECRET || process.env.JWT_ACCESS_SECRET;
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_ACCESS_SECRET or FILE_SIGNING_SECRET must be set in production');
  }
  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
}

const PRIVATE_PREFIXES = [
  '/uploads/resumes/',
  '/uploads/event-qr/',
  '/uploads/paymentScreenshot-',
  '/uploads/file_',
  '/uploads/file-',
  '/uploads/files-',
];

function isPrivateUploadPath(urlPath) {
  if (typeof urlPath !== 'string') return false;
  const clean = urlPath.split('?')[0];
  return PRIVATE_PREFIXES.some(prefix => clean.startsWith(prefix));
}

function signUploadUrl(urlPath, ttlMs = 4 * 60 * 60 * 1000) {
  if (!isPrivateUploadPath(urlPath)) return urlPath;
  const clean = urlPath.split('?')[0];
  const exp = Date.now() + ttlMs;
  const sig = crypto
    .createHmac('sha256', getFileSigningSecret())
    .update(`${clean}:${exp}`)
    .digest('hex');
  return `${clean}?exp=${exp}&sig=${sig}`;
}

function verifyUploadSignature(urlPath, exp, sig) {
  if (!urlPath || !exp || !sig) return false;
  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || Date.now() > expNum) return false;
  const expected = crypto
    .createHmac('sha256', getFileSigningSecret())
    .update(`${urlPath}:${expNum}`)
    .digest('hex');
  const sigBuf = Buffer.from(String(sig), 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

function isPlainObject(value) {
  if (!value || typeof value !== 'object') return false;
  if (value instanceof Date || value instanceof RegExp || Buffer.isBuffer(value)) return false;
  if (value._bsontype === 'ObjectId') return false;
  return Object.getPrototypeOf(value) === Object.prototype || typeof value.toObject === 'function';
}

function signResponseUploads(value) {
  if (typeof value === 'string') {
    return isPrivateUploadPath(value) ? signUploadUrl(value) : value;
  }
  if (Array.isArray(value)) {
    return value.map(item => signResponseUploads(item));
  }
  if (isPlainObject(value)) {
    const plain = typeof value.toObject === 'function' ? value.toObject() : value;
    const out = {};
    for (const [k, v] of Object.entries(plain)) {
      out[k] = signResponseUploads(v);
    }
    return out;
  }
  return value;
}

function uploadsAccessMiddleware(req, res, next) {
  const fullPath = `/uploads${req.path}`;
  const ext = path.extname(req.path || '').toLowerCase();

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; img-src 'self'; object-src 'self'; style-src 'none'; script-src 'none'"
  );

  // Force download if any active/scriptable file extension exists on disk
  if (['.html', '.htm', '.svg', '.js', '.mjs', '.xml', '.xhtml'].includes(ext)) {
    res.setHeader('Content-Disposition', 'attachment');
  }

  if (!isPrivateUploadPath(fullPath)) {
    return next();
  }

  if (verifyUploadSignature(fullPath, req.query.exp, req.query.sig)) {
    return next();
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ') && process.env.JWT_ACCESS_SECRET) {
    try {
      jwt.verify(authHeader.split(' ')[1], process.env.JWT_ACCESS_SECRET);
      return next();
    } catch {
      // Invalid bearer token
    }
  }

  return res.status(401).json({
    error: { code: 'UNAUTHORIZED', message: 'Authentication required to access private file.' }
  });
}

module.exports = {
  isPrivateUploadPath,
  signUploadUrl,
  verifyUploadSignature,
  signResponseUploads,
  uploadsAccessMiddleware,
};
