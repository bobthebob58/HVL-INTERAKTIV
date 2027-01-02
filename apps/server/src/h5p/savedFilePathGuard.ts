/**
 * savedFilePathGuard — refuses, before Lumi writes anything, a save whose file paths would copy files from an
 * activity the saver may not duplicate, or name a file the storage cannot hold.
 *
 * Why: Lumi copies the file behind every `../<id>/<file>` path in a saved activity (H5P's copy and paste, and our
 *      duplicator, D-092). Probe P2 showed what it does without help: it asks only for View, and when that is
 *      refused it still saves the activity with the path emptied; a `#tmp` paste path, or any path our storage
 *      refuses, fails the save with a 400 only after the activity row was written, leaving a half-saved draft. This
 *      guard runs in HvlH5PEditor's save after the sub-content policy and before Lumi, so a refused save writes
 *      nothing.
 * Spec: PROD-007, SEC-008, H5P-006
 * Invariants:
 *   - It finds file references with Lumi's own ContentFileScanner, so it sees exactly the paths Lumi will copy,
 *     nested sub-content included.
 *   - It changes the parameters in one way: the path of a piece that was pasted, copied in the same open form and pasted
 *     again, `../<id>/../<other id>/<file>`, becomes `../<other id>/<file>` before anything is checked (D-248). Lumi
 *     copies from that innermost activity, and the right to copy is asked of the same one.
 *   - A paste-source path (not `#tmp`) needs a UUID source and a storable file name, else 400; and the saver must be
 *     allowed to duplicate the source (`duplicateRules`), else 403. Unknown, invisible and non-duplicable sources
 *     get the same 403, so the answer reveals nothing. The duplicator's own paths pass by construction.
 *   - Every other local path, `#tmp` uploads included, must be a name `assertSafeObjectName` accepts (no `..` or
 *     `.` segment, no empty segment, no leading `/`, no backslash, no control character), else 400. The one
 *     exception is a web address, also one whose scheme has capitals (`Https://…`, e.g. from a tablet keyboard): H5P
 *     plays it as a web address and Lumi never stores it, so it is left to ./semantics/rightsOfUse.ts. Lumi's scanner
 *     passes over such an address, so this guard seldom sees one. A `#tmp` path the scanner reports is always checked.
 * Collaborators: ./editorSaveSteps.ts (builds it and calls `enforce` in HvlH5PEditor's save), ./ownFileNames.ts
 *   (takes the references), ../learningDesign/collaboration/copyFormFiles.ts (rewrites with `nameInnermostSources` and
 *   asks `isAllowedFilePath` before it looks for a form's files), ./pasteSourcePaths.ts, ./storage/s3Objects.ts,
 *   ./permissions/ContentAccessRepository.ts,
 *   ../learningDesign/collaboration/duplicateRules.ts, ../http/h5pErrorResponse.ts (translates both codes).
 * Tests: apps/server/test/h5p/savedFilePathGuard.int.test.ts,
 *   apps/server/test/h5p/pasteOfPaste.int.test.ts, apps/server/test/h5p/pasteOfPaste.browser.int.test.ts,
 *   apps/server/test/learningDesign/collaboration/duplicateFiles.int.test.ts,
 *   apps/server/test/learningDesign/collaboration/copyOfLostFile.int.test.ts
 */
import {
  ContentFileScanner,
  H5pError,
  type ContentParameters,
  type ILibraryName,
  type LibraryManager,
} from '@lumieducation/h5p-server';
import { mayDuplicate } from '../learningDesign/collaboration/duplicateRules.js';
import { isContentUuid } from './contentIds.js';
import { isHvlH5pUser } from './HvlH5pUser.js';
import type { ContentAccessRepository } from './permissions/ContentAccessRepository.js';
import { innermostPastePath, parsePasteSourcePath } from './pasteSourcePaths.js';
import { assertSafeObjectName } from './storage/s3Objects.js';

/** The machine code of a refused file path (400). */
export const UNSAFE_FILE_NAME = 'hvl:unsafe-file-name';
/** The machine code of a refused paste source (403). */
export const PASTE_SOURCE_NOT_ALLOWED = 'hvl:paste-source-not-allowed';

// UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/ContentFileScanner.ts
// (urlRegExp) and H5P.getPath in h5p.js both test the scheme in any case, as this does. Keep in step on a Lumi upgrade.
const WEB_ADDRESS = /^https?:\/\//i;

/** A file reference in the parameters, as Lumi's scanner reports it; its `context.params` is the place it stands. */
export type FileReference = Awaited<ReturnType<ContentFileScanner['scanForFiles']>>[number];

const isStorableName = (name: string): boolean => {
  try {
    assertSafeObjectName(name);
    return true;
  } catch {
    return false;
  }
};

/**
 * Writes each path that goes through several activities as the path from the innermost one, in the parameters the
 * references point into. Every other path, uploads included, is left.
 * @param references - The file references of the parameters.
 * @returns New references with the paths the parameters have now; the ones given keep the paths they had.
 * @example
 * const references = nameInnermostSources(await scanner.scanForFiles(params, library));
 * @spec PROD-007, SEC-008
 */
export const nameInnermostSources = (references: readonly FileReference[]): FileReference[] =>
  references.map((reference) => {
    if (reference.temporary) return reference;
    const filePath = innermostPastePath(reference.filePath);
    if (filePath !== reference.filePath) (reference.context.params as { path: string }).path = filePath;
    return { ...reference, filePath };
  });

/**
 * Tells whether a file path is one a save may name at all, before anyone asks whether the file is there.
 * @param ref - A file reference, as Lumi's scanner reports it and {@link nameInnermostSources} leaves it.
 * @returns False for a path the guard refuses with `hvl:unsafe-file-name`.
 * @example
 * // `../<id>/images/a.png` is allowed; `../<id>/../images/a.png` is not
 * references.every(isAllowedFilePath);
 * @spec SEC-008
 */
export function isAllowedFilePath({ filePath, temporary }: FileReference): boolean {
  // WHY: Lumi copies a `#tmp` path from temporary storage, never from a paste source, whatever it looks like.
  const paste = temporary ? undefined : parsePasteSourcePath(filePath);
  // SECURITY: Lumi's pattern allows `..` in either part, which could reach another key prefix. It is refused, and so
  // is a paste of a paste that was not rewritten: Lumi would copy from another activity than the one asked about.
  if (paste) return isContentUuid(paste.sourceId) && isStorableName(paste.file);
  return isStorableName(filePath) || (!temporary && WEB_ADDRESS.test(filePath));
}

/** Checks the file paths of a save against the paste-source rules and the storage's name rules. */
export class SavedFilePathGuard {
  private readonly scanner: ContentFileScanner;

  /**
   * @param libraryManager - The editor's library manager (semantics for the scan).
   * @param content - The activity facts the permission system also reads.
   */
  constructor(
    libraryManager: LibraryManager,
    private readonly content: ContentAccessRepository,
  ) {
    this.scanner = new ContentFileScanner(libraryManager);
  }

  /**
   * Refuses the save when a file path is unsafe or pastes from an activity the saver may not duplicate.
   * @param params - The parameters about to be saved; a paste of a paste is rewritten in them.
   * @param mainLibrary - Their main library.
   * @param user - The saver, as the editor received them.
   * @returns The file references it allowed, for ./ownFileNames.ts.
   * @throws H5pError `hvl:unsafe-file-name` (400) or `hvl:paste-source-not-allowed` (403).
   * @spec PROD-007
   */
  async enforce(
    params: ContentParameters,
    mainLibrary: ILibraryName,
    user: unknown,
  ): Promise<readonly FileReference[]> {
    const sources = new Set<string>();
    const references = nameInnermostSources(await this.scanner.scanForFiles(params, mainLibrary));
    for (const ref of references) {
      if (!isAllowedFilePath(ref)) throw new H5pError(UNSAFE_FILE_NAME, {}, 400);
      const paste = ref.temporary ? undefined : parsePasteSourcePath(ref.filePath);
      if (paste) sources.add(paste.sourceId.toLowerCase());
    }
    for (const sourceId of sources) {
      // SECURITY: Lumi checks only View and empties what it may not read; copying needs the duplicate rule (D-092).
      const allowed = isHvlH5pUser(user) && mayDuplicate(user, await this.content.factsFor(sourceId));
      if (!allowed) throw new H5pError(PASTE_SOURCE_NOT_ALLOWED, {}, 403);
    }
    return references;
  }
}
