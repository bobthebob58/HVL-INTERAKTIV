/**
 * axe on the editor's dialog about a newer stored version (PROD-013, D-248) as an author meets it: the **Rediger** tab of
 * the activity page in the portal and of the Canvas page, a form that was opened before somebody saved the activity,
 * «Lagre» pressed, and the dialog open. The whole page is scanned with every frame, in the light theme and with forced
 * colours emulated; only the recorded H5P upstream problems of the MultiChoice editor may remain. While the dialog is
 * open, nothing of the page around the editor frame takes focus or is read, and the question's heading is not hidden
 * behind the page's own bar.
 *
 * Spec: UD-030, PROD-013, UD-004, UD-006
 */
import type { Frame, Page } from 'playwright-core';
import { describe, expect, it } from 'vitest';
import { saveOutdatedMessages } from '../src/learningDesign/safeEditing/saveOutdatedMessages.js';
import { describeA11y, type A11yEnv } from './support/a11ySuite.js';
import { scanPage } from './support/axeScan.js';
import { COLOUR_MODES } from './support/catalogue.js';
import { exposedInPage, reachableOutsideFrame } from './support/inertPage.js';
import { ACTIVITY_TABS, editorFrame, openActivityTab, openLaunch } from './support/pages.js';
import { expectOnlyRecorded, recordedFor } from './support/upstreamFindings.js';

type ColourMode = (typeof COLOUR_MODES)[number][1];

/** A desktop window and a phone, each high enough for the whole question. */
const WINDOWS = [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
] as const;

/** Where the author edits: how the page is opened on «Rediger», and the frame the editor page is in. */
const PLACES = [
  {
    name: 'the portal',
    inCanvas: false,
    frame: 'iframe[src*="/h5p/edit/"]',
    open: async ({ app, browser }: A11yEnv, forcedColors: ColourMode) => {
      const context = await browser.newContext({ forcedColors, storageState: app.authorStorage });
      return { contentId: app.draftId, page: await openActivityTab(context, app.base, app.draftId, 'edit') };
    },
  },
  {
    name: 'Canvas',
    inCanvas: true,
    frame: 'iframe[src*="/lti/edit"]',
    open: async ({ app, browser }: A11yEnv, forcedColors: ColourMode) => {
      const contentId = await app.teacherActivity();
      const context = await browser.newContext({ forcedColors });
      const page = await openLaunch(context, app, contentId, { teacher: true });
      await page.getByRole('tab', { name: ACTIVITY_TABS.edit }).click();
      return { contentId, page };
    },
  },
] as const;

/** Runs `play` on a form whose activity gets another title, as another save gives it, while the form is open. */
async function withNewerVersion(
  env: A11yEnv,
  { page, contentId }: { page: Page; contentId: string },
  play: (tool: Frame) => Promise<void>,
): Promise<void> {
  const tool = (await editorFrame(page)).parentFrame();
  if (!tool) throw new Error('the editor page has no frame of its own');
  const { h5PContent } = env.app.tb.db;
  const { title } = await h5PContent.findUniqueOrThrow({ where: { id: contentId } });
  await h5PContent.update({ where: { id: contentId }, data: { title: 'Lagra i ei anna fane' } });
  // WHY: other suites open the same activity, so its title comes back also when an assertion fails.
  try {
    await play(tool);
  } finally {
    await page.context().close();
    await h5PContent.update({ where: { id: contentId }, data: { title } });
  }
}

describeA11y('[UD-030] axe on the dialog about a newer stored version', (env) => {
  describe.each(PLACES)('in $name', ({ name, inCanvas, frame, open }) => {
    it.each(COLOUR_MODES)('[UD-030] has only recorded upstream problems (%s)', async (mode, forcedColors) => {
      const opened = await open(env(), forcedColors);
      const { page } = opened;
      await withNewerVersion(env(), opened, async (tool) => {
        const reachableBefore = await reachableOutsideFrame(page, frame);
        // Act
        await tool.locator('#hvl-editor-save:enabled').press('Enter');
        const dialog = tool.locator('#hvl-save-outdated[open]');
        await dialog.waitFor();
        await expect.poll(() => reachableOutsideFrame(page, frame), { timeout: 20_000 }).toEqual([]);
        const exposed = await exposedInPage(page);
        const report = await scanPage(page, `${mode}, the dialog about a newer version in ${name}`);
        // Assert
        const texts = saveOutdatedMessages('nn', inCanvas);
        const note = inCanvas ? ` ${texts.canvasPointer ?? ''}` : '';
        const named = tool.getByRole('dialog', { name: texts.title, description: `${texts.body}${note}` });
        expect(await named.count()).toBe(1);
        expect(await tool.evaluate(() => document.activeElement?.id)).toBe('hvl-save-outdated-cancel');
        expect(reachableBefore.length).toBeGreaterThan(0);
        expect(exposed).toEqual([]);
        expectOnlyRecorded(
          report,
          recordedFor('editor', 'H5P.MultiChoice', { forced: forcedColors === 'active' }),
        );
      });
    });

    it.each(WINDOWS)(
      '[UD-004] shows the whole question below the page bar in a $width px window',
      async (size) => {
        const opened = await open(env(), 'none');
        const { page } = opened;
        await withNewerVersion(env(), opened, async (tool) => {
          await page.setViewportSize(size);
          const save = tool.locator('#hvl-editor-save:enabled');
          await save.waitFor();
          await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
          // Act
          await save.press('Enter');
          const dialog = tool.locator('#hvl-save-outdated[open]');
          await dialog.waitFor();
          // Assert
          const bar = await page
            .locator('header')
            .first()
            .evaluate((header) =>
              getComputedStyle(header).position === 'sticky' ? header.getBoundingClientRect().bottom : 0,
            );
          const box = await dialog.boundingBox();
          expect(box?.y).toBeGreaterThanOrEqual(bar);
          expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(size.height);
        });
      },
    );
  });
});
