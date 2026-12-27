/**
 * storageKeepAlive — a pass-through in front of the storage emulator that keeps the connections to the server open, as
 * a production storage does, and that a test can make fail for one stored file.
 *
 * Why: the emulator closes its connection after every answer, so it cannot show a connection of the storage client that
 *      stays in use. A failure part-way through a file cannot be asked of the emulator either.
 * Spec: NFR-002, H5P-004
 * Invariants:
 *   - Every request and answer passes unchanged, except the headers that concern one connection alone and the reads of
 *     the file named in `failFrom`.
 *   - A slow caller slows the emulator's answer down; nothing is collected here.
 *   - `openBehindKeepAlive` changes `S3_ENDPOINT` only while the test bed opens; the test bed keeps the address in the
 *     client it makes.
 *   - `close` ends every connection, so it comes after the test bed has removed its buckets.
 * Collaborators: ./services.ts (where the emulator is); ./httpTestbed.ts, ./appTestbed.ts, ./packageDownloads.ts and
 *   ../learningDesign/collaboration/duplicateRouteBench.ts (the test beds that are opened behind it).
 * Tests: used by apps/server/test/http/stoppedReaders.int.test.ts, apps/server/test/http/storedFileChanged.int.test.ts,
 *   apps/server/test/http/storedFileBroken.int.test.ts, apps/server/test/http/packageDownloadChangedFile.int.test.ts,
 *   apps/server/test/http/largeFileSaves.int.test.ts and
 *   apps/server/test/learningDesign/collaboration/duplicateChangedFile.int.test.ts
 */
import { once } from 'node:events';
import {
  createServer,
  request,
  type IncomingHttpHeaders,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo, Socket } from 'node:net';
import { pipeline } from 'node:stream/promises';
import { vi } from 'vitest';
import { serviceEnv } from './services.js';

/** How the storage fails: the file is gone, has another version, or the answer breaks off. */
export type StorageFailure = 'missing' | 'another version' | 'breaks off';

/** The pass-through. */
export interface StorageKeepAlive {
  /** Its address, for `S3_ENDPOINT`. */
  readonly url: string;
  /** How many answers are under way now. */
  openAnswers(): number;
  /** How many connections the server keeps open to it now, idle ones too. */
  connections(): number;
  /** Lets every read of a key fail from the object's byte `from` on: a read that starts there or later meets a file
   *  that is gone or has another version, and one that reaches it breaks off there. Returns how often it has failed. */
  failFrom(key: string, from: number, failure: StorageFailure): () => number;
  /** Lets every read pass again. */
  heal(): void;
  /** Ends every connection and stops. */
  close(): Promise<void>;
}

interface Fault {
  readonly key: string;
  readonly from: number;
  readonly failure: StorageFailure;
  times: number;
}

const GONE = '<?xml version="1.0"?><Error><Code>NoSuchKey</Code><Message>gone</Message></Error>';

/** The headers that belong to one connection, not to the message. */
const PER_CONNECTION = ['connection', 'keep-alive', 'expect'];
const passedOn = (headers: IncomingHttpHeaders): IncomingHttpHeaders =>
  Object.fromEntries(Object.entries(headers).filter(([name]) => !PER_CONNECTION.includes(name)));

const firstByteOf = (req: IncomingMessage): number =>
  Number(/^bytes=(\d+)-/.exec(req.headers.range ?? '')?.[1] ?? 0);

/** Passes an answer's bytes on up to `count` of them and then drops the connection. */
async function breakOff(answer: IncomingMessage, res: ServerResponse, count: number): Promise<void> {
  let left = count;
  res.flushHeaders();
  for await (const chunk of answer as AsyncIterable<Buffer>) {
    const part = chunk.subarray(0, left);
    left -= part.length;
    if (part.length > 0) await new Promise((resolve) => res.write(part, resolve));
    if (left === 0) break;
  }
  res.destroy();
}

/**
 * Starts the pass-through on a free port of 127.0.0.1.
 * @returns The pass-through; call `close()` after everything that uses it is closed.
 */
export async function openStorageKeepAlive(): Promise<StorageKeepAlive> {
  const emulator = serviceEnv().S3_ENDPOINT;
  if (!emulator) throw new Error('S3_ENDPOINT names no storage to pass requests on to');
  const { hostname: host, port } = new URL(emulator);
  const sockets = new Set<Socket>();
  let answers = 0;
  let fault: Fault | undefined;

  /** The fault this read meets, if any. */
  const faultFor = (req: IncomingMessage): Fault | undefined => {
    const { pathname } = new URL(req.url ?? '/', emulator);
    if (!fault || req.method !== 'GET' || !decodeURIComponent(pathname).endsWith(`/${fault.key}`)) return;
    return fault.failure === 'breaks off' || firstByteOf(req) >= fault.from ? fault : undefined;
  };
  const forward = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const met = faultFor(req);
    if (met) met.times += 1;
    if (met?.failure === 'missing') {
      res.writeHead(404, { 'Content-Type': 'application/xml' }).end(GONE);
      return;
    }
    const options = { host, port, method: req.method, path: req.url, agent: false } as const;
    const asked = request({ ...options, headers: passedOn(req.headers) });
    const answered = once(asked, 'response') as Promise<[IncomingMessage]>;
    // WHY: a caller who leaves ends the emulator's answer too, also before it has begun.
    res.once('close', () => asked.destroy());
    await Promise.all([pipeline(req, asked), answered]);
    const [answer] = await answered;
    const headers = passedOn(answer.headers);
    if (met?.failure === 'another version') headers.etag = '"another-version"';
    res.writeHead(answer.statusCode ?? 502, headers);
    if (met?.failure === 'breaks off') await breakOff(answer, res, Math.max(0, met.from - firstByteOf(req)));
    else await pipeline(answer, res);
  };

  const server = createServer((req, res) => {
    answers += 1;
    res.once('close', () => (answers -= 1));
    // WHY: a caller who leaves, or an emulator that fails, ends in a dropped connection, as in front of any storage.
    forward(req, res).catch(() => res.destroy());
  });
  // WHY: no idle connection may be closed while a test runs; that is what this pass-through is for.
  server.keepAliveTimeout = 0;
  server.on('connection', (socket) => {
    sockets.add(socket);
    socket.once('close', () => sockets.delete(socket));
  });
  await once(server.listen(0, '127.0.0.1'), 'listening');
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    openAnswers: () => answers,
    connections: () => sockets.size,
    failFrom: (key, from, failure) => {
      const set: Fault = { key, from, failure, times: 0 };
      fault = set;
      return () => set.times;
    },
    heal: () => (fault = undefined),
    close: async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

/**
 * Opens a test bed whose storage is reached through a pass-through.
 * @param open - Opens the test bed, which reads `S3_ENDPOINT` from the environment.
 * @returns The test bed and the pass-through; close them in this order.
 */
export async function openBehindKeepAlive<T>(
  open: () => Promise<T>,
): Promise<{ readonly bed: T; readonly storage: StorageKeepAlive }> {
  const storage = await openStorageKeepAlive();
  vi.stubEnv('S3_ENDPOINT', storage.url);
  try {
    return { bed: await open(), storage };
  } catch (error) {
    await storage.close();
    throw error;
  } finally {
    vi.unstubAllEnvs();
  }
}
