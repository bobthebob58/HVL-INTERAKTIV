/**
 * envComments — finds the comments of a `.env.example` file the way the dotenv readers read it.
 *
 * Why: a `.env.example` file explains each setting in `#` lines above it, and a comment clean-up rewords them. The
 *      comment-only proof must take out those lines and keep every setting exactly, since a reader may take a `#`
 *      after a value as part of it (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - A line whose first character after spaces and tabs is `#` is a comment. Every other line is code as written,
 *     a `#` inside or after a value included.
 *   - A quoted value may run over lines, where a `#` line is text of the value, and dotenv lets it start on the line
 *     below its key. So a line that opens a quote (`"`, `'` or a backtick) and does not close it on the line makes
 *     the reading unsure, and the file is one piece. A lone apostrophe in a plain value does so too, which only makes
 *     the proof stricter.
 * Collaborators: ./codeView.mjs (the only caller).
 * Tests: tools/doc-lint/test/envComments.test.mjs
 */

/**
 * Whether every quote a line opens is closed on it: a later quote of the same kind that a backslash does not escape,
 * as dotenv reads a quoted value.
 */
function quotesClose(line) {
  let open = null;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (open === null) open = '"\'`'.includes(character) ? character : null;
    else if (character === '\\' && line[index + 1] === open) index += 1;
    else if (character === open) open = null;
  }
  return open === null;
}

/**
 * Reads a `.env.example` file.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean}[], ranges: [number, number][],
 *   unsure: boolean}} The comment lines (without a final carriage return), no significant ranges, and whether a
 *   quoted value may run over lines.
 */
export function readEnv(text) {
  const comments = [];
  let unsure = false;
  let start = 0;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\r$/, '');
    const indent = /^[ \t]*/.exec(line)[0].length;
    if (line[indent] === '#') comments.push({ pos: start + indent, end: start + line.length, single: true });
    else unsure ||= !quotesClose(line);
    start += raw.length + 1;
  }
  return { comments, ranges: [], unsure };
}
