/**
 * unfinishedLibraries — takes `library.json` out of an installed library's folder, as a cut-off install leaves it, and
 * puts everything back.
 *
 * Why: a cut-off install cannot be timed in a test. What it leaves is a folder without `library.json`, so the tests
 *      make that, on the test bed's own library folder.
 * Spec: H5P-004
 * Invariants:
 *   - `unfinish` leaves an empty folder, as a kill right after the folder was made does, or, with `keepFiles`, one that
 *     lacks only `library.json`.
 *   - `unfinish` empties the library cache, so the server behaves as one that has not read the library in the last five
 *     minutes. `restore` leaves the cache as it is: what the server remembers of the missing library is under test.
 * Collaborators: ./httpTestbed.ts, ../../src/h5p/storage/libraryStorageFactory.ts.
 * Tests: used by apps/server/test/http/unfinishedLibrary*.int.test.ts
 */
import { mkdirSync, mkdtempSync, renameSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { H5pRuntime } from '../../src/h5p/createH5pRuntime.js';

/** The storages the editor's library storage wraps: one that holds the cache, and one that knows the folder. */
interface Wrapped {
  readonly inner?: Wrapped;
  readonly storage?: Wrapped;
  readonly librariesDirectory?: string;
  clearCache?(): Promise<void>;
}

const chainOf = (storage: Wrapped | undefined): Wrapped[] =>
  storage ? [storage, ...chainOf(storage.inner ?? storage.storage)] : [];
const chain = (runtime: H5pRuntime): Wrapped[] =>
  chainOf(runtime.editor.libraryManager.libraryStorage as Wrapped);

/**
 * The library folder of a test bed.
 * @param runtime - The test bed's runtime.
 * @returns Its absolute path.
 */
export function libraryFolderOf(runtime: H5pRuntime): string {
  const folder = chain(runtime).find((storage) => storage.librariesDirectory)?.librariesDirectory;
  if (!folder) throw new Error('the test bed keeps its libraries in no folder');
  return folder;
}

/**
 * Empties the server's memory of its libraries, as the end of its five minutes does.
 * @param runtime - The test bed's runtime.
 */
export async function forgetLibraries(runtime: H5pRuntime): Promise<void> {
  // WHY: a wrapper inherits the cached storage's methods, so the innermost storage with a cache is the one that has it.
  await chain(runtime)
    .findLast((storage) => typeof storage.clearCache === 'function')
    ?.clearCache?.();
}

/**
 * Leaves a library's folder as a cut-off install does.
 * @param runtime - The test bed's runtime.
 * @param library - The folder's name, e.g. `H5P.Blanks-1.14`.
 * @param options - `keepFiles`: only `library.json` is taken out.
 * @returns Puts everything back.
 */
export async function unfinish(
  runtime: H5pRuntime,
  library: string,
  options: { readonly keepFiles?: boolean } = {},
): Promise<() => void> {
  const folder = join(libraryFolderOf(runtime), library);
  const aside = join(mkdtempSync(join(tmpdir(), 'h5p-aside-')), 'kept');
  const taken = options.keepFiles ? join(folder, 'library.json') : folder;
  renameSync(taken, aside);
  if (!options.keepFiles) mkdirSync(folder);
  await forgetLibraries(runtime);
  return () => {
    if (!options.keepFiles) rmdirSync(folder);
    renameSync(aside, taken);
    rmdirSync(dirname(aside));
  };
}
