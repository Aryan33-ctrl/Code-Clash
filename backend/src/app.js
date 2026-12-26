import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import config from './config/index.js';
import AppError from './utils/AppError.js';
import logger from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { sanitizeRequest } from './middleware/sanitize.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import roomRoutes from './routes/room.routes.js';
import contestRoutes from './routes/contest.routes.js';
import matchRoutes from './routes/match.routes.js';
import statsRoutes from './routes/stats.routes.js';
import friendsRoutes from './routes/friends.routes.js';
import problemRoutes from './routes/problem.routes.js';
import hostRoutes from './routes/host.routes.js';
import adminRoutes from './routes/admin.routes.js';

export function skipGlobalApiRateLimit(req) {
  return req.method === 'POST' && /^\/matches\/[^/]+\/complete\/?$/.test(req.path);
}

/**
 * Create and configure the Express application with hardened security headers,
 * strict CORS origin allowlist, NoSQL operator sanitization, and rate limiting.
 */
function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (config.isProduction) {
    app.set('trust proxy', 1);
  }

  app.use((req, _res, next) => {
    const origin = req.get('origin');
    const isSafeMethod = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    if (!isSafeMethod && origin && !config.corsOrigins.includes(origin)) {
      return next(new AppError('Request origin is not allowed', 403, 'ORIGIN_NOT_ALLOWED'));
    }
    return next();
  });

  app.use(
    helmet({
      contentSecurityPolicy: config.isProduction ? undefined : false,
      crossOriginResourcePolicy: { policy: 'same-origin' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (config.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);

  app.use(
    pinoHttp({
      logger,
      serializers: {
        req(req) {
          return {
            id: req.id,
            method: req.method,
            url: req.url?.split('?')[0],
            remoteAddress: req.remoteAddress,
            remotePort: req.remotePort,
          };
        },
        res(res) {
          return { statusCode: res.statusCode };
        },
      },
      autoLogging: {
        ignore: (req) => req.url === '/api/health' || req.url === '/api/health/ready',
      },
    })
  );

  const isTest = process.env.NODE_ENV === 'test';
  const limiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: isTest ? 5000 : config.rateLimit.max,
    skip: skipGlobalApiRateLimit,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests, please try again later',
      },
    },
  });
  app.use('/api', limiter);

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/rooms', roomRoutes);
  app.use('/api/contests', contestRoutes);
  app.use('/api/matches', matchRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/friends', friendsRoutes);
  app.use('/api/problems', problemRoutes);
  app.use('/api/host', hostRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: `Cannot ${req.method} ${req.path}`,
      },
    });
  });

  app.use(errorHandler);

  return app;
}

export default createApp;
