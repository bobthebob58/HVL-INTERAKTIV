/**
 * pointerRepo — builds the throw-away repositories of the tests of the papers' pointers.
 *
 * Why: each rule of ../lib/sourcePointers.mjs is easiest to read next to a paper of one line and a code file of
 *      three. Building them in code keeps the example inside the test.
 * Spec: NFR-004
 * Invariants:
 *   - Every tree is `<a folder of its own under the OS temp directory>/repo`, so a test may write beside the
 *     repository without touching the shared temp folder; `removePointerRepos()` removes them all.
 *   - `recorded` writes the record of what the paper points at, before the test changes anything.
 * Collaborators: ../lib/sourcePointerRecording.mjs, the sourcePointer*.test.mjs files.
 * Tests: this helper is exercised by every sourcePointer*.test.mjs file.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { recordPointers } from '../lib/sourcePointerRecording.mjs';

/** The one paper of a tree, in a held folder. */
export const PAPER = 'docs/assurance/paper.md';
/** The one code file of a tree; a paper writes it as `src/a.ts`. */
export const CODE = 'apps/server/src/a.ts';
const made = [];

/**
 * Writes one file of a tree.
 * @param {string} root - The tree.
 * @param {string} path - The file, from the root.
 * @param {string} text - Its text.
 * @returns {void}
 */
export function write(root, path, text) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

/**
 * Reads one file of a tree.
 * @param {string} root - The tree.
 * @param {string} path - The file, from the root.
 * @returns {string} Its text.
 */
export const read = (root, path) => readFileSync(join(root, path), 'utf8');

/**
 * A throw-away repository holding the given files.
 * @param {Record<string, string>} files - Path to text.
 * @returns {string} The tree's folder.
 */
export function repo(files) {
  const base = mkdtempSync(join(tmpdir(), 'hvli-pointers-'));
  made.push(base);
  const root = join(base, 'repo');
  for (const [path, text] of Object.entries({ 'tools/doc-lint/keep.txt': '', ...files }))
    write(root, path, text);
  return root;
}

/**
 * A repository with one paper and the record of what it points at.
 * @param {string} paper - The paper's text.
 * @param {Record<string, string>} files - The other files, path to text.
 * @returns {string} The tree's folder.
 */
export function recorded(paper, files) {
  const root = repo({ [PAPER]: paper, ...files });
  recordPointers(root);
  return root;
}

/**
 * The text of a file with the given lines.
 * @param {...string} lines - The lines.
 * @returns {string} The lines, each ended.
 */
export const code = (...lines) => `${lines.join('\n')}\n`;

/**
 * Removes every tree made so far.
 * @returns {void}
 */
export const removePointerRepos = () =>
  made.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true }));
