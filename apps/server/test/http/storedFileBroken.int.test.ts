/**
 * Integration tests for a stored file whose later part the storage never sends whole, through the whole app: the
 * reader gets a cut answer, and the log calls it a fault of the storage, once, and not a file that changed.
 *
 * Why: a person who meets a cut file can only report that it stopped. Operations are told to alert on `error` lines,
 *      so a storage that fails must give one, and must not look like an author's ordinary change of the file.
 * Spec: H5P-004, NFR-006
 */
import { randomBytes } from 'node:crypto';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { openAppTestbed, type AppTestbed } from '../support/appTestbed.js';
import { filesHost, signedPath } from '../support/filesOriginFixtures.js';
import {
  activityFileKey,
  LARGE_BYTES,
  putActivityFile,
  putUpload,
  uploadKey,
} from '../support/largeStoredFiles.js';
import type { LogLine } from '../support/requestLogLines.js';
import { describeWithServices } from '../support/services.js';
import { stayingReader, type StayingReader } from '../support/stayingReader.js';
import { openBehindKeepAlive, type StorageKeepAlive } from '../support/storageKeepAlive.js';

const NAME = 'videos/stor.mp4';
/** Where the storage's answers break off: in the file's fourth MiB, on no boundary of anything. */
const BREAKS_AT = 3 * 1024 * 1024 + 12_345;
const BOUND = { timeout: 10_000 };

/** Where a file lies in the storage, and the signed path a browser reads it from. */
interface Served {
  readonly key: string;
  readonly path: string;
}

describeWithServices('a stored file whose later part never arrives whole', () => {
  let tb: AppTestbed;
  let storage: StorageKeepAlive;
  let ownerId: string;
  let reader: StayingReader | undefined;
  const bytes = randomBytes(LARGE_BYTES);
  beforeAll(async () => {
    ({ bed: tb, storage } = await openBehindKeepAlive(() => openAppTestbed()));
  }, 60_000);
  beforeEach(async () => {
    ownerId = await tb.staffAccount();
  });
  afterEach(() => {
    reader?.leave();
    storage?.heal();
  });
  afterAll(async () => {
    await tb?.close();
    await storage?.close();
  });

  const activityFile = async (): Promise<Served> => {
    const { editor, fileGrants } = tb.runtime;
    const id = await tb.activity(ownerId, { published: true });
    await putActivityFile({ editor, db: tb.db }, id, NAME, bytes);
    return { key: activityFileKey(id, NAME), path: signedPath(fileGrants, '/h5p/files', id, NAME) };
  };
  const upload = async (): Promise<Served> => {
    const { editor, uploadGrants } = tb.runtime;
    await putUpload(editor, ownerId, NAME, bytes);
    return { key: uploadKey(ownerId, NAME), path: signedPath(uploadGrants, '/h5p/uploads', ownerId, NAME) };
  };

  it.each([
    ['an activity’s file', activityFile],
    ['an upload that is not saved', upload],
  ])(
    '[H5P-004] [NFR-006] %s whose later part breaks off on every try ends in a cut answer and one error line',
    async (_what, store) => {
      // Arrange
      const { key, path } = await store();
      storage.failFrom(key, BREAKS_AT, 'breaks off');
      const from = tb.logs.length;
      const lines = () => tb.logs.slice(from).map((line) => JSON.parse(line) as LogLine);
      // Act
      reader = stayingReader(`${tb.toolUrl}${path}`, { Host: filesHost(tb) });
      const { status, body, whole } = await reader.takeRest();
      // WHY: the request's own line is written when the answer is over, and the error's line may come after it.
      await vi.waitFor(() => {
        const written = lines().map(({ msg }) => msg);
        expect(written).toEqual(expect.arrayContaining(['request', 'h5p request failed']));
      }, BOUND);
      // Assert: the reader has the whole pieces before the one that broke off, and nothing of that one
      expect({ status, whole, length: body.length }).toEqual({
        status: 200,
        whole: false,
        length: 3 * 1024 * 1024,
      });
      expect(body.equals(bytes.subarray(0, body.length))).toBe(true);
      const said = lines().filter(({ msg }) => msg !== 'request');
      expect(said.map(({ level, msg }) => [level, msg])).toEqual([['error', 'h5p request failed']]);
    },
    40_000,
  );
});
