/**
 * Pins which methods of its two managers Lumi's save calls, and how often each stands in the code: the rules of a save
 * that is stored whole or not at all (../../../src/h5p/wholeSave.ts) reach a save only through these methods. A Lumi
 * release that adds a call fails here, and the new call has to be read before the number is changed.
 *
 * Spec: H5P-004, H5P-006
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const lumiDir = dirname(createRequire(import.meta.url).resolve('@lumieducation/h5p-server'));

describe('[H5P-006] upstream: what Lumi’s save asks its managers', () => {
  it('[H5P-006] upstream pin: ContentStorer calls these methods, each this many times', () => {
    // Arrange
    const storer = readFileSync(join(lumiDir, 'ContentStorer.js'), 'utf8');
    const calls: Record<string, number> = {};
    // Act
    for (const [, name = ''] of storer.matchAll(
      /this\.((?:contentManager|temporaryFileManager|contentStorage)\.\w+)/g,
    ))
      calls[name] = (calls[name] ?? 0) + 1;
    // Assert
    // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/ContentStorer.ts
    expect(calls).toEqual({
      // The save of an activity, watched or held back by ../../../src/h5p/wholeSave.ts.
      'contentManager.createOrUpdateContent': 3,
      'contentManager.addContentFile': 3,
      'contentManager.contentFileExists': 2,
      // A file that becomes visible again once a piece has a content type, and a file pasted inside its own activity.
      'contentManager.getContentFileStats': 2,
      'contentManager.getContentFileStream': 1,
      'contentManager.deleteContentFile': 1,
      'temporaryFileManager.fileExists': 1,
      'temporaryFileManager.getFileStream': 1,
      'temporaryFileManager.deleteFile': 1,
      // Read before anything is written, where an error ends the save.
      'contentManager.getContentParameters': 1,
      'contentManager.getContentMetadata': 1,
      // The import of a package and its files, not a save.
      'contentManager.deleteContent': 1,
      'temporaryFileManager.addFile': 1,
      // Handed on as a function that only rewrites a name.
      'contentManager.sanitizeFilename': 1,
    });
  });
});
