/**
 * videoActivityPlay — the student's side of the activities in ./videoActivities.ts: answering the video's question
 * and the Kolonne's own task, and sending in a video, a book and a presentation.
 *
 * Why: whether a score is sent depends on what the student has done, and in which order, so each part is a step of
 *      its own that a test can leave out or move.
 * Spec: LTI-012, H5P-009
 * Invariants:
 *   - Every step waits for H5P's statement or for the page's own state, never for a fixed time.
 *   - Button names are the Nynorsk texts of the package examples (D-078).
 * Collaborators: ./xapiCapture.ts (the session), ./xapiLearnerQuestions.ts (the check button and statement tests).
 * Tests: ../videoWithoutSubmitScreen.browser.int.test.ts
 */
import type { XapiPlay } from './xapiCapture.js';
import { CHECK, rootSent, subSent } from './xapiLearnerQuestions.js';
import { subContentIdOf, verbOf } from './xapiStatementShape.js';

/** Which option is picked: the right one stands first in both questions. */
export type Pick = 'right' | 'wrong';

/**
 * Plays the video until its question shows, answers it and checks.
 * @param p - The session.
 * @param pick - The option.
 */
export async function answerVideo(p: XapiPlay, pick: Pick): Promise<void> {
  const video = p.frame().locator('.h5p-interactive-video').first();
  p.step('video');
  await video.getByRole('button', { name: 'Spel av (k)' }).first().click();
  await video.getByRole('button', { name: 'Spørsmål om undervegsvurdering' }).click({ timeout: 30_000 });
  await video
    .locator('.h5p-answer:visible')
    .nth(pick === 'right' ? 0 : 1)
    .click();
  await video.locator(CHECK).first().click();
  await p.until('the video’s question answered', subSent('answered'));
}

/**
 * Goes on from the video's answered question to its submit screen at the end, and presses «Send inn svar».
 * @param p - The session, after `answerVideo`.
 */
export async function submitVideo(p: XapiPlay): Promise<void> {
  const video = p.frame().locator('.h5p-interactive-video').first();
  p.step('submit the video');
  await video.locator('.h5p-question-iv-continue:visible').first().click();
  await video.getByRole('button', { name: 'Send inn svar' }).click({ timeout: 30_000 });
}

/**
 * Answers the MultiChoice that stands at the bottom of the Kolonne, and checks.
 * @param p - The session.
 * @param pick - The option.
 */
export async function answerTask(p: XapiPlay, pick: Pick): Promise<void> {
  const task = p.frame().locator('.h5p-column-content.h5p-multichoice');
  p.step('task');
  await task
    .locator('.h5p-answer')
    .nth(pick === 'right' ? 0 : 1)
    .click();
  await task.locator(CHECK).first().click();
  await p.until('the task answered', subSent('answered'));
}

/**
 * Answers the video in the book's first chapter, goes to the summary page and presses «Send inn rapport».
 * @param p - The session, on the book's cover.
 */
export async function sendInBook(p: XapiPlay): Promise<void> {
  const f = p.frame();
  p.step('cover');
  await f.getByRole('button', { name: 'Les' }).click();
  await p.until('the book opened', rootSent(p, 'attempted'));
  await answerVideo(p, 'right');
  await f.getByRole('button', { name: 'Neste' }).filter({ visible: true }).first().click();
  await f.locator('.h5p-advanced-text').filter({ visible: true }).first().waitFor();
  // UPSTREAM: https://github.com/h5p/h5p-interactive-book/blob/90efced9d1fab953e289ac4bc6f751cdd93e0e9c/src/scripts/app.js
  // ignores a chapter change while the last one still animates; the wait can be removed when it no longer does.
  await f.waitForFunction(() => !document.querySelector('.h5p-interactive-book-animate'));
  await f
    .getByRole('button', { name: 'Lag samandrag og send inn' })
    .filter({ visible: true })
    .first()
    .click();
  p.step('submit');
  await f
    .getByRole('button', { name: /Send inn rapport/ })
    .first()
    .click();
}

/**
 * Answers the video on the presentation's second slide and goes on until the summary slide is reached.
 * @param p - The session, on the first slide; the presentation is the activity or the first piece of a Kolonne.
 * @returns How many summary slides the presentation has.
 */
export async function finishPresentation(p: XapiPlay): Promise<number> {
  type Slides = { getCurrentSlideIndex(): number };
  type Main = { H5P: { instances: (Slides | { getInstances(): Slides[] })[] } };
  const f = p.frame();
  const goTo = async (index: number) => {
    await f.getByRole('button', { name: 'Neste side' }).click();
    // WHY: a click during the slide's animation does not move, so each waits for the slide before it to stand still.
    await f.waitForFunction((i) => {
      const main = (window as unknown as Main).H5P.instances[0];
      const slides = main && 'getInstances' in main ? main.getInstances()[0] : main;
      return slides?.getCurrentSlideIndex() === i && !document.querySelector('.h5p-slide.h5p-animate');
    }, index);
  };
  await goTo(1);
  await answerVideo(p, 'right');
  p.step('summary');
  const slides = await f.locator('.h5p-slide').count();
  for (let index = 2; index < slides; index += 1) await goTo(index);
  return f.locator('.h5p-summary-slide').count();
}

/**
 * The activity's own results, in the order sent.
 * @param p - The session.
 * @returns E.g. `['completed 1/1']`.
 */
export const ownResults = (p: XapiPlay): string[] =>
  p.statements
    .filter(({ statement }) => statement.object.id === p.contentId && !subContentIdOf(statement))
    .filter(({ statement }) => statement.result?.score)
    .map(({ statement }) => {
      const { raw, max } = statement.result!.score!;
      return `${verbOf(statement)} ${raw}/${max}`;
    });
