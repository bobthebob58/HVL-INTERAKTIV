/**
 * Tests of what a reader of a stored file gets when the file changes while it is read, when an answer of the storage
 * breaks off, and when the storage answers something else than it was asked.
 *
 * Why: a large file is fetched in several answers. A reader must never get bytes of two versions of a file, nor a
 *      file with a hole, and a file its author replaced is ordinary use, not a fault of the storage.
 * Spec: H5P-004, NFR-002, NFR-006
 */
import type { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PIECE_BYTES } from '../../../src/h5p/storage/storedFilePieces.js';
import { watchAnswerBodies } from '../../support/answerBodies.js';
import {
  BUCKET,
  openStandInFileStorage,
  type ScriptedAnswer,
  type StandInFileStorage,
} from '../../support/standInFileStorage.js';
import { readToEnd, STORED_FILE_KINDS, type OpenFile } from '../../support/storedFileReaders.js';

const SIZE = 12 * 1024 * 1024 + 17;
/** Two versions of one size without a byte in common, so one byte of the second shows. */
const FIRST = Buffer.alloc(SIZE, 1);
const SECOND = Buffer.alloc(SIZE, 2);
/** The code of the error for a file that changed while it was read. */
const CHANGED = 'stored-file-changed';

/** A `Content-Range` that says one byte later than the body starts. */
const startsLater = (start: number, end: number): string => `bytes ${start + 1}-${end}/${SIZE}`;
/** A `Content-Range` whose last byte is the first one after the file it names. */
const endsAtTotal = (start: number, end: number): string => `bytes ${start}-${end}/${end}`;
/** A `Content-Range` that ends far after the file it names. */
const endsBeyondTotal = (start: number, end: number): string => `bytes ${start}-${end}/5`;
/** A `Content-Range` that ends before it starts. */
const noByte = (start: number): string => `bytes ${start}-${start - 1}/${SIZE}`;

