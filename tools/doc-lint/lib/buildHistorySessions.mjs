/**
 * buildHistorySessions — the session form of the build-history check: the label of a build session (a capital S and
 * the session's digit), and the word session or milestone with its number.
 *
 * Why: the session a piece of code came from is build history (D-206). The storage service has the same name as the
 *      third session, and a document may number its own list with S-labels; those uses must pass, or the clean-up
 *      would reword correct text.
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - Counts the word session or milestone, in any case, with one digit or a range of them («Milestones 1–5»); and a
 *     capital S with one digit, alone, with a plus or in a range.
 *   - The third session's label alone shares its name with the storage service; the words around it decide, as
 *     ./buildHistoryS3Label.mjs describes. In a range or with a plus it is always the session.
 *   - In a document, the session column of a requirement heading passes, and so does every S-label of a document that
 *     also numbers them past nine (its own list, such as a list of sources). A label before MUST, SHOULD or MAY names
 *     the specs' requirements of that session, as the traceability tool reads them, and passes.
 *   - A longer word holding S and digits, a path, a class name and an identifier pass.
 * Collaborators: ./buildHistorySteps.mjs (the number parts), ./buildHistoryS3Label.mjs (the third session or the
 *   storage service), ./buildHistoryForms.mjs (the only caller).
 * Tests: tools/doc-lint/test/buildHistorySessions.test.mjs, tools/doc-lint/test/buildHistoryForms.test.mjs,
 *   tools/doc-lint/test/buildHistoryEdges.test.mjs, tools/doc-lint/test/buildHistoryExports.test.mjs
 */
import { DASH, UNITS } from './buildHistorySteps.mjs';
import { isSessionS3 } from './buildHistoryS3Label.mjs';

// WHY: a key name, a class name and a setting (ES256, .stack-S2, S3_ENDPOINT) hold a label's letters and digits
// without being one, so a label is never part of a longer word, path or identifier.
const S_LABEL = new RegExp(`(?<![\\w./#-])S\\d\\+?(?:${DASH}S?\\d\\+?)?(?![\\w]|[-_./]\\w)`, 'g');
const SESSION_WORD = new RegExp(
  `\\b(?:sessions?|milestones?)\\s+\\d(?:${DASH}\\d)?(?!\\d|\\s*(?:${UNITS}|%)\\b)`,
  'gi',
);
const REQUIREMENT_HEADING = /^#{1,6}\s+[A-Z][A-Z0-9]*-\d{3}\s+·\s+[A-Z]+\s+·\s+(?=S\d)/gm;

/**
 * Every build session label in one comment or one document.
 * @param {string} text - One source comment with its markers, or a whole Markdown document.
 * @param {'comment' | 'document'} kind - What the text is; a document's requirement headings and own lists pass.
 * @returns {{index: number, text: string}[]} Each label and its offset in the text.
 */
export function sessionsIn(text, kind) {
  const headingColumns = new Set();
  if (kind === 'document') {
    for (const m of text.matchAll(REQUIREMENT_HEADING)) headingColumns.add(m.index + m[0].length);
  }
  // WHY: a document that numbers S-labels past nine (a list of sources) uses them as its own names.
  const ownNumbering = kind === 'document' && /(?<![\w./#-])S[1-9]\d\b/.test(text);
  const labels = [...(ownNumbering ? [] : text.matchAll(S_LABEL))].filter(
    (m) =>
      !headingColumns.has(m.index) &&
      !/^\s+(?:MUST|SHOULD|MAY)\b/.test(text.slice(m.index + m[0].length, m.index + m[0].length + 8)) &&
      (m[0] !== 'S3' || isSessionS3(text, m.index, m.index + m[0].length)),
  );
  return [...labels, ...text.matchAll(SESSION_WORD)].map((m) => ({ index: m.index, text: m[0] }));
}
