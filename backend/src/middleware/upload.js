const fs = require('fs');
const fsPromises = require('fs/promises');
const multer = require('multer');
const path = require('path');
const { discardUploads } = require('../utils/uploads');

const UPLOADS_ROOT = path.join(__dirname, '..', '..', 'uploads');

function createUploadError(message, code = 'INVALID_FILE_TYPE', statusCode = 400) {
  const err = new Error(message);
  err.code = code;
  err.statusCode = statusCode;
  return err;
}

const FIELD_FOLDERS = {
  logo: 'logos',
  profilePic: 'profile-pics',
  resume: 'resumes',
  qrTicket: 'event-qr',
  teamMemberPhoto: 'team-members',
  galleryImages: 'gallery',
  thumbnailImage: 'gallery',
};

const SAFE_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const MIME_TO_EXT = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const IMAGE_ONLY_FIELDS = new Set([
  'logo',
  'profilePic',
  'teamMemberPhoto',
  'coverImage',
  'paymentScreenshot',
  'galleryImage',
  'galleryImages',
  'thumbnailImage',
]);

const DOCUMENT_OR_IMAGE_FIELDS = new Set(['certificateFile', 'qrTicket', 'file', 'files']);

function isDynamicFormFileField(fieldname = '') {
  return fieldname === 'file' || fieldname === 'files' || fieldname.startsWith('file_');
}

function detectMagicMime(bytes) {
  if (!bytes || bytes.length < 4) return null;
  if (bytes.subarray(0, 5).toString('ascii') === '%PDF-') return 'application/pdf';
  if (bytes.length >= 8 && bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  const ascii6 = bytes.subarray(0, 6).toString('ascii');
  if (ascii6 === 'GIF87a' || ascii6 === 'GIF89a') return 'image/gif';
  if (
    bytes.length >= 12
    && bytes.subarray(0, 4).toString('ascii') === 'RIFF'
    && bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const sub = FIELD_FOLDERS[file.fieldname] || '';
    const dest = path.join(UPLOADS_ROOT, sub);
    try {
      fs.mkdirSync(dest, { recursive: true });
      cb(null, dest);
    } catch (err) {
      cb(err);
    }
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const safeField = (file.fieldname || 'file').replace(/[^a-zA-Z0-9_-]/g, '_');
    const canonicalExt = MIME_TO_EXT[file.mimetype] || '.bin';
    cb(null, `${safeField}-${uniqueSuffix}${canonicalExt}`);
  }
});

const fileFilter = (req, file, cb) => {
  const mime = (file.mimetype || '').toLowerCase();

  if (file.fieldname === 'resume') {
    if (mime === 'application/pdf') return cb(null, true);
    return cb(createUploadError('Only PDF files are allowed for resume uploads.'), false);
  }

  if (DOCUMENT_OR_IMAGE_FIELDS.has(file.fieldname) || isDynamicFormFileField(file.fieldname)) {
    if (mime === 'application/pdf' || SAFE_IMAGE_MIMES.has(mime)) {
      return cb(null, true);
    }
    return cb(createUploadError('Only PDF, PNG, JPEG, WebP, or GIF files are allowed for this upload.'), false);
  }

  if (IMAGE_ONLY_FIELDS.has(file.fieldname)) {
    if (SAFE_IMAGE_MIMES.has(mime)) return cb(null, true);
    return cb(createUploadError('Only PNG, JPEG, WebP, or GIF images are allowed.'), false);
  }

  return cb(createUploadError(`Unexpected upload field: ${file.fieldname}`, 'LIMIT_UNEXPECTED_FILE'), false);
};

function collectUploadedFiles(req) {
  const collected = [];
  if (req.file) collected.push(req.file);
  if (Array.isArray(req.files)) collected.push(...req.files);
  else if (req.files && typeof req.files === 'object') {
    for (const list of Object.values(req.files)) {
      if (Array.isArray(list)) collected.push(...list);
    }
  }
  return collected;
}

async function verifyUploadedFiles(req, res, next) {
  const files = collectUploadedFiles(req);
  if (!files.length) return next();

  try {
    for (const file of files) {
      const handle = await fsPromises.open(file.path, 'r');
      let header;
      try {
        const buf = Buffer.alloc(16);
        const { bytesRead } = await handle.read(buf, 0, 16, 0);
        header = buf.subarray(0, bytesRead);
      } finally {
        await handle.close();
      }

      const detected = detectMagicMime(header);
      const isResume = file.fieldname === 'resume';
      const allowPdf = isResume || DOCUMENT_OR_IMAGE_FIELDS.has(file.fieldname) || isDynamicFormFileField(file.fieldname);
      const valid = isResume
        ? detected === 'application/pdf'
        : detected && (detected === 'application/pdf' ? allowPdf : true);

      if (!valid) {
        discardUploads(files);
        return next(createUploadError('Uploaded file content does not match a permitted PNG, JPEG, WebP, GIF, or PDF format.'));
      }
    }
    return next();
  } catch (err) {
    discardUploads(files);
    return next(err);
  }
}

const multerInstance = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per file
    files: 10, // Prevent unbounded file count DoS
  },
  fileFilter,
});

const upload = {
  storage,
  limits: multerInstance.limits,
  fileFilter,
  detectMagicMime,
  verifyUploadedFiles,
  single: (field) => [multerInstance.single(field), verifyUploadedFiles],
  array: (field, maxCount) => [multerInstance.array(field, maxCount), verifyUploadedFiles],
  fields: (spec) => [multerInstance.fields(spec), verifyUploadedFiles],
  any: () => [multerInstance.any(), verifyUploadedFiles],
};

module.exports = upload;
