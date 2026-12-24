/**
 * RedisLeaseLock — the lock Lumi takes around a library install (`ILockProvider`), as a lease in Redis that every
 * server node shares.
 *
 * Why: Lumi installs or updates a library inside `lock.acquire(…)`, so that two nodes never write one library's
 *      folder at once. The lock must keep three promises its callers rely on: a caller that cannot get the lock is
 *      refused and its work never runs; the lock lasts as long as the work; and trouble with Redis is an error the
 *      caller gets, never a rejection without a handler, which ends the server process
 *      (../../server/processFaults.ts). The service keeps them in a class of its own (D-222).
 * Spec: H5P-004, NFR-002
 * Invariants:
 *   - The key is `hvli:h5p:lock:` and Lumi's name; its value is a random token, new for every call, so two calls in
 *     one process exclude each other as two nodes do. Only the call that set the token deletes or extends the key.
 *   - A caller waits at most `options.timeout`; then it is refused with an error whose message is `timeout`, the word
 *     Lumi's LibraryManager compares with, and its work is never started. A lock that comes after the wait is
 *     over is given back; so is one whose answer took longer than a renewal interval, because its lease may be over
 *     before it is renewed, and a caller still waiting then asks again.
 *   - A `SET` that Redis or the client refuses ends the wait at once with that error (D-144); the work is not started.
 *   - The lease is `leaseMs` and is renewed while the work runs (../../infra/LeaseRenewal.ts), so a node that stops
 *     frees the library within a lease. The lock holds while renewals reach Redis: when none reaches it within a
 *     lease of the last one (a little over six seconds without Redis can be enough; about three, after a `SET`
 *     that was answered slowly) the lock is lost while the work runs on, and the release says in a warning line
 *     that it was lost or, with Redis still away, not released.
 *   - `options.maxOccupationTime` counts from the moment the lock is got. When it passes, the caller is refused with
 *     `occupation-time-exceeded` and renewal stops: the work cannot be stopped, and work that hangs must not hold a
 *     library for good. Work that ends after that is still answered: its error is logged, never left unhandled.
 *   - The work's value and its own error object reach the caller unchanged. The release is waited for at most
 *     `releaseWaitMs` and never replaces them: a lease that is not given back runs out by itself.
 *   - Log lines carry the lock's name and Redis's error, never the token.
 * Collaborators: ../h5pStorage.ts, ../H5pConfigFactory.ts (the two limits Lumi passes), ../../infra/LeaseRenewal.ts,
 *   ../../infra/redisClient.ts.
 * Tests: apps/server/test/h5p/storage/redisLeaseLock.test.ts, apps/server/test/h5p/storage/leaseLockTimers.test.ts,
 *   apps/server/test/h5p/storage/leaseLockWait.int.test.ts, apps/server/test/h5p/storage/leaseLockOutage.int.test.ts,
 *   apps/server/test/h5p/storage/leaseLockRenewal.int.test.ts, apps/server/test/h5p/storage/leaseLockInstall.int.test.ts,
 *   apps/server/test/h5p/storage/leaseLockLumiWords.int.test.ts
 */
import { randomUUID } from 'node:crypto';
import type { ILockProvider } from '@lumieducation/h5p-server';
import type { Logger } from 'pino';
import type { Redis } from '../../infra/redisClient.js';
import { LeaseRenewal, RELEASE_SCRIPT } from '../../infra/LeaseRenewal.js';

/** Prefix of the lock keys in Redis. */
export const H5P_LOCK_PREFIX = 'hvli:h5p:lock:';

/** How long a lease lasts, how often it is renewed and asked for, and how long a release is waited for. */
export interface LeaseLockTiming {
  readonly leaseMs: number;
  readonly renewMs: number;
  readonly pollMs: number;
  readonly releaseWaitMs: number;
}

/**
 * Ten seconds of lease, renewed every three: a node that stops frees a library well inside the 20 seconds the
 * next caller waits, and two renewals may fail before a live holder loses its lock (one, when the `SET` that gave
 * the lock took seconds to answer).
 */
export const DEFAULT_LEASE_LOCK_TIMING: LeaseLockTiming = {
  leaseMs: 10_000,
  renewMs: 3_000,
  pollMs: 50,
  releaseWaitMs: 1_000,
};

type Outcome<T> = { readonly value: T } | { readonly error: unknown } | 'late';

/** The lock provider of the H5P engine, on the shared Redis client. */
export class RedisLeaseLock implements ILockProvider {
  /**
   * @param redis - The shared Redis client.
   * @param logger - Where a lost or unreleased lock is reported; nothing is logged without one.
   * @param timing - Lease, renewal, poll interval and release wait; the defaults outside tests.
   * @throws RangeError when a time is not above 0, or `renewMs` is not below `leaseMs`.
   */
  constructor(
    private readonly redis: Pick<Redis, 'set' | 'eval'>,
    private readonly logger?: Pick<Logger, 'warn' | 'error'>,
    private readonly timing: LeaseLockTiming = DEFAULT_LEASE_LOCK_TIMING,
  ) {
    const { leaseMs, renewMs, pollMs, releaseWaitMs } = timing;
    if (!(renewMs > 0 && renewMs < leaseMs)) throw new RangeError('renewMs must lie between 0 and leaseMs');
    if (!(pollMs > 0 && releaseWaitMs > 0)) throw new RangeError('pollMs and releaseWaitMs must be above 0');
  }

