/**
 * documentReaders — which code under apps/ and packages/ may read a changed Markdown document, found from what the
 * code names.
 *
 * Why: most documents are read only by people. Some are read by a test too (the privacy notice's tests read the
 *      data inventory, the accessibility tests read the manual protocol), so rewording, adding or deleting one can
 *      fail a test suite that a passing proof would otherwise let a step skip. The proof therefore asks the code which
 *      documents it names, and lists that code after its summary as the tests to run (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - Only code under apps/ and packages/ counts: the tools' tests and checks run on every comment-only step, so a
 *     document read there is checked anyway. Code is a file with a reader (./sourceComments.mjs); its comments are
 *     left out, so a document named in a comment is not taken as read. A file its reader fails on is searched whole.
 *   - A path in the code that ends in `.md` names a document when it leads there: read from the code's folder or its
 *     package's folder (`../README.md`), or as the end of the document's path once leading ./ and ../ are dropped
 *     (`results/README.md`, `../../docs/privacy/DATA-INVENTORY.md`). A bare name (`manual-test-protocol.md`) names
 *     the only Markdown file with that name; when several share it, it names those in the code's package and those
 *     whose folder the code names.
 *   - An added or deleted document is also read by code that names its folder, since a test may list the folder.
 * Known limit: a name the code builds from pieces (`${name}.md`) or a pattern (`*.md`) is not seen, nor a folder
 *   listed without its name; a reader of that kind is found only by its tests on GitHub.
 * Collaborators: ./sourceComments.mjs (the code of a file), ./gitRun.mjs (UTF-8); ../commentOnly.mjs (the caller).
 * Tests: tools/doc-lint/test/commentOnlyReadDocs.test.mjs
 */
import { posix } from 'node:path';
import { utf8Text } from './gitRun.mjs';
import { codeTokenLinesOf } from './sourceComments.mjs';

const READER_PLACE = /^(?:apps|packages)\/[^/]+\//;
const REGULAR_FILE = new Set(['100644', '100755']);
const MENTION = /[\w.@+~%/-]*\.md(?!\w)/g;

const packageOf = (path) => path.split('/').slice(0, 2).join('/');
const folderName = (path) => posix.basename(posix.dirname(path));
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Whether the code names a folder: the folder's own name stands as a path segment. */
const namesFolder = (code, folder) =>
  folder !== '.' && new RegExp(`(?:^|[^\\w.-])${escaped(folder)}(?:[^\\w.-]|$)`).test(code);

/** Whether a file is code that may read a document: a regular file with a reader, under apps/ or packages/. */
function mayRead({ path, mode }) {
  if (!READER_PLACE.test(path) || !REGULAR_FILE.has(mode) || path.endsWith('.md')) return false;
  try {
    return codeTokenLinesOf(path, '') !== null;
  } catch {
    return true;
  }
}

/** A code file's text without its comments, its pieces one to a line. */
function codeOf(path, bytes) {
  const text = utf8Text(bytes) ?? bytes.toString('latin1');
  try {
    return codeTokenLinesOf(path, text)
      .map((piece) => (typeof piece === 'string' ? piece : piece.text))
      .join('\n');
  } catch {
    // WHY: when the reader fails, the whole text is searched, comments included, so no mention is missed.
    return text;
  }
}

/** The Markdown files a path in the code of `reader` leads to. */
function leadsTo(mention, reader, code, byName, markdown) {
  const sameName = byName.get(posix.basename(mention)) ?? [];
  if (!mention.includes('/')) {
    if (sameName.length === 1) return sameName;
    const home = `${packageOf(reader)}/`;
    return sameName.filter((path) => path.startsWith(home) || namesFolder(code, folderName(path)));
  }
  const found = [posix.dirname(reader), packageOf(reader)]
    .map((from) => posix.normalize(posix.join(from, mention)))
    .filter((path) => markdown.has(path));
  const tail = mention.replace(/^(?:\.{0,2}\/)+/, '');
  if (tail.includes('/'))
    found.push(...sameName.filter((path) => path === tail || path.endsWith(`/${tail}`)));
  return found;
}

/**
 * The changed documents that code under apps/ or packages/ may read, each with that code.
 * @param {{path: string, status: string}[]} documents - The changed Markdown documents, with git's status letter.
 * @param {{path: string, mode: string, id: string}[]} files - The files of the last commit.
 * @param {(ids: string[]) => Map<string, Uint8Array>} read - Reads files' contents by their ids.
 * @returns {Map<string, string[]>} Each document that code may read, with the code files, sorted; a document no
 *   code reads is not in it.
 */
export function documentReaders(documents, files, read) {
  const paths = [...files, ...documents].map(({ path }) => path);
  const markdown = new Set(paths.filter((path) => path.endsWith('.md')));
  const byName = new Map();
  markdown.forEach((path) =>
    byName.set(posix.basename(path), [...(byName.get(posix.basename(path)) ?? []), path]),
  );
  const wanted = new Set(documents.map(({ path }) => path));
  const listed = documents.filter(({ status }) => status === 'A' || status === 'D').map(({ path }) => path);
  const folders = listed.map(folderName).filter((folder) => folder !== '.');
  const needles = [...wanted].map((path) => posix.basename(path)).concat(folders);
  const readers = files.filter(mayRead);
  const blobs = read(readers.map(({ id }) => id));
  const found = new Map();
  const add = (document, reader) => found.set(document, new Set([...(found.get(document) ?? []), reader]));
  for (const { path, id } of readers) {
    const bytes = blobs.get(id);
    if (!needles.some((needle) => bytes.includes(needle))) continue;
    const code = codeOf(path, bytes);
    for (const mention of code.match(MENTION) ?? []) {
      leadsTo(mention, path, code, byName, markdown)
        .filter((document) => wanted.has(document))
        .forEach((document) => add(document, path));
    }
    listed
      .filter((document) => namesFolder(code, folderName(document)))
      .forEach((document) => add(document, path));
  }
  return new Map([...found].map(([document, paths]) => [document, [...paths].sort()]));
}
