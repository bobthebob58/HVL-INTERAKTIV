/**
 * Browser test of a large sound file on the player page in Chromium: a learner plays it, pauses it, meanwhile sees
 * another stored file, then jumps ahead and hears it to its end.
 *
 * Why: the server reads a stored file from the storage in pieces and waits while the reader takes nothing. A browser
 *      asks for media in its own way (it leaves an answer waiting while the sound is paused, and asks anew from
 *      another byte after a jump), so only a real one shows that the pieces play as one file.
 * Spec: H5P-004, NFR-002
 * Invariants:
 *   - The page, its content policy, the file address on the files origin and the storage are the application's own;
 *     the test only adds a sound element and a picture to the page.
 *   - The large file is written to the bucket as one object, because the storage emulator gives a wrong checksum for
 *     an object that was uploaded in parts.
 *   - Every wait is for a state of the element, a loaded picture or an answer, and has a deadline.
 * Collaborators: ../support/appTestbed.ts, ../support/filesOriginFixtures.ts, ../support/silentWav.ts,
 *   ../support/openedStorageFiles.ts, ../support/fullChromium.ts, ../support/ltiLaunchDriver.ts.
 * Tests: this file; the pieces themselves are tested without a browser.
 */
import { createHash } from 'node:crypto';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import type { Page, Response } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { CANVAS_USERS } from '../../../../tools/mock-platform/mockPlatform.mjs';
import { filesOriginOf } from '../../src/config/filesOrigin.js';
import { createS3Client } from '../../src/infra/s3Client.js';
import { openAppTestbed, type AppTestbed } from '../support/appTestbed.js';
import { signedPath, STORED, storeUserFiles } from '../support/filesOriginFixtures.js';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { launchFromCanvas } from '../support/ltiLaunchDriver.js';
import { recordOpenedFiles, type OpenedStorageFiles } from '../support/openedStorageFiles.js';
import { describeWithServices } from '../support/services.js';
import { silentWav, WAV_BYTES_PER_SECOND } from '../support/silentWav.js';
import { removeSyntheticLibraryDirs } from '../support/syntheticLibraries.js';

const SOUND = 'audios/lyd.wav';
// WHY: about 44 MB. Chromium and the operating system together keep several megabytes of an answer nobody takes; only
// a much larger file is still being sent while the sound is paused. It is within the limit for one upload.
const SECONDS = 57;
// WHY: about 3 MB, so the jump and the sound after it pass at least two edges between pieces of 1 MiB.
const SECONDS_AFTER_JUMP = 4;
/** How long one wait may last, in milliseconds. */
const BOUND = { timeout: 30_000 };

