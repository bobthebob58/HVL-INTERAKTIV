/**
 * Tests for sending a source that is itself a storage's HTTP answer. Node ends such a source in its own way, so the
 * source here is a real answer from a small server that stands in for the storage, fetched over connections that are
 * kept and reused as the storage client's are.
 *
 * Why: the server's own storages hand on a stream that fetches a file in parts (src/h5p/storage/storedFilePieces.ts),
 *      not the answer itself. `sendStream` takes any stream, and must not lose a connection to one that is an answer.
 * Spec: H5P-004, NFR-002, NFR-006
 */
import { EventEmitter, once } from 'node:events';
import { Agent, createServer, get, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { connect, type AddressInfo, type Socket } from 'node:net';
import type { Response } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sendStream } from '../../src/http/sendStream.js';

/** More bytes than the operating system keeps for a connection nobody reads, so the response stays full. */
const UNREAD_BYTES = 64 * 1024 * 1024;
/** How long a state may take to come about, in milliseconds; shorter than the tests' own limit. */
const BOUND = { timeout: 5000 };
const TEST_LIMIT = 15_000;
const ignoreErrors = () => undefined;

/** One reader's request, and the storage's answer that is to be sent to them. */
interface Download {
  readonly reader: Socket;
  readonly res: Response;
  readonly source: IncomingMessage;
  /** The storage's side of `source`; its headers are sent and nothing else. */
  readonly storageAnswer: ServerResponse;
}

describe('sending a storage’s HTTP answer', () => {
  const arrivals = new EventEmitter();
  const agent = new Agent({ keepAlive: true });
  const app = createServer((_req, res) => void arrivals.emit('reader', res));
  const storage = createServer((_req, res) => void arrivals.emit('storage', res));
  const portOf = (server: Server) => (server.address() as AddressInfo).port;

  beforeAll(async () => {
    for (const server of [app, storage]) await once(server.listen(0, '127.0.0.1'), 'listening');
  });
  afterAll(async () => {
    agent.destroy();
    for (const server of [app, storage]) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
  });

  /** A reader who has asked for a file and reads nothing yet, and the storage's answer with nothing in its body. */
  async function openDownload(): Promise<Download> {
    const readerArrived = once(arrivals, 'reader') as Promise<[Response]>;
    const reader = connect(portOf(app), '127.0.0.1').on('error', ignoreErrors);
    reader.write('GET / HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n');
    const [res] = await readerArrived;
    const storageAsked = once(arrivals, 'storage') as Promise<[ServerResponse]>;
    // WHY: a request reports the loss of its connection as an error of its own, as the storage client expects.
    const asked = get({ host: '127.0.0.1', port: portOf(storage), agent }).on('error', ignoreErrors);
    const answered = once(asked, 'response') as Promise<[IncomingMessage]>;
    const [storageAnswer] = await storageAsked;
    storageAnswer.flushHeaders();
    return { reader, res, source: (await answered)[0], storageAnswer };
  }

  /** Starts the sending; the returned function tells how it stands. */
  function startSending({ res, source }: Download) {
    let promise = 'pending';
    sendStream(res, source).then(
      () => (promise = 'resolved'),
      () => (promise = 'rejected'),
    );
    return () => ({
      promise,
      sourceClosed: source.destroyed,
      storageConnectionsInUse: Object.values(agent.sockets).flat().length,
    });
  }

  it(
    '[H5P-004] [NFR-002] a slow reader leaves when the storage’s answer has arrived whole: its connection is free',
    async () => {
      // Arrange: the reader has far more to fetch before the storage's bytes, so these wait in the source
      const download = await openDownload();
      const { reader, res, source, storageAnswer } = download;
      res.write(Buffer.alloc(UNREAD_BYTES));
      const state = startSending(download);
      storageAnswer.end('the last part');
      await expect.poll(() => source.complete, BOUND).toBe(true);
      expect(source.readableLength).toBeGreaterThan(0);
      // Act
      reader.destroy();
      // Assert
      const over = { promise: 'resolved', sourceClosed: true, storageConnectionsInUse: 0 };
      await expect.poll(state, BOUND).toEqual(over);
    },
    TEST_LIMIT,
  );

  it(
    '[H5P-004] [NFR-002] a reader leaves in the middle of the storage’s answer: its connection is free',
    async () => {
      // Arrange
      const download = await openDownload();
      const { reader, source, storageAnswer } = download;
      const state = startSending(download);
      storageAnswer.write('the first part');
      await once(reader, 'data');
      expect(source.complete).toBe(false);
      // Act
      reader.destroy();
      // Assert
      const over = { promise: 'resolved', sourceClosed: true, storageConnectionsInUse: 0 };
      await expect.poll(state, BOUND).toEqual(over);
    },
    TEST_LIMIT,
  );

  it(
    '[NFR-002] an answer sent to its end keeps the storage’s connection for the next file',
    async () => {
      // Arrange
      const download = await openDownload();
      const { reader, storageAnswer } = download;
      const state = startSending(download);
      // Act
      reader.resume();
      storageAnswer.end('the whole file');
      // Assert
      const over = { promise: 'resolved', sourceClosed: true, storageConnectionsInUse: 0 };
      await expect.poll(state, BOUND).toEqual(over);
      await expect.poll(() => Object.values(agent.freeSockets).flat().length, BOUND).toBe(1);
      reader.destroy();
    },
    TEST_LIMIT,
  );

  it(
    '[NFR-006] the storage’s answer breaks off while the reader is there: it is an error',
    async () => {
      // Arrange
      const download = await openDownload();
      const { reader, storageAnswer } = download;
      const state = startSending(download);
      storageAnswer.write('the first part');
      await once(reader, 'data');
      // Act
      storageAnswer.destroy();
      // Assert
      const over = { promise: 'rejected', sourceClosed: true, storageConnectionsInUse: 0 };
      await expect.poll(state, BOUND).toEqual(over);
    },
    TEST_LIMIT,
  );
});
