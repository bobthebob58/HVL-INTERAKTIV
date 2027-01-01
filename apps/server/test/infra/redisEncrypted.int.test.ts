/**
 * Tests of the Redis client on an encrypted connection (`rediss://`), which production requires. A small relay that
 * ends the encryption stands in front of the test Redis, with a certificate made here. The test gives that
 * certificate to Node's list of trusted ones, as an operator does with `NODE_EXTRA_CA_CERTS`; Node reads that
 * variable only when it starts, so the test uses `tls.setDefaultCACertificates`, which changes the same list while
 * Node runs (Node 24.5 or later).
 *
 * Spec: DATA-004, H5P-004, NFR-002
 */
import { getCACertificates, setDefaultCACertificates } from 'node:tls';
import { pino } from 'pino';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { connectRedis, type Redis } from '../../src/infra/redisClient.js';
import { describeWithServices, serviceEnv } from '../support/services.js';
import { outcomeWithin, Relay, until } from './support/redisRelay.js';
import { selfSignedCertificate } from './support/selfSignedCertificate.js';

describeWithServices('[DATA-004] the Redis client on an encrypted connection', () => {
  const trustedBefore = getCACertificates('default');
  const certificate = selfSignedCertificate();
  const trustTheRelay = () => setDefaultCACertificates([...trustedBefore, certificate.cert]);
  let relay: Relay;
  let client: Redis | undefined;
  let address: string;

  beforeEach(async () => {
    relay = new Relay(new URL(serviceEnv().REDIS_URL), certificate);
    await relay.open();
    address = `rediss://127.0.0.1:${relay.port}`;
  });
  afterEach(async () => {
    client?.destroy();
    client = undefined;
    setDefaultCACertificates(trustedBefore);
    await relay.cut();
  });

  it('[DATA-004][H5P-004][NFR-002] with a trusted certificate it connects, answers, and connects again after a cut', async () => {
    // Arrange
    trustTheRelay();
    // Act
    const redis = (client = await connectRedis(address));
    const first = await redis.ping();
    await relay.cut();
    await until(() => !redis.isReady);
    const during = await outcomeWithin(redis.ping(), 1000);
    await relay.open();
    await until(() => redis.isReady);
    // Assert
    expect([first, during, await redis.ping()]).toEqual(['PONG', 'refused', 'PONG']);
  });

  it('[DATA-004] with a certificate nobody vouches for it is refused, and nothing is sent to Redis', async () => {
    // Arrange: the log lines say why a try failed
    const lines: string[] = [];
    const logger = pino({}, { write: (line: string) => void lines.push(line) });
    // Act: a try that fails is made again until it succeeds, so it gets a time limit here
    const connecting = connectRedis(address, logger);
    await until(() => lines.length > 0);
    const outcome = await outcomeWithin(connecting, 200);
    const reached = relay.reached;
    const refusals = lines.map((line) => (JSON.parse(line) as { err?: { code?: string } }).err?.code);
    // WHY: the client is handed over only when it is connected, and it must be closed; that it then connects also
    // shows that trust in the certificate was all that was missing.
    trustTheRelay();
    client = await connecting;
    // Assert
    expect([outcome, reached]).toEqual(['waiting', 0]);
    expect(new Set(refusals)).toEqual(new Set(['DEPTH_ZERO_SELF_SIGNED_CERT']));
    expect(await client.ping()).toBe('PONG');
  });
});
