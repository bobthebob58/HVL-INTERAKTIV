/**
 * Unit test of what a leased job's stop tells a run that is going on, so that long work can end before the server closes
 * its clients.
 *
 * Spec: H5P-004
 */
import type { Logger } from 'pino';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LeasedIntervalJob } from '../../src/jobs/LeasedIntervalJob.js';

describe('[H5P-004] the stop of a leased job', () => {
  afterEach(() => vi.useRealTimers());

  it('[H5P-004] stop tells a run that is going on, and a job that is started again runs as before', async () => {
    // Arrange
    vi.useFakeTimers();
    const signals: AbortSignal[] = [];
    const job = new LeasedIntervalJob({
      name: 'test-job',
      label: 'test job',
      leaseKey: 'hvli:test:stop',
      intervalMs: 1000,
      redis: { set: async () => 'OK' } as never,
      run: async (_now, stopped) => void signals.push(stopped),
      logger: { info: vi.fn(), error: vi.fn() } as unknown as Logger,
    });
    job.start();
    await vi.advanceTimersByTimeAsync(1000);
    // Act
    const before = signals[0]?.aborted;
    job.stop();
    job.start();
    await vi.advanceTimersByTimeAsync(1000);
    job.stop();
    job.start();
    // Assert
    expect([before, signals.length, signals[0]?.aborted, signals[1]?.aborted]).toEqual([
      false,
      2,
      true,
      true,
    ]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(signals[2]?.aborted).toBe(false);
    job.stop();
  });
});
