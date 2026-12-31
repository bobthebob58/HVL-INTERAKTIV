/**
 * Plays activities that hold an «Interaktiv video» (Interactive Video) without a submit screen, in full Chromium on the
 * real content types (D-241). A «Kolonne» (Column) sends the score of its other task, whether the video is answered or
 * not, and what is stored keeps the video's empty list. The line «Alt var rett denne gongen.» (Everything was right this
 * time) stays away as long as the video's points are not in that score. A book and a presentation whose only task is such
 * a video send their score, and a Kolonne waits for such a presentation. A Kolonne with such a video and a Single
 * Choice Set, left between the set's two questions, sends its score after the break. A Kolonne whose video has a submit
 * screen sends nothing before the learner has chosen «Send inn svar» (Submit Answers) in the video.
 *
 * Spec: LTI-012, H5P-005, PROD-019, H5P-009
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { removeBuiltPackages } from '../support/h5pPackageBuilder.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { answerSet, pieceAt } from '../support/scoredPiecePlay.js';
import { describeWithServices } from '../support/services.js';
import {
  bookWithVideo,
  columnWithPresentation,
  columnWithVideo,
  columnWithVideoAndSet,
  presentationWithVideo,
} from './support/videoActivities.js';
import { scored, takeBreak } from './support/columnScores.js';
import {
  answerTask,
  answerVideo,
  finishPresentation,
  ownResults,
  sendInBook,
  submitVideo,
} from './support/videoActivityPlay.js';
import { openXapiPlay, type XapiPlay } from './support/xapiCapture.js';
import { rootSent } from './support/xapiLearnerQuestions.js';

const PLAY_MS = 90_000;

describeWithServices(
  '[LTI-012] an «Interaktiv video» without a submit screen inside another activity',
  () => {
    describeWithRealPackages('[LTI-012] on the real content types', () => {
      let server: RealTypesServer;
      type Activity = 'column' | 'set' | 'submitScreen' | 'columnPresentation' | 'book' | 'presentation';
      let ids: Record<Activity, string>;
      const storedParams = async (id: string) =>
        (await server.tb.db.h5PContent.findUniqueOrThrow({ where: { id } })).params;
      beforeAll(async () => {
        server = await openRealTypesServer();
        ids = {
          column: await columnWithVideo(server.tb, server.author),
          set: await columnWithVideoAndSet(server.tb, server.author),
          submitScreen: await columnWithVideo(server.tb, server.author, true),
          columnPresentation: await columnWithPresentation(server.tb, server.author),
          book: await bookWithVideo(server.tb, server.author),
          presentation: await presentationWithVideo(server.tb, server.author),
        };
      }, 180_000);
      afterAll(async () => {
        removeBuiltPackages();
        await server?.close();
      });

      describeWithFullChromium('[LTI-012] played in full Chromium', (browser) => {
        const play = async (id: string, run: (p: XapiPlay) => Promise<void>) => {
          const p = await openXapiPlay(browser(), server, id);
          try {
            await run(p);
            expect(p.errors).toEqual([]);
          } finally {
            await p.close();
          }
        };
        /** The words under the activity, or null when the list does not show. */
        const listShown = async (p: XapiPlay) => {
          // WHY: the list is drawn as the result is read, in the same turn; a quiet page has drawn what it will draw.
          await p.quiet();
          const box = p.frame().locator('.hvl-review');
          return (await box.count()) > 0 && (await box.isVisible()) ? box.innerText() : null;
        };

        it(
          '[LTI-012][PROD-019] a Kolonne sends its other task’s score, and does not say that all was right while the video is unanswered or wrong',
          () =>
            play(ids.column, async (p) => {
              // Arrange
              const before = await storedParams(ids.column);
              // Act: the task under the video, right, with the video left out
              await answerTask(p, 'right');
              await p.until('the Kolonne’s result', rootSent(p, 'completed'));
              const videoUnanswered = await listShown(p);
              // Act: then the video's question, wrong
              await answerVideo(p, 'wrong');
              const videoWrong = await listShown(p);
              // Assert
              expect(ownResults(p)).toEqual(['completed 1/1']);
              expect([videoUnanswered, videoWrong]).toEqual([null, null]);
              expect(await storedParams(ids.column)).toEqual(before);
              expect(JSON.stringify(before)).toContain('"endscreens":[]');
            }),
          PLAY_MS,
        );

        it(
          '[LTI-012][PROD-019] a Kolonne whose video was answered wrong first sends the other task’s score, and lists the video’s question',
          () =>
            play(ids.column, async (p) => {
              // Act
              await answerVideo(p, 'wrong');
              await answerTask(p, 'right');
              await p.until('the Kolonne’s result', rootSent(p, 'completed'));
              // Assert
              expect(ownResults(p)).toEqual(['completed 1/1']);
              expect(await listShown(p)).toContain('Videoen seier at undervegsvurdering er tilbakemelding');
            }),
          PLAY_MS,
        );

        it(
          '[LTI-012][PROD-019] a Kolonne whose video has a submit screen sends nothing before «Send inn svar», and then the whole score with «Alt var rett»',
          () =>
            play(ids.submitScreen, async (p) => {
              // Act
              await answerTask(p, 'right');
              await answerVideo(p, 'right');
              await p.quiet();
              const beforeSubmitting = ownResults(p);
              await submitVideo(p);
              await p.until('the Kolonne’s result', rootSent(p, 'completed'));
              // Assert
              expect(beforeSubmitting).toEqual([]);
              expect(ownResults(p)).toEqual(['completed 2/2']);
              expect(await listShown(p)).toContain('Alt var rett denne gongen.');
            }),
          PLAY_MS,
        );

        it(
          '[LTI-012][H5P-005] a Kolonne with such a video and a set, left after the set’s first question, sends its score after the break',
          () =>
            play(ids.set, async (p) => {
              await answerTask(p, 'right');
              await answerSet(pieceAt(p.frame(), 1), ['rett ein']);
              await takeBreak(p, server);
              await answerSet(pieceAt(p.frame(), 1), ['gale to']);
              // Assert: 1 of 2 in the set and 1 of 1
              expect(await scored(p)).toEqual(['visit 2: 2/3']);
            }),
          PLAY_MS,
        );

        it(
          '[LTI-012] a Kolonne waits for a presentation whose only task is such a video, and sends the video’s points too',
          () =>
            play(ids.columnPresentation, async (p) => {
              // Act
              await answerTask(p, 'right');
              await p.quiet();
              const beforePresentation = ownResults(p);
              await finishPresentation(p);
              await p.until('the Kolonne’s result', rootSent(p, 'completed'));
              // Assert
              expect(beforePresentation).toEqual([]);
              expect(ownResults(p)).toEqual(['completed 2/2']);
            }),
          PLAY_MS,
        );

        it(
          '[LTI-012] a book whose only task is such a video sends its score with the report',
          () =>
            play(ids.book, async (p) => {
              // Act
              await sendInBook(p);
              await p.until('the book’s result', rootSent(p, 'completed'));
              // Assert
              expect(ownResults(p)).toEqual(['completed 1/1']);
            }),
          PLAY_MS,
        );

        it(
          '[LTI-012] a presentation whose only task is such a video sends its score from the summary slide',
          () =>
            play(ids.presentation, async (p) => {
              // Act
              const summarySlides = await finishPresentation(p);
              await p.until('the presentation’s result', rootSent(p, 'completed'));
              // Assert
              expect(summarySlides).toBe(1);
              expect(ownResults(p)).toEqual(['completed 1/1']);
            }),
          PLAY_MS,
        );
      });
    });
  },
);
