/**
 * End-to-end test of a «Kolonne»'s score in the Canvas gradebook, on the real content types, launched from the mock
 * Canvas. A Summary last gives one result, 2 of 3 points, under «beste resultat» (best result), where a score sent
 * at the piece's first group would have stood as full marks. A «Kolonne» whose tasks are done in two launches gives
 * its score in the second, where it would otherwise have sent none. A «Kolonne» with an Interactive Video without a
 * submit screen gives the score of its other task, where H5P alone would wait for the video and send none. The player
 * frame, the xAPI bridge, the grade bridge and the grade worker are the real ones (../test/support/realWebApp.ts).
 *
 * Spec: LTI-012, LTI-010, H5P-005
 */
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import type { Browser, Frame } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { CANVAS_USERS } from '../../../tools/mock-platform/mockPlatform.mjs';
import { asAccountUser } from '../src/h5p/HvlH5pUser.js';
import { clipFiles, videoPiece } from '../test/h5p/support/videoActivities.js';
import { openRealWebApp, type RealWebApp } from '../test/support/realWebApp.js';
import { describeWithRealWebApp } from '../test/support/realWebAppPrerequisites.js';
import { answerMultiChoice, answerSummary, pieceAt } from '../test/support/scoredPiecePlay.js';
import {
  columnParams,
  multiChoice,
  type Piece,
  publishActivity,
  summary,
} from '../test/support/scoredPieces.js';
import { testActor } from '../test/support/testActors.js';
import { launchCookieTestChromium } from '../test/support/thirdPartyCookies.js';
import { gradeWorkerOf, recordBridgePosts, startedPlayer } from './support/gradeBridgeFlow.js';
import { openCourse } from './support/launchHop.js';

/** What a learner does in one launch, and the verb of the last statement it makes the bridge post. */
interface Visit {
  readonly play: (player: Frame) => Promise<void>;
  readonly lastly: 'answered' | 'completed';
}

