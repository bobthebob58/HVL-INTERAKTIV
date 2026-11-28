/**
 * Tests for the check that an imported package's content files are of accepted types: an SVG, another type outside
 * the list and a file without a type each refuse the package with the entry's name; library folders keep their own
 * SVG icons; entries that are never unpacked are passed over; and only names are read.
 *
 * Spec: SEC-001, SEC-002
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { CONTENT_WHITELIST } from '../../../src/h5p/H5pConfigFactory.js';
import { isUnpackedContentFile } from '../../../src/h5p/libraries/checkedPackageReading.js';
import { assertContentFileTypes } from '../../../src/h5p/libraries/packageContentFileTypes.js';
import { ZipRejectedError } from '../../../src/security/zipEntryGuard.js';
import { buildH5pPackage, removeBuiltPackages } from '../../support/h5pPackageBuilder.js';

afterAll(removeBuiltPackages);

/** A library that ships an SVG icon in its own folder, as real libraries do. */
const MC = {
  machineName: 'H5P.MultiChoice',
  minorVersion: 16,
  patchVersion: 5,
  runnable: true,
  files: { 'images/icon.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>' },
};

const refusalOf = async (path: string): Promise<ZipRejectedError> => {
  const error = await assertContentFileTypes(path).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ZipRejectedError);
  return error as ZipRejectedError;
};
const refusal = async (files: Record<string, string>): Promise<ZipRejectedError> =>
  refusalOf(await buildH5pPackage({ main: MC, files }));

describe('[SEC-001] the content files of an imported package', () => {
  it.each(['content/images/a.svg', 'content/images/A.SVG', 'content/a.png.svg'])(
    '[SEC-001] refuses a package that holds the SVG %s, and names it',
    async (entry) => {
      // Act
      const error = await refusal({ [entry]: '<svg/>' });
      // Assert
      expect(error.messageKey).toBe('upload.package.svgNotAccepted');
      expect(error.params).toEqual({ entry });
    },
  );

  it.each([
    ['content/a.xml', 'xml'],
    ['content/files/Run.EXE', 'exe'],
    ['content/side.html', 'html'],
    ['content/teikning.svgz', 'svgz'],
  ])(
    '[SEC-002] refuses a package that holds %s, and names the file and its type',
    async (entry, extension) => {
      // Act
      const error = await refusal({ [entry]: 'x' });
      // Assert
      expect(error.messageKey).toBe('upload.package.fileNotAllowed');
      expect(error.params).toEqual({ entry, extension });
    },
  );

  it.each(['content/README', 'content/files/notat.'])(
    '[SEC-002] refuses a package that holds %s, a file without a type, and names it',
    async (entry) => {
      // Act
      const error = await refusal({ [entry]: 'x' });
      // Assert
      expect(error.messageKey).toBe('upload.package.fileWithoutType');
      expect(error.params).toEqual({ entry });
    },
  );

  it('[SEC-002] passes over the entries that are never unpacked: a name that starts with a dot or an underscore', async () => {
    // Arrange: what a hand-made zip often holds, and an SVG under such a name
    const files = {
      'content/images/.DS_Store': 'x',
      'content/_notat.md': 'x',
      'content/.svg': '<svg/>',
      'content/images/._teikning.svg': '<svg/>',
      'content/_teikning.svg': '<svg/>',
    };
    const path = await buildH5pPackage({ main: MC, files });
    // Act
    const accepted = await assertContentFileTypes(path).then(() => true);
    // Assert: the check reads exactly the entries the unpacker writes out as content files
    expect(accepted).toBe(true);
    expect(Object.keys(files).filter(isUnpackedContentFile)).toEqual([]);
    expect(isUnpackedContentFile('content/images/a.png')).toBe(true);
  });

  it('[SEC-001] accepts every type on the list, and the SVG icons a library folder holds', async () => {
    // Arrange: one content file of each accepted type, and two written in capitals, which Lumi's own check reads
    // in lower case too; the library folder holds images/icon.svg
    const types = CONTENT_WHITELIST.split(' ');
    const files = Object.fromEntries(types.map((type) => [`content/files/a.${type}`, 'x']));
    Object.assign(files, { 'content/images/Foto.JPG': 'x', 'content/video/Film.Mp4': 'x' });
    const path = await buildH5pPackage({ main: MC, files });
    // Act
    const accepted = await assertContentFileTypes(path).then(() => true);
    // Assert
    expect(types).not.toContain('svg');
    expect(accepted).toBe(true);
  });

  it('[SEC-001] reads a backslash in an entry name as a separator, the stricter way', async () => {
    // Arrange: the same package with the entry spelt with backslashes, in both places a zip names it
    const path = await buildH5pPackage({ main: MC, files: { 'content/x/a.svg': '<svg/>' } });
    const bytes = readFileSync(path).toString('latin1').split('content/x/a.svg').join('content\\x\\a.svg');
    writeFileSync(path, Buffer.from(bytes, 'latin1'));
    // Act
    const error = await refusalOf(path);
    // Assert
    expect(bytes).toContain('content\\x\\a.svg');
    expect(error.messageKey).toBe('upload.package.svgNotAccepted');
    expect(error.params).toEqual({ entry: 'content/x/a.svg' });
  });

  it('[SEC-005] a file that is not a zip is refused as unreadable, not as a server fault', async () => {
    // Arrange
    const path = await buildH5pPackage({ main: MC });
    writeFileSync(path, 'not a zip');
    // Act
    const error = await refusalOf(path);
    // Assert
    expect(error.messageKey).toBe('upload.archive.unreadable');
  });
});
