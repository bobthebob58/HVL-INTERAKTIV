/**
 * Integration tests, on Lumi's own installer, of a seed folder whose packages need each other's libraries, and of a
 * library folder that a cut-off install left half made: `npm run seed:libraries` installs everything in one run, or
 * nothing at all.
 *
 * Spec: H5P-003, H5P-004, H5P-011
 */
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { afterAll, beforeEach, afterEach, expect, it } from 'vitest';
import { PrismaLibraryAuditSink } from '../../../src/h5p/libraries/LibraryAuditSink.js';
import { LibraryInstaller } from '../../../src/h5p/libraries/LibraryInstaller.js';
import { SeedFolderError } from '../../../src/h5p/libraries/SeedFolderError.js';
import { seedLibraries, SHA256SUMS_FILE } from '../../../src/h5p/libraries/seedLibraries.js';
import { sha256File } from '../../../src/h5p/libraries/sha256Sums.js';
import { buildH5pPackage, removeBuiltPackages } from '../../support/h5pPackageBuilder.js';
import { openHttpTestbed, type HttpTestbed } from '../../support/httpTestbed.js';
import { describeWithServices } from '../../support/services.js';
import type { SyntheticLibrary } from '../../support/syntheticLibraries.js';

const SERVER_DIR = fileURLToPath(new URL('../../../', import.meta.url));
const folders: string[] = [];
const tempFolder = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'hvli-seed-order-'));
  folders.push(dir);
  return dir;
};
const LATER: SyntheticLibrary = { machineName: 'H5P.OrderLater' };
const EARLIER: SyntheticLibrary = {
  machineName: 'H5P.OrderEarlier',
  preloadedDependencies: [{ machineName: 'H5P.OrderLater', majorVersion: 1, minorVersion: 0 }],
};

describeWithServices('the order of a seed folder', () => {
  let tb: HttpTestbed;
  let installer: LibraryInstaller;
  let hashes: string[] = [];
  beforeEach(async () => {
    tb = await openHttpTestbed([]);
    const { packageImporter, libraryManager } = tb.runtime.editor;
    installer = new LibraryInstaller(packageImporter, new PrismaLibraryAuditSink(tb.db), libraryManager);
  }, 60_000);
  afterEach(async () => {
    await tb.db.libraryAuditEvent.deleteMany({ where: { sha256: { in: hashes } } });
    hashes = [];
    await tb.close();
  });
  afterAll(() => {
    folders.forEach((dir) => rmSync(dir, { recursive: true, force: true }));
    removeBuiltPackages();
  });

  /** A seed folder with one package per library, named A.h5p, B.h5p, … in this order. */
  const seedFolder = async (...mains: SyntheticLibrary[]): Promise<string> => {
    const dir = tempFolder();
    const lines: string[] = [];
    for (const [i, main] of mains.entries()) {
      const path = await buildH5pPackage({ main }, `${'ABC'[i] ?? ''}.h5p`);
      const hash = await sha256File(path);
      hashes.push(hash);
      lines.push(`${hash}  ${basename(path)}\n`);
      copyFileSync(path, join(dir, basename(path)));
    }
    writeFileSync(join(dir, SHA256SUMS_FILE), lines.join(''));
    return dir;
  };
  const installed = async () =>
    Object.keys(await tb.runtime.editor.libraryManager.listInstalledLibraries()).sort();
  const audits = () => tb.db.libraryAuditEvent.count({ where: { sha256: { in: hashes } } });

  it('[H5P-003] a package that needs a library only a later one carries is installed after it, in one run', async () => {
    // Arrange
    const dir = await seedFolder(EARLIER, LATER);
    // Act
    const [first, second] = [await seedLibraries(dir, installer), await seedLibraries(dir, installer)];
    // Assert
    expect(first).toEqual({ packages: 2, installed: 2, updated: 0 });
    expect(second).toEqual({ packages: 2, installed: 0, updated: 0 });
    expect(await installed()).toEqual(['H5P.OrderEarlier', 'H5P.OrderLater']);
    expect(await audits()).toBe(2);
  });

  it('[H5P-003] a package that needs what nobody has stops the run before the first install and the first audit row', async () => {
    // Arrange: the first package by name could be installed
    const dir = await seedFolder(LATER, {
      machineName: 'H5P.OrderAlone',
      preloadedDependencies: [{ machineName: 'H5P.OrderNowhere', majorVersion: 2, minorVersion: 7 }],
    });
    // Act
    const error: unknown = await seedLibraries(dir, installer).catch((e: unknown) => e);
    // Assert
    expect(error).toBeInstanceOf(SeedFolderError);
    expect((error as Error).message).toContain('B.h5p needs H5P.OrderNowhere 2.7');
    expect(await installed()).toEqual([]);
    expect(await audits()).toBe(0);
  });

  it('[H5P-003] a package that needs an installed library is installed', async () => {
    // Arrange
    await seedLibraries(await seedFolder(LATER), installer);
    // Act
    const summary = await seedLibraries(await seedFolder(EARLIER), installer);
    // Assert
    expect(summary).toEqual({ packages: 1, installed: 1, updated: 0 });
    expect(await installed()).toEqual(['H5P.OrderEarlier', 'H5P.OrderLater']);
  });

  it('[H5P-004] npm run seed:libraries repairs the folder that a cut-off install left without library.json', async () => {
    // Arrange: the folder is there, the library is not
    const libraryDir = tempFolder();
    mkdirSync(join(libraryDir, 'H5P.OrderLater-1.0'));
    const args = ['run', '--silent', 'seed:libraries', '--', await seedFolder(LATER)];
    // Act
    const run = await promisify(execFile)('npm', args, {
      cwd: SERVER_DIR,
      env: { ...process.env, H5P_LIBRARY_DIR: libraryDir },
    }).then(
      ({ stdout }) => ({ code: 0, out: stdout }),
      (error: { code: number; stderr: string }) => ({ code: error.code, out: error.stderr }),
    );
    // Assert
    expect(run.code, run.out).toBe(0);
    expect(run.out).toContain('"installed":1');
    expect(readdirSync(join(libraryDir, 'H5P.OrderLater-1.0')).sort()).toEqual([
      'js',
      'library.json',
      'semantics.json',
    ]);
  }, 90_000);
});
