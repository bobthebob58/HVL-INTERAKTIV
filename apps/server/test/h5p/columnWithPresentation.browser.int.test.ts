/**
 * Plays a «Kolonne» (Column) with a Multiple Choice and a «Kurspresentasjon» (Course Presentation) in full Chromium on
 * the real content types, once per setting of the presentation. It holds what the help page tells the teacher about a
 * presentation in a Kolonne (`help.canvasAssignmentColumn`): when the Kolonne waits for it, when it never sends a
 * score, and when the points come from the other task only. A presentation that is the activity itself is in
 * ./coursePresentationSummary.browser.int.test.ts.
 *
 * The presentation has two slides, a Multiple Choice and a text; H5P adds the summary slide after them unless «Skjul
 * samandrag» (Hide summary slide) is on. In active-surface mode H5P takes away every control that moves forward, so
 * each slide gets a «Gå til lysbilete» (Go to slide) link, as an author would add one.
 *
 * Spec: LTI-012, PROD-018, H5P-009
 */
import type { Locator } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { asAccountUser } from '../../src/h5p/HvlH5pUser.js';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { answerMultiChoice, nextSlide, pieceAt } from '../support/scoredPiecePlay.js';
import {
  columnParams,
  multiChoice,
  type Piece,
  presentation,
  publishActivity,
  text,
} from '../support/scoredPieces.js';
import { describeWithServices } from '../support/services.js';
import { opened, ownResults, scored } from './support/columnScores.js';
import { playActivity } from './support/videoActivityPlay.js';
import type { XapiPlay } from './support/xapiCapture.js';
import { subSent } from './support/xapiLearnerQuestions.js';

const PLAY_MS = 90_000;
/** The two settings of a presentation that decide whether and when it reports its score. */
interface Settings {
  readonly activeSurface: boolean;
  readonly hideSummarySlide: boolean;
}
const RETRY = '.h5p-question-try-again:visible, .h5p-theme-retry:visible';
const ORDINARY: Settings = { activeSurface: false, hideSummarySlide: false };

/** A «Gå til lysbilete» link to the next slide, in the slide's lower right corner. */
const NEXT_LINK = {
  x: 80,
  y: 88,
  width: 18,
  height: 10,
  goToSlideType: 'next',
  goToSlide: 1,
  title: 'Vidare',
};

/** The presentation with these settings; with active surface every slide also has a link to the next one. */
function presentationWith(settings: Settings, slides: readonly Piece[]): Piece {
  const piece = structuredClone(presentation(slides));
  const params = piece.params as { presentation: { slides: { elements: object[] }[] }; override: object };
  Object.assign(params.override, settings);
  if (settings.activeSurface) for (const slide of params.presentation.slides) slide.elements.push(NEXT_LINK);
  return piece;
}

/** The Kolonne's own Multiple Choice stands first, the presentation below it. */
const ownTask = (p: XapiPlay): Locator => pieceAt(p.frame(), 0);
const slides = (p: XapiPlay): Locator => pieceAt(p.frame(), 1);
const slideCount = (p: XapiPlay): Promise<number> => slides(p).locator('.h5p-slide').count();

/** Answers a Multiple Choice and waits for its statement, which H5P sends before the Kolonne's score. */
async function answer(p: XapiPlay, where: Locator, right = true): Promise<void> {
  p.step('answer');
  await answerMultiChoice(where, right);
  await p.until('the Multiple Choice answered', subSent('answered'));
}

/** Follows the slide's link to the next slide, and waits until that slide stands still. */
async function followLink(p: XapiPlay, to: number): Promise<void> {
  await slides(p).locator('.h5p-current .h5p-press-to-go').click();
  await slides(p)
    .locator('.h5p-slide')
    .nth(to)
    .and(p.frame().locator('.h5p-current:not(.h5p-animate)'))
    .waitFor();
}

/** What the Kolonne has sent, once every timer H5P had set has run. */
async function sentSoFar(p: XapiPlay): Promise<string[]> {
  await opened(p);
  return ownResults(p);
}

