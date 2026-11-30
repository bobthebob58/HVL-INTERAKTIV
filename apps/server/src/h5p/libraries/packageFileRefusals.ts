/**
 * packageFileRefusals — names the content file that the file check refused during a package import.
 *
 * Why: D-172 (SEC-002). Lumi checks each content file of an imported package, first for malware and then with our
 *      file check (`FileTypeSniffer`), but it turns any refusal of the file check into a general
 *      `upload-validation-error`, so an author whose package held, say, text in a `.png` got «bad request» with no
 *      file named. Lumi's order and rules stay; the refusal is remembered on its way past and named afterwards.
 * Spec: SEC-002, SEC-001
 * Invariants:
 *   - Nothing is refused or accepted here that the file check does not refuse or accept: the same files, the same
 *     order (malware scan first, SEC-006), the same import stopped; only the message changes.
 *   - A refusal is remembered only inside an import (`AsyncLocalStorage`), one record per import, and only the first;
 *     two imports at once never see each other's file. Outside an import a refusal passes unchanged.
 *   - Lumi's general error becomes the package message only when this import recorded a refusal; every other error
 *     passes unchanged.
 *   - The name is the package's own (`content/…`), cut from the unpacked file's path; never a path of the server.
 * Collaborators: ../H5pEditorFactory.ts (wraps the editor's sanitisers and its `uploadPackage`),
 *   ../../security/FileTypeSniffer.ts, ../../http/h5pErrorResponse.ts (answers a ZipRejectedError in the author's
 *   language).
 * Tests: apps/server/test/h5p/libraries/packageFileRefusals.test.ts,
 *   apps/server/test/http/packageImportFileTypes.int.test.ts
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { tmpdir } from 'node:os';
import { basename, sep } from 'node:path';
import { H5pError, type IFileSanitizer } from '@lumieducation/h5p-server';
import { RejectedUploadError } from '../../security/RejectedUploadError.js';
import { ZipRejectedError } from '../../security/zipEntryGuard.js';

/** Anything with Lumi's package import: the editor, or a stand-in in tests. */
export interface PackageImporting<A extends unknown[], R> {
  /** Lumi's `H5PEditor.uploadPackage`, or the stand-in's. */
  uploadPackage(...args: A): Promise<R>;
}

interface ImportRecord {
  refusal?: { readonly file: string; readonly error: RejectedUploadError };
}

const imports = new AsyncLocalStorage<ImportRecord>();

/** The file's name as the package names it: from its `content/` folder on, else its own name. */
function entryOf(file: string): string {
  const marker = `${sep}content${sep}`;
  const at = file.indexOf(marker, tmpdir().length);
  const entry = at < 0 ? basename(file) : file.slice(at + 1);
  return entry.split(sep).join('/');
}

/** The package message for a refusal of the file check. */
function packageRefusal(error: RejectedUploadError, entry: string): ZipRejectedError {
  const extension = String(error.params.extension ?? '');
  if (error.messageKey === 'upload.file.svgNotAccepted')
    return new ZipRejectedError('upload.package.svgNotAccepted', { entry });
  if (error.messageKey === 'upload.file.notAllowed')
    return new ZipRejectedError('upload.package.fileNotAllowed', { entry, extension });
  return new ZipRejectedError('upload.package.typeMismatch', { entry, extension });
}

/**
 * Wraps a file check so that, inside a package import, its first refusal is remembered with the file.
 * @param sanitizer - The file check (`FileTypeSniffer`).
 * @returns A check with the same name, the same results and the same refusals.
 * @spec SEC-002
 */
export function recordingRefusals(sanitizer: IFileSanitizer): IFileSanitizer {
  return {
    name: sanitizer.name,
    sanitize: async (file) => {
      try {
        return await sanitizer.sanitize(file);
      } catch (error) {
        const record = imports.getStore();
        if (record && !record.refusal && error instanceof RejectedUploadError)
          record.refusal = { file, error };
        throw error;
      }
    },
  };
}

/**
 * Makes an editor's package import answer a refused content file with its name.
 * @param editor - The editor; its `uploadPackage` is replaced on this instance.
 * @spec SEC-002
 */
export function nameRefusedPackageFiles<A extends unknown[], R>(editor: PackageImporting<A, R>): void {
  const upload = editor.uploadPackage.bind(editor);
  editor.uploadPackage = (...args: A) => {
    const record: ImportRecord = {};
    return imports.run(record, async () => {
      try {
        return await upload(...args);
      } catch (error) {
        const refused = error instanceof H5pError && error.errorId === 'upload-validation-error';
        // SECURITY: the refusal is the same; the author is told which file it was, in the package's own words.
        if (refused && record.refusal)
          throw packageRefusal(record.refusal.error, entryOf(record.refusal.file));
        throw error;
      }
    });
  };
}
