/**
 * Integration tests for a stored file that is removed or replaced while an activity is downloaded as a package, on the
 * real routes and storages: the download is cut and has one error in the log, which gives the reason and names no file.
 *
 * Spec: H5P-004, NFR-006, DATA-009
 */
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { IncomingMessage } from 'node:http';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { activityFileKey, LARGE_BYTES, putActivityFile } from '../support/largeStoredFiles.js';
import { BOUND, openPackageDownloads, type PackageDownloads } from '../support/packageDownloads.js';
import { describeWithServices } from '../support/services.js';
import { openBehindKeepAlive, type StorageKeepAlive } from '../support/storageKeepAlive.js';

const NAME = 'videos/eit-namn.mp4';

describeWithServices('a stored file that changes while its activity is downloaded', () => {
  let downloads: PackageDownloads;
  let storage: StorageKeepAlive;
  beforeAll(async () => {
    ({ bed: downloads, storage } = await openBehindKeepAlive(openPackageDownloads));
  }, 60_000);
  afterEach(() => downloads.letGo());
  afterAll(async () => {
    await downloads?.close();
    await storage?.close();
  });

  const putFile = (id: string) => {
    const { runtime, db } = downloads.tb;
    return putActivityFile({ editor: runtime.editor, db }, id, NAME, randomBytes(LARGE_BYTES));
  };

  it.each([
    ['removed', (id: string) => downloads.tb.runtime.editor.contentStorage.deleteFile(id, NAME)],
    ['replaced by one of the same size', putFile],
  ])(
    '[H5P-004] [NFR-006] [DATA-009] a file that is %s while the package is sent cuts the download, with one error that gives the reason and names nothing',
    async (_how, change) => {
      // Arrange: the reader has taken the package's first bytes and stops, and the server has the file open
      const id = await downloads.tb.activity(downloads.owner);
      await putFile(id);
      const requestId = randomUUID();
      const reader = downloads.ask(`/h5p/download/${id}`, { requestId });
      const [answer] = (await once(reader, 'response')) as [IncomingMessage];
      await once(
        answer.on('error', () => undefined),
        'data',
      );
      answer.pause();
      await expect.poll(() => downloads.opened.streams.length, BOUND).toBeGreaterThan(0);
      // Act
      const over = new Promise((resolve) => answer.once('close', resolve));
      await change(id);
      answer.resume();
      await over;
      // Assert
      const log = await downloads.logged(requestId);
      const faults = downloads.errorsOf(requestId);
      expect({ status: answer.statusCode, whole: answer.complete, log }).toEqual({
        status: 200,
        whole: false,
        log: { aborted: true, errors: ['h5p request failed'] },
      });
      expect(faults.map(({ err }) => err)).toEqual([
        expect.objectContaining({ type: 'PackageFailedError', reason: 'stored-file-changed' }),
      ]);
      const text = JSON.stringify(faults);
      for (const word of ['eit-namn', activityFileKey(id, NAME), id]) expect(text).not.toContain(word);
      await downloads.expectNothingHeld();
    },
    40_000,
  );
});
