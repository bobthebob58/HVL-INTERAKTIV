/**
 * Tests of what the stream of a stored file keeps in memory while its reader waits: no piece it has handed on, and
 * nothing of the storage's first answer.
 *
 * Why: a reader may wait for as long as a page is open. If what they have read stayed in memory, each of them would
 *      in the end cost the server the whole file.
 * Spec: H5P-004, NFR-002
 */
import { randomBytes } from 'node:crypto';
import { Writable, type Readable } from 'node:stream';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PIECE_BYTES } from '../../../src/h5p/storage/storedFilePieces.js';
import { watchAnswerBodies } from '../../support/answerBodies.js';
import { BUCKET, openStandInFileStorage, type StandInFileStorage } from '../../support/standInFileStorage.js';
import { STORED_FILE_KINDS, type OpenFile } from '../../support/storedFileReaders.js';

// WHY: the garbage collector can be called only with this flag; a new context gets the function it adds.
setFlagsFromString('--expose-gc');
const collectGarbage = runInNewContext('gc') as () => void;

/** The file has more pieces than a reader takes, so each of them stops in the middle of it. */
const FILE = randomBytes(12 * PIECE_BYTES);
const PIECES_TAKEN = 10;
const READERS = 4;

/**
 * Puts a reader on a stream who takes so many pieces and then waits. They keep none of them, not even the last as a
 * connection would, so what stays in memory is what the stream keeps.
 */
async function stopAfterPieces(stream: Readable, pieces: number): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    let taken = 0;
    const reader = new Writable({
      highWaterMark: 1,
      // WHY: the last write is never reported as done, so the stream is told to wait for as long as the test runs.
      write: (_chunk, _encoding, done) => (++taken < pieces ? done() : resolve()),
    });
    stream.once('error', reject).pipe(reader);
  });
}

/** The memory outside the JavaScript heap, where the bytes of files are, after a collection. */
function bytesKept(): number {
  collectGarbage();
  return process.memoryUsage().arrayBuffers;
}

describe.each(STORED_FILE_KINDS)('[NFR-002] memory of a reader of $kind who waits', ({ key, reader }) => {
  let storage: StandInFileStorage;
  let open: OpenFile;
  let streams: Readable[];

  beforeEach(async () => {
    storage = await openStandInFileStorage();
    storage.put(key, FILE);
    open = reader(storage.s3, BUCKET);
    streams = [];
  });
  afterEach(async () => {
    for (const stream of streams) stream.destroy();
    await storage.close();
  });

  /** Opens the file, takes so many pieces and waits; the stream stays referenced until the test has ended. */
  const readAndWait = async (pieces: number): Promise<void> => {
    const stream = await open();
    streams.push(stream);
    await stopAfterPieces(stream, pieces);
  };

  it('[NFR-002] the stream keeps none of the pieces a reader has taken', async () => {
    // Arrange
    const before = bytesKept();
    // Act
    await Promise.all(Array.from({ length: READERS }, () => readAndWait(PIECES_TAKEN)));
    // Assert: half a piece for each reader is room for what the connections use; one whole piece does not fit
    await vi.waitFor(() => {
      const pieces = (bytesKept() - before) / PIECE_BYTES / READERS;
      expect(pieces, 'pieces in memory for each reader').toBeLessThan(0.5);
    }, 5000);
    expect(streams.map((stream) => stream.destroyed)).toEqual(Array(READERS).fill(false));
  });

  it.each([1, 3])(
    '[NFR-002] the first answer is given up after its piece; pieces taken: %i',
    async (pieces) => {
      // Arrange
      const bodies: WeakRef<Readable>[] = [];
      watchAnswerBodies(storage.s3, (body) => void bodies.push(new WeakRef(body)));
      // Act
      await readAndWait(pieces);
      // Assert
      expect(bodies).toHaveLength(pieces);
      await vi.waitFor(() => {
        collectGarbage();
        expect(bodies[0]?.deref() === undefined, 'the first answer is no longer in memory').toBe(true);
      }, 5000);
      expect(streams[0]?.destroyed).toBe(false);
    },
  );
});
