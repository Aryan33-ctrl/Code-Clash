import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { getRedisClient } from '../config/redis.js';
import AppError from '../utils/AppError.js';
import User, { normalizeRole } from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import EmailVerification from '../models/EmailVerification.js';
import { sendVerificationCode } from './email.service.js';

const ACCESS_COOKIE = 'cc_access';
const REFRESH_COOKIE = 'cc_refresh';

// In-memory fallback blacklist when Redis is unavailable (e.g. unit tests)
const memoryRevokedJti = new Map();

function pruneMemoryRevoked() {
  const now = Date.now();
  for (const [jti, expMs] of memoryRevokedJti.entries()) {
    if (expMs <= now) memoryRevokedJti.delete(jti);
  }
}

/**
 * Mark an access token's jti as revoked until its natural expiration.
 */
export async function revokeAccessToken(jti, expSeconds) {
  if (!jti) return;
  const nowSec = Math.floor(Date.now() / 1000);
  const ttl = Math.max(1, (expSeconds || nowSec + 900) - nowSec);
  memoryRevokedJti.set(jti, Date.now() + ttl * 1000);
  if (memoryRevokedJti.size > 5000) pruneMemoryRevoked();

  try {
    const redis = getRedisClient();
    if (redis && redis.status === 'ready') {
      await redis.set(`cc:revoked_jti:${jti}`, '1', 'EX', ttl);
    }
  } catch {
    // Fallback to in-memory map
  }
}

/**
 * Check if an access token jti has been revoked.
 */
export async function isAccessTokenRevoked(jti) {
  if (!jti) return false;
  const memExp = memoryRevokedJti.get(jti);
  if (memExp && memExp > Date.now()) return true;

  try {
    const redis = getRedisClient();
    if (redis && redis.status === 'ready') {
      const hit = await redis.get(`cc:revoked_jti:${jti}`);
      return hit === '1';
    }
  } catch {
    // Fallback to in-memory check only
  }
  return false;
}

/**
 * Hash a refresh token before storage (never store raw tokens).
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function hashEmailCode(userId, code) {
  return crypto
    .createHmac('sha256', config.auth.emailOtpSecret)
    .update(`${userId}:${code}`)
    .digest('hex');
}

async function issueEmailVerification(user) {
  const now = new Date();
  const cooldownMs = config.email.verificationResendCooldownSeconds * 1000;
  const code = crypto.randomInt(100000, 1000000).toString();
  const codeHash = hashEmailCode(user._id, code);
  const expiresInMinutes = config.email.verificationCodeTtlMinutes;
  const cutoff = new Date(now.getTime() - cooldownMs);
  const verificationData = {
    codeHash,
    expiresAt: new Date(now.getTime() + expiresInMinutes * 60 * 1000),
    sentAt: now,
    attempts: 0,
  };
  const existing = await EmailVerification.findOne({ user: user._id }).select('sentAt');

  if (existing) {
    const updated = await EmailVerification.findOneAndUpdate(
      { _id: existing._id, sentAt: { $lte: cutoff } },
      { $set: verificationData },
      { new: true }
    );
    if (!updated) return false;
  } else {
    try {
      await EmailVerification.create({ user: user._id, ...verificationData });
    } catch (err) {
      if (err.code === 11000) return false;
      throw err;
    }
  }

  try {
    await sendVerificationCode({ to: user.email, code, expiresInMinutes });
  } catch (err) {
    await EmailVerification.deleteOne({ user: user._id, codeHash });
    throw err;
  }

  return true;
}

/**
 * Parse a duration string like "15m" / "7d" into milliseconds.
 */
function parseDurationMs(value) {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) {
    const n = parseInt(value, 10);
    return Number.isFinite(n) ? n * 1000 : 15 * 60 * 1000;
  }
  const amount = parseInt(match[1], 10);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return amount * multipliers[unit];
}

/**
 * Sign a short-lived access token with jti & tokenVersion for instant revocation.
 */
function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      username: user.username,
      role: normalizeRole(user.role),
      tv: user.tokenVersion || 0,
      jti: crypto.randomUUID(),
    },
    config.jwt.accessSecret,
    { expiresIn: config.jwt.accessExpiresIn }
  );
}

/**
 * Sign a long-lived refresh token and persist its hash.
 */
async function issueRefreshToken(user, meta = {}) {
  const token = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashToken(token);
  const expiresMs = parseDurationMs(config.jwt.refreshExpiresIn);
  const expiresAt = new Date(Date.now() + expiresMs);

  await RefreshToken.create({
    user: user._id,
    tokenHash,
    tokenVersion: user.tokenVersion || 0,
    expiresAt,
    userAgent: meta.userAgent || null,
    ip: meta.ip || null,
  });

  return { token, expiresAt };
}

