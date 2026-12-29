/**
 * Tests for reading a package's main library and library versions without extracting it.
 *
 * Spec: SEC-003
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readPackageManifest } from '../../../src/h5p/libraries/packageManifest.js';
import { buildH5pPackage, removeBuiltPackages } from '../../support/h5pPackageBuilder.js';

afterAll(removeBuiltPackages);

/** An h5p.json that names H5P.MultiChoice as its main library, with the given dependencies. */
const h5pJson = (preloadedDependencies: unknown[]): Record<string, string> => ({
  'h5p.json': JSON.stringify({
    title: 'Pakke',
    language: 'nn',
    mainLibrary: 'H5P.MultiChoice',
    embedTypes: ['iframe'],
    preloadedDependencies,
  }),
});

const MC = { machineName: 'H5P.MultiChoice', minorVersion: 16, patchVersion: 5, runnable: true };
const QUESTION = { machineName: 'H5P.Question', minorVersion: 5, patchVersion: 2 };
const QUESTION_DEP = { machineName: 'H5P.Question', majorVersion: 1, minorVersion: 5 };

describe('[SEC-003] package manifest', () => {
  it('[SEC-003] reads the main library and every library folder with its patch version', async () => {
    const manifest = await readPackageManifest(await buildH5pPackage({ main: MC, libraries: [QUESTION] }));
    expect(manifest.mainLibrary).toBe('H5P.MultiChoice');
    expect(manifest.mainLibraryVersion).toMatchObject({ majorVersion: 1, minorVersion: 16 });
    expect(manifest.libraries).toEqual(
      expect.arrayContaining([
        { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16, patchVersion: 5 },
        { machineName: 'H5P.Question', majorVersion: 1, minorVersion: 5, patchVersion: 2 },
      ]),
    );
  });

  it('[SEC-003] reads version numbers written as text, as H5P’s PHP platforms write them', async () => {
    const path = await buildH5pPackage({ main: MC, libraries: [QUESTION], textVersions: true });
    // Act
    const manifest = await readPackageManifest(path);
    // Assert
    expect(manifest.mainLibraryVersion).toEqual({
      machineName: 'H5P.MultiChoice',
      majorVersion: 1,
      minorVersion: 16,
      patchVersion: 0,
    });
    expect(manifest.libraries).toEqual(
      expect.arrayContaining([
        { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16, patchVersion: 5 },
        { machineName: 'H5P.Question', majorVersion: 1, minorVersion: 5, patchVersion: 2 },
      ]),
    );
  });

  it('[SEC-003] refuses an h5p.json that lists a library with a version that is no whole number of at most five digits, or text with a leading zero', async () => {
    const texts = ['1.0', '-1', ' 1', '1e2', '0x1', '123456', '', '01', '00'];
    const others = [1.5, -1, 100000, null, true, [1]];
    for (const version of [...texts, ...others]) {
      // Arrange: Lumi looks a text version up as written, so "01" would name a folder that does not exist
      const dependency = { machineName: 'H5P.Question', majorVersion: version, minorVersion: 5 };
      const files = h5pJson([
        { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16 },
        dependency,
      ]);
      const path = await buildH5pPackage({ main: MC, omitMainFolder: true, files });
      // Act and assert
      await expect(readPackageManifest(path), JSON.stringify(version)).rejects.toMatchObject({
        messageKey: 'upload.package.notH5p',
      });
    }
  });

  it('[SEC-003] lists every library h5p.json names: preloaded, editor and dynamic dependencies', async () => {
    // Arrange
    const json = JSON.parse(h5pJson([QUESTION_DEP])['h5p.json'] ?? '{}') as Record<string, unknown>;
    json.editorDependencies = [{ machineName: 'H5PEditor.Wizard', majorVersion: '1', minorVersion: '2' }];
    json.dynamicDependencies = [
      { machineName: 'H5P.Image', majorVersion: 1, minorVersion: 1, patchVersion: 7 },
    ];
    const files = { 'h5p.json': JSON.stringify(json) };
    // Act
    const manifest = await readPackageManifest(
      await buildH5pPackage({ main: MC, omitMainFolder: true, files }),
    );
    // Assert
    expect(manifest.dependencies.map((d) => `${d.machineName} ${d.majorVersion}.${d.minorVersion}`)).toEqual([
      'H5P.Question 1.5',
      'H5PEditor.Wizard 1.2',
      'H5P.Image 1.1',
    ]);
  });

  it('[SEC-003] takes the main library’s version from the first dependency that names it', async () => {
    // Arrange: the editor's form reads the first entry too (../../../src/h5p/editorFormReads.ts)
    const first = { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 15 };
    const second = { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16 };
    const unreadable = { machineName: 'H5P.MultiChoice', majorVersion: 'x', minorVersion: 16 };
    const build = (dependencies: unknown[]) =>
      buildH5pPackage({ main: MC, omitMainFolder: true, files: h5pJson(dependencies) });
    // Act and assert
    expect(
      (await readPackageManifest(await build([QUESTION_DEP, first, second]))).mainLibraryVersion,
    ).toMatchObject({ minorVersion: 15 });
    expect((await readPackageManifest(await build([QUESTION_DEP]))).mainLibraryVersion).toBeUndefined();
    // Assert: an entry that cannot be read is no reason to look further down the list
    for (const dependencies of [
      [unreadable, second],
      [null, 'x', second],
    ])
      await expect(readPackageManifest(await build(dependencies))).rejects.toMatchObject({
        messageKey: 'upload.package.notH5p',
      });
  });

  it('[SEC-003] lists no libraries for a content-only package', async () => {
    const manifest = await readPackageManifest(await buildH5pPackage({ main: MC, omitMainFolder: true }));
    expect(manifest.libraries).toEqual([]);
  });

  it('[SEC-003] ignores a library.json inside content/, which holds no library', async () => {
    // Arrange: one at the top of content/, where Lumi installs nothing from, and one in a folder below.
    const GHOST = JSON.stringify({ machineName: 'H5P.Ghost', majorVersion: 1, minorVersion: 0 });
    const path = await buildH5pPackage({
      main: MC,
      omitMainFolder: true,
      files: {
        'content/library.json': GHOST,
        'content/nested/library.json': GHOST,
      },
    });
    // Act and assert
    expect((await readPackageManifest(path)).libraries).toEqual([]);
  });

  it('[SEC-005] refuses content.json file references that leave the content folder', async () => {
    // Act and assert: every reference that can leave the content folder is refused and named.
    for (const path of [
      '../../victim.svg',
      'images/../../x.svg',
      '/etc/passwd',
      'C:/x.svg',
      'images\\..\\x.svg',
      // WHY: our check skips only a lower-case http(s):// prefix; any other case is judged like a file name.
      'HTTPS://../../x.svg',
      'Http://../../x.svg',
    ]) {
      const pkg = await buildH5pPackage({ main: MC, params: { media: { path, mime: 'image/svg+xml' } } });
      await expect(readPackageManifest(pkg), path).rejects.toMatchObject({
        messageKey: 'upload.archive.unsafePath',
        params: { entry: path },
      });
    }
    // Act and assert: a relative path with a fragment and an https URL are accepted.
    const fine = { media: { path: 'images/a.svg#tmp' }, video: { path: 'https://example.org/v.mp4' } };
    await expect(
      readPackageManifest(await buildH5pPackage({ main: MC, params: fine })),
    ).resolves.toBeDefined();
  });

  it('[SEC-005] refuses a reference to a carried file whose spelling the storage would refuse', async () => {
    // Arrange
    const files = { 'content/images/a.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>' };
    const withPath = (path: string) =>
      buildH5pPackage({ main: MC, params: { media: { path, mime: 'image/svg+xml' } }, files });
    // Act and assert: the file is in the package, the spelling is not one the storage accepts
    for (const path of ['./images/a.svg', 'images//a.svg', 'images/./a.svg#tmp', '#tmp']) {
      await expect(readPackageManifest(await withPath(path)), path).rejects.toMatchObject({
        messageKey: 'upload.archive.unsafePath',
        params: { entry: path },
      });
    }
    // Act and assert: nothing is stored for a file the package lacks, a link or an empty reference
    for (const path of ['./images/missing.svg', 'Https://example.org/v.mp4', '', 'images/a.svg']) {
      await expect(readPackageManifest(await withPath(path)), path).resolves.toBeDefined();
    }
  });

  it('[SEC-003] refuses a zip without h5p.json as not an H5P package', async () => {
    await expect(
      readPackageManifest(await buildH5pPackage({ main: MC, omitH5pJson: true })),
    ).rejects.toMatchObject({
      messageKey: 'upload.package.notH5p',
    });
  });
});
