/**
 * recordingRedis — hands a test a Redis client that notes every command sent through it, and the lock provider the
 * H5P engine is given, built on a client of the test's choice.
 *
 * Why: the tests of the library-install lock must know which key the lock uses, which commands it sends and what
 *      Redis answered, without naming the lock's own key in the test: a test that reads the key from the traffic
 *      holds whichever provider `createH5pStorage` hands Lumi.
 * Spec: H5P-004
 * Invariants:
 *   - Every method call is noted in the order it was made, with its key (the first key of `eval` and `evalSha`, the
 *     first argument of any other command when it is text); its answer or error is filled in when it settles.
 *   - The client behaves as the real one in every other way: a command whose promise the caller drops is still a
 *     rejection without a handler when Redis refuses it.
 * Collaborators: ../../../src/h5p/h5pStorage.ts, ../../../src/infra/redisClient.ts.
 * Tests: used by apps/server/test/h5p/storage/leaseLockWait.int.test.ts,
 *   apps/server/test/h5p/storage/leaseLockOutage.int.test.ts,
 *   apps/server/test/h5p/storage/leaseLockRenewal.int.test.ts,
 *   apps/server/test/h5p/storage/leaseLockInstall.int.test.ts and
 *   apps/server/test/h5p/storage/leaseLockLumiWords.int.test.ts
 */
import { tmpdir } from 'node:os';
import type { S3Client } from '@aws-sdk/client-s3';
import type { ILockProvider } from '@lumieducation/h5p-server';
import type { Logger } from 'pino';
import { createH5pStorage } from '../../../src/h5p/h5pStorage.js';
import type { Database } from '../../../src/infra/prismaClient.js';
import type { Redis } from '../../../src/infra/redisClient.js';

/** One command a client was asked to send. */
export interface RecordedCommand {
  readonly command: string;
  /** The key the command names; empty when it names none. */
  readonly key: string;
  /** The command's arguments, as the caller passed them. */
  readonly args: readonly unknown[];
  /** `sent` until Redis has answered. */
  outcome: 'sent' | 'answered' | 'refused';
  /** What Redis answered, or the error. */
  answer?: unknown;
}

/** A client and what was sent through it. */
export interface RecordingRedis {
  readonly client: Redis;
  readonly commands: RecordedCommand[];
  /**
   * The lock's `SET … NX` commands whose key ends with a lock name.
   * @param lockName - The name the lock was asked for.
   */
  takes(lockName: string): RecordedCommand[];
}

const keyOf = (command: string, args: readonly unknown[]): string => {
  const named = /^eval/i.test(command) ? (args[1] as { keys?: unknown[] } | undefined)?.keys?.[0] : args[0];
  return typeof named === 'string' ? named : '';
};

/**
 * Wraps a client so that every command sent through it is noted.
 * @param real - The connected client.
 * @returns The wrapped client and its list of commands.
 */
export function recordingRedis(real: Redis): RecordingRedis {
  const commands: RecordedCommand[] = [];
  const client = new Proxy(real, {
    get(target, property) {
      const value: unknown = Reflect.get(target, property);
      if (typeof value !== 'function' || typeof property !== 'string') return value;
      return (...args: unknown[]) => {
        const entry: RecordedCommand = {
          command: property,
          key: keyOf(property, args),
          args,
          outcome: 'sent',
        };
        commands.push(entry);
        const result: unknown = Reflect.apply(value, target, args);
        if (!(result instanceof Promise)) return result;
        // WHY: the caller gets the promise that notes the answer, not the client's own with a handler attached
        // beside it, so that a refused command the caller forgets is unhandled here as it is in the server.
        return result.then(
          (answer: unknown) => (Object.assign(entry, { outcome: 'answered', answer }), answer),
          (error: unknown) => {
            Object.assign(entry, { outcome: 'refused', answer: error });
            throw error;
          },
        );
      };
    },
  });
  const isTake = (one: RecordedCommand): boolean =>
    one.command === 'set' && (one.args[2] as { NX?: boolean } | undefined)?.NX === true;
  return {
    client,
    commands,
    takes: (lockName) => commands.filter((one) => isTake(one) && one.key.endsWith(lockName)),
  };
}

/**
 * The lock provider the H5P engine is handed, on a client of the test's choice.
 * @param redis - The client the lock uses.
 * @param logger - Where the storage reports; none when left out.
 * @returns `createH5pStorage(…).lockProvider`.
 */
export function lockProviderOn(redis: Redis, logger?: Pick<Logger, 'warn' | 'error'>): ILockProvider {
  // WHY: the lock uses the Redis client only; the other adapters are built and never called here.
  return createH5pStorage({
    env: { S3_CONTENT_BUCKET: 'unused', S3_TEMPORARY_BUCKET: 'unused' },
    db: {} as Database,
    redis,
    s3: {} as S3Client,
    libraryDir: tmpdir(),
    ...(logger ? { logger } : {}),
  }).lockProvider;
}
