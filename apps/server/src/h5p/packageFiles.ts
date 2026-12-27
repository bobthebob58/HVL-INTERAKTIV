/**
 * packageFiles — the files of one package download: hands them to the exporter as streams that open late, and closes
 * them all when the download is over.
 *
 * Why: the package's archive neither listens to the streams it is given nor closes them when nobody takes the package
 *      any longer. A library file left open uses one of the files the server may have open. A stored file left open keeps
 *      a part of itself in memory and may hold a storage connection. An error nobody listens for ends the server.
 * Spec: H5P-006, NFR-002, NFR-006, DATA-009
 * Invariants:
 *   - Every stream handed out is destroyed when the output closes, for whatever reason, and after that no file is
 *     handed out, so an exporter that is still preparing stops at its next file.
 *   - An error of a stream destroys the output with a `PackageFailedError`, whose `cause` is the stream's. A fault of
 *     a file is thus never answered as a refusal or an unknown activity; only the exporter's own check gives those two.
 *   - A view differs from the object it is made from in `getFileStream` alone, and does not change that object.
 * Collaborators: ./packageFileStream.ts, ./PackageFailedError.ts, ./permissionCheckedExporter.ts (the caller),
 *   ../server/processFaults.ts (ends the server on an unhandled error).
 * Tests: apps/server/test/http/packageDownload.int.test.ts, apps/server/test/http/packageDownloadLeaving.int.test.ts,
 *   apps/server/test/http/packageDownloadFaults.int.test.ts,
 *   apps/server/test/http/packageDownloadChangedFile.int.test.ts
 */
import type { Readable, Writable } from 'node:stream';
import { PackageFailedError } from './PackageFailedError.js';
import { packageFileStream } from './packageFileStream.js';

/** What a storage or a manager offers for a view of it to be made: its files as streams. */
export interface FileStreamOwner<A extends unknown[]> {
  /**
   * Opens one file.
   * @param args - What names the file, as the owner takes it.
   * @returns The file's stream.
   */
  getFileStream(...args: A): Promise<Readable>;
}

/** The streams of one download. */
export class PackageFiles {
  private readonly streams = new Set<Readable>();

  /**
   * @param output - Where the package is written; when it closes, the download is over.
   */
  constructor(private readonly output: Writable) {
    output.once('close', () => this.streams.forEach((stream) => stream.destroy()));
  }

  /**
   * A view of a storage or manager whose files belong to this download.
   * @param owner - What the exporter would otherwise ask for its files.
   * @returns An object that answers as `owner` does, with late-opening streams.
   * @spec NFR-002
   */
  viewOf<A extends unknown[], T extends FileStreamOwner<A>>(owner: T): T {
    const getFileStream = async (...args: A): Promise<Readable> =>
      this.register(packageFileStream(() => owner.getFileStream(...args)));
    return Object.create(owner, { getFileStream: { value: getFileStream } }) as T;
  }

  private register(stream: Readable): Readable {
    if (this.output.destroyed) throw this.output.errored ?? new Error('the package download is over');
    this.streams.add(stream);
    stream.once('close', () => this.streams.delete(stream));
    // WHY: a storage reports a missing file as a 404, the status of a person who asks for something that is not there
    // and is no fault (../http/h5pErrorResponse.ts). Here the person asked for an activity they may download.
    // PRIVACY: a storage's message can name the file, and its author chose that name; of the storage's error only the
    // short reason of ./PackageFailedError.ts reaches the log (DATA-009).
    return stream.once('error', (cause) => {
      this.output.destroy(new PackageFailedError(cause));
    });
  }
}
