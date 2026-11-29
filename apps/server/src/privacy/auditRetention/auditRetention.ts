/**
 * auditRetention — deletes audit rows more than 2 years old through the one database function that may, and records
 * that it did, with counts only.
 *
 * Why: DATA-007 keeps audit rows for 2 years, and the privacy notice says the login log is deleted then (DATA-006).
 *      The app role may not delete audit rows (D-109), so the database function
 *      `public.hvli_delete_expired_audit_rows()` does it, with its limit fixed in the database (D-157).
 * Spec: DATA-007, DATA-009
 * Invariants:
 *   - SECURITY: the only server code that names the function; it passes no input, so the app chooses only when rows
 *     past their 2 years go, never which (apps/server/test/db/auditAppendOnly.test.ts).
 *   - One call deletes at most `AUDIT_RETENTION_BATCH` rows per table (the migration's `LIMIT`); a run calls again
 *     while any table came back full, at most `AUDIT_RETENTION_MAX_CALLS` times, and the next run goes on.
 *   - PRIVACY: a run that deleted anything writes one `audit.retention` row: no actor, target type `AuditLog`, the
 *     run's day in UTC as the target, and the three counts as its only details. Nothing about a deleted row.
 *   - Each call commits on its own, so when that row cannot be written the rows are gone all the same: the run then
 *     fails with an error that names the three counts, which the job's failure line carries (DATA-009: numbers only).
 * Collaborators: ./AuditRetentionJob.ts (runs it every hour),
 *   apps/server/prisma/migrations/20261129120000_audit_retention/migration.sql (the function),
 *   apps/server/prisma/roles/02-grants.sql (the grant), ../../infra/prismaClient.ts.
 * Tests: apps/server/test/privacy/auditRetention/auditRetention.test.ts,
 *   apps/server/test/privacy/auditRetention/auditRetentionJob.int.test.ts,
 *   apps/server/test/db/auditRetentionGrant.int.test.ts
 */
import type { Database } from '../../infra/prismaClient.js';

/** The most rows the function deletes from one table in one call; the migration's `LIMIT`. */
export const AUDIT_RETENTION_BATCH = 5000;
/** The most calls in one run; the next run goes on. */
export const AUDIT_RETENTION_MAX_CALLS = 20;
/** The audit action a run that deleted rows writes (DATA-007). */
export const AUDIT_RETENTION_ACTION = 'audit.retention';
/** The target type of that audit row. */
export const AUDIT_RETENTION_TARGET_TYPE = 'AuditLog';

/** What the run needs of the database: the raw query for the function and the audit table for its own row. */
export type AuditRetentionDatabase = Pick<Database, '$queryRaw' | 'auditEvent'>;

/** How many rows of each audit table a run deleted, and how many calls it made. */
export interface AuditRetentionCounts {
  readonly auditEvents: number;
  readonly authAuditEvents: number;
  readonly libraryAuditEvents: number;
  readonly calls: number;
}

/** One call's counts, as the function returns them. */
interface BatchRow {
  readonly auditEvents: number;
  readonly authAuditEvents: number;
  readonly libraryAuditEvents: number;
}

/** Calls the function once. */
const deleteOneBatch = async (db: AuditRetentionDatabase): Promise<BatchRow> => {
  const [row] = await db.$queryRaw<BatchRow[]>`
    SELECT audit_events AS "auditEvents", auth_audit_events AS "authAuditEvents",
      library_audit_events AS "libraryAuditEvents"
    FROM public.hvli_delete_expired_audit_rows()`;
  return {
    auditEvents: Number(row?.auditEvents ?? 0),
    authAuditEvents: Number(row?.authAuditEvents ?? 0),
    libraryAuditEvents: Number(row?.libraryAuditEvents ?? 0),
  };
};

/**
 * Deletes the audit rows past their 2 years, in batches, and audits the run when it deleted anything.
 * @param db - The database, as the app role.
 * @param now - The run's moment; it names the day in the audit row. The 2-year limit is the database's own clock.
 * @returns The counts per table and the number of calls.
 * @spec DATA-007
 */
export async function deleteExpiredAuditRows(
  db: AuditRetentionDatabase,
  now: Date,
): Promise<AuditRetentionCounts> {
  const total = { auditEvents: 0, authAuditEvents: 0, libraryAuditEvents: 0 };
  let calls = 0;
  let full = true;
  while (full && calls < AUDIT_RETENTION_MAX_CALLS) {
    const batch = await deleteOneBatch(db);
    calls += 1;
    total.auditEvents += batch.auditEvents;
    total.authAuditEvents += batch.authAuditEvents;
    total.libraryAuditEvents += batch.libraryAuditEvents;
    full = Object.values(batch).some((count) => count >= AUDIT_RETENTION_BATCH);
  }
  if (total.auditEvents + total.authAuditEvents + total.libraryAuditEvents > 0)
    await recordRun(db, now, total);
  return { ...total, calls };
}

/** Writes the run's `audit.retention` row; when it cannot, fails with the counts of the rows already gone. */
async function recordRun(db: AuditRetentionDatabase, now: Date, total: BatchRow): Promise<void> {
  try {
    await db.auditEvent.create({
      data: {
        actorUserId: null,
        action: AUDIT_RETENTION_ACTION,
        targetType: AUDIT_RETENTION_TARGET_TYPE,
        targetId: now.toISOString().slice(0, 10),
        details: { ...total },
      },
    });
  } catch (cause) {
    const counts = `auditEvents ${total.auditEvents}, authAuditEvents ${total.authAuditEvents}, libraryAuditEvents ${total.libraryAuditEvents}`;
    throw new Error(`audit rows deleted, but their audit.retention row was not written: ${counts}`, {
      cause,
    });
  }
}
