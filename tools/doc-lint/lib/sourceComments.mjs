/**
 * sourceComments — finds the comments in a source file, and reduces a file to the code the comment-only proof
 * compares.
 *
 * Why: two checks need to know what in a file is comment and what is code. The build-history check
 *      (../checks/buildHistory.mjs) reads the comments of each file; the comment-only proof compares a file's code
 *      before and after a change. Both must agree on where a comment is, and neither may mistake a string, a
 *      regular expression, JSX text, a here-document or a block scalar for one (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - TypeScript and JavaScript (.ts .mts .cts .tsx .js .jsx .mjs .cjs) are read with TypeScript's parser; CSS,
 *     Prisma schemas, shell scripts (.sh), YAML, Dockerfiles, `.dockerignore` files, SQL (.sql) and `.env.example`
 *     files (the name, or a name that ends in it) by readers of their own. Any other kind has no reader, and every
 *     function here gives null for it. So does a file in a `prisma/migrations/` folder: a migration that has run must
 *     never change, so neither the proof nor the history check reads its comments.
 *   - A comment entry starts on the line its first character is on and holds the comment exactly as written,
 *     its markers included. Line comments that each stand on a line of their own, on adjacent lines, are one
 *     entry, joined with line breaks. A comment after code on its line starts its own entry, so a lone note after
 *     a statement is not read as part of the paragraph below it. A comment that steers a tool
 *     (./commentDirectives.mjs) is its own entry, marked `directive`.
 *   - The code of a file is a list of pieces (./codeView.mjs): two texts of one kind have equal lists exactly when
 *     they differ in prose comments only, as far as the readers can tell. For a script a piece is a token, and one
 *     that starts with `\n` follows a line break; for a file read by line a piece is a word or a run of spaces and
 *     tabs, and the first piece of each line after the first starts with `\n`. A text that cannot be read soundly
 *     is one piece that holds the whole text, so any change to it is a change of code.
 * Collaborators: ./codeView.mjs, ./scriptComments.mjs, ./commentDirectives.mjs; callers: ../commentOnly.mjs and
 *   ./buildHistoryScan.mjs.
 * Tests: tools/doc-lint/test/sourceComments.test.mjs, tools/doc-lint/test/sourceCommentKinds.test.mjs,
 *   tools/doc-lint/test/scriptCommentEdges.test.mjs, tools/doc-lint/test/hashCommentEdges.test.mjs,
 *   tools/doc-lint/test/commentDirectives.test.mjs, tools/doc-lint/test/sourceCommentsRepo.test.mjs,
 *   tools/doc-lint/test/envComments.test.mjs, tools/doc-lint/test/sqlComments.test.mjs,
 *   tools/doc-lint/test/commentOnlyMigrations.test.mjs
 */
import { basename, extname } from 'node:path';
import { readSource, viewOf } from './codeView.mjs';
import { SCRIPT_KINDS } from './scriptComments.mjs';

/** Whether a comment steers a tool, as a whole or in some of its lines (./commentDirectives.mjs). */
export { isDirectiveComment } from './commentDirectives.mjs';

/**
 * A database migration that has run: the proof refuses any change to it, and the history check does not read it.
 */
export const MIGRATION = /(?:^|\/)prisma\/migrations\//;

/** The reader for a file's kind, or null when the kind has none. */
function kindOf(path) {
  const ending = extname(path).toLowerCase();
  const name = basename(path);
  if (MIGRATION.test(path)) return null;
  if (Object.hasOwn(SCRIPT_KINDS, ending)) return { name: 'script', scriptKind: SCRIPT_KINDS[ending] };
  const kinds = {
    '.css': 'css',
    '.prisma': 'prisma',
    '.sh': 'shell',
    '.yml': 'yaml',
    '.yaml': 'yaml',
    '.sql': 'sql',
  };
  if (Object.hasOwn(kinds, ending)) return { name: kinds[ending] };
  if (name.endsWith('.env.example')) return { name: 'env' };
  if (/\.dockerignore$/i.test(name)) return { name: 'dockerignore' };
  if (/^Dockerfile(?:\.|$)/.test(name) || /\.dockerfile$/i.test(name)) return { name: 'docker' };
  return null;
}

