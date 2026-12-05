/**
 * dockerComments — finds the comments of a Dockerfile and of a `.dockerignore` file the way Docker reads them, and
 * the lines where a blank line or a `#` is part of the build.
 *
 * Why: Docker reads a `#` as a comment only when it opens a line, keeps here-document bodies as they are, and reads
 *      some comment lines as parser directives that choose the build frontend or the escape character. The
 *      comment-only proof must take out only the comments Docker ignores (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - Dockerfile: a line whose first character after spaces and tabs is `#` is a comment.
 *   - BuildKit reads parser directives only in the block of lines at the top of the file that have a directive's form
 *     (`^#\s*([a-zA-Z][a-zA-Z0-9]*)\s*=\s*(.+?)\s*$`, any case, spaces around `=`): the first comment, blank line
 *     or instruction that has not that form ends the block. The lines of that block are directives, and code; a line
 *     of the same form below it is a plain comment (`plain`) that may change freely. A line put above the block, or
 *     taken from it, changes which lines are in it, and so the code. A file whose top block holds an `escape`
 *     directive is one piece, since it changes how every continued line is joined. BuildKit ends the block at a key
 *     it does not know, but the keys it knows change between its versions, so every line of the block stays code:
 *     the unknown key's line and each line of a directive's form after it. That only makes the proof stricter.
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
 * @returns {{comments: {pos: number, end: number, single: boolean, keep: boolean, directive: boolean,
 *   plain: boolean}[], ranges: [number, number][], unsure: boolean}} The comment lines (`keep` for one inside a
 *   continued instruction, `directive` for a parser directive in the top block, `plain` for a line of that form
 *   below it), the ranges of significant line starts, and whether the file must be one piece.
 */
export function readDockerfile(text) {
  const comments = [];
  const ranges = [];
  let unsure = false;
  let [continued, instruction, body] = [false, '', null];
  // WHY: true while every line so far has a parser directive's form, the only place BuildKit reads one.
  let top = true;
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
      const form = PARSER_DIRECTIVE.test(trimmed);
      top &&= form;
      unsure ||= top && /^#\s*escape\s*=/i.test(trimmed);
      const pos = start + line.length - trimmed.length;
      const plain = form && !top;
      comments.push({ pos, end: start + line.length, single: true, keep: continued, directive: top, plain });
      continue;
    }
    top = false;
    if (trimmed === '') continue;
    if (!continued) instruction = trimmed.split(/\s/)[0].toUpperCase();
    for (const word of trimmed.split(/\s+/).filter((part) => part.includes('<<'))) {
      const heredoc = HEREDOC.exec(word);
      if (heredoc === null || !HEREDOC_INSTRUCTIONS.has(instruction)) unsure = true;
      else waiting.push({ name: heredoc[3], strip: heredoc[1] === '-' });
    }
    continued = /\\[ \t]*$/.test(line);
    if (!continued) body = waiting.shift() ?? null;
  }
  return { comments, ranges, unsure: unsure || body !== null || waiting.length > 0 };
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