function cookieOptions(expires) {
  return {
    httpOnly: true,
    secure: config.cookie.secure,
    sameSite: config.cookie.sameSite,
    path: '/',
    ...(expires ? { expires } : {}),
  };
}

/**
 * Create an unverified student account and email a one-time verification code.
 */
export async function registerUser(input, meta = {}) {
  const { username, email, password } = input;
  const displayName = input.displayName || username;

  const existing = await User.findOne({
    $or: [{ username }, { email }],
  }).lean();

  if (existing) {
    if (existing.username === username) {
      throw new AppError('Username is already taken', 409, 'USERNAME_TAKEN');
    }
    throw new AppError('Email is already registered', 409, 'EMAIL_TAKEN');
  }

  const passwordHash = await User.hashPassword(password);
  const requireVerification = config.auth.requireEmailVerification;

  const user = await User.create({
    username,
    email,
    passwordHash,
    displayName,
    role: 'student',
    emailVerified: !requireVerification,
    ...(requireVerification ? {} : { lastLoginAt: new Date() }),
  });

  if (!requireVerification) {
    const accessToken = signAccessToken(user);
    const { token: refreshToken, expiresAt } = await issueRefreshToken(user, meta);
    return {
      verificationRequired: false,
      user: user.toAuthProfile(),
      accessToken,
      refreshToken,
      refreshExpiresAt: expiresAt,
    };
  }

  try {
    await issueEmailVerification(user);
  } catch (err) {
    await User.deleteOne?.({ _id: user._id }).catch(() => {});
    throw err;
  }
  return { email: user.email };
}

/**
 * Verify a six-digit email code and start the user's first authenticated session.
 */
export async function verifyEmailAddress({ email, code }, meta = {}) {
  const user = await User.findOne({ email, isActive: true });
  if (!user || user.emailVerified) {
    throw new AppError('Invalid or expired verification code', 400, 'INVALID_VERIFICATION_CODE');
  }

  const now = new Date();
  const existing = await EmailVerification.findOne({
    user: user._id,
    expiresAt: { $gt: now },
  });
  if (!existing) {
    throw new AppError('Invalid or expired verification code', 400, 'INVALID_VERIFICATION_CODE');
  }

  const verification = await EmailVerification.findOneAndUpdate(
    {
      _id: existing._id,
      expiresAt: { $gt: now },
      attempts: { $lt: 5 },
    },
    { $inc: { attempts: 1 } },
    { new: true }
  );
  if (!verification) {
    throw new AppError('Too many incorrect codes. Request a new code.', 429, 'OTP_ATTEMPTS_EXCEEDED');
  }

  const providedHash = hashEmailCode(user._id, code);
  const hashesMatch = crypto.timingSafeEqual(
    Buffer.from(providedHash, 'hex'),
    Buffer.from(verification.codeHash, 'hex')
  );
  if (!hashesMatch) {
    throw new AppError('Invalid or expired verification code', 400, 'INVALID_VERIFICATION_CODE');
  }

  const claimed = await EmailVerification.findOneAndDelete({
    _id: verification._id,
    codeHash: verification.codeHash,
    expiresAt: { $gt: now },
  });
  if (!claimed) {
    throw new AppError('Invalid or expired verification code', 400, 'INVALID_VERIFICATION_CODE');
  }

  user.emailVerified = true;
  user.lastLoginAt = now;
  await user.save();

  const accessToken = signAccessToken(user);
  const { token: refreshToken, expiresAt } = await issueRefreshToken(user, meta);
  return {
    user: user.toAuthProfile(),
    accessToken,
    refreshToken,
    refreshExpiresAt: expiresAt,
  };
}

/**
 * Resend a code without revealing whether an email belongs to an account.
 */
export async function resendEmailVerification(email) {
  const user = await User.findOne({ email, isActive: true });
  if (user && !user.emailVerified) {
    await issueEmailVerification(user);
  }
  return { requested: true };
}

/**
 * Authenticate with email/username + password, enforcing account lockout on repeated failures.
 */