describeWithServices('a stored sound file that is paused', () => {
  let tb: AppTestbed;
  let opened: OpenedStorageFiles;
  let contentId: string;
  const sound = silentWav(SECONDS);

  /** Writes the sound to the bucket and registers it as a file of the activity, as a save leaves one. */
  const storeSound = async (): Promise<void> => {
    const s3Key = `content/${contentId}/${SOUND}`;
    const s3 = createS3Client(tb.env);
    await s3.send(new PutObjectCommand({ Bucket: tb.env.S3_CONTENT_BUCKET, Key: s3Key, Body: sound }));
    s3.destroy();
    const sha256 = createHash('sha256').update(sound).digest('hex');
    await tb.db.h5PContentFile.create({
      data: { contentId, filename: SOUND, s3Key, size: sound.length, sha256 },
    });
  };
  beforeAll(async () => {
    tb = await openAppTestbed();
    contentId = await tb.activity(await tb.staffAccount(), { published: true });
    await storeUserFiles(tb, contentId);
    await storeSound();
    opened = recordOpenedFiles(tb.runtime.editor);
  }, 60_000);
  afterAll(async () => {
    await tb?.close();
    removeSyntheticLibraryDirs();
  });

  const addressOf = (file: string): string =>
    `${filesOriginOf(tb.env)}${signedPath(tb.runtime.fileGrants, '/h5p/files', contentId, file)}`;

  /** Opens the activity's player page as a student, as a launch from Canvas does. */
  const openPlayer = async (page: Page): Promise<void> => {
    const { ltik } = await launchFromCanvas(tb.app, tb.mock.canvas, {
      user: CANVAS_USERS.student,
      custom: { contentId },
      resourceLinkId: `paused-media-${contentId}`,
    });
    // WHY: an address with a launch token opens the player only when a page of the tool itself leads there.
    await page.goto(`${tb.toolUrl}/h5p/theme/tokens.css`, BOUND);
    const player = `${tb.toolUrl}/lti/play?ltik=${encodeURIComponent(ltik ?? '')}`;
    // WHY: started a moment later, so that the page's own answer to this call is not cut by its leaving.
    await page.evaluate((url) => void setTimeout(() => location.assign(url)), player);
    await page.waitForSelector('.h5p-content', { ...BOUND, state: 'attached' });
    await page.waitForLoadState('load', BOUND);
  };

  /** What an answer says about the file: the first byte sent and the file's whole size. */
  const partOf = (answer: Response): { from: number; total: number } => {
    const headers = answer.headers();
    const range = /^bytes (\d+)-\d+\/(\d+)$/.exec(headers['content-range'] ?? '');
    if (answer.status() === 206) return { from: Number(range?.[1]), total: Number(range?.[2]) };
    return { from: 0, total: Number(headers['content-length']) };
  };

  describeWithFullChromium('[H5P-004] on the player page in Chromium', (browser) => {
    it('[H5P-004] [NFR-002] a paused sound lets another file through, and plays to its end after a jump ahead', async () => {
      // Arrange
      const page = await browser().newPage();
      await openPlayer(page);
      opened.forget(); // the page's library files
      const address = addressOf(SOUND);
      const answers: Response[] = [];
      page.on('response', (answer) => void (answer.url() === address && answers.push(answer)));
      const audio = await page.evaluateHandle((src) => {
        const element = document.createElement('audio');
        element.crossOrigin = 'anonymous';
        element.preload = 'auto';
        element.src = src;
        return document.body.appendChild(element);
      }, address);
      // Act: play the sound's beginning, then pause
      await audio.evaluate((element) => element.play());
      await page.waitForFunction((element) => element.currentTime > 0, audio, BOUND);
      await audio.evaluate((element) => element.pause());
      const pausedAt = await audio.evaluate((element) => element.currentTime);
      const soundStreams = [...opened.streams];
      // Act: show another stored file meanwhile
      const pictureWidth = await page.evaluate(async (src) => {
        const picture = new Image();
        picture.crossOrigin = 'anonymous';
        picture.src = src;
        await picture.decode();
        return picture.naturalWidth;
      }, addressOf(STORED.image));
      const stillSending = soundStreams.some((stream) => !stream.closed);
      const answersBeforeJump = answers.length;
      // Act: jump ahead to the last seconds and play them, faster than normal so that the test is short
      await audio.evaluate((element, seconds) => {
        element.currentTime = element.duration - seconds;
        element.playbackRate = 4;
        return element.play();
      }, SECONDS_AFTER_JUMP);
      await page.waitForFunction((element) => element.ended || element.error, audio, BOUND);
      const end = await audio.evaluate(({ ended, error, currentTime, duration }) => ({
        ended,
        error: error?.message,
        currentTime,
        duration,
      }));
      // Assert: the pause came early in the file, the rest of the answer was waiting, and the picture was shown
      expect(pausedAt).toBeLessThan(SECONDS - SECONDS_AFTER_JUMP);
      expect(stillSending).toBe(true);
      expect(pictureWidth).toBe(1);
      // Assert: the first answer began at the file's first byte, and every answer named the file's true size
      const parts = answers.map(partOf);
      expect(parts[0]).toEqual({ from: 0, total: sound.length });
      expect(new Set(parts.map((part) => part.total))).toEqual(new Set([sound.length]));
      // Assert: the jump was a new request, for a byte at or before the moment jumped to
      const jumpedTo = sound.length - SECONDS_AFTER_JUMP * WAV_BYTES_PER_SECOND;
      const jump = parts[answersBeforeJump];
      expect(jump?.from).toBeGreaterThan(0);
      expect(jump?.from).toBeLessThanOrEqual(jumpedTo);
      // Assert: the sound ended, without an error
      expect(end).toEqual({ ended: true, error: undefined, currentTime: SECONDS, duration: SECONDS });
      await page.close();
    }, 120_000);
  });
});
