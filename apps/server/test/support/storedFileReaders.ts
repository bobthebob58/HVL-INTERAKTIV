/**
 * storedFileReaders — the two storage classes that read stored files, behind one form, and the readers the tests
 * put on their streams.
 *
 * Why: an activity's file and an upload that is not saved yet follow the same rules when they are read. With one
 *      form for both, each rule is written once and tried on both classes through their public methods.
 * Spec: H5P-004, NFR-002
 * Invariants:
 *   - The classes are the real ones; only the client and the function told of a changed file come from the test.
 *   - `stopAfterFirstBytes` never takes a second chunk, and `readToEnd` reports how a read ended without throwing.
 * Collaborators: ./standInFileStorage.ts, ../../src/h5p/storage/S3ContentFileStore.ts,
 *   ../../src/h5p/storage/S3TemporaryFileStorage.ts.
 * Tests: used by apps/server/test/h5p/storage/storedFileReading.test.ts,
 *   apps/server/test/h5p/storage/storedFileFaults.test.ts, apps/server/test/h5p/storage/storedFileMemory.test.ts and
 *   apps/server/test/h5p/storage/storedFilePieces.int.test.ts
 */
import { Writable, type Readable } from 'node:stream';
import type { S3Client } from '@aws-sdk/client-s3';
import type { IUser } from '@lumieducation/h5p-server';
import { S3ContentFileStore } from '../../src/h5p/storage/S3ContentFileStore.js';
import { S3TemporaryFileStorage } from '../../src/h5p/storage/S3TemporaryFileStorage.js';

const NAME = 'images/a.bin';
const LIMIT = 64 * 1024 * 1024;
const USER: IUser = { id: 'u1', name: '', email: '', type: 'local' };

/** Reads one stored file, or an inclusive range of it. */
export type OpenFile = (start?: number, end?: number) => Promise<Readable>;

/** One of the two classes, with one file. */
export interface StoredFileKind {
  /** What the file is, for the title of a group of tests. */
  readonly kind: string;
  /** The key the class reads the file from. */
  readonly key: string;
  /** What a missing file is refused with. */
  readonly missing: object;
  /** Makes the storage and returns its way to read the file. */
  reader(s3: S3Client, bucket: string, onFileChanged?: () => void): OpenFile;
}

/** Both classes, for `describe.each`. */
export const STORED_FILE_KINDS: readonly StoredFileKind[] = [
  {
    kind: 'the file of an activity',
    key: `content/c1/${NAME}`,
    missing: { name: 'NoSuchKey', $metadata: { httpStatusCode: 404 } },
    reader: (s3, bucket, onFileChanged) => {
      const store = new S3ContentFileStore(s3, bucket, LIMIT, onFileChanged);
      return (start, end) => store.get(store.key('c1', NAME), start, end);
    },
  },
  {
    kind: 'an upload that is not saved',
    key: `tmp/${USER.id}/${NAME}`,
    missing: { errorId: 'storage-file-implementations:temporary-file-not-found', httpStatusCode: 404 },
    reader: (s3, bucket, onFileChanged) => {
      const storage = new S3TemporaryFileStorage(s3, bucket, LIMIT, 'tmp/', onFileChanged);
      return (start, end) => storage.getFileStream(NAME, USER, start, end);
    },
  },
];

/** How a read ended. */
export interface ReadResult {
  /** The bytes the reader got. */
  readonly bytes: Buffer;
  /** What the opening or the stream failed with; undefined after a whole read. */
  readonly error: unknown;
}

/**
 * Opens a file and takes everything it gives.
 * @param opening - The stream, or the refusal, of one read.
 * @returns The bytes that arrived and the error that ended them, if any.
 */
export async function readToEnd(opening: Promise<Readable>): Promise<ReadResult> {
  const chunks: Buffer[] = [];
  let error: unknown;
  try {
    for await (const chunk of await opening) chunks.push(chunk as Buffer);
  } catch (cause) {
    error = cause;
  }
  return { bytes: Buffer.concat(chunks), error };
}

/**
 * Puts a reader on a stream who takes the first bytes and then nothing more, but does not leave.
 * @param stream - The stream of a stored file.
 * @returns Resolves when the reader has the first bytes.
 */
export async function stopAfterFirstBytes(stream: Readable): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    // WHY: the write is never reported as done, so the stream is told to wait for as long as the test runs.
    const reader = new Writable({ highWaterMark: 1, write: () => resolve() });
    stream.once('error', reject).pipe(reader);
  });
}
