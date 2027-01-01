/**
 * Plays «Kolonner» (Column) that hold an «Interaktiv video» (Interactive Video), in full Chromium on the real content
 * types (D-243). Under a video the Kolonne waits for stands a line that names the button «Send inn svar» (Submit
 * Answers) as the video does. The Kolonne sends no score before that button is pressed; then the line goes, and after a
 * break it stays away, also while the clip loads. With two videos each has its own line. There is none for a video the
 * Kolonne does not wait for, or one whose clip cannot be loaded.
 *
 * Spec: PROD-020, LTI-012, H5P-005
 */
import { resolve } from 'node:path';
import type { Frame } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { removeBuiltPackages } from '../support/h5pPackageBuilder.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { describeWithServices } from '../support/services.js';
import { scored } from './support/columnScores.js';
import {
  columnThatWaits,
  linesDrawn,
  linesUnderVideos,
  videosStand,
  type WaitingColumn,
} from './support/sendAnswersPlay.js';
import { columnWithVideo } from './support/videoActivities.js';
import { answerTask, ownResults, playActivity } from './support/videoActivityPlay.js';
import { closeDialog } from './support/videoPiece.js';
import { answerVideo, submitFromBar } from './support/videoTaskPlay.js';
import type { XapiPlay } from './support/xapiCapture.js';
import { waitForAutosave } from './support/xapiLearnerQuestions.js';

const PLAY_MS = 90_000;
const LINE =
  'Hugs «Send inn svar» når du har svart på oppgåvene i videoen. Knappen finn du bak stjerna «Oppsummering» i ' +
  'videoen. Aktiviteten er ikkje ferdig før du har sendt inn svara.';
/** The library folders `npm run h5p:fetch-libraries` writes; the packages hold only the newer Interactive Video. */
const OLDER_VIDEO = ['H5PEditor.InteractiveVideo-1.25', 'H5P.InteractiveVideo-1.27'];
const CLIP = /\.webm/;

const firstVideo = (frame: Frame) => frame.locator('.h5p-interactive-video').first();

/** Answers the first video's question and closes it. */
async function answerFirstVideo(p: XapiPlay): Promise<void> {
  await answerVideo(p, 'right');
  await closeDialog(firstVideo(p.frame()));
}

/** Sends the first video in, and gives what then stands under each video. */
async function afterSending(p: XapiPlay): Promise<(string | null)[]> {
  await submitFromBar(p);
  await linesDrawn(p.frame());
  return linesUnderVideos(p.frame());
}

