/**
 * Integration tests for saving an activity that takes over a large uploaded file, on the real routes and storages: the
 * stored copy is the upload, byte for byte, and a save whose upload fails on the way is an error that leaves nothing in
 * the storage and no activity.
 *
 * Spec: H5P-004, NFR-002
 */
import { randomBytes } from 'node:crypto';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import {
  activityFileKey,
  LARGE_BYTES,
  putUpload,
  sha256Of,
  storedObjectsOf,
  uploadKey,
} from '../support/largeStoredFiles.js';
import { storageConnectionsInUse } from '../support/openedStorageFiles.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices } from '../support/services.js';
import {
  openBehindKeepAlive,
  type StorageFailure,
  type StorageKeepAlive,
} from '../support/storageKeepAlive.js';

const TEST_TIME = 40_000;
/** Where the source fails: in its fourth MiB, on no boundary of anything. */
const FAILS_FROM = 3 * 1024 * 1024 + 12_345;

describeWithServices('saving an activity with a large uploaded file', () => {
  let tb: HttpTestbed;
  let storage: StorageKeepAlive;
  let owner: TestActor;
  beforeAll(async () => {
    ({ bed: tb, storage } = await openBehindKeepAlive(() => openHttpTestbed()));
    owner = await tb.actor('author');
  }, 60_000);
  afterEach(() => {
    storage?.heal();
    vi.restoreAllMocks();
  });
  afterAll(async () => {
    await tb?.close();
    await storage?.close();
  });

  /** Saves a new activity that shows the upload, as the editor does. */
  const saveWith = async (name: string) => {
    const media = { path: `${name}#tmp`, mime: 'image/png', width: 1, height: 1 };
    const params = { question: 'Kva?', answers: ['Ja'], media };
    const saved = await requestAs(tb.app, owner, 'post', '/h5p/content').send({
      library: 'H5P.MultiChoice 1.16',
      params: { params, metadata: { title: 'Stor fil', license: 'U' } },
    });
    const id = (saved.body as { contentId?: string }).contentId ?? '';
    return { status: saved.status, id };
  };
  const ownIds = async (): Promise<string[]> => {
    const where = { ownerUserId: owner.actor.accountId };
    return (await tb.db.h5PContent.findMany({ where, select: { id: true } })).map(({ id }) => id);
  };

  it(
    '[H5P-004] the stored copy of a large upload has its size and its bytes',
    async () => {
      // Arrange
      const name = 'images/stor.png';
      const bytes = randomBytes(LARGE_BYTES);
      await putUpload(tb.runtime.editor, owner.actor.accountId, name, bytes);
      // Act
      const { status, id } = await saveWith(name);
      // Assert
      const { params } = await tb.db.h5PContent.findUniqueOrThrow({
        where: { id },
        select: { params: true },
      });
      const { path } = (params as { media: { path: string } }).media;
      const select = { filename: true, size: true, sha256: true } as const;
      const files = await tb.db.h5PContentFile.findMany({ where: { contentId: id }, select });
      const objects = await storedObjectsOf(tb.runtime.editor, id);
      const copy = { size: LARGE_BYTES, sha256: sha256Of(bytes) };
      expect({ status, path }).toEqual({ status: 201, path: name });
      expect(files).toEqual([{ filename: name, ...copy }]);
      expect(objects).toEqual({ whole: [{ key: activityFileKey(id, name), ...copy }], unfinished: [] });
    },
    TEST_TIME,
  );

  it.each([
    ['breaks off', 'breaks off'],
    ['is gone', 'missing'],
    ['has another version', 'another version'],
  ] as [string, StorageFailure][])(
    '[H5P-004] [NFR-002] an upload that %s part-way through its copying fails the save and leaves nothing of it',
    async (_how, failure) => {
      // Arrange
      const name = `images/${failure.replace(' ', '-')}.png`;
      const { accountId } = owner.actor;
      await putUpload(tb.runtime.editor, accountId, name, randomBytes(LARGE_BYTES));
      const before = await ownIds();
      const begun = vi.spyOn(tb.runtime.editor.contentStorage, 'addContent');
      const failures = storage.failFrom(uploadKey(accountId, name), FAILS_FROM, failure);
      // Act
      const { status } = await saveWith(name);
      const id = String(await begun.mock.results[0]?.value);
      // Assert: the copying did meet the failure, and neither the activity nor a part of its file is stored
      expect(failures()).toBeGreaterThan(0);
      expect(status).toBe(500);
      expect(await ownIds()).toEqual(before);
      expect(await storedObjectsOf(tb.runtime.editor, id)).toEqual({ whole: [], unfinished: [] });
      await expect.poll(() => storageConnectionsInUse(tb.runtime.editor), { timeout: 5000 }).toBe(0);
    },
    TEST_TIME,
  );
});
