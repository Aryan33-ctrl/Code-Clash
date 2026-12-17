import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import AppError from '../utils/AppError.js';
import { wrapAsync } from './errorHandler.js';
import User, { normalizeRole } from '../models/User.js';
import { AUTH_COOKIES, isAccessTokenRevoked } from '../services/auth.service.js';

/**
 * Extract Bearer token from Authorization header or access cookie.
 * @param {import('express').Request} req
 */
export function extractAccessToken(req) {
  const header = req.headers.authorization;
  if (header && /^Bearer\s+/i.test(header)) {
    return header.replace(/^Bearer\s+/i, '').trim();
  }
  if (req.cookies?.[AUTH_COOKIES.ACCESS]) {
    return req.cookies[AUTH_COOKIES.ACCESS];
  }
  return null;
}

/**
 * Validate an access token against current account and session state.
 * @param {string} token
 */
export async function authenticateAccessToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwt.accessSecret, { algorithms: ['HS256'] });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Access token expired', 401, 'TOKEN_EXPIRED');
    }
    throw new AppError('Invalid access token', 401, 'INVALID_TOKEN');
  }

  if (
    !payload ||
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    !/^[a-f\d]{24}$/i.test(payload.sub) ||
    !Number.isSafeInteger(payload.tv) ||
    payload.tv < 0 ||
    typeof payload.jti !== 'string' ||
    !payload.jti
  ) {
    throw new AppError('Invalid access token', 401, 'INVALID_TOKEN');
  }

  if (await isAccessTokenRevoked(payload.jti)) {
    throw new AppError('Session has been revoked', 401, 'TOKEN_REVOKED');
  }

  const user = await User.findById(payload.sub).select('username displayName role isActive tokenVersion');
  if (!user || !user.isActive) {
    throw new AppError('Account not found or disabled', 401, 'INVALID_TOKEN');
  }
  if ((user.tokenVersion || 0) !== payload.tv) {
    throw new AppError('Session expired — please sign in again', 401, 'TOKEN_REVOKED');
  }

  return {
    id: user._id.toString(),
    username: user.username,
    displayName: user.displayName,
    role: normalizeRole(user.role),
  };
}

/**
 * Verify access token, check revocation & current DB user state/role/tokenVersion.
 * Attaches `req.user` with { id, username, displayName, role }.
 */
export const requireAuth = wrapAsync(async (req, _res, next) => {
  const token = extractAccessToken(req);
  if (!token) {
    throw new AppError('Authentication required', 401, 'AUTH_REQUIRED');
  }

  req.user = await authenticateAccessToken(token);
  next();
});

/**
 * Optional auth — populates req.user when a valid non-revoked token is present.
 */
export const optionalAuth = wrapAsync(async (req, _res, next) => {
  const token = extractAccessToken(req);
  if (!token) {
    return next();
  }

  try {
    req.user = await authenticateAccessToken(token);
  } catch (err) {
    if (err.statusCode !== 401) throw err;
  }
  next();
});

/**
 * Require one of the specified roles (must be used after requireAuth).
 * @param {...string} roles
 */
export function requireRole(...roles) {
  const allowed = new Set(roles);
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'AUTH_REQUIRED'));
    }
    const role = normalizeRole(req.user.role);
    if (!allowed.has(role)) {
      return next(new AppError('Insufficient permissions for this resource', 403, 'FORBIDDEN'));
    }
    return next();
  };
}

/**
 * Require host or admin role.
 */
export const requireHost = requireRole('host', 'admin');

/**
 * Require admin role.
 */
export const requireAdmin = requireRole('admin');
