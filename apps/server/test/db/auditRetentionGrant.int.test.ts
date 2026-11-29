/**
 * Integration tests of the two-year deletion of audit rows under D-109's database roles (D-157): a throwaway database
 * gets the three roles, the app role runs the one function that deletes audit rows past their 2 years, and nothing
 * else changes for it. It needs a PostgreSQL that may create roles, as GitHub's has.
 *
 * Spec: DATA-007, DATA-010
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { openRoleDatabase, REFUSED, sqlStateOf, type RoleDatabase } from '../support/roleDatabase.js';
import { describeWithServices } from '../support/services.js';

const FUNCTION = 'public.hvli_delete_expired_audit_rows()';
const DAY = 24 * 60 * 60 * 1000;
const twoYearsAgo = (days: number): Date => {
  const moment = new Date();
  moment.setUTCFullYear(moment.getUTCFullYear() - 2);
  return new Date(moment.getTime() + days * DAY);
};

describeWithServices('[DATA-007] the deletion of audit rows under the database roles', () => {
  let rdb: RoleDatabase;
  beforeAll(async () => {
    rdb = await openRoleDatabase();
  }, 120_000);
  afterAll(() => rdb?.close());

  it('[DATA-007] the app role runs the function, which takes only the rows past 2 years', async () => {
    // Arrange
    await rdb.app.auditEvent.createMany({
      data: [
        { at: twoYearsAgo(-2), action: 'test.over', targetType: 'Test', targetId: '1' },
        { at: twoYearsAgo(2), action: 'test.under', targetType: 'Test', targetId: '1' },
      ],
    });
    await rdb.app.authAuditEvent.create({ data: { at: twoYearsAgo(-2), event: 'test.over' } });
    // Act
    const counts = await rdb.app.$queryRaw<Record<string, number>[]>`
      SELECT * FROM public.hvli_delete_expired_audit_rows()`;
    // Assert
    expect(counts).toEqual([{ audit_events: 1, auth_audit_events: 1, library_audit_events: 0 }]);
    expect(await rdb.app.auditEvent.findMany({ select: { action: true } })).toEqual([
      { action: 'test.under' },
    ]);
    expect(await sqlStateOf(rdb.app.auditEvent.deleteMany({}))).toBe(REFUSED);
  });

  it('[DATA-010] the function runs as the migration role on a fixed path and takes no input', async () => {
    // Act
    const [row] = await rdb.admin.$queryRaw<Record<string, unknown>[]>`
      SELECT p.proowner::regrole::text AS owner, p.prosecdef AS definer, p.pronargs AS inputs,
        p.proconfig AS config FROM pg_proc p WHERE p.oid = ${FUNCTION}::regprocedure`;
    // Assert
    expect(row).toEqual({
      owner: 'hvli_migrator',
      definer: true,
      inputs: 0,
      config: ['search_path=pg_catalog, pg_temp'],
    });
  });

  it('[DATA-010] only the app role may run it; PUBLIC and the analytics role may not', async () => {
    // Act
    const [rights] = await rdb.admin.$queryRaw<Record<string, boolean>[]>`
      SELECT has_function_privilege('hvli_app', ${FUNCTION}, 'EXECUTE') AS app,
        has_function_privilege('hvli_analytics', ${FUNCTION}, 'EXECUTE') AS analytics,
        EXISTS (SELECT 1 FROM pg_proc p, aclexplode(p.proacl) a
          WHERE p.oid = ${FUNCTION}::regprocedure AND a.grantee = 0) AS public`;
    // Assert
    expect(rights).toEqual({ app: true, analytics: false, public: false });
    // WHY: analytics is refused here already for want of USAGE on `public`; the privilege check above is the one that
    // would see an EXECUTE grant to it.
    expect(await sqlStateOf(rdb.analytics.$queryRawUnsafe(`SELECT * FROM ${FUNCTION}`))).toBe(REFUSED);
  });

  it('[DATA-010] the app role cannot replace the function or drop it', async () => {
    // Act
    const replace = `CREATE OR REPLACE FUNCTION ${FUNCTION} RETURNS TABLE (audit_events integer,
      auth_audit_events integer, library_audit_events integer) LANGUAGE sql AS 'SELECT 0, 0, 0'`;
    const states = [
      await sqlStateOf(rdb.app.$executeRawUnsafe(replace)),
      await sqlStateOf(rdb.app.$executeRawUnsafe(`DROP FUNCTION ${FUNCTION}`)),
    ];
    // Assert
    expect(states).toEqual([REFUSED, REFUSED]);
  });
});
