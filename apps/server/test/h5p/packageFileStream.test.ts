/**
 * Unit tests for the stream that opens its file when it is first read: the file is never opened without a reader, is
 * closed with the stream whenever it arrives, reaches the reader whole, and fails the stream when it breaks off. What
 * is thrown and is no error keeps its text out of the log.
 *
 * Spec: H5P-006, NFR-002, DATA-009
 */
import { once } from 'node:events';
import { Readable } from 'node:stream';
import { buffer, text } from 'node:stream/consumers';
import { describe, expect, it, vi } from 'vitest';
import { packageFileStream } from '../../src/h5p/packageFileStream.js';
import { errorLineFor, expectNoName, NAME, thrownBy } from '../support/errorLines.js';

/** A file that gives one chunk and then neither ends nor fails. */
const unfinished = (): Readable => {
  const source = new Readable({ read: () => undefined });
  source.push('first bytes');
  return source;
};

describe('packageFileStream', () => {
  it('[NFR-002] a stream nobody reads never opens its file, also when it is destroyed', async () => {
    // Arrange
    const open = vi.fn(async () => unfinished());
    const stream = packageFileStream(open);
    // Act
    await once(stream.destroy(), 'close');
    // Assert
    expect(open).not.toHaveBeenCalled();
  });

  it('[H5P-006] a file reaches the reader whole and is opened once', async () => {
    // Arrange: more bytes than the streams keep, so the reader makes the file wait
    const chunks = Array.from({ length: 40 }, (_none, nr) => Buffer.alloc(16 * 1024, nr));
    const source = Readable.from(chunks, { objectMode: false });
    const open = vi.fn(async () => source);
    // Act
    const read = await buffer(packageFileStream(open));
    // Assert
    expect(read.equals(Buffer.concat(chunks))).toBe(true);
    expect(open).toHaveBeenCalledTimes(1);
    expect(source.destroyed).toBe(true);
  });

  it('[H5P-006] an empty file is an empty stream', async () => {
    expect(await text(packageFileStream(async () => Readable.from([])))).toBe('');
  });

  it('[NFR-002] a stream destroyed while its file is being opened closes the file when it arrives', async () => {
    // Arrange
    let arrive = (_source: Readable): void => undefined;
    const opening = new Promise<Readable>((resolve) => (arrive = resolve));
    const stream = packageFileStream(() => opening);
    stream.read();
    await once(stream.destroy(), 'close');
    const source = unfinished();
    const closed = once(source, 'close');
    // Act
    arrive(source);
    // Assert
    await closed;
    expect(source.destroyed).toBe(true);
  });

  it('[NFR-002] a stream destroyed while it is read closes its file', async () => {
    // Arrange
    const source = unfinished();
    const stream = packageFileStream(async () => source);
    await once(stream, 'data');
    // Act
    stream.destroy();
    // Assert
    expect(source.destroyed).toBe(true);
  });

  it.each<[string, () => Promise<Readable>, string]>([
    ['cannot be opened', () => Promise.reject(new Error('no such file')), 'no such file'],
    ['fails', async () => unfinished().destroy(new Error('the storage failed')), 'the storage failed'],
    [
      'has closed before it is read',
      async () => {
        const source = unfinished().destroy();
        await once(source, 'close');
        return source;
      },
      'Premature close',
    ],
  ])('[NFR-002] a file that %s is an error of the stream', async (_how, open, message) => {
    await expect(text(packageFileStream(open))).rejects.toThrow(message);
  });

  it('[NFR-002] a file that closes before its end is an error of the stream', async () => {
    // Arrange
    const source = unfinished();
    const stream = packageFileStream(async () => source);
    await once(stream, 'data');
    // Act
    const failed = once(stream, 'end');
    source.destroy();
    // Assert
    await expect(failed).rejects.toThrow('Premature close');
  });

  it('[DATA-009] a text thrown while the file is opened stays the cause, and is not in the log', async () => {
    // Act
    const stream = packageFileStream(() => Promise.reject(`no file ${NAME}` as unknown as Error));
    const error = await thrownBy(() => text(stream));
    const line = errorLineFor(error);
    // Assert
    expect(error).toMatchObject({ cause: `no file ${NAME}` });
    expect(line.err).toMatchObject({ type: 'Error', message: 'the file could not be opened' });
    expectNoName(line);
  });
});
