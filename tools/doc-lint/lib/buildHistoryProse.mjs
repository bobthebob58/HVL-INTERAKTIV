/**
 * buildHistoryProse — the part of a code comment the build-history scan reads: its prose, without the words a tool
 * reads.
 *
 * Why: the words of a directive are a tool's input, not prose, so they are not held to the rule. A module header that
 *      names a marker in passing, or holds one on a line of its own, is still a header written for people, and
 *      history added to it must be counted like history anywhere else (DOC-015, DOC-016, D-206).
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - What steers a tool is what ./commentDirectives.mjs says; this file holds no list of directives of its own.
 *   - A comment that opens with a directive is not read: its first line that holds a word is, read alone, a
 *     directive that acts on the whole comment or on a line (an ESLint, TypeScript, formatter, coverage or
 *     shellcheck directive, a source map, a release, or a notice a bundler copies whole: one that opens with `/*!`,
 *     or whose first line holds the licence or preserve marker). Its words are a tool's input, or a notice copied
 *     as it stands.
 *   - A comment where only the lines that hold a marker steer a tool (the Vitest environment, a JSX pragma,
 *     `@ts-check` and the like) is read without the lines the directive reader lists as code, each from its offset
 *     to the end of its line; so history on such a line is not counted. The rest is read as prose, though the
 *     comment-only proof differs by kind: in a script it reads those other lines as prose, while the readers that
 *     work by line (CSS, Prisma, SQL, YAML and the others) compare such a comment whole, which is stricter.
 *   - A comment that only a later line makes a directive (a notice marker named in its prose, or a TypeScript error
 *     tag that opens a later line of a block) is read whole, marker lines included: the words a tool reads there are
 *     its tags and markers, which hold no history, and the proof compares such a comment whole as code.
 *   - A comment its reader marks as a directive although the directive reader finds none (a line in a Dockerfile's
 *     block of parser directives whose key that reader does not list) is not read.
 * Collaborators: ./commentDirectives.mjs (directiveOf); caller: ./buildHistoryScan.mjs.
 * Tests: tools/doc-lint/test/buildHistoryDirectives.test.mjs
 */
import { directiveOf } from './commentDirectives.mjs';

/** JavaScript's line terminators, which end a line of a comment for the directive reader too. */
const LINE_END = /[\n\r\u2028\u2029]/;
/** A character that is neither space nor a comment marker: a comment's first word starts at the first one. */
const WORD = /[^\s/*#]/;

/**
 * A comment with the given lines blanked: each from its offset to the end of its line becomes spaces, so the offsets
 * and the lines of the rest stay where they were.
 * @param {string} text - One comment exactly as written, its markers included.
 * @param {{offset: number}[]} codeLines - The lines to take out, each by the offset it starts at in `text`.
 * @returns {string} The comment's text without those lines.
 */
export function withoutCodeLines(text, codeLines) {
  let prose = text;
  for (const { offset } of codeLines) {
    const found = prose.slice(offset).search(LINE_END);
    const end = found < 0 ? prose.length : offset + found;
    prose = prose.slice(0, offset) + ' '.repeat(end - offset) + prose.slice(end);
  }
  return prose;
}

/** The comment up to the end of its first line that holds a word, which is where a directive opens it. */
function openingOf(text) {
  const start = text.search(WORD);
  if (start < 0) return text;
  const end = text.slice(start).search(LINE_END);
  return end < 0 ? text : text.slice(0, start + end);
}

/**
 * The prose of one comment, as the build-history scan reads it.
 * @param {{text: string, directive: boolean}} comment - A comment from ./sourceComments.mjs: its text exactly as
 *   written, and whether its reader found that it steers a tool.
 * @returns {string | null} The comment's text, with any lines a tool reads blanked so that offsets and lines stay
 *   where they were; or null when the comment is not read at all.
 */
export function proseOf(comment) {
  if (!comment.directive) return comment.text;
  const directive = directiveOf(comment.text);
  if (directive === null) return null;
  if (directive.codeLines !== null) return withoutCodeLines(comment.text, directive.codeLines);
  const opening = directiveOf(openingOf(comment.text));
  return opening !== null && opening.codeLines === null ? null : comment.text;
}
