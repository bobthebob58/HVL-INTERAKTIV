/**
 * Tests for the technical facts a problem report adds (D-156): the page, whether it was a Canvas page, the language,
 * the time, the browser's own description of itself (cleaned, at most 300 characters) and the window size; nothing
 * else of the browser.
 *
 * Spec: PROD-015
 */
import { describe, expect, it } from 'vitest';
import { BROWSER_MAX, technicalFacts } from '../../../src/features/problemReport/technicalFacts';

const NOW = new Date('2026-11-28T19:45:00.000Z');
const browser = {
  userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0',
  innerWidth: 390,
  innerHeight: 844,
};

describe('[PROD-015] the technical facts of a report', () => {
  it('[PROD-015] names the page, Canvas, the language, the time, the browser and the window', () => {
    // Act
    const facts = technicalFacts({ locale: 'nb', page: '/app/play', now: NOW, browser });
    // Assert
    expect(facts).toEqual({
      page: '/app/play',
      canvas: true,
      language: 'nb',
      time: '2026-11-28T19:45:00.000Z',
      browser: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0',
      window: '390 × 844',
    });
  });

  it('[PROD-015] a portal page or no page is not a Canvas page', () => {
    expect(technicalFacts({ locale: 'nn', page: '/aktivitet/x', now: NOW, browser }).canvas).toBe(false);
    expect(technicalFacts({ locale: 'nn', page: undefined, now: NOW, browser }).canvas).toBe(false);
  });

  it('[PROD-015] the browser’s description is one cleaned line of at most 300 characters', () => {
    // Act
    const facts = technicalFacts({
      locale: 'nn',
      page: undefined,
      now: NOW,
      browser: { ...browser, userAgent: `A\nB\u202E${'c'.repeat(400)}` },
    });
    // Assert
    expect(BROWSER_MAX).toBe(300);
    expect(facts.browser).toHaveLength(300);
    expect(facts.browser.startsWith('A Bc')).toBe(true);
  });
});
