const fs = require('fs');
const multer = require('multer');
const path = require('path');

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
  certificateFile: 'certificates',
  teamMemberPhoto: 'team-members',
  galleryImage: 'gallery',
  galleryImages: 'gallery',
  thumbnailImage: 'gallery',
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
    cb(null, safeField + '-' + uniqueSuffix + path.extname(file.originalname || ''));
  }
});

const fileFilter = (req, file, cb) => {
  const mime = file.mimetype || '';

  if (file.fieldname === 'resume') {
    if (mime === 'application/pdf') return cb(null, true);
    return cb(createUploadError('Only PDF files are allowed for resume uploads.'), false);
  }

  if (DOCUMENT_OR_IMAGE_FIELDS.has(file.fieldname) || isDynamicFormFileField(file.fieldname)) {
    if (mime === 'application/pdf' || mime.startsWith('image/')) {
      return cb(null, true);
    }
    return cb(createUploadError('Only PDF or image files are allowed for this upload.'), false);
  }

  if (IMAGE_ONLY_FIELDS.has(file.fieldname)) {
    if (mime.startsWith('image/')) return cb(null, true);
    return cb(createUploadError('Only image files are allowed for this upload.'), false);
  }

  return cb(createUploadError(`Unexpected upload field: ${file.fieldname}`, 'LIMIT_UNEXPECTED_FILE'), false);
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter,
});

module.exports = upload;
