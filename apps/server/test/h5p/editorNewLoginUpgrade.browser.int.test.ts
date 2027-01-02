/**
 * Browser test of saving an activity whose content type has a newer minor version than the one it was stored with (D-249),
 * on the whole server with the real editor. H5P then fetches the newer version before it hands over the form, so that
 * request is the first one refused when the login has ended. The tab is never shown anew here: every save is one press on
 * «Lagre» (Save), which stores the work once or says why it does not, and can always be pressed again.
 *
 * Spec: AUTH-003, H5P-007, UD-006, UD-013
 */
import type { Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import {
  openSafeEditingBench,
  type SafeEditingBench,
} from '../learningDesign/safeEditing/safeEditingBench.js';
import { describeWithBrowser } from '../support/browser.js';
import { SLOW } from '../support/columnForm.js';
import { endSession, recordSaves, recordTypes, signInInNewTab } from '../support/newLogin.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { AUTHOR_KEY } from '../support/runFeideAuthor.js';
import { describeWithServices } from '../support/services.js';

const SAVE = '#hvl-editor-save:enabled';
const TEXT = 'Skrive før økta gjekk ut';
/** The script of H5P's that changes a form to a newer version. */
const UPGRADE_SCRIPT = /h5p-content-upgrade-process\.js/;
/** Another mock Feide user than the author. */
const SOMEBODY_ELSE = 'student';
const says = (page: Page, text: string) =>
  expect.poll(() => page.locator('#hvl-editor-status').textContent(), { timeout: SLOW }).toBe(text);

describeWithServices('[AUTH-003] saving an activity whose content type has a newer version', () => {
  describeWithRealPackages('[AUTH-003] a «Kolonne»', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());

    describeWithBrowser('[AUTH-003] in Chromium', (browser) => {
      /** The author's form with a title that is not stored, and what its page asks for from then on; `gone` never comes. */
      const written = async (type = 'H5P.Column', gone?: RegExp) => {
        const { id } = await bench.importExample(type);
        const context = await browser().newContext();
        context.setDefaultTimeout(SLOW);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        const page = await context.newPage();
        if (gone) await page.route(gone, (route) => route.abort());
        await page.goto(`${bench.tb.toolUrl}/h5p/edit/${id}`);
        const form = await builtEditor(page);
        const title = form.locator('.field-name-extraTitle input').first();
        await title.fill(TEXT);
        const [saves, types] = [recordSaves(page), recordTypes(page)];
        const stored = async () =>
          (await bench.tb.db.h5PContent.findUniqueOrThrow({ where: { id } })).title === TEXT;
        const save = () => page.locator(SAVE).press('Enter');
        const link = page.getByRole('link', { name: t('page.editor.signIn'), exact: true });
        const statuses = () => saves.map(({ method, status }) => `${method} ${status}`);
        return { context, page, title, types, stored, save, link, statuses };
      };

      it('[UD-013] says that the person is signed out, and stores the work once after the new login', async () => {
        // Arrange
        const { context, page, title, types, stored, save, link, statuses } = await written();
        await endSession(bench.tb, context);
        // Act
        await save();
        await says(page, t('page.editor.signedOut'));
        const whileOut = [await link.count(), await stored(), await title.inputValue(), ...types];
        await page.locator(SAVE).waitFor();
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        await save();
        await says(page, t('page.editor.saved'));
        // Assert
        expect(whileOut).toEqual([1, false, TEXT, expect.stringMatching(/^H5P\.Column \S+ 401$/)]);
        expect([await stored(), await link.count()]).toEqual([true, 0]);
        expect(statuses()).toEqual(['GET 401', 'GET 200', 'PUT 200']);
        await context.close();
      }, 400_000);

      it('[AUTH-003] one press stores the work once when the same person has signed in again', async () => {
        // Arrange
        const { context, page, types, stored, save, statuses } = await written();
        await endSession(bench.tb, context);
        await signInInNewTab(bench.tb, context, AUTHOR_KEY);
        // Act
        await save();
        await says(page, t('page.editor.saved'));
        // Assert
        expect(types.slice(0, 2)).toEqual([expect.stringMatching(/ 401$/), expect.stringMatching(/ 200$/)]);
        expect(await stored()).toBe(true);
        expect(statuses()).toEqual(['GET 200', 'PUT 200']);
        await context.close();
      }, 400_000);

      it('[AUTH-003] stores nothing when somebody else has signed in, and asks for nothing again', async () => {
        // Arrange
        const { context, page, title, types, stored, save, statuses } = await written();
        await endSession(bench.tb, context);
        await signInInNewTab(bench.tb, context, SOMEBODY_ELSE);
        // Act
        await save();
        await says(page, t('page.editor.someoneElse'));
        await page.locator(SAVE).waitFor();
        // Assert
        expect(types).toEqual([expect.stringMatching(/ 401$/)]);
        expect([await stored(), await title.inputValue()]).toEqual([false, TEXT]);
        expect(statuses()).toEqual(['GET 200']);
        await context.close();
      }, 400_000);

      it.each([
        ['the network is gone', /.*/],
        ['the request for the type is cut off', /action=libraries.*machineName=/],
      ])(
        '[UD-006] can be pressed again when %s',
        async (_why, gone) => {
          // Arrange
          const { context, page, stored, save, statuses } = await written();
          await page.route(gone, (route) => route.abort());
          // Act
          await save();
          await says(page, t('page.editor.saveFailed'));
          const whileGone = await stored();
          await page.unroute(gone);
          await save();
          await says(page, t('page.editor.saved'));
          // Assert
          expect([whileGone, await stored()]).toEqual([false, true]);
          expect(statuses()).toEqual(['PUT 200']);
          await context.close();
        },
        400_000,
      );

      it('[UD-006] can be pressed again when the script for a newer version was gone from the opening on', async () => {
        // Arrange
        const { context, page, stored, save, statuses } = await written('H5P.Column', UPGRADE_SCRIPT);
        // Act
        await save();
        await says(page, t('page.editor.saveFailed'));
        const whileGone = await stored();
        await page.unroute(UPGRADE_SCRIPT);
        await save();
        await says(page, t('page.editor.saved'));
        // Assert
        expect([whileGone, await stored(), statuses()]).toEqual([false, true, ['PUT 200']]);
        await context.close();
      }, 400_000);

      it('[UD-006] stores an activity without a newer version also when that script never comes', async () => {
        const { context, page, stored, save } = await written('H5P.MultiChoice', UPGRADE_SCRIPT);
        await save();
        await says(page, t('page.editor.saved'));
        expect(await stored()).toBe(true);
        await context.close();
      }, 400_000);
    });
  });
});
