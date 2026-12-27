/**
 * storedFilePieces — reads a file from the S3 storage in pieces, each fetched whole before any of it is passed on.
 *
 * Why: an answer of the storage keeps one of the storage client's connections until its last byte is taken, and the
 *      client has a fixed number of them for the whole server. A reader who has paused a video, or is on a slow line,
 *      waits for as long as the page is open. Between two pieces such a reader keeps no connection (D-228).
 * Spec: H5P-004, NFR-002, NFR-006
 * Invariants:
 *   - The first answer's headers have arrived when the caller gets the stream, so a missing file is refused before
 *     anything is sent. Of that answer only the version mark (ETag) and the total size are kept.
 *   - A reader never gets bytes of two versions: another mark or total, or a file that is gone or shorter than the byte
 *     asked for, ends the stream with `StoredFileChangedError`.
 *   - An answer that is not the range asked for is closed unread. A body that breaks off is asked for again, at most
 *     `TRIES` times in all and only in the same version.
 *   - Closing the stream ends the request under way and closes the body that is being collected.
 *   - Every body has an error listener from its arrival, so it cannot end the server.
 * Collaborators: ./piecewiseStream.ts, ./StoredFileChangedError.ts, ./s3Objects.ts, ./S3ContentFileStore.ts and
 *   ./S3TemporaryFileStorage.ts (the callers).
 * Tests: apps/server/test/h5p/storage/storedFilePieces.int.test.ts,
 *   apps/server/test/h5p/storage/storedFileReading.test.ts, apps/server/test/h5p/storage/storedFileFaults.test.ts,
 *   apps/server/test/h5p/storage/storedFileMemory.test.ts, apps/server/test/http/stoppedReaders.int.test.ts,
 *   apps/server/test/http/largeFileSaves.int.test.ts, apps/server/test/http/storedFileChanged.int.test.ts,
 *   apps/server/test/http/storedFileBroken.int.test.ts
 */
import { addAbortSignal, type Readable } from 'node:stream';
import { GetObjectCommand, type S3Client } from '@aws-sdk/client-s3';
import { piecewiseStream } from './piecewiseStream.js';
import { rangeHeader } from './s3Objects.js';
import { StoredFileChangedError } from './StoredFileChangedError.js';

/** The largest number of bytes fetched in one request, which is also what a waiting reader keeps in memory. */
export const PIECE_BYTES = 1024 * 1024;

/** How many times one piece is asked for in all when its body breaks off. */
const TRIES = 3;

/** Which stored object to read, and which part of it. */
export interface StoredFile {
  /** The bucket. */
  readonly bucket: string;
  /** The object's key. */
  readonly key: string;
  /** The first byte; without it the whole file is read. */
  readonly start?: number | undefined;
  /** The last byte, inclusive; without it, or beyond the file, the file is read to its end. */
  readonly end?: number | undefined;
}

/** What must stay the same in every answer for one file. */
interface Version {
  readonly etag: string;
  readonly total: number;
}

/** One answer of the storage, with its headers checked and its body unread. */
interface Answer {
  readonly version: Version;
  readonly length: number;
  readonly body: Readable;
}

const statusOf = (error: unknown): number | undefined =>
  (error as { $metadata?: { httpStatusCode?: number } } | null)?.$metadata?.httpStatusCode;

/** What the storage refuses a later piece with when the file is gone (404) or now shorter (416). */
const CHANGED = new Set<number | undefined>([404, 416]);

/**
 * Asks for the bytes `from` to `to` and checks the answer's headers: it holds bytes from there on, as many as it says,
 * and ends inside the file.
 */
