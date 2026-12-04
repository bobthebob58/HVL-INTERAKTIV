/**
 * buildHistorySamples — the parts of a comment or a document that are samples, where the words of a build-history
 * form are quoted or shown as code rather than said.
 *
 * Why: a document shows real commands, and a comment shows real data, in code; a command-line flag or a quoted label
 *      cannot be reworded, so counting it would keep a file on the allowance list for good, while the list has to
 *      reach empty (D-206). The prose around the code, a comment inside it included, can be reworded and is read.
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - Inline: an offset is a sample when an odd number of backticks or double quotes stands before it on its line and
 *     another one after it on the same line, or when a guillemet or a curly double quote opened before it on its line
 *     closes after it on that line. A quote that wraps onto the next line is not a sample there.
 *   - A guillemet quote that opens with a session label or a date names an entry of the build's log, the way the
 *     log's own headings do, rather than quoting a sample, and is read.
 *   - Fenced: a fenced code block runs from the line that opens it with three or more backticks or tildes to the line
 *     that closes it with at least as many of the same mark and nothing after them, or to the end of the text. The
 *     fence may stand after indentation, a quote mark or comment markers, so a fence in a JSDoc example counts too. A
 *     backtick fence whose info string holds a backtick is inline code, not a fence.
 *   - In a fenced code block the fence lines and the code are samples. A comment in the code, from a «#» or «//» that
 *     opens the line or follows a space and has a space after it, is prose; in a source comment the comment's own
 *     marker at the start of each line does not count as such. A diagram block (mermaid) is prose as a whole, since
 *     its notes are read as text.
 * Collaborators: ./buildHistoryForms.mjs (the only caller).
 * Tests: tools/doc-lint/test/buildHistoryForms.test.mjs
 */

const FENCE = /^[\t />*#]*(`{3,}|~{3,})(.*)$/;
const CODE_COMMENT = /(?:^|\s)(?:#|\/\/)(?=\s|$)/;
const LEAD = { comment: /^[\t ]*(?:\/\/+|\*+(?!\/)|#+)?/, document: /^/ };
// WHY: the build's log names its entries by a session label or a day, so a quote that opens so points into it.
const LOG_ENTRY = /^(?:S\d|20\d\d-[01]\d-[0-3]\d)/;

/**
 * The parts of the fenced code blocks of a text that are samples: the fence lines, and the code of each line
 * between them up to a comment in it. A diagram block gives only its fence lines.
 * @param {string} text - A comment or a Markdown document.
 * @param {'comment' | 'document'} kind - What the text is; a comment's own line markers are skipped.
 * @returns {[number, number][]} Start and end offsets, the end not included.
 */
function fencedSamples(text, kind) {
  const samples = [];
  let open = null;
  let offset = 0;
  for (const line of text.split('\n')) {
    const end = offset + line.length;
    const fence = FENCE.exec(line);
    const [mark, rest] = fence ? [fence[1], fence[2]] : ['', ''];
    if (fence && !open && (mark[0] === '~' || !rest.includes('`'))) {
      open = { char: mark[0], length: mark.length, diagram: /^\s*mermaid\b/i.test(rest) };
      samples.push([offset, end]);
    } else if (fence && open && mark[0] === open.char && mark.length >= open.length && !rest.trim()) {
      samples.push([offset, end]);
      open = null;
    } else if (open && !open.diagram) {
      const lead = LEAD[kind].exec(line)[0].length;
      const comment = line.slice(lead).search(CODE_COMMENT);
      samples.push([offset, comment < 0 ? end : offset + lead + comment]);
    }
    offset = end + 1;
  }
  return samples;
}

/**
 * True when an offset lies inside backticks, double quotes or guillemets that open and close on its line.
 * WHY: the closing mark of a quote that wraps onto the next line would otherwise read as an opening one and hide
 * everything after it on that line.
 */
function insideQuotes(text, index) {
  const lineEnd = text.indexOf('\n', index);
  const before = text.slice(text.lastIndexOf('\n', index - 1) + 1, index);
  const after = text.slice(index, lineEnd < 0 ? text.length : lineEnd);
  const open = (mark) => before.split(mark).length % 2 === 0 && after.includes(mark);
  const pair = (opening, closing) =>
    before.lastIndexOf(opening) > before.lastIndexOf(closing) && after.includes(closing);
  const logEntry = LOG_ENTRY.test(before.slice(before.lastIndexOf('«') + 1) + after);
  return open('`') || open('"') || (pair('«', '»') && !logEntry) || pair('“', '”');
}

/**
 * A test for the offsets of one text that lie in a sample: quoted on their line, or code in a fenced code block.
 * @param {string} text - One source comment with its markers, or a whole Markdown document.
 * @param {'comment' | 'document'} kind - What the text is.
 * @returns {(index: number) => boolean} Whether the offset is part of a sample.
 */
export function sampleTest(text, kind) {
  const samples = fencedSamples(text, kind);
  return (index) =>
    samples.some(([start, end]) => index >= start && index < end) || insideQuotes(text, index);
}
