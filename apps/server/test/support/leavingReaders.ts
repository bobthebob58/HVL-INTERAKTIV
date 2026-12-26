/**
 * leavingReaders — the whole app with one large file on every address that sends files, and readers who leave before
 * or while it is sent.
 *
 * Why: what happens to a file's stream when its reader leaves depends on when they leave. Here the test decides: the
 *      storage's stream getter is held back until the server's response has closed, or the file's stream stops after
 *      its first bytes until the test lets it go on. No wait depends on time.
 * Spec: H5P-004, NFR-002, NFR-006
 * Invariants:
 *   - The routes, the storage classes and their connections are real. `leaveEarly` only delays the handing over of
 *     the storage's stream; `readFirstBytes` hands over a stream that passes the storage's bytes on as the test says.
 *   - Only the next stream of the asked storage is held back; later requests reach the storage as they are.
 *   - `releaseStreams` closes every stream that was opened for a held-back request, also when a test failed or
 *     another file could not be opened; without it a stream left open keeps a connection the test bed needs to
 *     remove its buckets.
 *   - `close` returns when the server has stopped; an app that starts but cannot store its file is closed as well.
 * Collaborators: ./appTestbed.ts, ./filesOriginFixtures.ts (signed paths and the files host),
 *   ./syntheticLibraries.ts (removes the library folder).
 * Tests: used by apps/server/test/http/abandonedDownloads.int.test.ts and
 *   apps/server/test/http/abandonedDownloadsLog.int.test.ts
 */
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { ReadStream } from 'node:fs';
import { createServer, request, type ClientRequest, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';
import { buffer } from 'node:stream/consumers';
import type { IUser } from '@lumieducation/h5p-server';
import { vi } from 'vitest';
import { openAppTestbed, type AppTestbed } from './appTestbed.js';
import { filesHost, signedPath } from './filesOriginFixtures.js';
import { removeSyntheticLibraryDirs } from './syntheticLibraries.js';

// WHY: 1 MB, because the storage emulator ends the connection of a small file at once, whether it was read or not.
/** The size of the stored file, in bytes. */
export const FILE_BYTES = 1024 * 1024;
/** The address of a library file. */
export const LIBRARY_FILE = '/h5p/libraries/H5P.MultiChoice-1.16/js/main.js';
/** The addresses that serve a user file to a grant holder. */
export type Mount = '/h5p/files' | '/h5p/editor-files' | '/h5p/uploads';

const NAME = 'images/stor.png';
const ignoreErrors = () => undefined;

interface StreamGetter {
  getFileStream(...args: unknown[]): Promise<Readable>;
}

/** The app with its stored file, and the readers. */
export interface LeavingReaders {
  readonly tb: AppTestbed;
  /** A signed path of the stored file. */
  pathOf(mount: Mount): string;
  /** An ordinary reader: the answer's status and size; rejects when it takes more than five seconds. */
  read(path: string, headers?: Record<string, string>): Promise<[number | undefined, number]>;
  /** A reader who leaves while the server opens the file; the route gets the stream once their response has closed.
   *  Resolves then, with the storage's stream (itself a promise: the storage may never get to open it); rejects when
   *  the route answers, or the connection ends, before the file is opened. */
  leaveEarly(
    path: string,
    headers?: Record<string, string>,
    method?: string,
  ): Promise<{ stream: Promise<Readable> }>;
  /** A reader who has the file's first bytes; the file's stream goes on, or fails, as `next` does. */
  readFirstBytes(
    path: string,
    headers: Record<string, string>,
    next: () => Promise<unknown>,
  ): Promise<ClientRequest>;
  /** Resolves when the server's response to the next request has closed. */
  nextResponseClosed(): Promise<unknown>;
  /** Closes every stream opened for a held-back request; call it in `afterEach`. */
  releaseStreams(): Promise<void>;
  /** Stops the server and removes everything it stored and its library folder. */
  close(): Promise<void>;
}

/**
 * Starts the app and stores the file as an activity's file and as a fresh upload.
 * @returns The app and its readers; call `close()` in `afterAll`.
 */
export async function openLeavingReaders(): Promise<LeavingReaders> {
  const tb = await openAppTestbed();
  const server = createServer(tb.app);
  const close = async (): Promise<void> => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await tb.close();
    removeSyntheticLibraryDirs();
  };
  try {
    await once(server.listen(0, '127.0.0.1'), 'listening');
    return { ...(await storeFileFor(tb, server)), close };
  } catch (error) {
    // WHY: the caller has nothing to close yet, and must see why the start failed, not what the closing says.
    await close().catch(ignoreErrors);
    throw error;
  }
}

