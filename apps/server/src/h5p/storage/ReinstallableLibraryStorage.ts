/**
 * ReinstallableLibraryStorage — Lumi's library folder storage, able to install a library again after an install that
 * was cut off.
 *
 * Why: Lumi makes a library's folder and then writes its `library.json`. An install that is cut off between the two
 *      leaves a folder without that file, and Lumi 11 refuses to install into a folder that exists. No activity opens
 *      while such a folder is there, so running the seed command again must be enough to mend it: the folder is
 *      removed first, and the install goes on as if it had never been.
 * Spec: H5P-003, H5P-004
 * Invariants:
 *   - Only the folder of the library being installed is looked at. Its path is the one Lumi makes, which refuses a name
 *     that could point outside the library folder.
 *   - A folder that holds a `library.json`, whatever is in it, is never removed; nor is anything that is no folder of
 *     its own, such as a link. Lumi refuses the install then, as it does without this class.
 *   - A fault while looking or removing is thrown, and nothing is installed.
 *   - Lumi's LibraryManager calls `addLibrary` only inside two locks named after the library, one in
 *     `installFromDirectory` and one in `installLibrary`. The lock is a lease in Redis that all servers share
 *     (./RedisLeaseLock.ts), so while it holds, the folder found here is nobody's unfinished work.
 *   - The lock can be gone while an install runs on: Redis was away for longer than a lease, or the install passed its
 *     time limit. A second install could then remove the folder in the moment before the first one has written
 *     `library.json` to it. One of them can end with an error, and the library can be left missing or unfinished; the
 *     seed command, run again, installs it. An install that looks after `library.json` is written leaves the folder
 *     alone.
 * Collaborators: ./libraryStorageFactory.ts (builds it), @lumieducation/h5p-server (FileLibraryStorage, LibraryManager),
 *   ./RedisLeaseLock.ts.
 * Tests: apps/server/test/h5p/storage/unfinishedLibraryFolder.test.ts,
 *   apps/server/test/h5p/libraries/seedOrder.int.test.ts (through the seed command)
 */
import type { Stats } from 'node:fs';
import { lstat, rm } from 'node:fs/promises';
import { join } from 'node:path';
import {
  fsImplementations,
  type IInstalledLibrary,
  type ILibraryMetadata,
  type ILibraryName,
} from '@lumieducation/h5p-server';

/** What is at the path itself, a link not followed; undefined when nothing is. */
const entryAt = (path: string): Promise<Stats | undefined> =>
  lstat(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });

/** Libraries in a folder, one folder each, as Lumi keeps them. */
export class ReinstallableLibraryStorage extends fsImplementations.FileLibraryStorage {
  /**
   * Makes the library's folder with its `library.json`, after removing an unfinished folder of the same library.
   * @param libraryMetadata - The library's `library.json`.
   * @param restricted - Whether only some users may use it, as Lumi records it.
   * @returns The library, ready for its files.
   * @throws H5pError `…install-library-already-installed` when the folder holds a library; the file system's error when
   *   it cannot be read, removed or written.
   * @spec H5P-004
   */
  override async addLibrary(
    libraryMetadata: ILibraryMetadata,
    restricted?: boolean,
  ): Promise<IInstalledLibrary> {
    await this.removeUnfinished(libraryMetadata);
    return super.addLibrary(libraryMetadata, restricted);
  }

  // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/implementation/fs/FileLibraryStorage.ts
  // (addLibrary) takes an existing folder for an installed library. This class can go when Lumi tells the two apart.
  private async removeUnfinished(library: ILibraryName): Promise<void> {
    const folder = this.getDirectoryPath(library);
    if (!(await entryAt(folder))?.isDirectory()) return;
    if (await entryAt(join(folder, 'library.json'))) return;
    await rm(folder, { recursive: true });
  }
}
