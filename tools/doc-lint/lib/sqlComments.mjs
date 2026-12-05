/**
 * sqlComments — finds the comments of an SQL file the way PostgreSQL's lexer reads them, and the strings, quoted
 * identifiers and dollar-quoted bodies in which nothing is a comment; what only psql reads makes the reading unsure.
 *
 * Why: the database role scripts carry their explanation in `--` comments, and a comment clean-up rewords them. The
 *      comment-only proof must take out only what PostgreSQL ignores: a `--` inside a string or inside the body of a
 *      `DO $$ … $$` block is part of the statement (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - `--` starts a comment that runs to the next line feed or carriage return; `/*` starts a block comment that may
 *     nest and ends at its matching `*\/`. Both are only comments outside the forms below.
 *   - `'…'` is a string in which `''` is a quote, as PostgreSQL reads it with its default
 *     `standard_conforming_strings = on`; `E'…'` (the E standing alone) is an escape string in which a
 *     backslash escapes the next character too; `"…"` is an identifier in which `""` is a quote. `$$…$$` and
 *     `$tag$…$tag$` are dollar quotes whose body ends only at the same tag. A `$` inside a word is part of the word
 *     (`a$b`), and `$1` is a parameter. These forms, and every line start inside them, are code as written.
 *   - Anything left open (a string, an identifier, a block comment, a dollar quote), and a `$` right after a number,
 *     makes the reading unsure: the caller then compares the whole text. So does a string in single quotes that
 *     continues an escape string, since PostgreSQL reads it with the escape string's backslashes.
 *   - A comment is white space to PostgreSQL, so a comment between code on both sides leaves one space. One place
 *     differs: PostgreSQL joins two strings in single quotes into one when only white space with a line break and
 *     `--` comments stand between them, and a block comment there stops the join. So a block comment between a
 *     string in single quotes and a `'` that follows it is kept as code (`keep`), and adding, removing or rewording
 *     it is a change of code.
 *   - psql, which an administrator may run the role scripts with, reads more than the server does: a backslash
 *     outside quotes and comments starts one of its own commands, whose arguments run to the end of the line and
 *     hold no comment, and the lines after `COPY … FROM STDIN` up to `\.` are data it sends as they are. A
 *     backslash in code, which the server rejects, and the word STDIN right after FROM make the reading unsure.
 *   - With `standard_conforming_strings` off, PostgreSQL reads a backslash in a plain string as an escape, so a
 *     `\'` there does not end it. The script itself, the database or a role can turn the setting off, so the word
 *     in code, or a `\'` in a plain string, makes the reading unsure: only there could the string end elsewhere.
 * Collaborators: ./codeView.mjs (the only caller).
 * Tests: tools/doc-lint/test/sqlComments.test.mjs, tools/doc-lint/test/commentOnlyMigrations.test.mjs
 */

/** A dollar quote's opening tag: `$$` or `$name$`. */
const DOLLAR_TAG = /\$(?:[A-Za-z_\u0080-\uffff][\w\u0080-\uffff]*)?\$/y;
/** A word: a keyword or an identifier, which may hold `$` after its first character. */
const WORD = /[A-Za-z_\u0080-\uffff][\w$\u0080-\uffff]*/y;
/** A `--` comment, which PostgreSQL ends at a line feed or a carriage return. */
const LINE_COMMENT = /--[^\r\n]*/y;
/** A number, with any letters, digits and points that follow it. */
const NUMBER = /\d[\w.]*/y;
/** PostgreSQL's white space. */
const SPACE = /[ \t\n\r\f\v]/;

/** Where a match of a sticky pattern at `at` ends, or -1. */
function matchEnd(pattern, text, at) {
  pattern.lastIndex = at;
  return pattern.exec(text) === null ? -1 : pattern.lastIndex;
}

/** Where a quoted form that opened at `at` ends, or -1: a doubled quote stays inside, as may an escaped character. */
function quotedEnd(text, at, quote, escapes) {
  for (let index = at + 1; index < text.length; index += 1) {
    if (escapes && text[index] === '\\') index += 1;
    else if (text[index] === quote) {
      if (text[index + 1] !== quote) return index + 1;
      index += 1;
    }
  }
  return -1;
}

