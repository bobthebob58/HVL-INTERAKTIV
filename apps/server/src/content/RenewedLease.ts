/**
 * RenewedLease — keeps an activity's write lease alive while the save, publish or delete that holds it runs, and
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
 *     holder's token (compare, then `PEXPIRE`), so neither ever extends or recreates another holder's lease. The
 *     script and the renewal timer are ../infra/LeaseRenewal.ts, which the lock around a library install shares.
 *   - Renewal ends with `stop()`, once `maxHoldMs` have passed since the lease was taken, or once it finds the lease
 *     is no longer this holder's.
 *   - Past `maxHoldMs` a confirmation is refused too: work that took that long must not start its write on a lease
 *     that is no longer renewed.
 *   - An error answer to a renewal is ignored (the next one tries again); one to a confirmation rejects with that error
 *     (fail closed). A lease that is no longer this holder's is 409 `hvl:content-changed`.
 * Collaborators: ../infra/LeaseRenewal.ts, ./ContentWriteLock.ts, ./PublishedSaveGate.ts, ./ContentPublisher.ts,
 *   ./ContentDeleter.ts.
 * Tests: apps/server/test/content/writeLockRenewal.int.test.ts, apps/server/test/content/lostWriteLease.int.test.ts
 */
import { authError } from '../http/authErrors.js';
import { LeaseRenewal } from '../infra/LeaseRenewal.js';

export type { LeaseRenewalTiming } from '../infra/LeaseRenewal.js';

/** What the work that holds an activity's lock gets: a way to confirm the lock is still its own. */
export interface HeldLease {
  /**
   * Confirms that the lease is still this holder's and extends it; called just before the work changes the activity.
   * @throws HttpError 409 `hvl:content-changed` when the lease has ended, another holder has it, or the work has held
   *   it past the ceiling; Redis's error when Redis answers with one.
   */
  confirm(): Promise<void>;
}

/** The lease the in-process lock hands its work: a lock that lives in this process is never lost. */
export const ALWAYS_HELD: HeldLease = { confirm: () => Promise.resolve() };

/**
 * An activity's write lease, renewed on a timer until `stop()`. The caller has just taken the lease at the key
 * `writeLockKey` names and has checked the timing (`RedisContentWriteLock`'s constructor).
 */
export class RenewedLease extends LeaseRenewal implements HeldLease {
  /** Confirms and extends the lease; see {@link HeldLease.confirm}. */
  async confirm(): Promise<void> {
    // WHY: past the ceiling nothing renews the lease, so a write started now could outlast it (D-179).
    if (this.pastCeiling() || !(await this.extend())) throw authError('hvl:content-changed');
  }
}
