/**
 * Tests for the references of a package's content.json to folders: a folder is no file, and the refusal names it. The
 * references that leave the package are tested in packageManifest.test.ts.
 *
 * Spec: SEC-002
 */
import { afterAll, describe, expect, it } from 'vitest';
import { readPackageManifest } from '../../../src/h5p/libraries/packageManifest.js';
import { buildH5pPackage, removeBuiltPackages } from '../../support/h5pPackageBuilder.js';

afterAll(removeBuiltPackages);

const MC = { machineName: 'H5P.MultiChoice', minorVersion: 16, runnable: true };

describe('[SEC-002] references to folders in a package', () => {
  it('[SEC-002] refuses a reference to a folder of unpacked files, and no other name a file or folder resembles', async () => {
    // Arrange: a folder with a file, one whose only file is never unpacked, and names that sort beside them
    const files = {
      'content/images/a.png': 'x',
      'content/images-2/b.png': 'x',
      'content/lyd/.DS_Store': 'x',
      'content/video/opptak/c.mp4': 'x',
    };
    const withPath = (path: string) => buildH5pPackage({ main: MC, params: { media: { path } }, files });
    // Act and assert
    for (const path of ['images', 'images/', 'images#tmp', 'video', 'video/opptak', '.']) {
      await expect(readPackageManifest(await withPath(path)), path).rejects.toMatchObject({
        messageKey: 'upload.package.folderAsFile',
        params: { entry: path },
      });
    }
    for (const path of ['images/a.png', 'image', 'images-', 'images/a', 'lyd', 'missing', 'zzz']) {
      await expect(readPackageManifest(await withPath(path)), path).resolves.toBeDefined();
    }
  });
});
