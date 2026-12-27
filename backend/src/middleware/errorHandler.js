const multer = require('multer');
const { discardReqFiles } = require('../utils/uploads');

function mapMulterError(err) {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return {
      status: 400,
      message: 'File exceeds the maximum allowed size of 5 MB.',
      code: 'FILE_TOO_LARGE',
    };
  }

  if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
    const isGallery = err.field === 'galleryImages';
    return {
      status: 400,
      message: isGallery
        ? 'You can upload at most 10 gallery photos at a time (up to 5 MB each).'
        : 'Upload limit exceeded or unexpected file field. Up to 10 files (max 5 MB each) are allowed.',
      code: 'UPLOAD_LIMIT_EXCEEDED',
    };
  }

  return {
    status: 400,
    message: err.message || 'Invalid file upload request.',
    code: err.code || 'UPLOAD_ERROR',
  };
}

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  discardReqFiles(req);

  console.error(err);

  if (err instanceof multer.MulterError || err.name === 'MulterError') {
    const mapped = mapMulterError(err);
    return res.status(mapped.status).json({
      error: { message: mapped.message, code: mapped.code }
    });
  }

  if (err.code === 'INVALID_FILE_TYPE' || err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      error: { message: err.message, code: err.code }
    });
  }

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = `Resource not found with id of ${err.value}`;
    error = { message, code: 'NOT_FOUND' };
    return res.status(404).json({ error });
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const message = 'Duplicate field value entered';
    error = { message, code: 'DUPLICATE_KEY' };
    return res.status(409).json({ error });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message).join(', ');
    error = { message, code: 'VALIDATION_ERROR' };
    return res.status(400).json({ error });
  }

  const status = error.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';
  const safeMessage = isProd && status >= 500 ? 'Internal server error' : (error.message || 'Server Error');

  res.status(status).json({
    error: {
      message: safeMessage,
      code: error.code || 'SERVER_ERROR'
    }
  });
};

module.exports = errorHandler;
