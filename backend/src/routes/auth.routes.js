import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { wrapAsync } from '../middleware/errorHandler.js';
import { extractAccessToken, requireAuth } from '../middleware/auth.js';
import { sendSuccess } from '../utils/apiResponse.js';
import AppError from '../utils/AppError.js';
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  changePasswordSchema,
  updateProfileSchema,
} from '../validators/auth.schema.js';
import {
  registerUser,
  loginUser,
  verifyEmailAddress,
  resendEmailVerification,
  refreshSession,
  logoutUser,
  changePassword,
  getUserById,
  updateUserProfile,
  setAuthCookies,
  clearAuthCookies,
  AUTH_COOKIES,
} from '../services/auth.service.js';

const router = Router();

const isTest = process.env.NODE_ENV === 'test';

/** Stricter rate limit for login / register endpoints to reduce brute-force risk */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 200 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many login attempts, please try again later',
    },
  },
});

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 200 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many registration attempts, please try again later',
    },
  },
});

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 300 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many token refresh requests, please try again later',
    },
  },
});

const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 200 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many verification attempts, please try again later',
    },
  },
});

const resendVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 200 : 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many verification emails requested, please try again later',
    },
  },
});

function clientMeta(req) {
  return {
    userAgent: req.get('user-agent') || undefined,
    ip: req.ip,
  };
}

/**
 * POST /api/auth/register
 */
router.post(
  '/register',
  registerLimiter,
  wrapAsync(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.issues.map((e) => e.message).join('. ');
      throw new AppError(message, 400, 'VALIDATION_ERROR');
    }

    const result = await registerUser(parsed.data, clientMeta(req));
    if (result.verificationRequired === false && result.accessToken) {
      setAuthCookies(res, result);
      return sendSuccess(
        res,
        {
          verificationRequired: false,
          user: result.user,
          accessToken: result.accessToken,
        },
        201
      );
    }
    return sendSuccess(res, { verificationRequired: true, email: result.email }, 202);
  })
);

/**
 * POST /api/auth/verify-email
 */
router.post(
  '/verify-email',
  verificationLimiter,
  wrapAsync(async (req, res) => {
    const parsed = verifyEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.issues.map((e) => e.message).join('. ');
      throw new AppError(message, 400, 'VALIDATION_ERROR');
    }

    const result = await verifyEmailAddress(parsed.data, clientMeta(req));
    setAuthCookies(res, result);
    return sendSuccess(res, {
      user: result.user,
      accessToken: result.accessToken,
    });
  })
);

/**
 * POST /api/auth/resend-verification
 */
router.post(
  '/resend-verification',
  resendVerificationLimiter,
  wrapAsync(async (req, res) => {
    const parsed = resendVerificationSchema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.issues.map((e) => e.message).join('. ');
      throw new AppError(message, 400, 'VALIDATION_ERROR');
    }

    await resendEmailVerification(parsed.data.email);
    return sendSuccess(res, {
      requested: true,
      message: 'If this address needs verification, a code will be sent when eligible.',
    });
  })
);

/**
 * POST /api/auth/login
 */
router.post(
  '/login',
  loginLimiter,
  wrapAsync(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.issues.map((e) => e.message).join('. ');
      throw new AppError(message, 400, 'VALIDATION_ERROR');
    }

    const result = await loginUser(parsed.data, clientMeta(req));
    setAuthCookies(res, result);

    return sendSuccess(res, {
      user: result.user,
      accessToken: result.accessToken,
    });
  })
);

/**
 * POST /api/auth/refresh
 */
router.post(
  '/refresh',
  refreshLimiter,
  wrapAsync(async (req, res) => {
    const raw = req.cookies?.[AUTH_COOKIES.REFRESH] || null;
    const result = await refreshSession(raw, clientMeta(req));
    setAuthCookies(res, result);

    return sendSuccess(res, {
      user: result.user,
      accessToken: result.accessToken,
    });
  })
);

/**
 * POST /api/auth/logout
 * Revokes the presented refresh token, blacklists the active access token jti, and clears cookies.
 */
router.post(
  '/logout',
  wrapAsync(async (req, res) => {
    const rawRefresh = req.cookies?.[AUTH_COOKIES.REFRESH] || null;
    const rawAccess = extractAccessToken(req);

    await logoutUser(rawRefresh, rawAccess);
    clearAuthCookies(res);

    return sendSuccess(res, { loggedOut: true });
  })
);

/**
 * POST /api/auth/change-password
 */
router.post(
  '/change-password',
  requireAuth,
  wrapAsync(async (req, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.issues.map((e) => e.message).join('. ');
      throw new AppError(message, 400, 'VALIDATION_ERROR');
    }
    const result = await changePassword(
      req.user.id,
      parsed.data.currentPassword,
      parsed.data.newPassword
    );
    clearAuthCookies(res);
    return sendSuccess(res, result);
  })
);

/**
 * GET /api/auth/me
 */
router.get(
  '/me',
  requireAuth,
  wrapAsync(async (req, res) => {
    const user = await getUserById(req.user.id);
    return sendSuccess(res, { user });
  })
);

/**
 * PATCH /api/auth/me
 */
router.patch(
  '/me',
  requireAuth,
  wrapAsync(async (req, res) => {
    const parsed = updateProfileSchema.safeParse(req.body || {});
    if (!parsed.success) {
      const message = parsed.error.issues.map((e) => e.message).join('. ');
      throw new AppError(message, 400, 'VALIDATION_ERROR');
    }
    const user = await updateUserProfile(req.user.id, parsed.data);
    return sendSuccess(res, { user });
  })
);

export default router;