describeWithServices('[PROD-020] the line under a video a «Kolonne» waits for', () => {
  describeWithRealPackages('[PROD-020] on the real content types', () => {
    let server: RealTypesServer;
    beforeAll(async () => {
      server = await openRealTypesServer();
      const { libraryManager } = server.tb.runtime.editor;
      for (const folder of OLDER_VIDEO)
        await libraryManager.installFromDirectory(resolve(REAL_PACKAGES_DIR, '..', 'libraries', folder));
    }, 180_000);
    afterAll(async () => {
      removeBuiltPackages();
      await server?.close();
    });

    describeWithFullChromium('[PROD-020] played in full Chromium', (browser) => {
      const play = async (id: Promise<string>, run: (p: XapiPlay) => Promise<void>) =>
        playActivity(browser(), server, await id, run);
      const waiting = (options?: WaitingColumn) => columnThatWaits(server.tb, server.author, options);

      it(
        '[PROD-020][LTI-012] the line stands until «Send inn svar», when the score comes, and stays away after a break',
        () =>
          // WHY: a video with a closing Summary gives its full maximum only when its clip has loaded. Until then its
          // saved report does not count; the star, which comes later still, keeps the line away.
          play(waiting({ closingSummary: true }), async (p) => {
            // Arrange
            await videosStand(p.frame());
            const seen = [await linesUnderVideos(p.frame())];
            await answerTask(p, 'right');
            await answerFirstVideo(p);
            await p.quiet();
            seen.push(await linesUnderVideos(p.frame()));
            const scoreBefore = ownResults(p);
            // Act: the video is sent in
            seen.push(await afterSending(p));
            const score = await scored(p);
            await waitForAutosave(p, server);
            // Act: the page is opened again, with a clip that waits until the page has been read
            let letClipLoad = (): void => undefined;
            const held = new Promise<void>((done) => (letClipLoad = done));
            const clipAsked = new Promise<void>((asked) => {
              void p.page.context().route(CLIP, async (route) => {
                asked();
                await held;
                await route.continue();
              });
            });
            await p.reload();
            await clipAsked;
            await linesDrawn(p.frame());
            seen.push(await linesUnderVideos(p.frame()));
            letClipLoad();
            await videosStand(p.frame());
            seen.push(await linesUnderVideos(p.frame()));
            // Assert: 1 of 1 in the task, and 1 of 2 in the video, whose Summary was left
            expect(seen).toEqual([[LINE], [LINE], [null], [null], [null]]);
            expect([scoreBefore, score]).toEqual([[], ['visit 1: 2/3']]);
          }),
        PLAY_MS,
      );

      it(
        '[PROD-020] with two videos each has its line, which names the words on that video’s button; only the sent one’s goes',
        () =>
          play(waiting({ videos: 2 }), async (p) => {
            // Arrange
            await videosStand(p.frame());
            const before = await linesUnderVideos(p.frame());
            await answerFirstVideo(p);
            // Act
            await firstVideo(p.frame()).locator('.h5p-control.h5p-star').first().click();
            const button = firstVideo(p.frame()).getByRole('button', { name: 'Send inn svar' });
            const onButton = (await button.innerText()).trim();
            const inLine = await p.frame().locator('.hvl-send-answers p span').first().innerText();
            await button.click();
            await p
              .frame()
              .waitForFunction(() => document.querySelectorAll('.hvl-send-answers').length === 1);
            // Assert
            expect(before).toEqual([LINE, LINE]);
            expect(inLine).toBe(onButton);
            expect(await linesUnderVideos(p.frame())).toEqual([null, LINE]);
          }),
        PLAY_MS,
      );

      it(
        '[PROD-020] the older Column 1.18 with Interactive Video 1.27 shows the line, and takes it away when the video is sent in',
        () =>
          play(waiting({ versions: 'older' }), async (p) => {
            // Arrange
            await videosStand(p.frame());
            const before = await linesUnderVideos(p.frame());
            await answerFirstVideo(p);
            // Act
            const after = await afterSending(p);
            // Assert
            expect([before, after]).toEqual([[LINE], [null]]);
          }),
        PLAY_MS,
      );

      it.each([
        ['without a submit screen', false, undefined],
        ['whose only task is its closing Summary', true, 'closingSummary'],
      ] as const)(
        '[PROD-020] no line under a video %s, since the Kolonne does not wait for it',
        (_what, submitScreen, task) =>
          play(columnWithVideo(server.tb, server.author, submitScreen, task), async (p) => {
            await videosStand(p.frame());
            expect(await linesUnderVideos(p.frame())).toEqual([null]);
          }),
        PLAY_MS,
      );

      it(
        '[PROD-020] no line under a video whose clip cannot be loaded, since it has no star and no button',
        () =>
          play(waiting(), async (p) => {
            // Arrange: with the clip there is a line
            await videosStand(p.frame());
            const withClip = await linesUnderVideos(p.frame());
            await p.page.context().route(CLIP, (route) => route.fulfill({ status: 404, body: '' }));
            // Act
            await p.reload();
            await p.frame().waitForFunction(() => {
              const film = document.querySelector('video');
              return !!film && (!!film.error || film.networkState === HTMLMediaElement.NETWORK_NO_SOURCE);
            });
            await linesDrawn(p.frame());
            // Assert
            expect([withClip, await linesUnderVideos(p.frame())]).toEqual([[LINE], [null]]);
          }),
        PLAY_MS,
      );
    });
  });
});
