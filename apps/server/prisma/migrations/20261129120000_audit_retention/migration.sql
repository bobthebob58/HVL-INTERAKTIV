-- Step 41 (D-157): audit rows are deleted when they are more than 2 years old (DATA-007).
--
-- WHY: the app role may add and read audit rows but never change or delete them (D-109), so a flaw in the app cannot
-- rewrite or erase the trail. This function is the one way rows leave the three audit tables. Its period and its
-- tables are fixed here and it takes no input, so the app, which may run it (apps/server/prisma/roles/02-grants.sql),
-- chooses only when it runs.
--
-- SECURITY: SECURITY DEFINER runs it as its owner, the migration role, which owns the tables. A fixed search_path with
-- pg_temp last, and every table named with its schema, keep a caller from putting its own objects in its way.
-- PRIVACY: the limit is the database's own clock in UTC, as Prisma writes `at`, so a server with a wrong clock cannot
-- move it either. At most 5 000 rows per table per call, oldest first, so one call holds its locks briefly; the
-- server's job calls again while a table comes back full (apps/server/src/privacy/auditRetention/).

CREATE FUNCTION public.hvli_delete_expired_audit_rows()
RETURNS TABLE (audit_events integer, auth_audit_events integer, library_audit_events integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  cutoff timestamp(3) := (now() AT TIME ZONE 'UTC') - interval '2 years';
BEGIN
  DELETE FROM public."AuditEvent" WHERE "id" IN (
    SELECT "id" FROM public."AuditEvent" WHERE "at" < cutoff ORDER BY "at" LIMIT 5000);
  GET DIAGNOSTICS audit_events = ROW_COUNT;
  DELETE FROM public."AuthAuditEvent" WHERE "id" IN (
    SELECT "id" FROM public."AuthAuditEvent" WHERE "at" < cutoff ORDER BY "at" LIMIT 5000);
  GET DIAGNOSTICS auth_audit_events = ROW_COUNT;
  DELETE FROM public."LibraryAuditEvent" WHERE "id" IN (
    SELECT "id" FROM public."LibraryAuditEvent" WHERE "at" < cutoff ORDER BY "at" LIMIT 5000);
  GET DIAGNOSTICS library_audit_events = ROW_COUNT;
  RETURN NEXT;
END;
$$;

-- SECURITY: a new function may be run by everyone (PUBLIC) until this line; 02-grants.sql grants it to the app alone.
REVOKE ALL ON FUNCTION public.hvli_delete_expired_audit_rows() FROM PUBLIC;
