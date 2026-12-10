/**
 * axe and the keyboard on the views that archive, restore and hand over activities (D-181, D-182): the
 * «Arkiver» (Archive) question on an activity's **Deling** (Sharing) tab, «Arkivert» (Archived) on the start
 * page, and the admin page with its hand-over dialog, in the light theme and with forced colours, at desktop
 * and phone width: no serious or critical violation; each dialog is the browser's own modal, named by its
 * question, and gives focus back to the button that opened it; after a restore on the admin page the focus is
 * on the row's first button, since the pressed one has left the row (D-190); the admin page is refused to an
 * author who is not an admin.
 *
 * Spec: UD-030, PROD-016, PROD-017, UD-006, UD-008
 */
import type { Page } from 'playwright-core';
import { describe, expect, it } from 'vitest';
import { ADMIN_KEY, signInRunAuthor, type BrowserStorage } from '../test/support/runFeideAuthor.js';
import { describeA11y, type A11yEnv } from './support/a11ySuite.js';
import { scanPage } from './support/axeScan.js';
import { COLOUR_MODES } from './support/catalogue.js';
import { openWebPage } from './support/pages.js';
import { expectOnlyRecorded } from './support/upstreamFindings.js';

const WIDTHS = [
  ['desktop', { width: 1280, height: 900 }],
  ['phone', { width: 390, height: 844 }],
] as const;

describeA11y('[UD-030] axe and the keyboard on archiving and the admin page', (env) => {
  let admin: BrowserStorage | undefined;
  /** The run's admin, signed in once (../test/support/runFeideAuthor.ts `ADMIN_KEY`). */
  const adminStorage = async ({ app, browser }: A11yEnv) =>
    (admin ??= await signInRunAuthor(browser, app.tb, ADMIN_KEY));
  /** An activity of the run author, archived a day ago; it is never opened, so its row alone is enough. */
  const archivedActivity = async ({ app }: A11yEnv, title: string) =>
    app.tb.db.h5PContent.create({
      data: {
        title,
        mainLibrary: 'H5P.MultiChoice',
        params: {},
        metadata: { title, mainLibrary: 'H5P.MultiChoice' },
        ownerUserId: app.authorId,
        archivedAt: new Date(Date.now() - 86_400_000),
      },
    });
  /** Presses a button, waits for the dialog it opens, and checks focus goes back to the button on Escape. */
  const dialogRoundTrip = async (page: Page, button: string, dialogName: RegExp) => {
    const opener = page.getByRole('button', { name: button }).first();
    await opener.click();
    const dialog = page.getByRole('dialog', { name: dialogName });
    await dialog.waitFor();
    const modal = await dialog.evaluate((element) => element.matches('dialog:modal'));
    return {
      modal,
      close: async () => {
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'detached' });
        return opener.evaluate((element) => element === document.activeElement);
      },
    };
  };

  describe.each(COLOUR_MODES)('%s', (mode, forcedColors) => {
    it.each(WIDTHS)('[PROD-016] the «Arkiver» question on the Deling tab, %s', async (width, viewport) => {
      // Arrange
      const { app, browser } = env();
      const context = await browser.newContext({ forcedColors, viewport, storageState: app.authorStorage });
      const page = await openWebPage(context, app.base, `/aktivitet/${app.draftId}?fane=sharing`);
      await page.getByRole('heading', { name: 'Arkiver aktiviteten' }).waitFor({ timeout: 30_000 });
      // Act
      const opened = await dialogRoundTrip(page, 'Arkiver', /^Arkivere «/);
      const report = await scanPage(page, `${mode}, ${width}: the archive question`);
      const focusBack = await opened.close();
      // Assert
      expectOnlyRecorded(report, []);
      expect([opened.modal, focusBack]).toEqual([true, true]);
      await context.close();
    });

    it.each(WIDTHS)('[PROD-016] «Arkivert» on the start page, %s', async (width, viewport) => {
      // Arrange
      const { app, browser } = env();
      await archivedActivity(env(), `Arkivert ${mode} ${width}`);
      const context = await browser.newContext({ forcedColors, viewport, storageState: app.authorStorage });
      const page = await openWebPage(context, app.base, '/');
      // Act
      await page.getByRole('region', { name: 'Arkivert' }).waitFor({ timeout: 30_000 });
      const report = await scanPage(page, `${mode}, ${width}: the start page with «Arkivert»`);
      // Assert
      expectOnlyRecorded(report, []);
      expect(
        await page.getByRole('button', { name: `Hent fram att «Arkivert ${mode} ${width}»` }).isVisible(),
      ).toBe(true);
      await context.close();
    });

    it.each(WIDTHS)('[PROD-017] the admin page and its hand-over dialog, %s', async (width, viewport) => {
      // Arrange
      const { app, browser } = env();
      const context = await browser.newContext({
        forcedColors,
        viewport,
        storageState: await adminStorage(env()),
      });
      const page = await openWebPage(context, app.base, '/admin');
      await page.getByRole('table', { name: /^Alle aktivitetar/ }).waitFor({ timeout: 30_000 });
      // Act
      const pageReport = await scanPage(page, `${mode}, ${width}: the admin page`);
      const opened = await dialogRoundTrip(page, 'Overlat', /^Overlate «/);
      const dialogReport = await scanPage(page, `${mode}, ${width}: the hand-over dialog`);
      const focusBack = await opened.close();
      // Assert
      expectOnlyRecorded(pageReport, []);
      expectOnlyRecorded(dialogReport, []);
      expect([opened.modal, focusBack]).toEqual([true, true]);
      await context.close();
    });
  });

  it('[UD-006] after a restore on the admin page, the focus is on that row’s first button', async () => {
    // Arrange
    const { app, browser } = env();
    const title = 'Fokus etter henting';
    await archivedActivity(env(), title);
    const context = await browser.newContext({ storageState: await adminStorage(env()) });
    const page = await openWebPage(context, app.base, '/admin');
    const restore = page.getByRole('button', { name: `Hent fram att «${title}»` });
    await restore.waitFor({ timeout: 30_000 });
    // Act: the keyboard presses «Hent fram att» (Restore), which then leaves the row
    await restore.focus();
    await page.keyboard.press('Enter');
    await restore.waitFor({ state: 'detached', timeout: 30_000 });
    const focused = () =>
      page.evaluate(() => document.activeElement?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
    // Assert
    await expect.poll(focused, { timeout: 15_000 }).toBe(`Overlat «${title}»`);
    expect(await page.getByRole('button', { name: `Arkiver «${title}»` }).isVisible()).toBe(true);
    await context.close();
  });

  it('[PROD-017] an author who is not an admin is told the admin page is for admins, and gets no table', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ storageState: app.authorStorage });
    // Act
    const page = await openWebPage(context, app.base, '/admin');
    const alert = page.getByRole('alert').filter({ hasText: 'Berre administratorar kan opne denne sida.' });
    await alert.waitFor({ timeout: 30_000 });
    // Assert
    expect(await page.getByRole('table').count()).toBe(0);
    expect(await page.getByRole('link', { name: 'Administrasjon' }).count()).toBe(0);
    await context.close();
  });
});
