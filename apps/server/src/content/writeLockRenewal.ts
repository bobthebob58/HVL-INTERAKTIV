/**
 * writeLockRenewal — keeps an activity's write lease alive while the save, publish or delete that holds it runs, and
 * lets that work confirm the lease is still its own just before it changes the activity.
 *
 * Why: the lease in Redis ends by itself, so that a node that stops cannot block an activity, but work that outlasts
 *      it then ran alongside a second holder: a second save's parameters overwritten by the first save's second write,
 *      files the second save names deleted as unused, a publish between a save's check and its write (D-179).
 *      Renewing the lease while the work runs, up to a ceiling, keeps both properties: a live holder keeps its lock,
 *      and a stopped one loses it within a lease.
 * Spec: PROD-003
 * Invariants:
 *   - A renewal and a confirmation run one script that extends the lease to `leaseMs` only while the key holds this
 *     holder's token (compare, then `PEXPIRE`), so neither ever extends or recreates another holder's lease.
 *   - Renewal runs every `renewMs` until `stop()` or until `maxHoldMs` have passed since the lease was taken, and
 *     stops once it finds the lease is no longer this holder's; the timer is `unref`'d.
 *   - An error answer to a renewal is ignored (the next one tries again); one to a confirmation rejects with that error
 *     (fail closed). A lease that is no longer this holder's is 409 `hvl:content-changed`.
 * Collaborators: ./ContentWriteLock.ts, ./PublishedSaveGate.ts, ./ContentPublisher.ts, ./ContentDeleter.ts,
 *   ../infra/redisClient.ts.
 * Tests: apps/server/test/content/writeLockRenewal.int.test.ts, apps/server/test/content/lostWriteLease.int.test.ts
 */
import { authError } from '../http/authErrors.js';
import type { Redis } from '../infra/redisClient.js';

/** What the work that holds an activity's lock gets: a way to confirm the lock is still its own. */
export interface HeldLease {
  /**
   * Confirms that the lease is still this holder's and extends it; called just before the work changes the activity.
   * @throws HttpError 409 `hvl:content-changed` when the lease has ended or another holder has it; Redis's error when
   *   Redis answers with one.
   */
  confirm(): Promise<void>;
}

/** How long a lease lasts, how often it is renewed, and for how long at most. */
export interface LeaseRenewalTiming {
  readonly leaseMs: number;
  readonly renewMs: number;
  readonly maxHoldMs: number;
}

/** The lease the in-process lock hands its work: a lock that lives in this process is never lost. */
export const ALWAYS_HELD: HeldLease = { confirm: () => Promise.resolve() };

const EXTEND_SCRIPT =
  "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('pexpire', KEYS[1], ARGV[2]) else return 0 end";

/** A lease one holder took in Redis, renewed on a timer until `stop()`. */
export class RenewedLease implements HeldLease {
  private readonly timer: NodeJS.Timeout;

  /**
   * Starts renewing at once; the caller has just taken the lease with `token`.
   * @param redis - The shared Redis client.
   * @param key - The lock's key (`writeLockKey`).
   * @param token - The random value this holder set.
   * @param timing - Lease, renewal interval and ceiling.
   */
  constructor(
    private readonly redis: Pick<Redis, 'eval'>,
    private readonly key: string,
    private readonly token: string,
    private readonly timing: LeaseRenewalTiming,
  ) {
    const until = Date.now() + timing.maxHoldMs;
    this.timer = setInterval(() => {
      // WHY: work that hangs must not block the activity for good; past the ceiling the lease runs out (D-179).
      if (Date.now() >= until) return this.stop();
      this.extend().then(
        (held) => (held ? undefined : this.stop()),
        () => undefined,
      );
    }, timing.renewMs);
    this.timer.unref();
  }

  /** Confirms and extends the lease; see {@link HeldLease.confirm}. */
  async confirm(): Promise<void> {
    if (!(await this.extend())) throw authError('hvl:content-changed');
  }

  /** Stops renewing; the work has ended. */
  stop(): void {
    clearInterval(this.timer);
  }

  /** Extends the lease if it is still this holder's; true when it was. */
  private async extend(): Promise<boolean> {
    const extended = await this.redis.eval(EXTEND_SCRIPT, {
      keys: [this.key],
      arguments: [this.token, String(this.timing.leaseMs)],
    });
    return extended === 1;
  }
}
