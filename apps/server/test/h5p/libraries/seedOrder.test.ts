/**
 * Unit tests for the order in which the seed command installs its packages: a package comes after the ones that carry
 * the libraries it needs, file-name order holds as far as that allows, and a folder without such an order is refused
 * with the packages and the libraries named.
 *
 * Spec: H5P-003
 */
import { copyFileSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { ILibraryName } from '@lumieducation/h5p-server';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { MAX_NAMED } from '../../../src/h5p/libraries/packageLibraryCheck.js';
import { SeedFolderError } from '../../../src/h5p/libraries/SeedFolderError.js';
import { seedOrder } from '../../../src/h5p/libraries/seedOrder.js';
import { buildH5pPackage, removeBuiltPackages } from '../../support/h5pPackageBuilder.js';
import { REAL_PACKAGES_DIR, describeWithRealPackages } from '../../support/realPackages.js';
import type { LibraryRef, SyntheticLibrary } from '../../support/syntheticLibraries.js';

const ref = (letter: string, minorVersion = 0): LibraryRef => ({
  machineName: `H5P.${letter}`,
  majorVersion: 1,
  minorVersion,
});
/** A library `H5P.<letter> 1.0` that preloads the given ones. */
const library = (letter: string, ...needs: LibraryRef[]): SyntheticLibrary => ({
  machineName: `H5P.${letter}`,
  preloadedDependencies: needs,
});

/** Builds one package per library, `<letter>.h5p`, in one folder, and asks for the order. */
async function orderOf(mains: SyntheticLibrary[], installed: LibraryRef[] = []) {
  const files = mains.map(({ machineName }) => `${machineName.slice(4)}.h5p`);
  const dir = dirname(await buildH5pPackage({ main: { machineName: 'H5P.Folder' } }, 'unused.zip'));
  for (const [i, main] of mains.entries())
    copyFileSync(await buildH5pPackage({ main }), `${dir}/${files[i] ?? ''}`);
  const libraryExists = vi.fn(async (asked: ILibraryName) =>
    installed.some((has) => has.machineName === asked.machineName && has.minorVersion === asked.minorVersion),
  );
  return { order: seedOrder(dir, files, { libraryExists }), libraryExists };
}
/** A content.json with more levels than the walks over it may take. */
const deepJson = () => `{"a":${'['.repeat(5000)}${']'.repeat(5000)}}`;
const refusal = async (mains: SyntheticLibrary[], installed?: LibraryRef[]): Promise<Error> => {
  const error: unknown = await (await orderOf(mains, installed)).order.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(SeedFolderError);
  return error as Error;
};

afterAll(removeBuiltPackages);

describe('[H5P-003] seedOrder', () => {
  it.each(['preloadedDependencies', 'editorDependencies', 'dynamicDependencies'])(
    '[H5P-003] a package comes after the one that carries what its %s list; the rest keep file-name order',
    async (list) => {
      // Arrange: A needs D, and D needs C
      const needing = { machineName: 'H5P.A', [list]: [ref('D')] };
      const mains = [needing, library('B'), library('C'), library('D', ref('C')), library('E')];
      // Act and assert
      expect(await (await orderOf(mains)).order).toEqual(['B.h5p', 'C.h5p', 'D.h5p', 'A.h5p', 'E.h5p']);
    },
  );

  it('[H5P-003] what is in the package or installed changes no order, and what no package carries is asked for', async () => {
    // Arrange
    const mains = [library('A', ref('A'), ref('Old', 4)), library('B', ref('A'))];
    // Act
    const { order, libraryExists } = await orderOf(mains, [ref('Old', 4)]);
    // Assert
    expect(await order).toEqual(['A.h5p', 'B.h5p']);
    expect(libraryExists.mock.calls.map(([asked]) => asked.machineName)).toContain('H5P.Old');
  });

  it('[H5P-003] an installed library is enough, also when a later package carries it', async () => {
    const { order } = await orderOf([library('A', ref('B')), library('B')], [ref('B')]);
    expect(await order).toEqual(['A.h5p', 'B.h5p']);
  });

  it('[H5P-003] another minor version is another library: the folder is refused with the names', async () => {
    // Act
    const { message } = await refusal([
      library('A', ref('B', 3), ref('X')),
      library('B'),
      library('C', ref('A')),
    ]);
    // Assert: C waits only for A, so nothing is said about it
    expect(message).toContain('A.h5p needs H5P.B 1.3, H5P.X 1.0');
    expect(message).toContain('neither in the folder nor installed');
    expect(message).not.toMatch(/C\.h5p|each other/);
  });

  it('[H5P-003] packages that need each other are refused with a message that says so', async () => {
    const { message } = await refusal([library('A', ref('B')), library('B', ref('A')), library('C')]);
    expect(message).toMatch(/need each other.*A\.h5p, B\.h5p/);
    expect(message).not.toMatch(/C\.h5p|neither/);
  });

  it('[H5P-003] both faults in one folder are both named, and long lists are cut', async () => {
    // Arrange
    const many = Array.from({ length: MAX_NAMED + 5 }, (_, i) => ref(`Gone${String(i).padStart(2, '0')}`));
    const mains = [library('A', ref('B')), library('B', ref('A')), library('C', ...many)];
    // Act
    const { message } = await refusal(mains);
    // Assert
    expect(message).toMatch(/need each other.*A\.h5p, B\.h5p/);
    expect(message).toContain('H5P.Gone09 1.0 …');
    expect(message).not.toContain('Gone10');
  });

  it.each([
    ['no list', { editorDependencies: 'H5P.B 1.0' }],
    ['an entry without a version', { preloadedDependencies: [{ machineName: 'H5P.B' }] }],
  ])('[H5P-003] a library.json whose dependencies cannot be read is refused: %s', async (_what, lists) => {
    const { message } = await refusal([library('B'), { machineName: 'H5P.C', ...(lists as object) }]);
    expect(message).toContain('C.h5p: H5P.C-1.0/library.json');
  });

  it.each([
    ['a library.json that is no JSON', { files: { 'H5P.B-1.0/library.json': '{ no' } }],
    ['no h5p.json', { omitH5pJson: true }],
    ['content nested too deep to walk', { files: { 'content/content.json': deepJson() } }],
  ])('[H5P-003] a package that cannot be read is refused by its file name: %s', async (_what, spec) => {
    // Arrange
    const path = await buildH5pPackage({ main: library('B'), ...spec }, 'Broken.h5p');
    // Act
    const order = seedOrder(dirname(path), ['Broken.h5p'], { libraryExists: async () => false });
    // Assert
    const error: unknown = await order.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SeedFolderError);
    expect((error as Error).message).toMatch(/^Broken\.h5p cannot be read as an H5P package: \S/);
  });
});

describeWithRealPackages('[H5P-003] the bundle the service is seeded with', () => {
  it('[H5P-003] is installed in file-name order, on an empty server too', async () => {
    const names = readdirSync(REAL_PACKAGES_DIR).filter((name) => name.endsWith('.h5p')).sort(); // prettier-ignore
    expect(await seedOrder(REAL_PACKAGES_DIR, names, { libraryExists: async () => false })).toEqual(names);
  });
});
