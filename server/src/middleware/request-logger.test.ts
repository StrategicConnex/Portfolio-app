import { describe, it, expect } from 'vitest';
import { logLevelFor } from './request-logger.js';

describe('requestLogger log level', () => {
  it('maps 2xx/3xx to info', () => {
    expect(logLevelFor({}, { statusCode: 200 })).toBe('info');
    expect(logLevelFor({}, { statusCode: 302 })).toBe('info');
  });

  it('maps 4xx to warn', () => {
    expect(logLevelFor({}, { statusCode: 404 })).toBe('warn');
    expect(logLevelFor({}, { statusCode: 429 })).toBe('warn');
  });

  it('maps 5xx to error', () => {
    expect(logLevelFor({}, { statusCode: 500 })).toBe('error');
    expect(logLevelFor({}, { statusCode: 503 })).toBe('error');
  });

  it('maps upstream errors to error even on 200', () => {
    expect(logLevelFor({}, { statusCode: 200 }, new Error('boom'))).toBe('error');
  });
});
