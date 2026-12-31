/**
 * Tests that a «Kolonne» sends its score once, when its last task is finished, on the real content types in full
 * Chromium. A Single Choice Set and a Summary report each question as they go; H5P.Column takes such a report for the
 * whole piece, so without packages/hvl-h5p-theme/src/columnResults.js it sends a score at the piece's first question,
 * and one right answer of two can give full marks. One Kolonne sends its score again each time it is opened, with the
 * script as without it: one whose tasks all repeat their own result as they open. The pieces that report nothing but
 * their own result are played in ./columnWholePieces.browser.int.test.ts, a play with a break in
 * ./columnResultsResumed.browser.int.test.ts.
 *
 * Spec: LTI-012, H5P-009, INS-001
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { asAccountUser } from '../../src/h5p/HvlH5pUser.js';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { answerMultiChoice, answerSet, answerSummary, pieceAt } from '../support/scoredPiecePlay.js';
import {
  columnParams,
  multiChoice,
  type Piece,
  publishActivity,
  singleChoiceSet,
  summary,
} from '../support/scoredPieces.js';
import { describeWithServices } from '../support/services.js';
import { ownResults, scored, takeBreak } from './support/columnScores.js';
import { REVERSED_SHUFFLE } from './support/reversedShuffle.js';
import { openXapiPlay } from './support/xapiCapture.js';
import { subSent } from './support/xapiLearnerQuestions.js';

const PLAY_MS = 120_000;
const COLUMN = 'H5P.Column 1.22';

describeWithServices('[LTI-012] a «Kolonne» sends its score when the last task is finished (D-240)', () => {
  describeWithRealPackages('[LTI-012] on the real content types', () => {
    let server: RealTypesServer;
    beforeAll(async () => {
      server = await openRealTypesServer();
    }, 180_000);
    afterAll(() => server?.close());
    const column = (...pieces: Piece[]) =>
      publishActivity(server.tb, asAccountUser(server.author.actor), COLUMN, columnParams(pieces));

    describeWithFullChromium('[LTI-012] played in full Chromium', (browser) => {
      const play = (id: string) => openXapiPlay(browser(), server, id, server.learner, REVERSED_SHUFFLE);

      it.each([
        { moves: 'by itself', ownButton: false },
        { moves: 'by its own button', ownButton: true },
      ])(
        '[LTI-012] a set last, moving on $moves: one right and one wrong give one result, 2 of 3',
        async ({ ownButton }) => {
          // Arrange
          const p = await play(await column(multiChoice(), singleChoiceSet(2, !ownButton)));
          try {
            // Act
            await answerMultiChoice(pieceAt(p.frame(), 0));
            await answerSet(pieceAt(p.frame(), 1), ['gale ein', 'rett to'], ownButton);
            const sent = await scored(p);
            // Assert: the bridge and insight still get an answer for each question of the set
            const answers = p.statements.filter(subSent('answered'));
            expect(sent).toEqual(['visit 1: 2/3']);
            expect(answers).toHaveLength(3);
            expect(p.errors).toEqual([]);
          } finally {
            await p.close();
          }
        },
        PLAY_MS,
      );

      it(
        '[LTI-012] a Summary last: one group right and one wrong give one result, 2 of 3',
        async () => {
          // Arrange
          const p = await play(await column(multiChoice(), summary(2)));
          try {
            // Act
            await answerMultiChoice(pieceAt(p.frame(), 0));
            await answerSummary(pieceAt(p.frame(), 1), ['rett ein', 'gale to', 'rett to']);
            const sent = await scored(p);
            // Assert
            expect(sent).toEqual(['visit 1: 2/3']);
            expect(p.errors).toEqual([]);
          } finally {
            await p.close();
          }
        },
        PLAY_MS,
      );

      it(
        '[LTI-012] a set of one question answered wrong counts as wrong, though the question’s own report says right',
        async () => {
          // Arrange
          const p = await play(await column(multiChoice(), singleChoiceSet(1)));
          try {
            // Act: the wrong alternative is shown first, which H5P's report of the question takes for the right one
            await answerMultiChoice(pieceAt(p.frame(), 0));
            await answerSet(pieceAt(p.frame(), 1), ['gale ein']);
            const sent = await scored(p);
            // Assert
            const question = p.statements.filter(subSent('answered')).at(-1)?.statement.result?.score;
            expect([question?.raw, question?.max]).toEqual([1, 1]);
            expect(sent).toEqual(['visit 1: 1/2']);
          } finally {
            await p.close();
          }
        },
        PLAY_MS,
      );

      it(
        '[LTI-012][INS-001] two Multiple Choice tasks that check themselves answer again as they open, and the score comes again',
        async () => {
          // Arrange: one click answers the task and checks it
          const p = await play(await column(multiChoice(true), multiChoice(true)));
          try {
            for (const place of [0, 1])
              await pieceAt(p.frame(), place).locator('.h5p-answer').first().click();
            await scored(p);
            // Act
            await takeBreak(p, server);
            // Assert: the answers come with the score, so the server's replay rule takes it for a new result (D-115)
            const answersAgain = p.statements.filter((s) => s.view === 2).filter(subSent('answered'));
            expect(ownResults(p)).toEqual(['visit 1: 2/2', 'visit 2: 2/2']);
            expect(answersAgain).toHaveLength(2);
          } finally {
            await p.close();
          }
        },
        PLAY_MS,
      );
    });
  });
});
