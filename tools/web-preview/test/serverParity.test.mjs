/**
 * Tests that the preview answers where the real server's answer is fixed by the server's own code (D-184): Next.js's
 * live reload accepts the codespace's own address and still refuses any other, `HEAD` and one trailing slash read as
 * the server reads them, an unknown launch token is 401 everywhere, an unknown activity is the server's 404, Innsikt
 * needs the pages' own-page header, a Canvas page that has lost its token does not loop on the chooser, and the PDF
 * download is refused with its own message.
 *
 * Why: the second read of step 66a found each of these differing from the server; a reviewer reading the preview
 *      should meet the server's states, not the preview's.
 * Spec: NFR-008
 * Tests: this file.
 */
import nextCrossSite from 'next/dist/server/lib/router-utils/block-cross-site-dev.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CANVAS_LTIKS } from '../personas.mjs';
import { ACTIVITIES } from '../samples/activities.mjs';
import { choiceCookie, liveReloadWith, send, startRecordingPreview } from './previewHarness.mjs';

const CODESPACE = {
  CODESPACE_NAME: 'fluffy-pancake',
  GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: 'app.github.dev',
};
const UNKNOWN = '5a7e0c11-0000-4000-8000-0000000000ff';

/** Whether Next.js's own development check (16.4.6) refuses a recorded request, as it would on a real one. */
const nextRefuses = (recorded) =>
  nextCrossSite.blockCrossSiteDEV(recorded, { statusCode: 200, end: () => {} }, [], 'localhost');

let preview;
beforeAll(async () => {
  preview = await startRecordingPreview(CODESPACE);
});
afterAll(() => preview.close());

describe('[NFR-008] the preview answers as the server does', () => {
  it('[NFR-008] live reload from the codespace’s own address passes Next.js’s check; another address does not', async () => {
    // Act
    const own = await liveReloadWith(preview, `https://fluffy-pancake-${preview.port}.app.github.dev`);
    const other = await liveReloadWith(preview, 'https://evil.example');
    // Assert
    expect(own).toBeDefined();
    expect(nextRefuses(own)).toBe(false);
    expect(nextRefuses(other)).toBe(true);
  });

  it('[NFR-008] HEAD reads as GET, and one trailing slash is ignored', async () => {
    // Act
    const head = await send(preview.url, '/api/me', { method: 'HEAD', cookie: choiceCookie('author') });
    const slash = await send(preview.url, '/api/content/', { cookie: choiceCookie('author') });
    // Assert
    expect([head.status, slash.status]).toEqual([200, 200]);
  });

  it('[NFR-008] an unknown launch token is 401 even on a route anyone may read', async () => {
    // Act
    const answer = await send(preview.url, '/api/studio', {
      headers: { authorization: 'Bearer not-a-token' },
    });
    // Assert
    expect(answer.status).toBe(401);
  });

  it('[NFR-008] an unknown activity is the server’s 404 «hvl:activity-unavailable»', async () => {
    // Act
    const answer = await send(preview.url, `/api/content/${UNKNOWN}`, { cookie: choiceCookie('author') });
    // Assert
    expect(answer.status).toBe(404);
    expect((await answer.json()).errorCode).toBe('hvl:activity-unavailable');
  });

  it('[NFR-008] Innsikt answers only a request with the pages’ own-page header', async () => {
    // Act
    const answer = await send(preview.url, `/api/content/${ACTIVITIES[0].id}/insight/contexts`, {
      cookie: choiceCookie('author'),
      headers: { 'x-hvli-request': '' },
    });
    // Assert
    expect(answer.status).toBe(403);
  });

  it('[NFR-008] the mappe’s PDF is refused with its own message', async () => {
    // Act
    const answer = await send(preview.url, '/api/mappe/export?format=pdf', {
      method: 'POST',
      cookie: choiceCookie('author', 'en'),
    });
    const body = await answer.json();
    // Assert
    expect(answer.status).toBe(409);
    expect(body.message).toMatch(/PDF/);
  });

  it('[NFR-008] a Canvas page without its token leads to a chooser that does not lead back to it', async () => {
    // Act
    const lost = await send(preview.url, '/app/play');
    const chosen = await send(preview.url, '/__preview?as=signedOut&lang=nn&next=%2Fapp%2Fplay');
    // Assert
    expect(lost.headers.get('location')).toBe('/__preview');
    expect(chosen.headers.get('location')).toBe('/');
  });

  it('[NFR-008] a Canvas token is not taken from a page address outside /app', async () => {
    // Act
    const answer = await send(preview.url, `/mappe?ltik=${CANVAS_LTIKS.student}`);
    // Assert
    expect(answer.status).toBe(303);
  });
});
