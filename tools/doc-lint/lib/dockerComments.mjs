/**
 * dockerComments — finds the comments of a Dockerfile and of a `.dockerignore` file the way Docker reads them, and
 * the lines where a blank line or a `#` is part of the build.
 *
 * Why: Docker reads a `#` as a comment only when it opens a line, keeps here-document bodies as they are, and reads
 *      some comment lines as parser directives that choose the build frontend or the escape character. The
 *      comment-only proof must take out only the comments Docker ignores (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - Dockerfile: a line whose first character after white space is `#` is a comment.
 *   - BuildKit reads parser directives only in the block of lines at the top of the file that have a directive's form:
 *     the first comment, blank line or instruction that has not that form ends the block. The form is read more
 *     loosely than BuildKit's own pattern (`#`, white space, a name of letters and digits, white space and `=`, in
 *     any case and with nothing required after), since Go's `.` also matches a carriage return and U+2028 and
 *     BuildKit trims every Unicode space after `#`; a looser form only keeps more lines as code. BuildKit drops a
 *     byte order mark and a first line that starts with `#!` before it reads the syntax and check directives, so
 *     such a first line is code and does not end the block.
 *   - The lines of that block are directives, and code; a line of the same form below it is a plain comment (`plain`)
 *     that may change freely. A line put above the block, or taken from it, changes which lines are in it, and so the
 *     code. A file whose top block holds an `escape` directive is one piece, since it changes how every continued
 *     line is joined. BuildKit ends the block at a key it does not know, but the keys it knows change between its
 *     versions, so every line of the block stays code: the unknown key's line and each line of a directive's form
 *     after it. That only makes the proof stricter.
 *   - A Dockerfile line ends at a line feed, and BuildKit drops every carriage return before it; a `.dockerignore`
 *     line drops one, as Go's line scanner does.
 *   - A line whose last `\` (then only spaces or tabs) stands alone or follows a character other than `\` continues
 *     its instruction, as BuildKit's pattern reads it: a line that ends in two backslashes does not. The lines that
 *     follow it are significant, and a comment line among them is kept as code.
 *   - Here-documents: a word `<<NAME`, `<<-NAME`, `<<'NAME'` or `<<"NAME"` in a RUN, COPY or ADD instruction opens
 *     a body that starts after the instruction's last line and ends at a line that is the name (after the carriage
 *     returns are dropped and, for `<<-`, leading tabs). As BuildKit does, the reader looks for the word in the
 *     instruction joined from its lines without their final `\`, leaving out the comment and blank lines among them,
 *     so a `<<` split over two lines is found. The body is significant and never read for comments. Any other `<<`
 *     makes the file one piece, and so does a body that never ends. BuildKit splits the instruction into words with
 *     a shell lexer, which keeps quoted and escaped text in one word and expands `$` forms, so an instruction that
 *     opens a here-document and holds a quote, a backslash or a `$` in another word makes the file one piece too.
 *   - BuildKit also takes the syntax directive from `//` lines at the top of the file and from a file that is a JSON
 *     object, and a comment line above them decides whether it finds it. Neither form starts a Dockerfile
 *     instruction, so a file whose first instruction starts with `//` or `{` is one piece.
 *   - JavaScript reads U+FEFF as white space and Go does not, so a U+FEFF anywhere but at the very start (where
 *     BuildKit drops it as a byte order mark) makes a Dockerfile one piece.
 *   - `.dockerignore`: only a `#` in the first column starts a comment, as Docker reads it there.
 * Collaborators: ./codeView.mjs (the only caller).
 * Tests: tools/doc-lint/test/dockerCommentEdges.test.mjs, tools/doc-lint/test/dockerCommentBuildKit.test.mjs,
 *   tools/doc-lint/test/sourceCommentKinds.test.mjs, tools/doc-lint/test/hashCommentEdges.test.mjs
 */

/** A parser directive's form, read loosely: `#`, white space (NEL included), a name, white space and `=`. */
const DIRECTIVE_FORM = /^#[\s\u0085]*[a-zA-Z][a-zA-Z0-9]*\s*=/;
/** The escape directive, in the same loose form. */
const ESCAPE_FORM = /^#[\s\u0085]*escape\s*=/i;
/**
 * White space at the start of a line, as Go's `unicode.IsSpace` reads it (NEL included). JavaScript's `\s` also
 * holds U+FEFF, which Go's does not; the rule for U+FEFF above keeps that difference out of the reading.
 */
