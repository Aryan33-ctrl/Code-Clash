import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';

/**
 * Recursively remove MongoDB operator keys (starting with '$' or containing '.')
 * from objects/arrays to prevent NoSQL query injection.
 */
export function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeValue(val);
    }
    return clean;
  }
  return value;
}

/**
 * Express middleware that sanitizes req.body, req.query, and req.params in-place.
 */
export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const sanitizedQuery = sanitizeValue(req.query);
    for (const k of Object.keys(req.query)) {
      if (!(k in sanitizedQuery)) {
        delete req.query[k];
      } else {
        req.query[k] = sanitizedQuery[k];
      }
    }
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }
  next();
}

/**
 * Validate a Mongo ObjectId string and throw a clean 400 error if invalid.
 */
export function assertObjectId(id, label = 'ID') {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}`, 400, 'INVALID_ID');
  }
}
