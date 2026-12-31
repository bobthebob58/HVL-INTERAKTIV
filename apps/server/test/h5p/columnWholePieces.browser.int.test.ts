/**
 * Tests that the pieces of a «Kolonne» that hold questions of their own (QuestionSet, Course Presentation,
 * Interactive Video) each count with the one result they send for themselves, on the real content types in full
 * Chromium. packages/hvl-h5p-theme/src/columnResults.js keeps every report about a part of a piece from the Column,
 * whatever the piece's type, so this shows that the rule takes nothing from them. A video finished before a break
 * counts its end summary only when its clip has loaded, so its saved result waits for that. Memory Game's score in a
 * «Kolonne» is in ./memoryGame.browser.int.test.ts.
 *
 * Spec: LTI-012, H5P-005, H5P-009
 */
import type { Locator } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { asAccountUser } from '../../src/h5p/HvlH5pUser.js';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { answerMultiChoice, answerSummary, nextSlide, pieceAt } from '../support/scoredPiecePlay.js';
import {
  columnParams,
  multiChoice,
  presentation,
  publishActivity,
  questionSet,
  summary,
} from '../support/scoredPieces.js';
import { describeWithServices } from '../support/services.js';
import { ownResults, scored, takeBreak } from './support/columnScores.js';
import {
  answerVideoQuestion,
  closeDialog,
  openEndSummary,
  sendVideoAnswers,
  videoPiece,
} from './support/videoPiece.js';
import { openXapiPlay, type XapiPlay } from './support/xapiCapture.js';
import { rootSent, subSent } from './support/xapiLearnerQuestions.js';
import { libraryOf, verbOf } from './support/xapiStatementShape.js';

/** The results the pieces sent for themselves, e.g. `H5P.QuestionSet 1/2`. */
const pieceResults = (p: XapiPlay): string[] =>
  p.statements
    .filter((s) => verbOf(s.statement) === 'completed' && !rootSent(p, 'completed')(s))
    .map((s) => {
      const score = s.statement.result?.score;
      return `${libraryOf(s.statement)?.replace(/-[\d.]+$/, '')} ${score?.raw}/${score?.max}`;
    });

/** Answers a question set of two questions, the first right and the second wrong, and finishes it. */
async function playQuestionSet(set: Locator): Promise<void> {
  const question = set.locator('.question-container:visible');
  await answerMultiChoice(question);
  await set.locator('.h5p-theme-next:visible, .h5p-question-next:visible').first().click();
  await answerMultiChoice(question, false);
  await set.getByRole('button', { name: 'Avslutt' }).click();
}

describeWithServices('[LTI-012] pieces that hold questions count in a «Kolonne» (D-240)', () => {
  describeWithRealPackages('[LTI-012] on the real content types', () => {
    let server: RealTypesServer;
    beforeAll(async () => {
      server = await openRealTypesServer();
    }, 180_000);
    afterAll(() => server?.close());

    describeWithFullChromium('[LTI-012] played in full Chromium', (browser) => {
      it('[LTI-012] a question set, a presentation and a video each count once, with their own result', async () => {
        // Arrange
        const { piece, files } = await videoPiece(server);
        const pieces = [questionSet([multiChoice(), multiChoice()]), presentation([multiChoice()]), piece];
        const author = asAccountUser(server.author.actor);
        const id = await publishActivity(server.tb, author, 'H5P.Column 1.22', columnParams(pieces), files);
        const p = await openXapiPlay(browser(), server, id);
        try {
          // Act
          await playQuestionSet(pieceAt(p.frame(), 0));
          await answerMultiChoice(pieceAt(p.frame(), 1).locator('.h5p-current'));
          await nextSlide(pieceAt(p.frame(), 1));
          await answerVideoQuestion(pieceAt(p.frame(), 2));
          await p.quiet();
          const beforeTheVideoIsSent = ownResults(p);
          await sendVideoAnswers(pieceAt(p.frame(), 2));
          const sent = await scored(p);
          // Assert
          expect(pieceResults(p)).toEqual([
            'H5P.QuestionSet 1/2',
            'H5P.CoursePresentation 1/1',
            'H5P.InteractiveVideo 1/1',
          ]);
          expect([beforeTheVideoIsSent, sent]).toEqual([[], ['visit 1: 3/4']]);
          expect(p.errors).toEqual([]);
        } finally {
          await p.close();
        }
      }, 180_000);

      it('[LTI-012][H5P-005] a video finished before a break counts when its clip loads after the last answer', async () => {
        // Arrange
        const { piece, files } = await videoPiece(server, summary(2));
        const author = asAccountUser(server.author.actor);
        const params = columnParams([piece, multiChoice()]);
        const id = await publishActivity(server.tb, author, 'H5P.Column 1.22', params, files);
        const p = await openXapiPlay(browser(), server, id);
        const video = pieceAt(p.frame(), 0);
        let letClipThrough = (): void => undefined;
        const held = new Promise<void>((resolve) => (letClipThrough = resolve));
        try {
          await answerVideoQuestion(video);
          await openEndSummary(video);
          await answerSummary(video, ['rett ein', 'rett to']);
          await closeDialog(video);
          await sendVideoAnswers(video);
          await p.page.context().route(/clip.*webm/, async (route) => {
            await held;
            await route.fallback();
          });
          // Act
          await takeBreak(p, server);
          await answerMultiChoice(pieceAt(p.frame(), 1));
          await p.until('the answer after the break', subSent('answered'));
          await p.quiet();
          const beforeTheClip = ownResults(p);
          letClipThrough();
          // Assert: 1 of 1, 2 of 2 and 1 of 1
          expect(await scored(p)).toEqual(['visit 2: 4/4']);
          expect([beforeTheClip, p.errors]).toEqual([[], []]);
        } finally {
          letClipThrough();
          await p.close();
        }
      }, 180_000);
    });
  });
});
