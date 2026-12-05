/**
 * cssJoins — what a removed CSS comment leaves between the code on its two sides, and which space beside it is part
 * of a name rather than layout.
 *
 * Why: CSS reads a comment as nothing at all, not as white space, so `.a/* x *\/.b` is one compound selector while
 *      `.a .b` is two. The comment-only proof takes the prose comments out of a style sheet (./exactView.mjs), and
 *      what stays in their place must keep apart the tokens CSS kept apart, and join no more (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - A removed comment touched by no white space leaves nothing when the code before it ends with punctuation that
 *     ends a token (`{ } ( ) [ ] ; , : >`), when the code after it starts with `{ } ) ] ; , :` or a quote, or when a
 *     letter, `_`, a character outside ASCII, an escaped space or another escaped character meets `.` or `#`, which
 *     cannot continue a name. It leaves an empty comment otherwise (so after a digit or `-` before `.`, and before
 *     `(`, `[` or `>`), and two tokens never merge.
 *   - A character after an odd run of backslashes is escaped: it is part of a name, never punctuation that ends a
 *     token. So `.md\:/* x *\/flex`, the class «md:» and the type selector `flex`, keeps the mark that parts them
 *     from the one class `.md\:flex`. After an even run the backslashes escape each other, and the character is
 *     what it says.
 *   - A space or tab after an odd run of backslashes, or the one space or tab that ends a hex escape (`\31 `), is part
 *     of a name (`cssEscapedSpace`), so it stays beside a removed comment.
 * Collaborators: ./codeView.mjs (the caller, which hands both to ./exactView.mjs).
 * Tests: tools/doc-lint/test/cssCommentEdges.test.mjs, tools/doc-lint/test/cssCommentBytes.test.mjs
 */

/** The characters that end a token on the side before a comment, unless a backslash escapes them. */
const ENDS_TOKEN_BEFORE = '{}()[];,:>';
/** The characters that end a token on the side after a comment, or start a string. */
const ENDS_TOKEN_AFTER = '{})];,:"\'';

/** Whether an odd run of backslashes ends a text before an offset, so that it escapes the character there. */
function escapes(text, end) {
  let slashes = 0;
  while (text[end - 1 - slashes] === '\\') slashes += 1;
  return slashes % 2 === 1;
}

/**
 * Whether a space or tab right after a text of a CSS file is part of a name: CSS reads a backslash and a space as
 * an escaped space, and takes the one space or tab after a hex escape (`\31 `) into that escape.
 * @param {string} before - The text up to the space or tab.
 * @returns {boolean} True when an odd run of backslashes ends the text, or stands before its last one to six hex
 *   digits.
 */
export function cssEscapedSpace(before) {
  let digits = 0;
  while (digits < 7 && /[0-9a-fA-F]/.test(before[before.length - 1 - digits] ?? '')) digits += 1;
  return digits <= 6 && escapes(before, before.length - digits);
}

/**
 * What a CSS comment touched by no whitespace leaves between the text before it and the character after it.
 * @param {string} before - The text before the comment on its line.
 * @param {string | undefined} after - The character after it, if any.
 * @returns {string} Nothing where the two sides cannot merge into one token, an empty comment otherwise.
 */
export function cssJoin(before, after) {
  const last = before.at(-1);
  if (last === undefined || after === undefined) return '';
  const escaped = escapes(before, before.length - 1);
  if ((!escaped && ENDS_TOKEN_BEFORE.includes(last)) || ENDS_TOKEN_AFTER.includes(after)) return '';
  // WHY: `.` and `#` cannot continue a name, and each of these ends one: a space or tab reaches here only as the end
  // of a name (`cssEscapedSpace`), and an escaped character or a letter is part of a name
  const named = escaped || last === ' ' || last === '\t' || /[A-Za-z_\u0080-\uFFFF]/.test(last);
  return named && (after === '.' || after === '#') ? '' : '/**/';
}