export async function loginUser(input, meta = {}) {
  const identifier = input.identifier.trim().toLowerCase();
  const isEmail = identifier.includes('@');

  const user = await User.findOne(
    isEmail ? { email: identifier } : { username: identifier }
  ).select('+passwordHash +failedLoginAttempts +lockUntil');

  if (!user || !user.isActive) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
    const minutesLeft = Math.max(1, Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000));
    throw new AppError(
      `Account temporarily locked due to multiple failed login attempts. Try again in ${minutesLeft} minute(s).`,
      423,
      'ACCOUNT_LOCKED'
    );
  }

  const valid = await user.verifyPassword(input.password);
  if (!valid) {
    const attempts = (user.failedLoginAttempts || 0) + 1;
    user.failedLoginAttempts = attempts;
    if (attempts >= config.auth.maxLoginAttempts) {
      user.lockUntil = new Date(Date.now() + config.auth.lockoutMinutes * 60 * 1000);
    }
    await user.save();
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.emailVerified) {
    if (config.auth.requireEmailVerification) {
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      await user.save();
      throw new AppError('Verify your email before signing in', 403, 'EMAIL_NOT_VERIFIED');
    }
    user.emailVerified = true;
  }

  // Upgrade legacy 'player' role transparently if needed
  if (user.role === 'player') {
    user.role = 'student';
  }
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = signAccessToken(user);
  const { token: refreshToken, expiresAt } = await issueRefreshToken(user, meta);

  return {
    user: user.toAuthProfile(),
    accessToken,
    refreshToken,
    refreshExpiresAt: expiresAt,
  };
}

/**
 * Exchange a valid refresh token for a new access + refresh pair (rotation).
 */
export async function refreshSession(rawRefreshToken, meta = {}) {
  if (!rawRefreshToken) {
    throw new AppError('Refresh token required', 401, 'REFRESH_REQUIRED');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const now = new Date();
  const stored = await RefreshToken.findOneAndUpdate(
    { tokenHash, revokedAt: null, expiresAt: { $gt: now } },
    { $set: { revokedAt: now } },
    { new: true }
  );
  if (!stored) {
    throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH');
  }

  const user = await User.findById(stored.user);
  if (
    !user ||
    !user.isActive ||
    (stored.tokenVersion || 0) !== (user.tokenVersion || 0)
  ) {
    throw new AppError('User not found or inactive', 401, 'INVALID_REFRESH');
  }

  const accessToken = signAccessToken(user);
  const { token: refreshToken, expiresAt } = await issueRefreshToken(user, meta);

  return {
    user: user.toAuthProfile(),
    accessToken,
    refreshToken,
    refreshExpiresAt: expiresAt,
  };
}

/**
 * Revoke a refresh token and blacklist the active access token (logout).
 */
export async function logoutUser(rawRefreshToken, rawAccessToken = null) {
  if (rawRefreshToken) {
    const tokenHash = hashToken(rawRefreshToken);
    await RefreshToken.updateOne(
      { tokenHash, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }

  if (rawAccessToken) {
    try {
      const payload = jwt.verify(rawAccessToken, config.jwt.accessSecret, {
        algorithms: ['HS256'],
        ignoreExpiration: false,
      });
      if (payload?.jti) {
        await revokeAccessToken(payload.jti, payload.exp);
      }
    } catch {
      // Expired or invalid access token does not need blacklisting
    }
  }
}

/**
 * Revoke all sessions and invalidate all existing access tokens for a user.
 */
export async function revokeAllSessions(userId) {
  await Promise.all([
    RefreshToken.updateMany(
      { user: userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    ),
    User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } }),
  ]);
}

/**
 * Change password for an authenticated user and revoke prior sessions.
 */
export async function changePassword(userId, currentPassword, newPassword) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const valid = await user.verifyPassword(currentPassword);
  if (!valid) {
    throw new AppError('Current password is incorrect', 401, 'INVALID_CREDENTIALS');
  }

  user.passwordHash = await User.hashPassword(newPassword);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  await RefreshToken.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  return { changed: true };
}

/**
 * Load a user by id for /me and protected routes.
 */
export async function getUserById(userId) {
  const user = await User.findById(userId);
  if (!user || !user.isActive) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  return user.toAuthProfile();
}

/**
 * Update mutable profile fields (e.g. avatarUrl) for the authenticated user.
 */
export async function updateUserProfile(userId, { avatarUrl }) {
  const user = await User.findById(userId);
  if (!user || !user.isActive) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  user.avatarUrl = avatarUrl ?? null;
  await user.save();
  return user.toAuthProfile();
}

export function setAuthCookies(res, tokens) {
  const accessMaxAge = parseDurationMs(config.jwt.accessExpiresIn);
  res.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...cookieOptions(new Date(Date.now() + accessMaxAge)),
    maxAge: accessMaxAge,
  });
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...cookieOptions(tokens.refreshExpiresAt),
    maxAge: tokens.refreshExpiresAt.getTime() - Date.now(),
  });
}

export function clearAuthCookies(res) {
  res.clearCookie(ACCESS_COOKIE, cookieOptions());
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
}

export const AUTH_COOKIES = {
  ACCESS: ACCESS_COOKIE,
  REFRESH: REFRESH_COOKIE,
};
