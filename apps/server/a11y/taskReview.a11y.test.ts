/**
 * The list «Ting å sjå på att» (D-200) under the example «Kolonne», finished with its one task wrong, as a student
 * opens it from Canvas. axe finds nothing in the list or its status region, in the light theme and with forced
 * colours, and the player keeps only its recorded upstream problems. With forced colours the list keeps its edge, and
 * its icon takes the text's colour. At 320 × 640 CSS px nothing scrolls sideways, in the page or in the player, and the
 * player's frame has grown to show the whole list. That holds the outcome, not its cause: H5P resizes the frame after
 * a finish itself, so the list's own request to resize is held by packages/hvl-h5p-theme/test/taskReview.test.ts. With
 * reduced motion nothing moves when the list appears (reflowAndMotion.a11y.test.ts holds the control run that shows
 * the recorder sees H5P's own motion).
 *
 * Spec: PROD-019, UD-030, UD-012, UD-008, UD-009
 */
import type { Frame } from 'playwright-core';
import { describe, expect, it } from 'vitest';
import { describeA11y } from './support/a11ySuite.js';
import { mergeReports, scanPage, type AxeReport } from './support/axeScan.js';
import { COLOUR_MODES } from './support/catalogue.js';
import { horizontalOverflow } from './support/layoutChecks.js';
import { recordedMotion, recordMotion } from './support/motionAndNetwork.js';
import { playerFrame } from './support/pages.js';
import { expectOnlyRecorded, recordedFor } from './support/upstreamFindings.js';
import { openView, waitForStillness } from './support/views.js';

const TYPE = 'H5P.Column';
/** How long the motion check waits after the list appears, for motion that starts late (as reflowAndMotion does). */
const SETTLE_MS = 1500;

/** Answers the example «Kolonne»'s one task wrongly and waits until the list and its sentence are there. */
async function finishWithOneWrong(player: Frame): Promise<void> {
  const task = player.locator('.h5p-multichoice').first();
  await task.locator('.h5p-answer').nth(1).click();
  await task
    .locator('.h5p-question-check-answer, .h5p-theme-check')
    .filter({ visible: true })
    .first()
    .click();
  await player.locator('.hvl-review li').first().waitFor({ state: 'visible' });
  await player.waitForFunction(
    () => (document.querySelector('.hvl-review-announcer')?.textContent ?? '') !== '',
  );
}

describeA11y('[PROD-019] «Ting å sjå på att» under a finished «Kolonne»', (env) => {
  describe.each(COLOUR_MODES)('%s', (mode, forcedColors) => {
    it('[UD-030] the list and its status region have no axe finding; the player only its recorded ones', async () => {
      // Arrange
      const { app, browser } = env();
      const context = await browser.newContext({ forcedColors });
      const page = await openView(app, context, { kind: 'canvas' }, { contentId: app.ids.get(TYPE) ?? '' });
      const player = await playerFrame(page);
      await waitForStillness(player);
      const reports: AxeReport[] = [await scanPage(page, `${mode}, ${TYPE} fresh`)];
      // Act
      await finishWithOneWrong(player);
      await waitForStillness(player);
      reports.push(await scanPage(page, `${mode}, ${TYPE} with the list`));
      // Assert
      const merged = mergeReports(`${mode}, ${TYPE} with «Ting å sjå på att»`, reports);
      const inList = [...merged.blocking, ...merged.other].filter((f) => /hvl-review/.test(f.target));
      expect(inList.map((f) => `${f.ruleId} ${f.target}`)).toEqual([]);
      expectOnlyRecorded(merged, recordedFor('player', TYPE, { forced: forcedColors === 'active' }));
      await context.close();
    });
  });

  it('[UD-012] with forced colours, the list keeps its edge and its icon takes the text’s colour', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ forcedColors: 'active' });
    const page = await openView(app, context, { kind: 'canvas' }, { contentId: app.ids.get(TYPE) ?? '' });
    const player = await playerFrame(page);
    // Act
    await finishWithOneWrong(player);
    const look = await player.locator('.hvl-review').evaluate((box) => {
      const edge = getComputedStyle(box);
      const heading = box.querySelector('h2');
      const icon = box.querySelector('h2 svg');
      return {
        edge: [edge.borderLeftStyle, edge.borderLeftWidth],
        edgeShown: edge.borderLeftColor !== 'rgba(0, 0, 0, 0)',
        iconInTextColour:
          !!heading && !!icon && getComputedStyle(icon).stroke === getComputedStyle(heading).color,
      };
    });
    // Assert
    expect(look).toEqual({ edge: ['solid', '8px'], edgeShown: true, iconInTextColour: true });
    await context.close();
  });

  it('[UD-008][PROD-019] at 320 × 640 CSS px the list fits: nothing scrolls sideways, and the frame shows all of it', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
    const page = await openView(app, context, { kind: 'canvas' }, { contentId: app.ids.get(TYPE) ?? '' });
    const player = await playerFrame(page);
    // Act
    await finishWithOneWrong(player);
    await waitForStillness(player);
    // WHY: the lower edge is read from the top of the frame's document, so a scrolled frame cannot pass unseen.
    const box = await player.locator('.hvl-review').evaluate((node) => ({
      right: Math.round(node.getBoundingClientRect().right),
      width: document.documentElement.clientWidth,
      bottom: Math.round(node.getBoundingClientRect().bottom + window.scrollY),
      height: window.innerHeight,
    }));
    // Assert
    expect(await horizontalOverflow(page)).toEqual([]);
    expect(box.right).toBeLessThanOrEqual(box.width);
    expect(box.bottom, 'the frame has grown to the list’s lower edge').toBeLessThanOrEqual(box.height);
    await context.close();
  });

  it('[UD-009] with reduced motion, nothing moves when the list appears', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    await recordMotion(context);
    const page = await openView(app, context, { kind: 'canvas' }, { contentId: app.ids.get(TYPE) ?? '' });
    // Act
    await finishWithOneWrong(await playerFrame(page));
    await page.waitForTimeout(SETTLE_MS);
    // Assert
    expect(await recordedMotion(page)).toEqual([]);
    await context.close();
  });
});
