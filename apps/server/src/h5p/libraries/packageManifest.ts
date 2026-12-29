/**
 * packageManifest — reads what an .h5p package declares, without extracting it.
 *
 * Why: before Lumi unpacks an author's package, the server must know its main library (only the ten types,
 *      `H5P-002`) and which library versions it carries (`SEC-003`: never install or swap code for non-admins).
 *      Reading `h5p.json` and the top-level `library.json` files straight from the zip answers both.
 * Spec: SEC-003, H5P-002, SEC-005
 * Invariants:
 *   - Run after `inspectZip`, so names, sizes and entry counts are already checked.
 *   - Only `h5p.json` and `<folder>/library.json` (each at most `MAX_MANIFEST_BYTES`) and `content/content.json`
 *     (at most the upload limit) are read. `content/` is no library folder: Lumi installs nothing from it, so a
 *     `library.json` there is one of the activity's files.
 *   - A package without a readable `h5p.json` naming a main library is refused as "not an H5P package".
 *   - A version number is a whole number from 0 to 99999, as a number or as text without a leading zero; anything
 *     else is no version: Lumi reads the text as it stands, so `"01"` would name a folder that does not exist.
 *     The main library's version is that of the first `preloadedDependencies` entry that names it (D-195).
 *   - Every library h5p.json lists (preloaded, editor and dynamic dependencies) has a name and a version that can
 *     be read, or the package is refused as "not an H5P package": what this reads is what Lumi goes by.
 *   - `h5p.json` and `content/content.json` each hold a JSON object, and each of the three dependency lists is a
 *     list when it is there (`editorDependencies: null` is none, as Lumi reads it), or the package is refused
 *     the same way: Lumi reads both files again as they are.
 *   - A file reference in content.json that leaves `content/`, that names a folder, or that names a carried file in a
 *     spelling the storage would refuse, is refused (./contentFileReferences.ts), and so is
 *     content.json nested deeper than Lumi's recursive scanners can walk (../semantics/nestingDepth.ts).
 *   - The package file is closed when the function returns or throws, also when an entry could not be read.
 * Collaborators: ../../security/zipEntryGuard.ts (zip reader), ./contentFileReferences.ts,
 *   ./packageLibraryCheck.ts, ./packageMainLibrary.ts, ../HvlH5PEditor.ts, ./LibraryInstaller.ts,
 *   ./seedOrder.ts (what the libraries need).
 * Tests: apps/server/test/h5p/libraries/packageManifest.test.ts,
 *   apps/server/test/h5p/libraries/packageManifestShape.test.ts,
 *   apps/server/test/http/packageImportOpenFiles.int.test.ts
 */
import type yauzl from 'yauzl';
import type { ILibraryName } from '@lumieducation/h5p-server';
import { openZip, readEntries, readEntryBytes, ZipRejectedError } from '../../security/zipEntryGuard.js';
import { MAX_FILE_SIZE } from '../H5pConfigFactory.js';
import { assertContentBudget } from '../semantics/contentBudget.js';
import { assertNestingDepth } from '../semantics/nestingDepth.js';
import { isUnpackedContentFile } from './checkedPackageReading.js';
import { assertContentFilesInside, contentFilePaths, folderLookup } from './contentFileReferences.js';

/** Largest manifest file read (library.json and h5p.json are a few kilobytes). */
export const MAX_MANIFEST_BYTES = 1024 * 1024;

/** A library folder inside a package, with its full version. */
export interface PackageLibrary extends ILibraryName {
  /** Patch version from its library.json. */
  readonly patchVersion: number;
}

/** What a package declares. */
export interface PackageManifest {
  /** Main library machine name from h5p.json, e.g. `H5P.MultiChoice`. */
  readonly mainLibrary: string;
  /** The main library with its major and minor version, from `preloadedDependencies`; none when not listed there. */
  readonly mainLibraryVersion?: ILibraryName;
  /** Every library h5p.json lists as a preloaded, editor or dynamic dependency. */
  readonly dependencies: readonly ILibraryName[];
  /** Library folders the package carries (code an install would add or replace). */
  readonly libraries: readonly PackageLibrary[];
  /** The parsed content/content.json, when the package has one. */
  readonly content?: Record<string, unknown>;
}

const notH5p = (): ZipRejectedError => new ZipRejectedError('upload.package.notH5p');

function readText(zip: yauzl.ZipFile, entry: yauzl.Entry, maxBytes = MAX_MANIFEST_BYTES): Promise<string> {
  if (entry.uncompressedSize > maxBytes) return Promise.reject(notH5p());
  return readEntryBytes(zip, entry).then(
    (bytes) => bytes.toString('utf8'),
    () => Promise.reject(notH5p()),
  );
}

const parse = (text: string): unknown => {
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw notH5p();
  }
};

