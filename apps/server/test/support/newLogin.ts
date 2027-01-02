/**
 * newLogin — what happens to a browser's sign-in while a form is open in one of its tabs: the session ends, somebody
 * signs in with the mock Feide in another tab, and the first tab is shown again.
 *
 * Why: the tests of saving after a new login (D-249) play the same steps with and without the web app around the editor.
 * Spec: AUTH-003, H5P-007
 * Invariants:
 *   - The session ends as it does after two hours: its row in Redis is gone and the browser still has the cookie.
 *   - The sign-in is a page navigation through the real login, callback and session, as a person's.
 *   - Playwright tells every page that it is shown, so a tab that is shown again is played by the browser's event in each
 *     of the page's documents, as a browser sends it.
 * Collaborators: ./appTestbed.ts, ../../src/auth/session/SessionStore.ts.
 * Tests: used by apps/server/test/h5p/editorNewLogin*.browser.int.test.ts,
 *   apps/server/test/h5p/editorAccessEnded.browser.int.test.ts, apps/server/e2e/editorNewLogin.e2e.test.ts and
 *   apps/server/a11y/axeSignedOutSave.a11y.test.ts
 */
import type { BrowserContext, Page } from 'playwright-core';
import { SESSION_COOKIE } from '../../src/auth/session/sessionCookies.js';
import { sessionRedisKey } from '../../src/auth/session/SessionStore.js';
import type { AppTestbed } from './appTestbed.js';

/** Ends the session of the browser's cookie, as two hours without a request do. */
export async function endSession(tb: AppTestbed, context: BrowserContext): Promise<void> {
  const sid = (await context.cookies()).find(({ name }) => name === SESSION_COOKIE)?.value;
  if (!sid || (await tb.redis.del(sessionRedisKey(sid))) !== 1) throw new Error('there is no session to end');
}

/**
 * Signs a mock Feide user in, in a new tab of the same browser.
 * @param tb - The test bed.
 * @param context - The browser.
 * @param key - The mock Feide user.
 * @param open - Opens the tab at the login; the ordinary login by default.
 */
export async function signInInNewTab(
  tb: AppTestbed,
  context: BrowserContext,
  key: string,
  open: () => Promise<Page> = async () => {
    const tab = await context.newPage();
    await tab.goto(`${tb.toolUrl}/auth/feide/login`);
    return tab;
  },
): Promise<void> {
  tb.mock.feide.nextLogin(key);
  const tab = await open();
  await tab.getByRole('button', { name: 'Logg ut' }).waitFor({ timeout: 60_000 });
  await tab.close();
}

/** Shows a page's tab again, and waits until the page has asked about its session and has the answer. */
export async function showAgain(page: Page): Promise<void> {
  const answered = page.waitForResponse((r) => isSessionQuestion(r.request()), { timeout: 30_000 });
  await showTab(page);
  await (await answered).finished();
}

/** Sends the browser's event of a tab that is shown to each document of the page. */
export async function showTab(page: Page): Promise<void> {
  for (const frame of page.frames())
    await frame.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
}

/** Whether a request is the editor page's question about its session: it carries the page's proof. */
export const isSessionQuestion = (request: { url(): string; headers(): Record<string, string> }): boolean =>
  new URL(request.url()).pathname === '/auth/session' && 'x-hvli-person-proof' in request.headers();

/** A request a page sent, with the status it was answered with. */
export interface Answered {
  readonly method: string;
  readonly path: string;
  readonly status: number;
}

/** Records, in order, the page's saves and its questions about its session. */
export function recordSaves(page: Page): Answered[] {
  const answered: Answered[] = [];
  page.on('response', (response) => {
    const request = response.request();
    const path = new URL(request.url()).pathname;
    const save = path.startsWith('/h5p/content') && ['PUT', 'POST'].includes(request.method());
    if (save || isSessionQuestion(request))
      answered.push({ method: request.method(), path, status: response.status() });
  });
  return answered;
}

/** Records, in order, the content types H5P asks for on a page, each with the status it was answered with. */
export function recordTypes(page: Page): string[] {
  const asked: string[] = [];
  page.on('response', (response) => {
    const query = new URL(response.url()).searchParams;
    const [name, major, minor] = ['machineName', 'majorVersion', 'minorVersion'].map((key) => query.get(key));
    if (name) asked.push(`${name} ${major}.${minor} ${response.status()}`);
  });
  return asked;
}
