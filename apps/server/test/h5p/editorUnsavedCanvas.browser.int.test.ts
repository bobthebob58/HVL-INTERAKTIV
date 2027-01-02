/**
 * Browser test of the question before unsaved work is left in Canvas (D-248): `/lti/edit` framed by the mock Canvas's page,
 * which is another origin. Once the teacher has typed, reloading or leaving Canvas's page makes the browser ask, and «no»
 * keeps the text; before that, and after a stored save, it does not.
 *
 * Spec: UD-006, LTI-006
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { eventually } from '../learningDesign/safeEditing/editorSaveDialogBench.js';
import {
  openSafeEditingBench,
  type SafeEditingBench,
} from '../learningDesign/safeEditing/safeEditingBench.js';
import { openFramedEditor, pressSave } from '../learningDesign/safeEditing/saveChoiceBench.js';
import { describeWithBrowser } from '../support/browser.js';
import { leave, reload } from '../support/leavingPage.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

describeWithServices('[UD-006] unsaved work in Canvas', () => {
  describeWithRealPackages('[UD-006] in the teacher’s own activity', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close(), 120_000);

    describeWithBrowser('[UD-006] in Canvas’s frame', (browser) => {
      it('[UD-006] asks when Canvas’s page is left with typed text, and not once it is stored', async () => {
        // Arrange: the teacher's launch creates their account; the activity is then made theirs
        const mc = await bench.importExample('H5P.MultiChoice', { published: true });
        const ltik = await bench.launch(mc, 'teacher');
        const ownerUserId = (await bench.tb.lti.resolveLtik(ltik)).principal.userId;
        await bench.tb.db.h5PContent.update({
          where: { id: mc.id },
          data: { ownerUserId, status: 'draft' },
        });
        const host = {
          url: bench.tb.mock.canvas.origin,
          editorUrl: `${bench.tb.toolUrl}/lti/edit?ltik=${encodeURIComponent(ltik)}`,
        };
        const looked = await openFramedEditor(browser(), host);
        const title = looked.form.locator('.field-name-extraTitle input').first();
        await title.click();
        // Act
        const afterLooking = await leave(looked.page, reload(looked.page));
        await looked.close();
        const editor = await openFramedEditor(browser(), host);
        const field = editor.form.locator('.field-name-extraTitle input').first();
        await field.fill('Ulagra i Canvas');
        const outcomes = [
          await leave(editor.page, reload(editor.page)),
          await leave(editor.page, () => editor.page.evaluate(() => location.assign('/another-page'))),
        ];
        const kept = await field.inputValue();
        await pressSave(editor);
        await eventually(() => editor.tool.textContent('#hvl-editor-status')).toBe(t('page.editor.saved'));
        // Assert
        expect([afterLooking, ...outcomes]).toEqual(['left', 'asked', 'asked']);
        expect(kept).toBe('Ulagra i Canvas');
        expect(await leave(editor.page, reload(editor.page))).toBe('left');
        await editor.close();
      }, 400_000);
    });
  });
});
