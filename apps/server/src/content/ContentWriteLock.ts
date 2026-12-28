/**
 * ContentWriteLock — lets one save, one publish or one delete of an activity run at a time, on every server node.
 *
 * Why: the save gate reads the status and then Lumi writes the parameters once the files are copied; the publish
 *      reads and validates the stored activity and then commits. Without a lock, a publish could commit between the
 *      gate's read and Lumi's write, and learners would see a save nobody validated (PROD-003, D-074). A PostgreSQL
 *      lock would hold a pooled connection for the whole Lumi save, which itself needs connections from the same
 *      pool; a Redis lease (`SET NX PX`, as ../jobs/LeasedIntervalJob.ts does) holds none.
 * Spec: PROD-003
 * Invariants:
 *   - The key is `hvli:content:write-lock:<contentId>` with the ID in lower case (`writeLockKey`), in Redis and in
 *     the in-process lock alike: a save passes the request path's spelling, which may be upper case, a publish the
 *     stored ID, and both name the same activity (`isContentUuid` accepts either case, PostgreSQL too).
 *   - The key's value is a random token; only the holder that set the token deletes the key (compare-and-delete), so
 *     a holder whose lease ran out never frees someone else's lock.
 *   - A caller waits at most `waitMs`; then it gets 409 `hvl:content-changed` (the activity is being changed).
 *   - The lease is renewed while the work runs, for at most `maxHoldMs`, and the work confirms it just before it
 *     changes the activity (`HeldLease.confirm`, ./RenewedLease.ts, D-179); a save asks a second time, after its files
 *     are copied (../h5p/saveLease.ts). A node that dies stops renewing, so
 *     its lease ends by itself within `leaseMs` and cannot block an activity for longer.
 *   - An error answer from Redis while taking the lock or confirming the lease rejects (nothing is saved, published
 *     or deleted); one while freeing it is ignored, because the lease ends by itself and the work already happened.
 *     While Redis is unreachable, the client refuses commands at once (no offline queue, D-144), so the caller
 *     fails fast rather than waiting.
 *   - `IN_PROCESS_WRITE_LOCK` serialises within one process only, and its lease is never lost; createApp passes the
 *     Redis lock.
 * Collaborators: ./RenewedLease.ts, ../infra/LeaseRenewal.ts, ./PublishedSaveGate.ts, ./ContentPublisher.ts,
 *   ./ContentDeleter.ts, ./publishingDeps.ts, ../server/createApp.ts, ../infra/redisClient.ts.
 * Tests: apps/server/test/content/ContentWriteLock.int.test.ts, apps/server/test/content/writeLockRenewal.int.test.ts,
 *   apps/server/test/content/lostWriteLease.int.test.ts, apps/server/test/content/saveRace.int.test.ts
 */
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { authError } from '../http/authErrors.js';
import type { Redis } from '../infra/redisClient.js';
import { RELEASE_SCRIPT } from '../infra/LeaseRenewal.js';
import { ALWAYS_HELD, RenewedLease, type HeldLease, type LeaseRenewalTiming } from './RenewedLease.js';

export type { HeldLease } from './RenewedLease.js';

/** Runs work while no other save, publish or delete of the same activity runs. */
export interface ContentWriteLock {
  /**
   * Runs `work` while holding the activity's lock.
   * @param contentId - The activity.
   * @param work - The save, publish or delete; it confirms its lease just before it changes the activity.
   * @returns What `work` returns.
   * @throws HttpError 409 `hvl:content-changed` when the lock stays taken for longer than the wait.
   */
  hold<T>(contentId: string, work: (lease: HeldLease) => Promise<T>): Promise<T>;
}

/** How long a lease lasts, how long a caller waits for it and how often it asks, and how it is renewed. */
export interface WriteLockTiming {
  readonly leaseMs: number;
  readonly waitMs: number;
  readonly pollMs: number;
  /** How often a held lease is renewed; a third of `leaseMs` when not given. */
  readonly renewMs?: number;
  /** For how long a lease is renewed at most; `MAX_HOLD_MS` when not given. */
  readonly maxHoldMs?: number;
}

