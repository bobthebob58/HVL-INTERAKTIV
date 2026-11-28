/**
 * technicalFacts — the facts a problem report adds that help to find a fault: the page, whether it was a Canvas
 * page, the language, the time, the browser's description of itself and the window size.
 *
 * Why: a developer needs to know where and in which browser a fault happened (PROD-015, D-156). Only these facts are
 *      read, and the person sees them before anything is sent.
 * Spec: PROD-015
 * Invariants:
 *   - PRIVACY: nothing that names the person: no cookie, no storage, no Canvas or Feide identifier, no answer. The
 *     page is the plain path `fromPath` kept, and a Canvas page is one under `/app/`.
 *   - The browser's description is cleaned to one line of at most `BROWSER_MAX` characters.
 * Collaborators: ./reportText.ts, ./ProblemReportForm.tsx, ../../config/typedText.ts.
 * Tests: apps/web/test/features/problemReport/technicalFacts.test.ts
 */
import { cleanOneLine } from '../../config/typedText';
import type { Locale } from '../../i18n/translate';
import type { TechnicalFacts } from './reportText';

/** The longest browser description a report carries. */
export const BROWSER_MAX = 300;
/** Where the Canvas pages are (apps/web/src/app/app). */
const CANVAS_PREFIX = '/app/';

/** What the facts are read from: in the page, `navigator` and `window`. */
export interface FactSources {
  readonly locale: Locale;
  readonly page: string | undefined;
  readonly now: Date;
  readonly browser: { readonly userAgent: string; readonly innerWidth: number; readonly innerHeight: number };
}

/**
 * The technical facts of a report.
 * @param sources - The page language, the page the person came from, the time and the browser.
 * @returns The facts.
 */
export function technicalFacts({ locale, page, now, browser }: FactSources): TechnicalFacts {
  return {
    ...(page === undefined ? {} : { page }),
    canvas: page?.startsWith(CANVAS_PREFIX) ?? false,
    language: locale,
    time: now.toISOString(),
    // WHY: `cleanOneLine` leaves line breaks for a form to report; a description is one line, so they become spaces.
    browser: cleanOneLine(browser.userAgent)
      .replace(/[\r\n]+/g, ' ')
      .slice(0, BROWSER_MAX),
    window: `${browser.innerWidth} × ${browser.innerHeight}`,
  };
}
