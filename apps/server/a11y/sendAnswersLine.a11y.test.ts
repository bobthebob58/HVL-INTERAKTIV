/**
 * The line «Hugs «Send inn svar» …» under a video that a «Kolonne» waits for (D-243), as a student opens the activity
 * from Canvas. axe finds nothing in the line, in the light theme and with forced colours, and the player keeps only its
 * recorded upstream problems. With forced colours the line keeps its edge, and its icon takes the text's colour. At
 * 320 × 640 CSS px nothing scrolls sideways, and the player's frame has grown to show the whole activity. That
 * holds the outcome, not its cause: H5P resizes the frame itself too, so the line's own request to resize is held by
 * packages/hvl-h5p-theme/test/sendAnswersLine.test.ts. The WCAG 1.4.12 text spacing clips no text. The star the line
 * speaks of can be seen at 390 and 320 px and has the name the line gives it, so that it is not found by its shape only
 * (WCAG 1.3.3), and the button the line names is behind it when something is answered.
 *
 * Spec: PROD-020, UD-030, UD-002, UD-008, UD-012
 */
import type { BrowserContextOptions } from 'playwright-core';
import { expect, it } from 'vitest';
import { asAccountUser } from '../src/h5p/HvlH5pUser.js';
import { columnThatWaits, videosStand } from '../test/h5p/support/sendAnswersPlay.js';
import { answerVideoQuestion } from '../test/h5p/support/videoPiece.js';
import type { RealWebApp } from '../test/support/realWebApp.js';
import { testActor } from '../test/support/testActors.js';
import { describeA11y, type A11yEnv } from './support/a11ySuite.js';
import { scanPage } from './support/axeScan.js';
import { COLOUR_MODES } from './support/catalogue.js';
import {
  addUserStyles,
  clippedTextEverywhere,
  horizontalOverflow,
  markClippedText,
  TEXT_SPACING_CSS,
} from './support/layoutChecks.js';
import { playerFrame } from './support/pages.js';
import { expectOnlyRecorded, recordedFor } from './support/upstreamFindings.js';
import { openView, waitForStillness } from './support/views.js';

/** A new Kolonne with a video and a MultiChoice, owned by the harness's author and published. */
function newColumn({ tb, authorId }: RealWebApp): Promise<string> {
  const actor = testActor('author', { accountId: authorId });
  const importPackage = async (_author: unknown, path: string): Promise<string> => {
    const importer = tb.runtime.editor.packageImporter;
    const id = String((await importer.addPackageLibrariesAndContent(path, asAccountUser(actor))).id);
    await tb.db.h5PContent.update({
      where: { id },
      data: { status: 'published', visibility: 'organisation' },
    });
    return id;
  };
  return columnThatWaits({ importPackage }, { actor, header: ['', ''] });
}

/**
 * Opens a new Kolonne as a student from Canvas and waits for the line.
 * WHY: every launch is the same student, and H5P restores that student's answers; a new activity starts fresh.
 */
async function openColumn({ app, browser }: A11yEnv, options: BrowserContextOptions = {}) {
  const context = await browser.newContext(options);
  const page = await openView(app, context, { kind: 'canvas' }, { contentId: await newColumn(app) });
  const player = await playerFrame(page);
  await videosStand(player);
  const line = player.locator('.hvl-send-answers');
  await line.waitFor({ state: 'visible' });
  await waitForStillness(player);
  return { context, page, player, line };
}

