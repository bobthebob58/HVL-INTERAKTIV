/**
 * videoTaskPlay — what the student does inside the «Interaktiv video» of ./videoActivities.ts: answering what gives
 * points in it (a MultiChoice, a Single Choice Set or a closing Summary) and choosing «Send inn svar» (Submit Answers).
 *
 * Why: whether an activity sends its score depends on what is answered in its video, and on whether the video itself is
 *      sent in, so a test does these parts one by one, in the order it asks about.
 * Spec: LTI-012, H5P-009
 * Invariants:
 *   - Every step waits for H5P's statement or for the page's own state, never for a fixed time.
 *   - Button names are the Nynorsk texts of the package examples (D-078).
 * Collaborators: ./xapiCapture.ts (the session), ./xapiLearnerQuestions.ts (the check button), ./videoPiece.ts (the
 *   video's own dialog and bar), ../../support/scoredPiecePlay.ts (the set and the Summary).
 * Tests: ../videoWithoutSubmitScreen.browser.int.test.ts, ../videoWithSingleChoiceSet.browser.int.test.ts,
 *   ../videoWithClosingSummary.browser.int.test.ts
 */
import type { Locator } from 'playwright-core';
import { answerSet, answerSummary } from '../../support/scoredPiecePlay.js';
import { closeDialog, openEndSummary, sendVideoAnswers } from './videoPiece.js';
import type { CapturedStatement, XapiPlay } from './xapiCapture.js';
import { CHECK, subSent } from './xapiLearnerQuestions.js';
import { libraryOf } from './xapiStatementShape.js';

/** Which option is picked: the right one stands first in both questions. In a set, `wrong` is its second answer only. */
export type Pick = 'right' | 'wrong';

/** Matches the result a piece of this type sends for itself. */
const resultOf =
  (machineName: string) =>
  ({ statement }: CapturedStatement): boolean =>
    Boolean(libraryOf(statement)?.startsWith(`${machineName}-`) && statement.result?.score);

const videoOf = (p: XapiPlay): Locator => p.frame().locator('.h5p-interactive-video').first();

/** Plays the video until the button of its question shows, and opens the question. */
async function openQuestion(video: Locator): Promise<void> {
  await video.getByRole('button', { name: 'Spel av (k)' }).first().click();
  await video.getByRole('button', { name: 'Spørsmål om undervegsvurdering' }).click({ timeout: 30_000 });
}

/**
 * Plays the video until its question shows, answers it and checks.
 * @param p - The session.
 * @param pick - The option.
 */
export async function answerVideo(p: XapiPlay, pick: Pick): Promise<void> {
  const video = videoOf(p);
  p.step('video');
  await openQuestion(video);
  await video
    .locator('.h5p-answer:visible')
    .nth(pick === 'right' ? 0 : 1)
    .click();
  await video.locator(CHECK).first().click();
  await p.until('the video’s question answered', subSent('answered'));
}

/**
 * Plays the video until its Single Choice Set shows, answers the set's two questions and closes it.
 * @param p - The session.
 * @param pick - The option.
 */
export async function answerVideoSet(p: XapiPlay, pick: Pick): Promise<void> {
  const video = videoOf(p);
  p.step('video set');
  await openQuestion(video);
  await answerSet(video, ['rett ein', pick === 'right' ? 'rett to' : 'gale to']);
  await p.until('the set’s result', resultOf('H5P.SingleChoiceSet'));
  await closeDialog(video);
}

/**
 * Plays the video, opens its closing Summary at the end, chooses the right statement and closes it.
 * @param p - The session.
 */
export async function answerClosingSummary(p: XapiPlay): Promise<void> {
  const video = videoOf(p);
  p.step('closing Summary');
  await video.getByRole('button', { name: 'Spel av (k)' }).first().click();
  await openEndSummary(video);
  await answerSummary(video, ['rett ein']);
  await p.until('the Summary’s result', resultOf('H5P.Summary'));
  await closeDialog(video);
}

/**
 * Opens the submit screen from the video's bar, presses «Send inn svar» and waits until the video has sent its result.
 * @param p - The session, with something in the video answered and no question open.
 */
export async function submitFromBar(p: XapiPlay): Promise<void> {
  p.step('submit the video');
  await sendVideoAnswers(videoOf(p));
  await p.until('the video’s result', resultOf('H5P.InteractiveVideo'));
}

/**
 * Goes on from the video's answered question to its submit screen at the end, and presses «Send inn svar».
 * @param p - The session, after `answerVideo`.
 */
export async function submitVideo(p: XapiPlay): Promise<void> {
  const video = videoOf(p);
  p.step('submit the video');
  await video.locator('.h5p-question-iv-continue:visible').first().click();
  await video.getByRole('button', { name: 'Send inn svar' }).click({ timeout: 30_000 });
}
