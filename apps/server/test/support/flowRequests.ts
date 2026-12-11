/**
 * flowRequests — follows every request of a browser flow to its answer, so the flow record can say which requests
 * never got one and which answers from outside the tool were refusals.
 *
 * Why: when a launch through the mock Canvas stops, the tool's failed answers alone cannot say where it stopped.
 *      A request that is still waiting, or a refusal from the platform's side (its login, its storage frame), names
 *      the place (D-214). Each request is paired with its `response`, `requestfinished` or `requestfailed` event.
 * Spec: NFR-004, DATA-009
 * Invariants:
 *   - Nothing kept holds a query string: the tool's requests keep their path, others their origin and path, and
 *     every label passes the caller's redaction, so no ltik, JWT or cookie value is kept.
 *   - `listed()` is bounded: the last {@link LISTED} requests, plus every request still without an answer.
 *   - Only `http:` and `https:` requests are followed (no `data:` or `blob:` addresses).
 * Collaborators: ./flowRecorder.ts (the only user; it passes `redactTokens`), playwright-core 1.65.2 page events.
 * Tests: apps/server/test/support/flowRecorder.browser.test.ts, apps/server/e2e/flowRecord.e2e.test.ts
 */
import type { Page, Request } from 'playwright-core';

/** How many of the latest requests `listed()` shows, besides every request still without an answer. */
export const LISTED = 60;

/** What `listed()` writes for a request that has had no answer. */
export const NO_ANSWER = '[no answer]';

/**
 * The path of a URL, without its query string.
 * @param url - An absolute URL, or a path.
 * @returns `<path>`.
 */
export const pathOnly = (url: string): string =>
  url.startsWith('http') ? new URL(url).pathname : url.split('?')[0]!;

/** `<origin><path>` of an absolute URL, without its query string. */
const originAndPath = (url: string): string => {
  const parsed = new URL(url);
  return `${parsed.origin}${parsed.pathname}`;
};

/** The requests of a flow, as {@link trackRequests} keeps them. */
export interface FlowRequests {
  /** Requests to the tool, as `<method> <path>`, redacted. */
  readonly requests: readonly string[];
  /** Refusals (status 400 or above) and failed requests from any origin but the tool's, as `<status> <origin><path>`. */
  readonly platformFailed: readonly string[];
  /**
   * The latest requests from every origin with their outcome (status, failure text or {@link NO_ANSWER}).
   * @returns One line per request, oldest first.
   */
  listed(): string[];
}

/** One request and, once known, its outcome. */
interface Followed {
  readonly label: string;
  outcome?: string;
}

/**
 * Follows a page's requests (its frames' too) from now on.
 * @param page - The page of the flow.
 * @param fromTool - Whether an address belongs to the tool.
 * @param redact - Removes tokens from a label.
 * @returns The live lists.
 * @spec NFR-004
 */
export function trackRequests(
  page: Page,
  fromTool: (url: string) => boolean,
  redact: (text: string) => string,
): FlowRequests {
  const requests: string[] = [];
  const platformFailed: string[] = [];
  const followed = new Map<Request, Followed>();
  const web = (url: string) => url.startsWith('http:') || url.startsWith('https:');
  const place = (url: string) => (fromTool(url) ? pathOnly(url) : originAndPath(url));
  const settle = (request: Request, outcome: string) => {
    const entry = followed.get(request);
    if (entry && entry.outcome === undefined) entry.outcome = outcome;
  };
  page.on('request', (r) => {
    if (!web(r.url())) return;
    if (fromTool(r.url())) requests.push(redact(`${r.method()} ${pathOnly(r.url())}`));
    followed.set(r, { label: redact(`${r.method()} ${place(r.url())}`) });
  });
  page.on('response', (r) => {
    settle(r.request(), String(r.status()));
    if (web(r.url()) && !fromTool(r.url()) && r.status() >= 400) {
      platformFailed.push(redact(`${r.status()} ${place(r.url())}`));
    }
  });
  // WHY: a request served without a response event (a cache hit) still counts as answered.
  page.on('requestfinished', (r) => settle(r, 'finished'));
  page.on('requestfailed', (r) => {
    const reason = r.failure()?.errorText ?? 'failed';
    settle(r, reason);
    if (web(r.url()) && !fromTool(r.url())) platformFailed.push(redact(`${reason} ${place(r.url())}`));
  });
  return {
    requests,
    platformFailed,
    listed: () => {
      const all = [...followed.values()];
      const kept = all.filter((entry, index) => entry.outcome === undefined || index >= all.length - LISTED);
      const lines = kept.map((entry) => `${entry.label} ${entry.outcome ?? NO_ANSWER}`);
      const left = all.length - kept.length;
      return left > 0 ? [`(${left} earlier answered requests left out)`, ...lines] : lines;
    },
  };
}
