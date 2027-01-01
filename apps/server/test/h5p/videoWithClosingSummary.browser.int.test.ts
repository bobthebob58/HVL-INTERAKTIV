/**
 * Plays a «Kolonne» (Column) that holds an «Interaktiv video» (Interactive Video) whose only task is its closing Summary
 * («Oppsummering»), above a MultiChoice, in full Chromium on the real content types (D-242). H5P adds that Summary to the
 * video after the Kolonne has asked which of its pieces are tasks. So the Kolonne does not wait for the video, although
 * it has a submit screen, and its points are not in the score.
 *
 * Spec: LTI-012, H5P-009
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { removeBuiltPackages } from '../support/h5pPackageBuilder.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { describeWithServices } from '../support/services.js';
import { columnWithVideo } from './support/videoActivities.js';
import { answerTask, ownResults, playActivity } from './support/videoActivityPlay.js';
import { answerClosingSummary, submitFromBar } from './support/videoTaskPlay.js';
import type { XapiPlay } from './support/xapiCapture.js';
import { rootSent } from './support/xapiLearnerQuestions.js';

const PLAY_MS = 90_000;

describeWithServices('[LTI-012] a video whose only task is its closing Summary, in a «Kolonne»', () => {
  describeWithRealPackages('[LTI-012] on the real content types', () => {
    let server: RealTypesServer;
    beforeAll(async () => {
      server = await openRealTypesServer();
    }, 180_000);
    afterAll(async () => {
      removeBuiltPackages();
      await server?.close();
    });

    describeWithFullChromium('[LTI-012] played in full Chromium', (browser) => {
      /** Plays a Kolonne of the test's own: H5P goes on from the learner's saved answers in one that was played. */
      const play = async (run: (p: XapiPlay) => Promise<void>) => {
        const id = await columnWithVideo(server.tb, server.author, true, 'closingSummary');
        await playActivity(browser(), server, id, run);
      };

      it(
        '[LTI-012] the Kolonne sends its other task’s score without waiting for the video',
        () =>
          play(async (p) => {
            await answerTask(p, 'right');
            await p.until('the Kolonne’s result', rootSent(p, 'completed'));
            expect(ownResults(p)).toEqual(['completed 1/1']);
          }),
        PLAY_MS,
      );

      it(
        '[LTI-012] the Kolonne leaves the Summary’s points out, also when the video is sent in first',
        () =>
          play(async (p) => {
            // Act
            await answerClosingSummary(p);
            await submitFromBar(p);
            await answerTask(p, 'right');
            await p.until('the Kolonne’s result', rootSent(p, 'completed'));
            await p.quiet();
            // Assert
            expect(ownResults(p)).toEqual(['completed 1/1']);
          }),
        PLAY_MS,
      );
    });
  });
});
