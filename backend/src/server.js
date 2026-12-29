import http from 'http';
import config from './config/index.js';
import logger from './utils/logger.js';
import createApp from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { getRedisClient, disconnectRedis } from './config/redis.js';
import { initSocket } from './socket/index.js';
import { seedCuratedProblems, auditAndRepairProblems } from './services/problem.service.js';
import { runDataMigrations } from './services/migration.service.js';
import { CURATED_PROBLEMS } from './data/curatedProblems.js';

/**
 * Bootstrap the CodeClash API server.
 */
async function start() {
  try {
    await connectDatabase();
    getRedisClient();

    const app = createApp();
    const server = http.createServer(app);

    initSocket(server);

    server.listen(config.port, () => {
      logger.info({
        port: config.port,
        env: config.env,
      }, `CodeClash API listening on port ${config.port}`);

      // Run migrations and problem seeding in the background so startup never blocks HTTP readiness
      (async () => {
        try {
          const redis = getRedisClient();
          const syncKey = `codeclash:startup:sync:v1:${CURATED_PROBLEMS.length}`;
          const alreadySynced = redis.status === 'ready' ? await redis.get(syncKey).catch(() => null) : null;
          if (alreadySynced) {
            logger.info('Startup seed and migrations skipped (cached)');
            return;
          }
          await runDataMigrations();
          await seedCuratedProblems();
          await auditAndRepairProblems();
          await redis.set(syncKey, '1', 'EX', 86400).catch(() => {});
        } catch (err) {
          logger.warn({ err: err.message }, 'Problem seed/migration skipped or failed');
        }
      })();
    });

    const shutdown = async (signal) => {
      logger.info({ signal }, 'Shutdown signal received');
      server.close(async () => {
        logger.info('HTTP server closed');
        await disconnectDatabase();
        await disconnectRedis();
        process.exit(0);
      });
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('unhandledRejection', (reason) => {
      logger.error({ reason }, 'Unhandled Rejection');
    });
    process.on('uncaughtException', (err) => {
      logger.error({ err }, 'Uncaught Exception');
      process.exit(1);
    });
  } catch (err) {
    logger.error({ err }, 'Failed to start server');
    process.exit(1);
  }
}

start();
