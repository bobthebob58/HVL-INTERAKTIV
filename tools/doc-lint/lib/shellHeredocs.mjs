/**
 * shellHeredocs — reads the here-documents of a shell script for the shell reader: the word after `<<`, and the
 * body lines that follow the command.
 *
 * Why: a here-document's body is text the command reads, not shell code, so a `#` in it is never a comment and
 *      every space in it counts. Its body starts after the line that opens it and ends only at its word (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - The word may be plain, quoted in part or whole (`'EOF'`, `"EOF"`, `E"O"F`) or escaped (`\EOF`); the quotes
 *     and backslashes are dropped. A word with `$` or a backtick, an empty word or an unclosed quote makes the
 *     reading unsure, since bash would not match it as written.
 *   - A body ends at a line that is exactly the word; for `<<-` leading tabs are stripped first. A plain `<<` body
 *     does not end at a tab-indented word. A body whose word never comes runs to the end of the file, as bash
 *     reads it (with a warning).
 *   - Every line of a body is significant: its range is added to the reader's ranges.
 * Collaborators: ./shellComments.mjs (the only caller, which owns the scanner state `s`).
 * Tests: tools/doc-lint/test/shellCommentEdges.test.mjs, tools/doc-lint/test/hashCommentEdges.test.mjs
 */

/**
 * Reads a here-document's word after `<<` or `<<-` at the cursor, and puts it on the list of bodies to read.
 * @param {{text: string, at: number, word: boolean, unsure: boolean, pending: {name: string, strip: boolean}[]}} s -
 *   The shell scanner's state, with the cursor on `<<`.
 * @returns {void}
 */
export function heredocWord(s) {
  const { text } = s;
  let at = s.at + 2;
  const strip = text[at] === '-';
  if (strip) at += 1;
  while (text[at] === ' ' || text[at] === '\t') at += 1;
  let name = '';
  while (at < text.length && !/[\s;&|()<>]/.test(text[at])) {
    const char = text[at];
    const close = char === "'" || char === '"' ? text.indexOf(char, at + 1) : -1;
    if (close > 0) [name, at] = [name + text.slice(at + 1, close), close + 1];
    else if (char === '\\') [name, at] = [name + (text[at + 1] ?? ''), at + 2];
    else [name, at] = [name + char, at + 1];
    s.unsure ||= char === '$' || char === '`' || ((char === "'" || char === '"') && close < 0);
  }
  s.unsure ||= name === '' || /[\\$`]/.test(name);
  s.pending.push({ name, strip });
  s.at = at;
  s.word = false;
}

/**
 * Reads the bodies of the waiting here-documents, from the cursor at the start of a line.
 * @param {{text: string, at: number, ranges: [number, number][], pending: {name: string, strip: boolean}[]}} s -
 *   The shell scanner's state, with the cursor at the start of the line after the command.
 * @returns {void}
 */
export function heredocBodies(s) {
  const { text } = s;
  for (const { name, strip } of s.pending) {
    const start = s.at;
    let found = false;
    while (s.at < text.length && !found) {
      const next = text.indexOf('\n', s.at);
      const end = next < 0 ? text.length : next;
      const line = text.slice(s.at, end);
      found = (strip ? line.replace(/^\t+/, '') : line) === name;
      s.at = Math.min(end + 1, text.length);
    }
    s.ranges.push([start, s.at]);
  }
  s.pending = [];
}
