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
 *   - The repository's own files are the ones git tracks or would track, for every path: fetched H5P files and
 *     built output differ from machine to machine, and a path must mean the same file everywhere. Outside a git
 *     checkout every file counts except those in `SKIPPED`. The list is read once per run (`forgetFiles`).
 *   - A path written as a package's or another project's file (`node_modules/…`, `LUMI/…`, `CORE/…`) names
 *     nothing and is no problem. Any other path that ends like a file (`.ts`, `.md`, `.yml` …) and names no file
 *     here reads as one of ours, mistyped or gone (`readsAsOurFile`).
 * Collaborators: ./sourcePointerMentions.mjs, ./sourcePointers.mjs.
 * Tests: tools/doc-lint/test/sourcePointerForms.test.mjs, tools/doc-lint/test/sourcePointerEdges.test.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Where a path that is not written from the repository root is looked for, in this order. */
export const PATH_ROOTS = ['', 'apps/server/', 'apps/server/src/', 'apps/web/', 'apps/web/src/'];
/** Folders that are never searched outside a git checkout: their files are fetched, built or generated. */
const SKIPPED = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'coverage', 'var', 'generated']);
/** The endings of the files a paper points at; a host name with a port (`hvl.no:443`) has none of them. */
const FILE_ENDING = /\.(?:[cm]?[jt]sx?|json|md|ya?ml|sh|css|sql|prisma|html|txt|toml)$/;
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

/** The repository's own files: every path, and the paths by file name. */
function ownFiles(root) {
  if (!filesOfRoot.has(root)) {
    const paths = existsSync(join(root, '.git')) ? fromGit(root) : walked(root, '');
    const names = new Map();
    for (const path of paths) {
      const name = path.slice(path.lastIndexOf('/') + 1);
      names.set(name, [...(names.get(name) ?? []), path]);
    }
    filesOfRoot.set(root, { paths: new Set(paths), names });
  }
  return filesOfRoot.get(root);
}

const isPackaged = (written) => written.includes('node_modules/') || /^(?:LUMI|CORE)\//.test(written);

/**
 * Every file a written path could name.
 * @param {string} root - The repository's folder.
 * @param {string} written - The path as the paper writes it.
 * @returns {string[]} Paths from the root: none when it is no file here, several when the path fits several files.
 */
export function pathCandidates(root, written) {
  if (isPackaged(written)) return [];
  // SECURITY: a path is only ever looked up in the list of the repository's own files, never on disk, so a path
  // that climbs (`../x`) or starts at the file system's root names nothing: no file outside the repository can
  // be read, printed by `pointers:list` or written into the record.
  const { paths, names } = ownFiles(root);
  if (written.startsWith('./')) return paths.has(written.slice(2)) ? [written.slice(2)] : [];
  const rooted = PATH_ROOTS.map((prefix) => prefix + written).filter((path) => paths.has(path));
  if (rooted.length > 0 || written.includes('/')) return rooted;
  return names.get(written) ?? [];
}

/**
 * Whether a written path that names no file here still reads as a file of this repository.
 * @param {string} written - The path as the paper writes it.
 * @returns {boolean} True when it ends like a file and is not written as a package's file.
 */
export const readsAsOurFile = (written) => !isPackaged(written) && FILE_ENDING.test(written);
