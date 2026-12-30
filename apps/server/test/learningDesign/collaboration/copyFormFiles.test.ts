/**
 * Unit tests of how often a «Lagre som ny versjon» (Save as a new version) looks for the files its form names: a form
 * with more uploads than one activity may hold is refused before one is looked for, and an upload that many pieces name
 * is looked for once.
 *
 * Spec: PROD-007, SEC-005
 */
import { describe, expect, it, vi } from 'vitest';
import { ACTIVITY_FILE_LIMITS, ACTIVITY_FILES_OVER_LIMIT } from '../../../src/h5p/activityFileBudget.js';
import {
  copyFormFiles,
  type FormFileTools,
} from '../../../src/learningDesign/collaboration/copyFormFiles.js';
import { testActor } from '../../support/testActors.js';

const SOURCE = '0192f0c4-0000-7000-8000-00000000000a';
const MAIN = { machineName: 'H5P.Column', majorVersion: 1, minorVersion: 18 };

/** Copies a form that names these uploads, all of them there, and counts the looks. */
const copyWith = (uploads: readonly string[]) => {
  const fileExists = vi.fn(() => Promise.resolve(true));
  const references = uploads.map((filePath) => ({
    filePath,
    temporary: true,
    mimeType: 'image/png',
    context: { params: { path: `${filePath}#tmp` }, jsonPath: '$.media' },
  }));
  const tools = {
    scanner: { scanForFiles: () => Promise.resolve(references) },
    editor: { temporaryFileManager: { fileExists }, contentManager: {} },
    access: {},
  } as unknown as FormFileTools;
  const source = { params: {}, library: MAIN, sourceId: SOURCE, sourceFiles: [] };
  return { fileExists, copied: copyFormFiles(tools, source, testActor('author') as never) };
};
const names = (count: number) => Array.from({ length: count }, (_, index) => `images/${index}.png`);

describe('[PROD-007] the look for the files of a new version’s form', () => {
  it('[SEC-005] is not begun when the form names more uploads than one activity may hold', async () => {
    const { fileExists, copied } = copyWith(names(ACTIVITY_FILE_LIMITS.files + 1));
    await expect(copied).rejects.toMatchObject({ errorId: ACTIVITY_FILES_OVER_LIMIT, httpStatusCode: 413 });
    expect(fileExists).not.toHaveBeenCalled();
  });

  it('[SEC-005] is made once for an upload that many pieces name, and at the limit', async () => {
    const many = names(ACTIVITY_FILE_LIMITS.files);
    const { fileExists, copied } = copyWith([...many, ...many, ...many]);
    await expect(copied).resolves.toEqual({});
    expect(fileExists).toHaveBeenCalledTimes(many.length);
  });
});