/** Prefix of the lock keys in Redis. */
export const WRITE_LOCK_PREFIX = 'hvli:content:write-lock:';

/**
 * Names an activity's lock, whatever letter case the caller spells its ID in.
 * @param contentId - The activity ID, from a request path or from the database.
 * @returns The Redis key, with the ID in lower case.
 */
export const writeLockKey = (contentId: string): string => WRITE_LOCK_PREFIX + contentId.toLowerCase();

/** Ten minutes: far longer than a save, publish or delete takes; work that hangs then frees the activity (D-179). */
export const MAX_HOLD_MS = 600_000;

/**
 * A minute of lease, renewed every 20 seconds for at most ten minutes; half a minute of waiting, so a waiting request
 * answers before a 60-second proxy timeout.
 */
export const DEFAULT_WRITE_LOCK_TIMING: WriteLockTiming = {
  leaseMs: 60_000,
  waitMs: 30_000,
  pollMs: 50,
  renewMs: 20_000,
  maxHoldMs: MAX_HOLD_MS,
};

/** The lock on Redis, shared by every node. */
export class RedisContentWriteLock implements ContentWriteLock {
  private readonly renewal: LeaseRenewalTiming;

  /**
   * @param redis - The shared Redis client.
   * @param timing - Lease, wait, poll interval and renewal; the defaults outside tests.
   * @throws RangeError when `renewMs` is not between 0 and `leaseMs`, or `maxHoldMs` is not above 0.
   */
  constructor(
    private readonly redis: Pick<Redis, 'set' | 'eval'>,
    private readonly timing: WriteLockTiming = DEFAULT_WRITE_LOCK_TIMING,
  ) {
    const { leaseMs, renewMs = Math.floor(leaseMs / 3), maxHoldMs = MAX_HOLD_MS } = timing;
    if (!(renewMs > 0 && renewMs < leaseMs)) throw new RangeError('renewMs must lie between 0 and leaseMs');
    if (!(maxHoldMs > 0)) throw new RangeError('maxHoldMs must be above 0');
    this.renewal = { leaseMs, renewMs, maxHoldMs };
  }

  /**
   * Takes the lease (waiting up to `waitMs`), runs the work while renewing it, and frees the lease if it is still
   * this caller's.
   */
  async hold<T>(contentId: string, work: (lease: HeldLease) => Promise<T>): Promise<T> {
    const key = writeLockKey(contentId);
    const token = randomUUID();
    const deadline = Date.now() + this.timing.waitMs;
    while ((await this.redis.set(key, token, { NX: true, PX: this.timing.leaseMs })) !== 'OK') {
      if (Date.now() >= deadline) throw authError('hvl:content-changed');
      await delay(this.timing.pollMs);
    }
    const lease = new RenewedLease(this.redis, key, token, this.renewal);
    try {
      return await work(lease);
    } finally {
      lease.stop();
      // WHY: the lease ends by itself; a failed release must not turn a finished save into an error answer.
      await this.redis.eval(RELEASE_SCRIPT, { keys: [key], arguments: [token] }).catch(() => undefined);
    }
  }
}

/** The lock within one process: each activity's holders run one after the other. */
export class InProcessContentWriteLock implements ContentWriteLock {
  private readonly tails = new Map<string, Promise<unknown>>();

  /** Runs the work after every earlier holder of the same activity has finished. */
  async hold<T>(contentId: string, work: (lease: HeldLease) => Promise<T>): Promise<T> {
    const key = writeLockKey(contentId);
    const run = (this.tails.get(key) ?? Promise.resolve()).then(() => work(ALWAYS_HELD));
    const tail = run.catch(() => undefined);
    this.tails.set(key, tail);
    try {
      return await run;
    } finally {
      if (this.tails.get(key) === tail) this.tails.delete(key);
    }
  }
}

/** The process-wide lock used when no lock is passed in (tests and single-process tools). */
export const IN_PROCESS_WRITE_LOCK: ContentWriteLock = new InProcessContentWriteLock();