describe.each(STORED_FILE_KINDS)('[H5P-004] faults while reading $kind', ({ key, reader }) => {
  let storage: StandInFileStorage;
  let open: OpenFile;
  const onFileChanged = vi.fn();

  beforeEach(async () => {
    storage = await openStandInFileStorage();
    storage.put(key, FIRST);
    onFileChanged.mockClear();
    open = reader(storage.s3, BUCKET, onFileChanged);
  });
  afterEach(() => storage.close());

  /** Waits until no connection of the client is in use: an answer that was turned down is closed, not kept. */
  const nothingOpen = (): Promise<void> =>
    vi.waitFor(() => expect(storage.connectionsInUse(), 'connections in use').toBe(0), 5000);
  /** Asserts an error that is the storage's fault, not a changed file, and that nothing was left open. */
  const expectFault = async (error: unknown): Promise<void> => {
    expect(error).toBeInstanceOf(Error);
    expect((error as { code?: string }).code).not.toBe(CHANGED);
    expect(onFileChanged).not.toHaveBeenCalled();
    await nothingOpen();
  };

  it.each<[string, (count: number) => ScriptedAnswer | undefined]>([
    ['was replaced', (n) => (n === 2 ? (storage.put(key, SECOND), {}) : {})],
    ['was replaced by a shorter one', (n) => (n === 2 ? (storage.put(key, SECOND.subarray(0, 9)), {}) : {})],
    ['was removed', (n) => (n === 2 ? (storage.remove(key), {}) : {})],
    ['has another size under the same mark', (n) => (n === 2 ? { total: SIZE + 1 } : {})],
    [
      'was replaced after an answer broke off',
      (n) => (n === 2 ? { cutAfter: 1000 } : n === 3 ? (storage.put(key, SECOND), {}) : {}),
    ],
  ])('[H5P-004] a file that %s while it is read ends the stream as changed', async (_name, decide) => {
    // Arrange
    storage.answerGets(decide);
    // Act
    const { bytes, error } = await readToEnd(open());
    // Assert: the error has fixed words, so no log line can get the file's name from it
    expect(error).toMatchObject({ code: CHANGED, status: 404 });
    expect((error as Error).cause).toBeUndefined();
    expect(JSON.stringify([String(error), error])).not.toContain('a.bin');
    expect(bytes.length).toBeGreaterThan(0);
    expect(bytes.length).toBeLessThan(SIZE);
    expect(bytes.equals(FIRST.subarray(0, bytes.length)), 'only bytes of the first version').toBe(true);
    expect(onFileChanged).toHaveBeenCalledTimes(1);
    await nothingOpen();
  });

  it('[H5P-004] a file whose answers broke off once arrives whole', async () => {
    // Arrange: the first answer breaks off, and later the first try for the second part
    storage.answerGets((n) => (n === 1 || n === 3 ? { cutAfter: 1000 } : undefined));
    // Act
    const { bytes, error } = await readToEnd(open());
    // Assert
    expect(error).toBeUndefined();
    expect(bytes.equals(FIRST)).toBe(true);
    expect(onFileChanged).not.toHaveBeenCalled();
  });

  it('[H5P-004] a piece whose bytes do not fit the checksum sent with them is asked for again', async () => {
    // Arrange: every answer carries a checksum, and one for the second part is wrong
    storage.answerGets((n) => ({ crcOff: n === 2 ? 1 : 0 }));
    // Act
    const { bytes, error } = await readToEnd(open());
    // Assert: the part that came again is the only request more than the file has parts
    expect(error).toBeUndefined();
    expect(bytes.equals(FIRST)).toBe(true);
    expect(storage.gets).toHaveLength(Math.ceil(SIZE / PIECE_BYTES) + 1);
    expect(storage.gets[2]?.range).toBe(storage.gets[1]?.range);
    expect(onFileChanged).not.toHaveBeenCalled();
  });

  it('[H5P-004] [NFR-006] a later part refused for a condition nobody set is a fault, not a changed file', async () => {
    // Arrange: the reading code sends no condition, so status 412 comes from something in front of the storage
    storage.answerGets((n) => (n === 2 ? { status: 412 } : undefined));
    // Act
    const { bytes, error } = await readToEnd(open());
    // Assert
    await expectFault(error);
    expect(error).toMatchObject({ $metadata: { httpStatusCode: 412 } });
    expect(storage.gets).toHaveLength(2);
    expect(bytes.equals(FIRST.subarray(0, PIECE_BYTES)), 'the piece before it').toBe(true);
  });

  it('[H5P-004] an answer that breaks off every time is asked for three times and is then a fault', async () => {
    // Arrange
    storage.answerGets(() => ({ cutAfter: 1000 }));
    // Act
    const { bytes, error } = await readToEnd(open());
    // Assert
    await expectFault(error);
    expect(storage.gets).toHaveLength(3);
    expect(bytes, 'bytes of a part that never became whole').toHaveLength(0);
  });

  it.each([
    ['the first answer', 1],
    ['a later answer', 2],
  ])('[H5P-004] the whole file in place of the range asked for is a fault: %s', async (_name, count) => {
    // Arrange
    storage.answerGets((n) => (n === count ? { whole: true } : undefined));
    // Act
    const { error } = await readToEnd(open());
    // Assert
    await expectFault(error);
    expect(storage.gets).toHaveLength(count);
    expect(storage.gets[count - 1]?.sentWhole(), 'the storage sent the whole file').toBe(false);
  });

  it.each<[string, number, ScriptedAnswer]>([
    ['the first answer does not say which bytes it holds', 1, { noContentRange: true }],
    ['a later answer does not say which bytes it holds', 2, { noContentRange: true }],
    ['the first answer has no version mark', 1, { noEtag: true }],
    ['a later answer has no version mark', 2, { noEtag: true }],
    ['the first answer says the file has no byte', 1, { total: 0 }],
    ['the first answer starts at another byte', 1, { startLater: 1 }],
    ['a later answer starts at another byte', 2, { startLater: 1 }],
    ['the first answer says another start than it was asked for', 1, { contentRange: startsLater }],
    ['a later answer says another start than it was asked for', 2, { contentRange: startsLater }],
    ['the first answer reaches beyond the last byte asked for', 1, { endLater: 1 }],
    ['a later answer reaches beyond the last byte asked for', 2, { endLater: 1 }],
    ['the first answer has a length that does not fit its range', 1, { shortBy: 1 }],
    ['a later answer has a length that does not fit its range', 2, { shortBy: 1 }],
    ['the first answer ends one byte after the file it names', 1, { contentRange: endsAtTotal }],
    ['a later answer ends one byte after the file it names', 2, { contentRange: endsAtTotal }],
    ['the first answer ends far after the file it names', 1, { contentRange: endsBeyondTotal }],
    ['a later answer ends far after the file it names', 2, { contentRange: endsBeyondTotal }],
    ['a later answer says it holds no byte', 2, { contentRange: noByte, shortBy: PIECE_BYTES }],
  ])('[H5P-004] a fault in the headers is refused unread and not asked for again: %s', async (...row) => {
    // Arrange: from that answer on, every answer is wrong in the same way
    const [, count, answer] = row;
    storage.answerGets((n) => (n >= count ? answer : undefined));
    const bodies: Readable[] = [];
    watchAnswerBodies(storage.s3, (body) => void bodies.push(body));
    // Act
    const { bytes, error } = await readToEnd(open());
    // Assert
    await expectFault(error);
    expect(storage.gets).toHaveLength(count);
    expect(bodies.map((body) => body.readableDidRead)).toEqual([...Array(count - 1).fill(true), false]);
    expect(bytes.equals(FIRST.subarray(0, (count - 1) * PIECE_BYTES)), 'the pieces before it').toBe(true);
  });

  it.each<[string, number, ScriptedAnswer]>([
    ['the first answer holds fewer bytes', 1, { shortBy: 1, noContentLength: true }],
    ['a later answer holds fewer bytes', 2, { shortBy: 1, noContentLength: true }],
    ['the first answer holds more bytes', 1, { longBy: 1, noContentLength: true }],
    ['a later answer holds more bytes', 2, { longBy: 1, noContentLength: true }],
  ])('[H5P-004] a body that is not what its headers say is asked for three times: %s', async (...row) => {
    // Arrange: from that answer on, every answer is wrong in the same way
    const [, count, answer] = row;
    storage.answerGets((n) => (n >= count ? answer : undefined));
    // Act
    const { bytes, error } = await readToEnd(open());
    // Assert: nothing of the wrong answers reached the reader
    await expectFault(error);
    expect(storage.gets).toHaveLength(count + 2);
    expect(bytes.equals(FIRST.subarray(0, (count - 1) * PIECE_BYTES)), 'the pieces before it').toBe(true);
  });
});
