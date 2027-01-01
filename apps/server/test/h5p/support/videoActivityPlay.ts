/**
 * videoActivityPlay — the student's side of the activities in ./videoActivities.ts: opening one, answering the task
 * beside the video, going through a book and a presentation until they send, and reading what the activity then sent
 * and shows. What is done inside the video is in ./videoTaskPlay.ts.
 *
 * Why: whether a score is sent depends on what the student has done, and in which order, so each part is a step of
 *      its own that a test can leave out or move.
 * Spec: LTI-012, H5P-009
 * Invariants:
 *   - Every step waits for H5P's statement or for the page's own state, never for a fixed time.
 *   - Button names are the Nynorsk texts of the package examples (D-078).
 * Collaborators: ./xapiCapture.ts (the session), ./xapiLearnerQuestions.ts (the check button and statement tests),
 *   ./videoTaskPlay.ts (answers the video).
 * Tests: ../videoWithoutSubmitScreen.browser.int.test.ts, ../videoWithSingleChoiceSet.browser.int.test.ts,
 *   ../videoWithClosingSummary.browser.int.test.ts, ../columnWithPresentation.browser.int.test.ts (`playActivity`)
 */
import type { Browser } from 'playwright-core';
import { expect } from 'vitest';
import type { RealTypesServer } from '../../support/realTypesPlayer.js';
import { answerVideo, type Pick } from './videoTaskPlay.js';
import { openXapiPlay, type XapiPlay } from './xapiCapture.js';
import { CHECK, rootSent, subSent } from './xapiLearnerQuestions.js';
import { subContentIdOf, verbOf } from './xapiStatementShape.js';

/**
 * Opens an activity as the learner, plays it, and checks that no page of it had an error.
 * @param browser - The running full Chromium.
 * @param server - From `openRealTypesServer`.
 * @param id - The activity.
 * @param run - What the learner does, and what the test expects.
 */
export async function playActivity(
  browser: Browser,
  server: RealTypesServer,
  id: string,
  run: (p: XapiPlay) => Promise<void>,
): Promise<void> {
  const p = await openXapiPlay(browser, server, id);
  try {
    await run(p);
    expect(p.errors).toEqual([]);
  } finally {
    await p.close();
  }
}

/** The words of the list «Ting å sjå på att» (Things to look at again) under the activity, or null when it does not show. */
export async function listShown(p: XapiPlay): Promise<string | null> {
  // WHY: the list is drawn as the result is read, in the same turn; a quiet page has drawn what it will draw.
  await p.quiet();
  const box = p.frame().locator('.hvl-review');
  return (await box.count()) > 0 && (await box.isVisible()) ? box.innerText() : null;
}

/** The task beside the video, in a Kolonne and in a presentation. */
const TASK = '.h5p-column-content.h5p-multichoice, .h5p-slide:first-child .h5p-multichoice';

/**
 * Answers the MultiChoice that stands at the bottom of the Kolonne or alone on the presentation's first slide, and checks.
 * @param p - The session.
 * @param pick - The option.
 */
export async function answerTask(p: XapiPlay, pick: Pick): Promise<void> {
  const task = p.frame().locator(TASK);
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
 * @param answer - How the video is answered: its MultiChoice right by default.
 */
export async function sendInBook(p: XapiPlay, answer = answerVideo): Promise<void> {
  const f = p.frame();
  p.step('cover');
  await f.getByRole('button', { name: 'Les' }).click();
  await p.until('the book opened', rootSent(p, 'attempted'));
  await answer(p, 'right');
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
 * @param answer - How the video is answered: its MultiChoice right by default; null leaves the video out.
 * @returns How many summary slides the presentation has.
 */
export async function finishPresentation(
  p: XapiPlay,
  answer: typeof answerVideo | null = answerVideo,
): Promise<number> {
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
  if (answer) await answer(p, 'right');
  const slides = await f.locator('.h5p-slide').count();
  for (let index = 2; index < slides; index += 1) {
    // WHY: the step starts at the last move, so a test that waits for a score does not accept one sent before it.
    if (index === slides - 1) p.step('summary');
    await goTo(index);
  }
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
