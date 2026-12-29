/**
 * lumiContentCheck — fits Lumi's check of a file's first bytes to ours: text files are left to our check, and a
 * package's refused file is named.
 *
 * Why: Lumi compares a file's first bytes with its name, between the malware scan and our file check
 *      (`FileTypeSniffer`). Its detection looks at a few characters: a `.webvtt` file, a `.csv` or `.json` that begins
 *      with a byte-order mark, and a `.txt` or `.csv` that begins with `{`, `[`, «PL» or a caption file's first line
 *      count, for example, as another type, so Lumi would refuse ordinary text. Our own check reads the first 64 KB of a
 *      text file, and all of a `.json`, and decides for these names. And in a package Lumi's refusal comes before ours
 *      and names no file, so it is remembered here (D-172).
 * Spec: SEC-002, SEC-001
 * Invariants:
 *   - SECURITY: only Lumi's mismatch answer (`file-type-mismatch`) for a text extension is set aside, and only because
 *     our file check runs straight after Lumi's on both upload paths. Every other refusal stands, also for text.
 *   - The caller's own refusal is thrown on unchanged; only the package import's message is made from the record.
 *   - A Lumi release without the two functions stops the server at start-up.
 * Collaborators: ../lumiInternals.ts, ./packageFileRefusals.ts, ../../security/sniff/textFormats.ts,
 *   ../H5pEditorFactory.ts (installs it for every editor), Lumi's ContentStorer and H5PEditor (the callers).
 * Tests: apps/server/test/h5p/upstream/lumiContentCheck.test.ts,
 *   apps/server/test/http/packageImportFileTypes.int.test.ts
 */
import { H5pError } from '@lumieducation/h5p-server';
import { fileExtension } from '../../security/fileExtension.js';
import { RejectedUploadError } from '../../security/RejectedUploadError.js';
import { isTextExtension } from '../../security/sniff/textFormats.js';
import { contentFileValidation } from '../lumiInternals.js';
import { rememberRefusal } from './packageFileRefusals.js';

/** Whether Lumi's refusal is only that a text file's first characters look like another type. */
const isOursToDecide = (error: unknown, name: string): boolean =>
  error instanceof H5pError &&
  error.clientErrorId === 'file-type-mismatch' &&
  isTextExtension(fileExtension(name));

let installed = false;

/**
 * Wraps Lumi's two content checks, for every editor of this process.
 * @throws Error when Lumi no longer has them under these names.
 * @spec SEC-002
 */
export function useFittedContentCheck(): void {
  if (installed) return;
  const { validateContent, validateFileContent } = contentFileValidation;
  if (typeof validateContent !== 'function' || typeof validateFileContent !== 'function')
    throw new Error(
      'h5p-server has moved its content check (contentFileValidation.js); see lumiContentCheck.ts',
    );
  contentFileValidation.validateContent = async (file) => {
    try {
      await validateContent(file);
    } catch (error) {
      if (!isOursToDecide(error, file.name)) throw error;
    }
  };
  contentFileValidation.validateFileContent = async (path, originalName) => {
    try {
      await validateFileContent(path, originalName);
    } catch (error) {
      const name = originalName ?? path;
      if (isOursToDecide(error, name)) return;
      if (error instanceof H5pError)
        rememberRefusal(
          path,
          new RejectedUploadError('upload.file.typeMismatch', { extension: fileExtension(name) }),
        );
      throw error;
    }
  };
  installed = true;
}
