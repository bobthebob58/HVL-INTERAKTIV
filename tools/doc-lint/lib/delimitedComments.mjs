/**
 * delimitedComments — finds the comments of CSS files and Prisma schemas, and the parts of their text where a line
 * break or a blank line is part of a value.
 *
 * Why: these kinds mark a comment with a fixed opening (`/*` … `*\/`, or `//` to the end of the line), so a scanner
 *      that knows their strings and CSS's unquoted `url(…)` finds every comment exactly. The comment-only proof then
 *      compares the text without them (./exactView.mjs, D-206).
 * Spec: DOC-016
 * Invariants:
 *   - CSS: `/*` opens a comment outside a string, outside an unquoted `url(…)` (where `/*` is part of the address)
 *     and not after a backslash, which escapes it; an unclosed comment runs to the end, as CSS reads it. A string
 *     ends at its quote or at a line break, but a backslash escapes the next character, a line break included, so
 *     `"a\` at the end of a line continues the string. An identifier with a backslash right before `(` could spell
 *     `url` in escapes; the scanner does not decode it, and the file is one piece. So is a file where a hex escape
 *     meets a line break, which CSS takes into the escape, or a comment, which removed would hand it the space after.
 *   - CSS has no meaning for a comment as whitespace: `.a/* x *\/.b` is one compound selector. A removed comment
 *     touched by no whitespace leaves nothing when one side is punctuation that ends a token (`{ } ( ) [ ] ; , :
 *     >`, a quote after it) or a letter or an escaped space meets `.` or `#`, and an empty comment otherwise, so two
 *     tokens never merge. A space or tab that is part of a name (`cssEscapedSpace`) stays beside a removed comment.
 *   - CSS honours `@charset "…";` only as the very first bytes of a file, written exactly so. When the first rule is
 *     `@charset`, the comments before it and inside it up to its first `;` are code (`keep`), and the blank lines
 *     there are significant, so a comment or a line break added or removed there changes the view.
 *   - Prisma: `//` outside a string is a comment to the end of its line, and so is a `///` doc comment. The schema's
 *     one generator, `prisma-client`, copies a doc comment into the type comments of the client it writes, and puts
 *     the whole schema text, `//` comments included, into the client as one string; neither changes a query or a
 *     table, so both kinds are prose. A doc comment whose text opens with `@`, `[` or `![` has the form other
 *     generators read as an annotation (`/// @zod…`, `/// [Type]`), and the proof keeps it as code. A string open at
 *     the end of its line makes the file one piece.
 * Collaborators: ./codeView.mjs (the only caller).
 * Tests: tools/doc-lint/test/cssCommentEdges.test.mjs, tools/doc-lint/test/cssCommentBytes.test.mjs,
 *   tools/doc-lint/test/dockerCommentEdges.test.mjs, tools/doc-lint/test/sourceCommentKinds.test.mjs
 */

/** The end of a CSS string that opens at `start`: after its closing quote, or at the line break that ends it. */
function cssStringEnd(text, start) {
  const quote = text[start];
  for (let at = start + 1; at < text.length; at += 1) {
    const char = text[at];
    if (char === quote) return at + 1;
    if (char === '\\') at += text.startsWith('\r\n', at + 1) ? 2 : 1;
    else if (char === '\n' || char === '\r' || char === '\f') return at;
  }
  return text.length;
}

/** The end of an unquoted `url(` whose bracket is at `open`, or -1 when a quote follows and it is a function. */
function urlEnd(text, open) {
  let at = open + 1;
  while (/[ \t\n\r\f]/.test(text[at] ?? '')) at += 1;
  if (text[at] === '"' || text[at] === "'") return -1;
  for (; at < text.length; at += 1) {
    if (text[at] === ')') return at + 1;
    if (text[at] === '\\' && text[at + 1] !== '\n') at += 1;
  }
  return text.length;
}

/** A hex escape before a line break, which CSS reads into the escape, or before the `/*` that opens a comment. */
const HEX_ESCAPE_END = /(?<!\\)(?:\\\\)*\\[0-9a-fA-F]{1,6}(?:[\n\r\f]|\/\*)/;

/**
 * Reads a CSS file.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean, keep?: boolean}[], ranges: [number, number][],
 *   unsure: boolean}} The block comments (`keep` for one before or inside a first rule `@charset`), the ranges where a
 *   line start is inside a string or an address or before the end of that `@charset`, and whether the scanner met
 *   something it cannot read for certain.
 */