/** Stores the file in the app `tb`, which `server` serves, and returns the readers. */
async function storeFileFor(tb: AppTestbed, server: Server): Promise<Omit<LeavingReaders, 'close'>> {
  const { contentManager, temporaryStorage, libraryManager } = tb.runtime.editor;
  const ownerId = await tb.staffAccount();
  const contentId = await tb.activity(ownerId, { published: true });
  const bytes = randomBytes(FILE_BYTES);
  await contentManager.contentStorage.addFile(contentId, NAME, Readable.from([bytes]));
  const owner: IUser = { id: ownerId, name: '', email: '', type: 'local' };
  // WHY: Lumi's type asks for a file's stream; the storage reads any stream.
  const upload = Readable.from([bytes]) as unknown as ReadStream;
  await temporaryStorage.saveFile(NAME, upload, owner, new Date(Date.now() + 3_600_000));
  const opened: Promise<Readable>[] = [];

  const ask = (path: string, headers: Record<string, string> = {}, method = 'GET'): ClientRequest => {
    const { port } = server.address() as AddressInfo;
    const host = path === LIBRARY_FILE ? {} : { Host: filesHost(tb) };
    const signal = AbortSignal.timeout(5000);
    const options = { host: '127.0.0.1', port, path, method, agent: false, signal };
    const reader = request({ ...options, headers: { ...host, ...headers } });
    // WHY: a reader who leaves, or whose answer is cut, gets a connection error that no test asks about.
    return reader.on('error', ignoreErrors).end();
  };
  /** Lets `handOver` decide when and how the next stream of the path's storage reaches the route. */
  const intercept = (path: string, handOver: (open: () => Promise<Readable>) => Promise<Readable>): void => {
    const uploads = path.startsWith('/h5p/uploads') ? temporaryStorage : contentManager.contentStorage;
    const storage = (path === LIBRARY_FILE ? libraryManager : uploads) as unknown as StreamGetter;
    const spy = vi.spyOn(storage, 'getFileStream').mockImplementation((...args) => {
      spy.mockRestore();
      return handOver(() => {
        const stream = storage.getFileStream(...args);
        opened.push(stream);
        return stream;
      });
    });
  };
  const nextResponseClosed = async (): Promise<unknown> => {
    const [, res] = (await once(server, 'request')) as [IncomingMessage, NodeJS.EventEmitter];
    return once(res, 'close');
  };
  return {
    tb,
    nextResponseClosed,
    pathOf: (mount) => {
      const { fileGrants, editorFileGrants, uploadGrants } = tb.runtime;
      if (mount === '/h5p/uploads') return signedPath(uploadGrants, mount, ownerId, NAME);
      return signedPath(mount === '/h5p/files' ? fileGrants : editorFileGrants, mount, contentId, NAME);
    },
    read: async (path, headers) => {
      const [answer] = (await once(ask(path, headers), 'response')) as [IncomingMessage];
      return [answer.statusCode, (await buffer(answer)).length];
    },
    leaveEarly: (path, headers, method) =>
      new Promise((resolve, reject) => {
        const gone = nextResponseClosed();
        let reached = false;
        intercept(path, async (open) => {
          reached = true;
          reader.destroy();
          await gone;
          const stream = open();
          resolve({ stream });
          const file = await stream;
          // WHY: a library file counts among the open files only once the operating system has opened it.
          if (file instanceof ReadStream) await once(file, 'open');
          return file;
        });
        const reader = ask(path, headers, method);
        reader.once('response', (answer) => {
          reader.destroy();
          reject(new Error(`answered with status ${answer.statusCode} before the file was opened`));
        });
        // WHY: without this a route that never reaches the storage would end only at the test's own time limit.
        reader.once('error', (cause) => {
          if (!reached) reject(new Error('the connection ended before the file was opened', { cause }));
        });
      }),
    readFirstBytes: async (path, headers, next) => {
      const pausing = async function* (body: Readable) {
        for await (const chunk of body) {
          yield chunk as Buffer;
          await next();
        }
      };
      intercept(path, async (open) => Readable.from(pausing(await open())));
      const reader = ask(path, headers);
      const [answer] = (await once(reader, 'response')) as [IncomingMessage];
      await once(answer.on('error', ignoreErrors), 'data');
      return reader;
    },
    releaseStreams: async () => {
      vi.restoreAllMocks();
      // WHY: in the order they were opened, because a stream still held keeps the connection a later one waits for.
      for (const opening of opened.splice(0)) {
        const stream = await opening.catch(ignoreErrors);
        stream?.on('error', ignoreErrors).destroy();
      }
    },
  };
}
