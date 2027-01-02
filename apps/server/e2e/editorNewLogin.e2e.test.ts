/**
 * End-to-end test of saving from a form that was open while the login ended (D-249), on the built web app with H5P's real
 * editor: the refused save says what to do and keeps the form; once the same person has signed in in another tab, «Lagre»
 * (Save) stores the work. When somebody else signs in, nothing is stored for either of them and nothing is sent again.
 * The page's proof and token stay out of addresses, storage and the log.
 *
 * Spec: AUTH-003, H5P-006, UD-013
 */
import { chromium, type Browser, type Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../src/i18n/translate.js';
import { endSession, recordSaves, signInInNewTab } from '../test/support/newLogin.js';
import { openRealWebApp, type RealWebApp } from '../test/support/realWebApp.js';
import { describeWithRealWebApp } from '../test/support/realWebAppPrerequisites.js';
import { AUTHOR_KEY } from '../test/support/runFeideAuthor.js';
import { pressEditorSave } from './support/editorSave.js';
import { editorFrames } from './support/portalFrames.js';
import { COLLEAGUE_KEY, signInColleague, type Colleague } from './support/runColleague.js';

const LONG = 60_000;
const TEXT = 'Skrive før økta gjekk ut';
const SIGN_IN = t('page.editor.signIn', {}, 'nn');

describeWithRealWebApp('[AUTH-003] saving after a new login', () => {
  let browser: Browser;
  let app: RealWebApp;
  let colleague: Colleague;
  beforeAll(async () => {
    browser = await chromium.launch();
    app = await openRealWebApp(browser);
    colleague = await signInColleague(browser, app.tb);
  }, 240_000);
  afterAll(async () => {
    await app?.close();
    await browser?.close();
  });

  const storedTitle = async () =>
    (await app.tb.db.h5PContent.findUniqueOrThrow({ where: { id: app.draftId } })).title;
  /** The author's activity page on «Rediger», with a title that is not saved, and the session gone. */
  const signedOut = async (text: string) => {
    // WHY: a sign-in of an earlier test in this file replaced the session the storage was taken with.
    const context = await browser.newContext();
    await signInInNewTab(app.tb, context, AUTHOR_KEY);
    const page = await context.newPage();
    await page.goto(`${app.base}/aktivitet/${app.draftId}?fane=edit`);
    const { editor, form } = await editorFrames(page, app.draftId);
    const title = form.locator('.field-name-extraTitle input').first();
    await title.fill(text);
    const answered = recordSaves(page);
    await endSession(app.tb, context);
    const save = () => pressEditorSave(page, editor, app.draftId);
    const status = editor.locator('#hvl-editor-status');
    return { context, page, editor, title, answered, save, status };
  };
  const saved = (page: Page) =>
    page.waitForResponse((r) => r.request().method() === 'PUT' && r.ok(), { timeout: LONG });

  it('[AUTH-003] says that nothing is saved, keeps the form, and stores it once the person has signed in by the link', async () => {
    // Arrange
    const { context, page, editor, title, answered, save, status } = await signedOut(TEXT);
    const link = editor.getByRole('link', { name: SIGN_IN });
    const before = [await storedTitle(), await link.count()];
    // Act
    await save();
    await expect.poll(() => status.textContent(), { timeout: LONG }).toBe(t('page.editor.signedOut'));
    await link.waitFor();
    const whileOut = [await title.inputValue(), await storedTitle()];
    await signInInNewTab(app.tb, context, AUTHOR_KEY, async () => {
      const opened = context.waitForEvent('page');
      await link.press('Enter');
      return opened;
    });
    const stored = saved(page);
    await save();
    await stored;
    // Assert
    expect(before[1]).toBe(0);
    expect(whileOut).toEqual([TEXT, before[0]]);
    await expect.poll(() => status.textContent(), { timeout: LONG }).toBe(t('page.editor.saved'));
    expect([await storedTitle(), await link.count()]).toEqual([TEXT, 0]);
    const put = { method: 'PUT', path: `/h5p/content/${app.draftId}` };
    expect(answered).toEqual([
      { ...put, status: 401 },
      { ...put, status: 401 },
      { method: 'GET', path: '/auth/session', status: 200 },
      { ...put, status: 200 },
    ]);
    await context.close();
  }, 240_000);

  it('[AUTH-003] stores nothing for either person when somebody else has signed in, and sends nothing again', async () => {
    // Arrange
    const owned = () => app.tb.db.h5PContent.count({ where: { ownerUserId: colleague.userId } });
    const { context, title, answered, save, status } = await signedOut('Ikkje for andre');
    const before = [await storedTitle(), await owned()];
    await signInInNewTab(app.tb, context, COLLEAGUE_KEY);
    // Act
    await save();
    // Assert
    await expect.poll(() => status.textContent(), { timeout: LONG }).toBe(t('page.editor.someoneElse'));
    expect(answered.map(({ method, status }) => `${method} ${status}`)).toEqual(['PUT 401', 'GET 200']);
    expect([await storedTitle(), await owned()]).toEqual(before);
    expect(await title.inputValue()).toBe('Ikkje for andre');
    await context.close();
  }, 240_000);

  it('[AUTH-003] the page’s proof and the new token are in no address, storage or log line', async () => {
    // Arrange
    const { context, page, editor, save, status } = await signedOut('Ikkje i loggen');
    const addresses: string[] = [];
    page.on('request', (request) => addresses.push(request.url()));
    await signInInNewTab(app.tb, context, AUTHOR_KEY);
    const answer = page.waitForResponse((r) => new URL(r.url()).pathname === '/auth/session');
    // Act
    await save();
    const request = (await answer).request();
    const proof = (await request.allHeaders())['x-hvli-person-proof'] ?? '';
    const { csrfToken } = (await (await answer).json()) as { csrfToken: string };
    await expect.poll(() => status.textContent(), { timeout: LONG }).toBe(t('page.editor.saved'));
    // Assert
    const stores = await editor.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));
    expect([proof.length, csrfToken.length > 20]).toEqual([66, true]);
    for (const secret of [proof, csrfToken]) {
      expect(addresses.filter((address) => address.includes(secret))).toEqual([]);
      expect(stores).not.toContain(secret);
      expect(app.tb.logs.filter((line) => line.includes(secret))).toEqual([]);
    }
    await context.close();
  }, 240_000);
});