/** A function from an offset in the text to its 1-based line. */
function lineFinder(text) {
  const starts = [0];
  for (let index = text.indexOf('\n'); index >= 0; index = text.indexOf('\n', index + 1))
    starts.push(index + 1);
  return (offset) => {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (starts[middle] <= offset) low = middle;
      else high = middle - 1;
    }
    return low + 1;
  };
}

/** Whether only spaces and tabs stand before an offset on its line. */
const opensLine = (text, offset) =>
  /^[ \t]*$/.test(text.slice(text.lastIndexOf('\n', offset - 1) + 1, offset));

/**
 * Finds every comment in a source file, in file order.
 * @param {string} path - The file's path; its ending (or a Dockerfile's name) chooses the reader.
 * @param {string} text - The file's text.
 * @returns {{line: number, text: string, directive: boolean, code: boolean}[] | null} One entry per comment,
 *   adjacent own-line line comments merged (`code` when the proof keeps any of them as code), or null when the
 *   file's kind has no reader.
 */
export function commentsOf(path, text) {
  const kind = kindOf(path);
  if (kind === null) return null;
  const lineOf = lineFinder(text);
  const entries = [];
  let last = null;
  for (const comment of readSource(kind, path, text).comments) {
    const own = opensLine(text, comment.pos);
    const directive = comment.directive !== null;
    const joins =
      last !== null &&
      comment.single &&
      last.single &&
      own &&
      last.own &&
      !directive &&
      !last.entry.directive &&
      /^[ \t]*\r?\n[ \t]*$/.test(text.slice(last.end, comment.pos));
    if (joins) {
      last.entry.text += `\n${comment.body}`;
      last.entry.code ||= comment.code;
      last.end = comment.end;
      continue;
    }
    const entry = { line: lineOf(comment.pos), text: comment.body, directive, code: comment.code };
    entries.push(entry);
    last = { entry, end: comment.end, single: comment.single, own };
  }
  return entries;
}

/**
 * Finds where each comment of a source file stands, one entry per comment, in file order.
 * @param {string} path - The file's path; its ending (or a Dockerfile's name) chooses the reader.
 * @param {string} text - The file's text.
 * @returns {{pos: number, end: number, directive: boolean, code: boolean}[] | null} Each comment's offsets,
 *   whether it steers a tool, and whether the proof keeps it as code; null when the file's kind has no reader.
 */
export function commentRangesOf(path, text) {
  const kind = kindOf(path);
  if (kind === null) return null;
  return readSource(kind, path, text).comments.map(({ pos, end, directive, code }) => ({
    pos,
    end,
    directive: directive !== null,
    code,
  }));
}

/**
 * Reduces a source file to its code, with each piece's line.
 * @param {string} path - The file's path; its ending (or a Dockerfile's name) chooses the reader.
 * @param {string} text - The file's text.
 * @returns {{text: string, line: number}[] | null} The pieces in file order, or null when the file's kind has no
 *   reader. A text that cannot be read soundly is one piece, the whole text, on line 1.
 */
export function codeTokenLinesOf(path, text) {
  const kind = kindOf(path);
  if (kind === null) return null;
  const pieces = viewOf(readSource(kind, path, text));
  if (pieces === null) return [{ text, line: 1 }];
  const lineOf = lineFinder(text);
  return pieces.map((piece) => ({ text: piece.text, line: lineOf(piece.pos) }));
}

/**
 * Reduces a source file to its code: the pieces, without their lines.
 * @param {string} path - The file's path; its ending (or a Dockerfile's name) chooses the reader.
 * @param {string} text - The file's text.
 * @returns {string[] | null} The pieces in file order, or null when the file's kind has no reader.
 */
export function codeTokensOf(path, text) {
  return codeTokenLinesOf(path, text)?.map((piece) => piece.text) ?? null;
}
