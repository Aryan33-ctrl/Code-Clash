import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root (codeclash/) then backend/ as fallback
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const corsOriginsRaw = process.env.CORS_ORIGINS || process.env.FRONTEND_URL || 'http://localhost:5173';
const corsOrigins = corsOriginsRaw
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const isProduction = process.env.NODE_ENV === 'production';
const VERCEL_PROJECT_ORIGIN_RE = /^https:\/\/code-clash(-[a-z0-9-]+)?\.vercel\.app$/;

export function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (corsOrigins.includes(origin)) return true;
  if (isProduction && VERCEL_PROJECT_ORIGIN_RE.test(origin)) return true;
  return false;
}

const DEFAULT_ACCESS_SECRET = 'dev_access_secret_change_me_32chars_min';
const DEFAULT_REFRESH_SECRET = 'dev_refresh_secret_change_me_32chars_min';

const accessSecret = process.env.JWT_ACCESS_SECRET || DEFAULT_ACCESS_SECRET;
const refreshSecret = process.env.JWT_REFRESH_SECRET || DEFAULT_REFRESH_SECRET;

if (isProduction) {
  if (accessSecret === DEFAULT_ACCESS_SECRET || accessSecret.length < 32) {
    throw new Error('FATAL: JWT_ACCESS_SECRET must be set to a secure random string (>= 32 chars) in production');
  }
  if (refreshSecret === DEFAULT_REFRESH_SECRET || refreshSecret.length < 32) {
    throw new Error('FATAL: JWT_REFRESH_SECRET must be set to a secure random string (>= 32 chars) in production');
  }
}

/**
 * Central application configuration.
 * All values come from environment variables with safe defaults for development.
 */
const config = {
  env: process.env.NODE_ENV || 'development',
  isProduction,
  isDevelopment: !isProduction,

  port: parseInt(process.env.PORT, 10) || 5000,

  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  corsOrigins,
  apiUrl: process.env.API_URL || 'http://localhost:5000',

  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/codeclash',
  },

  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },

  jwt: {
    accessSecret,
    refreshSecret,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  auth: {
    maxLoginAttempts: parseInt(process.env.AUTH_MAX_LOGIN_ATTEMPTS, 10) || 5,
    lockoutMinutes: parseInt(process.env.AUTH_LOCKOUT_MINUTES, 10) || 15,
    emailOtpSecret: process.env.EMAIL_OTP_SECRET || refreshSecret,
    requireEmailVerification: process.env.REQUIRE_EMAIL_VERIFICATION !== 'false',
  },

  email: {
    resendApiKey: process.env.RESEND_API_KEY || '',
    brevoApiKey: process.env.BREVO_API_KEY || '',
    webhookUrl: process.env.EMAIL_WEBHOOK_URL || '',
    webhookSecret: process.env.EMAIL_WEBHOOK_SECRET || '',
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: parseInt(process.env.SMTP_PORT, 10) || 587,
    smtpSecure: process.env.SMTP_SECURE === 'true',
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
    smtpFrom: process.env.SMTP_FROM || '',
    verificationCodeTtlMinutes: parseInt(process.env.EMAIL_OTP_TTL_MINUTES, 10) || 10,
    verificationResendCooldownSeconds:
      parseInt(process.env.EMAIL_OTP_RESEND_COOLDOWN_SECONDS, 10) || 60,
  },

  cookie: {
    secure: process.env.COOKIE_SECURE === 'true' || isProduction,
    sameSite: process.env.COOKIE_SAME_SITE || (isProduction ? 'none' : 'lax'),
  },

  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
  },

  judge0: {
    apiUrl: process.env.JUDGE0_API_URL || 'https://judge0-ce.p.rapidapi.com',
    apiKey: process.env.JUDGE0_API_KEY || '',
    apiHost: process.env.JUDGE0_API_HOST || 'judge0-ce.p.rapidapi.com',
  },

  onlineCompiler: {
    apiUrl: process.env.ONLINE_COMPILER_API_URL || 'https://api.onlinecompiler.io',
    apiKey: process.env.ONLINE_COMPILER_API_KEY || '',
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 200,
  },

  logLevel: process.env.LOG_LEVEL || 'info',

  sentryDsn: process.env.SENTRY_DSN || '',
};

export default config;
