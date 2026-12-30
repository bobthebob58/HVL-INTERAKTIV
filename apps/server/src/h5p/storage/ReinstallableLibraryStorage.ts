/**
 * ReinstallableLibraryStorage — Lumi's library folder storage, able to install a library again after an install that
 * was cut off.
 *
 * Why: Lumi makes a library's folder and then writes its `library.json`. An install that is cut off between the two
 *      leaves a folder without that file. Lumi lists the libraries by the folders' names and then reads the file in
 *      every one, for each player page, so one such folder would keep every activity from opening; here it is left
 *      out of the list until it holds the file. Lumi 11 also refuses to install into a folder that exists, so the
 *      folder is removed first, and the install goes on as if it had never been.
 * Spec: H5P-003, H5P-004
 * Invariants:
 *   - A folder without `library.json` is in no list of installed libraries. A disk that cannot be asked is a fault, so
 *     a library is never taken for missing because of one. Such a list is only what Lumi starts from: an activity that
 *     needs the library is refused by ../libraries/neededLibraries.ts, which asks for the library itself.
 *   - A left-out folder is told once, not at every list: again only when it was whole or gone in between. A list made
 *     in the instant between the two writes of an ordinary install names that library's folder too.
 *   - A folder that holds an empty or cut-off `library.json` is not covered: it is listed, and reading it is a fault.
 *   - Before an install, only the folder of the library being installed is looked at. Its path is the one Lumi makes,
 *     which refuses a name that could point outside the library folder.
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
 *   ./RedisLeaseLock.ts, ../libraries/neededLibraries.ts.
 * Tests: apps/server/test/h5p/storage/unfinishedLibraryFolder.test.ts,
 *   apps/server/test/h5p/libraries/seedOrder.int.test.ts (through the seed command),
 *   apps/server/test/http/unfinishedLibrary.int.test.ts (through the routes)
 */
import type { Stats } from 'node:fs';
import { lstat, rm } from 'node:fs/promises';
import { join } from 'node:path';
import {
  fsImplementations,
  LibraryName,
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
  /** The left-out folders that have been told. */
  private readonly told = new Set<string>();

  /**
   * @param librariesDirectory - Absolute path of the library folder.
   * @param onLeftOut - Told the name of a folder that is left out for want of its `library.json`; nobody by default.
   */
  constructor(
    librariesDirectory: string,
    private readonly onLeftOut?: (folder: string) => void,
  ) {
    super(librariesDirectory);
  }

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

  /**
   * Lists the installed libraries: the folders with a library's name that hold a `library.json`.
   * @param machineName - Only libraries with this name; all when left out.
   * @returns Their names and versions.
   * @throws H5pError `…error-checking-library-installation` when the file system does not say whether a file is there.
   * @spec H5P-004
   */
  override async getInstalledLibraryNames(machineName?: string): Promise<ILibraryName[]> {
    const named = await super.getInstalledLibraryNames(machineName);
    const installed = await Promise.all(named.map((library) => this.isInstalled(library)));
    // WHY: a folder that is gone is asked for no longer, so it is forgotten here; a name's list knows only its own.
    if (machineName === undefined) {
      const listed = new Set(named.map((library) => LibraryName.toUberName(library)));
      for (const folder of this.told) if (!listed.has(folder)) this.told.delete(folder);
    }
    named.forEach((library, index) => this.tell(LibraryName.toUberName(library), installed[index] === true));
    return named.filter((_library, index) => installed[index]);
  }

  private tell(folder: string, whole: boolean): void {
    if (whole) this.told.delete(folder);
    else if (!this.told.has(folder)) {
      this.told.add(folder);
      this.onLeftOut?.(folder);
    }
  }

  // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/implementation/fs/FileLibraryStorage.ts
  // (addLibrary, getInstalledLibraryNames) takes an existing folder for an installed library. This class can go when
  // Lumi tells the two apart.
  private async removeUnfinished(library: ILibraryName): Promise<void> {
    const folder = this.getDirectoryPath(library);
    if (!(await entryAt(folder))?.isDirectory()) return;
    if (await entryAt(join(folder, 'library.json'))) return;
    await rm(folder, { recursive: true });
  }
}
