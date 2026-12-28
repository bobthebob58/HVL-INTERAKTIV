/**
 * saveLease — lets the write of an activity's parameters, deep inside Lumi's save, ask whether the save still holds
 * the activity.
 *
 * Why: the save gate takes the activity's write lock and confirms its lease before the editor's save starts. The
 *      parameters are written after the files are copied, which can take a while, so the lease is asked again just
 *      before that write (D-179, D-230). Lumi passes no extra argument through its save, so the question travels in the
 *      save's async context, as ./storage/contentCreations.ts does.
 * Spec: PROD-003, H5P-006
 * Invariants:
 *   - Only the save that runs inside `withSaveLease` sees its lease; saves at the same time never see each other's.
 *   - Outside a held lock (a new activity, which nobody else knows, or a tool without the gate) there is nothing to
 *     lose, and the question is answered at once.
 * Collaborators: ../content/PublishedSaveGate.ts (passes the lease in), ./wholeSave.ts (asks),
 *   ../content/RenewedLease.ts (the lease's `confirm`).
 * Tests: apps/server/test/h5p/wholeSave.test.ts, apps/server/test/content/saveLeaseWhileCopying.int.test.ts
 */
import { AsyncLocalStorage } from 'node:async_hooks';

const held = new AsyncLocalStorage<() => Promise<void>>();

/**
 * Runs a save that can ask for its lease.
 * @param confirm - Rejects when the lease is no longer this save's.
 * @param run - The save.
 * @returns What `run` returns.
 * @spec PROD-003
 */
export const withSaveLease = <T>(confirm: () => Promise<void>, run: () => Promise<T>): Promise<T> =>
  held.run(confirm, run);

/**
 * Confirms that the save running now still holds its activity.
 * @throws HttpError 409 `hvl:content-changed` when it does not; the error of Redis when Redis answers with one.
 * @spec PROD-003
 */
export async function confirmSaveLease(): Promise<void> {
  await held.getStore()?.();
}
