/**
 * Integration tests for readers who stay but take nothing, or little, of a large stored file, on the real routes and
 * storages: between two parts of a file they hold no storage connection, so everyone else is still served.
 *
 * Spec: NFR-002
 */
import { randomBytes } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { signedPath } from '../support/filesOriginFixtures.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { LARGE_BYTES, putActivityFile, putUpload } from '../support/largeStoredFiles.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import {
  recordOpenedFiles,
  storageConnections,
  storageConnectionsInUse,
} from '../support/openedStorageFiles.js';
import { describeWithServices } from '../support/services.js';
import { stayingReader, type Pace, type StayingReader } from '../support/stayingReader.js';
import { openBehindKeepAlive, type StorageKeepAlive } from '../support/storageKeepAlive.js';
import { PNG_1X1, rawBody, uploadEditorFile } from '../support/uploadFixtures.js';

const LARGE = 'videos/stor.mp4';
const SMALL = 'images/liten.png';
/** How long the server may take, in milliseconds, for what a reader in an ordinary situation gets at once. */
const DEADLINE = 15_000;
const TEST_TIME = 60_000;

describeWithServices('readers who stay and do not take a large file', () => {
  let tb: HttpTestbed;
  let storage: StorageKeepAlive;
  let owner: TestActor;
  let id: string;
  let origin: string;
  const readers: StayingReader[] = [];
  beforeAll(async () => {
    ({ bed: tb, storage } = await openBehindKeepAlive(() => openHttpTestbed()));
    owner = await tb.actor('author');
    id = await tb.activity(owner);
    const { editor } = tb.runtime;
    const bytes = randomBytes(LARGE_BYTES);
    await putActivityFile({ editor, db: tb.db }, id, LARGE, bytes);
    await putActivityFile({ editor, db: tb.db }, id, SMALL, PNG_1X1);
    await putUpload(editor, owner.actor.accountId, LARGE, bytes);
    origin = await listenOnLoopback(tb.app);
  }, TEST_TIME);
  afterEach(async () => {
    readers.splice(0).forEach((reader) => reader.leave());
    await expect.poll(inUse, { timeout: DEADLINE }).toBe(0);
  });
  afterAll(async () => {
    await closeLoopbackServers();
    await tb?.close();
    await storage?.close();
  });

  const inUse = (): number => storageConnectionsInUse(tb.runtime.editor);
  const activityFile = (name = LARGE): string => signedPath(tb.runtime.fileGrants, '/h5p/files', id, name);
  const upload = (): string =>
    signedPath(tb.runtime.uploadGrants, '/h5p/uploads', owner.actor.accountId, LARGE);

  /** Lets `count` more readers ask for a path; resolves when `begun` of them have their first bytes. */
  const readersOf = async (path: string, pace: Pace, count: number, begun: number): Promise<void> => {
    const headers = { [owner.header[0]]: owner.header[1] };
    for (let nr = 0; nr < count; nr += 1) readers.push(stayingReader(`${origin}${path}`, headers, pace));
    const having = () => readers.filter((reader) => reader.hasBytes()).length;
    await expect.poll(having, { timeout: DEADLINE }).toBeGreaterThanOrEqual(begun);
  };
  /** The number of connections in use once every reader has bytes and none is in use, or at the deadline. */
  const inUseInTheEnd = async (): Promise<number> => {
    const free = () => readers.every((reader) => reader.hasBytes()) && inUse() === 0;
    await expect
      .poll(free, { timeout: DEADLINE, interval: 20 })
      .toBe(true)
      .catch(() => undefined);
    return inUse();
  };
  /** The status and size of the small picture, or that it did not come. */
  const pictureServed = () =>
    request(tb.app)
      .get(activityFile(SMALL))
      .timeout(DEADLINE)
      .buffer(true)
      .parse(rawBody)
      .then(
        ({ status, body }) => [status, (body as Buffer).length],
        () => 'not served',
      );
  const uploadStored = () =>
    uploadEditorFile(tb.app, owner, 'ny.png', PNG_1X1)
      .timeout(DEADLINE)
      .then(
        ({ status }) => status,
        () => 'not stored',
      );

  it.each([
    ['who stop taking an activity’s file', activityFile, 'stops'],
    ['who take an activity’s file slowly', activityFile, 'is slow'],
    ['who stop taking an upload that is not saved yet', upload, 'stops'],
    ['who take an upload that is not saved yet slowly', upload, 'is slow'],
  ] as [string, () => string, Pace][])(
    '[NFR-002] more readers than there are storage connections, %s, leave every connection to others',
    async (_who, path, pace) => {
      // Arrange: the readers beyond the number of connections may still wait for their first bytes
      const connections = storageConnections(tb.runtime.editor);
      await readersOf(path(), pace, connections + 5, connections);
      // Act
      const [picture, stored, held] = await Promise.all([pictureServed(), uploadStored(), inUseInTheEnd()]);
      // Assert
      expect({ picture, stored, held }).toEqual({ picture: [200, PNG_1X1.length], stored: 200, held: 0 });
      expect(readers.filter((reader) => !reader.stays())).toEqual([]);
      // The storage kept its connections open, so a connection that is not in use was given back.
      expect(storage.connections()).toBeGreaterThan(0);
    },
    TEST_TIME,
  );

  it(
    '[NFR-002] a person who stops taking a package with a large file leaves no storage connection in use',
    async () => {
      // Arrange
      // WHY: the package begins with facts from the database, so the reader has bytes before any stored file is open.
      // The large file is the only one of this activity and comes before the libraries, so the first stream opened is
      // its stream. Between two pieces of the large file nothing is in use either, so this shows that a connection is
      // given back after a piece; what a reader keeps at rest is in test/h5p/storage/storedFileReading.test.ts.
      const onlyLarge = await tb.activity(owner);
      await putActivityFile(
        { editor: tb.runtime.editor, db: tb.db },
        onlyLarge,
        LARGE,
        randomBytes(LARGE_BYTES),
      );
      const opened = recordOpenedFiles(tb.runtime.editor);
      await readersOf(`/h5p/download/${onlyLarge}`, 'stops', 1, 1);
      await expect.poll(() => opened.streams.length, { timeout: DEADLINE }).toBeGreaterThan(0);
      // Act
      const held = await inUseInTheEnd();
      // Assert
      expect({ held, answers: storage.openAnswers() }).toEqual({ held: 0, answers: 0 });
      expect(readers.filter((reader) => !reader.stays())).toEqual([]);
    },
    TEST_TIME,
  );
});