const LEADING_SPACE = /^[\s\u0085]+/;
/** The `\` that continues an instruction, with the spaces and tabs after it, as BuildKit's pattern reads it. */
const CONTINUATION = /(^|[^\\])\\[ \t]*$/;
/** A here-document's opening word. */
const HEREDOC = /^\d*<<(-?)(["']?)([A-Za-z_][\w.-]*)\2$/;
const HEREDOC_INSTRUCTIONS = new Set(['RUN', 'COPY', 'ADD']);
/** What BuildKit's shell lexer reads otherwise than a split at white space: quotes, escapes and `$` forms. */
const LEXED = /['"\\$]/;
/** The start of a syntax directive in a `//` line or in a file that is a JSON object. */
const OTHER_SYNTAX = /^(?:\/\/|\{)/;

/** The lines of a text, each with the offset it starts at and its text without the line end `ending` names. */
const linesOf = (text, ending) => {
  let start = 0;
  return text.split('\n').map((raw) => {
    const line = { start, text: raw.replace(ending, '') };
    start += raw.length + 1;
    return line;
  });
};

/**
 * The here-documents an instruction opens, or null when one of its `<<` is not a here-document word, or when the
 * shell lexer could split the instruction into other words.
 */
function heredocsOf(instruction) {
  const keyword = instruction.split(/\s/)[0].toUpperCase();
  const words = instruction.split(/\s+/);
  const opening = words.filter((word) => word.includes('<<'));
  if (opening.length === 0) return [];
  const heredocs = opening.map((word) => HEREDOC.exec(word));
  const lexed = words.some((word) => !word.includes('<<') && LEXED.test(word));
  if (heredocs.includes(null) || !HEREDOC_INSTRUCTIONS.has(keyword) || lexed) return null;
  return heredocs.map((heredoc) => ({ name: heredoc[3], strip: heredoc[1] === '-' }));
}

/**
 * Reads a Dockerfile.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean, keep: boolean, directive: boolean,
 *   plain: boolean}[], ranges: [number, number][], unsure: boolean}} The comment lines (`keep` for one inside a
 *   continued instruction and for a first `#!` line, `directive` for a parser directive in the top block, `plain` for
 *   a line of that form below it), the ranges of significant line starts, and whether the file must be one piece.
 */
export function readDockerfile(text) {
  const comments = [];
  const ranges = [];
  let unsure = false;
  let [continued, joined, body, started] = [false, '', null, false];
  // Whether every line so far has a parser directive's form: BuildKit reads directives only in that top block.
  let top = true;
  const waiting = [];
  for (const [index, { start, text: line }] of linesOf(text, /\r+$/).entries()) {
    const mark = () => ranges.push([start, start + 1]);
    if (body !== null) {
      mark();
      if ((body.strip ? line.replace(/^\t+/, '') : line) === body.name) body = waiting.shift() ?? null;
      continue;
    }
    const trimmed = line.replace(LEADING_SPACE, '');
    if (continued) mark();
    if (trimmed.startsWith('#')) {
      const shebang = index === 0 && trimmed.startsWith('#!');
      const form = DIRECTIVE_FORM.test(trimmed);
      top &&= form || shebang;
      unsure ||= top && ESCAPE_FORM.test(trimmed);
      const [pos, end] = [start + line.length - trimmed.length, start + line.length];
      const directive = top && !shebang;
      comments.push({ pos, end, single: true, keep: continued || shebang, directive, plain: form && !top });
      continue;
    }
    top = false;
    if (trimmed === '') continue;
    unsure ||= !started && OTHER_SYNTAX.test(trimmed);
    started = true;
    joined = (continued ? joined : '') + (continued ? line : trimmed).replace(CONTINUATION, '$1');
    continued = CONTINUATION.test(line);
    if (continued) continue;
    const heredocs = heredocsOf(joined);
    if (heredocs === null) unsure = true;
    else waiting.push(...heredocs);
    body = waiting.shift() ?? null;
  }
  unsure ||= (continued && joined.includes('<<')) || text.includes('\uFEFF', 1);
  return { comments, ranges, unsure: unsure || body !== null || waiting.length > 0 };
}

/**
 * Reads a `.dockerignore` file.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean}[], ranges: [number, number][],
 *   unsure: boolean}} The comment lines, no ranges, and never unsure.
 */
export function readDockerignore(text) {
  const comments = linesOf(text, /\r$/)
    .filter((line) => line.text.startsWith('#'))
    .map((line) => ({ pos: line.start, end: line.start + line.text.length, single: true }));
  return { comments, ranges: [], unsure: false };
}
