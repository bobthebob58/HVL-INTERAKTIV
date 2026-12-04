/**
 * axe on what «Lag ny aktivitet» and the pattern's guidance add (D-201, D-202), in the light theme and with forced
 * colours emulated: the Deep Linking picker after «Oppdater lista» found an activity published since it opened, with
 * the box, the «Ny» mark, the chosen input and the status; «Rediger» in the portal with the guidance open and folded;
 * and «Rediger» on Canvas's page with the guidance. No serious or critical violation.
 *
 * Spec: UD-030, LTI-005, PED-012
 */
import { describe, expect, it } from 'vitest';
import { t } from '../src/i18n/translate.js';
import { webText } from '../test/support/webAppTexts.js';
import { describeA11y } from './support/a11ySuite.js';
import { scanPage } from './support/axeScan.js';
import { COLOUR_MODES } from './support/catalogue.js';
import { addNoScoreActivity } from './support/noScoreActivity.js';
import { ACTIVITY_TABS, editorFrame, openLaunch, openWebPage } from './support/pages.js';
import { expectOnlyRecorded } from './support/upstreamFindings.js';
import { openView } from './support/views.js';

const nn = (key: Parameters<typeof t>[0], params: Record<string, string> = {}) => t(key, params, 'nn');

describeA11y('[UD-030] axe on the picker’s «Lag ny aktivitet» and the pattern’s guidance', (env) => {
  describe.each(COLOUR_MODES)('%s', (mode, forcedColors) => {
    it('[UD-030][LTI-005] the picker after an update that found a new activity has no serious or critical violation', async () => {
      // Arrange: the picker is open; then the teacher publishes an activity elsewhere
      const { app, browser } = env();
      const ltik = await app.deepLink();
      const context = await browser.newContext({ forcedColors });
      const page = await openWebPage(
        context,
        app.base,
        `/lti/deeplink?ltik=${encodeURIComponent(ltik)}`,
        false,
      );
      const added = await addNoScoreActivity(app, ltik);
      try {
        // Act
        await page.getByRole('button', { name: nn('deepLink.create.refresh') }).click();
        const choice = page.locator(`input[name=contentId][value="${added.id}"]`);
        await expect.poll(() => choice.isChecked(), { timeout: 15_000 }).toBe(true);
        const report = await scanPage(page, `${mode}, the picker after an update`);
        // Assert: the box is there, the new activity is marked and chosen, and the status says so
        const title = (await app.tb.db.h5PContent.findUniqueOrThrow({ where: { id: added.id } })).title;
        expect(await page.locator('#deep-link-create-title').textContent()).toBe(nn('deepLink.create.title'));
        expect(await page.locator('li', { has: choice }).textContent()).toContain(nn('deepLink.newTag'));
        expect(await page.locator('#deep-link-refresh-status').textContent()).toBe(
          nn('deepLink.refresh.chosen', { title }),
        );
        expectOnlyRecorded(report, []);
      } finally {
        await context.close();
        await added.remove();
      }
    });

    it('[UD-030][PED-012] «Rediger» in the portal with the guidance open, then folded, has no serious or critical violation', async () => {
      // Arrange: a wide screen, where the guidance starts open beside the editor
      const { app, browser } = env();
      const context = await browser.newContext({ forcedColors, storageState: app.authorStorage });
      const page = await openView(app, context, { kind: 'activity', tab: 'edit' });
      const summary = page.getByText(webText('patternGuide.summary'), { exact: true });
      await summary.waitFor({ timeout: 15_000 });
      const guide = page.locator('details', { has: summary });
      // Act
      const open = await scanPage(page, `${mode}, Rediger with the guidance open`);
      const startedOpen = await guide.evaluate((details: HTMLDetailsElement) => details.open);
      const headings = await guide.getByRole('heading', { level: 2 }).count();
      await summary.click();
      await expect
        .poll(() => guide.evaluate((details: HTMLDetailsElement) => details.open), { timeout: 15_000 })
        .toBe(false);
      const folded = await scanPage(page, `${mode}, Rediger with the guidance folded`);
      // Assert
      expect(startedOpen).toBe(true);
      expect(headings).toBe(1);
      expectOnlyRecorded(open, []);
      expectOnlyRecorded(folded, []);
      await context.close();
    });

    it('[UD-030][PED-012] «Rediger» on Canvas’s page with the guidance has no serious or critical violation', async () => {
      // Arrange: the teacher's activity is said to be made from the seeded pattern, as one made in the portal is
      const { app, browser, studio } = env();
      const contentId = await app.teacherActivity();
      await app.tb.db.learningDesignMetadata.create({ data: { contentId, patternId: studio.patternId } });
      const context = await browser.newContext({ forcedColors });
      try {
        const page = await openLaunch(context, app, contentId, { teacher: true });
        // Act
        await page.getByRole('tab', { name: ACTIVITY_TABS.edit }).click();
        await editorFrame(page);
        const summary = page.getByText(webText('patternGuide.summary'), { exact: true });
        await summary.waitFor({ timeout: 15_000 });
        const report = await scanPage(page, `${mode}, Rediger on Canvas's page with the guidance`);
        // Assert
        const guide = page.locator('details', { has: summary });
        expect(await guide.getByRole('heading', { level: 2 }).count()).toBe(1);
        expectOnlyRecorded(report, []);
      } finally {
        await context.close();
        await app.tb.db.learningDesignMetadata.delete({ where: { contentId } });
      }
    });
  });
});
