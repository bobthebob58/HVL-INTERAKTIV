/**
 * Tests for the libraries an author's package may bring along: each installed in the same major and minor version,
 * whatever its patch version (D-195).
 *
 * Spec: SEC-003
 */
import { describe, it, expect, afterAll } from 'vitest';
import { LibraryManager } from '@lumieducation/h5p-server';
import {
  assertPackageLibrariesInstalled,
  compareRequiredLibrariesByMinor,
  librariesNotInstalled,
} from '../../../src/h5p/libraries/packageLibraryCheck.js';
import type { PackageLibrary, PackageManifest } from '../../../src/h5p/libraries/packageManifest.js';
import { createLibraryStorage } from '../../../src/h5p/storage/libraryStorageFactory.js';
import { removeSyntheticLibraryDirs, syntheticLibraryDir } from '../../support/syntheticLibraries.js';

afterAll(removeSyntheticLibraryDirs);

const MC = { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16, patchVersion: 5 };
const QUESTION = { machineName: 'H5P.Question', majorVersion: 1, minorVersion: 5, patchVersion: 2 };

// WHY: the server's own storage. Its cache writes a library's name before it looks, where the plain file
// storage answers «not installed» for a name that cannot be written.
const manager = () => new LibraryManager(createLibraryStorage(syntheticLibraryDir([MC, QUESTION])));

const manifest = (
  libraries: PackageLibrary[],
  main: PackageLibrary = MC,
  dependencies: PackageLibrary[] = [],
): PackageManifest => ({ mainLibrary: main.machineName, mainLibraryVersion: main, dependencies, libraries });
const GHOST = { machineName: 'H5P.Ghost', majorVersion: 1, minorVersion: 0, patchVersion: 0 };

describe('[SEC-003] the libraries a package brings along', () => {
  it('[SEC-005] stops asking once more libraries are missing than a refusal names', async () => {
    // Arrange: a package that lists 500 libraries that are not installed
    const libraryManager = manager();
    let asked = 0;
    const exists = libraryManager.libraryExists.bind(libraryManager);
    libraryManager.libraryExists = (library) => {
      asked += 1;
      return exists(library);
    };
    const ghosts = Array.from({ length: 500 }, (_, i) => ({ ...GHOST, machineName: `H5P.Ghost${i}` }));
    // Act
    const refusal = assertPackageLibrariesInstalled(manifest([], MC, ghosts), libraryManager);
    // Assert: the main library, and one more missing library than a refusal names
    await expect(refusal).rejects.toMatchObject({ errorId: 'hvl:package-libraries-not-installed' });
    expect(asked).toBe(12);
  });

  it('[SEC-003] accepts a library installed in the same major and minor version, whatever its patch version', async () => {
    for (const patchVersion of [5, 6, 0]) {
      await expect(
        assertPackageLibrariesInstalled(manifest([{ ...MC, patchVersion }, QUESTION]), manager()),
        `patch ${patchVersion}`,
      ).resolves.toBeUndefined();
    }
  });

  it('[SEC-003] refuses a library in a major or minor version that is not installed, and names each by that version', async () => {
    const libraries = [
      { machineName: 'H5P.Evil', majorVersion: 1, minorVersion: 0, patchVersion: 0 },
      { ...QUESTION, minorVersion: 6 },
      { ...QUESTION, majorVersion: 2 },
    ];
    await expect(assertPackageLibrariesInstalled(manifest(libraries), manager())).rejects.toMatchObject({
      errorId: 'hvl:package-libraries-not-installed',
      httpStatusCode: 403,
      replacements: { libraries: 'H5P.Evil 1.0, H5P.Question 1.6, H5P.Question 2.5' },
    });
  });

  it('[SEC-003] refuses a main library that is installed in another minor version only, also when no folder comes along', async () => {
    await expect(
      assertPackageLibrariesInstalled(manifest([], { ...MC, minorVersion: 17 }), manager()),
    ).rejects.toMatchObject({
      errorId: 'hvl:package-libraries-not-installed',
      replacements: { libraries: 'H5P.MultiChoice 1.17' },
    });
  });

  it('[SEC-003] refuses a library that h5p.json lists and no folder carries, by name', async () => {
    const listed = manifest([], MC, [QUESTION, GHOST]);
    await expect(assertPackageLibrariesInstalled(listed, manager())).rejects.toMatchObject({
      errorId: 'hvl:package-libraries-not-installed',
      replacements: { libraries: 'H5P.Ghost 1.0' },
    });
  });

  it('[SEC-003] a name or version Lumi cannot write is not installed: refused by a safe name, not a server fault', async () => {
    // Arrange: Lumi's name writer throws a plain Error for each of these
    const long = 'L'.repeat(300);
    const libraries = [
      { ...GHOST, machineName: 'bad name!\u0000' },
      { ...GHOST, machineName: long },
      { ...GHOST, machineName: `${long}2` },
      { ...MC, majorVersion: 1e23 },
      { ...MC, minorVersion: 1.5 },
    ];
    // Act
    const refusal = assertPackageLibrariesInstalled(manifest(libraries), manager());
    // Assert: each is named, cut and without the characters no library name holds
    const cut = `${'L'.repeat(80)}… 1.0`;
    await expect(refusal).rejects.toMatchObject({
      httpStatusCode: 403,
      replacements: { libraries: `bad?name?? 1.0, ${cut}, H5P.MultiChoice 1e+23.16, H5P.MultiChoice 1.1.5` },
    });
  });

  it.each([252, 255])(
    '[SEC-003] a library name of %i characters, too long for a folder with its version, is refused, not a server fault',
    async (length) => {
      const library = { ...GHOST, machineName: 'L'.repeat(length) };
      const refusal = assertPackageLibrariesInstalled(manifest([library]), manager());
      await expect(refusal).rejects.toMatchObject({
        errorId: 'hvl:package-libraries-not-installed',
        httpStatusCode: 403,
      });
    },
  );

  it('[SEC-003] Lumi’s own check of what a package needs compares by major and minor version too', async () => {
    // Arrange: an h5p.json may state a patch version; Lumi sets it aside, as our own call does
    const lumi = manager();
    const needed = [{ ...MC, patchVersion: 9 }, GHOST];
    const before = await lumi.getNotInstalledLibraries(needed);
    // Act
    compareRequiredLibrariesByMinor(lumi);
    const after = await lumi.getNotInstalledLibraries(needed);
    // Assert
    expect(before.map((library) => library.machineName)).toEqual(['H5P.Ghost']);
    expect(after).toEqual([{ machineName: 'H5P.Ghost', majorVersion: 1, minorVersion: 0 }]);
  });

  it('[SEC-003] names a library once, and ten libraries at most', () => {
    // Arrange: twelve names, the first of them twice
    const names = Array.from({ length: 12 }, (_, index) => `H5P.Probe${index} 1.0`);
    // Act
    const { replacements } = librariesNotInstalled(['H5P.Probe0 1.0', ...names]);
    // Assert: the first ten, each once, and a mark that there are more
    expect(replacements.libraries).toBe(`${names.slice(0, 10).join(', ')} …`);
    expect(librariesNotInstalled(['H5P.A 1.0', 'H5P.A 1.0']).replacements.libraries).toBe('H5P.A 1.0');
  });
});
