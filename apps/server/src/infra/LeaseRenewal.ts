/**
 * LeaseRenewal — the two Lua scripts and the renewal timer of a lease in Redis: a key that one holder set with a
 * random token and a time to live, that the holder keeps alive while its work runs, and that only it deletes.
 *
 * Why: the write lock of an activity (../content/ContentWriteLock.ts) and the lock around a library install
 *      (../h5p/storage/RedisLeaseLock.ts) are the same kind of lock for different work. One copy of the part
 *      that must never free or extend another holder's lease keeps the two from drifting apart (D-222).
 * Spec: PROD-003, H5P-004
 * Invariants:
 *   - Both scripts first compare the key's value with the holder's token; a key that holds another value, or no
 *     longer exists, is left as it is and the script answers 0.
 *   - A renewal runs `renewMs` after the previous one has answered, so renewals never pile up while Redis is slow;
 *     renewal ends with `stop()`, once `maxHoldMs` have passed since the lease was taken, or once it finds the lease
 *     is no longer this holder's. The timer is `unref`'d.
 *   - An error answer to a renewal is ignored: it says nothing about the lease, and the next renewal tries again.
 *   - The caller checks the timing (a renewal interval above 0 and below the lease) before it starts a renewal.
 * Collaborators: ../content/RenewedLease.ts, ../content/ContentWriteLock.ts, ../h5p/storage/RedisLeaseLock.ts,
 *   ./redisClient.ts.
 * Tests: apps/server/test/content/writeLockRenewal.int.test.ts, apps/server/test/content/lostWriteLease.int.test.ts,
 *   apps/server/test/h5p/storage/leaseLockRenewal.int.test.ts
 */
import type { Redis } from './redisClient.js';

/** Deletes the key if it holds the token (`KEYS[1]`, `ARGV[1]`); answers 1 when it did, 0 otherwise. */
export const RELEASE_SCRIPT =
  "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";

/** Sets the key's time to live to `ARGV[2]` ms if it holds the token; answers 1 when it did, 0 otherwise. */
export const EXTEND_SCRIPT =
  "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('pexpire', KEYS[1], ARGV[2]) else return 0 end";

/** How long a lease lasts, how often it is renewed, and for how long at most. */
export interface LeaseRenewalTiming {
  readonly leaseMs: number;
  readonly renewMs: number;
  readonly maxHoldMs: number;
}

/** A lease one holder took in Redis, renewed on a timer until `stop()`. */
export class LeaseRenewal {
  private readonly until: number;
  private timer: NodeJS.Timeout | undefined;
  private stopped = false;

  /**
   * Starts renewing at once; the caller has just taken the lease with `token` and has checked the timing.
   * @param redis - The shared Redis client.
   * @param key - The lease's key.
   * @param token - The random value this holder set.
   * @param timing - Lease, renewal interval and ceiling.
   */
  constructor(
    private readonly redis: Pick<Redis, 'eval'>,
    private readonly key: string,
    private readonly token: string,
    private readonly timing: LeaseRenewalTiming,
  ) {
    this.until = Date.now() + timing.maxHoldMs;
    this.schedule();
  }

  /** Stops renewing; the work has ended. */
  stop(): void {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  /**
   * Says whether the ceiling has passed since the lease was taken.
   * @returns True once nothing renews the lease any more.
   */
  protected pastCeiling(): boolean {
    return Date.now() >= this.until;
  }

  /**
   * Extends the lease to `leaseMs` if it is still this holder's.
   * @returns True when it was.
   * @throws Redis's error when Redis answers with one.
   */
  protected async extend(): Promise<boolean> {
    const extended = await this.redis.eval(EXTEND_SCRIPT, {
      keys: [this.key],
      arguments: [this.token, String(this.timing.leaseMs)],
    });
    return extended === 1;
  }

  /** Sets the next renewal, `renewMs` from now. */
  private schedule(): void {
    this.timer = setTimeout(() => void this.renew(), this.timing.renewMs);
    this.timer.unref();
  }

  /** Renews once and sets the next renewal, unless the work has ended, the ceiling is past or the lease is lost. */
  private async renew(): Promise<void> {
    // WHY: work that hangs must not hold the lease for good; past the ceiling the lease runs out (D-179).
    if (this.stopped || this.pastCeiling()) return;
    // WHY: an error answer says nothing about the lease; the next renewal tries again.
    const held = await this.extend().catch(() => true);
    if (held && !this.stopped) this.schedule();
  }
}