/** Where a nested block comment that opened at `at` ends, or -1. */
function blockEnd(text, at) {
  let depth = 0;
  for (let index = at; index < text.length - 1; index += 1) {
    const pair = text.slice(index, index + 2);
    if (pair === '/*') depth += 1;
    else if (pair === '*/') depth -= 1;
    else continue;
    index += 1;
    if (depth === 0) return index + 1;
  }
  return -1;
}

/**
 * Whether a token of code makes the reading unsure: what psql reads as its own, or what could move a string's end.
 * @param {string} token - The token's text.
 * @param {string} previous - The token of code before it, in lower case.
 * @param {boolean} plain - Whether the token is a string in single quotes that is not an escape string.
 * @returns {boolean} Whether the caller must compare the whole text.
 */
function unsureToken(token, previous, plain) {
  const psql = token === '\\' || (previous === 'from' && token.toLowerCase() === 'stdin');
  return psql || /standard_conforming_strings/i.test(token) || (plain && token.includes("\\'"));
}

/**
 * Reads an SQL file.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean, keep?: boolean}[], ranges: [number, number][],
 *   unsure: boolean}} The comments (`single` for a `--` comment, `keep` for a block comment between two strings in
 *   single quotes), the ranges of the strings, identifiers and dollar quotes, and whether the reading is unsure.
 */
export function readSql(text) {
  const comments = [];
  const ranges = [];
  let at = 0;
  let escapes = false;
  // The block comments since the last code, whether that code was a string in single quotes, which a string after
  // them would continue if they were not there, and whether that string was an escape string.
  let between = [];
  let quoted = false;
  let quotedEscapes = false;
  let previous = '';
  const form = (end) => {
    if (end >= 0) ranges.push([at, end]);
    return end;
  };
  while (at < text.length) {
    const rest = text.slice(at, at + 2);
    let end = at + 1;
    const code = rest !== '--' && rest !== '/*' && !SPACE.test(text[at]);
    if (code) {
      // WHY: a string that opens here continues the string before it, unless a block comment stands between them.
      // PostgreSQL reads a string that continues an escape string with its backslash escapes; that case is unsure.
      if (quoted && text[at] === "'" && quotedEscapes) return { comments, ranges, unsure: true };
      if (quoted && text[at] === "'") between.forEach((comment) => (comment.keep = true));
      [between, quoted, quotedEscapes] = [[], text[at] === "'", text[at] === "'" && escapes];
    }
    if (rest === '--') {
      end = matchEnd(LINE_COMMENT, text, at);
      comments.push({ pos: at, end, single: true });
    } else if (rest === '/*') {
      end = blockEnd(text, at);
      if (end >= 0) between.push(comments[comments.push({ pos: at, end, single: false }) - 1]);
    } else if (text[at] === "'") end = form(quotedEnd(text, at, "'", escapes));
    else if (text[at] === '"') end = form(quotedEnd(text, at, '"', false));
    else if (text[at] === '$' && matchEnd(DOLLAR_TAG, text, at) >= 0) {
      const tag = text.slice(at, matchEnd(DOLLAR_TAG, text, at));
      const close = text.indexOf(tag, at + tag.length);
      end = form(close < 0 ? -1 : close + tag.length);
    } else if (text[at] === '$') end = Math.max(matchEnd(/\$\d+/y, text, at), at + 1);
    else if (matchEnd(WORD, text, at) >= 0) end = matchEnd(WORD, text, at);
    else if (matchEnd(NUMBER, text, at) >= 0) {
      end = matchEnd(NUMBER, text, at);
      // WHY: whether PostgreSQL reads `1$a$` as a number and a dollar quote is not certain, so the text is one piece.
      if (text[end] === '$') return { comments, ranges, unsure: true };
    }
    const plain = text[at] === "'" && !escapes;
    if (end < 0 || (code && unsureToken(text.slice(at, end), previous, plain)))
      return { comments, ranges, unsure: true };
    if (code) previous = text.slice(at, end).toLowerCase();
    // E (or e) standing alone right before a quote makes that quote an escape string.
    escapes = /^[Ee]$/.test(text.slice(at, end)) && text[end] === "'";
    at = end;
  }
  return { comments, ranges, unsure: false };
}
