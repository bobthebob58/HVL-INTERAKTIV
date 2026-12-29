/**
 * seedOrder — in which order the packages of a seed folder are installed, so that each finds the libraries it needs.
 *
 * Why: Lumi refuses, just before it installs a package, one whose libraries need a library that is neither in the
 *      package nor installed. A folder where that library comes with a later package would stop half-way, with the
 *      earlier packages installed. So the order is worked out before the first install, and a folder that has none is
 *      refused whole (H5P-003).
 * Spec: H5P-003
 * Invariants:
 *   - A package needs every library that a `library.json` in it lists as a preloaded, editor or dynamic dependency, by
 *     name, major and minor version, as Lumi reads them.
 *   - Next comes always the first package by the given order that finds all it needs in itself, among the installed
 *     libraries or in a package already placed. So a folder whose given order works keeps it.
 *   - No order: SeedFolderError names each package that needs a library nothing provides, with those libraries, and the
 *     packages that need each other; Lumi would refuse whichever came first. At most `MAX_NAMED` of each are named.
 *   - A package that cannot be read, or that lists a dependency without a readable name and version, is refused too,
 *     by its file name: Lumi would refuse it.
 *   - Run after `inspectZip`; reads through ./packageManifest.ts with its limits, and installs nothing.
 * Collaborators: ./packageManifest.ts, ./packageLibraryCheck.ts (names, and what is installed), ./seedLibraries.ts.
 * Tests: apps/server/test/h5p/libraries/seedOrder.test.ts, apps/server/test/h5p/libraries/seedOrder.int.test.ts
 */
import { join } from 'node:path';
import { H5pError, type ILibraryName, type LibraryManager } from '@lumieducation/h5p-server';
import { ZipRejectedError } from '../../security/zipEntryGuard.js';
import { libraryInstalled, libraryLabel, named, wholeName } from './packageLibraryCheck.js';
import { readPackageManifest, toLibrary } from './packageManifest.js';
import { SeedFolderError } from './SeedFolderError.js';

/** One package: its file name, the libraries it carries, and those it needs from elsewhere (by whole name). */
interface SeedPackage {
  readonly name: string;
  readonly carries: ReadonlySet<string>;
  readonly needs: ReadonlyMap<string, ILibraryName>;
}

/** A refusal of the package reader as the seed command's own, which tells the operator which file it is about. */
function namingFile(name: string, error: unknown): unknown {
  if (!(error instanceof ZipRejectedError || error instanceof H5pError)) return error;
  return new SeedFolderError(`${name} cannot be read as an H5P package: ${error.message}`);
}

// UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.23/packages/h5p-server/src/PackageValidator.ts
// (libraryDependenciesMustBeSatisfied) joins these three lists of every library folder of the package.
const LISTS = ['preloadedDependencies', 'editorDependencies', 'dynamicDependencies'] as const;

async function readPackage(dir: string, name: string): Promise<SeedPackage> {
  const carries = new Set<string>();
  const needs = new Map<string, ILibraryName>();
  await readPackageManifest(join(dir, name), (folder, json) => {
    const library = toLibrary(json);
    // WHY: `[undefined]` for a value that is no list, which Lumi's schema refuses, so it is refused below.
    const listed = LISTS.flatMap((key): unknown[] => {
      const list = (json as Record<string, unknown> | null)?.[key];
      return list === undefined ? [] : Array.isArray(list) ? list : [undefined];
    }).map(toLibrary);
    if (!library || listed.includes(undefined))
      throw new SeedFolderError(
        `${name}: ${folder}/library.json names a library, its own or one it needs, without a readable name and version`,
      );
    carries.add(wholeName(library));
    for (const need of listed) if (need) needs.set(wholeName(need), need);
  }).catch((error: unknown) => {
    throw namingFile(name, error);
  });
  for (const own of carries) needs.delete(own);
  return { name, carries, needs };
}

/** Places the packages that can be installed one after the other; `stuck` holds the rest, in the given order. */
function place(packages: readonly SeedPackage[], installed: ReadonlySet<string>) {
  const available = new Set(installed);
  const placed: string[] = [];
  let stuck = [...packages];
  for (;;) {
    const next = stuck.find(({ needs }) => [...needs.keys()].every((need) => available.has(need)));
    if (!next) return { placed, stuck };
    placed.push(next.name);
    next.carries.forEach((library) => available.add(library));
    stuck = stuck.filter((other) => other !== next);
  }
}

/** The refusal of a folder in which the `stuck` packages can never be installed, with both reasons there can be. */
function noOrder(
  packages: readonly SeedPackage[],
  stuck: readonly SeedPackage[],
  installed: ReadonlySet<string>,
): SeedFolderError {
  const carried = new Set(packages.flatMap(({ carries }) => [...carries]));
  const nowhere = ({ needs }: SeedPackage) =>
    [...needs].filter(([key]) => !installed.has(key) && !carried.has(key));
  const alone = stuck
    .filter((one) => nowhere(one).length > 0)
    .map((one) => `${one.name} needs ${named(nowhere(one).map(([, library]) => libraryLabel(library)))}`);
  // WHY: with the libraries nothing provides taken as installed, what is still stuck is stuck on other packages.
  const pretended = new Set([...installed, ...stuck.flatMap(nowhere).map(([key]) => key)]);
  const mutual = place(packages, pretended).stuck.map(({ name }) => name);
  const problems: string[] = [];
  if (alone.length > 0)
    problems.push(
      `these packages need libraries that are neither in the folder nor installed: ${named(alone, '; ')}`,
    );
  if (mutual.length > 0)
    problems.push(
      'these packages need each other’s libraries, or those of packages that do, so none can be installed first ' +
        `(put what a package needs in the package itself): ${named(mutual)}`,
    );
  return new SeedFolderError(`nothing was installed; ${problems.join('; and ')}`);
}

/**
 * Works out the order in which the packages of a folder can be installed.
 * @param dir - The folder.
 * @param names - Its package files, in the order to keep where the libraries allow it.
 * @param libraryManager - Lumi's library manager, asked which libraries are installed.
 * @returns The same names, each after the packages whose libraries it needs.
 * @throws SeedFolderError when no order works, or when a package or a dependency in it cannot be read. Nothing is
 *   installed by then.
 * @spec H5P-003
 */
export async function seedOrder(
  dir: string,
  names: readonly string[],
  libraryManager: Pick<LibraryManager, 'libraryExists'>,
): Promise<string[]> {
  const packages: SeedPackage[] = [];
  for (const name of names) packages.push(await readPackage(dir, name));
  const installed = new Set<string>();
  for (const [key, library] of new Map(packages.flatMap(({ needs }) => [...needs])))
    if (await libraryInstalled(libraryManager, library)) installed.add(key);
  const { placed, stuck } = place(packages, installed);
  if (stuck.length === 0) return placed;
  throw noOrder(packages, stuck, installed);
}
