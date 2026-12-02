/**
 * restoreGuard — keeps a restore of an archived activity from being sent twice.
 *
 * Why: «Hent fram att» stays on the page from the press until a fresh list arrives without it. A second press in
 *      that time would be refused by the server, and say «failed» after «restored». The guard used to be emptied
 *      whenever any list arrived, so a list fetched for another reason (another restore, a search) freed a restore
 *      that was still on its way (PROD-016, D-190).
 * Spec: PROD-016, PROD-017
 * Invariants:
 *   - `begin` is true once per restore: not again while it is on its way, nor after it succeeded until a list has
 *     arrived that no longer offers it.
 *   - Only that restore's own failure frees it at once (`failed`).
 *   - Holds activity IDs only, in memory, for the life of the page.
 * Collaborators: ../portal/PortalHome.tsx, ../admin/AdminWorkspace.tsx.
 * Tests: apps/web/test/features/RestoreOnce.test.tsx, apps/web/test/features/ArchivedList.test.tsx,
 *   apps/web/test/features/AdminRestore.test.tsx
 */

/** The guard of one page. */
export interface RestoreGuard {
  /**
   * Whether a restore of this activity may be sent now; when true it counts as on its way.
   * @param id - The activity's ID.
   * @returns False while one is on its way, or sent and still offered.
   */
  begin(id: string): boolean;
  /** The restore failed: it may be tried again. */
  failed(id: string): void;
  /** The restore succeeded: its button sends nothing until a list arrives without it. */
  sent(id: string): void;
  /**
   * A fresh list arrived.
   * @param stillArchived - The IDs the list still shows as archived.
   */
  listed(stillArchived: ReadonlySet<string>): void;
}

/**
 * Creates a page's guard.
 * @returns The guard, empty.
 */
export function createRestoreGuard(): RestoreGuard {
  const state = new Map<string, 'sending' | 'sent'>();
  return {
    begin(id) {
      if (state.has(id)) return false;
      state.set(id, 'sending');
      return true;
    },
    failed: (id) => void state.delete(id),
    sent: (id) => void state.set(id, 'sent'),
    listed(stillArchived) {
      for (const [id, step] of state) if (step === 'sent' && !stillArchived.has(id)) state.delete(id);
    },
  };
}
