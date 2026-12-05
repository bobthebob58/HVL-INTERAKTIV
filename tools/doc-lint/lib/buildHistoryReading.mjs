/**
 * buildHistoryReading — how the build-history scan reads one file: which of a document's text it reads, and whether
 * a quoted span in the file is a sample.
 *
 * Why: the scan reads every document, but two kinds of text in them are not the authors' prose. A spec's «Load in
 *      sessions» row names the build sessions that load each section, by design; and the conformance report is
 *      written by its generator (tools/a11y-report, whose sources are scanned) on every run, except for the blocks
 *      people write between its manual markers, which are prose like any other (DOC-015, DOC-016). The files that
 *      describe the check itself quote the forms it counts, so a quoted span there is an example; everywhere else a
 *      quote is a sentence a reader reads.
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - A spec under docs/specs/ is read without its «Load in sessions» table row.
 *   - Of the conformance report only the text between `<!-- manual:start … -->` and `<!-- manual:end … -->` is read;
 *     a block left open is read to the end of the file. Every other character becomes a space, so lines keep their
 *     numbers.
 *   - Every other document is read whole.
 *   - Quoted spans (double quotes, curly double quotes and guillemets) are samples only in QUOTED_SAMPLE_FILES and
 *     in the check's own library and test files (QUOTED_SAMPLE_PREFIXES); backticks are samples everywhere, which
 *     ./buildHistorySamples.mjs decides.
 * Collaborators: ./buildHistoryScan.mjs (the only caller).
 * Tests: tools/doc-lint/test/buildHistoryScan.test.mjs, tools/doc-lint/test/buildHistorySamples.test.mjs,
 *   tools/doc-lint/test/buildHistoryExports.test.mjs
 */

/** The generated conformance report, of which only the blocks people write are read. */
export const CONFORMANCE_REPORT = 'docs/accessibility/WCAG-CONFORMANCE-REPORT.md';

/** The files that describe the check and its forms, where a quoted span is an example of a form. */
export const QUOTED_SAMPLE_FILES = [
  'docs/DOCUMENTATION-STANDARD.md',
  'CLAUDE.md',
  'tools/doc-lint/README.md',
  '.claude/skills/hvl-step/SKILL.md',
  'tools/doc-lint/checks/buildHistory.mjs',
  'tools/doc-lint/historyAllowance.mjs',
];

/** The beginnings of the paths of the check's own library and test files, where a quoted span is an example too. */
export const QUOTED_SAMPLE_PREFIXES = ['tools/doc-lint/lib/buildHistory', 'tools/doc-lint/test/buildHistory'];

// WHY: the specs' opening table names the build sessions that load each section; that row is history by design.
const LOAD_ROW = /^\|\s*\*\*Load in sessions\*\*\s*\|.*$/gm;
const MANUAL_START = /<!--\s*manual:start\b[^>]*-->/g;
const MANUAL_END = /<!--\s*manual:end\b[^>]*-->/g;

/** The text with every character but a line break made a space, so offsets and lines do not move. */
const blank = (text) => text.replace(/[^\n]/g, ' ');

/** The conformance report with everything outside its manual blocks blanked, the markers included. */
function manualBlocksOnly(text) {
  let kept = '';
  let at = 0;
  for (const start of text.matchAll(MANUAL_START)) {
    if (start.index < at) continue;
    const from = start.index + start[0].length;
    MANUAL_END.lastIndex = from;
    const end = MANUAL_END.exec(text);
    const to = end ? end.index : text.length;
    kept += blank(text.slice(at, from)) + text.slice(from, to);
    at = to;
  }
  return kept + blank(text.slice(at));
}

/**
 * A document's text as the scan reads it, the lines kept.
 * @param {string} file - Repository-relative path of the document.
 * @param {string} text - The document's text.
 * @returns {string} The text with the parts that are not the authors' prose blanked.
 */
export function readable(file, text) {
  if (file === CONFORMANCE_REPORT) return manualBlocksOnly(text);
  return file.startsWith('docs/specs/') ? text.replace(LOAD_ROW, (row) => ' '.repeat(row.length)) : text;
}

/**
 * Whether a quoted span in a file is a sample rather than prose.
 * @param {string} file - Repository-relative path.
 * @returns {boolean} True for the files that describe the check itself.
 */
export const quotesAreSamples = (file) =>
  QUOTED_SAMPLE_FILES.includes(file) || QUOTED_SAMPLE_PREFIXES.some((prefix) => file.startsWith(prefix));
