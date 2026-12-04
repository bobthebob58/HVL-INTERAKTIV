/**
 * «Minnespel» (H5P.MemoryGame 1.3) inside a «Kolonne», as D-204 offers it, opened by a student from Canvas. axe finds
 * only the game's recorded upstream problem (its status bar, upstreamRegister.ts) fresh, after two cards that do not
 * match, and when the game is finished, in the light theme and with forced colours. At 320 × 640 CSS px nothing
 * scrolls sideways, fresh and finished. With reduced motion nothing moves while cards turn, turn back and match;
 * without it, the recorder sees the cards turn, so the check can fail.
 *
 * Spec: H5P-002, UD-030, UD-008, UD-009
 */
import type { BrowserContextOptions, Frame, Page } from 'playwright-core';
import { describe, expect, it } from 'vitest';
import { asAccountUser } from '../src/h5p/HvlH5pUser.js';
import { memoryGameActivity } from '../test/h5p/support/memoryGameActivity.js';
import { finishByPointer, turnTwoWrongCards } from '../test/h5p/support/memoryGamePlay.js';
import type { RealWebApp } from '../test/support/realWebApp.js';
import { testActor } from '../test/support/testActors.js';
import { describeA11y, type A11yEnv } from './support/a11ySuite.js';
import { mergeReports, scanPage, type AxeReport } from './support/axeScan.js';
import { COLOUR_MODES } from './support/catalogue.js';
import { horizontalOverflow } from './support/layoutChecks.js';
import { recordedMotion, recordMotion } from './support/motionAndNetwork.js';
import { playerFrame } from './support/pages.js';
import { expectOnlyRecorded, recordedFor, type ScanState } from './support/upstreamFindings.js';
import { openView, waitForStillness } from './support/views.js';

/** How long the motion check waits after the last card, for motion that starts late (as reflowAndMotion does). */
const SETTLE_MS = 1500;

/** A new game owned by the harness's author. */
const newGame = (app: RealWebApp): Promise<string> =>
  memoryGameActivity(app.tb, asAccountUser(testActor('author', { accountId: app.authorId })));

/**
 * Opens a new game as a student from Canvas, in a new context with `options`.
 * WHY: every launch is the same student, and H5P restores that student's last game; a new activity starts fresh.
 */
async function openGame(env: A11yEnv, options: BrowserContextOptions, motion = false) {
  const { app, browser } = env;
  const context = await browser.newContext(options);
  if (motion) await recordMotion(context);
  const page: Page = await openView(app, context, { kind: 'canvas' }, { contentId: await newGame(app) });
  const player: Frame = await playerFrame(page);
  await player.locator('.h5p-memory-wrap').first().waitFor();
  return { context, page, player };
}

/** The register entries for a «Kolonne» and for the game inside it. */
const recorded = (state: ScanState) => [
  ...recordedFor('player', 'H5P.Column', state),
  ...recordedFor('player', 'H5P.MemoryGame', state),
];

describeA11y('[H5P-002] «Minnespel» inside a «Kolonne», opened from Canvas', (env) => {
  describe.each(COLOUR_MODES)('%s', (mode, forcedColors) => {
    it('[UD-030] fresh, after two cards that do not match and finished: only the recorded upstream problem', async () => {
      // Arrange
      const { context, page, player } = await openGame(env(), { forcedColors });
      await waitForStillness(player);
      const reports: AxeReport[] = [await scanPage(page, `${mode}, Minnespel fresh`)];
      // Act
      await turnTwoWrongCards(player);
      await waitForStillness(player);
      reports.push(await scanPage(page, `${mode}, Minnespel after two cards`));
      await finishByPointer(player);
      await player.locator('.hvl-review').waitFor();
      await waitForStillness(player);
      reports.push(await scanPage(page, `${mode}, Minnespel finished`));
      // Assert
      const merged = mergeReports(`${mode}, Minnespel in a «Kolonne»`, reports);
      expectOnlyRecorded(merged, recorded({ forced: forcedColors === 'active' }));
      await context.close();
    });
  });

  it('[UD-008] at 320 × 640 CSS px nothing scrolls sideways, fresh and finished', async () => {
    // Arrange
    const { context, page, player } = await openGame(env(), { viewport: { width: 320, height: 640 } });
    await waitForStillness(player);
    const fresh = await horizontalOverflow(page);
    // Act
    await finishByPointer(player);
    await player.locator('.hvl-review').waitFor();
    await waitForStillness(player);
    // Assert
    expect(fresh).toEqual([]);
    expect(await horizontalOverflow(page)).toEqual([]);
    await context.close();
  });

  it.each<['reduce' | 'no-preference', string]>([
    ['reduce', 'nothing moves'],
    ['no-preference', 'the recorder sees the cards turn'],
  ])('[UD-009] with motion «%s», %s while cards turn, turn back and match', async (reducedMotion) => {
    // Arrange
    const { context, page, player } = await openGame(env(), { reducedMotion }, true);
    // Act
    await turnTwoWrongCards(player);
    await finishByPointer(player);
    await page.waitForTimeout(SETTLE_MS);
    const motion = await recordedMotion(page);
    // Assert
    if (reducedMotion === 'reduce') expect(motion).toEqual([]);
    else expect(motion.some((line) => /h5p-memory-card|h5p-front|h5p-back/.test(line))).toBe(true);
    await context.close();
  });
});
