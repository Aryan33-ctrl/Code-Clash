import pino from 'pino';
import config from '../config/index.js';

/**
 * Structured logger using Pino.
 * In development it uses a pretty-ish default; in production it stays pure JSON.
 */
const logger = pino({
  level: config.logLevel,
  base: {
    service: 'codeclash-api',
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    level(label) {
      return { level: label };
    },
  },
});

export default logger;
