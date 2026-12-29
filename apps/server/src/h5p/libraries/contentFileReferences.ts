/**
 * contentFileReferences — the file paths a package's content.json points at, and the rule that they stay inside
 * the package's `content/` folder.
 *
 * Why: when Lumi imports a package it copies each referenced file with `path.join(packageDir, 'content',
 *      reference)` and then runs the file checks and the malware scan on that path
 *      (ContentStorer.copyFromDirectoryToTemporary). The zip guard only checks entry names, so a `path` of
 *      `../../x.png` in content.json would make Lumi read, and store as the author's, a file outside the
 *      package. Every reference is checked before Lumi sees the package.
 *      A reference that names a folder instead of a file is refused here too: Lumi refuses it, but names nothing.
 * Spec: SEC-005, SEC-002
 * Invariants:
 *   - Every string under a `path` key counts as a reference (Lumi's file objects are `{ path, mime, … }`). Only
 *     a lower-case `http://` or `https://` prefix is skipped as a web URL; Lumi skips one with capitals too.
 *   - A reference with a backslash, a leading `/`, a drive letter or a `..` segment is refused.
 *   - A reference to a file the package carries is also refused when the storage would refuse its spelling
 *     (`isStorableFileName`: an empty or `.` segment, a control character): Lumi copies such a file into the
 *     storage under the reference's own spelling, so the answer is given here, before anything is unpacked, never
 *     by the storage in the middle of the copy (D-118). A reference to a file the package does not carry is never
 *     stored (Lumi clears it or keeps it as a link), so its spelling is not judged.
 *   - A folder counts only when a file in it is unpacked; any other name that is no file is a missing file, as above.
 *   - An empty reference is no reference: Lumi ignores it, and so does this check. One that is only `#tmp` is refused.
 *   - Iterative, so deeply nested parameters cannot overflow the stack.
 * Collaborators: ./packageManifest.ts (reads content.json and calls the check), ../../security/zipEntryGuard.ts,
 *   ../storage/storableFileName.ts (the storage's name rule).
 * Tests: apps/server/test/h5p/libraries/contentFileReferences.test.ts,
 *   apps/server/test/h5p/libraries/packageManifest.test.ts, apps/server/test/http/packageImport.int.test.ts,
 *   apps/server/test/http/packageImportOpenFiles.int.test.ts,
 *   apps/server/test/http/packageImportFileTypes.int.test.ts
 */
import { posix } from 'node:path';
import { ZipRejectedError } from '../../security/zipEntryGuard.js';
import { isStorableFileName } from '../storage/storableFileName.js';

// SECURITY: case-sensitive, so stricter than Lumi's test, which takes a scheme in capitals for a URL too. An address
// such as `HTTPS://../x` goes through the checks below like any file name.
// UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.23/packages/h5p-server/src/ContentFileScanner.ts
// (urlRegExp). What is skipped here must be skipped there too: check it on every Lumi upgrade.
const WEB_URL = /^https?:\/\//;

/**
 * Collects every `path` string in content parameters.
 * @param params - Parsed content.json.
 * @returns The paths, in no particular order.
 */
export function contentFilePaths(params: unknown): string[] {
  const paths: string[] = [];
  const pending: unknown[] = [params];
  while (pending.length > 0) {
    const node = pending.pop();
    if (typeof node !== 'object' || node === null) continue;
    for (const [key, value] of Object.entries(node)) {
      if (key === 'path' && typeof value === 'string') paths.push(value);
      else pending.push(value);
    }
  }
  return paths;
}

/**
 * Finds the folders the unpacked files lie in.
 * @param files - Entry names of the files that are unpacked.
 * @returns Tells whether an entry name, with or without a slash at its end, is such a folder.
 */
export function folderLookup(files: readonly string[]): (entryName: string) => boolean {
  // WHY: sorted and searched by halves, because a package may hold thousands of files and as many references.
  const sorted = [...files].sort();
  return (entryName) => {
    const folder = `${entryName.replace(/\/$/, '')}/`;
    let [from, to] = [0, sorted.length];
    while (from < to) {
      const middle = (from + to) >> 1;
      if ((sorted[middle] as string) < folder) from = middle + 1;
      else to = middle;
    }
    return sorted[from]?.startsWith(folder) === true;
  };
}

/**
 * Refuses references that would leave the package's content folder, that name a folder in it, or that name a
 * carried file in a spelling the storage would refuse.
 * @param paths - Paths from content.json.
 * @param isCarried - Tells whether the package carries a file under this entry name (`content/...`, as
 *   `path.join` spells it); without it every reference counts as carried.
 * @param isFolder - Tells whether an entry name is a folder of the unpacked package; without it none is.
 * @throws ZipRejectedError `upload.archive.unsafePath` or `upload.package.folderAsFile`, naming the first such path.
 */
export function assertContentFilesInside(
  paths: readonly string[],
  isCarried: (entryName: string) => boolean = () => true,
  isFolder: (entryName: string) => boolean = () => false,
): void {
  for (const raw of paths) {
    if (raw === '' || WEB_URL.test(raw)) continue;
    const path = raw.replace(/#tmp$/, '');
    const leaves =
      path === '' ||
      path.includes('\\') ||
      path.startsWith('/') ||
      /^[a-zA-Z]:/.test(path) ||
      path.split('/').some((segment) => segment === '..');
    // SECURITY: the same join Lumi uses to find the file; what it finds, it stores under the reference's spelling.
    const entryName = posix.join('content', path);
    if (!leaves && isFolder(entryName))
      throw new ZipRejectedError('upload.package.folderAsFile', { entry: raw });
    const unstorable = !leaves && !isStorableFileName(path) && isCarried(entryName);
    if (leaves || unstorable) throw new ZipRejectedError('upload.archive.unsafePath', { entry: raw });
  }
}
