/**
 * exactView — the code of a file that is read by line: its text with the comments taken out, and nothing else
 * changed.
 *
 * Why: for CSS, Prisma, shell, Dockerfiles and YAML, the space inside a value, a here-document or a block scalar is
 *      part of what the file means, so the comment-only proof cannot drop the space between words as it does for a
 *      script. It compares the text itself, with only the comments and what they leave behind removed (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - Each removed comment goes with the spaces and tabs that touch it on its own line. A comment that opens its
 *     line (after the indentation) leaves the indentation; one that ends its line leaves the line right-trimmed;
 *     one between code on both sides leaves one space when whitespace touched it on either side, and otherwise what
 *     the reader's `join` says from the text before it on its line and the character after it (CSS: nothing, or an
 *     empty comment where two tokens would otherwise merge, which an escaped character before it may).
 *     Comments that touch each other, with only spaces or tabs between them, go as one. A space or tab that the
 *     reader's `escaped` says belongs to the text before it is not layout, so it stays (CSS: one that a backslash
 *     escapes or that ends a hex escape, which is part of a name; the other kinds give none).
 *   - A removed comment that holds a line break, between code on both sides, ends the line: the code after it
 *     starts a new line. So the code before and after it stay on different lines, as they were, and a comment a
 *     tool reads by its line (a CSS `stylelint-disable-line`) cannot be moved onto another line unseen. When no
 *     whitespace touched such a comment, the line ends with the reader's `glued` mark (CSS: `/**\/`), because there
 *     the comment joined the code on its two sides, where a real line break would part it.
 *   - A line left blank by a removed comment is dropped. Any other blank line is dropped unless it starts inside a
 *     range the reader marks as significant (a string, a here-document, a block scalar, a line after a shell
 *     continuation, the lines a line-scoped directive keeps); the empty line after a final line break is kept,
 *     so a removed or added last line break is a change.
 *   - Everything else stays byte for byte, carriage returns included; what counts as blank is the reader's choice.
 * Collaborators: ./codeView.mjs (the only caller).
 * Tests: tools/doc-lint/test/cssCommentEdges.test.mjs, tools/doc-lint/test/cssCommentBytes.test.mjs,
 *   tools/doc-lint/test/shellCommentEdges.test.mjs, tools/doc-lint/test/yamlCommentEdges.test.mjs,
 *   tools/doc-lint/test/dockerCommentEdges.test.mjs, tools/doc-lint/test/directiveScope.test.mjs
 */

const isBlankSpace = (char) => char === ' ' || char === '\t';

/**
 * How many spaces and tabs end a line as layout: all of them, but the first when the reader's `escaped` says it
 * belongs to the text before it (in CSS `.card\ ` names the class «card », so that space is part of the name).
 */
function layoutTail(line, escaped) {
  const run = /[ \t]*$/.exec(line)[0].length;
  return run > 0 && escaped(line.slice(0, line.length - run)) ? run - 1 : run;
}

/** The characters that end a line in a CSS comment: CSS reads a carriage return and a form feed as line breaks too. */
const LINE_BREAK = /[\n\r\f]/;

/**
 * A test of whether an offset lies in one of a set of ranges.
 * @param {[number, number][]} ranges - Half-open ranges `[from, to)` of offsets, in any order.
 * @returns {(offset: number) => boolean} True for an offset inside one of them.
 */
export function insideRanges(ranges) {
  const sorted = ranges.filter(([from, to]) => to > from).sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [from, to] of sorted) {
    const last = merged.at(-1);
    if (last !== undefined && from <= last[1]) last[1] = Math.max(last[1], to);
    else merged.push([from, to]);
  }
  return (offset) => {
    let low = 0;
    let high = merged.length - 1;
    while (low <= high) {
      const middle = (low + high) >> 1;
      if (offset < merged[middle][0]) high = middle - 1;
      else if (offset >= merged[middle][1]) low = middle + 1;
      else return true;
    }
    return false;
  };
}

/** Whether an offset ends a line: the end of the text, a line feed, or a carriage return before one. */
const endsLine = (text, at) =>
  at >= text.length ||
  text[at] === '\n' ||
  (text[at] === '\r' && (at + 1 === text.length || text[at + 1] === '\n'));

/**
 * The lines of a text with its comments taken out.
 * @param {string} text - The file's text.
 * @param {{remove: {pos: number, end: number}[], significant: (lineStart: number) => boolean, blank: RegExp,
 *   join?: (before: string, after: string | undefined) => string, glued?: string,
 *   escaped?: (before: string) => boolean}} options - The comments to take out (in file order, not overlapping);
 *   whether a blank line that starts at an offset must stay; what a blank line is; what a comment between code on
 *   both sides, touched by no whitespace, becomes, from the text before it on its line and the character after it;
 *   the mark left at the end of the line where such a comment held a line break; and whether a space or tab right
 *   after a text belongs to it (none does unless the reader says so).
 * @returns {{pos: number, text: string}[]} The lines that stay, each with the offset its first character had.
 */
export function exactLines(text, options) {
  const { remove, significant, blank, join = () => ' ', glued = '', escaped = () => false } = options;
  const lines = [];
  let line = { pos: 0, text: '', held: false };
  const copy = (from, to) => {
    let at = from;
    for (let next = text.indexOf('\n', at); next >= 0 && next < to; next = text.indexOf('\n', at)) {
      lines.push({ ...line, text: line.text + text.slice(at, next) });
      line = { pos: next + 1, text: '', held: false };
      at = next + 1;
    }
    line.text += text.slice(at, to);
  };
  let cursor = 0;
  for (let index = 0; index < remove.length; index += 1) {
    copy(cursor, remove[index].pos);
    line.held = true;
    const tail = layoutTail(line.text, escaped);
    let after = remove[index].end;
    let touched = tail > 0;
    let broken = LINE_BREAK.test(text.slice(remove[index].pos, after));
    for (;;) {
      const start = after;
      while (isBlankSpace(text[after])) after += 1;
      touched ||= after > start;
      if (remove[index + 1]?.pos !== after) break;
      index += 1;
      after = remove[index].end;
      broken ||= LINE_BREAK.test(text.slice(remove[index].pos, after));
    }
    const trimmed = line.text.slice(0, line.text.length - tail);
    if (tail === line.text.length) {
      // WHY: the indentation belongs to the code after the comment (in YAML it is structure), so it stays.
    } else if (endsLine(text, after)) line.text = trimmed;
    else if (broken) {
      // WHY: touched by no whitespace, the comment joined the code on its two sides; a mark keeps that apart from a
      // real line break.
      lines.push({ ...line, text: touched ? trimmed : `${trimmed}${glued}` });
      line = { pos: after, text: '', held: true };
    } else if (touched) line.text = `${trimmed} `;
    else line.text += join(line.text, text[after]);
    cursor = after;
  }
  copy(cursor, text.length);
  lines.push(line);
  const last = text.endsWith('\n') ? text.length : -1;
  return lines
    .filter((kept) => !blank.test(kept.text) || (!kept.held && (kept.pos === last || significant(kept.pos))))
    .map(({ pos, text: kept }) => ({ pos, text: kept }));
}
