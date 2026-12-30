/**
 * neededLibraries — refuses an activity while a library it needs is not installed: one it names, or one that library
 * depends on.
 *
 * Why: Lumi passes over a missing library without a word. The player page then lacks the library's scripts and is
 *      blank or half built, and a save or a package leaves the library out of the activity's list, so the activity
 *      stays broken when the library is back. Here the person is told instead, and nothing is stored or sent (D-238).
 * Spec: H5P-004, H5P-006, PROD-012
 * Invariants:
 *   - The refusal is 409 `hvl:activity-libraries-missing`, one for opening, saving, copying and downloading. It names
 *     `MAX_NAMED` libraries at most; a learner gets a page without names (../../http/routes/playerRoutes.ts).
 *   - Every reader of an activity's parameters asks the library manager for the semantics of the main library and of
 *     each piece. With `refuseMissingLibraries` that question is refused, so the save, the save gate of a published
 *     activity, the editor's form, a copy, a package and the player page all meet the same rule before they go on. A
 *     type or piece the service refuses anyway keeps its own refusal, which comes first.
 *   - Only a missing `library.json` counts as missing. A file that cannot be read or parsed is a fault and is thrown
 *     as one, so a disk that does not answer never looks like a library nobody installed.
 *   - The records come from the storage's cache (../storage/libraryStorageFactory.ts), which never keeps a miss: the
 *     activity opens again with the first request after the library is back.
 *   - The editor's manager also asks for what the editor needs of each library, since a form without it lacks fields
 *     and a package carries it. The player's does not: such a library does not stop a reader.
 *   - Limit: an author who chooses a content type or a piece that needs a missing library gets no message. H5P's
 *     `ns.loadLibrary` (h5p/editor/scripts/h5peditor.js) writes the 409 to the browser's console only, and the form
 *     keeps its waiting text. A new activity of that type cannot be saved; one with such a piece is saved without it.
 *   - Limit: only what the parameters name is looked for, with what those libraries preload. A library that stands only
 *     in the activity's stored list, that only an add-on needs, or that another library loads while it runs
 *     (`dynamicDependencies`; none of the shipped ones does) stops nobody.
 * Collaborators: ./packageLibraryCheck.ts (how libraries are named), ../H5pEditorFactory.ts and ../H5pPlayerFactory.ts
 *   (install it), ../../lti/http/ltiErrorPages.ts,
 *   ../storage/ReinstallableLibraryStorage.ts (the folders without `library.json`, and the log line about them).
 * Tests: apps/server/test/h5p/libraries/neededLibraries.test.ts, apps/server/test/http/unfinishedLibrary.int.test.ts,
 *   apps/server/test/http/unfinishedLibraryOfBook.int.test.ts
 */
import {
  H5pError,
  type H5PPlayer,
  type IContentStorage,
  type ILibraryName,
  type LibraryManager,
} from '@lumieducation/h5p-server';
import { HttpError } from '../../http/HttpError.js';
import { libraryLabel, named, wholeName } from './packageLibraryCheck.js';

/** The machine code of the refusal. */
export const LIBRARIES_MISSING_CODE = 'hvl:activity-libraries-missing';

/**
 * Tells whether an error is the refusal of this module.
 * @param error - Anything thrown.
 * @returns True for `hvl:activity-libraries-missing`.
 */
export const isLibrariesMissing = (error: unknown): boolean =>
  error instanceof HttpError && error.errorCode === LIBRARIES_MISSING_CODE;

/**
 * Refuses unless the libraries, and every library they depend on, are installed.
 * @param manager - Lumi's library manager.
 * @param libraries - The libraries to start from.
 * @param options - `forEditing`: also look at what the editor needs of each library.
 * @throws HttpError 409 `hvl:activity-libraries-missing`, with the names; Lumi's 500 when a library cannot be read.
 * @spec H5P-004
 */
export async function assertLibrariesInstalled(
  manager: Pick<LibraryManager, 'getLibrary'>,
  libraries: readonly ILibraryName[],
  options: { readonly forEditing?: boolean } = {},
): Promise<void> {
  const seen = new Set<string>();
  const missing: string[] = [];
  const pending = [...libraries];
  for (let library = pending.pop(); library !== undefined; library = pending.pop()) {
    const name = wholeName(library);
    if (seen.has(name)) continue;
    seen.add(name);
    const record = await manager.getLibrary(library, undefined, { throwOnError: true });
    if (!record) missing.push(libraryLabel(library));
    else {
      pending.push(...(record.preloadedDependencies ?? []));
      if (options.forEditing) pending.push(...(record.editorDependencies ?? []));
    }
  }
  if (missing.length === 0) return;
  const params = { libraries: named(missing) };
  throw new HttpError(409, 'h5p.activityLibrariesMissing', params, LIBRARIES_MISSING_CODE);
}

// UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/DependencyGetter.ts
// (addDependenciesRecursive) and H5PPlayer.ts there (getMetadataRecursive) pass over a missing library. This module can
// go when both refuse it, the player before it builds a page and the editor before it stores anything.
/**
 * Makes a library manager give the semantics of a library only when nothing the library needs is missing.
 * @param manager - The manager; its `getSemantics` is replaced on this instance.
 * @param options - `forEditing`: the editor's own needs count too.
 * @spec H5P-004
 */
export function refuseMissingLibraries(
  manager: LibraryManager,
  options: { readonly forEditing?: boolean } = {},
): void {
  const getSemantics = manager.getSemantics.bind(manager);
  manager.getSemantics = async (library, rawCache) => {
    await assertLibrariesInstalled(manager, [library], options);
    return getSemantics(library, rawCache);
  };
}

/**
 * Makes a render that fails because the activity's own content type is missing give the refusal instead of a fault.
 * @param player - The player; its `render` is replaced on this instance. A missing library that is not the content type
 *   does not make Lumi's render fail; it is found when the page's parameters are read by their semantics.
 * @param manager - A library manager on the player's libraries.
 * @param contentStorage - Where the activity's list of libraries is stored.
 * @spec H5P-004
 */
export function refusePlayWithoutLibraries(
  player: H5PPlayer,
  manager: LibraryManager,
  contentStorage: Pick<IContentStorage, 'getMetadata'>,
): void {
  const render = player.render.bind(player);
  player.render = async (contentId, actingUser, language, options) => {
    try {
      return await render(contentId, actingUser, language, options);
    } catch (error) {
      // SECURITY: Lumi's own refusals, among them the one of an activity this person may not see, are kept as they are.
      if (error instanceof H5pError) throw error;
      const { preloadedDependencies } = await contentStorage.getMetadata(contentId, actingUser);
      await assertLibrariesInstalled(manager, preloadedDependencies);
      throw error;
    }
  };
}
