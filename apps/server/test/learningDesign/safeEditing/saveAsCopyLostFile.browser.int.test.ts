/**
 * Browser test of «Lagre som ny versjon» (Save as a new version) from a form whose picture no longer exists, on the
 * real editor page in the portal: no new version is made, the page says so and lists the piece with an icon and a word,
 * «Lagre» keeps focus, «Gå til feltet» (Go to the field) reaches the picture in the form, and the page around is not
 * told of a copy.
 *
 * Spec: PROD-007, PROD-013, UD-003, UD-006, UD-013
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../../src/i18n/translate.js';
import { describeWithBrowser } from '../../support/browser.js';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { describeWithServices } from '../../support/services.js';
import { askedSave } from './saveChoiceAsked.js';
import { focusedIn } from './saveChoiceBench.js';
import { openSafeEditingBench, type BenchActivity, type SafeEditingBench } from './safeEditingBench.js';

const REFUSED = t('learningDesign.error.copyFilesGone', {}, 'nn');
const LIST = '#hvl-editor-findings';
const PICTURE = {
  library: 'H5P.Image 1.1',
  metadata: { title: 'Bryggen i Bergen', license: 'U' },
  params: { file: { path: 'images/borte.png', mime: 'image/png', width: 4, height: 3 }, alt: 'Bryggen' },
};

describeWithServices('[PROD-007] a new version whose file is gone, in the portal', () => {
  describeWithRealPackages('[PROD-007] a real activity with another learner’s progress', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());
    const withLostPicture = async (mc: BenchActivity) => {
      const { status } = await bench.save(mc, { ...mc.params, media: { type: PICTURE } });
      expect(status).toBe(200);
    };

    describeWithBrowser('[UD-013] on the real editor page', (browser) => {
      it('[PROD-007] [UD-013] says that none was made, lists the piece and leads to its field', async () => {
        // Arrange
        const { mc, editor } = await askedSave(browser(), bench, 'mouse', withLostPicture);
        // Act
        await editor.tool.click('#hvl-save-choice-copy');
        await expect
          .poll(() => editor.tool.textContent('#hvl-editor-status'), { timeout: 60_000 })
          .toBe(REFUSED);
        // Assert
        expect(editor.requests.at(-1)).toMatchObject({ method: 'POST', status: 409 });
        expect(await bench.tb.db.h5PContent.count({ where: { sourceContentId: mc.id } })).toBe(0);
        expect(await focusedIn(editor.tool)).toBe('hvl-editor-save');
        expect(await editor.tool.locator(`${LIST} li p`).allTextContents()).toEqual([
          '✗ Feil: Biletfil i Bilete «Bryggen i Bergen» finst ikkje lenger',
        ]);
        expect(await editor.tool.isVisible('#hvl-editor-lost')).toBe(false);
        await editor.tool.getByRole('button', { name: t('page.editor.goToField', {}, 'nn') }).press('Enter');
        const inPictureField = () => Boolean(document.activeElement?.closest('.field.image'));
        await expect.poll(() => editor.form.evaluate(inPictureField), { timeout: 60_000 }).toBe(true);
        expect((await editor.messages()).at(-1)).toEqual({ type: 'hvli:modal-closed' });
        await editor.close();
      }, 240_000);
    });
  });
});
