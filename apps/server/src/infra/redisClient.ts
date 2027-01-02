/**
 * redisClient — creates and connects the Redis client shared by the H5P cache, locks, limits, sessions and jobs.
 *
 * Why: every node must see the same content-type cache, locks and job leases (H5P-004); one factory keeps
 *      connection settings and error logging the same everywhere. While Redis cannot be reached, the client's own
 *      default is to keep every command in a list without a limit and send it when the connection is back: requests
 *      then wait and pile up, and a count meant for one minute is added minutes later. The limits and the sessions
 *      are written to fail such a request (LTI-011), so the client refuses the command at once (D-144).
 * Spec: H5P-004, LTI-011, NFR-002, DATA-004
 * Invariants:
 *   - Connection errors are logged without the URL (it may contain a password).
 *   - A command, a transaction or a script sent while the connection is down rejects at once with the client's
 *     `ClientOfflineError`; nothing is kept to be sent later. The client goes on reconnecting by itself (at most
 *     half a second between tries), and the first command after that is sent as usual.
 *   - A command that was already sent when the connection broke rejects with the connection's error.
 *   - The client speaks version 2 of Redis's protocol: it signs in with `AUTH` and never sends `HELLO`, so it
 *     also connects to a Redis, or a proxy in front of one, that does not know the newer greeting (D-221).
 *   - A connection without traffic is probed after five seconds, so an idle connection to a Redis that went
 *     away without a word is given up after about fifteen seconds, and commands are refused from then on. A
 *     command that was sent before that waits for its answer until the operating system gives the connection up.
 * Collaborators: ../h5p/h5pStorage.ts, ../h5p/jobs/TemporaryFileCleanupJob.ts, ../config/env.ts,
 *   ../server/healthRoutes.ts (its PING is refused at once, so the node reports itself unavailable); the tests'
 *   own clients take `redisClientSettings`, so they speak to Redis as the server does.
 * Tests: apps/server/test/h5p/sharedState.int.test.ts, apps/server/test/infra/redisOutage.int.test.ts,
 *   apps/server/test/infra/redisConnection.int.test.ts, apps/server/test/infra/redisEncrypted.int.test.ts
 */
import { createClient } from 'redis';
import type { Logger } from 'pino';

/** The longest wait between two tries to reconnect, in milliseconds. */
const LONGEST_RECONNECT_WAIT_MS = 500;

/**
 * The connection settings of every Redis client the server makes.
 * @param url - REDIS_URL.
 * @returns The options for the client library's `createClient`.
 */
export const redisClientSettings = (url: string) => ({
  url,
  // WHY: without the offline queue a command, a transaction or a script sent while the connection is down is
  // refused, not kept (D-144).
  disableOfflineQueue: true,
  // WHY: the client's default is version 3, whose `HELLO` greeting a server that does not know it refuses for
  // ever; nothing the service reads needs version 3, and which Redis HVL runs is not decided (D-221).
  RESP: 2 as const,
  // WHY: the client's own default grows to about two seconds between tries. While it waits, sign-in and the
  // limits refuse every request, so a short wait ends an outage sooner once Redis is back (D-144, D-221).
  socket: {
    /** The wait in milliseconds before try number `retries` to reconnect. */
    reconnectStrategy: (retries: number) => Math.min(retries * 50, LONGEST_RECONNECT_WAIT_MS),
    // WHY: the client's own default probes an idle connection after half a minute. Until a lost Redis is
    // noticed, commands wait for an answer instead of being refused (D-144, D-221).
    keepAliveInitialDelay: 5000,
  },
});

/** The Redis client type used across the server: the client library's type for these settings. */
export type Redis = Awaited<ReturnType<typeof connectRedis>>;

/**
 * Creates and connects a Redis client.
 * @param url - REDIS_URL.
 * @param logger - Logger for connection errors.
 * @returns A connected client; call `quit()` on shutdown.
 */
export async function connectRedis(url: string, logger?: Logger) {
  const client = createClient(redisClientSettings(url));
  // SECURITY: log only the error, never the URL, which may contain the Redis password.
  client.on('error', (error: Error) => logger?.error({ err: error }, 'redis connection error'));
  await client.connect();
  return client;
}