export function readCss(text) {
  const comments = [];
  const ranges = [];
  let unsure = false;
  let name = -1;
  for (let at = 0; at < text.length;) {
    const char = text[at];
    if (char === '/' && text[at + 1] === '*') {
      const close = text.indexOf('*/', at + 2);
      const end = close < 0 ? text.length : close + 2;
      comments.push({ pos: at, end, single: false });
      [at, name] = [end, -1];
    } else if (char === '"' || char === "'") {
      const end = cssStringEnd(text, at);
      ranges.push([at + 1, end]);
      [at, name] = [end, -1];
    } else if (char === '\\') {
      if (name < 0) name = at;
      at += text[at + 1] === '\n' ? 1 : 2;
    } else if (/[\w\-\u0080-\uFFFF]/.test(char)) {
      if (name < 0) name = at;
      at += 1;
    } else {
      const word = name < 0 ? '' : text.slice(name, at);
      const end = char === '(' && word.toLowerCase() === 'url' ? urlEnd(text, at) : -1;
      if (char === '(' && word.includes('\\')) unsure = true;
      if (end > 0) ranges.push([at + 1, end]);
      [at, name] = [end > 0 ? end : at + 1, -1];
    }
  }
  keepCharsetStart(text, comments, ranges);
  let from = 0;
  for (const comment of [...comments, { pos: text.length, end: text.length }]) {
    unsure ||= HEX_ESCAPE_END.test(text.slice(from, comment.pos + 2));
    from = comment.end;
  }
  return { comments, ranges, unsure };
}

/**
 * Whether a space or tab right after a text of a CSS file is part of a name: CSS reads a backslash and a space as
 * an escaped space, and takes the one space or tab after a hex escape (`\31 `) into that escape.
 * @param {string} before - The text up to the space or tab.
 * @returns {boolean} True when an odd run of backslashes ends the text, or stands before its last one to six hex
 *   digits.
 */
export function cssEscapedSpace(before) {
  let digits = 0;
  while (digits < 7 && /[0-9a-fA-F]/.test(before[before.length - 1 - digits] ?? '')) digits += 1;
  let slashes = 0;
  while (before[before.length - digits - 1 - slashes] === '\\') slashes += 1;
  return digits <= 6 && slashes % 2 === 1;
}

/** CSS white space, which may stand between comments before the first rule. */
const CSS_SPACE = /^[ \t\n\r\f]*/;

/**
 * Keeps the comments and blank lines before a first rule `@charset`, and inside it up to its first `;`, as code. CSS
 * honours `@charset "…";` only as the very first bytes of a file, written exactly so, so a comment or a line break
 * added or removed there changes how the file is decoded.
 */
function keepCharsetStart(text, comments, ranges) {
  let first = CSS_SPACE.exec(text)[0].length;
  let leading = 0;
  while (comments[leading]?.pos === first) {
    first = comments[leading].end;
    first += CSS_SPACE.exec(text.slice(first))[0].length;
    leading += 1;
  }
  if (!/^@charset\b/i.test(text.slice(first))) return;
  const semicolon = text.indexOf(';', first);
  const end = semicolon < 0 ? text.length : semicolon + 1;
  comments.filter((comment) => comment.pos < end).forEach((comment) => (comment.keep = true));
  ranges.push([0, end]);
}

const ENDS_TOKEN_BEFORE = '{}()[];,:>';
const ENDS_TOKEN_AFTER = '{})];,:"\'';

/**
 * What a CSS comment touched by no whitespace leaves between the characters on either side of it.
 * @param {string | undefined} before - The character before the comment, if any.
 * @param {string | undefined} after - The character after it, if any.
 * @returns {string} Nothing where the two sides cannot merge into one token, an empty comment otherwise.
 */
export function cssJoin(before, after) {
  if (before === undefined || after === undefined) return '';
  if (ENDS_TOKEN_BEFORE.includes(before) || ENDS_TOKEN_AFTER.includes(after)) return '';
  // WHY: a space or tab reaches here only as the end of a name (`cssEscapedSpace`), which `.` or `#` cannot continue.
  if ((before === ' ' || before === '\t') && (after === '.' || after === '#')) return '';
  if (/[A-Za-z_\u0080-\uFFFF]/.test(before) && (after === '.' || after === '#')) return '';
  return '/**/';
}

/** A doc comment in the form a Prisma generator reads as an annotation: `/// @…`, `/// […]` or `/// ![…]`. */
const ANNOTATION = /^\/\/\/[ \t]*(?:@|!?\[)/;

/**
 * Reads a Prisma schema.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean, keep: boolean}[], ranges: [number, number][],
 *   unsure: boolean}} The line comments (`keep` for a doc comment that holds a generator's annotation, which is
 *   code), no ranges, and whether a string was left open at the end of a line.
 */
export function readPrisma(text) {
  const comments = [];
  let unsure = false;
  let lineStart = 0;
  for (const line of text.split('\n')) {
    let quoted = false;
    for (let at = 0; at < line.length; at += 1) {
      if (quoted) {
        if (line[at] === '\\') at += 1;
        else if (line[at] === '"') quoted = false;
      } else if (line[at] === '"') quoted = true;
      else if (line.startsWith('//', at)) {
        const end = line.endsWith('\r') ? line.length - 1 : line.length;
        comments.push({
          pos: lineStart + at,
          end: lineStart + end,
          single: true,
          keep: ANNOTATION.test(line.slice(at)),
        });
        break;
      }
    }
    unsure ||= quoted;
    lineStart += line.length + 1;
  }
  return { comments, ranges: [], unsure };
}
