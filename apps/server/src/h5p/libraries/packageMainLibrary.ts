/**
 * packageMainLibrary — a package is imported only as one of the ten types, listed in its h5p.json with a version.
 *
 * Why: the main library decides everything that follows an import: which semantics the content is checked and
 *      cleaned by, and what the editor opens. H5P's exporters always list it among `preloadedDependencies`, with
 *      its major and minor version. A package that does not would pass the content check and the cleaning unread
 *      (both go by that version), and Lumi's importer ends on it with a TypeError (D-195).
 * Spec: H5P-002, SEC-003
 * Invariants:
 *   - A main library outside the ten types is refused with 403 `hvl:content-type-not-allowed`, for everyone.
 *   - A main library that h5p.json does not list with a version that can be read is refused with 400
 *     `upload.package.notH5p`, for everyone.
 * Collaborators: ./packageManifest.ts (reads the manifest), ../HvlTop10ContentTypeFilter.ts (the ten types),
 *   ../HvlH5PEditor.ts (every import).
 * Tests: apps/server/test/h5p/HvlH5PEditor.upload.test.ts, apps/server/test/h5p/HvlH5PEditor.uploadNames.test.ts,
 *   apps/server/test/http/packageImport.int.test.ts
 */
import { H5pError } from '@lumieducation/h5p-server';
import { ZipRejectedError } from '../../security/zipEntryGuard.js';
import { isAuthorableType } from '../HvlTop10ContentTypeFilter.js';
import type { PackageManifest } from './packageManifest.js';

/**
 * Refuses a package whose main library is not one of the ten types, or is not listed with its version.
 * @param manifest - The package's manifest.
 * @throws H5pError `hvl:content-type-not-allowed` (403); ZipRejectedError `upload.package.notH5p` (400).
 * @spec H5P-002
 */
export function assertImportableMain(manifest: PackageManifest): void {
  if (!isAuthorableType(manifest.mainLibrary)) {
    throw new H5pError('hvl:content-type-not-allowed', { library: manifest.mainLibrary }, 403);
  }
  // SECURITY: without the version no semantics are known, and the content would reach the editor's form unread.
  if (!manifest.mainLibraryVersion) throw new ZipRejectedError('upload.package.notH5p');
}
