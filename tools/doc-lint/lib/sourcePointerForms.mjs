/**
 * sourcePointerForms — finds the places where a paper names lines in words («runbook.md, lines 12–14»), which no
 * check can hold.
 *
 * Why: ./sourcePointers.mjs holds a pointer written as a path, a colon and lines. Lines named in words are left
 *      behind by a new line just as easily, and nothing would say so: 17 such places were in the assurance papers
 *      on 2026-12-02, and half were stale (D-194). So a held paper writes every line it names as `file:lines`.
 * Spec: NFR-004
 * Invariants:
 *   - Found: «line 12», «lines 12–14», «lines 14, 44» and «lines 12–14 and 42–44» (by their first number).
 *   - NOT found: a number that counts something («keeps its lines 30 days», «line 3 of the table»): a letter or a
 *     digit follows it. Lines named without the word «line» («and 244–256») are not found either; the papers do
 *     not write them.
 *   - Reads text only.
 * Collaborators: ./sourcePointers.mjs.
 * Tests: tools/doc-lint/test/sourcePointerForms.test.mjs
 */

// WHY: «and» and «or» may follow, because they continue a list of lines; any other word makes the number a count.
const IN_WORDS = /\blines? \d+(?:[-–]\d+)?(?! ?(?!(?:and|or)\b)[A-Za-z0-9])/g;

/**
 * The places where a text names lines in words.
 * @param {string} text - A paper's text.
 * @returns {{line: number, words: string}[]} The paper's line and the words found there.
 */
export const linesInWords = (text) =>
  [...text.matchAll(IN_WORDS)].map((match) => ({
    line: text.slice(0, match.index).split('\n').length,
    words: match[0],
  }));
