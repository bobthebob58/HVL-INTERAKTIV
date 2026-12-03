/**
 * Tests that a package whose h5p.json or content.json has another shape than H5P writes is «not an H5P
 * package»: a dependency list that is not a list, and a content.json that is not an object. Lumi reads both
 * again as they are: an `editorDependencies` that is no list, and a content.json that holds `null`, end its
 * import with a TypeError, which reaches the author as a server fault (D-195). `editorDependencies: null` it
 * reads as none, and so does the reader. The entries of the lists and their versions are in
 * ./packageManifest.test.ts.
 *
 * Spec: SEC-003, SEC-005
 */
import { afterAll, describe, expect, it } from 'vitest';
import { readPackageManifest } from '../../../src/h5p/libraries/packageManifest.js';
import { buildH5pPackage, removeBuiltPackages } from '../../support/h5pPackageBuilder.js';

afterAll(removeBuiltPackages);

const MC = { machineName: 'H5P.MultiChoice', minorVersion: 16, runnable: true };
const MAIN = { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16 };
const NOT_H5P = { messageKey: 'upload.package.notH5p' };
/** A package whose h5p.json holds the given keys besides its main library. */
const withManifest = (extra: Record<string, unknown>) => {
  const h5pJson = {
    title: 'Pakke',
    language: 'nn',
    mainLibrary: 'H5P.MultiChoice',
    embedTypes: ['iframe'],
    preloadedDependencies: [MAIN],
    ...extra,
  };
  return buildH5pPackage({ main: MC, files: { 'h5p.json': JSON.stringify(h5pJson) } });
};

describe('[SEC-003] the shape of a package’s h5p.json and content.json', () => {
  it('[SEC-005] a dependency list that is not a list is «not an H5P package»', async () => {
    for (const key of ['preloadedDependencies', 'editorDependencies', 'dynamicDependencies']) {
      for (const value of [{}, 5, 'H5P.MultiChoice', true]) {
        const reading = readPackageManifest(await withManifest({ [key]: value }));
        await expect(reading, `${key}: ${JSON.stringify(value)}`).rejects.toMatchObject(NOT_H5P);
      }
    }
    for (const key of ['preloadedDependencies', 'dynamicDependencies']) {
      const reading = readPackageManifest(await withManifest({ [key]: null }));
      await expect(reading, `${key}: null`).rejects.toMatchObject(NOT_H5P);
    }
  });

  it('[SEC-003] `editorDependencies: null` is none, as Lumi and H5P read it', async () => {
    const manifest = await readPackageManifest(await withManifest({ editorDependencies: null }));
    expect(manifest.dependencies).toHaveLength(1);
  });

  it('[SEC-003] the three lists are read when they are lists, and one that is left out is none', async () => {
    const both = await readPackageManifest(
      await withManifest({ editorDependencies: [], dynamicDependencies: [MAIN] }),
    );
    const one = await readPackageManifest(await withManifest({}));
    expect(both.mainLibraryVersion).toMatchObject(MAIN);
    expect([both.dependencies.length, one.dependencies.length]).toEqual([2, 1]);
  });

  it('[SEC-005] a content.json that is not an object is «not an H5P package»', async () => {
    for (const content of ['null', '[]', '[{"question":"Kva?"}]', '"tekst"', '5', 'true']) {
      const path = await buildH5pPackage({ main: MC, files: { 'content/content.json': content } });
      await expect(readPackageManifest(path), content).rejects.toMatchObject(NOT_H5P);
    }
  });
});
