/**
 * Browser test of a save that meets both questions (D-248, D-093): the activity was saved by another form since this one
 * was opened, and the edit would reset a learner's progress. The editor page asks them in turn, in one dialog after the
 * other, and sends both answers with the save that is stored. A form that no longer knows which version is stored is asked
 * too.
 *
 * Spec: PROD-013, UD-006
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../../src/i18n/translate.js';
import { saveChoiceMessages } from '../../../src/learningDesign/safeEditing/saveChoiceMessages.js';
import { saveOutdatedMessages } from '../../../src/learningDesign/safeEditing/saveOutdatedMessages.js';
import { describeWithBrowser } from '../../support/browser.js';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { describeWithServices } from '../../support/services.js';
import { eventually } from './editorSaveDialogBench.js';
import { portalEditor } from './saveChoiceAsked.js';
import { addOption, focusedIn, pressSave } from './saveChoiceBench.js';
import { openSafeEditingBench, type SafeEditingBench } from './safeEditingBench.js';

const PROGRESS = saveChoiceMessages('nn', false);
const NEWER = saveOutdatedMessages('nn', false);
const SAVED = t('page.editor.saved', {}, 'nn');

describeWithServices('[PROD-013] a save that meets both questions', () => {
  describeWithRealPackages('[PROD-013] a real activity with a learner’s progress', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());

    describeWithBrowser('[UD-006] the two dialogs in turn', (browser) => {
      it('[PROD-013] asks about the newer version, then about the progress, and stores with both answers', async () => {
        // Arrange: another form rewords the question, which keeps the progress; this one adds an option
        const mc = await bench.importExample('H5P.MultiChoice');
        await bench.addOtherLearnersState(mc);
        const editor = await portalEditor(browser(), bench, mc.id);
        const other = await bench.save(mc, { ...mc.params, question: '<p>Ny ordlyd?</p>' });
        const options = await addOption(editor.form);
        // Act
        await pressSave(editor);
        await editor.tool.locator('#hvl-save-outdated[open]').waitFor({ timeout: 20_000 });
        await editor.tool.click('#hvl-save-outdated-anyway');
        await editor.tool.locator('#hvl-save-choice[open]').waitFor({ timeout: 20_000 });
        const second = { focus: await focusedIn(editor.tool), keys: await bench.stateKeys(mc.id) };
        await editor.tool.click('#hvl-save-choice-reset');
        const text = `${NEWER.savedAnyway} ${PROGRESS.resetAndSaved}`;
        await eventually(() => editor.statusLog().then((log) => log.at(-1))).toEqual({
          text,
          focus: 'hvl-editor-save',
        });
        // Assert
        expect(other.status).toBe(200);
        expect([second.focus, second.keys.length]).toEqual(['hvl-save-choice-cancel', 1]);
        expect(editor.requests.map((r) => [r.status, r.body.confirmLearnerStateReset])).toEqual([
          [409, undefined],
          [409, undefined],
          [200, true],
        ]);
        const stored = await bench.stored(mc.id);
        expect((stored.params as { answers: unknown[] }).answers.length).toBe(options);
        expect(await bench.stateKeys(mc.id)).toEqual([]);
        await editor.close();
      }, 180_000);

      it('[PROD-013] a stored save whose answer has no fingerprint makes the next save ask, never overwrite unasked', async () => {
        // Arrange: the server leaves it out when it cannot tell what is stored after the write
        const mc = await bench.importExample('H5P.MultiChoice');
        const editor = await portalEditor(browser(), bench, mc.id);
        await editor.page.route(/\/h5p\/content\/[^/]+$/, async (route) => {
          const response = await route.fetch();
          const { contentId } = (await response.json()) as { contentId: string };
          await route.fulfill({ response, json: { contentId } });
        });
        // Act
        await pressSave(editor);
        await eventually(() => editor.statusLog().then((log) => log.at(-1)?.text)).toBe(SAVED);
        await editor.page.unroute(/\/h5p\/content\/[^/]+$/);
        await pressSave(editor);
        await editor.tool.locator('#hvl-save-outdated[open]').waitFor({ timeout: 20_000 });
        // Assert
        expect(editor.requests.map((r) => r.status)).toEqual([200, 409]);
        await editor.close();
      }, 180_000);
    });
  });
});
