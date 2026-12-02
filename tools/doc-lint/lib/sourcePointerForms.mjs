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
 *   - Found, in either case: «line 12», «lines 12–14», «lines 12 to 14», «lines 14, 44» and «lines 12–14 and
 *     42–44» (by their first number), also with the number on the next line; «line 12 of `ci.yml`» and «line 3 in
 *     docs/x.md»; and GitHub's form `ci.yml#L28`.
 *   - NOT found: a number that counts something («keeps its lines 30 days», «line 3 of the table»): a letter or
 *     a digit follows it and no file does. Lines named without the word («and 244–256», «l. 12») are not found.
 *   - A paper that means something else by «line 1» must say it another way: there is no exemption.
 *   - Reads text only.
 * Collaborators: ./sourcePointers.mjs.
 * Tests: tools/doc-lint/test/sourcePointerForms.test.mjs
 */

// WHY: after the number, «and» and «or» continue a list of lines, and «of» or «in» with a file name says whose
// lines they are; any other word makes the number a count.
const A_FILE = /\s(?:of|in)\s+`?[\w./-]*\.[A-Za-z]\w*/.source;
const IN_WORDS = new RegExp(
  `#L\\d+(?:-L?\\d+)?|\\blines?\\s+\\d+(?:\\s?(?:[-–]|to)\\s?\\d+)?(?:(?=${A_FILE})|(?!\\s?(?!(?:and|or)\\b)[A-Za-z0-9]))`,
  'gi',
);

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
