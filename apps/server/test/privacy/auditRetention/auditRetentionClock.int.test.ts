/**
 * Integration tests of where the two-year limit of the audit-row deletion falls (D-157): on PostgreSQL, a row a minute
 * past the limit goes and a row a minute short of it stays, whatever time zone the calling session is set to, since
 * the function reads the database's clock in UTC and Prisma writes `at` in UTC.
 *
 * Spec: DATA-007
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createPrismaClient } from '../../../src/infra/prismaClient.js';
import { describeWithServices, serviceEnv, uniqueName } from '../../support/services.js';

const MINUTE = 60_000;

describeWithServices('[DATA-007] the two-year limit of the audit-row deletion, on PostgreSQL', () => {
  const db = createPrismaClient(serviceEnv().DATABASE_URL);
  const mark = uniqueName('retention-clock');

  beforeAll(async () => {
    // WHY: rows past 2 years left by an earlier, interrupted run go first, so each call here meets only this file's.
    let left = 1;
    while (left > 0) {
      const [row] = await db.$queryRaw<{ n: number }[]>`
        SELECT audit_events + auth_audit_events + library_audit_events AS n
        FROM public.hvli_delete_expired_audit_rows()`;
      left = Number(row?.n ?? 0);
    }
  });

  afterAll(async () => {
    await db.authAuditEvent.deleteMany({ where: { event: { startsWith: mark } } });
    await db.$disconnect();
  });

  it.each(['Pacific/Kiritimati', 'Pacific/Pago_Pago', 'Europe/Oslo'])(
    '[DATA-007] under the session time zone %s, a minute past 2 years goes and a minute short stays',
    async (zone) => {
      // Arrange: the limit as the database's clock in UTC gives it, and one row a minute to each side
      const [row] = await db.$queryRaw<{ cutoff: Date }[]>`
        SELECT ((now() AT TIME ZONE 'UTC') - interval '2 years') AT TIME ZONE 'UTC' AS cutoff`;
      const at = (offsetMs: number) => new Date((row?.cutoff.getTime() ?? 0) + offsetMs);
      await db.authAuditEvent.createMany({
        data: [
          { at: at(-MINUTE), event: `${mark}.${zone}.past` },
          { at: at(MINUTE), event: `${mark}.${zone}.short` },
        ],
      });
      // Act
      const [counts] = await db.$transaction(async (tx) => {
        await tx.$executeRawUnsafe(`SET LOCAL TIME ZONE '${zone}'`);
        return tx.$queryRaw<{ auth: number }[]>`
          SELECT auth_audit_events AS auth FROM public.hvli_delete_expired_audit_rows()`;
      });
      // Assert
      expect(row?.cutoff).toBeInstanceOf(Date);
      const left = await db.authAuditEvent.findMany({
        where: { event: { startsWith: `${mark}.${zone}.` } },
        select: { event: true },
      });
      expect(Number(counts?.auth)).toBe(1);
      expect(left).toEqual([{ event: `${mark}.${zone}.short` }]);
    },
  );
});
