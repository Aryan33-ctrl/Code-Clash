import mongoose from 'mongoose';
import config from './index.js';
import logger from '../utils/logger.js';

/**
 * Connect to MongoDB.
 * Uses the URI from environment configuration.
 * Sets up connection event listeners for observability.
 */
export async function connectDatabase() {
  const uri = config.mongodb.uri;

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      // Modern driver options are mostly defaults; keep connection lean
    });

    logger.info({ uri: uri.replace(/\/\/.*@/, '//***@') }, 'MongoDB connected');
  } catch (err) {
    logger.error({ err }, 'MongoDB connection failed');
    throw err;
  }

  mongoose.connection.on('error', (err) => {
    logger.error({ err }, 'MongoDB connection error');
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected');
  });
}

/**
 * Gracefully close the database connection (used on shutdown).
 */
export async function disconnectDatabase() {
  await mongoose.connection.close();
  logger.info('MongoDB connection closed');
}
