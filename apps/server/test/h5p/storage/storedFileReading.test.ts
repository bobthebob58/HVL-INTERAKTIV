/**
 * Tests of reading a stored file through the two storage classes, from a storage that keeps its connections open: a
 * reader who stops for a while keeps no connection, a reader who leaves ends the request, and the bytes are the
 * file's.
 *
 * Why: the storage client has a fixed number of connections for the whole server. A reader who has paused a video
 *      may stay for as long as the page is open, and must not keep what the others need.
 * Spec: H5P-004, NFR-002
 */
import { randomBytes } from 'node:crypto';
import { HeadObjectCommand } from '@aws-sdk/client-s3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PIECE_BYTES } from '../../../src/h5p/storage/storedFilePieces.js';
import {
  BUCKET,
  openStandInFileStorage,
  type ScriptedAnswer,
  type StandInFileStorage,
} from '../../support/standInFileStorage.js';
import {
  readToEnd,
  STORED_FILE_KINDS,
  stopAfterFirstBytes,
  type OpenFile,
} from '../../support/storedFileReaders.js';

// WHY: the operating system takes about 4 MiB per connection by itself, so a smaller file would leave the storage
// whole even when nobody reads it, and the tests of a reader who stops would prove nothing.
const LARGE = randomBytes(12 * 1024 * 1024 + 17);

describe.each(STORED_FILE_KINDS)('[NFR-002] reading $kind', ({ key, missing, reader }) => {
  let storage: StandInFileStorage;
  let open: OpenFile;

  beforeEach(async () => {
    storage = await openStandInFileStorage();
    storage.put(key, LARGE);
    open = reader(storage.s3, BUCKET);
  });
  afterEach(() => storage.close());

  /** Waits until neither the client nor the storage has anything open. */
  const nothingOpen = (): Promise<void> =>
    vi.waitFor(() => {
      expect(storage.connectionsInUse(), 'connections of the client in use').toBe(0);
      expect(storage.openAnswers(), 'answers open at the storage').toBe(0);
    }, 5000);
  /** One whole request and answer on the same client: a request sent before it has reached the storage. */
  const roundTrip = () => storage.s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));

  it('[NFR-002] a reader who takes the first bytes and then nothing keeps no connection', async () => {
    const stream = await open();
    await stopAfterFirstBytes(stream);
    await nothingOpen();
    expect(stream.destroyed).toBe(false);
  });

  it('[NFR-002] a reader who has stopped causes no further request', async () => {
    // Arrange
    await stopAfterFirstBytes(await open());
    const before = storage.gets.length;
    // Act
    await roundTrip();
    await roundTrip();
    // Assert
    expect(before).toBe(1);
    expect(storage.gets).toHaveLength(1);
  });

  it('[H5P-004] a whole read gives every byte of the file in order', async () => {
    const { bytes, error } = await readToEnd(open());
    expect(error).toBeUndefined();
    expect(bytes.equals(LARGE)).toBe(true);
    await nothingOpen();
  });

  it.each([
    ['the first byte', 0, 0],
    ['a part in the middle', 1_500_000, 4_000_000],
    ['the last bytes, with an open end', LARGE.length - 40, undefined],
    ['a large part with an open end', 2_000_001, undefined],
    ['an end after the last byte', LARGE.length - 2_000_000, LARGE.length + 5],
  ])('[H5P-004] a range gives exactly its bytes: %s', async (_name, start, end) => {
    const { bytes, error } = await readToEnd(open(start, end));
    expect(error).toBeUndefined();
    expect(bytes.equals(LARGE.subarray(start, end === undefined ? undefined : end + 1))).toBe(true);
  });

  it('[H5P-004] an answer that holds less than was asked, and says so, is taken, and the next piece starts right after it', async () => {
    // Arrange
    const [firstShort, thirdShort] = [1000, 7];
    storage.answerGets((n) =>
      n === 1 ? { endLater: -firstShort } : n === 3 ? { endLater: -thirdShort } : undefined,
    );
    // Act
    const { bytes, error } = await readToEnd(open());
    // Assert: a piece is asked for in full size again after a short one
    const starts = [0, PIECE_BYTES - firstShort, 2 * PIECE_BYTES - firstShort];
    const afterThird = 3 * PIECE_BYTES - firstShort - thirdShort;
    const asked = [...starts, afterThird].map((from) => `bytes=${from}-${from + PIECE_BYTES - 1}`);
    expect(error).toBeUndefined();
    expect(bytes.equals(LARGE)).toBe(true);
    expect(storage.gets.slice(0, asked.length).map(({ range }) => range)).toEqual(asked);
  });

  it.each([
    ['while the first bytes arrive', 1, { pauseAfter: 1000 }],
    ['while later bytes arrive', 2, { pauseAfter: 1000 }],
    ['before the storage has answered for later bytes', 2, { hold: true }],
  ] as [string, number, ScriptedAnswer][])(
    '[NFR-002] a reader who leaves ends the request under way: %s',
    async (_name, count, answer) => {
      // Arrange: a reader who takes all there is, and an answer that does not end
      storage.answerGets((n) => (n === count ? answer : undefined));
      const stream = await open();
      const errors: unknown[] = [];
      stream.on('error', (error) => errors.push(error)).resume();
      await vi.waitFor(
        () => expect(storage.gets, 'requests before the reader leaves').toHaveLength(count),
        5000,
      );
      // Act
      stream.destroy();
      // Assert
      await nothingOpen();
      await roundTrip();
      expect(storage.gets).toHaveLength(count);
      expect(errors, 'errors raised for a reader who has left').toEqual([]);
    },
  );

  it('[H5P-004] a missing file is refused before there is a stream', async () => {
    storage.remove(key);
    await expect(open()).rejects.toMatchObject(missing);
    await expect(open(10, 20)).rejects.toMatchObject(missing);
    await nothingOpen();
  });

  it('[H5P-004] a file without bytes is an empty stream', async () => {
    storage.put(key, Buffer.alloc(0));
    const { bytes, error } = await readToEnd(open());
    expect(error).toBeUndefined();
    expect(bytes).toHaveLength(0);
    await nothingOpen();
  });

  it('[H5P-004] a range that starts after the last byte is refused, not answered with an empty file', async () => {
    const { bytes, error } = await readToEnd(open(LARGE.length));
    expect(error).toMatchObject({ $metadata: { httpStatusCode: 416 } });
    expect(bytes).toHaveLength(0);
  });
});
