/**
 * dockerComments — finds the comments of a Dockerfile and of a `.dockerignore` file the way Docker reads them, and
 * the lines where a blank line or a `#` is part of the build.
 *
 * Why: Docker reads a `#` as a comment only when it opens a line, keeps here-document bodies as they are, and reads
 *      some comment lines as parser directives that choose the build frontend or the escape character. The
 *      comment-only proof must take out only the comments Docker ignores (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - Dockerfile: a line whose first character after spaces and tabs is `#` is a comment. One of the form BuildKit
 *     reads as a parser directive (`^#\s*([a-zA-Z][a-zA-Z0-9]*)\s*=\s*(.+?)\s*$`, any case, spaces around `=`) is
 *     a directive wherever it stands, and code; a file with an `escape` directive is one piece, since it changes
 *     how every continued line is joined.
 *   - BuildKit reads parser directives only at the top of the file: the first comment, blank line or instruction
 *     that is not a directive ends them. A comment or blank line put above a directive, or taken from above one, can
 *     therefore turn it off or on. So every comment and blank line from the top of the file down to the last line of
 *     a directive's form before the first instruction is code; a comment below that line may change freely.
 *   - A line ending in `\` (then only spaces or tabs) continues its instruction; the lines that follow it are
 *     significant, and a comment line among them is kept as code.
 *   - Here-documents: a word `<<NAME`, `<<-NAME`, `<<'NAME'` or `<<"NAME"` in a RUN, COPY or ADD instruction opens
 *     a body that starts after the instruction's last line and ends at a line that is the name (after a carriage
 *     return is dropped and, for `<<-`, leading tabs). The body is significant and never read for comments. Any
 *     other `<<` makes the file one piece, and so does a body that never ends.
 *   - `.dockerignore`: only a `#` in the first column starts a comment, as Docker reads it there.
 * Collaborators: ./codeView.mjs (the only caller).
 * Tests: tools/doc-lint/test/dockerCommentEdges.test.mjs, tools/doc-lint/test/sourceCommentKinds.test.mjs,
 *   tools/doc-lint/test/hashCommentEdges.test.mjs
 */

/** BuildKit's form of a parser directive. */
const PARSER_DIRECTIVE = /^#\s*([a-zA-Z][a-zA-Z0-9]*)\s*=\s*(.+?)\s*$/;
/** A here-document's opening word. */
const HEREDOC = /^\d*<<(-?)(["']?)([A-Za-z_][\w.-]*)\2$/;
const HEREDOC_INSTRUCTIONS = new Set(['RUN', 'COPY', 'ADD']);

/** The lines of a text, each with the offset it starts at and its text without a final carriage return. */
const linesOf = (text) => {
  let start = 0;
  return text.split('\n').map((raw) => {
    const line = { start, text: raw.replace(/\r$/, '') };
    start += raw.length + 1;
    return line;
  });
};

/**
 * Reads a Dockerfile.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean, keep: boolean, directive?: boolean}[],
 *   ranges: [number, number][], unsure: boolean}} The comment lines (`keep` for one inside a continued
 *   instruction, `directive` for a parser directive), the ranges of significant line starts, and whether the
 *   file must be one piece.
 */
export function readDockerfile(text) {
  const comments = [];
  const ranges = [];
  let unsure = false;
  let [continued, instruction, body] = [false, '', null];
  // WHY: the offset of the first instruction, which ends the lines where BuildKit looks for parser directives.
  let top = -1;
  const waiting = [];
  for (const { start, text: line } of linesOf(text)) {
    const mark = () => ranges.push([start, start + 1]);
    if (body !== null) {
      mark();
      if ((body.strip ? line.replace(/^\t+/, '') : line) === body.name) body = waiting.shift() ?? null;
      continue;
    }
    const trimmed = line.replace(/^\s+/, '');
    if (continued) mark();
    if (trimmed.startsWith('#')) {
      const directive = PARSER_DIRECTIVE.test(trimmed);
      unsure ||= directive && /^#\s*escape\s*=/i.test(trimmed);
      const pos = start + line.length - trimmed.length;
      comments.push({ pos, end: start + line.length, single: true, keep: continued, directive });
      continue;
    }
    if (trimmed === '') continue;
    if (top < 0) top = start;
    if (!continued) instruction = trimmed.split(/\s/)[0].toUpperCase();
    for (const word of trimmed.split(/\s+/).filter((part) => part.includes('<<'))) {
      const heredoc = HEREDOC.exec(word);
      if (heredoc === null || !HEREDOC_INSTRUCTIONS.has(instruction)) unsure = true;
      else waiting.push({ name: heredoc[3], strip: heredoc[1] === '-' });
    }
    continued = /\\[ \t]*$/.test(line);
    if (!continued) body = waiting.shift() ?? null;
  }
  keepTop(comments, ranges, top < 0 ? text.length : top);
  return { comments, ranges, unsure: unsure || body !== null || waiting.length > 0 };
}

/** Keeps every comment and blank line down to the last parser directive above the first instruction as code. */
function keepTop(comments, ranges, top) {
  const last = comments.findLast((comment) => comment.directive && comment.pos < top);
  if (last === undefined) return;
  for (const comment of comments) if (comment.pos <= last.pos) comment.keep = true;
  ranges.push([0, last.pos + 1]);
}

/**
 * Reads a `.dockerignore` file.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean}[], ranges: [number, number][],
 *   unsure: boolean}} The comment lines, no ranges, and never unsure.
 */
export function readDockerignore(text) {
  const comments = linesOf(text)
    .filter((line) => line.text.startsWith('#'))
    .map((line) => ({ pos: line.start, end: line.start + line.text.length, single: true }));
  return { comments, ranges: [], unsure: false };
}
