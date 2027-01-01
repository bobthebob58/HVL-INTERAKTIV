/**
 * redisRelay — a relay in front of the real Redis that a test can cut and restore, plain or encrypted, with two
 *   small waits.
 *
 * Why: the tests of the Redis client's behaviour during an outage need a Redis that goes away and comes back on
 *      the same port, without stopping the Redis every other test uses. Production reaches Redis over an encrypted
 *      connection, which the test Redis does not offer, so the relay can offer it.
 * Spec: H5P-004, LTI-011, NFR-002, DATA-004
 * Invariants:
 *   - `cut()` closes every open connection and stops listening; `open()` listens again on the same port.
 *   - The relay changes no byte: what the client sends reaches Redis as it is, and the answer comes back as it is.
 *   - With a certificate it takes encrypted connections only, and connects to Redis only for a client that has
 *     accepted the certificate.
 * Collaborators: ../redisOutage.int.test.ts, ../redisConnection.int.test.ts, ../redisEncrypted.int.test.ts with
 *   ./selfSignedCertificate.ts, and the lock tests in ../../h5p/storage/ (leaseLockOutage, leaseLockRenewal,
 *   leaseLockWait, leaseLockLumiWords).
 * Tests: none of its own; the test files above run it.
 */
import { createServer, connect, type Server, type Socket } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer as createTlsServer } from 'node:tls';
import type { TestCertificate } from './selfSignedCertificate.js';

/** A relay to the real Redis that can be cut and restored on the same port. */
export class Relay {
  private server: Server | undefined;
  private readonly sockets = new Set<Socket>();
  /** The port the relay listens on; chosen by the system at the first `open()`. */
  port = 0;
  /** How many times a client got through to Redis. */
  reached = 0;

  /**
   * @param target - The address of the real Redis.
   * @param certificate - The certificate to show; without it the relay takes plain connections.
   */
  constructor(
    private readonly target: URL,
    private readonly certificate?: TestCertificate,
  ) {}

  /** Starts listening, on the earlier port when there is one. */
  async open(): Promise<void> {
    if (this.server) return;
    const serve = (client: Socket): void => {
      this.reached += 1;
      const upstream = connect(Number(this.target.port || 6379), this.target.hostname);
      for (const socket of [client, upstream]) {
        this.sockets.add(socket);
        socket.on('error', () => undefined).on('close', () => this.sockets.delete(socket));
      }
      client.pipe(upstream).pipe(client);
    };
    // WHY: in TLS 1.2 the server counts a client as connected before that client has judged the certificate, so
    // `reached` would count a client that then refuses.
    this.server = this.certificate
      ? createTlsServer({ ...this.certificate, minVersion: 'TLSv1.3' }, serve)
      : createServer(serve);
    const server = this.server;
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject).listen(this.port, '127.0.0.1', resolve);
    });
    const address = server.address();
    if (address && typeof address === 'object') this.port = address.port;
  }

  /** Closes every connection and stops listening, as an unreachable Redis would look to the client. */
  async cut(): Promise<void> {
    for (const socket of this.sockets) socket.destroy();
    await new Promise<void>((resolve) => (this.server ? this.server.close(() => resolve()) : resolve()));
    this.server = undefined;
  }
}

/**
 * Waits until a condition is true.
 * @param condition - Checked every 20 ms.
 * @param ms - How long to wait before giving up.
 * @throws When the condition is still false after `ms`.
 */
export const until = async (condition: () => boolean, ms = 5000): Promise<void> => {
  for (const end = Date.now() + ms; !condition() && Date.now() < end;) await delay(20);
  if (!condition()) throw new Error('the condition did not come true in time');
};

/**
 * Says how a command ended within a time limit.
 * @param command - The command's promise.
 * @param ms - The time limit.
 * @returns `answered`, `refused`, or `waiting` when neither happened in time.
 */
export const outcomeWithin = (command: Promise<unknown>, ms: number): Promise<string> =>
  Promise.race([
    command.then(
      () => 'answered',
      () => 'refused',
    ),
    delay(ms).then(() => 'waiting'),
  ]);
