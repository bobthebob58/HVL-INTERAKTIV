/**
 * Integration tests of the clean-up that deletes the files saves have removed: when, for whom it waits, what a stop
 * halfway leaves, and what it does for a file that a save names again. Its counts, its log and its stop:
 * ./removedFileCleanupRun.int.test.ts.
 *
 * Spec: H5P-004, H5P-006
 */
import type { Logger } from 'pino';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { RedisContentWriteLock } from '../../../src/content/ContentWriteLock.js';
import {
  removedFileCleanupJob,
  REMOVED_FILE_LEASE_KEY,
} from '../../../src/h5p/jobs/RemovedFileCleanupJob.js';
import {
  deletionOf,
  fileRowsOf,
  HOUR,
  objectKeysOf,
  ownFilesOnly,
  runCleanUp,
  withRemovedPicture,
} from '../../support/removedFiles.js';
import { openSaveFaultBench, type SaveFaultBench } from '../../support/saveFaultBench.js';
import { describeWithServices } from '../../support/services.js';
import { pictureAt, shownPictures } from '../../support/shownPictures.js';

describeWithServices('[H5P-004] the clean-up of removed files', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  afterEach(() => {
    vi.restoreAllMocks();
  });
  afterAll(() => bench?.close());
  /** How many rows and how many objects the activity has. */
  const amounts = async (id: string) => [
    (await fileRowsOf(bench, id)).length,
    (await objectKeysOf(bench, id)).length,
  ];

  it('[H5P-004] deletes a file 25 hours after its removal, and not before', async () => {
    // Arrange
    const [young, due] = [
      await withRemovedPicture(bench, 24.9 * HOUR),
      await withRemovedPicture(bench, 25.1 * HOUR),
    ];
    // Act
    const counts = await runCleanUp(bench);
    // Assert
    expect(counts).toEqual({ deleted: 1, busy: 0, failed: 0, kept: 0 });
    expect([await amounts(young.id), await amounts(due.id)]).toEqual([
      [1, 1],
      [0, 0],
    ]);
  });

  it.each([24.9, 26])(
    '[H5P-006] leaves a file that a save names again %s hours after its removal, before the clean-up came',
    async (hours) => {
      // Arrange
      const { id, name, hashes } = await withRemovedPicture(bench, hours * HOUR);
      // Act
      const { status } = await bench.save(pictureAt(name), id);
      await runCleanUp(bench);
      // Assert
      expect([status, await shownPictures(bench, id)]).toEqual([200, hashes]);
      expect(await fileRowsOf(bench, id)).toMatchObject([{ filename: name, removedAt: null }]);
    },
  );

  it('[H5P-006] that stops halfway leaves files no save finds, and the next save or run finishes', async () => {
    // Arrange: the bytes go, and then the database does not answer
    const [saved, other] = [
      await withRemovedPicture(bench, 26 * HOUR),
      await withRemovedPicture(bench, 26 * HOUR),
    ];
    vi.spyOn(bench.tb.db.h5PContentFile, 'deleteMany').mockRejectedValue(new Error('stopped'));
    // Act
    const stopped = await runCleanUp(bench);
    vi.restoreAllMocks();
    const halfway = [await amounts(saved.id), await amounts(other.id)];
    const { status } = await bench.save(pictureAt(saved.name), saved.id);
    const afterSave = [await amounts(saved.id), await amounts(other.id)];
    const again = await runCleanUp(bench);
    // Assert
    const [none, rowOnly] = [
      [0, 0],
      [1, 0],
    ];
    expect([stopped.failed, status, again.failed]).toEqual([2, 200, 0]);
    expect([halfway, afterSave]).toEqual([
      [rowOnly, rowOnly],
      [none, rowOnly],
    ]);
    expect(await amounts(other.id)).toEqual(none);
  });

  it('[H5P-006] waits for work that holds the activity, and reads the files after it', async () => {
    // Arrange: a server that does not know the marks stores a version that names the file, and leaves the mark
    const { id, name } = await withRemovedPicture(bench, 26 * HOUR);
    const { h5PContent } = bench.tb.db;
    let release = (): void => undefined;
    const waiting = new Promise<void>((resolve) => (release = resolve));
    const lock = new RedisContentWriteLock(bench.redis);
    const deleteRemovedFiles = vi.fn(deletionOf(bench));
    // Act
    const holding = lock.hold(id, async () => {
      await waiting;
      await h5PContent.update({ where: { id }, data: { params: pictureAt(name) } });
    });
    const run = runCleanUp(bench, { deleteRemovedFiles });
    await new Promise((resolve) => setTimeout(resolve, 200));
    const whileHeld = deleteRemovedFiles.mock.calls.filter(([contentId]) => contentId === id).length;
    release();
    await holding;
    // Assert
    expect(await run).toMatchObject({ kept: 1, failed: 0 });
    expect(whileHeld).toBe(0);
    expect(await fileRowsOf(bench, id)).toMatchObject([{ filename: name, removedAt: null }]);
    expect(await objectKeysOf(bench, id)).toHaveLength(1);
  });

  it('[H5P-006] at the moment of a save leaves the file whole or takes all of it', async () => {
    for (let time = 0; time < 12; time += 1) {
      // Arrange
      const { id, name } = await withRemovedPicture(bench, 26 * HOUR);
      const pause = () => new Promise((resolve) => setTimeout(resolve, time * 3));
      // Act
      const [{ status }, { failed }] = await Promise.all([
        bench.save(pictureAt(name), id),
        pause().then(() => runCleanUp(bench)),
      ]);
      // Assert
      const [[rows, objects], shown] = [await amounts(id), await shownPictures(bench, id)];
      expect([status, failed, objects]).toEqual([200, 0, rows]);
      expect(shown).toHaveLength(rows ?? -1);
    }
  });

  it('[H5P-004] goes on after an activity that fails, and says which one and why', async () => {
    // Arrange: the longest removed comes first
    const [failing, next] = [
      await withRemovedPicture(bench, 40 * HOUR),
      await withRemovedPicture(bench, 26 * HOUR),
    ];
    const [error, works, logged] = [new Error('no answer'), deletionOf(bench), vi.fn()];
    // Act
    const counts = await runCleanUp(bench, {
      deleteRemovedFiles: async (id, ...rest) => {
        if (id === failing.id) throw error;
        return works(id, ...rest);
      },
      logger: { error: logged },
    });
    // Assert
    expect(counts).toMatchObject({ failed: 1 });
    expect([await amounts(failing.id), await amounts(next.id)]).toEqual([
      [1, 1],
      [0, 0],
    ]);
    expect(logged).toHaveBeenCalledExactlyOnceWith(
      { job: 'removed-file-cleanup', contentId: failing.id, err: error },
      expect.any(String),
    );
  });

  it('[H5P-004] runs on one server in each hour', async () => {
    // Arrange
    const { id } = await withRemovedPicture(bench, 26 * HOUR);
    await bench.redis.del(REMOVED_FILE_LEASE_KEY);
    const logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger;
    const deps = {
      db: ownFilesOnly(bench),
      redis: bench.redis,
      logger,
      deleteRemovedFiles: deletionOf(bench),
    };
    const [one, other] = [removedFileCleanupJob(deps), removedFileCleanupJob(deps)];
    // Act
    const outcomes = [await one.runOnce(), await other.runOnce()];
    await bench.redis.del(REMOVED_FILE_LEASE_KEY);
    // Assert
    expect(outcomes).toEqual(['ran', 'skipped']);
    expect(await amounts(id)).toEqual([0, 0]);
  });
});
