/**
 * Tests the preview's own pages and what it hands the web app (D-184): a page opened without a choice leads to the
 * chooser, which sets the choice and returns only to a path of this address; a page request reaches Next.js as the
 * server would hand it (no cookie, no forged `x-hvli-*` header, the chosen locale, a page policy with a nonce); the
 * Canvas page gets the launch its token names; H5P's frames are a placeholder; and sign-in and sign-out lead to the
 * chooser.
 *
 * Spec: NFR-008
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseLaunch } from '../../../apps/web/src/lti/launchHeader.ts';
import { CANVAS_LTIKS, PREVIEW_COOKIE } from '../personas.mjs';
import { choiceCookie, send, startRecordingPreview } from './previewHarness.mjs';

let preview;
beforeAll(async () => {
  preview = await startRecordingPreview();
});
afterAll(() => preview.close());

const lastPageRequest = () => preview.pages.requests.at(-1);

describe('[NFR-008] the chooser', () => {
  it('[NFR-008] a page opened without a choice leads to the chooser, which remembers the page', async () => {
    // Act
    const answer = await send(preview.url, '/aktivitet/ny');
    // Assert
    expect(answer.status).toBe(303);
    expect(answer.headers.get('location')).toBe('/__preview?next=%2Faktivitet%2Fny');
  });

  it('[NFR-008] the chooser offers every persona and language, in the chosen language', async () => {
    // Act
    const html = await (await send(preview.url, '/__preview?lang=en')).text();
    // Assert
    expect(html).toContain('<html lang="en">');
    for (const persona of ['author', 'admin', 'learner', 'signedOut', 'canvasStudent', 'canvasTeacher']) {
      expect(html).toContain(`value="${persona}"`);
    }
    // A11Y: each language's name is marked with its own language (WCAG 3.1.2).
    expect(html).toContain('<span lang="nb">Bokmål</span>');
  });

  it('[NFR-008] a choice is kept in a cookie and leads back to the page', async () => {
    // Act
    const answer = await send(preview.url, '/__preview?as=admin&lang=nb&next=%2Fadmin');
    // Assert
    expect(answer.status).toBe(303);
    expect(answer.headers.get('location')).toBe('/admin');
    expect(answer.headers.get('set-cookie')).toBe(
      `${PREVIEW_COOKIE}=admin.nb; Path=/; HttpOnly; SameSite=Lax`,
    );
  });

  it.each([
    '//example.org/x',
    'https://example.org/',
    '/\\example.org',
    '/.//example.org',
    '/a/..//example.org',
  ])('[NFR-008] never leads to another address (%s)', async (next) => {
    // Act
    const answer = await send(preview.url, `/__preview?as=author&lang=nn&next=${encodeURIComponent(next)}`);
    // Assert
    expect(answer.headers.get('location')).toBe('/');
  });

  it('[NFR-008] a Canvas persona leads to the Canvas page with its launch token', async () => {
    // Act
    const answer = await send(preview.url, '/__preview?as=canvasStudent&lang=nn');
    // Assert
    expect(answer.headers.get('location')).toBe(`/app/play?ltik=${CANVAS_LTIKS.student}`);
  });

  it.each([
    ['GET', '/auth/feide/login?returnTo=%2Fmappe'],
    ['POST', '/auth/logout'],
  ])('[NFR-008] %s %s leads to the chooser', async (method, path) => {
    // Act
    const answer = await send(preview.url, path, { method, cookie: choiceCookie('author') });
    // Assert
    expect(answer.status).toBe(303);
    expect(answer.headers.get('location')).toMatch(/^\/__preview/);
  });
});

describe('[NFR-008] what the web app is handed', () => {
  it('[NFR-008] a page reaches Next.js without the cookie or forged headers, with the locale and a nonce', async () => {
    // Act
    await send(preview.url, '/mappe', {
      cookie: choiceCookie('author', 'en'),
      headers: { 'x-hvli-launch': 'forged', 'x-hvli-support': 'forged@example.org' },
    });
    const { headers } = lastPageRequest();
    // Assert
    expect(headers.cookie).toBeUndefined();
    expect(headers['x-hvli-launch']).toBeUndefined();
    expect(headers['x-hvli-support']).toBeUndefined();
    expect(headers['x-hvli-locale']).toBe('en');
    expect(headers['content-security-policy']).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+'/);
  });

  it.each([
    [CANVAS_LTIKS.student, false],
    [CANVAS_LTIKS.teacher, true],
  ])('[NFR-008] the Canvas page for %s gets a launch the web app accepts', async (ltik, mayEdit) => {
    // Act
    const answer = await send(preview.url, `/app/play?ltik=${ltik}`);
    const { url, headers } = lastPageRequest();
    // Assert
    expect(answer.headers.get('content-security-policy')).toMatch(/frame-ancestors 'self'/);
    expect(url).toBe('/app/play');
    expect(parseLaunch(headers['x-hvli-launch'])?.mayEdit).toBe(mayEdit);
  });

  it.each(['/h5p/play/x', '/h5p/edit/x', '/h5p/new', '/lti/play?ltik=preview-student', '/lti/edit'])(
    '[NFR-008] %s is a placeholder that only this address may frame',
    async (path) => {
      // Act
      const answer = await send(preview.url, path, { cookie: choiceCookie('author') });
      // Assert
      expect(answer.status).toBe(200);
      expect(await answer.text()).toContain('H5P-spelaren er ikkje med i førehandsvisinga');
      expect(answer.headers.get('content-security-policy')).toContain("frame-ancestors 'self'");
      expect(answer.headers.get('x-frame-options')).toBeNull();
    },
  );
});
