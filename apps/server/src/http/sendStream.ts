/**
 * sendStream — sends a stream as an answer, closes the stream whatever happens, and tells a reader who left from a
 * storage that failed.
 *
 * Why: a reader can leave at any moment, also while the server looks the file up. A library file's stream holds an
 *      open file, and a stored file's stream a part of the file in memory and, while it fetches one, a connection of
 *      the storage client. A stream nobody closes keeps them from later readers. A reader who leaves is ordinary use
 *      and no fault of the server; a storage that fails is one, and must be logged (D-226).
 * Spec: H5P-004, H5P-006, NFR-002, NFR-006
 * Invariants:
 *   - The source is destroyed when the response closes before the source was read to its end, and in every case when
 *     the promise settles, also when the sending never began.
 *   - An error of the source always has a listener, so an abandoned source cannot end the server.
 *   - It resolves when the reader has left and rejects when the source fails or closes early while they are there.
 *   - No other file under apps/server/src/http hands a response to `pipeline` or calls `.pipe`.
 * Collaborators: ./sendUserFile.ts, ./routes/staticRoutes.ts and ./routes/packageDownloadRoutes.ts (the callers),
 *   ./h5pErrorHandler.ts (logs a rejection and cuts the answer), ./requestLog.ts (marks an answer the reader left as
 *   aborted).
 * Tests: apps/server/test/http/sendStream.test.ts, apps/server/test/http/sendStreamStorageAnswer.test.ts,
 *   apps/server/test/http/abandonedDownloads.int.test.ts, apps/server/test/http/abandonedDownloadsLog.int.test.ts,
 *   apps/server/test/http/packageDownloadLeaving.int.test.ts, apps/server/test/http/userFileSenders.test.ts
 */
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { Response } from 'express';

/**
 * Sends a stream as the body of an answer and closes it.
 * @param res - The response, with its status and headers set; it may already be closed.
 * @param source - The stream to send; the caller must not use it afterwards.
 * @throws The source's error, or a premature-close error, when the source fails while the reader is there.
 */
export async function sendStream(res: Response, source: Readable): Promise<void> {
  let readerLeft = res.destroyed;
  // WHY: the error `pipeline` ends with does not tell the two apart (a reader who leaves after the source was read to
  // its end and a storage that closes early give the same one); the order does. When the reader leaves, the response
  // closes first; when the storage fails, the source closes first, before it has been read to its end.
  res.once('close', () => {
    readerLeft ||= !source.destroyed || source.readableEnded;
    // UPSTREAM: https://github.com/nodejs/node/blob/v24.22.3/lib/_http_client.js (`ClientRequest.prototype.destroy`)
    // When the reader leaves, `pipeline` does not destroy a source that is an HTTP answer; it cancels its request, and
    // that no longer ends the answer once it has arrived whole. Bytes still waiting in the source would then hold it,
    // its connection and `pipeline` for good. It takes an error: when such a source closes without one, `pipeline`
    // goes on waiting for its end. This line can be removed when `pipeline` itself destroys a source that is a
    // complete HTTP answer; the first test of apps/server/test/http/sendStreamStorageAnswer.test.ts shows whether it
    // does. The storages' own streams are not HTTP answers (../h5p/storage/storedFilePieces.ts); this line is for a
    // source that is one.
    if (!source.readableEnded) source.destroy(new Error('the reader left'));
  });
  // WHY: a source destroyed while it is still opening, or dropped by the storage, reports an error of its own; with
  // no listener that error would end the server (../server/processFaults.ts).
  source.on('error', () => {});
  try {
    await pipeline(source, res);
  } catch (error) {
    if (!readerLeft) throw error;
  } finally {
    // WHY: `pipeline` refuses a response that is already closed and leaves the source open.
    source.destroy();
  }
}
