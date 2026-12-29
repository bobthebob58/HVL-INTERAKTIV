/**
 * Unit tests for the library storage: how long and how much the cache holds, that a title Lumi translates for one
 * author never reaches another (D-170), and that an impossible folder name counts as not installed.
 *
 * Spec: H5P-004, H5P-008
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fsImplementations, LibraryManager, LibraryName } from '@lumieducation/h5p-server';
import {
  createLibraryStorage,
  LIBRARY_CACHE_MAX_ENTRIES,
  LIBRARY_CACHE_TTL_SECONDS,
} from '../../src/h5p/storage/libraryStorageFactory.js';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'h5p-libs-'));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
});

const name = new LibraryName('H5P.Any', 1, 2);
/** Writes the one library's library.json with this title, below the storage's folder or another one. */
const install = (title: string, root = dir): void => {
  const folder = join(root, 'H5P.Any-1.2');
  mkdirSync(folder, { recursive: true });
  const library = { title, machineName: 'H5P.Any', majorVersion: 1, minorVersion: 2, patchVersion: 3 };
  writeFileSync(join(folder, 'library.json'), JSON.stringify({ ...library, runnable: 1 }));
};

describe('[H5P-004] library storage', () => {
  it('[H5P-004] a library read once is served from memory for 300 seconds, and read again after that', async () => {
    // Arrange
    // WHY: the whole Date is replaced, because the store stamps an entry with `new Date()`, not with `Date.now()`.
    vi.useFakeTimers({ toFake: ['Date'], now: 1_000_000 });
    install('Before');
    const storage = createLibraryStorage(dir);
    await storage.getLibrary(name);
    install('After');
    // Act
    const titleAfter = async (ms: number) => {
      vi.setSystemTime(1_000_000 + ms);
      return (await storage.getLibrary(name)).title;
    };
    const titles = [await titleAfter(299_000), await titleAfter(301_000)];
    // Assert
    expect(LIBRARY_CACHE_TTL_SECONDS).toBe(300);
    expect(titles).toEqual(['Before', 'After']);
  });

  it('[H5P-004] the cache holds LIBRARY_CACHE_MAX_ENTRIES entries and lets the oldest go', async () => {
    // Arrange
    const disk = vi
      .spyOn(fsImplementations.FileLibraryStorage.prototype, 'fileExists')
      .mockResolvedValue(false);
    const storage = createLibraryStorage(dir);
    for (let i = 0; i <= LIBRARY_CACHE_MAX_ENTRIES; i += 1) await storage.fileExists(name, `f${i}`);
    disk.mockClear();
    // Act: the newest first, because asking for the oldest would push another entry out
    await storage.fileExists(name, `f${LIBRARY_CACHE_MAX_ENTRIES}`);
    const newest = disk.mock.calls.length;
    await storage.fileExists(name, 'f0');
    // Assert
    expect([newest, disk.mock.calls.length]).toEqual([0, 1]);
  });

  it.each(['already in the cache', 'not read before'])(
    '[H5P-008] a title translated for a Bokmål author does not reach an English author, the library %s',
    async (state) => {
      // Arrange: one installed library, and Lumi's own LibraryManager over the storage
      install('Multiple Choice');
      const translate = (key: string, language: string) =>
        key.endsWith('H5P_Any.title') && language === 'nb' ? 'Flervalg' : key;
      const storage = createLibraryStorage(dir);
      const manager = new LibraryManager(storage, undefined, undefined, undefined, translate);
      if (state === 'already in the cache') await storage.getLibrary(name);
      // Act
      const titles = [];
      for (const language of ['nb', 'en']) titles.push((await manager.getLibrary(name, language))?.title);
      const again = await storage.getLibrary(name);
      // Assert: Lumi writes the translated title into the record it gets, so each read must be its own copy
      expect(titles).toEqual(['Flervalg', 'Multiple Choice']);
      expect([again.title, typeof again.compare]).toEqual(['Multiple Choice', 'function']);
    },
  );

  it('[H5P-004] a library whose folder name is longer than a file name may be is not installed, and the longest possible is found', async () => {
    // Arrange: a library on the disk whose folder name has 255 characters, the most a name may have
    const longest = join(dir, `${'H'.repeat(251)}-1.0`);
    mkdirSync(longest);
    writeFileSync(join(longest, 'library.json'), '{}');
    const storage = createLibraryStorage(dir);
    // Act
    const answers = [];
    for (const length of [251, 252, 255, 300])
      answers.push(await storage.isInstalled(new LibraryName('H'.repeat(length), 1, 0)));
    // Assert
    expect(answers).toEqual([true, false, false, false]);
  });
});
