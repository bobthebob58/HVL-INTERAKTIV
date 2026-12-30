/**
 * Test that an activity that lacks a library is, on the player route from Canvas, a page that says so in the launch's
 * language, without the names of libraries, which mean nothing to a learner.
 *
 * Spec: H5P-004, PROD-012
 */
import express from 'express';
import request from 'supertest';
import { expect, it } from 'vitest';
import { assertLibrariesInstalled } from '../../../src/h5p/libraries/neededLibraries.js';
import { ltiErrorPages, setLtiPageLocale } from '../../../src/lti/http/ltiErrorPages.js';
import { createLogger } from '../../../src/logging/logger.js';

it.each([
  ['nn', 'Aktiviteten kan ikkje visast no'],
  ['nb', 'Aktiviteten kan ikke vises nå'],
  ['en', 'The activity cannot be shown right now'],
] as const)(
  '[H5P-004] [PROD-012] an activity that lacks a library is a page in %s',
  async (locale, heading) => {
    // Arrange
    const app = express();
    app.get('/lti/play', async (_req, res) => {
      setLtiPageLocale(res, locale);
      await assertLibrariesInstalled({ getLibrary: async () => undefined as never }, [
        { machineName: 'H5P.Any', majorVersion: 1, minorVersion: 2 },
      ]);
    });
    const audit = { record: async () => undefined };
    app.use(ltiErrorPages({ canvasOrigins: [], logger: createLogger({ level: 'silent' }), audit }));
    // Act
    const res = await request(app).get('/lti/play');
    // Assert
    expect(res.status).toBe(409);
    expect(res.text).toContain(`<h1>${heading}</h1>`);
    expect(res.text).not.toMatch(/H5P\.Any|\{\{/);
  },
);
