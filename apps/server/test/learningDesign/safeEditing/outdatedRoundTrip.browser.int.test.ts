/**
 * Browser tests of a form that is older than the stored activity, in the portal (D-248): the real editor page is open
 * twice on one MultiChoice, both add to it in H5P's own form, and both press «Lagre». The second save stores nothing and
 * asks; each choice is carried out: «Avbryt», «Lagre likevel» and «Lagre som ny versjon». A save that loses its turn to
 * another one says that the work is still there.
 * Canvas: ./outdatedCanvas.browser.int.test.ts; both questions in turn: ./outdatedThenReset.browser.int.test.ts.
 *
 * Spec: PROD-013, UD-006, UD-013
 */
import type { Browser } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../../src/i18n/translate.js';
import { saveOutdatedMessages } from '../../../src/learningDesign/safeEditing/saveOutdatedMessages.js';
import { describeWithBrowser } from '../../support/browser.js';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { describeWithServices } from '../../support/services.js';
import { eventually } from './editorSaveDialogBench.js';
import { portalEditor } from './saveChoiceAsked.js';
import { addOption, focusedIn, pressSave, type FramedEditor } from './saveChoiceBench.js';
import { openSafeEditingBench, type SafeEditingBench } from './safeEditingBench.js';

const TEXTS = saveOutdatedMessages('nn', false);
const SAVED = t('page.editor.saved', {}, 'nn');
const DIALOG = '#hvl-save-outdated';

/** Waits until the status region has said `text`, and gives what had focus then. */
const told = (editor: FramedEditor, text: string) =>
  eventually(() => editor.statusLog().then((log) => log.find((entry) => entry.text === text)?.focus));
const statuses = (editor: FramedEditor) => editor.requests.map((r) => [r.method, r.status]);

describeWithServices('[PROD-013] two forms of one activity in the portal', () => {
  describeWithRealPackages('[PROD-013] a real activity', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());

    const optionsOf = (params: unknown) => (params as { answers: unknown[] }).answers.length;
    const storedOptions = async (id: string) => optionsOf((await bench.stored(id)).params);

    /** Two open forms of one draft: the first adds an option and saves, the second adds two and is asked. */
    const askedSecond = async (browser: Browser) => {
      const mc = await bench.importExample('H5P.MultiChoice');
      const first = await portalEditor(browser, bench, mc.id);
      const second = await portalEditor(browser, bench, mc.id);
      const ofFirst = await addOption(first.form);
      await pressSave(first);
      await told(first, SAVED).toBeDefined();
      await addOption(second.form);
      const ofSecond = await addOption(second.form);
      await pressSave(second);
      await second.tool.locator(`${DIALOG}[open]`).waitFor({ timeout: 20_000 });
      const close = () => Promise.all([first.close(), second.close()]);
      return { mc, first, second, ofFirst, ofSecond, close };
    };

    describeWithBrowser('[UD-006] the question on the real editor page', (browser) => {
      it('[PROD-013] the second save asks with focus on «Avbryt», which keeps both the stored version and the form', async () => {
        // Arrange
        const { mc, second, ofFirst, ofSecond, close } = await askedSecond(browser());
        const initial = await focusedIn(second.tool);
        // Act
        await second.page.keyboard.press('Escape');
        await told(second, TEXTS.cancelled).toBe('hvl-editor-save');
        const inForm = await second.form.locator('fieldset.field-name-answer').count();
        await pressSave(second);
        await second.tool.locator(`${DIALOG}[open]`).waitFor({ timeout: 20_000 });
        // Assert
        expect(initial).toBe('hvl-save-outdated-cancel');
        expect(await second.tool.locator(`${DIALOG}-title`).textContent()).toBe(TEXTS.title);
        expect(await second.tool.locator(`${DIALOG}-text`).textContent()).toBe(TEXTS.body);
        expect([await storedOptions(mc.id), inForm]).toEqual([ofFirst, ofSecond]);
        expect(statuses(second)).toEqual([
          ['PUT', 409],
          ['PUT', 409],
        ]);
        expect((await second.messages()).slice(0, 2)).toEqual([
          { type: 'hvli:modal-open' },
          { type: 'hvli:modal-closed' },
        ]);
        await close();
      }, 240_000);

      it('[PROD-013] «Lagre likevel» replaces the stored version and says so, and now the first form is asked', async () => {
        // Arrange
        const { mc, first, second, ofSecond, close } = await askedSecond(browser());
        // Act
        await second.tool.click(`${DIALOG}-anyway`);
        await told(second, TEXTS.savedAnyway).toBe('hvl-editor-save');
        const replaced = await storedOptions(mc.id);
        await pressSave(second);
        await told(second, SAVED).toBeDefined();
        await pressSave(first);
        await first.tool.locator(`${DIALOG}[open]`).waitFor({ timeout: 20_000 });
        // Assert
        expect(replaced).toBe(ofSecond);
        expect(statuses(second).map(([, status]) => status)).toEqual([409, 200, 200]);
        expect(await storedOptions(mc.id)).toBe(ofSecond);
        await close();
      }, 240_000);

      it('[PROD-013] «Lagre som ny versjon» keeps both, and asks the page to open the new one', async () => {
        // Arrange
        const { mc, second, ofFirst, ofSecond, close } = await askedSecond(browser());
        // Act
        await second.tool.click(`${DIALOG}-copy`);
        await told(second, TEXTS.savedAsCopy ?? '').toBe('hvl-editor-save');
        // Assert
        const copies = await bench.tb.db.h5PContent.findMany({ where: { sourceContentId: mc.id } });
        expect(copies.map((copy) => [copy.status, copy.visibility, optionsOf(copy.params)])).toEqual([
          ['draft', 'private', ofSecond],
        ]);
        expect(await storedOptions(mc.id)).toBe(ofFirst);
        expect((await second.messages()).at(-1)).toEqual({
          type: 'hvli:content-copied',
          contentId: copies[0]?.id,
        });
        await close();
      }, 240_000);

      it('[UD-013] a save that lost its turn says that the work is still there, and it is', async () => {
        // Arrange: the server answers as it does when another save or a publish holds the activity for too long
        const mc = await bench.importExample('H5P.MultiChoice');
        const editor = await portalEditor(browser(), bench, mc.id);
        const options = await addOption(editor.form);
        const errorCode = 'hvl:content-changed';
        const message = t('error.contentChanged', {}, 'nn');
        await editor.page.route(/\/h5p\/content\/[^/]+$/, (route) =>
          route.fulfill({ status: 409, json: { success: false, errorCode, httpStatusCode: 409, message } }),
        );
        // Act
        await pressSave(editor);
        await told(editor, t('page.editor.saveBusy', {}, 'nn')).toBeDefined();
        await editor.page.unroute(/\/h5p\/content\/[^/]+$/);
        await pressSave(editor);
        await told(editor, SAVED).toBeDefined();
        // Assert
        expect(await storedOptions(mc.id)).toBe(options);
        await editor.close();
      }, 180_000);
    });
  });
});
