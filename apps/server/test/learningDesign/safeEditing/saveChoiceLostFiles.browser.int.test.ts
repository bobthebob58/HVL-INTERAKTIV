/**
 * Browser test of the notice about files that no longer exist while the author meets the save choice, on the real
 * editor page in the portal. The list stays until a save is stored: through the open dialog, «Avbryt» (Cancel) and a
 * refused «Lagre som ny versjon» (Save as a new version). While the edit is not stored, nothing says that everything
 * else is saved. «Nullstill framgangen og lagre» (Reset the progress and save) stores it and shows the notice afresh.
 *
 * Spec: H5P-006, PROD-007, PROD-013, UD-006, UD-013
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../../src/i18n/translate.js';
import { saveChoiceMessages } from '../../../src/learningDesign/safeEditing/saveChoiceMessages.js';
import { describeWithBrowser } from '../../support/browser.js';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { describeWithServices } from '../../support/services.js';
import { askedSave } from './saveChoiceAsked.js';
import { addOption, pressSave, type FramedEditor } from './saveChoiceBench.js';
import { openSafeEditingBench, type BenchActivity, type SafeEditingBench } from './safeEditingBench.js';

const TEXTS = saveChoiceMessages('nn', false);
const PIECE = 'Biletfil i Bilete «Bryggen»';
const NOTICE = [t('page.lostFiles.heading'), t('page.lostFiles.body'), `⚠ Manglar: ${PIECE}`];
const UNSAVED_NOTICE = [NOTICE[0], NOTICE[2]];
const PICTURE = {
  library: 'H5P.Image 1.1',
  metadata: { title: 'Bryggen', license: 'U' },
  params: { file: { path: 'images/borte.png', mime: 'image/png', width: 4, height: 3 }, alt: 'Bryggen' },
};

describeWithServices('[H5P-006] files that are gone and the save choice', () => {
  describeWithRealPackages('[H5P-006] a real activity with another learner’s progress', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());
    const withLostPicture = async (mc: BenchActivity) => {
      const { status } = await bench.save(mc, { ...mc.params, media: { type: PICTURE } });
      expect(status).toBe(200);
    };
    /** What the page says: the status text, the notice and the errors that are in view. */
    const pageSays = async ({ tool }: FramedEditor) => ({
      status: await tool.textContent('#hvl-editor-status'),
      notice: await tool
        .locator('#hvl-editor-lost :is(h2, h2 + p, li p)')
        .filter({ visible: true })
        .allTextContents(),
      errors: await tool.locator('#hvl-editor-findings li p').allTextContents(),
    });
    const answered = async (editor: FramedEditor, choice: string, status: string) => {
      await editor.tool.click(`#hvl-save-choice-${choice}`);
      await expect
        .poll(() => editor.tool.textContent('#hvl-editor-status'), { timeout: 60_000 })
        .toBe(status);
      return pageSays(editor);
    };

    describeWithBrowser('[UD-013] on the real editor page', (browser) => {
      it('[H5P-006] [PROD-013] the list stays until the edit is stored, and never says that it is', async () => {
        // Arrange: a stored save has shown the notice, and another learner has begun since
        const { mc, editor } = await askedSave(browser(), bench, 'mouse', withLostPicture);
        const stored = `${TEXTS.resetAndSaved} ${t('page.lostFiles.saved', { count: 1 })}`;
        const first = await answered(editor, 'reset', stored);
        await bench.addOtherLearnersState(mc);
        await addOption(editor.form);
        const ask = async () => {
          await pressSave(editor);
          await editor.tool.locator('dialog[open]').waitFor();
        };
        // Act
        await ask();
        const asked = await pageSays(editor);
        const cancelled = await answered(editor, 'cancel', TEXTS.cancelled);
        await ask();
        const refusal = t('learningDesign.error.copyFilesGone');
        const refused = await answered(editor, 'copy', refusal);
        await ask();
        const last = await answered(editor, 'reset', stored);
        // Assert
        expect(first).toEqual({ status: stored, notice: NOTICE, errors: [] });
        expect(asked).toEqual({ status: '', notice: UNSAVED_NOTICE, errors: [] });
        expect(cancelled).toEqual({ ...asked, status: TEXTS.cancelled });
        const errors = [`✗ Feil: ${PIECE} finst ikkje lenger`];
        expect(refused).toEqual({ status: refusal, notice: UNSAVED_NOTICE, errors });
        expect(last).toEqual(first);
        await editor.close();
      }, 300_000);
    });
  });
});
