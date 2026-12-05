/**
 * gitObjects — reads files from git's objects for the comment-only proof: the files of the last commit (HEAD), and the
 * contents of files by the ids of their contents.
 *
 * Why: the proof speaks for the commit that will be pushed, so it reads that commit, not the working tree. Reading a
 *      file's contents by its id means a file name never has to be handed back to git (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - `headFiles` lists every file of HEAD with its mode and content id, submodule pointers left out. A name that is
 *     not UTF-8 is written out as `shownName` writes it (./gitRun.mjs), each byte that is not printable ASCII as \xNN
 *     with two hexadecimal digits and each backslash doubled; such a name can name no file the proof compares, since
 *     the proof refuses a changed file whose name is not UTF-8.
 *   - `blobsOf` reads every id in one run of git and fails when one is missing or is not a file's contents.
 * Collaborators: ./gitRun.mjs (running git); ../commentOnly.mjs (the caller, which also hands `blobsOf` to
 *   ./documentReaders.mjs and ./testProjects.mjs as the function that reads files).
 * Tests: tools/doc-lint/test/commentOnlyReadDocs.test.mjs, tools/doc-lint/test/commentOnlyGitErrors.test.mjs
 */
import { GitRefusal, git, shownName, splitFields, utf8Text } from './gitRun.mjs';

/**
 * The files of the last commit.
 * @param {string} root - The repository's folder.
 * @returns {{path: string, mode: string, id: string}[]} Each file with its mode and the id of its contents.
 * @throws {GitRefusal} When git fails.
 */
export function headFiles(root) {
  const files = [];
  for (const field of splitFields(git(root, ['ls-tree', '-r', '-z', '--full-tree', 'HEAD']))) {
    const tab = field.indexOf(0x09);
    const [mode, type, id] = field.subarray(0, tab).toString('latin1').split(' ');
    const name = field.subarray(tab + 1);
    if (type === 'blob') files.push({ path: utf8Text(name) ?? shownName(name), mode, id });
  }
  return files;
}

/**
 * The contents of blobs, read by their ids in one run of git.
 * @param {string} root - The repository's folder.
 * @param {string[]} ids - The blobs' full ids.
 * @returns {Map<string, Buffer>} Each id with its bytes.
 * @throws {GitRefusal} When git fails or a blob is missing.
 */
export function blobsOf(root, ids) {
  const unique = [...new Set(ids)];
  const blobs = new Map();
  if (unique.length === 0) return blobs;
  const output = git(root, ['cat-file', '--batch'], `${unique.join('\n')}\n`);
  for (let at = 0; at < output.length;) {
    const headerEnd = output.indexOf(0x0a, at);
    const [id, type, size] = output.subarray(at, headerEnd).toString('latin1').split(' ');
    if (type !== 'blob') throw new GitRefusal(`✗ git cat-file failed: ${id} ${type}`);
    const start = headerEnd + 1;
    blobs.set(id, output.subarray(start, start + Number(size)));
    at = start + Number(size) + 1;
  }
  return blobs;
}
