/**
 * sendAnswersPlay — the activities and the steps for the line under a video that a «Kolonne» (Column) waits for
 * (PROD-020): Kolonner with one or two videos that have a submit screen, and what a learner reads under each video.
 *
 * Why: the line shows only when H5P's own video has made its star and its submit screen, so its tests need the real
 *      libraries, and a wait for that moment that does not rest on time (D-243).
 * Spec: PROD-020, LTI-012
 * Invariants:
 *   - The video is the one of ./videoActivities.ts: a clip of six seconds with one question and a submit screen.
 *   - `videosStand` waits for what each video has made, and then for the timer in which a line is drawn; so a line that
 *     is missing after it is missing for good.
 * Collaborators: ./videoActivities.ts, ../../support/scoredPieces.ts, ./xapiCapture.ts (the session).
 * Tests: ../sendAnswersLine.browser.int.test.ts, ../../../a11y/sendAnswersLine.a11y.test.ts
 */
import { randomUUID } from 'node:crypto';
import type { Frame } from 'playwright-core';
import type { TestActor } from '../../support/httpTestbed.js';
import { type Piece, summary } from '../../support/scoredPieces.js';
import { columnOf, importActivity, taskPiece, videoPiece } from './videoActivities.js';

type Importer = Parameters<typeof importActivity>[0];

/** The libraries a Kolonne and its video can have: what the editor offers, and the older pair it also lists. */
export const VERSIONS = {
  current: { column: 'H5P.Column 1.22', video: 'H5P.InteractiveVideo 1.28' },
  older: { column: 'H5P.Column 1.18', video: 'H5P.InteractiveVideo 1.27' },
} as const;

/** What the activity of a test is. */
export interface WaitingColumn {
  readonly versions?: keyof typeof VERSIONS;
  /** How many videos stand above the other task; one by default. */
  readonly videos?: 1 | 2;
  /** Whether each video also has a closing Summary, which it adds when its clip has loaded. */
  readonly closingSummary?: boolean;
}

/**
 * Imports and publishes a «Kolonne» with videos that have a question and a submit screen, above a MultiChoice.
 * @param tb - Where it is imported.
 * @param author - Who owns it.
 * @param options - The versions, the number of videos and what is in them.
 * @returns The activity's ID.
 */
export async function columnThatWaits(
  tb: Importer,
  author: TestActor,
  options: WaitingColumn = {},
): Promise<string> {
  const libraries = VERSIONS[options.versions ?? 'current'];
  const videos: Piece[] = [];
  for (let i = 0; i < (options.videos ?? 1); i += 1) {
    const video = await videoPiece(true);
    if (options.closingSummary)
      Object.assign(video.params.interactiveVideo as object, {
        summary: { task: summary(1), displayAt: 1 },
      });
    videos.push({ ...video, library: libraries.video, subContentId: randomUUID() });
  }
  return importActivity(tb, author, libraries.column, columnOf(...videos, await taskPiece()));
}

/** What H5P makes available of a Kolonne and its pieces. */
interface Main {
  H5P?: {
    instances?: { getInstances?(): { libraryInfo: { machineName: string }; controls?: object }[] }[];
  };
}

/** Waits until every video of the Kolonne has its bar, and until the lines that belong there have been drawn. */
export async function videosStand(frame: Frame): Promise<void> {
  await frame.waitForFunction(() => {
    const pieces = (window as unknown as Main).H5P?.instances?.[0]?.getInstances?.() ?? [];
    const videos = pieces.filter((piece) => piece.libraryInfo.machineName === 'H5P.InteractiveVideo');
    return videos.length > 0 && videos.every((video) => video.controls);
  });
  await linesDrawn(frame);
}

/** Waits until a timer set now has run, so that the one in which a line is drawn has run before it. */
export const linesDrawn = (frame: Frame): Promise<void> =>
  frame.evaluate(() => new Promise<void>((done) => setTimeout(done, 20)));

/** What stands right under each video of the Kolonne: the line's words, or null. */
export const linesUnderVideos = (frame: Frame): Promise<(string | null)[]> =>
  frame
    .locator('.h5p-column-content.h5p-interactive-video')
    .evaluateAll((videos) =>
      videos.map(({ nextElementSibling: next }) =>
        next?.classList.contains('hvl-send-answers') ? (next as HTMLElement).innerText.trim() : null,
      ),
    );
