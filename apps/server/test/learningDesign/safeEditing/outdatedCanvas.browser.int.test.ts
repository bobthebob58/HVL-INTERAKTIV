/**
 * Browser test of a form that is older than the stored activity, in Canvas (D-248, D-098): `/lti/edit` framed by the mock
 * Canvas's page (another origin). The dialog has no «Lagre som ny versjon», says how to see the stored version first, and
 * keeps Tab inside it; «Lagre likevel» by keyboard replaces the stored version, with the ltik as Bearer, and Canvas's page
 * is never posted to. The portal: ./outdatedRoundTrip.browser.int.test.ts.
 *
 * Spec: PROD-013, UD-006
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { saveOutdatedMessages } from '../../../src/learningDesign/safeEditing/saveOutdatedMessages.js';
import { describeWithBrowser } from '../../support/browser.js';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { describeWithServices } from '../../support/services.js';
import { eventually } from './editorSaveDialogBench.js';
import { addOption, focusedIn, openFramedEditor, pressSave } from './saveChoiceBench.js';
import { openSafeEditingBench, type SafeEditingBench } from './safeEditingBench.js';

const TEXTS = saveOutdatedMessages('nn', true);

describeWithServices('[PROD-013] an outdated form in Canvas', () => {
  describeWithRealPackages('[PROD-013] the teacher’s own activity, saved elsewhere since', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());

    describeWithBrowser('[UD-006] the question in Canvas’s frame', (browser) => {
      it('[PROD-013] offers no new version, points to a new tab, and «Lagre likevel» by keyboard replaces the stored one', async () => {
        // Arrange: the teacher's launch creates their account; the activity is then made theirs
        const mc = await bench.importExample('H5P.MultiChoice', { published: true });
        const ltik = await bench.launch(mc, 'teacher');
        const ownerUserId = (await bench.tb.lti.resolveLtik(ltik)).principal.userId;
        const { db } = bench.tb;
        await db.h5PContent.update({ where: { id: mc.id }, data: { ownerUserId, status: 'draft' } });
        const editor = await openFramedEditor(browser(), {
          url: bench.tb.mock.canvas.origin,
          editorUrl: `${bench.tb.toolUrl}/lti/edit?ltik=${encodeURIComponent(ltik)}`,
        });
        await db.h5PContent.update({
          where: { id: mc.id },
          data: { params: { ...mc.params, question: '<p>Frå ei anna fane</p>' } },
        });
        const options = await addOption(editor.form);
        // Act
        await pressSave(editor);
        const dialog = editor.tool.locator('#hvl-save-outdated[open]');
        await dialog.waitFor({ timeout: 20_000 });
        const buttons = await dialog.locator('button').evaluateAll((all) => all.map((b) => b.id));
        const described = await dialog.getAttribute('aria-describedby');
        const note = await dialog.locator('#hvl-save-outdated-note').textContent();
        await editor.page.keyboard.press('Tab');
        const afterTab = await focusedIn(editor.tool);
        await editor.page.keyboard.press('Enter');
        await eventually(() => editor.statusLog().then((log) => log.at(-1))).toEqual({
          text: TEXTS.savedAnyway,
          focus: 'hvl-editor-save',
        });
        // Assert
        expect(buttons).toEqual(['hvl-save-outdated-anyway', 'hvl-save-outdated-cancel']);
        expect(afterTab).toBe('hvl-save-outdated-anyway');
        expect(described).toBe('hvl-save-outdated-text hvl-save-outdated-note');
        expect(note).toBe(TEXTS.canvasPointer);
        expect(editor.requests.map((r) => [r.method, r.status])).toEqual([
          ['PUT', 409],
          ['PUT', 200],
        ]);
        const stored = (await bench.stored(mc.id)).params as { answers: unknown[] };
        expect(stored.answers.length).toBe(options);
        expect(await editor.messages()).toEqual([]);
        await editor.close();
      }, 180_000);
    });
  });
});
