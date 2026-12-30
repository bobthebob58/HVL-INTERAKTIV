/**
 * axe on the editor page with the notice about files that no longer exist open, on the activity page's **Rediger** tab
 * as an author sees it after «Lagre», in the light theme and with forced colours emulated. Only the recorded H5P
 * upstream problems of the «Kolonne» editor may remain. The status region says that the activity is saved and how many
 * files are gone, focus is not moved into the notice, and «Gå til feltet» (Go to the field) is described by its line.
 * The notice is scanned again after a save that failed, when its text that everything else is saved is gone.
 *
 * Spec: UD-030, UD-003, UD-006, UD-013, H5P-006
 */
import { describe, expect, it } from 'vitest';
import { t } from '../src/i18n/translate.js';
import { describeA11y } from './support/a11ySuite.js';
import { scanPage } from './support/axeScan.js';
import { COLOUR_MODES } from './support/catalogue.js';
import { editorFrame } from './support/pages.js';
import { expectOnlyRecorded, recordedFor } from './support/upstreamFindings.js';
import { openView } from './support/views.js';

const NOTICE = '#hvl-editor-lost';

describeA11y('[UD-030] axe on the notice about files that are gone', (env) => {
  describe.each(COLOUR_MODES)('%s', (mode, forcedColors) => {
    it('[UD-030][UD-013] the open notice has no problem of ours, takes no focus and describes its buttons', async () => {
      // Arrange: the form is open while the row of the picture it names is away
      const { app, browser } = env();
      const contentId = app.ids.get('H5P.Column') ?? '';
      const files = app.tb.db.h5PContentFile;
      const where = { contentId, filename: { startsWith: 'images/' } };
      const rows = await files.findMany({ where });
      const context = await browser.newContext({ forcedColors, storageState: app.authorStorage });
      // WHY: the other suites use the same activity, so its picture comes back also when an assertion fails.
      try {
        const page = await openView(app, context, { kind: 'activity', tab: 'edit' }, { contentId });
        const tool = (await editorFrame(page)).parentFrame();
        if (!tool) throw new Error('the editor page has no frame of its own');
        await files.deleteMany({ where });
        // Act
        await tool.locator('#hvl-editor-save:enabled').press('Enter');
        await tool.locator(`${NOTICE} li`).first().waitFor();
        const report = await scanPage(page, `${mode}, the editor of H5P.Column with files that are gone`);
        // Assert
        const forced = forcedColors === 'active';
        expectOnlyRecorded(report, recordedFor('editor', 'H5P.Column', { forced }));
        expect(await tool.getByRole('status').textContent()).toBe(
          `${t('page.editor.saved', {}, 'nn')} ${t('page.lostFiles.saved', { count: rows.length }, 'nn')}`,
        );
        const inNotice = () => Boolean(document.activeElement?.closest('#hvl-editor-lost'));
        expect(await tool.evaluate(inNotice)).toBe(false);
        const [line = ''] = await tool.locator(`${NOTICE} li p`).allTextContents();
        expect(line).toMatch(/^⚠ Manglar: Biletfil i /);
        const described = tool.locator(NOTICE).getByRole('button', {
          name: t('page.editor.goToField', {}, 'nn'),
          description: line.replace('⚠ ', ''),
        });
        expect(await described.count()).toBe(1);
        await page.route(/\/h5p\/content\/[^/]+$/, (route) => route.fulfill({ status: 500, json: {} }));
        await tool.locator('#hvl-editor-save:enabled').press('Enter');
        await tool.getByText(t('page.editor.saveFailed', {}, 'nn')).waitFor();
        expect(await tool.locator(`${NOTICE} li`).count()).toBe(rows.length);
        const failed = await scanPage(page, `${mode}, the same after a save that failed`);
        expectOnlyRecorded(failed, recordedFor('editor', 'H5P.Column', { forced }));
      } finally {
        await context.close();
        await files.createMany({ data: rows, skipDuplicates: true });
      }
    });
  });
});
