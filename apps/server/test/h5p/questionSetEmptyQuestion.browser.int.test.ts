/**
 * Browser test of a «Sett med spørsmål» (Question Set) whose second question has no content type, as H5P's editor
 * leaves it when the author sets the type back to «-». Played on the real content type in full Chromium: the learner
 * answers both real questions, reaches the result page with the title of each, and finds both answers again after the
 * page is loaded anew. The stored activity keeps the empty entry.
 *
 * Spec: SEC-008, H5P-005
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { describeWithServices } from '../support/services.js';
import { storedParams, storeWithList } from './support/unreadablePieceActivities.js';
import { openXapiPlay, type XapiPlay } from './support/xapiCapture.js';
import { CHECK, rootSent, subSent, waitForAutosave } from './support/xapiLearnerQuestions.js';

/** The most one test takes; the page and statement waits inside it end before. */
const PAGE_MS = 180_000;
/** Titles of our own, so that the result page cannot show one by chance. */
const TITLES = ['Det fyrste spørsmålet', 'Det andre spørsmålet'];

type Piece = Record<string, unknown>;
/** Two questions of the example with a title each, and between them what the editor leaves for the type «-». */
const withEmptySecond = (questions: Piece[]): Piece[] =>
  questions
    .filter((question) => String(question.library).startsWith('H5P.MultiChoice '))
    .slice(0, 2)
    .map((question, n): Piece => ({
      ...question,
      metadata: { ...(question.metadata as Piece), title: TITLES[n] },
    }))
    .toSpliced(1, 0, {});

/** Answers the question on screen with its first option and waits until H5P has said so. */
async function answerShown(p: XapiPlay, n: number): Promise<void> {
  p.step(`question ${n}`);
  const question = p.frame().locator('.question-container:visible');
  await question.locator('.h5p-answer').first().click();
  await question.locator(CHECK).first().click();
  await p.until(`question ${n} answered`, subSent('answered'));
}
/** Whether the first option of the question on screen is the chosen one. */
const firstIsChosen = (p: XapiPlay) =>
  p.frame().locator('.question-container:visible .h5p-answer').first().getAttribute('aria-checked');

describeWithServices('[SEC-008] a Question Set with a question without a content type', () => {
  describeWithRealPackages('[SEC-008] on the real content type', () => {
    let server: RealTypesServer;
    let id = '';
    beforeAll(async () => {
      server = await openRealTypesServer();
      id = await storeWithList(server, 'H5P.QuestionSet', 'questions', withEmptySecond);
    }, 240_000);
    afterAll(() => server?.close());

    describeWithFullChromium('[SEC-008] in full Chromium', (browser) => {
      it(
        '[H5P-005] both answers are there again after the page is loaded anew',
        async () => {
          // Arrange
          const p = await openXapiPlay(browser(), server, id);
          try {
            await p.frame().getByRole('button', { name: 'Start' }).click();
            await answerShown(p, 1);
            await p.frame().getByRole('button', { name: 'Neste', exact: true }).click();
            await answerShown(p, 2);
            await waitForAutosave(p, server);
            // Act
            await p.reload();
            // Assert: the set opens at the second question; the first is one step back
            await expect.poll(() => firstIsChosen(p), { timeout: 20_000 }).toBe('true');
            await p.frame().getByRole('button', { name: 'Førre', exact: true }).click();
            await expect.poll(() => firstIsChosen(p), { timeout: 20_000 }).toBe('true');
            expect(p.errors).toEqual([]);
          } finally {
            await p.close();
          }
        },
        PAGE_MS,
      );

      it(
        '[SEC-008] the learner reaches the result page, which names both questions',
        async () => {
          // Arrange: another learner, with no saved answers
          const before = await storedParams(server, id);
          const p = await openXapiPlay(browser(), server, id, await server.tb.actor('learner'));
          try {
            const f = p.frame();
            // Act
            await f.getByRole('button', { name: 'Start' }).click();
            await answerShown(p, 1);
            await f.getByRole('button', { name: 'Neste', exact: true }).click();
            await answerShown(p, 2);
            await f.getByRole('button', { name: 'Avslutt', exact: true }).click();
            await p.until('the set completed', rootSent(p, 'completed'));
            await p.quiet();
            // Assert: the errors first, since a script error is what keeps the result page away
            expect(p.errors).toEqual([]);
            const result = f.locator('.questionset-results');
            await result.waitFor({ state: 'visible' });
            const shown = await result.innerText();
            expect(TITLES.filter((title) => !shown.includes(title))).toEqual([]);
            expect(await f.locator('.h5p-progress-dot').count(), 'one dot for each question').toBe(2);
            expect(await storedParams(server, id)).toEqual(before);
            expect((before.questions as Piece[])[1]).toEqual({});
          } finally {
            await p.close();
          }
        },
        PAGE_MS,
      );
    });
  });
});
