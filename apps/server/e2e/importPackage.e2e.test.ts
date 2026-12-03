/**
 * End-to-end test of bringing in an .h5p file on «Ny aktivitet», in Chromium on the built web app with the real
 * content types (D-195): the signed-in Feide author opens the «Last opp» tab of H5P's type chooser. A file that
 * needs a type in a version that is not installed is refused with a message that names it. A file whose type is
 * installed, with another last digit and other program code in its library folder, is taken in: H5P's editor
 * sends the uploaded content back to be fitted (`ajax?action=filter`, as form data), says that the file was
 * uploaded and opens its form with the content, the title and a button label with their quotation marks whole.
 * «Lagre» stores the content as the author's draft and the page moves to the activity. The installed type's
 * files are as they were. The whole server with the built web app (../test/support/realWebApp.ts).
 *
 * Spec: SEC-003, SEC-008, H5P-002
 */
import { chromium, type Browser, type Frame, type Page, type Response } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../src/i18n/translate.js';
import { recordFlow } from '../test/support/flowRecorder.js';
import { buildH5pPackage, removeBuiltPackages } from '../test/support/h5pPackageBuilder.js';
import { openRealWebApp, type RealWebApp } from '../test/support/realWebApp.js';
import { describeWithRealWebApp } from '../test/support/realWebAppPrerequisites.js';
import { MULTI_CHOICE } from '../test/support/tenTypeLibraries.js';
import { frameAt } from './support/portalFrames.js';

const TITLE = 'Celler "1"';
const LABEL = 'Sjekk "svaret"';
const MC = { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16 };
const feedback = { tip: '', chosenFeedback: '', notChosenFeedback: '' };
/** Content as H5P.com writes it for a Multiple Choice, with a setting the installed type does not know. */
const PARAMS = {
  question: '<p>Kva er ei celle?</p>',
  answers: [
    { text: '<div>Den minste levande eininga</div>', correct: true, tipsAndFeedback: feedback },
    { text: '<div>Eit organ</div>', correct: false, tipsAndFeedback: feedback },
  ],
  UI: { checkAnswerButton: LABEL },
  notInThisVersion: 'x',
};
const h5pJson = JSON.stringify({
  title: TITLE,
  language: 'nn',
  mainLibrary: MC.machineName,
  embedTypes: ['iframe'],
  license: 'U',
  preloadedDependencies: [MC],
});
const REFUSED = t('upload.package.librariesNotInstalled', { libraries: 'H5P.MultiChoice 1.17' }, 'nn');
const UPLOADED = 'Sjå over aktiviteten før du lagrar.';

/** H5P's form frame inside the new-activity page, once its type chooser is there. */
async function chooserOf(page: Page): Promise<{ editor: Frame; form: Frame }> {
  const editor = await frameAt(page, '/h5p/new');
  const iframe = await editor.waitForSelector('iframe.h5p-editor-iframe', { timeout: 60_000 });
  const form = await iframe.contentFrame();
  if (!form) throw new Error("H5P's editor frame did not load");
  await form.locator('.h5p-hub-tab-button').first().waitFor({ timeout: 60_000 });
  return { editor, form };
}

/** Chooses a file on the «Last opp» tab and presses «Bruk»; answers the upload's response. */
async function upload(page: Page, form: Frame, file: string): Promise<Response> {
  const isUpload = (r: Response) => r.url().includes('action=library-upload');
  await form.locator('.h5p-hub-upload-form input[type="file"]').setInputFiles(file);
  const answered = page.waitForResponse(isUpload, { timeout: 60_000 });
  await form.locator('.h5p-hub-upload-form .h5p-hub-use-button').click();
  return answered;
}

