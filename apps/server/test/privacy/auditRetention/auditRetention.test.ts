/**
 * Unit tests of the two-year deletion of audit rows (D-157): how often the database function is called, what the run
 * reports, and the one audit row it writes. The function's fixed rules are read from its migration, so the batch
 * size here and there cannot drift apart.
 *
 * Spec: DATA-007
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  AUDIT_RETENTION_ACTION,
  AUDIT_RETENTION_BATCH,
  AUDIT_RETENTION_MAX_CALLS,
  AUDIT_RETENTION_TARGET_TYPE,
  deleteExpiredAuditRows,
  type AuditRetentionDatabase,
} from '../../../src/privacy/auditRetention/auditRetention.js';

type Batch = readonly [number, number, number];
const NOW = new Date('2028-09-01T00:30:00Z');

/** A database whose function answers with the given batches, then with nothing. */
const fakeDatabase = (batches: readonly Batch[]) => {
  const queue = [...batches];
  const queryRaw = vi.fn(async () => {
    const [auditEvents, authAuditEvents, libraryAuditEvents] = queue.shift() ?? [0, 0, 0];
    return [{ auditEvents, authAuditEvents, libraryAuditEvents }];
  });
  const create = vi.fn(async () => ({}));
  const db = { $queryRaw: queryRaw, auditEvent: { create } } as unknown as AuditRetentionDatabase;
  return { db, queryRaw, create };
};

const MIGRATIONS = new URL('../../../prisma/migrations/', import.meta.url);
const migrationSql = (): string => {
  const folder = readdirSync(MIGRATIONS).find((name) => name.endsWith('_audit_retention'));
  return folder ? readFileSync(new URL(`${folder}/migration.sql`, MIGRATIONS), 'utf8') : '';
};

describe('[DATA-007] deleting audit rows past their 2 years', () => {
  it('[DATA-007] one short batch is one call, and the run leaves one audit row with the counts only', async () => {
    // Arrange
    const { db, queryRaw, create } = fakeDatabase([[2, 7, 1]]);
    // Act
    const counts = await deleteExpiredAuditRows(db, NOW);
    // Assert
    expect(counts).toEqual({ auditEvents: 2, authAuditEvents: 7, libraryAuditEvents: 1, calls: 1 });
    expect(queryRaw).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith({
      data: {
        actorUserId: null,
        action: AUDIT_RETENTION_ACTION,
        targetType: AUDIT_RETENTION_TARGET_TYPE,
        targetId: '2028-09-01',
        details: { auditEvents: 2, authAuditEvents: 7, libraryAuditEvents: 1 },
      },
    });
  });

  it('[DATA-007] a full batch of any table is followed by another call, until every table comes back short', async () => {
    // Arrange
    const full = AUDIT_RETENTION_BATCH;
    const { db, queryRaw } = fakeDatabase([
      [full, 0, 0],
      [3, full, 0],
      [0, 4, 0],
    ]);
    // Act
    const counts = await deleteExpiredAuditRows(db, NOW);
    // Assert
    expect(queryRaw).toHaveBeenCalledTimes(3);
    expect(counts).toEqual({
      auditEvents: full + 3,
      authAuditEvents: full + 4,
      libraryAuditEvents: 0,
      calls: 3,
    });
  });

  it('[DATA-007] one run makes at most 20 calls; the next run goes on', async () => {
    // Arrange
    const full = AUDIT_RETENTION_BATCH;
    const { db, queryRaw } = fakeDatabase(Array.from({ length: 30 }, (): Batch => [0, 0, full]));
    // Act
    const counts = await deleteExpiredAuditRows(db, NOW);
    // Assert
    expect(AUDIT_RETENTION_MAX_CALLS).toBe(20);
    expect(queryRaw).toHaveBeenCalledTimes(AUDIT_RETENTION_MAX_CALLS);
    expect(counts.libraryAuditEvents).toBe(full * AUDIT_RETENTION_MAX_CALLS);
  });

  it('[DATA-007] a run that deleted nothing writes no audit row', async () => {
    // Arrange
    const { db, create } = fakeDatabase([]);
    // Act
    const counts = await deleteExpiredAuditRows(db, NOW);
    // Assert
    expect(counts).toEqual({ auditEvents: 0, authAuditEvents: 0, libraryAuditEvents: 0, calls: 1 });
    expect(create).not.toHaveBeenCalled();
  });

  it('[DATA-007] the function takes no input, runs as its owner on a fixed path and keeps 2 years by the database clock', () => {
    // Act
    const sql = migrationSql().replace(/\s+/g, ' ');
    // Assert
    expect(sql).toContain('CREATE FUNCTION public.hvli_delete_expired_audit_rows()');
    expect(sql).toContain('SECURITY DEFINER');
    expect(sql).toContain('SET search_path = pg_catalog, pg_temp');
    expect(sql).toContain("(now() AT TIME ZONE 'UTC') - interval '2 years'");
    expect(sql).toContain('REVOKE ALL ON FUNCTION public.hvli_delete_expired_audit_rows() FROM PUBLIC');
    for (const table of ['AuditEvent', 'AuthAuditEvent', 'LibraryAuditEvent']) {
      expect(sql).toContain(`DELETE FROM public."${table}"`);
    }
    expect(sql.match(/LIMIT (\d+)/g)).toEqual(Array(3).fill(`LIMIT ${AUDIT_RETENTION_BATCH}`));
  });
});
