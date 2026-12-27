/**
 * Integration tests of reading stored files in pieces from the storage emulator: the bytes and the number of
 * requests at and around the edges of a piece, for a whole file and for a range.
 *
 * Why: a file of at most one piece must stay one request, and a mistake of one byte at an edge would damage every
 *      large picture, video and sound.
 * Spec: H5P-004
 */
import { randomBytes } from 'node:crypto';
import { GetObjectCommand, PutObjectCommand, type S3Client } from '@aws-sdk/client-s3';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { PIECE_BYTES } from '../../../src/h5p/storage/storedFilePieces.js';
import { describeWithServices } from '../../support/services.js';
import { createTestBucket, removeTestBucket } from '../../support/storageFixtures.js';
import { readToEnd, STORED_FILE_KINDS } from '../../support/storedFileReaders.js';

const LARGE = randomBytes(3 * PIECE_BYTES + 17);

describeWithServices.each(STORED_FILE_KINDS)('[H5P-004] $kind, read in pieces', ({ key, reader }) => {
  let s3: S3Client;
  let bucket: string;

  beforeAll(async () => {
    ({ s3, bucket } = await createTestBucket('pieces'));
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => removeTestBucket(s3, bucket));

  /** Stores the object with one request: the emulator answers a wrong checksum for one that came in parts. */
  const store = (Body: Buffer) => s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body }));
  /** Reads the file, or a range of it, and counts the GetObject requests it took. */
  const read = async (start?: number, end?: number) => {
    const send = vi.spyOn(s3, 'send');
    const result = await readToEnd(reader(s3, bucket)(start, end));
    return { ...result, requests: send.mock.calls.filter(([c]) => c instanceof GetObjectCommand).length };
  };

  it.each([
    ['no bytes', 0, 1],
    ['one byte', 1, 1],
    ['one byte less than a piece', PIECE_BYTES - 1, 1],
    ['exactly one piece', PIECE_BYTES, 1],
    ['one byte more than a piece', PIECE_BYTES + 1, 2],
    ['three pieces and a rest', 3 * PIECE_BYTES + 17, 4],
  ])('[H5P-004] a file of %s arrives whole, one request for each piece', async (_name, size, requests) => {
    // Arrange
    const file = LARGE.subarray(0, size);
    await store(file);
    // Act
    const result = await read();
    // Assert
    expect(result.error).toBeUndefined();
    expect(result.bytes).toHaveLength(size);
    expect(result.bytes.equals(file)).toBe(true);
    expect(result.requests).toBe(requests);
  });

  it.each([
    ['inside one piece', 5, 99, 1],
    ['one byte', PIECE_BYTES, PIECE_BYTES, 1],
    ['shorter than a piece, across an edge', PIECE_BYTES - 10, PIECE_BYTES + 10, 1],
    ['longer than a piece, across edges', 100, 2 * PIECE_BYTES + 100, 3],
    ['the first piece, to its last byte', 0, PIECE_BYTES - 1, 1],
    ['the first two pieces, to the last byte', 0, 2 * PIECE_BYTES - 1, 2],
    ['from the first byte, with an open end', 0, undefined, 4],
    ['the last bytes, with an open end', 3 * PIECE_BYTES + 10, undefined, 1],
    ['more than a piece, with an open end', PIECE_BYTES + 1, undefined, 3],
  ])(
    '[H5P-004] a range gives its bytes, in pieces from its first: %s',
    async (_name, start, end, requests) => {
      // Arrange
      await store(LARGE);
      // Act
      const result = await read(start, end);
      // Assert
      expect(result.error).toBeUndefined();
      expect(result.bytes.equals(LARGE.subarray(start, end === undefined ? undefined : end + 1))).toBe(true);
      expect(result.requests).toBe(requests);
    },
  );
});
