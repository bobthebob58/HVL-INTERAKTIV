/**
 * standInFileStorage — a small HTTP server that stands in for the S3 storage of one bucket, and a real S3 client that
 * points at it.
 *
 * Why: the local storage emulator ends every connection by itself, so it cannot show a connection that a reader
 *      keeps, and it never answers wrongly. This server keeps connections open between requests, as a storage in
 *      operation does, and a test decides how it answers a single request.
 * Spec: H5P-004, NFR-002
 * Invariants:
 *   - It knows GetObject, HeadObject and PutObject of a whole body, and answers anything else with 501. A read with
 *     a range gets 206 with `Content-Range`, `Content-Length` and `ETag`; a range outside the object gets 416, which
 *     for an object without bytes is every range, as S3 does it.
 *   - It sends no checksum unless a test asks for one, so only the reading code can notice a wrong answer.
 *   - An answer counts as open until its last byte has left this process or its connection has ended.
 *   - It listens on 127.0.0.1 only, on a port the system picks; `close` ends its connections and the client's.
 * Collaborators: ./storedFileReaders.ts (the storage classes that read from it), ../../src/infra/s3Client.ts.
 * Tests: used by apps/server/test/h5p/storage/storedFileReading.test.ts,
 *   apps/server/test/h5p/storage/storedFileFaults.test.ts, apps/server/test/h5p/storage/storedFileMemory.test.ts and
 *   apps/server/test/infra/s3Client.test.ts
 */
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createServer, type Agent, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { buffer } from 'node:stream/consumers';
import { crc32 } from 'node:zlib';
import type { S3Client } from '@aws-sdk/client-s3';
import { createS3Client } from '../../src/infra/s3Client.js';

/** What is read of the client's request handler; the package's own type leaves it out. */
interface AgentHolder {
  httpHandlerConfigs(): { readonly httpAgent?: Agent };
}

/** The name of the one bucket. */
export const BUCKET = 'files';

/** How one GetObject is answered; what is left out is as S3 does it. */
export interface ScriptedAnswer {
  /** Refuse with this status in place of the object. */
  readonly status?: 404 | 412;
  /** Never answer; the request stays open until its reader ends it. */
  readonly hold?: true;
  /** Send so many bytes of the body and then nothing more, with the connection kept. */
  readonly pauseAfter?: number;
  /** Send so many bytes of the body and then end the connection. */
  readonly cutAfter?: number;
  /** Leave so many bytes out of the body; `Content-Length` is right for what is sent, `Content-Range` is not. */
  readonly shortBy?: number;
  /** Send so many bytes of the object more than `Content-Range` says. */
  readonly longBy?: number;
  /** Leave `Content-Length` out, so that only the body shows how many bytes it holds. */
  readonly noContentLength?: true;
  /** End the range so many bytes later than asked, and say so in `Content-Range`. */
  readonly endLater?: number;
  /** Give this as `Content-Range`, whatever the body holds. */
  readonly contentRange?: (start: number, end: number) => string;
  /** Start the range so many bytes later than asked, and say so in `Content-Range`. */
  readonly startLater?: number;
  /** Give this number as the object's total size. */
  readonly total?: number;
  /** Leave `Content-Range` out of an answer to a range. */
  readonly noContentRange?: true;
  /** Leave the version mark (`ETag`) out. */
  readonly noEtag?: true;
  /** Give the body's CRC-32 as this many more than it is; 0 gives the right one. */
  readonly crcOff?: number;
  /** Send the whole object with status 200, as a storage does that knows no ranges. */
  readonly whole?: true;
}

/** One GetObject the server got. */
export interface ReceivedGet {
  /** The `Range` header, or undefined for the whole object. */
  readonly range: string | undefined;
  /** True once every byte of the answer's body has left this process. */
  readonly sentWhole: () => boolean;
}

/** The running server, its client and what a test asks of them. */
export interface StandInFileStorage {
  /** A client from `createS3Client`, pointed at the server. */
  readonly s3: S3Client;
  /** The GetObject requests so far, in order. */
  readonly gets: readonly ReceivedGet[];
  /** Stores or replaces an object without a request. */
  put(key: string, bytes: Buffer): void;
  /** Removes an object without a request. */
  remove(key: string): void;
  /** Decides how each later GetObject is answered; `count` is 1 for the first. The object is looked up afterwards. */
  answerGets(decide: (count: number) => ScriptedAnswer | undefined): void;
  /** How many answers, of any request, are open now. */
  openAnswers(): number;
  /** How many connections of the client carry a request or an unread answer now; idle ones do not count. */
  connectionsInUse(): number;
  /** Ends every connection and stops the server. */
  close(): Promise<void>;
}

/** The CRC-32 of some bytes plus `off`, in the form S3 gives it. */
const crcOf = (bytes: Buffer, off: number): string =>
  Buffer.from(((crc32(bytes) + off) >>> 0).toString(16).padStart(8, '0'), 'hex').toString('base64');

