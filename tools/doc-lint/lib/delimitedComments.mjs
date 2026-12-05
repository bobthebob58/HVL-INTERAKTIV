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
 *     `url` in escapes; the scanner does not decode it, and the file is one piece.
 *   - CSS has no meaning for a comment as whitespace: `.a/* x *\/.b` is one compound selector. A removed comment
 *     touched by no whitespace leaves nothing when one side is punctuation that ends a token (`{ } ( ) [ ] ; , :
 *     >`, a quote after it) or a letter meets `.` or `#`, and an empty comment otherwise, so two tokens never merge.
 *   - CSS honours `@charset` only as the very first bytes of a file. When comments or white space stand before a
 *     first rule `@charset`, those comments are code (`keep`) and those blank lines are significant, so a comment or
 *     a line break added before a `@charset` that opens the file, or removed from before one, changes the view.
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

/**
 * Reads a CSS file.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean, keep?: boolean}[], ranges: [number, number][],
 *   unsure: boolean}} The block comments (`keep` for one before a first rule `@charset`), the ranges where a line
 *   start is inside a string or an address or before that `@charset`, and whether the scanner met something it
 *   cannot read for certain.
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
  return { comments, ranges, unsure };
}

/** CSS white space, which may stand between comments before the first rule. */
const CSS_SPACE = /^[ \t\n\r\f]*/;

/**
 * Keeps the comments and blank lines before a first rule `@charset` as code. CSS honours `@charset` only as the very
 * first bytes of a file, so a comment or a line break added or removed before it changes how the file is decoded.
 */
function keepCharsetStart(text, comments, ranges) {
  let first = CSS_SPACE.exec(text)[0].length;
  let leading = 0;
  while (comments[leading]?.pos === first) {
    first = comments[leading].end;
    first += CSS_SPACE.exec(text.slice(first))[0].length;
    leading += 1;
  }
  if (first === 0 || !/^@charset\b/i.test(text.slice(first))) return;
  comments.slice(0, leading).forEach((comment) => (comment.keep = true));
  ranges.push([0, first]);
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
