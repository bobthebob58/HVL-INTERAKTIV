/**
 * applyPrintable — makes text from outside safe to print in a terminal (D-215): file names from `npm diff`, names
 * and versions from the lock file, answers from GitHub and the requests typed on the command line.
 *
 * Why: a file name inside a package's tarball, or a request, can hold an escape sequence, a carriage return or a
 *      right-to-left override. Printed as it is, such a character can clear or rewrite what the reviewer reads, or
 *      show a name in another order than the one npm uses.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - SECURITY: every control character (U+0000–U+001F, U+007F–U+009F) and every direction or invisible format
 *     character (U+200B–U+200F, U+202A–U+202E, U+2060–U+2069, U+FEFF) becomes `?`; every other character stays.
 *   - Pure: one text in, one text out.
 * Collaborators: ./applyCli.mjs (prints every line through it).
 * Tests: tools/dependency-update/test/applyPrintable.test.mjs, tools/dependency-update/test/applyReview.test.mjs
 */

// eslint-disable-next-line no-control-regex -- SECURITY: matching control characters is this pattern's purpose.
const UNSAFE = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

/**
 * A text with every control, direction and invisible format character replaced by `?`.
 * @param {unknown} text - The text to print.
 * @returns {string} The text, safe to write to a terminal.
 */
export const printable = (text) => String(text).replace(UNSAFE, '?');
