const { discardReqFiles } = require('../utils/uploads');

function formatValidationFailure(error) {
  const issues = Array.isArray(error?.issues)
    ? error.issues
    : Array.isArray(error?.errors)
      ? error.errors
      : null;

  if (!issues) return null;

  const message = issues
    .map(issue => {
      const path = Array.isArray(issue.path) && issue.path.length > 0 ? issue.path.join('.') : '';
      return path ? `${path}: ${issue.message}` : issue.message;
    })
    .join(', ');

  return { message: message || 'Validation failed', code: 'VALIDATION_ERROR', details: issues };
}

const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (error) {
    discardReqFiles(req);
    const validationError = formatValidationFailure(error);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }
    return next(error);
  }
};

const validateQuery = (schema) => (req, res, next) => {
  try {
    req.validatedQuery = schema.parse(req.query);
    next();
  } catch (error) {
    discardReqFiles(req);
    const validationError = formatValidationFailure(error);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }
    return next(error);
  }
};

module.exports = { validate, validateQuery, formatValidationFailure };