/** h5p.json or content.json as the object H5P writes; Lumi reads the file again as it is, whatever it holds. */
function parseObject(text: string): Record<string, unknown> {
  const value = parse(text);
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw notH5p();
  return value as Record<string, unknown>;
}

// UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/schemas/library-name-schema.json
// takes two forms: a number from 0 to 99999, or one to five digits as text, which H5P's PHP platforms write. Read
// here as a whole number either way; text with a leading zero is no version, since Lumi looks it up as written (D-195).
function versionOf(value: unknown): number | undefined {
  if (typeof value === 'string') return /^(0|[1-9][0-9]{0,4})$/.test(value) ? Number(value) : undefined;
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 99999
    ? (value as number)
    : undefined;
}

/**
 * Reads a library's name and version, from its library.json or from an entry of a dependency list.
 * @param json - The parsed value.
 * @returns The library, with patch version 0 when none is stated; undefined when it has no readable name or version.
 */
export function toLibrary(json: unknown): PackageLibrary | undefined {
  if (typeof json !== 'object' || json === null) return undefined;
  const { machineName, majorVersion, minorVersion, patchVersion } = json as Record<string, unknown>;
  const major = versionOf(majorVersion);
  const minor = versionOf(minorVersion);
  if (typeof machineName !== 'string' || major === undefined || minor === undefined) return undefined;
  return {
    machineName,
    majorVersion: major,
    minorVersion: minor,
    patchVersion: versionOf(patchVersion) ?? 0,
  };
}

/**
 * Reads h5p.json and the top-level library.json files of a package.
 * @param path - Path of the .h5p file.
 * @param onLibrary - Called with each library folder's name and its parsed library.json, for a caller that needs more
 *   of it than its version; none of it is kept, because an author's package can hold thousands.
 * @returns The main library, the libraries the package carries and its parsed content.json.
 * @throws ZipRejectedError `upload.package.notH5p` when h5p.json is missing or unreadable, when it or
 *   content.json is no JSON object, and when a dependency list is no list or holds an entry that cannot be read;
 *   `upload.archive.unsafePath` when content.json points at a file outside `content/`, and
 *   `upload.package.folderAsFile` when it points at a folder.
 */
export async function readPackageManifest(
  path: string,
  onLibrary?: (folder: string, json: unknown) => void,
): Promise<PackageManifest> {
  const zip = await openZip(path);
  let h5pJson: Record<string, unknown> | undefined;
  const libraries: PackageLibrary[] = [];
  const carried = new Set<string>();
  let references: string[] = [];
  let content: Record<string, unknown> | undefined;
  try {
    for await (const entry of readEntries(zip)) {
      const name = entry.fileName.replace(/\\/g, '/');
      carried.add(name);
      if (name === 'h5p.json') h5pJson = parseObject(await readText(zip, entry));
      else if (name === 'content/content.json') {
        content = parseObject(await readText(zip, entry, MAX_FILE_SIZE));
        assertNestingDepth(content);
        assertContentBudget(content);
        references = contentFilePaths(content);
      } else if (/^(?!content\/)[^/]+\/library\.json$/.test(name)) {
        const json = parse(await readText(zip, entry));
        onLibrary?.(name.slice(0, name.indexOf('/')), json);
        const library = toLibrary(json);
        if (library) libraries.push(library);
      }
    }
  } finally {
    zip.close();
  }
  // WHY: after the loop, so the check knows every file the package carries, wherever content.json sits in it.
  const isFolder = folderLookup([...carried].filter(isUnpackedContentFile));
  assertContentFilesInside(references, (entryName) => carried.has(entryName), isFolder);
  if (!h5pJson || typeof h5pJson.mainLibrary !== 'string') throw notH5p();
  const mainLibrary = h5pJson.mainLibrary;
  const listed = (key: string): unknown[] => {
    const list: unknown = h5pJson[key];
    // WHY: Lumi joins the three lists as they are. Its schema refuses the other two when they are no list; an
    // `editorDependencies` that is no list ends its import with a TypeError, and only `null` there it reads as none.
    if (list === undefined || (list === null && key === 'editorDependencies')) return [];
    if (!Array.isArray(list)) throw notH5p();
    return list;
  };
  const dependencies = ['preloadedDependencies', 'editorDependencies', 'dynamicDependencies']
    .flatMap(listed)
    .map(toLibrary);
  if (dependencies.includes(undefined)) throw notH5p();
  // WHY: the first entry that names the main library, the one the editor's form goes by (../editorFormReads.ts).
  const main = toLibrary(
    listed('preloadedDependencies').find(
      (d) => (d as { machineName?: unknown } | null)?.machineName === mainLibrary,
    ),
  );
  return {
    mainLibrary,
    ...(main ? { mainLibraryVersion: main } : {}),
    dependencies: dependencies.filter((library) => library !== undefined),
    libraries,
    ...(content ? { content } : {}),
  };
}
