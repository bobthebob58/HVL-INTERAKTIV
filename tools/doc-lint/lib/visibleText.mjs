/**
 * visibleText — writes out the characters of a text that cannot be seen, so a message or a file name the
 * comment-only proof prints stays on one line and cannot look like another.
 *
 * Why: the proof prints file names and pieces of code on lines that start with ✗ or ✓. A line break or a tab in a
 *      name would split such a line, or print a ✓ line of its own, and a no-break space looks like a space. Writing
 *      these characters out keeps each line whole and each difference visible (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - A line break, a carriage return and a tab are written `\n`, `\r` and `\t`; every other control character,
 *     format character, unassigned or private-use code point, lone surrogate, and space other than U+0020 is
 *     written `\u{..}` with its code point in hexadecimal. Every other character stays as it is.
 * Collaborators: ./codeDifference.mjs, ./gitRun.mjs, ./gitChanges.mjs, ./allowanceRise.mjs and ../commentOnly.mjs (the
 *   callers).
 * Tests: tools/doc-lint/test/commentOnlyOutput.test.mjs, tools/doc-lint/test/commentOnlyMessage.test.mjs
 */

const ESCAPES = { '\n': '\\n', '\r': '\\r', '\t': '\\t' };

/**
 * A text with every character that cannot be seen, and every line break, written out.
 * @param {string} text - The text.
 * @returns {string} The text as a message shows it.
 */
export const visible = (text) =>
  text.replace(/[\p{C}\p{Z}]/gu, (character) =>
    character === ' ' ? character : (ESCAPES[character] ?? `\\u{${character.codePointAt(0).toString(16)}}`),
  );
