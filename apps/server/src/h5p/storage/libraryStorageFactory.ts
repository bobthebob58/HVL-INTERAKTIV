/**
 * libraryStorageFactory — where installed H5P libraries live: a shared folder, with a short in-memory cache.
 *
 * Why: libraries are read on every page view and change only when an admin installs or updates a content
 *      type. A shared volume plus Lumi's CachedLibraryStorage is the simplest correct setup (D-026).
 * Spec: H5P-004
 * Invariants:
 *   - The cache lives at most `LIBRARY_CACHE_TTL_SECONDS`, so a library update on one node reaches the others
 *     within that time (Lumi's own default is 24 hours, too long for several nodes), and holds at most
 *     `LIBRARY_CACHE_MAX_ENTRIES` entries. The time is given to the store in milliseconds, in one place.
 *   - A library whose folder name is longer than a file name may be is not installed; the disk is not asked. Lumi 11
 *     answers only a missing file as «not installed» and any other file-system error as a server fault.
 *   - A folder that a cut-off install left without `library.json` counts as no library and does not stop the next
 *     install of that library (./ReinstallableLibraryStorage.ts). Each list of libraries is cached on its own, and looks
 *     for the file again when its cache entry has run out.
 *   - Each `getLibrary` answers its own copy of the cached record, with the record's methods: Lumi's LibraryManager
 *     writes the title it translates for one author into the record it gets, which must not reach the next author
 *     (D-170).
 * Collaborators: @lumieducation/h5p-server (CachedLibraryStorage, LibraryManager),
 *   ./ReinstallableLibraryStorage.ts (the folder itself), ../h5pStorage.ts (the caller).
 * Tests: apps/server/test/h5p/sharedState.int.test.ts, apps/server/test/h5p/libraryStorageFactory.test.ts
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cacheImplementations, type ILibraryName, type ILibraryStorage } from '@lumieducation/h5p-server';
import { CacheableMemory } from 'cacheable';
import { ReinstallableLibraryStorage } from './ReinstallableLibraryStorage.js';

// WHY: cache-manager and keyv ship an ES module and a CommonJS form, each with types of its own. Lumi is CommonJS, so
// the cache handed to it must come from the CommonJS form, or its types do not fit Lumi's.
const load = createRequire(import.meta.url);
const { createCache } = load('cache-manager') as typeof import('cache-manager', {
  with: { 'resolution-mode': 'require' },
});
const { Keyv } = load('keyv') as typeof import('keyv', { with: { 'resolution-mode': 'require' } });

/** How long library metadata stays in a node's memory, in seconds. */
export const LIBRARY_CACHE_TTL_SECONDS = 300;
/** How many entries a node's library cache holds; the one unused for longest leaves first. */
export const LIBRARY_CACHE_MAX_ENTRIES = 10_000;
/** The longest name a file or folder may have on the file systems we run on, in bytes. */
const MAX_FILE_NAME_BYTES = 255;

/** The in-memory cache: bounded in time and size, holding the values themselves. */
const createLibraryCache = () =>
  createCache({
    stores: [
      new Keyv({
        store: new CacheableMemory({
          ttl: LIBRARY_CACHE_TTL_SECONDS * 1000,
          lruSize: LIBRARY_CACHE_MAX_ENTRIES,
        }),
        // WHY: as in Lumi's own cache. The store copies what it holds, so Keyv's JSON form would be a second copy.
        serialize: undefined,
        deserialize: undefined,
      }),
    ],
  });

/** Whether the library's folder name, `<name>-<major>.<minor>`, fits in a file name. */
const hasPossibleFolder = (library: ILibraryName): boolean =>
  Buffer.byteLength(`${library.machineName}-${library.majorVersion}.${library.minorVersion}`) <=
  MAX_FILE_NAME_BYTES;

/**
 * Creates the library storage.
 * @param libraryDir - Absolute folder on the shared volume (H5P_LIBRARY_DIR); created if missing.
 * @param onLeftOut - Told each folder that holds no `library.json` and is therefore left out; nobody by default.
 * @returns A cached library storage.
 */
export function createLibraryStorage(
  libraryDir: string,
  onLeftOut?: (folder: string) => void,
): ILibraryStorage {
  mkdirSync(libraryDir, { recursive: true });
  const storage = new cacheImplementations.CachedLibraryStorage(
    new ReinstallableLibraryStorage(libraryDir, onLeftOut),
    createLibraryCache(),
  );
  const installed = storage.isInstalled.bind(storage);
  storage.isInstalled = async (library) => hasPossibleFolder(library) && (await installed(library));
  const read = storage.getLibrary.bind(storage);
  // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/LibraryManager.ts
  // (getLibrary sets `metadata.title` on the record it gets). The store copies on a hit, but whoever reads a library
  // first is handed the very record that was stored, so a Bokmål author's name would reach English authors.
  storage.getLibrary = async (library) => {
    const record = await read(library);
    return Object.assign(Object.create(Object.getPrototypeOf(record) as object), record) as typeof record;
  };
  return storage;
}
