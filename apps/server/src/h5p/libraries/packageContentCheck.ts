/**
 * packageContentCheck — an author's package is imported only when its content can be read as its library's
 * semantics describe, and every piece in it is installed.
 *
 * Why: Lumi's importer walks the package's content.json by the semantics to find its files, and assumes every
 *      value has the JSON type of its field; a list that is an object, say, ends its walk with a TypeError, which
 *      reaches the author as a server fault. A save refuses such content with 400 before Lumi reads it
 *      (../semantics/paramsWalker.ts); this does the same for an import (D-124). The same walk meets every piece
 *      the content holds, so it also names the ones that are not installed, where Lumi answers «not found» (D-195).
 * Spec: PROD-012, SEC-005, SEC-003
 * Invariants:
 *   - Content whose values do not have the JSON types Lumi's scanners read is refused with 400
 *     `hvl:invalid-params`, before the importer runs.
 *   - A piece in a field of its type whose library is not installed in that major and minor version is refused
 *     with 403 `hvl:package-libraries-not-installed`, which names each such library once; the walk does not
 *     go into it, and ends when more are found than a refusal names. A `library` value under a key no type
 *     describes is not looked at: the cleaning for the editor's form leaves it out.
 *   - A piece whose `library` value is set and is not text that reads as a name with a version (`H5P.Name 1.2`)
 *     is refused with 400 `hvl:invalid-params`, which names its place and not the value. Lumi's importer refuses
 *     most such pieces too, but quotes the value in its message; a list of one name it reads as that name, and
 *     the walks here do not go into it. Nothing else refuses either in content the editor sends back.
 *   - A piece HVL does not offer but has installed is no reason to refuse here: the save refuses it (D-124).
 * Collaborators: ./packageManifest.ts (the parsed content), ./packageLibraryCheck.ts (the refusal),
 *   ../semantics/paramsWalker.ts, ../HvlH5PEditor.ts (non-admin imports).
 * Tests: apps/server/test/h5p/semantics/editorFormParams.int.test.ts,
 *   apps/server/test/h5p/HvlH5PEditor.uploadNames.test.ts, apps/server/test/h5p/uploadedContentFit.test.ts
 */
import { H5pError, LibraryName, type LibraryManager } from '@lumieducation/h5p-server';
import { walkParams, type ParamsVisitor, type SemanticsLookup } from '../semantics/paramsWalker.js';
import { MAX_NAMED, libraryInstalled, libraryLabel, librariesNotInstalled } from './packageLibraryCheck.js';
import type { PackageManifest } from './packageManifest.js';

/** Refuses a piece whose `library` value is set and cannot be read as a name and a version. */
const readablePiece: ParamsVisitor = ({ semantics, value, path }) => {
  const library = semantics.type === 'library' ? (value as { library?: unknown } | null)?.library : undefined;
  if (library === undefined) return;
  try {
    // WHY: Lumi's reader turns a list into text first, so a list of one name would pass and be walked by no one.
    if (typeof library !== 'string') throw new TypeError();
    LibraryName.fromUberName(library, { useWhitespace: true });
  } catch {
    throw new H5pError('hvl:invalid-params', { path }, 400);
  }
};

/**
 * Refuses a package whose content cannot be read as its semantics describe, or holds a piece that is not installed.
 * @param manifest - The package's manifest, with its parsed content.json.
 * @param libraryManager - Lumi's library manager (installed libraries).
 * @throws H5pError `hvl:invalid-params` (400) or `hvl:package-libraries-not-installed` (403).
 * @spec SEC-003
 */
export async function assertReadableContent(
  manifest: PackageManifest,
  libraryManager: LibraryManager,
): Promise<void> {
  const main = manifest.mainLibraryVersion;
  if (!manifest.content || !main) return;
  const installed = new Map<string, boolean>();
  const missing: string[] = [];
  const semanticsOf: SemanticsLookup = async (library) => {
    const key = `${library.machineName} ${library.majorVersion}.${library.minorVersion}`;
    if (!installed.has(key)) {
      installed.set(key, await libraryInstalled(libraryManager, library));
      if (!installed.get(key)) missing.push(libraryLabel(library));
      // WHY: content can name thousands of libraries; one more than a refusal names is enough to end the walk.
      if (missing.length > MAX_NAMED) throw librariesNotInstalled(missing);
    }
    // WHY: no fields, so the walk does not go into a piece whose semantics are not here.
    return installed.get(key) ? libraryManager.getSemantics(library) : [];
  };
  await walkParams(manifest.content, main, semanticsOf, readablePiece);
  if (missing.length > 0) throw librariesNotInstalled(missing);
}
