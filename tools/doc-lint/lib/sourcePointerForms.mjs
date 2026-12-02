/**
 * sourcePointerForms — finds the places where a paper names lines in words («runbook.md, lines 12–14»), which no
 * check can hold.
 *
 * Why: ./sourcePointers.mjs holds a pointer written as a path, a colon and lines. Lines named in words are left
 *      behind by a new line just as easily, and nothing would say so: the assurance papers named lines in words
 *      in about 60 places on 2026-12-02, and about 40 of them were stale (D-194). So a held paper writes every
 *      line it names as `file:lines`.
 * Spec: NFR-004
 * Invariants:
 *   - Found, in either case: the word «line» or «lines» with a number after it, also on the next line («line 12»,
 *     «Lines 12–14», «lines 12 to 14 run the gate»), and GitHub's form `ci.yml#L28`.
 *   - There is no exemption: a paper that counts lines says it another way («its lines for 30 days»). Telling a
 *     count from a place by the words around it was tried, and missed «line 28 sets the limit».
 *   - NOT found: lines named without the word («and 244–256», «l. 12»).
 *   - Reads text only.
 * Collaborators: ./sourcePointers.mjs.
 * Tests: tools/doc-lint/test/sourcePointerForms.test.mjs
 */

const IN_WORDS = /#L\d+(?:-L?\d+)?|\blines?\s+\d+(?:\s?(?:[-–]|to)\s?\d+)?/gi;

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
