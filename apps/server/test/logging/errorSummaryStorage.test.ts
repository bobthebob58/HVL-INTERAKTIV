/**
 * Tests for what the log keeps of the file storage's errors. The errors are those of the server's own storage client
 * and file store; a small HTTP server on this machine gives the answers of a storage, whose bodies name the file.
 *
 * Spec: DATA-009, NFR-006
 */
import { once } from 'node:events';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { S3Client } from '@aws-sdk/client-s3';
import { S3ContentFileStore } from '../../src/h5p/storage/S3ContentFileStore.js';
import { createS3Client } from '../../src/infra/s3Client.js';
import { errorLineFor, expectNoName, NAME, thrownBy } from '../support/errorLines.js';

const CONTENT_ID = '01a1a8bf-c142-73a6-9172-d4918e8a4c1a';
const FILE = `images/${NAME}.png`;
const KEY = `content/${CONTENT_ID}/${FILE}`;
const STORAGE_ID = '17C9A0F2D3B4E5A6';
const MEGABYTE = 1024 * 1024;
const FIELDS = ['attempts', 'httpStatusCode', 'stack', 'storageRequestId', 'type'];

/** An answer of the storage. */
type Answer = readonly [status: number, body: string];
const refusal = (code: string, message: string, more = ''): string =>
  `<?xml version="1.0" encoding="UTF-8"?><Error><Code>${code}</Code><Message>${message}</Message>` +
  `<Resource>/files/${KEY}</Resource>${more}<RequestId>${STORAGE_ID}</RequestId></Error>`;

let answer: (req: IncomingMessage) => Answer;
const server = createServer((req, res) => {
  // WHY: the answer waits for the whole body, so a client that is still sending never meets a closed connection.
  req.resume().once('end', () => {
    const [status, body] = answer(req);
    res.writeHead(status, { 'x-amz-request-id': STORAGE_ID }).end(body);
  });
});
let s3: S3Client;
let files: S3ContentFileStore;

beforeAll(async () => {
  await once(server.listen(0, '127.0.0.1'), 'listening');
  s3 = createS3Client({
    S3_ENDPOINT: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    S3_REGION: 'eu-north-1',
    S3_ACCESS_KEY_ID: 'test-key-id',
    S3_SECRET_ACCESS_KEY: 'test-secret',
    S3_FORCE_PATH_STYLE: true,
  });
  files = new S3ContentFileStore(s3, 'files', 100 * MEGABYTE);
});
afterAll(async () => {
  s3.destroy();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

const REFUSALS = [
  ['a missing object', 'NoSuchKey', 404, refusal('NoSuchKey', 'No such key.', `<Key>${KEY}</Key>`)],
  [
    'a refusal whose text names the object',
    'AccessDenied',
    403,
    refusal('AccessDenied', `User is not allowed to read "arn:aws:s3:::files/${KEY}"`),
  ],
  [
    'a refused signature',
    'SignatureDoesNotMatch',
    403,
    refusal(
      'SignatureDoesNotMatch',
      'The signature does not match.',
      `<CanonicalRequest>GET /files/${encodeURI(KEY)}</CanonicalRequest><StringToSign>AWS4</StringToSign>`,
    ),
  ],
  // The client spreads a body that is no XML over numbered fields, one letter to each.
  ['an answer that is no XML', 'Unknown', 502, `<html><p>${NAME}</p></html>`],
] as [string, string, number, string][];

describe('[DATA-009] a storage error in the log', () => {
  it.each(REFUSALS)(
    '[DATA-009] %s: the kind, the status and the number of the storage’s request, never the file',
    async (_case, type, status, body) => {
      // Arrange
      answer = () => [status, body];
      const error = await thrownBy(() => files.get(KEY));
      // Act
      const line = errorLineFor(error);
      // Assert
      expect(Object.keys(line.err).sort()).toEqual(FIELDS);
      expect(line.err).toMatchObject({ type, httpStatusCode: status, storageRequestId: STORAGE_ID });
      expect(line.err.stack).toMatch(/^ {4}at .*S3RestXmlProtocol|^ {4}at .*ProtocolLib/);
      expectNoName(line);
    },
  );

  it('[DATA-009] a part of a large upload that is refused leaves the same fields', async () => {
    // Arrange: the storage opens the upload and refuses its parts
    const opened =
      '<InitiateMultipartUploadResult><Bucket>files</Bucket><UploadId>1</UploadId></InitiateMultipartUploadResult>';
    answer = ({ method }) =>
      method === 'POST'
        ? [200, opened]
        : method === 'DELETE'
          ? [204, '']
          : [400, refusal('EntityTooSmall', `${FILE} is too small`)];
    const upload = () => files.put(CONTENT_ID, FILE, Readable.from([Buffer.alloc(12 * MEGABYTE)]));
    const error = await thrownBy(upload);
    // Act
    const line = errorLineFor(error);
    // Assert
    expect(Object.keys(line.err).sort()).toEqual(FIELDS);
    expect(line.err).toMatchObject({ type: 'EntityTooSmall', httpStatusCode: 400 });
    expectNoName(line);
  });
});
