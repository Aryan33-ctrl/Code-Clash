import config from '../config/index.js';
import logger from '../utils/logger.js';
import AppError from '../utils/AppError.js';

/**
 * Convert unknown errors into AppError instances and send a consistent JSON response.
 * Never leaks stack traces or internal details in production.
 */
export function errorHandler(err, req, res, _next) {
  let error = err;

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    error = new AppError('Resource not found', 404, 'NOT_FOUND');
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    error = new AppError(`Duplicate value for ${field}`, 409, 'DUPLICATE_KEY');
  }

  // Mongoose validation
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    error = new AppError(messages.join('. ') || 'Validation failed', 400, 'VALIDATION_ERROR');
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = new AppError('Invalid token', 401, 'INVALID_TOKEN');
  }
  if (err.name === 'TokenExpiredError') {
    error = new AppError('Token expired', 401, 'TOKEN_EXPIRED');
  }

  // Zod validation errors (when thrown manually)
  if (err.name === 'ZodError') {
    const messages = err.errors?.map((e) => `${e.path.join('.')}: ${e.message}`) || ['Validation failed'];
    error = new AppError(messages.join('. '), 400, 'VALIDATION_ERROR');
  }

  const statusCode = error.statusCode || 500;
  const code = error.code || 'INTERNAL_ERROR';
  const message = error.isOperational ? error.message : 'Something went wrong';

  // Log the full error for debugging
  if (statusCode >= 500) {
    logger.error({
      err: {
        message: err.message,
        stack: err.stack,
        code,
      },
      path: req.path,
      method: req.method,
    }, 'Server error');
  } else {
    logger.warn({
      err: { message: err.message, code },
      path: req.path,
      method: req.method,
    }, 'Client error');
  }

  const response = {
    success: false,
    error: {
      code,
      message,
    },
  };

  // Include stack only in development
  if (config.isDevelopment && err.stack) {
    response.error.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

/**
 * Catch-all for unhandled async errors in route handlers.
 * Usage: wrapAsync(async (req, res) => { ... })
 */
export function wrapAsync(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
