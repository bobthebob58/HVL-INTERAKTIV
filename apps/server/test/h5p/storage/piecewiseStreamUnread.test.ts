/**
 * Test of a stream of pieces whose first piece fails while nobody reads it yet.
 *
 * Why: the first piece is asked for when the stream is made, and its reader may come later. An error nobody handles
 *      ends the server's process, so this one has to wait for the reader without counting as such.
 * Spec: H5P-004, NFR-002
 */
import { buffer } from 'node:stream/consumers';
import { setImmediate as turn } from 'node:timers/promises';
import { expect, it } from 'vitest';
import { piecewiseStream } from '../../../src/h5p/storage/piecewiseStream.js';

it('[NFR-002] an error of the first piece is no unhandled error of the process while nobody reads', async () => {
  // Arrange
  const failure = new Error('storage failed');
  const unhandled: unknown[] = [];
  const listener = (reason: unknown): void => void unhandled.push(reason);
  process.on('unhandledRejection', listener);
  try {
    // Act: Node reports an unhandled rejection before the next turn of the event loop
    const stream = piecewiseStream(() => Promise.reject(failure));
    await turn();
    await turn();
    // Assert: the reader who comes later is still told
    expect(unhandled).toEqual([]);
    await expect(buffer(stream)).rejects.toBe(failure);
  } finally {
    process.off('unhandledRejection', listener);
  }
});