  /**
   * Takes the lock (waiting up to `options.timeout`), runs the work while renewing the lease, and frees the lock if
   * it is still this call's.
   * @param key - Lumi's name for the lock, e.g. `install-library:H5P.Blanks-1.14`.
   * @param callback - The work; started once, and only with the lock.
   * @param options - Lumi's limits in ms: `timeout` for the wait, `maxOccupationTime` for the work.
   * @returns What the work returns.
   * @throws Error `timeout` or `occupation-time-exceeded` (Lumi turns both into its own errors); the client's error
   *   when Redis cannot be asked; the work's own error.
   */
  async acquire<T>(
    key: string,
    callback: () => Promise<T>,
    options: { timeout: number; maxOccupationTime: number },
  ): Promise<T> {
    const lock = H5P_LOCK_PREFIX + key;
    const token = randomUUID();
    await this.take(lock, token, key, options.timeout);
    const { leaseMs, renewMs } = this.timing;
    const renewal = new LeaseRenewal(this.redis, lock, token, {
      leaseMs,
      renewMs,
      maxHoldMs: options.maxOccupationTime,
    });
    // WHY: inside an async function, so that work that throws before it returns a promise is a rejection too.
    const work = (async () => callback())();
    let limit: NodeJS.Timeout | undefined;
    const outcome = await Promise.race<Outcome<T>>([
      work.then((value) => ({ value }), (error: unknown) => ({ error })), // prettier-ignore
      new Promise<'late'>(
        (resolve) => (limit = setTimeout(() => resolve('late'), options.maxOccupationTime)),
      ),
    ]);
    clearTimeout(limit);
    renewal.stop();
    if (outcome === 'late') {
      this.logger?.error(
        { lock: key },
        'library lock: the work passed its limit; the lock runs out within a lease',
      );
      const failed = (err: unknown): void =>
        void this.logger?.warn({ lock: key, err }, 'library lock: work that passed its limit has failed');
      void work.then(() => undefined, failed).then(() => this.release(lock, token, key));
      throw new Error('occupation-time-exceeded');
    }
    await this.release(lock, token, key);
    if ('error' in outcome) throw outcome.error;
    return outcome.value;
  }

  /** Asks for the key every `pollMs` until Redis gives it, the wait is over or the command is refused. */
  private take(lock: string, token: string, name: string, waitMs: number): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      let waiting = true;
      let poll: NodeJS.Timeout | undefined;
      // WHY: a timer of its own, so that a command Redis never answers cannot hold the caller past its wait.
      const limit = setTimeout(() => end(() => reject(new Error('timeout'))), waitMs);
      const end = (settle: () => void): void => {
        if (!waiting) return;
        waiting = false;
        clearTimeout(poll);
        clearTimeout(limit);
        settle();
      };
      const ask = (): void => {
        const sent = performance.now();
        this.set(lock, token).then(
          (answer) => {
            if (answer !== 'OK') {
              if (waiting) poll = setTimeout(ask, this.timing.pollMs);
            } else if (waiting && performance.now() - sent <= this.timing.renewMs) end(resolve);
            // WHY: the lease runs from when Redis set the key, so a late answer may be a lease that is over before
            // its first renewal. That lock, or one that comes after the wait, is given back and asked for again.
            else void this.release(lock, token, name, false).then(() => (waiting ? ask() : undefined));
          },
          // WHY: a refused command ends the wait (D-144); after the wait is over it is only noted as handled.
          (error: unknown) => end(() => reject(error)),
        );
      };
      ask();
    });
  }

  /** `SET key token NX PX lease`, as a promise also when the client throws at the call. */
  private async set(lock: string, token: string): Promise<string | null> {
    return this.redis.set(lock, token, { NX: true, PX: this.timing.leaseMs });
  }

  /**
   * Deletes the key if it is still this call's; waits at most `releaseWaitMs`, and logs instead of failing. A lock
   * that was never `used` for work says nothing when it has already run out.
   */
  private async release(lock: string, token: string, name: string, used = true): Promise<void> {
    let limit: NodeJS.Timeout | undefined;
    const freed = (async () => this.redis.eval(RELEASE_SCRIPT, { keys: [lock], arguments: [token] }))();
    const result = await Promise.race([
      freed.then((answer) => (answer === 1 ? 'freed' : 'lost'), (err: unknown) => ({ err })), // prettier-ignore
      new Promise<'slow'>(
        (resolve) => (limit = setTimeout(() => resolve('slow'), this.timing.releaseWaitMs)),
      ),
    ]);
    clearTimeout(limit);
    if (result === 'freed') return;
    // WHY: the work's outcome stands whatever happened to the lock; the lease runs out by itself.
    if (result === 'lost') {
      if (used) this.logger?.warn({ lock: name }, 'library lock: the lock was lost while its work ran');
    } else if (result === 'slow')
      this.logger?.warn({ lock: name }, 'library lock: the release was not answered in time');
    else this.logger?.warn({ lock: name, err: result.err }, 'library lock: the lock could not be released');
  }
}