const etagOf = (bytes: Buffer): string => `"${createHash('md5').update(bytes).digest('hex')}"`;

function refuse(res: ServerResponse, status: number, code: string): void {
  const body = `<?xml version="1.0" encoding="UTF-8"?><Error><Code>${code}</Code><Message>${code}</Message></Error>`;
  res.writeHead(status, { 'Content-Type': 'application/xml', 'Content-Length': Buffer.byteLength(body) });
  res.end(res.req.method === 'HEAD' ? undefined : body);
}

/** Answers one GetObject for `object` as `script` says. */
function sendObject(res: ServerResponse, object: Buffer, script: ScriptedAnswer): void {
  const range = script.whole ? undefined : /^bytes=(\d+)-(\d*)$/.exec(res.req.headers.range ?? '');
  const start = Number(range?.[1] ?? 0) + (script.startLater ?? 0);
  const end = Math.min(
    (range?.[2] ? Number(range[2]) : Infinity) + (script.endLater ?? 0),
    object.length - 1,
  );
  if (range && start > end) return refuse(res, 416, 'InvalidRange');
  const body = object.subarray(start, end + 1 - (script.shortBy ?? 0) + (script.longBy ?? 0));
  const contentRange =
    script.contentRange?.(start, end) ?? `bytes ${start}-${end}/${script.total ?? object.length}`;
  res.writeHead(range ? 206 : 200, {
    ...(script.noContentLength ? {} : { 'Content-Length': body.length }),
    'Content-Type': 'application/octet-stream',
    ...(script.noEtag ? {} : { ETag: etagOf(object) }),
    ...(range && !script.noContentRange ? { 'Content-Range': contentRange } : {}),
    ...(script.crcOff === undefined ? {} : { 'x-amz-checksum-crc32': crcOf(body, script.crcOff) }),
  });
  if (script.pauseAfter !== undefined) res.write(body.subarray(0, script.pauseAfter));
  // WHY: the connection ends only when the bytes before the cut have left, so the client gets the headers.
  else if (script.cutAfter !== undefined)
    res.write(body.subarray(0, script.cutAfter), () => res.socket?.destroy());
  else res.end(body);
}

/**
 * Starts the server with an empty bucket.
 * @returns The server and its client; call `close` when the test ends.
 */
export async function openStandInFileStorage(): Promise<StandInFileStorage> {
  const objects = new Map<string, Buffer>();
  const gets: ReceivedGet[] = [];
  const open = new Set<ServerResponse>();
  let decide: (count: number) => ScriptedAnswer | undefined = () => undefined;

  const answer = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const key = decodeURIComponent((req.url ?? '').split('?')[0]?.slice(`/${BUCKET}/`.length) ?? '');
    if (req.method === 'PUT' && !req.headers['content-encoding']?.includes('aws-chunked')) {
      const bytes = await buffer(req);
      objects.set(key, bytes);
      return void res.writeHead(200, { ETag: etagOf(bytes), 'Content-Length': 0 }).end();
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return refuse(res, 501, 'NotImplemented');
    let script: ScriptedAnswer = {};
    if (req.method === 'GET') {
      gets.push({ range: req.headers.range, sentWhole: () => res.writableFinished });
      script = decide(gets.length) ?? {};
    }
    if (script.hold) return;
    if (script.status === 412) return refuse(res, 412, 'PreconditionFailed');
    const object = objects.get(key);
    if (!object || script.status === 404) return refuse(res, 404, 'NoSuchKey');
    if (req.method === 'GET') return sendObject(res, object, script);
    res.writeHead(200, { 'Content-Length': object.length, ETag: etagOf(object) }).end();
  };
  const server = createServer((req, res) => {
    open.add(res);
    for (const done of ['finish', 'close']) res.once(done, () => open.delete(res));
    answer(req, res).catch(() => res.destroy());
  });
  await once(server.listen(0, '127.0.0.1'), 'listening');

  const s3 = createS3Client({
    S3_ENDPOINT: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    S3_REGION: 'eu-north-1',
    S3_ACCESS_KEY_ID: 'test-key-id',
    S3_SECRET_ACCESS_KEY: 'test-secret',
    S3_FORCE_PATH_STYLE: true,
  });
  return {
    s3,
    gets,
    put: (key, bytes) => void objects.set(key, bytes),
    remove: (key) => void objects.delete(key),
    answerGets: (next) => void (decide = next),
    openAnswers: () => open.size,
    connectionsInUse: () => {
      // WHY: the client makes its agent for plain HTTP with its first request; before that nothing is in use.
      const handler = s3.config.requestHandler as unknown as AgentHolder;
      return Object.values(handler.httpHandlerConfigs().httpAgent?.sockets ?? {}).flat().length;
    },
    close: async () => {
      s3.destroy();
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}
