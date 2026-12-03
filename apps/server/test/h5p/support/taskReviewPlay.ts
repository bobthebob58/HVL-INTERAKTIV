/**
 * taskReviewPlay — the student's side of the browser test of «Ting å sjå på att» (D-200): answering a real two-task
 * «Kolonne», reading the list and its sentence from the player document, and the requests the page makes
 * besides H5P's own.
 *
 * Why: PROD-019 says the list is built in the student's own browser from what H5P already reports, and sends
 *      nothing. Chromium's DevTools protocol records every request of the page and its frames; the watch reports
 *      each one that is none of the few kinds a played activity makes without the list. A request of one of those
 *      kinds (a file of the content, a statement) would pass it unseen; that the scripts make no request at all is
 *      held on their source. (A request's recorded initiator does not serve: a picture's address set from a timer is
 *      recorded as started by «other».)
 * Spec: PROD-019
 * Invariants:
 *   - Every step waits for H5P's statement or the list, never for a fixed time.
 *   - The list is read as a person sees it: visible, with the words of its heading, its line and its items.
 * Collaborators: ./xapiCapture.ts (the session), ./xapiLearnerQuestions.ts (the check button and statement tests),
 *   packages/hvl-h5p-theme/src/taskReview.js and taskReviewTasks.js (what is read),
 *   packages/hvl-h5p-theme/test/taskReviewSources.test.ts (the same promise, held on the scripts' source).
 * Tests: ../taskReview.browser.int.test.ts
 */
import type { CDPSession, Frame, Page } from 'playwright-core';
import type { XapiPlay } from './xapiCapture.js';
import { CHECK, rootSent, subSent } from './xapiLearnerQuestions.js';

/** What the list shows, as a person reads it. */
export interface ShownList {
  readonly heading: string;
  readonly line: string;
  readonly tasks: string[];
  /** The interface language the box carries. */
  readonly lang: string | null;
  /** The box sits right after the activity's container. */
  readonly afterActivity: boolean;
  /** What the status region said. */
  readonly said: string;
}

/** The two tasks of `createTwoTaskColumn` share one question; this is its text. */
export const COLUMN_QUESTION =
  'Kvifor er det lurt å leggje førebuinga med video og quiz til fasen før samlinga?';

/**
 * Answers both tasks of the two-task «Kolonne» with the given options and waits for the activity's own end.
 * @param p - The session.
 * @param picks - The option picked in task 1 and task 2 (0 is the right one).
 */
export async function answerColumn(p: XapiPlay, picks: readonly [number, number]): Promise<void> {
  for (const [n, pick] of picks.entries()) {
    const task = p.frame().locator('.h5p-multichoice').nth(n);
    p.step(`task${n + 1}`);
    await task.locator('.h5p-answer').nth(pick).click();
    await task.locator(CHECK).first().click();
    await p.until(`task ${n + 1} answered`, n === 0 ? subSent('answered') : rootSent(p, 'completed'));
  }
}

/**
 * Waits for the list and its sentence in the player document and reads them.
 * @param p - The session, after the activity's end.
 * @returns What the list shows.
 */
export async function shownList(p: XapiPlay): Promise<ShownList> {
  const frame = p.frame();
  const box = frame.locator('.hvl-review');
  await box.waitFor({ state: 'visible' });
  await frame.waitForFunction(
    () => (document.querySelector('.hvl-review-announcer')?.textContent ?? '') !== '',
  );
  return {
    heading: (await box.locator('h2').innerText()).trim(),
    line: (await box.locator('p').innerText()).trim(),
    tasks: (await box.locator('li').allInnerTexts()).map((text) => text.trim()),
    lang: await box.getAttribute('lang'),
    afterActivity: await box.evaluate((node) =>
      Boolean(node.previousElementSibling?.classList.contains('h5p-container')),
    ),
    said: (await frame.locator('.hvl-review-announcer').textContent()) ?? '',
  };
}

/** Marks the control request in its query. */
const CONTROL_MARK = 'hvl-request-watch-control';

/**
 * What a played activity may ask the server for without the list: H5P's saved progress and «finished» call, our
 * result sender's statements, and a static file a stylesheet or H5P loads late (a font, an image).
 */
const H5P_OWN: readonly [string, RegExp][] = [
  ['POST', /^\/api\/h5p\/xapi$/],
  ['GET', /\/contentUserData\//],
  ['POST', /\/contentUserData\//],
  ['POST', /\/setFinished$/],
  ['GET', /\/(core|libraries|theme|files)\//],
];

/**
 * Starts recording every request of the page, from now on.
 * @param page - The host page; the player is a same-origin frame in it, so its requests are the page's.
 * @returns A reader that first makes one control request from the player document (a `HEAD` of its own address),
 *   which must be recorded, then gives every other request that is none of H5P's own (`H5P_OWN`), as
 *   `<method> <path>`.
 */
export async function watchRequests(page: Page): Promise<(player: Frame) => Promise<string[]>> {
  const cdp: CDPSession = await page.context().newCDPSession(page);
  const others: string[] = [];
  let controlSeen = false;
  cdp.on('Network.requestWillBeSent', (event: { request: { url: string; method: string } }) => {
    const { method, url } = event.request;
    const address = new URL(url);
    if (method === 'HEAD' && address.search === `?${CONTROL_MARK}`) controlSeen = true;
    else if (!H5P_OWN.some(([m, path]) => m === method && path.test(address.pathname)))
      others.push(`${method} ${address.pathname}`);
  });
  await cdp.send('Network.enable');
  return async (player) => {
    // WHY: a control request the watch must see, so an empty list means "none", not "the watch was off".
    await player.evaluate((mark) => fetch(`${location.pathname}?${mark}`, { method: 'HEAD' }), CONTROL_MARK);
    for (const end = Date.now() + 5_000; !controlSeen && Date.now() < end;)
      await new Promise((resolve) => setTimeout(resolve, 50));
    if (!controlSeen) throw new Error('the control request was not recorded, so the watch saw nothing');
    return [...others];
  };
}
