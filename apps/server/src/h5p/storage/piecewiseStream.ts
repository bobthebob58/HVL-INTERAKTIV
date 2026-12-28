/**
 * piecewiseStream — a stream of bytes that is fetched one piece at a time, the next one only when the reader has taken
 * the one before.
 *
 * Why: a reader of a stored file may wait for as long as a page is open. What is fetched ahead of them costs the
 *      server memory and requests, for bytes they may never take, so nothing is fetched ahead (D-228).
 * Spec: H5P-004, NFR-002, DATA-009
 * Invariants:
 *   - The first piece is asked for when the stream is made, every other one only when the reader asks for more. There
 *     is one call at a time, and none after the last piece, an error or the closing of the stream.
 *   - The stream keeps no piece it has handed on.
 *   - Closing the stream aborts the signal of the call under way; what that call still gives is ignored.
 *   - An error is raised once, and not before somebody reads: nobody may be listening yet, and an error event nobody
 *     listens for ends the server (../../server/processFaults.ts). Something thrown that is no error becomes its cause.
 * Collaborators: ./storedFilePieces.ts (the caller).
 * Tests: apps/server/test/h5p/storage/piecewiseStream.test.ts,
 *   apps/server/test/h5p/storage/piecewiseStreamUnread.test.ts,
 *   apps/server/test/h5p/storage/piecewiseStreamThrownText.test.ts
 */
import { Readable } from 'node:stream';

/** One piece of a file. */
export interface Piece {
  /** The bytes, in the file's order; only the last piece may have none. */
  readonly bytes: Uint8Array;
  /** True when no piece follows this one. */
  readonly last: boolean;
}

/** Fetches the next piece; the signal is aborted when the stream is closed before the piece has come. */
type FetchPiece = (signal: AbortSignal) => Promise<Piece>;

// PRIVACY: the log keeps our own messages, and a thrown text can hold the name of a file, so it is the cause only
// (DATA-009).
const asError = (error: unknown): Error =>
  error instanceof Error ? error : new Error('the piece could not be fetched', { cause: error });

class PiecewiseStream extends Readable {
  /** The first piece, until somebody reads. */
  private first: Promise<Piece> | undefined;
  private underWay: AbortController | undefined;
  private over = false;

  constructor(private readonly fetchPiece: FetchPiece) {
    // WHY: `highWaterMark` is how much a stream keeps ready; above 0 it would ask for a piece the reader has no room for.
    super({ highWaterMark: 0 });
    this.first = this.ask();
    // WHY: the reader is told of this error when they read; until then it must not count as one nobody handles.
    this.first.catch(() => {});
  }

  override _read(): void {
    // WHY: a reader may ask for more from inside the event that hands them the last piece.
    if (this.over) return;
    const asked = this.first ?? this.ask();
    this.first = undefined;
    asked.then(
      (piece) => this.passOn(piece),
      (error: unknown) => this.destroy(asError(error)),
    );
  }

  override _destroy(error: Error | null, done: (error?: Error | null) => void): void {
    this.first = undefined;
    this.underWay?.abort();
    done(error);
  }

  private async ask(): Promise<Piece> {
    const call = new AbortController();
    this.underWay = call;
    try {
      return await this.fetchPiece(call.signal);
    } finally {
      this.underWay = undefined;
    }
  }

  private passOn({ bytes, last }: Piece): void {
    if (this.destroyed) return;
    this.over = last;
    if (bytes.length > 0) this.push(bytes);
    if (last) this.push(null);
  }
}

/**
 * Creates the stream and asks for its first piece.
 * @param next - Fetches the piece after the one it gave before; it is called again only after its promise has settled.
 *   Its signal is aborted when the stream is closed while the call is under way.
 * @returns The stream; whoever takes it listens for its error and destroys it when it is no longer wanted.
 * @spec NFR-002
 */
export function piecewiseStream(next: (signal: AbortSignal) => Promise<Piece>): Readable {
  return new PiecewiseStream(next);
}
