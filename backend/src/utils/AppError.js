/**
 * Custom application error class.
 * Allows us to attach an HTTP status code and an optional error code
 * that the frontend can use for specific handling.
 */
class AppError extends Error {
  /**
   * @param {string} message - Human-readable error message
   * @param {number} statusCode - HTTP status code (default 500)
   * @param {string} [code] - Optional machine-readable error code
   * @param {boolean} [isOperational=true] - Whether this is an expected operational error
   */
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';

    Error.captureStackTrace(this, this.constructor);
  }
}

export default AppError;
