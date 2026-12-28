/**
 * packageFileStream — a stream that opens its file when it is first read and closes the file with itself.
 *
 * Why: a package is written one file at a time, while its exporter asks for the streams of all files beforehand. An
 *      open library file uses one of the files the server may have open at a time. A stored file is fetched from the
 *      storage as soon as it is opened: its first part takes a connection of the storage client and then waits in
 *      memory. So a file is opened only when its turn has come.
 * Spec: H5P-006, NFR-002, DATA-009
 * Invariants:
 *   - A stream that is never read never opens its file.
 *   - The file is closed when the stream is, also when it arrives after the stream was destroyed.
 *   - A file that cannot be opened, fails, or closes before its end is an error of the stream; a file that ends is
 *     the end of the stream. Something thrown that is no error becomes the cause of one.
 *   - The file always has an error listener once it has arrived, so it cannot end the server.
 * Collaborators: ./packageFiles.ts (the caller; listens for the stream's error).
 * Tests: apps/server/test/h5p/packageFileStream.test.ts, apps/server/test/http/packageDownload.int.test.ts
 */
import { finished, Readable } from 'node:stream';

/** The stream; `source` is the open file, once there is one. */
class PackageFileStream extends Readable {
  private opening = false;
  private source: Readable | undefined;

  constructor(private readonly open: () => Promise<Readable>) {
    super();
  }

  override _read(): void {
    if (this.source) this.source.resume();
    else if (!this.opening) {
      this.opening = true;
      this.open().then(
        (source) => this.passOn(source),
        (error: unknown) => this.destroy(asError(error)),
      );
    }
  }

  override _destroy(error: Error | null, done: (error?: Error | null) => void): void {
    this.source?.destroy();
    done(error);
  }

  /** Passes the opened file on, at the pace of this stream's reader. */
  private passOn(source: Readable): void {
    // WHY: `finished` also reports a file that closed or failed before it came here, and its listeners stay, so an
    // error the file raises later is handled as well.
    finished(source, { writable: false }, (error) => {
      if (error) this.destroy(error);
      else this.push(null);
    });
    if (this.destroyed) {
      source.destroy();
      return;
    }
    this.source = source;
    source.on('data', (chunk: Buffer) => {
      if (!this.push(chunk)) source.pause();
    });
  }
}

// PRIVACY: the log keeps our own messages, and a thrown text can hold the name of a file, so it is the cause only
// (DATA-009).
const asError = (error: unknown): Error =>
  error instanceof Error ? error : new Error('the file could not be opened', { cause: error });

/**
 * Creates the stream.
 * @param open - Opens the file; it is called at most once, at the first read.
 * @returns The stream; whoever takes it listens for its error and destroys it when it is no longer wanted.
 * @spec NFR-002
 */
export function packageFileStream(open: () => Promise<Readable>): Readable {
  return new PackageFileStream(open);
}
