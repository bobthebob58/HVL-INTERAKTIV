/**
 * pageProblems — collects what goes wrong on a page in Chromium for the browser tests that require a page without
 * errors: page errors, console errors, answers with an error status and requests that failed.
 *
 * Why: several tests open an H5P player or editor page and fail on any problem the browser reports. Each kept its own
 *      listeners, and some missed failed requests or error answers. One collector makes "no errors on the page" mean
 *      the same in every test, and its `stop()` ends the listening at a point the test chooses, so what a closing
 *      page cancels is not counted (D-213).
 * Spec: H5P-001, H5P-002, PED-010
 * Invariants:
 *   - A console message counts only when `isPageError` says it is an error of the page (./browserConsole.ts).
 *   - A console error that the caller's `setAside` accepts is not a problem; the caller records it itself.
 *   - An answer counts when its status is 400 or higher; a request counts when Chromium reports it failed.
 *   - After `stop()` nothing more is added.
 * Collaborators: ./browserConsole.ts, playwright-core (`Page` events).
 * Tests: used by apps/server/test/h5p/realTypes.browser.int.test.ts, apps/server/test/h5p/editorPage.browser.int.test.ts,
 *   apps/server/test/h5p/editorQuotedText.browser.int.test.ts and
 *   apps/server/test/learningDesign/patterns/realPatternPlay.browser.int.test.ts.
 */
import type { ConsoleMessage, Page, Request, Response } from 'playwright-core';
import { isPageError } from './browserConsole.js';

/** What a collector has seen so far, and how to end it. */
export interface PageProblems {
  /** One line per problem, in the order the browser reported them. */
  readonly problems: string[];
  /** Stops listening; call it before closing the page. */
  stop(): void;
}

/** How a collector treats console errors the caller reads itself. */
export interface PageProblemOptions {
  /** True for a console error's text that the caller records itself (for example a frame the page policy refused). */
  readonly setAside?: (text: string) => boolean;
}

/**
 * Starts collecting a page's problems. Call it before `goto`, so nothing the first load reports is missed.
 * @param page - The page to watch (its frames included: Playwright reports their events on the page).
 * @param options - Console errors the caller records itself.
 * @returns The growing list of problems and a `stop()` that ends the listening.
 */
export function collectPageProblems(page: Page, options: PageProblemOptions = {}): PageProblems {
  const problems: string[] = [];
  const onConsole = (message: ConsoleMessage): void => {
    if (!isPageError(message) || options.setAside?.(message.text())) return;
    problems.push(`console: ${message.text()}`);
  };
  const onPageError = (error: Error): void => void problems.push(`page: ${error.message}`);
  const onResponse = (response: Response): void => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  };
  const onRequestFailed = (request: Request): void =>
    void problems.push(`failed: ${request.failure()?.errorText ?? 'unknown'} ${request.url()}`);
  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  page.on('response', onResponse);
  page.on('requestfailed', onRequestFailed);
  return {
    problems,
    stop() {
      page.off('console', onConsole);
      page.off('pageerror', onPageError);
      page.off('response', onResponse);
      page.off('requestfailed', onRequestFailed);
    },
  };
}
