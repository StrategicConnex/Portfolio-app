import { pinoHttp } from 'pino-http';
import { logger } from '../utils/logger.js';

export type LogLevel = 'error' | 'warn' | 'info';

/**
 * Maps an HTTP response to a pino log level.
 * pino-http calls `customLogLevel(req, res, err)`.
 */
export function logLevelFor(
  _req: unknown,
  res: { statusCode?: number },
  error?: Error,
): LogLevel {
  const status = res.statusCode ?? 200;
  if (error || status >= 500) return 'error';
  if (status >= 400) return 'warn';
  return 'info';
}

/**
 * Request logging middleware (pino-http).
 * Authorization headers are redacted by the logger config.
 * Health checks are ignored to keep monitors from polluting the log stream.
 */
export const requestLogger = pinoHttp({
  logger,
  autoLogging: {
    ignore: (req) => req.url === '/api/health',
  },
  customLogLevel: (req, res, error) => logLevelFor(req, res, error),
});
