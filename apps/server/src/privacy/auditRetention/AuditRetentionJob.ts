/**
 * AuditRetentionJob — a few minutes after the start and then every hour, on one server node, deletes the audit rows
 * more than 2 years old.
 *
 * Why: DATA-007 keeps audit rows for 2 years, and nothing deleted them (DPIA input R27). D-157 has a leased job run
 *      the deletion every hour rather than once a day: a timer starts again at every restart, so a daily timer
 *      would never fire on a server that restarts every day.
 * Spec: DATA-007, DATA-009
 * Invariants:
 *   - At most one run per hour cluster-wide (../../jobs/LeasedIntervalJob.ts); a row outlives its 2 years by about an
 *     hour, plus any time the server is down.
 *   - WHY: the first run comes `AUDIT_RETENTION_FIRST_RUN_MS` after `start()`, not a whole interval later, so servers
 *     that restart more often than hourly still run it; the shared lease keeps it to one node. `stop()` cancels it.
 *   - Logs the counts per table and the number of calls only (DATA-009).
 * Collaborators: ./auditRetention.ts, ../../jobs/LeasedIntervalJob.ts, ../../server/main.ts (starts it).
 * Tests: apps/server/test/privacy/auditRetention/auditRetentionJob.int.test.ts,
 *   apps/server/test/privacy/auditRetention/auditRetentionJob.test.ts
 */
import type { Logger } from 'pino';
import type { Redis } from '../../infra/redisClient.js';
import type { JobClock } from '../../jobs/jobClock.js';
import { LeasedIntervalJob } from '../../jobs/LeasedIntervalJob.js';
import { deleteExpiredAuditRows, type AuditRetentionDatabase } from './auditRetention.js';

/** Time between runs: one hour. */
export const AUDIT_RETENTION_INTERVAL_MS = 60 * 60 * 1000;
/** Time from `start()` to the first run: five minutes. */
export const AUDIT_RETENTION_FIRST_RUN_MS = 5 * 60 * 1000;
/** Redis key of the lease. */
export const AUDIT_RETENTION_LEASE_KEY = 'hvli:privacy:audit-retention';

/** Inputs of the job. */
export interface AuditRetentionJobOptions {
  /** The server's Prisma client, as the app role. */
  readonly db: AuditRetentionDatabase;
  /** Redis client that holds the lease. */
  readonly redis: Pick<Redis, 'set'>;
  /** Logger for outcomes and failures. */
  readonly logger: Logger;
  /** The clock; tests pass a fixed one. Defaults to the system clock. */
  readonly clock?: JobClock;
}

/** The hourly, cluster-wide deletion of audit rows past their 2 years. */
export class AuditRetentionJob extends LeasedIntervalJob {
  private firstRun: NodeJS.Timeout | undefined;

  /**
   * @param options - Database, Redis client, logger and an optional clock.
   */
  constructor(options: AuditRetentionJobOptions) {
    super({
      name: 'audit-retention',
      label: 'audit retention',
      leaseKey: AUDIT_RETENTION_LEASE_KEY,
      intervalMs: AUDIT_RETENTION_INTERVAL_MS,
      redis: options.redis,
      logger: options.logger,
      clock: options.clock,
      run: async (now) => ({ ...(await deleteExpiredAuditRows(options.db, now)) }),
    });
  }

  /** Starts the hourly timer and the first run; neither keeps the process alive. Calling it twice changes nothing. */
  override start(): void {
    super.start();
    this.firstRun ??= setTimeout(() => void this.runOnce(), AUDIT_RETENTION_FIRST_RUN_MS).unref();
  }

  /** Stops the timer and a first run that has not come yet. */
  override stop(): void {
    clearTimeout(this.firstRun);
    this.firstRun = undefined;
    super.stop();
  }
}
