/**
 * Tests the head of the built web app's pages: every page opts into the operating system's text size
 * (`<meta name="text-scale" content="scale">`), so a phone set to larger text shows larger text (D-174), and declares
 * both colour schemes (`<meta name="color-scheme" content="light dark">`), so a dark device gets no white flash
 * while the page loads (D-176).
 *
 * Spec: UD-008, UD-001
 */
import { describe, expect, it } from 'vitest';
import { ACTIVITY, FIXTURE_PATTERN_PATH, LTIK, serveBuiltWebApp, WEB_APP_BUILT } from './webTestServer.js';

/** The pages that cover each layout: the portal, an activity, the studio, a pattern and a Canvas launch. */
const PAGES = [
  '/',
  '/hjelp',
  `/aktivitet/${ACTIVITY}`,
  '/laeringsdesign/planlegg',
  FIXTURE_PATTERN_PATH,
  `/app/play?ltik=${LTIK}`,
] as const;

/** The meta elements of a page's head, as `name=content`. */
const metasOf = (html: string): string[] =>
  [...(html.split('</head>')[0] ?? '').matchAll(/<meta name="([^"]+)" content="([^"]*)"/g)].map(
    ([, name, content]) => `${name}=${content}`,
  );

(WEB_APP_BUILT ? describe : describe.skip)('[UD-008] the head of every page of the built web app', () => {
  const base = serveBuiltWebApp();

  it('[UD-008] opts into the phone’s text size on every page (D-174)', async () => {
    // Act
    const missing: string[] = [];
    for (const path of PAGES) {
      const response = await fetch(`${base()}${path}`);
      const html = await response.text();
      if (!response.ok || !metasOf(html).includes('text-scale=scale'))
        missing.push(`${path} ${response.status}`);
    }
    // Assert: in the head, on pages that load
    expect(missing).toEqual([]);
  });

  it('[UD-001] declares the light and the dark scheme on every page, before the page shows (D-176)', async () => {
    // Act
    const missing: string[] = [];
    for (const path of PAGES) {
      const response = await fetch(`${base()}${path}`);
      const html = await response.text();
      if (!response.ok || !metasOf(html).includes('color-scheme=light dark'))
        missing.push(`${path} ${response.status}`);
    }
    // Assert: in the head, on pages that load
    expect(missing).toEqual([]);
  });
});
