/**
 * shellComments — follows a shell script the way bash reads its quotes, expansions and here-documents, to find its
 * comments and to tell which of them the comment-only proof may take out.
 *
 * Why: bash reads `#` as a comment only where a word starts, outside quotes, backticks, `$'…'`, `${…}`, arithmetic
 *      and here-document bodies, and these can run over many lines. A line-by-line scan cannot know which of them
 *      it is in, and would read code as comments (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - A `#` starts a comment where a word starts: at a line's start, after a blank, or after one of `; & | ( ) < >`,
 *     outside any quote or expansion. After an escaped space, a closing quote, `$`, `}` or the `)` of `$(…)` the
 *     word goes on, and `#` is part of it.
 *   - Quotes: `'…'` to the next `'`; `$'…'` with backslash escapes; `"…"` with `\` before `$ \` " \` and a line
 *     break, and with `$(…)`, `$((…))`, `${…}` and backticks inside it. These nest as bash nests them.
 *   - Here-documents (./shellHeredocs.mjs): `<<WORD`, `<<-WORD`, `<<'WORD'`, `<<"WORD"` and `<<\WORD`; their bodies
 *     start after the next line break that ends a command. `<<<` is a here-string.
 *   - Only a comment on a line of its own, at the top level (outside `$(…)` and every quote) and not on a line that
 *     a `\` continues, may be taken out; any other comment is kept as code. The first line is code when it starts
 *     with `#!`, and is not listed as a comment.
 *   - The line starts inside a quote, an expansion or a here-document, and the line after a continued one, are
 *     significant: a blank line there is kept.
 *   - What the scanner cannot be certain of makes it say so (`unsure`), and the file is then one piece: a quote or
 *     expansion still open at the end, a here-document that never starts, a `case` inside `$(…)` (whose `)` would
 *     end it early), a quote or `#` inside backticks, a `'` inside `${…}` within double quotes, a `#` that starts
 *     a word in arithmetic, the older arithmetic `$[…]`, and a `(` after one of `@ ! + * ?` in a command (an extglob
 *     pattern, whose text runs to its `)` over lines). bash removes every backslash-newline before it reads a token,
 *     so the scanner also finds `case` with them inside or after it; one right after `$` or `<`, or one or more
 *     between `(`, `$(`, `>` or one of `@ ! + * ?` and a `(`, makes the file one piece too.
 * Collaborators: ./shellHeredocs.mjs (the here-documents); ./codeView.mjs (the only caller).
 * Tests: tools/doc-lint/test/shellCommentEdges.test.mjs, tools/doc-lint/test/sourceCommentKinds.test.mjs,
 *   tools/doc-lint/test/hashCommentEdges.test.mjs
 */
import { heredocBodies, heredocWord } from './shellHeredocs.mjs';

/** The word `case`, which bash also reads with backslash-newlines inside it or right after it. */
const CASE_WORD = /c(?:\\\n)*a(?:\\\n)*s(?:\\\n)*e(?:\\\n)*[ \t\n]/y;

/** Opens a frame (a quote or an expansion) of `width` characters at the cursor. */
function push(s, type, width, word = false) {
  s.stack.push({ type, start: s.at, depth: 0 });
  s.at += width;
  s.word = word;
}

/** Closes the innermost frame with its closing `width` characters; its lines become significant. */
function pop(s, width) {
  const frame = s.stack.pop();
  s.at += width;
  s.ranges.push([frame.start + 1, s.at]);
  s.word = false;
}

/** Skips a quote that cannot nest: `'…'`, or `$'…'` with its escapes. */
function skipQuote(s, ansi) {
  let at = s.at + (ansi ? 2 : 1);
  while (at < s.text.length && s.text[at] !== "'") at += ansi && s.text[at] === '\\' ? 2 : 1;
  s.unsure ||= at >= s.text.length;
  s.ranges.push([s.at + 1, at + 1]);
  s.at = Math.min(at + 1, s.text.length);
  s.word = false;
}

/**
 * Whether one or more backslash-newlines start at `at` and a `(` follows them: bash removes them first, so it reads
 * that `(` right after the character before `at`.
 */
function joinedParen(text, at) {
  let next = at;
  while (text.startsWith('\\\n', next)) next += 2;
  return next > at && text[next] === '(';
}

/** A `$` at the cursor: an expansion or a quote that starts with it, or a plain `$` that the word goes on after. */
function dollar(s, quotes) {
  const next = s.text[s.at + 1];
  s.unsure ||=
    next === '[' || s.text.startsWith('\\\n', s.at + 1) || (next === '(' && joinedParen(s.text, s.at + 2));
  if (next === "'" && quotes) return skipQuote(s, true);
  if (next === '"' && quotes) return push(s, 'dq', 2);
  if (next === '(' && s.text[s.at + 2] === '(') return push(s, 'arith', 3);
  if (next === '(') return push(s, 'cmd', 2, true);
  if (next === '{') return push(s, 'param', 2);
  s.at += 1;
  s.word = false;
}

/** A comment from the cursor to the end of its line. */
function comment(s) {
  const { text, at } = s;
  const next = text.indexOf('\n', at);
  const end = next < 0 ? text.length : next;
  const lineStart = text.lastIndexOf('\n', at - 1) + 1;
  const own =
    s.stack.length === 1 && /^[ \t]*$/.test(text.slice(lineStart, at)) && !s.continued.has(lineStart);
  s.comments.push({ pos: at, end, single: true, keep: !own });
  s.at = end;
}

