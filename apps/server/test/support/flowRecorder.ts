/**
 * flowRecorder — records what goes wrong while a browser flow uses the tool (failed requests, console and page
 * errors, policy violations, the cookies the tool tries to set, requests still waiting for an answer, refusals from
 * other origins) and turns a failed step into an error that names the step and what it saw, with every ltik and
 * Bearer token redacted. A failed `run` also keeps a screenshot and the server's last log lines on disk.
 *
 * Why: an end-to-end flow that times out should say why. A bare Playwright timeout names neither the step nor
 *      the requests that failed before it, and Vitest can point at the wrong line. The record must not leak
 *      the ltik either: H5P's failed AJAX requests carry it in the URL that Chromium logs with the console message,
 *      and CI keeps the test output (LTI-003, DATA-009). With third-party cookies blocked, the browser drops a
 *      tool cookie before it reaches the context's cookie jar, so only the response headers show that the tool
 *      tried to set one. A wait that times out inside the mock Canvas's frame leaves no other trace, so the record
 *      also lists the requests without an answer and keeps a picture and the server log of the moment (D-214).
 * Spec: LTI-003, DATA-009, NFR-004
 * Invariants:
 *   - Nothing that leaves this module contains an ltik value, a JWT or a Bearer token (`redactTokens`).
 *   - `failed` and `requests` hold paths only, never query strings; `setCookies` holds cookie names, never values.
 *   - Only responses from the tool's origin count as failed requests or cookies; other origins' refusals go to
 *     `platformFailed`, as origin and path.
 *   - Writing the screenshot or the log never hides the step's error; a file that could not be written is named.
 * Collaborators: playwright-core 1.65.1 (`Response.headerValue` reads the raw headers, Set-Cookie included),
 *   ./flowRequests.ts (requests and their answers), vitest (`expect.getState()` names the test for the files).
 * Tests: apps/server/e2e/flowRecord.e2e.test.ts, apps/server/test/support/flowRecorder.browser.test.ts; used by
 *   apps/server/e2e/appPlayEditor.e2e.test.ts and the other flows in apps/server/e2e/
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ConsoleMessage, Page } from 'playwright-core';
import { expect } from 'vitest';
import { isPageError } from './browserConsole.js';
import { pathOnly, trackRequests } from './flowRequests.js';

/** Where a failed `run` keeps its files: apps/server/var/, which git ignores. */
const ARTIFACT_DIR = fileURLToPath(new URL('../../var/e2e-artifacts/', import.meta.url));

/**
 * Replaces ltik values, JWTs and Bearer tokens in `text` with placeholders.
 * @param text - A URL, console message, error message or stack.
 * @returns The text without tokens.
 * @spec DATA-009
 */
