/**
 * Plays activities that hold an «Interaktiv video» (Interactive Video) whose only question is a «Sett med
 * eittvalsspørsmål» (Single Choice Set) of two, in full Chromium on the real content types (D-242). Such a video counts
 * as a task. A «Kolonne» (Column) sends no score before the learner has chosen «Send inn svar» (Submit Answers) in the
 * video, and then it sends the video's points too. It does not wait for a video without a submit screen (D-241). A book and a
 * presentation whose only task is such a video send its score, a presentation counts the video also when it is
 * skipped, and a Kolonne waits for the summary slide of a presentation that holds one.
 *
 * The first three tests hold what the help page tells the teacher about a video in a Kolonne
 * (`help.canvasAssignmentColumn`).
 *
 * Spec: LTI-012, H5P-009, PROD-019
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { removeBuiltPackages } from '../support/h5pPackageBuilder.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { describeWithServices } from '../support/services.js';
import {
  bookWithVideo,
  columnWithPresentation,
  columnWithVideo,
  presentationWithTaskAndVideo,
  presentationWithVideo,
} from './support/videoActivities.js';
import {
  answerTask,
  finishPresentation,
  listShown,
  ownResults,
  playActivity,
  sendInBook,
} from './support/videoActivityPlay.js';
import { answerVideoSet, submitFromBar } from './support/videoTaskPlay.js';
import type { XapiPlay } from './support/xapiCapture.js';
import { rootSent } from './support/xapiLearnerQuestions.js';

const PLAY_MS = 90_000;
const SET = 'singleChoiceSet';

describeWithServices(
  '[LTI-012] a video whose only question is a Single Choice Set, inside another activity',
  () => {
    describeWithRealPackages('[LTI-012] on the real content types', () => {
      let server: RealTypesServer;
      type Activity =
        | 'submitScreen'
        | 'wrongAnswer'
        | 'column'
        | 'book'
        | 'presentation'
        | 'taskAndVideo'
        | 'columnPresentation';
      let ids: Record<Activity, string>;
      beforeAll(async () => {
        server = await openRealTypesServer();
        const { tb, author } = server;
        // WHY: H5P goes on from the learner's saved answers, so each test plays an activity of its own.
        ids = {
          submitScreen: await columnWithVideo(tb, author, true, SET),
          wrongAnswer: await columnWithVideo(tb, author, true, SET),
          column: await columnWithVideo(tb, author, false, SET),
          book: await bookWithVideo(tb, author, SET),
          presentation: await presentationWithVideo(tb, author, SET),
          taskAndVideo: await presentationWithTaskAndVideo(tb, author, SET),
          columnPresentation: await columnWithPresentation(tb, author, SET),
        };
      }, 180_000);
      afterAll(async () => {
        removeBuiltPackages();
        await server?.close();
      });

      describeWithFullChromium('[LTI-012] played in full Chromium', (browser) => {
        const play = (activity: Activity, run: (p: XapiPlay) => Promise<void>) =>
          playActivity(browser(), server, ids[activity], run);
        /** The activity's own results, once nothing more arrives. */
        const settledResults = async (p: XapiPlay) => {
          await p.quiet();
          return ownResults(p);
        };

        it(
          '[LTI-012][PROD-019] a Kolonne sends nothing before «Send inn svar» in the video, and then the whole score with «Alt var rett»',
          () =>
            play('submitScreen', async (p) => {
              // Act
              await answerTask(p, 'right');
              expect(await settledResults(p)).toEqual([]);
              await answerVideoSet(p, 'right');
              expect(await settledResults(p)).toEqual([]);
              await submitFromBar(p);
              await p.until('the Kolonne’s result', rootSent(p, 'completed'));
              // Assert
              expect(await listShown(p)).toContain('Alt var rett denne gongen.');
              expect(ownResults(p)).toEqual(['completed 3/3']);
            }),
          PLAY_MS,
        );

        it(
          '[LTI-012][PROD-019] a Kolonne counts a wrong answer in the set, and lists its question',
          () =>
            play('wrongAnswer', async (p) => {
              // Act
              await answerVideoSet(p, 'wrong');
              await submitFromBar(p);
              await answerTask(p, 'right');
              await p.until('the Kolonne’s result', rootSent(p, 'completed'));
              // Assert
              expect(await listShown(p)).toContain('Spørsmål to');
              expect(ownResults(p)).toEqual(['completed 2/3']);
            }),
          PLAY_MS,
        );

        it(
          '[LTI-012][PROD-019] a Kolonne whose video has no submit screen sends its other task’s score, and does not say that all was right',
          () =>
            play('column', async (p) => {
              // Act
              await answerTask(p, 'right');
              await p.until('the Kolonne’s result', rootSent(p, 'completed'));
              const videoUnanswered = await listShown(p);
              await answerVideoSet(p, 'wrong');
              // Assert
              expect([videoUnanswered, await listShown(p)]).toEqual([null, null]);
              expect(ownResults(p)).toEqual(['completed 1/1']);
            }),
          PLAY_MS,
        );

        it(
          '[LTI-012] a book whose only task is such a video sends its score with the report',
          () =>
            play('book', async (p) => {
              await sendInBook(p, answerVideoSet);
              await p.until('the book’s result', rootSent(p, 'completed'));
              expect(await settledResults(p)).toEqual(['completed 2/2']);
            }),
          PLAY_MS,
        );

        it(
          '[LTI-012] a presentation whose only task is such a video sends its score from the summary slide',
          () =>
            play('presentation', async (p) => {
              const summarySlides = await finishPresentation(p, answerVideoSet);
              expect(summarySlides).toBe(1);
              await p.until('the presentation’s result', rootSent(p, 'completed'));
              expect(await settledResults(p)).toEqual(['completed 2/2']);
            }),
          PLAY_MS,
        );

        it(
          '[LTI-012] a presentation counts such a video also when it is skipped: 1 of 3 with a right MultiChoice',
          () =>
            play('taskAndVideo', async (p) => {
              await answerTask(p, 'right');
              await finishPresentation(p, null);
              await p.until('the presentation’s result', rootSent(p, 'completed'));
              expect(await settledResults(p)).toEqual(['completed 1/3']);
            }),
          PLAY_MS,
        );

        it(
          '[LTI-012] a Kolonne waits for the summary slide of a presentation that holds such a video, and sends its points too',
          () =>
            play('columnPresentation', async (p) => {
              // Act
              await answerTask(p, 'right');
              expect(await settledResults(p)).toEqual([]);
              await finishPresentation(p, async (session, pick) => {
                await answerVideoSet(session, pick);
                expect(await settledResults(session)).toEqual([]);
              });
              await p.until('the Kolonne’s result', rootSent(p, 'completed'));
              // Assert
              expect(await settledResults(p)).toEqual(['completed 3/3']);
            }),
          PLAY_MS,
        );
      });
    });
  },
);
