/**
 * directiveReach — how far a comment that steers a tool on one line reaches: the text between it and the code it acts
 * on, which the comment-only proof keeps as code.
 *
 * Why: `// eslint-disable-next-line` acts on the next line with code, so a line or a comment put between it and that
 *      line moves it off its code; that text must count as code. A directive that acts on the line it trails acts on
 *      that line alone, so the prose below it may change freely, but code moved onto or off its line changes what it
 *      covers (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - Files read by line: a line-scoped directive reaches from the start of its line to the start of the next line
 *     with code, blank lines and comments included. One marked `ownLine` that trails code on its line reaches to the
 *     end of that line only.
 *   - Scripts: a line-scoped directive reaches from its end to the next token. One marked `ownLine` that trails a
 *     token on its line, with no line break between, reaches to the end of its line only; `lineCode` then gives the
 *     code of that line without comments and white space, which the view keeps beside the directive.
 *   - A directive whose reach ends at its own line is marked `trailing` on the comment.
 * Collaborators: ./codeView.mjs (the only caller), ./commentDirectives.mjs (what is line-scoped).
 * Tests: tools/doc-lint/test/directiveScope.test.mjs, tools/doc-lint/test/scriptSoundness.test.mjs
 */

/** JavaScript's line terminators, which also end a line for the tools that read a directive by its line. */
const LINE_BREAK = /[\n\r\u2028\u2029]/;

/** The text with every comment's characters made spaces, but those `kept` matches, so the offsets stay. */
function masked(text, comments, kept) {
  let [result, at] = ['', 0];
  for (const comment of comments) {
    result += text.slice(at, comment.pos) + text.slice(comment.pos, comment.end).replace(kept, ' ');
    at = comment.end;
  }
  return result + text.slice(at);
}

/** Where the line of an offset starts and ends, by the line breaks a set of characters names. */
function lineAround(text, offset, breaks) {
  let [start, end] = [offset, offset];
  while (start > 0 && !breaks.test(text[start - 1])) start -= 1;
  while (end < text.length && !breaks.test(text[end])) end += 1;
  return [start, end];
}

/**
 * The reach of each line-scoped directive in a file read by line.
 * @param {string} text - The file's text.
 * @param {{pos: number, end: number, directive: object | null}[]} comments - Every comment, in file order.
 * @param {RegExp} blank - What a blank line is in the file's kind.
 * @returns {[number, number][]} One half-open range per line-scoped directive; a trailing one is marked on its comment.
 */
export function directiveReach(text, comments, blank) {
  const scoped = comments.filter((comment) => comment.directive?.lineScoped);
  if (scoped.length === 0) return [];
  const code = masked(text, comments, /[^\n]/g);
  return scoped.map((comment) => {
    const from = text.lastIndexOf('\n', comment.pos - 1) + 1;
    let start = text.indexOf('\n', comment.end) + 1;
    comment.trailing = comment.directive.ownLine === true && !blank.test(code.slice(from, comment.pos));
    while (!comment.trailing && start > 0 && start < text.length) {
      const end = code.indexOf('\n', start);
      if (!blank.test(code.slice(start, end < 0 ? text.length : end))) break;
      start = end + 1;
    }
    return [from, start > 0 ? start : text.length];
  });
}

/**
 * The reach of each line-scoped directive in a script.
 * @param {string} text - The script's text.
 * @param {{pos: number, end: number}[]} tokens - The parser's tokens, in file order.
 * @param {{pos: number, end: number, directive: object | null}[]} comments - Every comment, in file order.
 * @returns {[number, number][]} One half-open range per line-scoped directive; a trailing one is marked on its
 *   comment, with the code of its line as `lineCode`.
 */
export function scriptReach(text, tokens, comments) {
  let index = 0;
  let code;
  return comments
    .filter((comment) => comment.directive?.lineScoped)
    .map((comment) => {
      while (index < tokens.length && tokens[index].pos < comment.end) index += 1;
      const previous = tokens[index - 1];
      const between = previous === undefined ? '\n' : text.slice(previous.end, comment.pos);
      comment.trailing = comment.directive.ownLine === true && !LINE_BREAK.test(between);
      if (!comment.trailing) return [comment.end, tokens[index]?.pos ?? text.length];
      code ??= masked(text, comments, /[^\n\r\u2028\u2029]/g);
      const [start, end] = lineAround(text, comment.pos, LINE_BREAK);
      comment.lineCode = code.slice(start, end).replace(/\s+/g, '');
      return [comment.end, end];
    });
}
