/**
 * Integration test for the library-install lock where Lumi uses it: an admin's package import over HTTP, while
 * another server node holds the lock of a library in the package. The import is refused, nothing of the library is
 * installed, and the same import succeeds once the lock is free; the limit Lumi passes for the work is ten minutes.
 * Which error Lumi makes of the lock's refusal is held by ./leaseLockLumiWords.int.test.ts.
 *
 * Spec: H5P-004
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { INSTALL_LOCK_WAIT_MS } from '../../../src/h5p/H5pConfigFactory.js';
import { connectRedis, type Redis } from '../../../src/infra/redisClient.js';
import { buildH5pPackage, removeBuiltPackages } from '../../support/h5pPackageBuilder.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../../support/httpTestbed.js';
import { pausePoint } from '../../support/pausePoints.js';
import { requestAs } from '../../support/requestAs.js';
import { describeWithServices, serviceEnv } from '../../support/services.js';
import { MULTI_CHOICE } from '../../support/tenTypeLibraries.js';
import { lockProviderOn } from '../support/recordingRedis.js';

const NEW_LIBRARY = { machineName: 'H5P.LockProbe', majorVersion: 1, minorVersion: 0 };
const LONG = { timeout: 20_000, maxOccupationTime: 20_000 };

describeWithServices('[H5P-004] a library install while another node holds its lock', () => {
  let tb: HttpTestbed;
  let admin: TestActor;
  let otherNode: Redis;

  beforeAll(async () => {
    tb = await openHttpTestbed();
    admin = await tb.actor('admin');
    otherNode = await connectRedis(serviceEnv().REDIS_URL);
  }, 60_000);

  afterAll(async () => {
    removeBuiltPackages();
    await otherNode.quit();
    await tb.close();
  });

  it('[H5P-004] an install is given ten minutes, and a wait of twenty seconds', () => {
    expect(tb.runtime.config.installLibraryLockMaxOccupationTime).toBe(600_000);
    expect(tb.runtime.config.installLibraryLockTimeout).toBe(20_000);
  });

  it('[H5P-004] an admin import is refused while another node installs the same library, and succeeds afterwards', async () => {
    // Arrange: a package with a library that is not installed, whose lock another node holds
    const path = await buildH5pPackage({
      main: MULTI_CHOICE,
      libraries: [{ machineName: NEW_LIBRARY.machineName, minorVersion: 0, semantics: [] }],
      params: { question: 'Låst?', answers: ['Ja'] },
    });
    const importIt = () =>
      requestAs(tb.app, admin, 'post', '/h5p/ajax?action=library-upload').attach('h5p', path);
    const installed = () => tb.runtime.editor.libraryManager.libraryStorage.isInstalled(NEW_LIBRARY);
    const gate = pausePoint();
    const held = lockProviderOn(otherNode).acquire(
      'install-from-directory:H5P.LockProbe-1.0',
      gate.wait,
      LONG,
    );
    await gate.hasReached;
    tb.runtime.config.installLibraryLockTimeout = 300;
    // Act: the import waits 0.3 s for the lock; the setting is put back for the import that must succeed
    const refused = await importIt();
    tb.runtime.config.installLibraryLockTimeout = INSTALL_LOCK_WAIT_MS;
    // Assert: the server's answer to an error of Lumi's, and nothing installed
    expect(refused.status, JSON.stringify(refused.body)).toBe(500);
    expect(await installed()).toBe(false);
    // Act: the other node ends
    gate.release();
    await held;
    const accepted = await importIt();
    // Assert
    expect(accepted.status, JSON.stringify(accepted.body)).toBe(200);
    expect(await installed()).toBe(true);
  });
});
