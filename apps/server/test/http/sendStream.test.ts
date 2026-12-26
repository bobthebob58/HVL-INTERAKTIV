/**
 * Tests for sending a stream as an answer, with a small server and stand-in sources: the source is closed whatever
 * happens, a reader who leaves is no error, an abandoned source cannot raise an unhandled error, and a source that
 * fails while the reader is there is an error.
 *
 * Spec: H5P-004, NFR-002, NFR-006
 */
import { EventEmitter, once } from 'node:events';
import { createReadStream } from 'node:fs';
import { request, type ClientRequest, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';
import { text } from 'node:stream/consumers';
import express, { type Response } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sendStream } from '../../src/http/sendStream.js';

/** More bytes than a connection takes at once, so most of the answer is still unsent when the source has ended. */
const UNREAD_BYTES = 64 * 1024 * 1024;
const SENT = [{ status: 'fulfilled', value: undefined }];

/** A source that gives one chunk and then neither ends nor fails. */
const unfinished = (): Readable => {
  const source = new Readable({ read: () => undefined });
  source.push('first bytes');
  return source;
};

describe('sending a stream as an answer', () => {
  const arrivals = new EventEmitter();
  let server: Server;
  beforeAll(async () => {
    server = express()
      .use((_req, res) => void arrivals.emit('response', res))
      .listen(0, '127.0.0.1');
    await once(server, 'listening');
  });
  afterAll(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  /** A reader's request and the server's response to it, with nothing sent yet. */
  async function openAnswer(method = 'GET'): Promise<{ reader: ClientRequest; res: Response }> {
    const arrived = once(arrivals, 'response') as Promise<[Response]>;
    const { port } = server.address() as AddressInfo;
    const reader = request({ host: '127.0.0.1', port, method, agent: false });
    // WHY: a reader who leaves, or whose answer is cut, gets a connection error that no test asks about.
    reader.on('error', () => undefined).end();
    return { reader, res: (await arrived)[0] };
  }

  /** The response of a reader who has already left. */
  async function abandonedAnswer(): Promise<Response> {
    const { reader, res } = await openAnswer();
    const closed = once(res, 'close');
    reader.destroy();
    await closed;
    return res;
  }

  /** Waits for the reader's first bytes. */
  async function firstBytes(reader: ClientRequest): Promise<void> {
    const [incoming] = (await once(reader, 'response')) as [IncomingMessage];
    incoming.on('error', () => undefined);
    await once(incoming, 'data');
  }

  /** Sends `makeSource()` to a reader who has left, ends the source, and returns the errors nothing handled. */
  async function unhandledAfterLeaving(makeSource: () => Readable): Promise<string[]> {
    const res = await abandonedAnswer();
    const unhandled: string[] = [];
    const others = process.listeners('uncaughtException');
    const settled = new EventEmitter();
    const collect = (error: Error) => {
      unhandled.push(error.message);
      settled.emit('over');
    };
    // WHY: Vitest reports an unhandled error as an error of the run, not of the test, so the test listens itself.
    process.removeAllListeners('uncaughtException').on('uncaughtException', collect);
    try {
      const over = once(settled, 'over');
      const source = makeSource().once('close', () => settled.emit('over'));
      await Promise.allSettled([sendStream(res, source)]);
      source.destroy();
      await over;
    } finally {
      process.off('uncaughtException', collect);
      others.forEach((listener) => process.on('uncaughtException', listener));
    }
    return unhandled;
  }

  it('[H5P-004] a reader who left before the send: the source is closed and it is no error', async () => {
    // Arrange
    const res = await abandonedAnswer();
    const source = unfinished();
    // Act
    const outcome = await Promise.allSettled([sendStream(res, source)]);
    // Assert
    expect({ outcome, closed: source.destroyed }).toEqual({ outcome: SENT, closed: true });
  });

  it('[NFR-006] a reader who leaves in the middle of the body is no error', async () => {
    // Arrange
    const { reader, res } = await openAnswer();
    const source = unfinished();
    // Act
    const outcome = Promise.allSettled([sendStream(res, source)]);
    await firstBytes(reader);
    reader.destroy();
    // Assert
    expect(await outcome).toEqual(SENT);
    expect(source.destroyed).toBe(true);
  });

  it('[NFR-006] a reader who leaves after the last byte was read from the source is no error', async () => {
    // Arrange
    const { reader, res } = await openAnswer();
    const source = Readable.from([Buffer.alloc(UNREAD_BYTES)]);
    const ended = once(source, 'end');
    // Act
    const outcome = Promise.allSettled([sendStream(res, source)]);
    await ended;
    reader.destroy();
    // Assert
    expect(await outcome).toEqual(SENT);
    expect(res.writableFinished).toBe(false);
  });

  it('[NFR-002] a source that cannot be opened after the reader left raises no unhandled error', async () => {
    const missing = new URL('no-such-file.js', import.meta.url);
    expect(await unhandledAfterLeaving(() => createReadStream(missing))).toEqual([]);
  });

  it('[NFR-002] an abandoned source that fails later raises no unhandled error', async () => {
    // Arrange: the source reports the lost connection some time after it is told to close
    const destroy = (_error: Error | null, done: (error: Error) => void) =>
      void setImmediate(() => done(new Error('the storage dropped the connection')));
    // Act
    const unhandled = await unhandledAfterLeaving(() => new Readable({ read: () => undefined, destroy }));
    // Assert
    expect(unhandled).toEqual([]);
  });

  it.each([
    ['fails with an error', new Error('the storage failed'), 'the storage failed'],
    ['closes early without an error', undefined, 'Premature close'],
  ])('[NFR-006] a source that %s while the reader is there is an error', async (_how, fault, message) => {
    // Arrange
    const { reader, res } = await openAnswer();
    const source = unfinished();
    // Act
    const outcome = Promise.allSettled([sendStream(res, source)]);
    await firstBytes(reader);
    source.destroy(fault);
    // Assert
    expect(await outcome).toMatchObject([{ status: 'rejected', reason: { message } }]);
  });

  it.each([
    ['GET', 'the whole file'],
    ['HEAD', ''],
  ])('[H5P-004] a %s request is answered to its end and the source is closed', async (method, body) => {
    // Arrange
    const { reader, res } = await openAnswer(method);
    const answered = once(reader, 'response') as Promise<[IncomingMessage]>;
    const source = Readable.from([Buffer.from('the whole '), Buffer.from('file')]);
    // Act
    await sendStream(res, source);
    // Assert
    const [incoming] = await answered;
    expect([incoming.statusCode, await text(incoming)]).toEqual([200, body]);
    expect(source.destroyed).toBe(true);
  });
});
