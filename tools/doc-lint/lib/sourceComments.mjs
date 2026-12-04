/**
 * sourceComments — finds the comments in a source file, and reduces a file to its code.
 *
 * Why: two checks need to know what in a file is comment and what is code. The build-history check
 *      (../checks/buildHistory.mjs) reads the comments of each file; the comment-only proof compares a file's code
 *      before and after a change. Both must agree on where a comment is, and neither may mistake a string, a
 *      regular expression or JSX text for one (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - TypeScript and JavaScript (.ts .mts .cts .tsx .js .jsx .mjs .cjs) are read with TypeScript's parser; CSS,
 *     shell, YAML, Dockerfiles and Prisma schemas by line. Any other kind has no reader, and both functions give
 *     null for it.
 *   - A comment entry starts on the line its first character is on and holds the comment exactly as written,
 *     its markers included. Line comments that each stand on a line of their own, on adjacent lines, are one
 *     entry, joined with line breaks. A comment after code on its line starts its own entry, so a lone note after
 *     a statement is not read as part of the paragraph below it.
 *   - A comment that steers a tool (./commentDirectives.mjs) is its own entry, marked `directive`, and counts as
 *     code: it stays among the code tokens, with its whitespace collapsed.
 *   - Where a line break can change what the code means, a code token that follows one starts with `\n`, so a
 *     comment that adds or removes a line break between two tokens changes the code (the readers say where).
 * Collaborators: ./scriptComments.mjs, ./hashComments.mjs, ./delimitedComments.mjs, ./commentDirectives.mjs;
 *   callers: ../commentOnly.mjs and ../checks/buildHistory.mjs.
 * Tests: tools/doc-lint/test/sourceComments.test.mjs, tools/doc-lint/test/sourceCommentKinds.test.mjs,
 *   tools/doc-lint/test/scriptCommentEdges.test.mjs, tools/doc-lint/test/hashCommentEdges.test.mjs,
 *   tools/doc-lint/test/commentDirectives.test.mjs
 */
import { basename, extname } from 'node:path';
import { isDirectiveComment } from './commentDirectives.mjs';
import { readCssComments, readPrismaComments } from './delimitedComments.mjs';
import { readHashComments } from './hashComments.mjs';
import { SCRIPT_KINDS, readScript } from './scriptComments.mjs';

export { isDirectiveComment } from './commentDirectives.mjs';

/** The reader for a file's kind, or null when the kind has none. */
function readerFor(path) {
  const ending = extname(path).toLowerCase();
  const name = basename(path);
  if (Object.hasOwn(SCRIPT_KINDS, ending)) return (text) => readScript(path, text, SCRIPT_KINDS[ending]);
  if (ending === '.css') return readCssComments;
  if (ending === '.prisma') return readPrismaComments;
  if (ending === '.sh') return (text) => readHashComments(text, 'shell');
  if (ending === '.yml' || ending === '.yaml') return (text) => readHashComments(text, 'yaml');
  if (/^Dockerfile(?:\.|$)/.test(name) || /\.dockerfile$/i.test(name)) {
    return (text) => readHashComments(text, 'docker');
  }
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

/** The comments a reader found, each with its text, its line and whether it is a directive. */
function detailed(text, comments) {
  const lineOf = lineFinder(text);
  return comments.map((range) => {
    const body = text.slice(range.pos, range.end);
    return { ...range, body, line: lineOf(range.pos), directive: isDirectiveComment(body) };
  });
}

/**
 * Finds every comment in a source file, in file order.
 * @param {string} path - The file's path; its ending (or a Dockerfile's name) chooses the reader.
 * @param {string} text - The file's text.
 * @returns {{line: number, text: string, directive: boolean}[] | null} One entry per comment, adjacent own-line
 *   line comments merged, or null when the file's kind has no reader.
 */
export function commentsOf(path, text) {
  const read = readerFor(path);
  if (read === null) return null;
  const entries = [];
  let last = null;
  for (const comment of detailed(text, read(text).comments)) {
    const own = opensLine(text, comment.pos);
    const joins =
      last !== null &&
      comment.single &&
      last.single &&
      own &&
      last.own &&
      !comment.directive &&
      !last.directive &&
      /^[ \t]*\r?\n[ \t]*$/.test(text.slice(last.end, comment.pos));
    if (joins) {
      last.entry.text += `\n${comment.body}`;
      last.end = comment.end;
      continue;
    }
    const entry = { line: comment.line, text: comment.body, directive: comment.directive };
    entries.push(entry);
    last = { entry, end: comment.end, single: comment.single, own, directive: comment.directive };
  }
  return entries;
}

/**
 * Reduces a source file to its code, with each token's line.
 * @param {string} path - The file's path; its ending (or a Dockerfile's name) chooses the reader.
 * @param {string} text - The file's text.
 * @returns {{text: string, line: number}[] | null} The code tokens in file order, directive comments among them
 *   with their whitespace collapsed, or null when the file's kind has no reader.
 */
export function codeTokenLinesOf(path, text) {
  const read = readerFor(path);
  if (read === null) return null;
  const { comments, tokens } = read(text);
  const lineOf = lineFinder(text);
  const directives = detailed(text, comments)
    .filter((comment) => comment.directive)
    .map((comment) => ({ pos: comment.pos, text: comment.body.replace(/\s+/g, ' ').trim() }));
  return [...tokens, ...directives]
    .sort((a, b) => a.pos - b.pos)
    .map((token) => ({ text: token.text, line: lineOf(token.pos) }));
}

/**
 * Reduces a source file to its code: the tokens without the comments, except the directive comments.
 * @param {string} path - The file's path; its ending (or a Dockerfile's name) chooses the reader.
 * @param {string} text - The file's text.
 * @returns {string[] | null} The code tokens in file order, or null when the file's kind has no reader.
 */
export function codeTokensOf(path, text) {
  return codeTokenLinesOf(path, text)?.map((token) => token.text) ?? null;
}
