/**
 * Integration tests for the two words the library-install lock refuses with, where Lumi reads them: its
 * LibraryManager compares the lock's error message with exactly `timeout` and `occupation-time-exceeded` and makes
 * its own two errors of them. Run through the engine as the server builds it, so they also hold that the engine's
 * limits reach the lock and that the lock reports through the server's logger.
 *
 * Spec: H5P-004
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { INSTALL_LOCK_MAX_HOLD_MS, INSTALL_LOCK_WAIT_MS } from '../../../src/h5p/H5pConfigFactory.js';
import { H5P_LOCK_PREFIX } from '../../../src/h5p/storage/RedisLeaseLock.js';
import { until } from '../../infra/support/redisRelay.js';
import { openAppTestbed, type AppTestbed } from '../../support/appTestbed.js';
import { pausePoint } from '../../support/pausePoints.js';
import { describeWithServices } from '../../support/services.js';
import { lockProviderOn } from '../support/recordingRedis.js';

const LIBRARY = { machineName: 'H5P.LockWord', majorVersion: 1, minorVersion: 0 };
const OUTER = 'install-from-directory:H5P.LockWord-1.0';
const INNER = 'install-library:H5P.LockWord-1.0';

describeWithServices("[H5P-004] the lock's two refusals as Lumi's installer reads them", () => {
  let tb: AppTestbed;
  let directory: string;
  const install = (): Promise<unknown> =>
    tb.runtime.editor.libraryManager.installFromDirectory(directory).catch((error: unknown) => error);
  const installed = (): Promise<boolean> =>
    tb.runtime.editor.libraryManager.libraryStorage.isInstalled(LIBRARY);
  const lockLines = (): { level: string; msg: string; lock: string }[] =>
    tb.logs
      .filter((line) => line.includes('library lock:'))
      .map((line) => JSON.parse(line) as { level: string; msg: string; lock: string });

  beforeAll(async () => {
    tb = await openAppTestbed();
    directory = mkdtempSync(join(tmpdir(), 'hvli-lock-word-'));
    const metadata = { ...LIBRARY, title: 'Lock word', patchVersion: 0, runnable: 0 };
    writeFileSync(
      join(directory, 'library.json'),
      JSON.stringify({ ...metadata, preloadedJs: [{ path: 'a.js' }] }),
    );
    writeFileSync(join(directory, 'a.js'), '// nothing\n');
  }, 60_000);

  afterEach(() => {
    vi.restoreAllMocks();
    tb.runtime.config.installLibraryLockTimeout = INSTALL_LOCK_WAIT_MS;
    tb.runtime.config.installLibraryLockMaxOccupationTime = INSTALL_LOCK_MAX_HOLD_MS;
  });

  afterAll(async () => {
    rmSync(directory, { recursive: true, force: true });
    await tb.close();
  });

  it('[H5P-004] a wait that runs out is Lumi’s «install-library-lock-timeout», and nothing is installed', async () => {
    // Arrange: another caller holds the lock Lumi takes first; the engine waits 0.3 s for it
    const gate = pausePoint();
    const limits = { timeout: 20_000, maxOccupationTime: 20_000 };
    const held = lockProviderOn(tb.redis).acquire(OUTER, gate.wait, limits);
    await gate.hasReached;
    tb.runtime.config.installLibraryLockTimeout = 300;
    // Act
    const refusal = await install().finally(gate.release);
    await held;
    // Assert
    expect(refusal).toMatchObject({ errorId: 'server:install-library-lock-timeout', httpStatusCode: 500 });
    expect(await installed()).toBe(false);
  });

  it('[H5P-004] work that passes its limit is Lumi’s «install-library-lock-max-time-exceeded», logged by the server', async () => {
    // Arrange: the install stops at a gate inside both of Lumi's locks, and may take 0.3 s
    const storage = tb.runtime.editor.libraryManager.libraryStorage;
    const add = storage.addLibrary.bind(storage);
    const gate = pausePoint();
    vi.spyOn(storage, 'addLibrary').mockImplementation(
      async (...library) => (await gate.wait(), add(...library)),
    );
    tb.runtime.config.installLibraryLockMaxOccupationTime = 300;
    // Act: the limit stays 0.3 s until both locks have passed it, in whichever order their timers run
    const refusal = await install();
    let innerKeyWhileTheCopyRuns: number | undefined;
    try {
      await until(() => lockLines().filter((line) => line.level === 'error').length === 2);
      innerKeyWhileTheCopyRuns = await tb.redis.exists(H5P_LOCK_PREFIX + INNER);
    } finally {
      gate.release();
    }
    // Assert: Lumi's error; an error line for each of the two locks; the key of the lock whose work still runs is
    // not deleted
    expect(refusal).toMatchObject({ errorId: 'server:install-library-lock-max-time-exceeded' });
    expect(
      lockLines()
        .filter((line) => line.level === 'error')
        .map((line) => line.lock)
        .sort(),
    ).toEqual([OUTER, INNER]);
    expect(innerKeyWhileTheCopyRuns).toBe(1);
    // Assert: the work goes on to its end and both keys are given back, well inside the ten seconds after which
    // they would have run out; only then is the library looked for, because Lumi remembers the answer
    await vi.waitFor(
      async () => expect(await tb.redis.exists([H5P_LOCK_PREFIX + OUTER, H5P_LOCK_PREFIX + INNER])).toBe(0),
      { timeout: 5_000 },
    );
    expect(await installed()).toBe(true);
  });
});
