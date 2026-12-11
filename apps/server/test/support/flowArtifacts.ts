/**
 * flowArtifacts — the files a failed browser flow keeps on disk: a screenshot of every open tab of the flow and the
 * server's last log lines, named after the test.
 *
 * Why: a wait that times out leaves a message, but not what the pages looked like or what the server was doing at
 *      that moment. A flow can have more than one tab open (the Canvas tab, and the portal tab a teacher makes an
 *      activity in), and the tab the flow did not fail in often holds the reason. CI keeps the folder for a failed
 *      end-to-end part (D-214). The files hold test data only; the log lines and the reasons have their tokens
 *      removed, and a screenshot is the page as it was drawn, which nothing can clean afterwards.
 * Spec: NFR-004, DATA-009
 * Invariants:
 *   - Writing never throws: a file that could not be written is named with its reason, so the step's own error is
 *     never hidden.
 *   - The flow's own page is `<name>.png`; every other open tab of its context is `<name>-tab<n>.png`, numbered
 *     from 2 in the order those other tabs were opened. At most {@link MAX_TABS} tabs are pictured.
 *   - A screenshot is not redacted. It pictures the page and not the address bar, and a token a page itself
 *     printed would be the test server's or the mock Canvas's own, which no longer exists when the run has ended.
 *   - Every log line passes the caller's redaction before it is written.
 * Collaborators: ./flowRecorder.ts (the only user; it passes `redactTokens`), vitest (`expect.getState()` names the
 *   test), .github/workflows/ci.yml (uploads the folder when the end-to-end part fails).
 * Tests: apps/server/test/support/flowRecorder.browser.test.ts
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from 'playwright-core';
import { expect } from 'vitest';

/** Where a failed flow keeps its files: apps/server/var/, which git ignores. */
const ARTIFACT_DIR = fileURLToPath(new URL('../../var/e2e-artifacts/', import.meta.url));

/** How many server log lines are kept. */
export const KEPT_LOG_LINES = 80;

/** How many tabs are pictured at most; a flow that leaks tabs must not fill the folder. */
export const MAX_TABS = 6;

/** What a failed flow keeps, besides its screenshots. */
export interface FlowArtifactOptions {
  /** The server's log lines (the test bed's `logs`); the last {@link KEPT_LOG_LINES} are kept. */
  readonly serverLogs?: readonly string[];
  /** Where the files are written; apps/server/var/e2e-artifacts/ when left out. */
  readonly artifactDir?: string;
}

/** The current test's name, safe as a file name. */
const artifactName = (): string =>
  (expect.getState().currentTestName ?? 'flow')
    .replace(/[^\w.-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150) || 'flow';

/** The flow's page first, then the other open tabs of its context in the order they were opened. */
function tabsOf(page: Page): Page[] {
  const others = page
    .context()
    .pages()
    .filter((tab) => tab !== page && !tab.isClosed());
  return [page, ...others].slice(0, MAX_TABS);
}

/**
 * Writes a screenshot of every open tab of the flow and the server's last log lines.
 * @param page - The page that runs the flow.
 * @param options - The server log and the folder.
 * @param redact - Removes tokens from a log line or a reason.
 * @returns The folder and what was written, or why a file was not; never throws.
 * @spec NFR-004
 */
export async function keepArtifacts(
  page: Page,
  options: FlowArtifactOptions,
  redact: (text: string) => string,
): Promise<string> {
  const dir = options.artifactDir ?? ARTIFACT_DIR;
  const name = artifactName();
  const kept: string[] = [];
  const reason = (error: unknown) => redact(String(error).split('\n')[0] ?? '');
  await mkdir(dir, { recursive: true }).catch(() => undefined);
  for (const [index, tab] of tabsOf(page).entries()) {
    const file = index === 0 ? `${name}.png` : `${name}-tab${index + 1}.png`;
    try {
      await tab.screenshot({ path: join(dir, file), fullPage: true, timeout: 10_000 });
      kept.push(file);
    } catch (error) {
      kept.push(`no screenshot of tab ${index + 1} (${reason(error)})`);
    }
  }
  if (options.serverLogs) {
    const lines = options.serverLogs.slice(-KEPT_LOG_LINES).map((line) => redact(line.trimEnd()));
    await writeFile(join(dir, `${name}.log`), `${lines.join('\n')}\n`).then(
      () => kept.push(`${name}.log`),
      (error: unknown) => kept.push(`no log (${reason(error)})`),
    );
  }
  return `${dir}: ${kept.join(', ')}`;
}
