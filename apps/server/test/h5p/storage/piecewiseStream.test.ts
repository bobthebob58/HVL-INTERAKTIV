/**
 * Tests of the stream that hands on a file piece by piece: when it asks for a piece, what it keeps, and how it ends.
 * The pieces come from a scripted function; nothing here uses the network.
 *
 * Why: a piece is held in memory for as long as its reader waits. A stream that asked ahead, or went on after its
 *      reader left, would cost memory and requests for bytes nobody takes.
 * Spec: H5P-004, NFR-002
 */
import { once } from 'node:events';
import { Writable, type Readable } from 'node:stream';
import { buffer } from 'node:stream/consumers';
import { setImmediate as turn } from 'node:timers/promises';
import { describe, expect, it, vi } from 'vitest';
import { piecewiseStream, type Piece } from '../../../src/h5p/storage/piecewiseStream.js';

const piece = (text: string, last = false): Piece => ({ bytes: Buffer.from(text), last });

/** A `next` whose calls the test answers one by one, in any order. */
function scripted() {
  const calls: (PromiseWithResolvers<Piece> & { readonly signal: AbortSignal })[] = [];
  const next = vi.fn((signal: AbortSignal) => {
    const call = { ...Promise.withResolvers<Piece>(), signal };
    calls.push(call);
    return call.promise;
  });
  /** The call number `n`, from 0; waits until the stream has made it. */
  const call = async (n: number) => {
    await vi.waitFor(() => expect(next.mock.calls.length, 'calls made').toBeGreaterThan(n), 5000);
    return calls[n]!;
  };
  return { next, call };
}

/** Collects what a stream says until it closes. */
function record(stream: Readable) {
  const seen = { text: '', errors: [] as unknown[] };
  stream.on('error', (error) => seen.errors.push(error));
  stream.on('data', (chunk: Buffer) => (seen.text += chunk.toString()));
  return seen;
}

describe('[NFR-002] a stream of pieces', () => {
  it('[NFR-002] asks for the first piece at once, and for no other before somebody reads', async () => {
    // Arrange
    const { next, call } = scripted();
    // Act
    const stream = piecewiseStream(next);
    // Assert
    expect(next).toHaveBeenCalledTimes(1);
    (await call(0)).resolve(piece('a'));
    await turn();
    expect(next).toHaveBeenCalledTimes(1);
    stream.destroy();
  });

  it('[NFR-002] asks for one piece at a time and gives them in order', async () => {
    // Arrange
    const texts = ['one ', 'two ', 'three'];
    let underWay = 0;
    let most = 0;
    let count = 0;
    const next = vi.fn(async () => {
      most = Math.max(most, ++underWay);
      await turn();
      underWay -= 1;
      count += 1;
      return piece(texts[count - 1] ?? 'too many', count === texts.length);
    });
    // Act
    const all = await buffer(piecewiseStream(next));
    // Assert
    expect(all.toString()).toBe('one two three');
    expect(most).toBe(1);
    expect(next).toHaveBeenCalledTimes(3);
  });

  it('[NFR-002] asks for nothing and keeps nothing while its reader holds a piece', async () => {
    // Arrange: a reader whose write is done only when the test says so
    const { next, call } = scripted();
    const written = Promise.withResolvers<() => void>();
    const reader = new Writable({
      highWaterMark: 1,
      write: (_chunk, _encoding, done) => written.resolve(done),
    });
    const stream = piecewiseStream(next);
    stream.pipe(reader);
    // Act
    (await call(0)).resolve(piece('a'));
    const done = await written.promise;
    await turn();
    // Assert: the next call comes with the end of the write, so the write is what it waited for
    expect(next).toHaveBeenCalledTimes(1);
    expect(stream.readableLength).toBe(0);
    done();
    await call(1);
    expect(next).toHaveBeenCalledTimes(2);
    stream.destroy();
  });

  it('[NFR-002] a reader who leaves ends the call under way, and no other call follows', async () => {
    // Arrange
    const { next, call } = scripted();
    const stream = piecewiseStream(next);
    const seen = record(stream);
    (await call(0)).resolve(piece('a'));
    const second = await call(1);
    expect(second.signal.aborted).toBe(false);
    // Act
    stream.destroy();
    await once(stream, 'close');
    // Assert: the finished call had a signal of its own
    expect(second.signal.aborted).toBe(true);
    expect((await call(0)).signal).not.toBe(second.signal);
    expect((await call(0)).signal.aborted).toBe(false);
    expect(next).toHaveBeenCalledTimes(2);
    expect(seen).toEqual({ text: 'a', errors: [] });
  });

  it.each([
    ['a piece', (call: PromiseWithResolvers<Piece>) => call.resolve(piece('late'))],
    ['an error', (call: PromiseWithResolvers<Piece>) => call.reject(new Error('late'))],
  ])('[NFR-002] what arrives after the reader left is ignored: %s', async (_name, settle) => {
    // Arrange
    const { next, call } = scripted();
    const stream = piecewiseStream(next);
    const seen = record(stream);
    stream.destroy();
    await once(stream, 'close');
    // Act
    settle(await call(0));
    await turn();
    // Assert
    expect(seen).toEqual({ text: '', errors: [] });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('[H5P-004] an error ends the stream once, after the pieces before it', async () => {
    // Arrange
    const { next, call } = scripted();
    const stream = piecewiseStream(next);
    const seen = record(stream);
    const failure = new Error('storage failed');
    (await call(0)).resolve(piece('a'));
    // Act
    (await call(1)).reject(failure);
    await vi.waitFor(() => expect(stream.closed).toBe(true), 5000);
    await turn();
    // Assert
    expect(seen.text).toBe('a');
    expect(seen.errors).toHaveLength(1);
    expect(seen.errors[0]).toBe(failure);
    expect(next).toHaveBeenCalledTimes(2);
  });

  it('[NFR-002] an error that comes before anybody reads waits for the reader', async () => {
    // Arrange: nobody listens yet, as while a copy still looks up where it writes; an error event would end the
    // server's process
    const { next, call } = scripted();
    const stream = piecewiseStream(next);
    const failure = new Error('storage failed');
    // Act
    (await call(0)).reject(failure);
    await turn();
    // Assert
    await expect(buffer(stream)).rejects.toBe(failure);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a last piece with bytes', [piece('a'), piece('b', true)], 'ab'],
    ['an empty last piece', [piece('a'), piece('', true)], 'a'],
    ['one empty piece, for a file without bytes', [piece('', true)], ''],
  ])('[H5P-004] ends after the last piece without another call: %s', async (_name, pieces, text) => {
    const next = vi.fn(async () => pieces[next.mock.calls.length - 1] ?? piece('too many', true));
    expect((await buffer(piecewiseStream(next))).toString()).toBe(text);
    expect(next).toHaveBeenCalledTimes(pieces.length);
  });

  it('[NFR-002] a reader who asks for more while they get the last piece causes no further call', async () => {
    // Arrange
    const next = vi.fn(async () => piece('a', true));
    const stream = piecewiseStream(next);
    const seen = record(stream);
    // Act
    stream.on('data', () => void stream.read());
    await once(stream, 'end');
    // Assert
    expect(seen).toEqual({ text: 'a', errors: [] });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('[H5P-004] is a stream of bytes that keeps none of its own and has no close method', async () => {
    const stream = piecewiseStream(async () => piece('', true));
    expect(stream.readableObjectMode).toBe(false);
    expect(stream.readableHighWaterMark).toBe(0);
    // WHY: Lumi calls a method of this name on every stream it has copied, when there is one.
    expect('close' in stream).toBe(false);
    await buffer(stream);
  });
});
