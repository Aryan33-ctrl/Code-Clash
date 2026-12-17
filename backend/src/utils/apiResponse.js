/**
 * Consistent success response helper.
 * Matches the shape already used by health routes and error handler:
 *   { success: true, data: ... }
 *   { success: false, error: { code, message } }
 */

/**
 * Send a successful JSON response.
 * @param {import('express').Response} res
 * @param {*} data - Payload to put under `data`
 * @param {number} [statusCode=200]
 */
export function sendSuccess(res, data, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    data,
  });
}

/**
 * Send an error JSON response (prefer throwing AppError + errorHandler for most cases).
 * @param {import('express').Response} res
 * @param {string} message
 * @param {number} [statusCode=400]
 * @param {string} [code='ERROR']
 */
export function sendError(res, message, statusCode = 400, code = 'ERROR') {
  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
    },
  });
}
