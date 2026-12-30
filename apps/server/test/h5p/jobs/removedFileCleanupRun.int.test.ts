/**
 * Integration tests of one run of the clean-up of removed files, and of the job around it: what it counts and logs when
 * activities are busy or a service does not answer, that it ends when the server stops, that it asks for the activity's
 * lock once more before it deletes, and that it is among the jobs the server starts.
 *
 * Spec: H5P-004, H5P-006
 */
import type { Logger } from 'pino';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { RedisContentWriteLock } from '../../../src/content/ContentWriteLock.js';
import { authError } from '../../../src/http/authErrors.js';
import {
  removedFileCleanupJob,
  REMOVED_FILE_FIRST_RUN_MS,
  REMOVED_FILE_LEASE_KEY,
} from '../../../src/h5p/jobs/RemovedFileCleanupJob.js';
import type { LeasedIntervalJobOptions } from '../../../src/jobs/LeasedIntervalJob.js';
import {
  deletionOf,
  fileRowsOf,
  HOUR,
  ownFilesOnly,
  runCleanUp,
  withRemovedPicture,
} from '../../support/removedFiles.js';
import { openSaveFaultBench, type SaveFaultBench } from '../../support/saveFaultBench.js';
import { describeWithServices } from '../../support/services.js';

describeWithServices('[H5P-004] a run of the clean-up of removed files', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  afterAll(() => bench?.close());
  /** Two activities, each with a file whose time is over; the first is the first in the run. */
  const two = async () => [
    await withRemovedPicture(bench, 40 * HOUR),
    await withRemovedPicture(bench, 26 * HOUR),
  ];

  it('[H5P-004] writes one error line for each kind of failure, and counts every activity that failed', async () => {
    // Arrange: the storage does not answer
    const [first] = await two();
    const silent = Object.assign(new Error('no answer'), { code: 'ECONNREFUSED' });
    const logged = vi.fn();
    // Act
    const counts = await runCleanUp(bench, {
      deleteRemovedFiles: () => Promise.reject(silent),
      logger: { error: logged },
    });
    // Assert
    expect(counts).toEqual({ deleted: 0, kept: 0, busy: 0, failed: 2 });
    expect(logged).toHaveBeenCalledExactlyOnceWith(
      { job: 'removed-file-cleanup', contentId: first?.id, err: silent },
      expect.any(String),
    );
    await runCleanUp(bench);
  });

  it('[H5P-004] passes an activity that a save holds, without an error line, and takes it at the next run', async () => {
    // Arrange: the lock waits 100 ms and not 30 seconds
    const [held] = await two();
    const writeLock = new RedisContentWriteLock(bench.redis, { leaseMs: 60_000, waitMs: 100, pollMs: 10 });
    const logged = vi.fn();
    // Act
    const counts = await writeLock.hold(held?.id ?? '', () =>
      runCleanUp(bench, { writeLock, logger: { error: logged } }),
    );
    const next = await runCleanUp(bench);
    // Assert
    expect(counts).toEqual({ deleted: 1, kept: 0, busy: 1, failed: 0 });
    expect(logged).not.toHaveBeenCalled();
    expect(next).toEqual({ deleted: 1, kept: 0, busy: 0, failed: 0 });
  });

  it.each([
    ['ends well', undefined, 1],
    ['fails, because the clients are closed', new Error('The client is closed'), 0],
  ])(
    '[H5P-004] ends when the server stops, without an error line, also when the activity it is at %s',
    async (_how, error, deleted) => {
      // Arrange: the server stops while the run is at the first activity
      await two();
      await bench.redis.del(REMOVED_FILE_LEASE_KEY);
      const deletion = deletionOf(bench);
      const deleteRemovedFiles = vi.fn<typeof deletion>(async (...args) => {
        job.stop();
        if (error) throw error;
        return deletion(...args);
      });
      const logged = { info: vi.fn(), error: vi.fn() };
      const job = removedFileCleanupJob({
        db: ownFilesOnly(bench),
        redis: bench.redis,
        deleteRemovedFiles,
        logger: logged as unknown as Logger,
      });
      // Act
      await job.runOnce();
      await bench.redis.del(REMOVED_FILE_LEASE_KEY);
      const next = await runCleanUp(bench);
      // Assert: the rest is left for the next run
      expect([deleteRemovedFiles.mock.calls.length, logged.error.mock.calls.length]).toEqual([1, 0]);
      expect(logged.info).toHaveBeenCalledExactlyOnceWith(
        { job: 'removed-file-cleanup', deleted, kept: 0, busy: 0, failed: 0 },
        expect.any(String),
      );
      expect(next).toMatchObject({ deleted: 2 - deleted });
    },
  );

  it('[H5P-006] deletes nothing of an activity whose lock it has lost', async () => {
    // Arrange: another server has taken the lock when the deletion asks for it once more
    const { id } = await withRemovedPicture(bench, 26 * HOUR);
    const before = await bench.everythingOf(id);
    const confirm = () => Promise.reject(authError('hvl:content-changed'));
    // Act
    const counts = await runCleanUp(bench, {
      writeLock: { hold: async (_id, work) => work({ confirm }) },
      deleteRemovedFiles: deletionOf(bench),
    });
    // Assert
    expect(counts).toEqual({ deleted: 0, kept: 0, busy: 1, failed: 0 });
    expect(await bench.everythingOf(id)).toEqual(before);
    await runCleanUp(bench);
    expect(await fileRowsOf(bench, id)).toEqual([]);
  });

  it('[H5P-004] is one of the jobs the server starts, and comes ten minutes after the start', async () => {
    // Arrange: another server holds every lease, so no work is done
    const asked: string[] = [];
    const { jobs } = bench.tb.runtime;
    // WHY: the client is private to the jobs, which share the server's one.
    const [{ redis }] = jobs.map((job) => job['job']) as [LeasedIntervalJobOptions];
    vi.spyOn(redis, 'set').mockImplementation(((key: string) => {
      asked.push(key);
      return Promise.resolve(null);
    }) as never);
    vi.useFakeTimers();
    // Act
    for (const job of jobs) job.start();
    await vi.advanceTimersByTimeAsync(REMOVED_FILE_FIRST_RUN_MS - 1);
    const early = asked.includes(REMOVED_FILE_LEASE_KEY);
    await vi.advanceTimersByTimeAsync(1);
    for (const job of jobs) job.stop();
    // Assert
    expect([early, asked.includes(REMOVED_FILE_LEASE_KEY)]).toEqual([false, true]);
  });
});