/** One step in a command: at the top level, or inside `$(…)`, `<(…)` or `>(…)`. */
function commandStep(s) {
  const { text, at } = s;
  const char = text[at];
  const frame = s.stack.at(-1);
  if (char === '#' && s.word) return comment(s);
  if (char === '\n') {
    [s.at, s.word] = [at + 1, true];
    if (s.pending.length > 0) heredocBodies(s);
    return;
  }
  s.unsure ||=
    (char === '<' && text.startsWith('\\\n', at + 1)) ||
    ('(>@!+*?'.includes(char) && joinedParen(text, at + 1)) ||
    ('@!+*?'.includes(char) && text[at + 1] === '(');
  if (char === '\\' && text[at + 1] === '\n') {
    s.continued.add(at + 2);
    s.at += 2;
    return;
  }
  if (char === '\\') return void ([s.at, s.word] = [at + 2, false]);
  if (char === "'") return skipQuote(s, false);
  if (char === '"') return push(s, 'dq', 1);
  if (char === '`') return push(s, 'bq', 1);
  if (char === '$') return dollar(s, true);
  if (text.startsWith('<<<', at)) return void ([s.at, s.word] = [at + 3, true]);
  if (text.startsWith('<<', at)) return heredocWord(s);
  if ((char === '<' || char === '>') && text[at + 1] === '(') return push(s, 'cmd', 2, true);
  if (char === '(' && s.word && text[at + 1] === '(') return push(s, 'arith', 2);
  if (char === ')' && frame.type === 'cmd' && frame.depth === 0) return pop(s, 1);
  if (frame.type === 'cmd' && (char === '(' || char === ')')) frame.depth += char === '(' ? 1 : -1;
  CASE_WORD.lastIndex = at;
  s.unsure ||= s.word && frame.type === 'cmd' && CASE_WORD.test(text);
  s.at += 1;
  s.word = ' \t;&|()<>'.includes(char);
}

/** One step inside double quotes. */
function quoteStep(s) {
  const char = s.text[s.at];
  if (char === '"') return pop(s, 1);
  if (char === '$') return dollar(s, false);
  if (char === '`') return push(s, 'bq', 1);
  s.at += char === '\\' && '$`"\\\n'.includes(s.text[s.at + 1]) ? 2 : 1;
}

/** One step inside `${…}`. */
function paramStep(s) {
  const char = s.text[s.at];
  const frame = s.stack.at(-1);
  const quoted = s.stack.findLast((outer) => outer.type !== 'param')?.type === 'dq';
  if (char === '}' && frame.depth === 0) return pop(s, 1);
  if (char === "'" && !quoted) return skipQuote(s, false);
  if (char === '"') return push(s, 'dq', 1);
  if (char === '$') return dollar(s, !quoted);
  if (char === '`') return push(s, 'bq', 1);
  if (char === '{' || char === '}') frame.depth += char === '{' ? 1 : -1;
  s.unsure ||= char === "'";
  s.at += char === '\\' ? 2 : 1;
}

/** One step inside `$((…))` or `((…))`. */
function arithStep(s) {
  const { text, at } = s;
  const char = text[at];
  const frame = s.stack.at(-1);
  if (char === ')' && frame.depth === 0) {
    s.unsure ||= text[at + 1] !== ')';
    return pop(s, text[at + 1] === ')' ? 2 : 1);
  }
  if (char === '$') return dollar(s, false);
  if (char === '"') return push(s, 'dq', 1);
  if (char === '(' || char === ')') frame.depth += char === '(' ? 1 : -1;
  s.unsure ||= char === "'" || char === '`' || (char === '#' && /[\s(]/.test(text[at - 1]));
  s.at += char === '\\' ? 2 : 1;
}

/** One step inside backticks, where the scanner follows no quote, comment, line or nested expansion. */
function backtickStep(s) {
  const { text, at } = s;
  if (text[at] === '`') return pop(s, 1);
  s.unsure ||= `'"#\n`.includes(text[at]) || text.startsWith('$(', at) || text.startsWith('<<', at);
  s.at += text[at] === '\\' ? 2 : 1;
}

const STEPS = { top: commandStep, cmd: commandStep, dq: quoteStep, param: paramStep, arith: arithStep };

/**
 * Reads a shell script.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean, keep: boolean}[], ranges: [number, number][],
 *   continued: Set<number>, unsure: boolean}} The comments (`keep` for one the proof must keep as code), the
 *   ranges of significant line starts, the starts of continued lines, and whether the scanner lost certainty.
 */
export function readShell(text) {
  const s = { text, at: 0, word: true, stack: [{ type: 'top', start: 0, depth: 0 }], pending: [] };
  Object.assign(s, { comments: [], ranges: [], continued: new Set(), unsure: false });
  if (text.startsWith('#!')) s.at = text.indexOf('\n') < 0 ? text.length : text.indexOf('\n');
  while (s.at < text.length) (STEPS[s.stack.at(-1).type] ?? backtickStep)(s);
  s.unsure ||= s.stack.length > 1 || s.pending.length > 0;
  return { comments: s.comments, ranges: s.ranges, continued: s.continued, unsure: s.unsure };
}
