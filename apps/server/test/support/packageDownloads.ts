/**
 * packageDownloads — the H5P routes with their request log on a real port, for tests that download an activity as a
 * package, leave while it is prepared or sent, or meet a file that fails.
 *
 * Why: what a package download leaves behind depends on when its reader leaves, so the tests need a reader they
 *      control, a moment they can hold the server at, and a view of what the server still holds afterwards.
 * Spec: H5P-006, NFR-002, NFR-006
 * Invariants:
 *   - The routes, the editor, the storages and the request log are the server's own; ./httpTestbed.ts replaces only
 *     the authentication.
 *   - Every line of the routes carries the ID of its request, so a test reads the lines of its own request alone.
 *   - `letGo` ends every request and closes every stream a test left open, and waits until each request is logged, so
 *     nothing of one test reaches the next and the test bed can remove its buckets.
 *   - Every wait is for a state of the server; `BOUND` only ends one that does not come about.
 *   - `logged` reads the lines once the route's handler is over, so an error the route still raises for a reader who
 *     left is among them.
 * Collaborators: ./httpTestbed.ts, ./openedStorageFiles.ts, ./openFiles.ts, ./capturedLogger.ts,
 *   ./requestLogLines.ts, ./routeSettling.ts, ./wholeAnswer.ts, ../../src/http/requestLog.ts.
 * Tests: used by apps/server/test/http/packageDownload*.int.test.ts
 */
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { request, type ClientRequest, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';
import express from 'express';
import { expect, vi } from 'vitest';
import { requestLog } from '../../src/http/requestLog.js';
import { capturedLogger } from './capturedLogger.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from './httpTestbed.js';
import { canListOpenFiles, expectNoOpenFiles } from './openFiles.js';
import { recordOpenedFiles, storageConnectionsInUse, type OpenedStorageFiles } from './openedStorageFiles.js';
import { answerLineOf, errorLinesOf, type LogLine } from './requestLogLines.js';
import { onRouteOver } from './routeSettling.js';
import { readAnswer, type ReadAnswer } from './wholeAnswer.js';

/** Part of the path of every library folder of a test bed (./syntheticLibraries.ts). */
const LIBRARY_FOLDER = 'h5p-libs-';
/** The route whose requests `logged` tells about, as ../../src/http/routes/packageDownloadRoutes.ts writes it. */
const DOWNLOAD_ROUTE = '/download/:contentId';

/** How long a wait for a state of the server may last, in milliseconds; for `vi.waitFor` and `expect.poll`.
 *  @spec NFR-002 */
export const BOUND = { timeout: 5000 };

/** The running routes and their readers. */
export interface PackageDownloads {
  readonly tb: HttpTestbed;
  readonly owner: TestActor;
  readonly opened: OpenedStorageFiles;
  /** Passed by every request before the routes; a test can hold it (`leaveAt`). */
  readonly door: { pass(): Promise<void> };
  /** Saves an activity of the owner with `count` stored files of `bytes` bytes that do not compress. */
  activityWithFiles(count: number, bytes: number, library?: string): Promise<string>;
  /** Asks for a path as a person (the owner by default); the request's ID is `requestId`. */
  ask(path: string, options?: { who?: TestActor; requestId?: string }): ClientRequest;
  /** Reads an answer until it is over or cut. */
  readAll(reader: ClientRequest): Promise<ReadAnswer>;
  /** The owner asks for the package and leaves when the server next calls `holder[method]`, which goes on once their
   *  response has closed. */
  leaveAt(path: string, holder: object, method: string, requestId?: string): Promise<void>;
  /** Resolves when the server's response to the next request has closed. */
  nextResponseClosed(): Promise<unknown>;
  /** What is held now: package preparations not over, open file streams and storage connections in use. */
  held(): { preparing: number; streams: number; connections: number };
  /** Waits until nothing is held and no library file is open, and fails when that does not come about. */
  expectNothingHeld(): Promise<void>;
  /** Waits until a download is logged and its route is over; then tells whether the log calls it aborted, and the
   *  messages of its error lines. */
  logged(requestId: string): Promise<{ aborted: unknown; errors: unknown[] }>;
  /** The error lines of a request, whole; call it after `logged`. */
  errorsOf(requestId: string): LogLine[];
  /** Ends what a test left open, waits until every request is logged, and starts anew; call it in `afterEach`. */
  letGo(): Promise<void>;
  close(): Promise<void>;
}

const NOTHING = { preparing: 0, streams: 0, connections: 0 };

/**
 * Starts the routes.
 * @returns The routes and their readers; call `close()` in `afterAll`.
 */
export async function openPackageDownloads(): Promise<PackageDownloads> {
  const tb = await openHttpTestbed();
  const { editor, ajax } = tb.runtime;
  const owner = await tb.actor('author');
  const opened = recordOpenedFiles(editor);
  const { logger, lines } = capturedLogger('debug');
  const door = { pass: async (): Promise<void> => undefined };
  const readers = new Set<ClientRequest>();
  const received = new Set<string>();
  const over = new Set<string>();
  let preparing = 0;
  const getDownload = ajax.getDownload;
  ajax.getDownload = (...args) => {
    preparing += 1;
    return getDownload(...args).finally(() => (preparing -= 1));
  };
  const server = express()
    .use(requestLog(logger))
    .use((req, res, next) => {
      const { requestId } = res.locals as { requestId: string };
      received.add(requestId);
      const routes = tb.appWith({ logger: logger.child({ requestId }) });
      onRouteOver(routes, DOWNLOAD_ROUTE, () => over.add(requestId));
      void door.pass().then(() => routes(req, res, next));
    })
    .listen(0, '127.0.0.1');
  await once(server, 'listening');

  const ask: PackageDownloads['ask'] = (path, { who = owner, requestId = randomUUID() } = {}) => {
    const { port } = server.address() as AddressInfo;
    const headers = { [who.header[0]]: who.header[1], 'X-Request-Id': requestId };
    const signal = AbortSignal.timeout(BOUND.timeout);
    const reader = request({ host: '127.0.0.1', port, path, headers, agent: false, signal });
    readers.add(reader);
    // WHY: a reader who leaves, or whose answer is cut, gets a connection error that no test asks about.
    return reader.on('error', () => undefined).end();
  };
  const nextResponseClosed = async (): Promise<unknown> => {
    const [, res] = (await once(server, 'request')) as [IncomingMessage, NodeJS.EventEmitter];
    return once(res, 'close');
  };
  const held = () => ({
    preparing,
    streams: opened.openNow(),
    connections: storageConnectionsInUse(editor),
  });
  const answered = (id: string) => answerLineOf(lines, id);
  return {
    tb,
    owner,
    opened,
    door,
    ask,
    readAll: readAnswer,
    nextResponseClosed,
    held,
    errorsOf: (requestId) => errorLinesOf(lines, requestId),
    activityWithFiles: async (count, bytes, library) => {
      const id = await tb.activity(owner, library ? { library, params: { text: 'Tekst' } } : {});
      for (let nr = 1; nr <= count; nr += 1)
        await editor.contentStorage.addFile(id, `images/fil-${nr}.png`, Readable.from([randomBytes(bytes)]), {
          id: owner.actor.accountId,
          name: '',
          email: '',
          type: 'local',
        });
      return id;
    },
    leaveAt: async (path, holder, method, requestId) => {
      const target = holder as Record<string, (...args: unknown[]) => Promise<unknown>>;
      const original = target[method]!.bind(holder);
      const gone = nextResponseClosed();
      const reader = ask(path, requestId ? { requestId } : {});
      let reached = false;
      vi.spyOn(target, method).mockImplementationOnce(async (...args) => {
        reached = true;
        reader.destroy();
        await gone;
        return original(...args);
      });
      await gone;
      if (!reached) throw new Error(`the answer was over before the server called ${method}`);
    },
    expectNothingHeld: async () => {
      await expect.poll(held, BOUND).toEqual(NOTHING);
      if (canListOpenFiles) await expectNoOpenFiles(LIBRARY_FOLDER);
    },
    logged: async (requestId) => {
      await vi.waitFor(
        () => expect([answered(requestId) !== undefined, over.has(requestId)]).toEqual([true, true]),
        BOUND,
      );
      return {
        aborted: answered(requestId)?.aborted,
        errors: errorLinesOf(lines, requestId).map(({ msg }) => msg),
      };
    },
    letGo: async () => {
      // WHY: the readers leave first; a stream closed under a reader who is still there is a fault, and is logged as one.
      readers.forEach((reader) => reader.destroy());
      await vi.waitFor(() => expect([...received].filter((id) => !answered(id))).toEqual([]), BOUND);
      const release = () => (opened.destroyAll(), held());
      await expect.poll(release, BOUND).toEqual(NOTHING);
      opened.forget();
      readers.clear();
      received.clear();
      over.clear();
      lines.length = 0;
    },
    close: async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      await tb.close();
    },
  };
}
