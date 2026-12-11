/**
 * lockWaits — watches a Redis client for refused takes of an activity's write lock, so a race test knows that the
 * second operation is really waiting on the lock.
 *
 * Why: a test of two operations on one activity pauses the first inside the lock, starts the second and must let the
 *      first go only once the second waits. A fixed sleep cannot tell "waiting on the lock" from "not started yet"
 *      or "never asked for the lock"; a refused `SET … NX` on the lock key can (D-213).
 * Spec: PROD-003, H5P-006, PROD-017
 * Invariants:
 *   - Every call passes through to the real client with the real client as `this`, and returns what it returns.
 *   - A refusal counts when a `SET` with `NX` on `writeLockKey(contentId)` has returned null; one that came before
 *     `refused` was called counts too.
 *   - `refused` rejects at its timeout with a message that names the key, so a missing wait fails the test.
 * Collaborators: ../../src/content/ContentWriteLock.ts (`writeLockKey`, `RedisContentWriteLock`), ./pausePoints.ts.
 * Tests: used by apps/server/test/content/saveRace.int.test.ts, apps/server/test/content/deleteRace.int.test.ts and
 *   apps/server/test/admin/handOverRace.int.test.ts
 */
import { writeLockKey } from '../../src/content/ContentWriteLock.js';

/** How long `refused` waits by default: well inside the lock's own 30-second wait and the test's 20 seconds. */
export const REFUSED_TAKE_TIMEOUT_MS = 5_000;

/** A Redis client whose refused lock takes a test can await. */
export interface WatchedRedis<T> {
  /** The client to build the lock on; it behaves as the real one in every way. */
  readonly redis: T;
  /**
   * Settles when a take of the activity's write lock has been refused, that is, when some holder waits on it.
   * @param contentId - The activity's ID, in any spelling (the key is lower case).
   * @param timeoutMs - How long to wait before the test fails.
   */
  refused(contentId: string, timeoutMs?: number): Promise<void>;
}

/** True when the `SET` options ask for "only if not set" (`{ NX: true }` or `{ condition: 'NX' }`). */
const asksNx = (options: unknown): boolean =>
  typeof options === 'object' &&
  options !== null &&
  ((options as { NX?: unknown }).NX === true || (options as { condition?: unknown }).condition === 'NX');

/**
 * Wraps a Redis client so the test can await a refused take of an activity's write lock.
 * @param redis - The real client.
 * @returns The watched client and `refused`.
 * @example
 * const watched = refusedTakes(redis);
 * const lock = new RedisContentWriteLock(watched.redis);
 * await watched.refused(id); // the second operation now waits on the lock
 */
export function refusedTakes<T extends object>(redis: T): WatchedRedis<T> {
  const refusedKeys = new Set<string>();
  const waiters = new Map<string, (() => void)[]>();
  const noteRefusal = (key: string): void => {
    refusedKeys.add(key);
    for (const wake of waiters.get(key) ?? []) wake();
    waiters.delete(key);
  };
  const watched = new Proxy(redis, {
    get(object, property) {
      const value: unknown = Reflect.get(object, property);
      if (typeof value !== 'function') return value;
      if (property !== 'set') return value.bind(object);
      return async (...args: unknown[]) => {
        const answer: unknown = await Reflect.apply(value, object, args);
        if (answer === null && typeof args[0] === 'string' && asksNx(args[2])) noteRefusal(args[0]);
        return answer;
      };
    },
  });
  const refused = (contentId: string, timeoutMs = REFUSED_TAKE_TIMEOUT_MS): Promise<void> => {
    const key = writeLockKey(contentId);
    if (refusedKeys.has(key)) return Promise.resolve();
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () =>
          reject(
            new Error(`no take of ${key} was refused within ${timeoutMs} ms: nothing waited on the lock`),
          ),
        timeoutMs,
      );
      const wake = (): void => (clearTimeout(timer), resolve());
      waiters.set(key, [...(waiters.get(key) ?? []), wake]);
    });
  };
  return { redis: watched, refused };
}
