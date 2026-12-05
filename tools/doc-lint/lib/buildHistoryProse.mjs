/**
 * buildHistoryProse — the part of a code comment the build-history scan reads: its prose, without the words a tool
 * reads.
 *
 * Why: a comment that is a directive or a notice as a whole is code to the comment-only proof, which compares all of
 *      it, so a change of comments only could not reword history written there, and counting that history would ask
 *      for a change the proof refuses. Every other comment is written for people, a module header that holds a marker
 *      on a line of its own included, and history added to it must be counted like history anywhere else (DOC-015,
 *      DOC-016, D-206).
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - What steers a tool is what ./commentDirectives.mjs says; this file holds no list of directives of its own. It
 *     asks that reader about the comment read as one line, its line breaks made spaces: what opens the comment, and
 *     a marker anywhere in it, stay where the reader looks for them, while a TypeScript tag that opens a later line
 *     no longer opens a line.
 *   - A comment that opens with a directive is not read: read as one line, it is a directive as a whole (an ESLint,
 *     TypeScript, formatter, coverage or shellcheck directive, a source map, a release, or a notice that opens with
 *     `/*!`). That takes in the description after an ESLint ` -- ` and the text after `@ts-expect-error` or
 *     `@ts-ignore`, which people read, but which the proof compares with the rest of the comment, for the reason
 *     above. The limit: history written in such a description is not counted.
 *   - A comment that holds the licence or preserve marker, or an import note of webpack or Turbopack, is not read,
 *     whether the marker stands on its first line or further down: a bundler copies such a notice into what it
 *     builds as it stands (often a library's own words), webpack runs an import note, and the proof compares the
 *     whole comment as code. So a module header that names such a marker in passing is not read either.
 *   - A comment where only the lines that hold a marker steer a tool (the Vitest environment, a JSX pragma,
 *     `@ts-check` and the like) is read without the lines the directive reader lists as code, each from its offset
 *     to the end of its line; so history on such a line is not counted. The rest is read as prose, though the
 *     comment-only proof differs by kind: in a script it reads those other lines as prose, while the readers that
 *     work by line (CSS, Prisma, SQL, YAML and the others) compare such a comment whole, which is stricter.
 *   - A comment that only a TypeScript error tag opening a later line makes a directive is read whole, tag lines
 *     included: the tag acts on a line of code and no tool reads the rest, so the comment is a note written for
 *     people that carries a tag, and history added to it is counted. The proof compares such a comment whole, so a
 *     step that rewords history there is not a change of comments only.
 *   - A comment its reader marks as a directive although the directive reader finds none (a line in a Dockerfile's
 *     block of parser directives whose key that reader does not list) is not read.
 * Collaborators: ./commentDirectives.mjs (directiveOf); caller: ./buildHistoryScan.mjs.
 * Tests: tools/doc-lint/test/buildHistoryDirectives.test.mjs, tools/doc-lint/test/buildHistoryExports.test.mjs
 */
import { directiveOf } from './commentDirectives.mjs';

/** JavaScript's line terminators, which end a line of a comment for the directive reader too. */
const LINE_END = /[\n\r\u2028\u2029]/;
/** Every line terminator of a text, for making each one a space. */
const LINE_ENDS = new RegExp(LINE_END.source, 'g');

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

/**
 * Whether the directive reader takes a comment, read as one line, as code as a whole: one that opens with a
 * directive, or holds a notice or import note anywhere, but not one that only a TypeScript tag further down makes a
 * directive, since that tag no longer opens a line.
 */
function wholeAsOneLine(text) {
  const directive = directiveOf(text.replace(LINE_ENDS, ' '));
  return directive !== null && directive.codeLines === null;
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
  return wholeAsOneLine(comment.text) ? null : comment.text;
}
