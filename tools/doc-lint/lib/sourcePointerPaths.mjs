/**
 * sourcePointerPaths — tells which file of this repository a path in a paper names.
 *
 * Why: the papers write a path in several ways: from the repository root, from `apps/server` (`src/…`), or by the
 *      file's name alone (`ci.yml`). A pointer can be held only when it is known which file it means, and a name
 *      that fits two files must be named, not guessed (D-194).
 * Spec: NFR-004
 * Invariants:
 *   - `./x` is `x` at the repository root and nothing else. Any other path is tried as written and under each of
 *     `PATH_ROOTS`. A name without a folder that is none of those is looked up among the repository's own files.
 *   - A path into `node_modules`, an absolute path, a path with `..` and a path that is no file here name nothing:
 *     they are another project's or a package's file, or lie outside the repository, and are not held or read.
 *   - The repository's own files are the ones git tracks or would track (not the ignored ones: fetched H5P files
 *     and built output differ from machine to machine, and a name must mean the same file everywhere). Outside a
 *     git checkout every file counts except those in `SKIPPED`. The list is read once per run (`forgetFiles`
 *     starts a new run).
 * Collaborators: ./sourcePointers.mjs, ./sourcePointerFixes.mjs.
 * Tests: tools/doc-lint/test/sourcePointers.test.mjs, tools/doc-lint/test/sourcePointerEdges.test.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Where a path that is not written from the repository root is looked for, in this order. */
export const PATH_ROOTS = ['', 'apps/server/', 'apps/server/src/', 'apps/web/', 'apps/web/src/'];
/** Folders that are never searched outside a git checkout: their files are fetched, built or generated. */
const SKIPPED = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'coverage', 'var', 'generated']);
const filesOfRoot = new Map();

/**
 * Whether a path is a file.
 * @param {string} path - The path.
 * @returns {boolean} True for a file, false for a folder or nothing.
 */
export const isFile = (path) => existsSync(path) && statSync(path).isFile();

/**
 * Forgets the list of a repository's files, so the next lookup reads it again.
 * @param {string} root - The repository's folder.
 * @returns {void}
 */
export const forgetFiles = (root) => void filesOfRoot.delete(root);

/** Every file under a folder, from the root, without the skipped folders. */
const walked = (root, folder) =>
  readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = folder ? `${folder}/${entry.name}` : entry.name;
    if (!entry.isDirectory()) return [path];
    return SKIPPED.has(entry.name) ? [] : walked(root, path);
  });

/** The files git tracks or would track. */
const fromGit = (root) =>
  execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
    .split('\0')
    .filter((path) => path !== '' && isFile(join(root, path)));

/** The repository's own files by name: name → paths from the root. */
function filesByName(root) {
  if (!filesOfRoot.has(root)) {
    const names = new Map();
    for (const path of existsSync(join(root, '.git')) ? fromGit(root) : walked(root, '')) {
      const name = path.slice(path.lastIndexOf('/') + 1);
      names.set(name, [...(names.get(name) ?? []), path]);
    }
    filesOfRoot.set(root, names);
  }
  return filesOfRoot.get(root);
}

/**
 * Every file a written path could name.
 * @param {string} root - The repository's folder.
 * @param {string} written - The path as the paper writes it.
 * @returns {string[]} Paths from the root: none when it is no file here, several when the path fits several files.
 */
export function pathCandidates(root, written) {
  // SECURITY: a path that climbs (`..`) or starts at the file system's root could name a file outside the
  // repository, whose text `pointers:list` would print and `pointers:record` would write into the record.
  if (written.includes('node_modules/') || written.startsWith('/') || written.split('/').includes('..'))
    return [];
  if (written.startsWith('./')) return isFile(join(root, written.slice(2))) ? [written.slice(2)] : [];
  const rooted = PATH_ROOTS.map((prefix) => prefix + written).filter((path) => isFile(join(root, path)));
  if (rooted.length > 0 || written.includes('/')) return rooted;
  return filesByName(root).get(written) ?? [];
}
