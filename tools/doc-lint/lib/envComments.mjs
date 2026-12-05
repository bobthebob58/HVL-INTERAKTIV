/**
 * envComments — finds the comments of a `.env.example` file the way Node's and dotenv's readers read it.
 *
 * Why: a `.env.example` file explains each setting in `#` lines above it, and a comment clean-up rewords them. The
 *      comment-only proof must take out those lines and keep every setting exactly, since a reader may take a `#`
 *      after a value as part of it (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - A line whose first character after spaces and tabs is `#` is a comment. Every other line is code as written,
 *     a `#` inside or after a value included. Node's reader keeps the indent of a line that follows a `#` line or a
 *     quoted value, so there an indented `#` line that holds `=` is a key, whose value may take in the lines below
 *     it. Such a line makes the reading unsure; an indented `#` line without `=` is skipped, as a comment is.
 *   - A quoted value may run over lines, where a `#` line is text of the value, and dotenv lets it start on the line
 *     below its key. So a line that opens a quote (`"`, `'` or a backtick) and does not close it on the line makes
 *     the reading unsure, and the file is one piece. A lone apostrophe in a plain value does so too, which only makes
 *     the proof stricter.
 *   - A reader may also take a key's value from a line below it, where a `#` line between them stops it, so adding
 *     or removing that `#` line would change a setting. Node's reader (`--env-file`, `process.loadEnvFile`) does so
 *     when only spaces or tabs follow the first `=` of a line, skipping blank lines on the way; dotenv does so for a
 *     line that starts with a quote, and for any line below a bare `KEY:`, and it gives a line that starts with `=`
 *     to the key on a line above, as its pattern allows line breaks before the `=`. Each such line makes the reading
 *     unsure.
 * Collaborators: ./codeView.mjs (the only caller).
 * Tests: tools/doc-lint/test/envComments.test.mjs
 */

/** dotenv's `KEY: value` form with nothing after the colon, which takes the next line as its value. */
const BARE_COLON_KEY = /^\s*(?:export\s+)?[\w.-]+:$/;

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

/** Whether a reader may take a value from the lines below this one, or give this line to the key above it. */
function readsOn(line) {
  const equals = line.indexOf('=');
  // Node drops every carriage return before it reads a file, so one after the `=` does not end the value.
  const rest = equals < 0 ? '' : line.slice(equals + 1).replaceAll('\r', '');
  return /^[ \t]+$/.test(rest) || /^\s*["'`=]/.test(line) || BARE_COLON_KEY.test(line);
}

/**
 * Reads a `.env.example` file.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean}[], ranges: [number, number][],
 *   unsure: boolean}} The comment lines (without a final carriage return), no significant ranges, and whether a
 *   value may run over lines or be taken from a line below its key, or a comment line may be read as a key.
 */
export function readEnv(text) {
  const comments = [];
  let unsure = false;
  let start = 0;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\r$/, '');
    const indent = /^[ \t]*/.exec(line)[0].length;
    if (line[indent] === '#') {
      comments.push({ pos: start + indent, end: start + line.length, single: true });
      unsure ||= indent > 0 && line.includes('=');
    } else unsure ||= !quotesClose(line) || readsOn(line);
    start += raw.length + 1;
  }
  return { comments, ranges: [], unsure };
}
