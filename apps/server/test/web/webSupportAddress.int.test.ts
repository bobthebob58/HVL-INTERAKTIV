/**
 * Tests for the support address on its way to the web app (D-156): Express passes the checked `SUPPORT_EMAIL` in its
 * own request header on every page, and a client can neither set nor change that header.
 *
 * Spec: PROD-015, DATA-011
 */
import type { IncomingMessage } from 'node:http';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { SUPPORT_HEADER, webRoutes } from '../../src/web/webRoutes.js';

/** An app whose web app records the requests it receives. */
function appWith(supportAddress?: string) {
  const seen: IncomingMessage[] = [];
  const app = express();
  const web = {
    dev: false,
    handle: async (req: IncomingMessage, res: express.Response) => {
      seen.push(req);
      res.end('web');
    },
  };
  app.use(webRoutes(web, supportAddress === undefined ? {} : { supportAddress }));
  return { app, seen };
}

describe('[PROD-015] the support address reaches the web app from Express only', () => {
  it('[PROD-015] every page gets the set address in the support header', async () => {
    // Arrange
    const { app, seen } = appWith('interaktiv-hjelp@hvl.no');
    // Act
    await request(app).get('/hjelp/problem?lang=nb');
    await request(app).get('/aktivitet/abc').set(SUPPORT_HEADER, 'forged@example.com');
    // Assert
    expect(SUPPORT_HEADER).toBe('x-hvli-support');
    expect(seen.map((req) => req.headers[SUPPORT_HEADER])).toEqual([
      'interaktiv-hjelp@hvl.no',
      'interaktiv-hjelp@hvl.no',
    ]);
  });

  it('[PROD-015] without an address no page gets the header, even when a client sends one', async () => {
    // Arrange
    const { app, seen } = appWith();
    // Act
    await request(app)
      .get('/')
      .set(SUPPORT_HEADER, 'forged@example.com')
      .set('X-HVLI-Support', 'x@example.com');
    // Assert
    expect(seen[0]?.headers[SUPPORT_HEADER]).toBeUndefined();
    expect(seen[0]?.rawHeaders.join(' ')).not.toContain('example.com');
  });
});
