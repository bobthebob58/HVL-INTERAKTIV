/**
 * devContainerRules — holds the dev containers (.devcontainer) to exact versions of what they start from: the image
 * by digest, each feature by exact version or digest.
 *
 * Why: a codespace runs the image and the features its dev container names, with the repository checked out inside.
 *      A tag can be moved by its publisher; a digest cannot. The workflows were held to this (D-145) and the dev
 *      containers were not (SEC-007, D-192).
 * Spec: SEC-007
 * Invariants:
 *   - Every dev container names an `image` that ends in `@sha256:<64 hex digits>`, and names no file to build from
 *     (`build`, `dockerFile`, `dockerComposeFile`), with or without an image: such a file would decide what the
 *     container starts from, and nothing here checks it.
 *   - A `//` comment ends at any line end (line feed, carriage return, U+2028, U+2029): a reader that ends a comment
 *     at one of them sees a second `image` after it, so this check never passes over one. After a carriage return
 *     it is read (the last key wins); after U+2028 or U+2029 the file is refused as unreadable.
 *   - Every feature is named with an exact version (`:1.2.3`) or a digest. UPSTREAM: a feature's version is a tag in
 *     its registry, which its publisher can move; pinning features by digest waits for a tool that renews them.
 *   - A file that cannot be read as JSON with comments is a problem, never a pass.
 *   - Pure checks of file contents: `devContainerProblems` returns problems as text, an empty list when all is well.
 * Collaborators: ./checkWorkflows.mjs (`npm run check:workflows` runs both), .devcontainer/.
 * Tests: tools/dependency-check/test/checkWorkflows.test.mjs
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DIGEST = /@sha256:[0-9a-f]{64}$/;
const EXACT = /:\d+\.\d+\.\d+$/;
/** The characters that end a line, and with it a `//` comment. */
const LINE_END = new Set(['\n', '\r', '\u2028', '\u2029']);
/** The keys that make a dev container start from a Dockerfile or a Compose file. */
const BUILDS_FROM_A_FILE = ['build', 'dockerFile', 'dockerComposeFile'];

/** The text without `//` and block comments outside strings, read in one pass. */
function withoutComments(text) {
  let out = '';
  let inString = false;
  for (let at = 0; at < text.length; at += 1) {
    const two = text.slice(at, at + 2);
    if (inString) {
      out += text[at];
      if (text[at] === '\\') out += text[(at += 1)] ?? '';
      else if (text[at] === '"') inString = false;
    } else if (two === '//') {
      // SECURITY: a comment hides nothing past its line's end, whichever line end the file uses.
      while (at < text.length && !LINE_END.has(text[at])) at += 1;
      at -= 1;
    } else if (two === '/*') {
      const end = text.indexOf('*/', at + 2);
      at = end === -1 ? text.length : end + 1;
    } else {
      out += text[at];
      inString = text[at] === '"';
    }
  }
  return out;
}

/**
 * The dev container files of a repository.
 * @param {string} root - The repository's folder.
 * @returns {string[]} Paths from the root: `.devcontainer/devcontainer.json` and one per folder under it.
 */
export function devContainerFiles(root) {
  const folder = join(root, '.devcontainer');
  if (!existsSync(folder)) return [];
  const folders = readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  return [
    '.devcontainer/devcontainer.json',
    ...folders.map((f) => `.devcontainer/${f.name}/devcontainer.json`),
  ]
    .filter((file) => existsSync(join(root, file)))
    .sort();
}

/**
 * Checks one dev container file.
 * @param {string} file - The file's name, used in messages.
 * @param {string} text - The file's text (JSON with comments).
 * @returns {string[]} Problems.
 */
export function devContainerProblems(file, text) {
  let doc;
  try {
    doc = JSON.parse(withoutComments(text));
  } catch {
    return [`${file}: cannot be read as JSON with comments`];
  }
  const problems = [];
  if (typeof doc?.image !== 'string')
    problems.push(`${file}: names no image; a dev container starts from an image pinned by digest`);
  else if (!DIGEST.test(doc.image)) problems.push(`${file}: image ${doc.image} is not pinned by digest`);
  for (const key of BUILDS_FROM_A_FILE.filter((name) => doc?.[name] !== undefined))
    problems.push(
      `${file}: ${key}: a dev container starts from its pinned image, never from a file it builds`,
    );
  for (const feature of Object.keys(doc?.features ?? {}))
    if (!DIGEST.test(feature) && !EXACT.test(feature))
      problems.push(`${file}: feature ${feature} names no exact version or digest`);
  return problems;
}