export function redactTokens(text: string): string {
  return text
    .replace(/(ltik=)[^&\s)'"]+/gi, '$1[redacted]')
    .replace(/(Bearer\s+)[^\s'"]+/g, '$1[redacted]')
    .replace(/eyJ[\w-]*\.[\w-]+\.[\w-]*/g, '[redacted JWT]');
}

/** What a flow saw of the tool, for its assertions and for the explanation of a failure. */
export interface FlowRecord {
  /** Tool responses with status 400 or above, as `<status> <path>`. */
  readonly failed: readonly string[];
  /** Console errors, page errors and policy violations that are not ignored, redacted. */
  readonly problems: readonly string[];
  /** Cookies the tool's responses tried to set, as `<path> <name>`, whether or not the browser kept them. */
  readonly setCookies: readonly string[];
  /** Requests to the tool, as `<method> <path>`. */
  readonly requests: readonly string[];
  /** Refusals and failed requests from other origins, as `<status or failure> <origin><path>`, redacted. */
  readonly platformFailed: readonly string[];
  /** The step the flow is in; a failure names it. */
  step: string;
  /** Waits until the Set-Cookie headers of the responses so far are read. */
  settled(): Promise<void>;
  /**
   * Builds the error a failed step throws: the step, the redacted error, what failed so far, the latest requests
   * with the unanswered ones marked, and `facts`.
   * @param error - What the step threw.
   * @param facts - What the flow knows about its state (rendered as JSON, redacted).
   * @returns An error whose cause is a redacted copy of `error` that keeps its stack.
   */
  explain(error: unknown, facts?: Record<string, unknown>): Error;
  /**
   * Runs a flow's steps and rethrows a failure as {@link FlowRecord.explain} with `facts()`, after keeping a
   * screenshot of the page and the server's last log lines under the test's name.
   * @param steps - The steps; they set `step` as they go.
   * @param facts - Reads what the flow knows at the moment of the failure.
   * @returns What `steps` returns.
   */
  run<T>(steps: () => Promise<T>, facts?: () => Promise<Record<string, unknown>>): Promise<T>;
}

/** How {@link recordFlow} filters the console and what a failed `run` keeps. */
export interface FlowRecordOptions {
  /** Console errors the flow does not test (each caller says why); page errors are never ignored. */
  readonly ignoreConsole?: (message: ConsoleMessage) => boolean;
  /** The server's log lines (the test bed's `logs`); a failed `run` keeps the last 80. */
  readonly serverLogs?: readonly string[];
  /** Where a failed `run` writes its files; apps/server/var/e2e-artifacts/ when left out. */
  readonly artifactDir?: string;
}

/** The current test's name, safe as a file name. */
const artifactName = (): string =>
  (expect.getState().currentTestName ?? 'flow')
    .replace(/[^\w.-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150) || 'flow';

/** Writes `<name>.png` and `<name>.log` (the last 80 log lines); returns what was written or why not; never throws. */
async function keepArtifacts(page: Page, options: FlowRecordOptions): Promise<string> {
  const dir = options.artifactDir ?? ARTIFACT_DIR;
  const name = artifactName();
  const kept: string[] = [];
  const reason = (error: unknown) => redactTokens(String(error).split('\n')[0] ?? '');
  await mkdir(dir, { recursive: true }).catch(() => undefined);
  try {
    await page.screenshot({ path: join(dir, `${name}.png`), fullPage: true, timeout: 10_000 });
    kept.push(`${name}.png`);
  } catch (error) {
    kept.push(`no screenshot (${reason(error)})`);
  }
  if (options.serverLogs) {
    const lines = options.serverLogs.slice(-80).map((line) => redactTokens(line.trimEnd()));
    await writeFile(join(dir, `${name}.log`), `${lines.join('\n')}\n`).then(
      () => kept.push(`${name}.log`),
      (error: unknown) => kept.push(`no log (${reason(error)})`),
    );
  }
  return `${dir}: ${kept.join(', ')}`;
}

/** A redacted copy of `error` that keeps its stack, so Vitest still shows where it was thrown. */
function redactedCopy(error: unknown): Error {
  const original = error instanceof Error ? error : new Error(String(error));
  const copy = new Error(redactTokens(original.message));
  copy.name = original.name;
  copy.stack = redactTokens(original.stack ?? copy.message);
  return copy;
}

/**
 * Starts recording a page's flow against the tool; call it before the page's first navigation.
 * @param page - The page that runs the flow (its frames, including cross-site ones, are recorded too).
 * @param toolOrigin - The tool's origin, e.g. `http://localhost:<port>`.
 * @param options - Console errors to ignore, and the server log and folder a failed `run` keeps.
 * @returns The live record.
 * @spec LTI-003
 */
export async function recordFlow(
  page: Page,
  toolOrigin: string,
  options: FlowRecordOptions = {},
): Promise<FlowRecord> {
  const failed: string[] = [];
  const problems: string[] = [];
  const setCookies: string[] = [];
  const pending: Promise<void>[] = [];
  const fromTool = (url: string) => url.startsWith(`${toolOrigin}/`) || url === toolOrigin;
  // WHY: a policy violation is reported to the page, not the console; this makes it a console error in every frame.
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      console.error(`csp: ${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  const tracked = trackRequests(page, fromTool, redactTokens);
  const { platformFailed } = tracked;
  page.on('response', (r) => {
    if (!fromTool(r.url())) return;
    if (r.status() >= 400) failed.push(`${r.status()} ${pathOnly(r.url())}`);
    const names = r.headerValue('set-cookie').then((header) => {
      for (const line of header?.split('\n') ?? []) {
        setCookies.push(`${pathOnly(r.url())} ${line.split('=')[0]?.trim() ?? ''}`);
      }
    });
    // WHY: a response of a page that closed meanwhile has no headers to read; it set no cookie we could see.
    pending.push(names.catch(() => undefined));
  });
  page.on('console', (m) => {
    if (!isPageError(m) || options.ignoreConsole?.(m)) return;
    problems.push(redactTokens(`${m.text()} (${m.location().url})`));
  });
  page.on('pageerror', (e) => problems.push(redactTokens(e.message)));
  const record: FlowRecord = {
    failed,
    problems,
    setCookies,
    requests: tracked.requests,
    platformFailed,
    step: 'start',
    settled: async () => void (await Promise.all(pending)),
    explain: (error, facts = {}) => {
      const cause = redactedCopy(error);
      const seen = JSON.stringify({ failed, platformFailed, problems, setCookies, ...facts });
      const listed = `requests (oldest first):\n  ${tracked.listed().join('\n  ')}`;
      const message = `the flow failed at "${record.step}": ${cause.name}: ${cause.message.split('\n')[0]} ${seen}\n${listed}`;
      return new Error(redactTokens(message), { cause });
    },
    run: async (steps, facts = async () => ({})) => {
      try {
        return await steps();
      } catch (error) {
        const known = await facts().catch((e: unknown) => ({ facts: `unreadable (${String(e)})` }));
        throw record.explain(error, { ...known, artifacts: await keepArtifacts(page, options) });
      }
    },
  };
  return record;
}