describeWithRealWebApp('[LTI-012] a «Kolonne» in the Canvas gradebook (D-240, D-241)', () => {
  let browser: Browser;
  let app: RealWebApp;
  beforeAll(async () => {
    browser = await launchCookieTestChromium();
    app = await openRealWebApp(browser);
  }, 240_000);
  afterAll(async () => {
    await app?.close();
    await browser?.close();
  });

  /**
   * A student opens an assignment that holds these pieces once per visit, each time in a new browser; the grade worker
   * runs after a visit that finishes the activity.
   * @param pieces - The pieces, from the top.
   * @param visits - What the student does in each launch.
   * @param files - The files the pieces name, by path, e.g. a video's clip.
   * @returns The activity's own results as the server stored them, and the scores Canvas received.
   */
  async function throughCanvas(
    pieces: readonly Piece[],
    visits: readonly Visit[],
    files: Readonly<Record<string, Buffer>> = {},
  ) {
    const author = asAccountUser(testActor('author', { accountId: app.authorId }));
    const params = columnParams(pieces);
    const streams = Object.fromEntries(
      Object.entries(files).map(([path, file]) => [path, Readable.from([file])]),
    );
    const contentId = await publishActivity(app.tb, author, 'H5P.Column 1.22', params, streams);
    const course = { id: `e2e-column-${randomUUID()}`, label: 'KOL101', title: 'Kolonne' };
    const resourceLinkId = course.id;
    const { db, mock } = app.tb;
    const placement = async () =>
      db.ltiPlacement.findFirstOrThrow({
        where: { contentId, resourceLinkId },
        include: { gradeSyncJobs: true },
      });
    for (const { play, lastly } of visits) {
      const context = await browser.newContext();
      const page = await context.newPage();
      const posts = recordBridgePosts(page);
      const user = CANVAS_USERS.student;
      const launch = {
        user,
        course,
        resourceLinkId,
        custom: { contentId },
        lineItem: '1',
        platformStorage: true,
      };
      await openCourse(page, mock.canvas, launch);
      const player = await startedPlayer(page, '/lti/play');
      await play(player);
      // WHY: the bridge posts within its 2-second tick, and H5P saves the learner's state every 5 seconds; both must
      // be stored before the student leaves.
      const posted = () => posts.some((post) => post.status === 202 && post.verbs.includes(lastly));
      await expect.poll(posted, { timeout: 20_000 }).toBe(true);
      await stateStored(player, contentId);
      await context.close();
      if (lastly === 'completed') {
        // WHY: the server queues the grade after it has answered the bridge.
        const queued = async () => (await placement()).gradeSyncJobs.map((job) => job.status);
        await expect.poll(queued, { timeout: 10_000 }).toEqual(['pending']);
        const worker = gradeWorkerOf(app, [(await placement()).id]);
        // WHY: a run holds the worker's lease for its interval, 15 seconds, so a second run waits for the first one's.
        await expect.poll(() => worker.runOnce(new Date()), { timeout: 30_000, interval: 1000 }).toBe('ran');
      }
    }
    const own = await db.xapiStatement.findMany({
      where: { contentId, subContentId: null, verb: 'completed' },
      orderBy: { timestamp: 'asc' },
    });
    const { attemptPolicy } = await placement();
    return {
      policy: attemptPolicy,
      own: own.map((row) => `${row.scoreRaw}/${row.scoreMax}`),
      canvas: mock.canvas.ags.scores
        .filter((score) => score.courseId === course.id)
        .map(({ score }) => `${Number(score.scoreGiven).toFixed(2)} of ${score.scoreMaximum}`),
    };
  }

  /** Waits until the activity's state as it stands in the player is stored. */
  async function stateStored(player: Frame, contentId: string): Promise<void> {
    type Main = { H5P: { instances: { getCurrentState(): unknown }[] } };
    const state = await player.evaluate(() =>
      JSON.stringify((window as unknown as Main).H5P.instances[0]?.getCurrentState()),
    );
    const stored = async () => {
      const row = await app.tb.db.h5PUserData.findFirst({ where: { contentId, dataType: 'state' } });
      return typeof row?.data === 'string' ? row.data : JSON.stringify(row?.data);
    };
    await expect.poll(stored, { timeout: 20_000 }).toBe(state);
  }

  it('[LTI-012] a Summary last, one group right and one wrong: one result, and 67 of 100 in Canvas', async () => {
    // Act
    const play = async (player: Frame) => {
      await answerMultiChoice(pieceAt(player, 0));
      await answerSummary(pieceAt(player, 1), ['rett ein', 'gale to', 'rett to']);
    };
    const seen = await throughCanvas([multiChoice(), summary(2)], [{ play, lastly: 'completed' }]);
    // Assert
    expect(seen).toEqual({ policy: 'best', own: ['2/3'], canvas: ['66.67 of 100'] });
  }, 180_000);

  it('[LTI-012][H5P-005] one task in each of two launches: the score reaches Canvas after the second', async () => {
    // Act
    const task = (place: number, right: boolean) => (player: Frame) =>
      answerMultiChoice(pieceAt(player, place), right);
    const seen = await throughCanvas(
      [multiChoice(), multiChoice()],
      [
        { play: task(0, false), lastly: 'answered' },
        { play: task(1, true), lastly: 'completed' },
      ],
    );
    // Assert
    expect(seen).toEqual({ policy: 'best', own: ['1/2'], canvas: ['50.00 of 100'] });
  }, 180_000);

  it('[LTI-012] a video without a submit screen, left alone: the other task’s 100 reaches Canvas', async () => {
    // Act
    const play = (player: Frame) => answerMultiChoice(pieceAt(player, 1));
    const seen = await throughCanvas(
      [await videoPiece(), multiChoice()],
      [{ play, lastly: 'completed' }],
      clipFiles(),
    );
    // Assert
    expect(seen).toEqual({ policy: 'best', own: ['1/1'], canvas: ['100.00 of 100'] });
  }, 180_000);
});
