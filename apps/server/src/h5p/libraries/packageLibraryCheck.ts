/**
 * packageLibraryCheck — an author's package is imported only when every library it brings along is installed in
 * the same major and minor version.
 *
 * Why: a library is code that runs for every learner, so an author's import takes in the content only (`SEC-003`):
 *      Lumi does not unpack a package's library folders for anyone who may not install libraries. What the content
 *      needs must therefore be installed already. H5P binds content to a library by its name, major and minor
 *      version; a patch release repairs faults and keeps the content format, and a file from H5P.com seldom
 *      matches the installed set to the patch. So the patch version is not compared (D-195).
 * Spec: SEC-003
 * Invariants:
 *   - The main library, every library h5p.json lists and every library folder of the package are installed in
 *     that major and minor version, or the import is refused with 403 `hvl:package-libraries-not-installed`.
 *   - The refusal names each library once, by name, major and minor version, and `MAX_NAMED` of them at most; a
 *     name is cut at `MAX_LABEL` characters and shows `?` for a character no library name holds.
 *   - A library whose name or version Lumi cannot write (`nameable`) is not installed, and Lumi is not asked: its
 *     name writer throws for one, which would reach the author as a server fault.
 *   - Lumi's own check of what a package's content needs compares by major and minor version too
 *     (`compareRequiredLibrariesByMinor`), so an h5p.json that states a patch version is read like any other.
 *   - The check ends once more libraries are missing than a refusal names: an h5p.json can list thousands, and
 *     the storage keeps every answer for a while.
 *   - Of a package's library folders only the name and the version are compared (./packageManifest.ts reads them
 *     from each `library.json`); nothing else in a folder is read here, and nothing is installed.
 * Collaborators: ./packageManifest.ts, ./packageContentCheck.ts (the pieces inside the content; the same refusal),
 *   ../HvlH5PEditor.ts (non-admin imports).
 * Tests: apps/server/test/h5p/libraries/packageLibraryCheck.test.ts,
 *   apps/server/test/h5p/HvlH5PEditor.upload.test.ts, apps/server/test/h5p/HvlH5PEditor.uploadNames.test.ts
 */
import { H5pError, type ILibraryName, type LibraryManager } from '@lumieducation/h5p-server';
import type { PackageManifest } from './packageManifest.js';

/** Most libraries one refusal names: a package can list thousands. */
export const MAX_NAMED = 10;
/** The longest library name a refusal shows. */
export const MAX_LABEL = 80;

/**
 * A library as a refusal names it.
 * @param library - Name, major and minor version, as the package wrote them.
 * @returns `H5P.Name 1.2`; a long name is cut, and a character no library name holds is shown as `?`.
 */
export function libraryLabel({ machineName, majorVersion, minorVersion }: ILibraryName): string {
  const name = machineName.length > MAX_LABEL ? `${machineName.slice(0, MAX_LABEL)}…` : machineName;
  return `${name.replace(/[^\w.…-]/g, '?')} ${majorVersion}.${minorVersion}`;
}

// UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v10.0.4/packages/h5p-server/src/LibraryName.ts
// (`toUberName`) throws a plain Error for any other name or version, and the storage calls it for every lookup.
const nameable = ({ machineName, majorVersion, minorVersion }: ILibraryName): boolean =>
  /^[\w.]{1,255}$/.test(machineName) &&
  [majorVersion, minorVersion].every((part) => Number.isInteger(part) && part >= 0 && part <= 99999);

/**
 * Whether a library is installed in that major and minor version.
 * @param libraryManager - Lumi's library manager.
 * @param library - Name, major and minor version, as a package wrote them.
 * @returns False also for a name or version Lumi cannot write; Lumi is not asked about one.
 * @spec SEC-003
 */
export async function libraryInstalled(
  libraryManager: LibraryManager,
  library: ILibraryName,
): Promise<boolean> {
  return nameable(library) && (await libraryManager.libraryExists(library));
}

/**
 * The refusal for libraries that are not installed in the version a package needs.
 * @param labels - The libraries as `libraryLabel` writes them; one that is repeated is named once.
 * @returns H5pError `hvl:package-libraries-not-installed` (403) that names `MAX_NAMED` libraries at most.
 * @spec SEC-003
 */
export function librariesNotInstalled(labels: readonly string[]): H5pError {
  const unique = [...new Set(labels)];
  const named = unique.slice(0, MAX_NAMED).join(', ');
  const libraries = unique.length > MAX_NAMED ? `${named} …` : named;
  return new H5pError('hvl:package-libraries-not-installed', { libraries }, 403);
}

/**
 * Refuses a package whose main library, a library its h5p.json lists or a library folder it carries is not
 * installed in that major and minor version.
 * @param manifest - The package's manifest.
 * @param libraryManager - Lumi's library manager (installed libraries).
 * @throws H5pError `hvl:package-libraries-not-installed` (403).
 * @spec SEC-003
 */
export async function assertPackageLibrariesInstalled(
  manifest: PackageManifest,
  libraryManager: LibraryManager,
): Promise<void> {
  const main = manifest.mainLibraryVersion;
  const checked = new Set<string>();
  const missing: string[] = [];
  for (const library of [...(main ? [main] : []), ...manifest.dependencies, ...manifest.libraries]) {
    // WHY: by the whole name, so two long names that a refusal would show alike are both looked up.
    const key = `${library.machineName} ${library.majorVersion}.${library.minorVersion}`;
    if (checked.has(key)) continue;
    checked.add(key);
    if (!(await libraryInstalled(libraryManager, library))) missing.push(libraryLabel(library));
    if (missing.length > MAX_NAMED) break;
  }
  if (missing.length > 0) throw librariesNotInstalled(missing);
}

/**
 * Makes Lumi's own check of the libraries a package's content needs compare by major and minor version.
 * @param libraryManager - The editor's library manager; its `getNotInstalledLibraries` is replaced on this instance.
 * @spec SEC-003
 */
export function compareRequiredLibrariesByMinor(libraryManager: LibraryManager): void {
  const notInstalled = libraryManager.getNotInstalledLibraries.bind(libraryManager);
  // WHY: Lumi compares the patch version when an h5p.json states one, and would refuse an installed library.
  libraryManager.getNotInstalledLibraries = (libraries) =>
    notInstalled(
      libraries.map(({ machineName, majorVersion, minorVersion }) => ({
        machineName,
        majorVersion,
        minorVersion,
      })),
    );
}
