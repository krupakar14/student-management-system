const ApiError = require('../utils/ApiError');

function extractDuplicateError(err) {
  const detail = `${err.constraint || ''} ${err.detail || ''} ${err.sqlMessage || ''} ${err.message || ''}`;
  if (detail.includes('uq_students_student_code') || detail.includes('student_code')) {
    return {
      message: 'A student with this Student ID already exists.',
      errors: { student_code: 'This Student ID is already registered.' },
    };
  }
  if (detail.includes('uq_students_email') || detail.includes('email')) {
    return {
      message: 'A student with this email address already exists.',
      errors: { email: 'This email address is already registered.' },
    };
  }
  return {
    message: 'A record with the provided unique details already exists.',
    errors: null,
  };
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request body.',
    });
  }

  if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062 || err.code === '23505') {
    const duplicate = extractDuplicateError(err);
    return res.status(409).json({
      success: false,
      message: duplicate.message,
      ...(duplicate.errors ? { errors: duplicate.errors } : {}),
    });
  }

  if (
    err.code === 'ER_CHECK_CONSTRAINT_VIOLATED' ||
    err.errno === 3819 ||
    err.code === '23514'
  ) {
    return res.status(400).json({
      success: false,
      message: 'Input violates database field constraints.',
    });
  }

  if (err.message && err.message.startsWith('CORS:')) {
    return res.status(403).json({
      success: false,
      message: err.message,
    });
  }

  console.error('Unhandled API Error:', err);

  return res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === 'production'
        ? 'An unexpected server error occurred.'
        : err.message || err.code || 'An unexpected server error occurred.',
  });
}

module.exports = errorHandler;
