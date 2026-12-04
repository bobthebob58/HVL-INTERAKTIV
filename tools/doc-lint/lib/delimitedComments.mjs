/**
 * delimitedComments — reads the comments and the code words of CSS files and Prisma schemas, without a parser.
 *
 * Why: these kinds mark a comment with a fixed opening and an end (`/* … *\/`, or `//` to the end of the line) and
 *      have only simple strings, so a careful scan finds the comments; the code is then the words that are left.
 *      The proof that a change touched comments only compares those words before and after (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - CSS: `/* … *\/` outside a quoted string. Prisma: `//` (and `///`) to the end of the line, outside a string.
 *   - Code words are split on whitespace, but a quoted string stays one word with its spaces.
 *   - In Prisma a line break ends a field, so a word that follows one starts with `\n` (the first word excepted);
 *     a `//` comment runs to the end of its line and so can never add or remove one. CSS gives a line break no
 *     meaning, and its words carry no mark.
 * Collaborators: ./sourceComments.mjs (the only caller).
 * Tests: tools/doc-lint/test/sourceCommentKinds.test.mjs
 */

const SPACE = /\s/;

/** The end of a comment that starts at `index`, or -1 when none starts there. */
function commentEnd(text, index, syntax) {
  if (syntax.block && text.startsWith('/*', index)) {
    const close = text.indexOf('*/', index + 2);
    return close < 0 ? text.length : close + 2;
  }
  if (!syntax.line || !text.startsWith('//', index)) return -1;
  const lineEnd = text.indexOf('\n', index);
  const end = lineEnd < 0 ? text.length : lineEnd;
  return text[end - 1] === '\r' ? end - 1 : end;
}

/** Reads a text whose comments are delimited: comments outside strings, and the words of the rest. */
function readDelimited(text, syntax) {
  const comments = [];
  const tokens = [];
  let word = null;
  let quote = null;
  let broken = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quote !== null && char !== '\n') {
      word.text += char;
      if (char === '\\' && index + 1 < text.length && text[index + 1] !== '\n') word.text += text[++index];
      else if (char === quote) quote = null;
      continue;
    }
    quote = null;
    const end = commentEnd(text, index, syntax);
    if (end > index) {
      comments.push({ pos: index, end, single: !syntax.block });
      word = null;
      index = end - 1;
    } else if (SPACE.test(char)) {
      word = null;
      broken ||= char === '\n';
    } else {
      const mark = syntax.lines && broken && tokens.length > 0 ? '\n' : '';
      if (word === null) tokens.push((word = { pos: index, text: mark }));
      broken = false;
      word.text += char;
      if (syntax.quotes.includes(char)) quote = char;
    }
  }
  return { comments, tokens };
}

/**
 * Reads a CSS file.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean}[], tokens: {pos: number, text: string}[]}}
 *   The block comments and the code words, each with its offset, in file order.
 */
export const readCssComments = (text) => readDelimited(text, { block: true, quotes: '"\'' });

/**
 * Reads a Prisma schema.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean}[], tokens: {pos: number, text: string}[]}}
 *   The line comments and the code words, each with its offset, in file order; a word after a line break starts
 *   with `\n`.
 */
export const readPrismaComments = (text) => readDelimited(text, { line: true, lines: true, quotes: '"' });
