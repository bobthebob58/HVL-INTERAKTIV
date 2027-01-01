/**
 * videoPiece — the package example's «Interaktiv video» as a piece of a «Kolonne», with a page to send the answers
 * in, and what a learner does in it: answer its question, choose the statements of its end summary, send the answers.
 *
 * Why: an Interactive Video sends its own result only from its submit screen, and its end summary is drawn only when
 *      it is shown, so a test of a Column's score plays the video to that screen (LTI-012).
 * Spec: LTI-012, H5P-009
 * Invariants:
 *   - The clip is the example's own, read from the imported example activity; the repository holds no new video.
 *   - The end summary shows a second before the end of the clip's 6. The submit screen's mark is set in the clip's
 *     last second, and H5P moves such a mark to the end: when the clip ends, the submit screen covers the video.
 * Collaborators: ../../support/scoredPieces.ts (`Piece`, `publishActivity`), ../../support/realTypesPlayer.ts.
 * Tests: ../columnWholePieces.browser.int.test.ts, ../summaryRestore.browser.int.test.ts,
 *   ../videoWithSingleChoiceSet.browser.int.test.ts, ../videoWithClosingSummary.browser.int.test.ts (through
 *   ./videoTaskPlay.ts)
 */
import { randomUUID } from 'node:crypto';
import type { Readable } from 'node:stream';
import type { Locator } from 'playwright-core';
import { asAccountUser } from '../../../src/h5p/HvlH5pUser.js';
import { packageExamples } from '../../support/realPackages.js';
import type { RealTypesServer } from '../../support/realTypesPlayer.js';
import type { Piece } from '../../support/scoredPieces.js';
import { answerMultiChoice } from '../../support/scoredPiecePlay.js';

const CLIP = 'videos/clip.webm';

interface VideoParams extends Record<string, unknown> {
  interactiveVideo: {
    summary: { task?: Piece; displayAt?: number };
    video: { textTracks?: object };
    assets: { endscreens?: object[] };
  };
}

/** A video piece and the file it needs. */
export interface VideoPiece {
  readonly piece: Piece;
  readonly files: Readonly<Record<string, Readable>>;
}

/**
 * The example video as a piece: one MultiChoice of its own, a submit screen, and an end summary when one is given.
 * @param server - From `openRealTypesServer`.
 * @param endSummary - The Summary at the end; none by default.
 */
export async function videoPiece(server: RealTypesServer, endSummary?: Piece): Promise<VideoPiece> {
  const example = (await packageExamples()).find((e) => e.library.startsWith('H5P.InteractiveVideo '));
  if (!example) throw new Error('the Interactive Video example is missing');
  const params = structuredClone(example.params) as VideoParams;
  const { interactiveVideo } = params;
  interactiveVideo.summary = endSummary ? { task: endSummary, displayAt: 1 } : {};
  delete interactiveVideo.video.textTracks;
  interactiveVideo.assets.endscreens = [{ time: 5.9, label: '0:05 Innsendingsside' }];
  const clip = await server.tb.runtime.editor.contentStorage.getFileStream(
    server.ids.get('H5P.InteractiveVideo') ?? '',
    CLIP,
    asAccountUser(server.author.actor),
  );
  const metadata = { title: 'Video', license: 'U', contentType: 'Interactive Video' };
  return {
    piece: { library: example.library, subContentId: randomUUID(), metadata, params },
    files: { [CLIP]: clip },
  };
}

/** Plays the video to its question, answers it and closes it. */
export async function answerVideoQuestion(video: Locator, right = true): Promise<void> {
  await video.getByRole('button', { name: 'Spel av (k)' }).first().click();
  await video.getByRole('button', { name: 'Spørsmål om undervegsvurdering' }).click({ timeout: 30_000 });
  await answerMultiChoice(video, right);
  await closeDialog(video);
}

/**
 * Moves the video to its last second, where the button to the end summary stands, and opens the summary.
 * @param video - The video's box, once it can play.
 */
export async function openEndSummary(video: Locator): Promise<void> {
  // WHY: the video draws the button while it plays, and at its end the submit screen covers the button. The page itself
  // pauses the film when the button stands, because a request from this process can come too late.
  await video
    .locator('video')
    .first()
    .evaluate((element) => {
      const film = element as HTMLVideoElement;
      film.currentTime = 5.2;
      // WHY: with a slow clip the pause below can come before the film plays; the browser then rejects this request,
      // which would stand among the page's errors as if H5P had made it.
      film.play().catch(() => undefined);
      const pauseAtButton = (): void => {
        if (film.closest('.h5p-interactive-video')?.querySelector('.h5p-interaction.h5p-end-summary'))
          film.pause();
        else requestAnimationFrame(pauseAtButton);
      };
      requestAnimationFrame(pauseAtButton);
    });
  await video.locator('.h5p-interaction.h5p-end-summary').click();
  await video.locator('.h5p-dialog .h5p-summary').waitFor();
}

/** Closes the question or summary that is open over the video. */
export const closeDialog = (video: Locator): Promise<void> =>
  video.locator('.h5p-dialog-close:visible').first().click();

/** Opens the submit screen from the video's bar and sends the answers. */
export async function sendVideoAnswers(video: Locator): Promise<void> {
  await video.locator('.h5p-control.h5p-star').first().click();
  await video.getByRole('button', { name: 'Send inn svar' }).first().click({ timeout: 30_000 });
}
