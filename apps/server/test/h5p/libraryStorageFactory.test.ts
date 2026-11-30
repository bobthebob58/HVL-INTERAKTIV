/**
 * Unit tests for the library storage: the cache lifetime, and that a title Lumi translates for one author never
 * reaches the cached record another author reads (D-170).
 *
 * Spec: H5P-004, H5P-008
 */
import { describe, it, expect, vi } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LibraryManager, LibraryName } from '@lumieducation/h5p-server';
import type { caching as Caching } from 'cache-manager';
import {
  createLibraryStorage,
  LIBRARY_CACHE_TTL_SECONDS,
} from '../../src/h5p/storage/libraryStorageFactory.js';

const caching = vi.fn((options: unknown) => ({
  options,
  wrap: vi.fn(),
  del: vi.fn(),
  get: vi.fn(),
  set: vi.fn(),
}));

describe('[H5P-004] library storage', () => {
  it('[H5P-004] caches library metadata per node for at most LIBRARY_CACHE_TTL_SECONDS', async () => {
    // Arrange
    const dir = mkdtempSync(join(tmpdir(), 'h5p-libs-'));
    try {
      // Act
      const storage = createLibraryStorage(join(dir, 'libraries'), caching as unknown as typeof Caching);
      // Assert
      expect(LIBRARY_CACHE_TTL_SECONDS).toBe(300);
      expect(caching).toHaveBeenCalledTimes(1);
      expect(caching).toHaveBeenCalledWith(
        expect.objectContaining({ store: 'memory', ttl: LIBRARY_CACHE_TTL_SECONDS }),
      );
      // WHY: without our cache, CachedLibraryStorage silently builds its own with a 24-hour lifetime (D-026).
      expect((storage as unknown as { cache: unknown }).cache).toBe(caching.mock.results[0]?.value);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('[H5P-004] by default the cache is cache-manager’s in-memory store', () => {
    const dir = mkdtempSync(join(tmpdir(), 'h5p-libs-'));
    try {
      const storage = createLibraryStorage(join(dir, 'libraries'));
      const cache = (storage as unknown as { cache: { store: { name: string } } }).cache;
      expect(cache.store.name).toBe('memory');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('[H5P-008] a title translated for a Bokmål author does not reach an English author through the cache', async () => {
    // Arrange: one installed library, already in the cache, and Lumi's own LibraryManager over the storage
    const dir = mkdtempSync(join(tmpdir(), 'h5p-libs-'));
    const folder = join(dir, 'libraries', 'H5P.Any-1.2');
    mkdirSync(folder, { recursive: true });
    const library = { title: 'Multiple Choice', machineName: 'H5P.Any', majorVersion: 1, minorVersion: 2 };
    writeFileSync(join(folder, 'library.json'), JSON.stringify({ ...library, patchVersion: 3, runnable: 1 }));
    const translate = (key: string, language: string) =>
      key.endsWith('H5P_Any.title') && language === 'nb' ? 'Flervalg' : key;
    try {
      const storage = createLibraryStorage(join(dir, 'libraries'));
      const manager = new LibraryManager(storage, undefined, undefined, undefined, translate);
      const name = new LibraryName('H5P.Any', 1, 2);
      await storage.getLibrary(name);
      // Act
      const titles = [];
      for (const language of ['nb', 'en']) titles.push((await manager.getLibrary(name, language))?.title);
      const again = await storage.getLibrary(name);
      // Assert: Lumi writes the translated title into the record it gets, so each read must be its own copy
      expect(titles).toEqual(['Flervalg', 'Multiple Choice']);
      expect([again.title, typeof again.compare]).toEqual(['Multiple Choice', 'function']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
