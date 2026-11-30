/**
 * Tests for naming the content file the file check refused during a package import (D-172): Lumi's general
 * `upload-validation-error` becomes the package message with the file's name; a refusal outside an import, another
 * failure, and a general error with nothing recorded pass unchanged.
 *
 * Spec: SEC-002
 */
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { FileSanitizerResult, H5pError, type IFileSanitizer } from '@lumieducation/h5p-server';
import { describe, expect, it } from 'vitest';
import {
  nameRefusedPackageFiles,
  recordingRefusals,
} from '../../../src/h5p/libraries/packageFileRefusals.js';
import { RejectedUploadError } from '../../../src/security/RejectedUploadError.js';

const UNPACKED = join(tmpdir(), 'tmp-123-abc');
const FALSE_PICTURE = join(UNPACKED, 'content', 'images', 'falsk.png');

/** A check that refuses every file the way the file check refuses text in a picture. */
const refusing: IFileSanitizer = {
  name: 'test check',
  sanitize: async () => {
    throw new RejectedUploadError('upload.file.typeMismatch', { extension: 'png' });
  },
};

/** An editor whose import runs the check on `file`, the way Lumi's content storer does, and hides its reason. */
function editorChecking(check: IFileSanitizer, file = FALSE_PICTURE) {
  return {
    uploadPackage: async (): Promise<{ ok: true }> => {
      try {
        await check.sanitize(file);
      } catch {
        throw new H5pError('upload-validation-error', {}, 400);
      }
      return { ok: true };
    },
  };
}

describe('[SEC-002] naming the refused file of a package import (D-172)', () => {
  it('[SEC-002] a refused content file turns Lumi’s general error into the package message with the file’s name', async () => {
    // Arrange
    const editor = editorChecking(recordingRefusals(refusing));
    nameRefusedPackageFiles(editor);
    // Act
    const importing = editor.uploadPackage();
    // Assert
    await expect(importing).rejects.toMatchObject({
      messageKey: 'upload.package.typeMismatch',
      params: { entry: 'content/images/falsk.png', extension: 'png' },
    });
  });

  it('[SEC-002] outside an import the refusal passes unchanged, and a good file is accepted', async () => {
    // Arrange
    const passing: IFileSanitizer = { name: 'ok', sanitize: async () => FileSanitizerResult.NotSanitized };
    // Act and assert
    await expect(recordingRefusals(refusing).sanitize(FALSE_PICTURE)).rejects.toMatchObject({
      messageKey: 'upload.file.typeMismatch',
    });
    await expect(recordingRefusals(passing).sanitize(FALSE_PICTURE)).resolves.toBe(
      FileSanitizerResult.NotSanitized,
    );
  });

  it('[SEC-002] a general error with no refusal recorded, and any other failure, pass unchanged', async () => {
    // Arrange: a check that fails for another reason, and an import that fails before any check
    const broken: IFileSanitizer = {
      name: 'broken',
      sanitize: async () => {
        throw new Error('disk');
      },
    };
    const general = editorChecking(recordingRefusals(broken));
    nameRefusedPackageFiles(general);
    const other = { uploadPackage: async () => Promise.reject(new H5pError('install-missing-libraries')) };
    nameRefusedPackageFiles(other);
    // Act and assert
    await expect(general.uploadPackage()).rejects.toMatchObject({ errorId: 'upload-validation-error' });
    await expect(other.uploadPackage()).rejects.toMatchObject({ errorId: 'install-missing-libraries' });
  });

  it('[SEC-002] each import remembers only its own refusal', async () => {
    // Arrange: two imports at once; the second's check fails for another reason after the first has recorded its
    // refusal, so Lumi's general error of the second must stay general
    const failingLater: IFileSanitizer = {
      name: 'failing later',
      sanitize: async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        throw new Error('disk');
      },
    };
    const refusingEditor = editorChecking(recordingRefusals(refusing));
    const failingEditor = editorChecking(recordingRefusals(failingLater));
    nameRefusedPackageFiles(refusingEditor);
    nameRefusedPackageFiles(failingEditor);
    // Act
    const outcomes = await Promise.allSettled([
      refusingEditor.uploadPackage(),
      failingEditor.uploadPackage(),
    ]);
    // Assert
    expect(outcomes).toMatchObject([
      { status: 'rejected', reason: { messageKey: 'upload.package.typeMismatch' } },
      { status: 'rejected', reason: { errorId: 'upload-validation-error' } },
    ]);
    expect((outcomes[1] as PromiseRejectedResult).reason).not.toHaveProperty('messageKey');
  });
});
