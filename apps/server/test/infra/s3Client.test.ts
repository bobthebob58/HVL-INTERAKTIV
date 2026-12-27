/**
 * Unit tests for the S3 client's endpoint and its number of connections. Endpoint: only `S3_ENDPOINT`, else AWS
 * itself in `S3_REGION`. The AWS SDK's own endpoint variables and a shared config file's `endpoint_url` would send
 * files past the production checks for TLS and the EEA (D-109), so the client must ignore them. Each of these tests
 * stops the request before it leaves and records where it would have gone. Connections: the number is the service's
 * own, not the default of the client's package, which an update could change unseen.
 *
 * Spec: DATA-004, H5P-004, NFR-002
 */
import type { Agent as HttpAgent } from 'node:http';
import type { Agent as HttpsAgent } from 'node:https';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  HeadObjectCommand,
  ListObjectsV2Command,
  type S3Client,
  type S3ClientConfig,
} from '@aws-sdk/client-s3';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createS3Client, STORAGE_CONNECTIONS } from '../../src/infra/s3Client.js';
import { BUCKET, openStandInFileStorage } from '../support/standInFileStorage.js';

/** What each client was made with. */
const given = vi.hoisted((): (S3ClientConfig | undefined)[] => []);
// WHY: the client does not keep the connection options it was given, and its package fills in a number of its own when
// there are none. The real client still runs; only its options are noted.
vi.mock('@aws-sdk/client-s3', async (importOriginal) => {
  const sdk = await importOriginal<typeof import('@aws-sdk/client-s3')>();
  class NotedClient extends sdk.S3Client {
    constructor(options: S3ClientConfig) {
      super(options);
      given.push(options);
    }
  }
  return { ...sdk, S3Client: NotedClient };
});

const S3 = {
  S3_REGION: 'eu-north-1',
  S3_ACCESS_KEY_ID: 'test-key-id',
  S3_SECRET_ACCESS_KEY: 'test-secret',
  S3_FORCE_PATH_STYLE: true,
} as const;

const folder = mkdtempSync(join(tmpdir(), 'hvli-s3client-'));

/** Sends one request through a client and returns where it was going, without sending it. */
async function destinationOf(env: Parameters<typeof createS3Client>[0]): Promise<string> {
  const client = createS3Client(env);
  let destination = '';
  client.middlewareStack.add(
    () => async (args) => {
      const request = args.request as { protocol: string; hostname: string; port?: number };
      destination = `${request.protocol}//${request.hostname}${request.port ? `:${request.port}` : ''}`;
      throw new Error('stopped before sending');
    },
    { step: 'finalizeRequest' },
  );
  await expect(client.send(new ListObjectsV2Command({ Bucket: 'hvli-content' }))).rejects.toThrow('stopped');
  return destination;
}

/** What is read of the options a client's request handler works with. */
interface HandlerOptions {
  readonly httpAgent?: HttpAgent;
  readonly httpsAgent?: HttpsAgent;
  readonly connectionTimeout?: number;
}

/** The options a client's request handler works with; they are there once the client has sent a request. */
const handlerOptionsOf = ({ config }: S3Client): HandlerOptions =>
  // WHY: the type the package gives its request handler leaves this method out.
  (config.requestHandler as unknown as { httpHandlerConfigs(): HandlerOptions }).httpHandlerConfigs();

afterEach(() => vi.unstubAllEnvs());
afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe('[DATA-004] the S3 client goes only where the configuration says', () => {
  it('[DATA-004] AWS_ENDPOINT_URL_S3 and AWS_ENDPOINT_URL are ignored: the client goes to AWS in S3_REGION', async () => {
    // Arrange
    vi.stubEnv('AWS_ENDPOINT_URL_S3', 'http://127.0.0.1:9');
    vi.stubEnv('AWS_ENDPOINT_URL', 'http://127.0.0.2:9');
    // Act
    const destination = await destinationOf(S3);
    // Assert
    expect(destination).toBe('https://s3.eu-north-1.amazonaws.com');
  });

  it('[DATA-004] a shared AWS config file’s endpoint_url is ignored too', async () => {
    // Arrange
    const config = join(folder, 'config');
    writeFileSync(config, '[default]\nendpoint_url = http://127.0.0.3:9\n');
    vi.stubEnv('AWS_CONFIG_FILE', config);
    // Act
    const destination = await destinationOf({ ...S3, S3_REGION: 'eu-west-1' });
    // Assert
    expect(destination).toBe('https://s3.eu-west-1.amazonaws.com');
  });

  it('[H5P-004] S3_ENDPOINT still names the store, whatever the SDK’s own variables say', async () => {
    // Arrange
    vi.stubEnv('AWS_ENDPOINT_URL_S3', 'http://127.0.0.1:9');
    // Act
    const destination = await destinationOf({ ...S3, S3_ENDPOINT: 'https://s3.hvl.no' });
    // Assert
    expect(destination).toBe('https://s3.hvl.no');
  });
});

describe('[NFR-002] the number of connections to the storage is the service’s own', () => {
  it('[NFR-002] the client is given the number for http and for https', () => {
    createS3Client(S3);
    expect(STORAGE_CONNECTIONS).toBe(50);
    expect(given.at(-1)).toMatchObject({
      requestHandler: {
        httpAgent: { maxSockets: STORAGE_CONNECTIONS },
        httpsAgent: { maxSockets: STORAGE_CONNECTIONS },
      },
    });
  });

  it('[NFR-002] the client uses that number, and keeps its connections open between requests', async () => {
    // Arrange
    const storage = await openStandInFileStorage();
    try {
      storage.put('a.bin', Buffer.from('a'));
      // Act: the client has its agents once it has sent a request
      await storage.s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: 'a.bin' }));
      const { httpAgent, httpsAgent } = handlerOptionsOf(storage.s3);
      // Assert
      for (const agent of [httpAgent, httpsAgent]) {
        expect(agent).toMatchObject({ maxSockets: STORAGE_CONNECTIONS, options: { keepAlive: true } });
      }
    } finally {
      await storage.close();
    }
  });

  it('[NFR-002] the SDK’s defaults mode sets nothing on the connections', async () => {
    // Arrange: this mode gives a client made without options of its own a time limit for connecting
    vi.stubEnv('AWS_DEFAULTS_MODE', 'in-region');
    const storage = await openStandInFileStorage();
    try {
      storage.put('a.bin', Buffer.from('a'));
      // Act
      await storage.s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: 'a.bin' }));
      const { httpAgent, connectionTimeout } = handlerOptionsOf(storage.s3);
      const { defaultsMode } = storage.s3.config;
      // Assert
      expect(typeof defaultsMode === 'function' ? await defaultsMode() : defaultsMode).toBe('in-region');
      expect(connectionTimeout).toBeUndefined();
      expect(httpAgent).toMatchObject({ maxSockets: STORAGE_CONNECTIONS });
    } finally {
      await storage.close();
    }
  });
});