describeWithServices('[LTI-012] a «Kurspresentasjon» beside another task in a «Kolonne»', () => {
  describeWithRealPackages('[LTI-012] on the real content types', () => {
    let server: RealTypesServer;
    beforeAll(async () => {
      server = await openRealTypesServer();
    }, 180_000);
    afterAll(() => server?.close());

    describeWithFullChromium('[LTI-012] played in full Chromium', (browser) => {
      /** Publishes the Kolonne with such a presentation and plays it. */
      const play = async (
        settings: Settings,
        run: (p: XapiPlay) => Promise<void>,
        firstSlide = multiChoice(),
      ): Promise<void> => {
        const pieces = [multiChoice(), presentationWith(settings, [firstSlide, text('Takk for no.')])];
        const author = asAccountUser(server.author.actor);
        const id = await publishActivity(server.tb, author, 'H5P.Column 1.22', columnParams(pieces));
        await playActivity(browser(), server, id, run);
      };

      it(
        '[LTI-012][PROD-018] the Kolonne sends nothing when every task is answered, and the whole score from the summary slide',
        () =>
          play(ORDINARY, async (p) => {
            // Act
            await answer(p, ownTask(p), false);
            await answer(p, slides(p).locator('.h5p-current'));
            const allAnswered = await sentSoFar(p);
            await nextSlide(slides(p));
            const lastOwnSlide = await sentSoFar(p);
            p.step('summary');
            await nextSlide(slides(p));
            // Assert: 0 of 1 and 1 of 1
            expect(await scored(p)).toEqual(['visit 1: 1/2']);
            expect([allAnswered, lastOwnSlide]).toEqual([[], []]);
          }),
        PLAY_MS,
      );

      it(
        '[LTI-012][PROD-018] with «Skjul samandrag» on, the other task’s score comes at once, without the presentation’s point',
        () =>
          play({ ...ORDINARY, hideSummarySlide: true }, async (p) => {
            // Act
            await answer(p, ownTask(p));
            const ownTaskAnswered = await scored(p);
            await answer(p, slides(p).locator('.h5p-current'));
            await nextSlide(slides(p));
            // Assert
            expect(ownTaskAnswered).toEqual(['visit 1: 1/1']);
            expect(await sentSoFar(p)).toEqual(['visit 1: 1/1']);
            expect(await slideCount(p)).toBe(2);
          }),
        PLAY_MS,
      );

      it(
        '[LTI-012][PROD-018] in active-surface mode the Kolonne never sends a score, not even from the summary slide',
        () =>
          play({ ...ORDINARY, activeSurface: true }, async (p) => {
            // Act
            await answer(p, slides(p).locator('.h5p-current'));
            await answer(p, ownTask(p), false);
            await followLink(p, 1);
            await followLink(p, 2);
            // WHY: a Kolonne whose tasks have all reported sends its score at every later report too. So this second
            //      answer would bring one if the presentation had finished, and it comes after all that stood in line.
            await ownTask(p).locator(RETRY).first().click();
            await answer(p, ownTask(p));
            // Assert
            expect(await sentSoFar(p)).toEqual([]);
            expect(await slides(p).locator('.h5p-summary-slide.h5p-current').count()).toBe(1);
          }),
        PLAY_MS,
      );

      it(
        '[LTI-012][PROD-018] in active-surface mode with «Skjul samandrag» on, the other task’s score comes at once',
        () =>
          play({ activeSurface: true, hideSummarySlide: true }, async (p) => {
            await answer(p, ownTask(p));
            expect(await scored(p)).toEqual(['visit 1: 1/1']);
          }),
        PLAY_MS,
      );

      it(
        '[LTI-012][PROD-018] a presentation without tasks does not hold the Kolonne back',
        () =>
          play(
            ORDINARY,
            async (p) => {
              await answer(p, ownTask(p));
              expect(await scored(p)).toEqual(['visit 1: 1/1']);
            },
            text('Velkomen.'),
          ),
        PLAY_MS,
      );
    });
  });
});