describeWithRealWebApp('[SEC-003] a teacher brings in an .h5p file on «Ny aktivitet»', () => {
  let browser: Browser;
  let app: RealWebApp;
  beforeAll(async () => {
    browser = await chromium.launch();
    app = await openRealWebApp(browser);
  }, 240_000);
  afterAll(async () => {
    removeBuiltPackages();
    await app?.close();
    await browser?.close();
  });

  it('[SEC-003][SEC-008][H5P-002] another version is refused by name; a file that fits opens in the form, is saved as a draft and installs nothing', async () => {
    // Arrange: a file for another version, and one that fits but carries its own copy of the type
    const otherVersion = await buildH5pPackage({
      main: { ...MULTI_CHOICE, minorVersion: 17 },
      params: PARAMS,
    });
    const ownCopy = {
      ...MULTI_CHOICE,
      patchVersion: 0,
      files: { 'js/extra.js': 'window.fromThePackage = 1' },
    };
    const fits = await buildH5pPackage({ main: ownCopy, params: PARAMS, files: { 'h5p.json': h5pJson } });
    const storage = app.tb.runtime.editor.libraryManager.libraryStorage;
    const installed = async () => ({
      patch: (await storage.getLibrary(MC)).patchVersion,
      files: (await storage.listFiles(MC)).sort(),
    });
    const before = await installed();
    const context = await browser.newContext({ storageState: app.authorStorage });
    const page = await context.newPage();
    const flow = await recordFlow(page, app.base, {
      // WHY: Chromium logs the refused upload's status 403; the refusal itself is asserted below.
      ignoreConsole: (message) => /status of 403/.test(message.text()),
    });
    const seen = await flow.run(async () => {
      // Act: the «Last opp» tab, and a file for a version that is not installed
      flow.step = 'refused upload';
      await page.goto(`${app.base}/aktivitet/ny`);
      const { editor, form } = await chooserOf(page);
      await form.locator('.h5p-hub-tab-button a#h5p-hub-upload').click();
      const refused = await upload(page, form, otherVersion);
      const alert = form.locator('.h5p-hub-upload-wrapper [role="alert"]');
      await expect.poll(() => alert.textContent(), { timeout: 30_000 }).toContain('H5P.MultiChoice 1.17');
      const refusal = (await alert.textContent()) ?? '';
      // Act: a file that fits; the editor asks to have its content fitted and opens the form
      flow.step = 'accepted upload';
      const fitted = page.waitForResponse((r) => r.url().includes('action=filter'), { timeout: 60_000 });
      const accepted = await upload(page, form, fits);
      const fit = await fitted;
      await form.locator('.h5peditor-form .field').first().waitFor({ timeout: 60_000 });
      const message = (await form.locator('.h5p-hub-message').first().textContent()) ?? '';
      const read = () =>
        form
          .locator('.h5peditor-form input[type=text]')
          .evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));
      await expect.poll(read, { timeout: 45_000 }).toContain(LABEL);
      const texts = await read();
      const fromThePackage = await form.evaluate(() => 'fromThePackage' in window);
      // Act: «Lagre» stores it, and the page moves to the new activity
      flow.step = 'save';
      const isSave = (r: Response) =>
        r.request().method() === 'POST' && new URL(r.url()).pathname === '/h5p/content';
      let saved: Response | undefined;
      for (let attempt = 0; attempt < 5 && !saved; attempt++) {
        const answered = page.waitForResponse(isSave, { timeout: 10_000 }).catch(() => undefined);
        await editor.click('#hvl-editor-save', { timeout: 5_000 }).catch(() => undefined);
        saved = await answered;
      }
      await page.waitForURL(/\/aktivitet\/[0-9a-f-]{36}$/, { timeout: 60_000 });
      return { refused, refusal, accepted, fit, message, texts, fromThePackage, saved };
    });
    const contentId = new URL(page.url()).pathname.split('/').pop() ?? '';
    const row = await app.tb.db.h5PContent.findUniqueOrThrow({ where: { id: contentId } });
    const stored = row.params as unknown as typeof PARAMS;
    // Assert: the refusal names the type and version, in Nynorsk
    expect(seen.refused.status()).toBe(403);
    expect(seen.refusal).toBe(REFUSED);
    // Assert: the upload and the editor's request to fit its content were answered, and the form holds the content
    expect([seen.accepted.status(), seen.fit.status()]).toEqual([200, 200]);
    expect(seen.fit.request().headers()['content-type']).toMatch(/^multipart\/form-data/);
    expect(seen.message).toContain(UPLOADED);
    expect(seen.texts).toEqual(expect.arrayContaining([TITLE, LABEL]));
    // Assert: saved as the author's draft, with what the installed type describes and nothing else
    expect(seen.saved?.status()).toBe(201);
    expect(row).toMatchObject({ mainLibrary: 'H5P.MultiChoice', ownerUserId: app.authorId, status: 'draft' });
    expect((row.metadata as { title?: string }).title).toBe(TITLE);
    expect(stored.question).toContain('Kva er ei celle?');
    expect(stored.answers.map((answer) => answer.correct)).toEqual([true, false]);
    expect(stored.UI.checkAnswerButton).toBe(LABEL);
    expect(stored).not.toHaveProperty('notInThisVersion');
    // Assert: the package's own copy of the type was neither installed nor run
    expect(await installed()).toEqual(before);
    expect(before.files).not.toContain('js/extra.js');
    expect(seen.fromThePackage).toBe(false);
    // Assert: only the refused upload failed, and the flow saw no console error or page error
    expect(flow.failed).toEqual(['403 /h5p/ajax']);
    expect(flow.problems).toEqual([]);
    await context.close();
  }, 300_000);
});