async function ask(
  s3: S3Client,
  file: StoredFile,
  from: number,
  to: number,
  abortSignal?: AbortSignal,
): Promise<Answer> {
  const object = await s3.send(
    new GetObjectCommand({ Bucket: file.bucket, Key: file.key, Range: rangeHeader(from, to) }),
    abortSignal ? { abortSignal } : {},
  );
  const body = object.Body as Readable;
  // WHY: a body can fail while nobody reads it, and when it is closed; whoever collects it gets the error as well.
  body.on('error', () => {});
  const [, start, end, total] = (/^bytes (\d+)-(\d+)\/(\d+)$/.exec(object.ContentRange ?? '') ?? []).map(
    Number,
  );
  const length = (end ?? NaN) - from + 1;
  const asAsked = start === from && length > 0 && from + length - 1 <= to;
  // WHY: the total decides where the reading ends, so one that the range itself passes would give a file cut short.
  const inFile = total !== undefined && from + length <= total;
  if (!asAsked || !inFile || !object.ETag || (object.ContentLength ?? length) !== length) {
    body.destroy();
    throw new Error('the storage did not answer with the part of the file it was asked for');
  }
  return { version: { etag: object.ETag, total }, length, body };
}

/** Takes the whole body into one buffer of the length its headers gave. */
async function collect({ body, length }: Answer, signal: AbortSignal): Promise<Uint8Array> {
  const bytes = Buffer.allocUnsafe(length);
  let filled = 0;
  for await (const chunk of addAbortSignal(signal, body) as AsyncIterable<Buffer>) {
    if (filled + chunk.length > length) throw new Error('the storage sent more bytes than it said');
    filled += chunk.copy(bytes, filled);
  }
  // SECURITY: the buffer is not cleared beforehand and can hold leftover memory of the server, which a reader must
  // never get; it is handed on only when every byte of it was written.
  if (filled < length) throw new Error('the storage sent fewer bytes than it said');
  return bytes;
}

/** Asks for a later piece, or again for one that broke off, in the version that is being read. */
async function askInVersion(version: Version, asking: Promise<Answer>): Promise<Answer> {
  const answer = await asking.catch((error: unknown) => {
    throw CHANGED.has(statusOf(error)) ? new StoredFileChangedError() : error;
  });
  if (answer.version.etag === version.etag && answer.version.total === version.total) return answer;
  answer.body.destroy();
  throw new StoredFileChangedError();
}

/**
 * Opens a stored file, or a part of it, as a stream that fetches the next piece only when its reader has room.
 * @param s3 - Client.
 * @param file - The object and the part of it.
 * @param onFileChanged - Called once when the stream ends because the file was replaced or removed meanwhile.
 * @returns The stream, once the headers of the first piece have arrived.
 * @throws The storage's error when the file is missing or refused, and an error when the answer is not what was asked.
 * @example
 * const stream = await openStoredFile(s3, { bucket: 'hvli-content', key, start: 0, end: 99 });
 * @spec H5P-004, NFR-002
 */
export async function openStoredFile(
  s3: S3Client,
  file: StoredFile,
  onFileChanged?: () => void,
): Promise<Readable> {
  let from = file.start ?? 0;
  const wanted = file.start === undefined ? Infinity : (file.end ?? Infinity);
  const askFrom = (signal?: AbortSignal): Promise<Answer> =>
    ask(s3, file, from, Math.min(from + PIECE_BYTES - 1, wanted), signal);

  let opened: Answer | undefined;
  try {
    opened = await askFrom();
  } catch (error) {
    // WHY: a file without bytes has no first byte, so the storage refuses the range; no other file does that.
    if (from === 0 && statusOf(error) === 416) {
      return piecewiseStream(async () => ({ bytes: new Uint8Array(), last: true }));
    }
    throw error;
  }
  const { version } = opened;
  const lastByte = Math.min(wanted, version.total - 1);

  const nextPiece = async (signal: AbortSignal): Promise<Uint8Array> => {
    for (let attempt = 1; ; attempt += 1) {
      const answer = opened ?? (await askInVersion(version, askFrom(signal)));
      opened = undefined;
      try {
        return await collect(answer, signal);
      } catch (error) {
        if (signal.aborted || attempt === TRIES) throw error;
      }
    }
  };
  const stream = piecewiseStream(async (signal) => {
    const bytes = await nextPiece(signal);
    from += bytes.length;
    return { bytes, last: from > lastByte };
  });
  // WHY: not a listener for the error itself, which would hide an error the reader does not handle.
  stream.once('close', () => {
    if (stream.errored instanceof StoredFileChangedError) onFileChanged?.();
  });
  return stream;
}
