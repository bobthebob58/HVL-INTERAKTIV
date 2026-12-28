/**
 * Tests that the error line of a failed request carries the number the response has in `X-Request-Id`, whichever
 * handler writes it, so operators can follow one case by that number.
 *
 * Spec: NFR-006
 */
import express, { Router } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { h5pErrorHandler } from '../../src/http/h5pErrorHandler.js';
import { lastResortErrorHandler } from '../../src/http/lastResortError.js';
import { requestLog } from '../../src/http/requestLog.js';
import { capturedLogger } from '../support/capturedLogger.js';

const INBOUND_ID = '8f14e45f-ceea-467f-a8d1-6c1c1f3b2a90';

/** The request log and the error handlers in the order of src/server/createApp.ts, with routes that fail. */
function failingApp(withRequestLog = true) {
  const { logger, lines } = capturedLogger();
  const app = express();
  if (withRequestLog) app.use(requestLog(logger));
  const h5p = Router().get('/play/:id', () => {
    throw new Error('failed');
  });
  app.use('/h5p', h5p, h5pErrorHandler(logger));
  app.get('/early', () => {
    throw new Error('failed');
  });
  app.get('/late', (_req, res, next) => {
    // WHY: the fault comes once the first bytes have left, so the client has the headers.
    res.write('the first part', () => next(new Error('failed')));
  });
  app.use(lastResortErrorHandler(logger));
  const errorLines = () =>
    lines.map((line) => JSON.parse(line) as Record<string, unknown>).filter(({ level }) => level === 'error');
  return { app, errorLines };
}

/** The request ID of an answer, also of one that is cut before its end. */
const answeredId = (app: express.Express, path: string): Promise<unknown> =>
  new Promise((resolve) => {
    const asked = request(app).get(path).set('X-Request-Id', INBOUND_ID);
    asked.buffer(true).parse((res, done) => {
      resolve(res.headers['x-request-id']);
      res.on('data', () => undefined).once('close', () => done(null, undefined));
    });
    // WHY: an answer that is cut ends with a connection error; the test asks for its headers only.
    asked.end(() => undefined);
  });

describe('[NFR-006] the request ID on the error lines', () => {
  it.each([
    ['the handler of /api and /h5p', '/h5p/play/8f2c', 'h5p request failed'],
    ['the portal’s error page', '/early', 'portal request failed'],
    ['the last handler, once an answer has begun', '/late', 'request failed after its answer began'],
  ] as [string, string, string][])(
    '[NFR-006] %s writes the ID the response has',
    async (_case, path, msg) => {
      // Arrange
      const { app, errorLines } = failingApp();
      // Act
      const id = await answeredId(app, path);
      // Assert
      expect(id).toBe(INBOUND_ID);
      expect(errorLines()).toHaveLength(1);
      expect(errorLines()[0]).toMatchObject({ msg, requestId: id });
    },
  );

  it('[NFR-006] without a request log the line has no such field', async () => {
    const { app, errorLines } = failingApp(false);
    await request(app).get('/early');
    expect(errorLines()[0]).not.toHaveProperty('requestId');
  });
});