describeA11y('[PROD-020] the line under a video a «Kolonne» waits for', (env) => {
  it.each(COLOUR_MODES)(
    '[UD-030] %s: the line has no axe finding; the player only its recorded ones',
    async (mode, forcedColors) => {
      // Arrange
      const { context, page } = await openColumn(env(), { forcedColors });
      // Act
      const report = await scanPage(page, `${mode}, Kolonne with the line`);
      // Assert
      const inLine = [...report.blocking, ...report.other].filter((f) => /hvl-send-answers/.test(f.target));
      expect(inLine.map((f) => `${f.ruleId} ${f.target}`)).toEqual([]);
      const state = { forced: forcedColors === 'active' };
      expectOnlyRecorded(report, [
        ...recordedFor('player', 'H5P.Column', state),
        ...recordedFor('player', 'H5P.InteractiveVideo', state),
      ]);
      await context.close();
    },
  );

  it('[UD-012] with forced colours, the line keeps its edge and its icon takes the text’s colour', async () => {
    // Arrange
    const { context, line } = await openColumn(env(), { forcedColors: 'active' });
    // Act
    const look = await line.evaluate((box) => {
      const style = getComputedStyle(box);
      const icon = box.querySelector('svg');
      return {
        edge: [style.borderLeftStyle, style.borderLeftWidth],
        forced: matchMedia('(forced-colors: active)').matches,
        edgeInTextColour: style.borderLeftColor === style.color,
        iconInTextColour: !!icon && getComputedStyle(icon).stroke === style.color,
      };
    });
    // Assert
    expect(look).toEqual({
      edge: ['solid', '4px'],
      forced: true,
      edgeInTextColour: true,
      iconInTextColour: true,
    });
    await context.close();
  });

  it('[UD-008] at 320 × 640 CSS px the line wraps, nothing scrolls sideways, and the frame shows all of it', async () => {
    // Arrange
    const { context, page, player, line } = await openColumn(env(), {
      viewport: { width: 320, height: 640 },
    });
    // Act
    // WHY: H5P's page tells the one around it to grow; the wait ends when the activity's lower edge is in the frame.
    await player.waitForFunction(() => {
      const activity = document.querySelector('.h5p-container');
      return !!activity && activity.getBoundingClientRect().bottom + scrollY <= innerHeight + 1;
    });
    const lines = await line.locator('p').evaluate((text) => {
      const { lineHeight, fontSize } = getComputedStyle(text);
      const spacing = parseFloat(lineHeight) / parseFloat(fontSize);
      return { spacing, count: Math.round(text.getBoundingClientRect().height / parseFloat(lineHeight)) };
    });
    // Assert
    expect(lines.spacing).toBeGreaterThanOrEqual(1.5);
    expect(lines.count).toBeGreaterThan(2);
    expect(await horizontalOverflow(page)).toEqual([]);
    await context.close();
  });

  it('[UD-002] with the WCAG 1.4.12 text spacing no text is clipped and nothing scrolls sideways', async () => {
    // Arrange
    const { context, page, line } = await openColumn(env());
    await markClippedText(page);
    // Act
    await addUserStyles(page, TEXT_SPACING_CSS);
    // Assert
    expect(await line.evaluate((box) => getComputedStyle(box).letterSpacing)).not.toBe('normal');
    expect(await clippedTextEverywhere(page)).toEqual([]);
    expect(await horizontalOverflow(page)).toEqual([]);
    await context.close();
  });

  it.each([390, 320])(
    '[PROD-020][UD-030] at %i px the star can be seen, a button has the name the line gives it, and «Send inn svar» is behind it',
    async (width) => {
      // Arrange
      const { context, player, line } = await openColumn(env(), { viewport: { width, height: 800 } });
      const video = player.locator('.h5p-interactive-video').first();
      const star = video.locator('.h5p-control.h5p-star').first();
      const [name = '', starName = ''] = await line.locator('p span').allInnerTexts();
      // Act
      const starShown = await star.isVisible();
      await answerVideoQuestion(video);
      // WHY: by keyboard, since H5P can lay a bookmark's label over the button in a narrow video.
      await star.getByRole('button', { name: starName, exact: true }).press('Enter');
      const button = video.getByRole('button', { name, exact: true });
      await button.waitFor({ state: 'visible' });
      const live = await button.evaluate((node) => node.closest('[aria-live]')?.getAttribute('aria-live'));
      await button.press('Enter');
      await line.waitFor({ state: 'detached' });
      // Assert: H5P writes that the answers are sent in the button's place, so a screen reader hears it from there
      expect([starShown, name, starName, live]).toEqual([true, 'Send inn svar', 'Oppsummering', 'polite']);
      await context.close();
    },
  );
});
