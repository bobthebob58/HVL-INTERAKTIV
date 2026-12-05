/**
 * codeDifference — where two code views of a file first differ, said in words for the comment-only proof.
 *
 * Why: a reader may give a whole file, or a long comment that steers a tool, as one piece. Showing only the start of
 *      two long pieces would print two lines that look the same, so the message shows the place where they first
 *      differ, with a little context on both sides, and writes out characters that cannot be seen (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - A piece is a string, or `{ text, line }` with the line it starts on; a piece that starts with a line break
 *     marks a line break before it. The pieces are compared as they are; the message only describes the first
 *     difference.
 *   - A piece of at most 100 characters is shown whole; a longer one from about 30 characters before the first
 *     differing character to about 30 after, cut at a space where one is near and marked with … where cut.
 *   - The line named is the line of the first differing character, when the reader gives lines.
 *   - Line breaks, tabs, control characters and characters that print as nothing or as a space other than U+0020
 *     are written out (`\n`, `\u{a0}`, ./visibleText.mjs), so a message stays on one line. When a character at the
 *     difference prints but is not plain ASCII, the code points of up to three characters from there on each side
 *     follow, so two pieces that look alike (a composed and a decomposed letter, a Latin and a Cyrillic letter, two
 *     letters outside the Basic Multilingual Plane) are told apart. Characters are counted by code point, so a
 *     difference never starts inside one.
 *   - `firstMovedLine` names the first code piece whose line differs, for files whose line numbers matter.
 * Collaborators: ./visibleText.mjs; ./changeVerdicts.mjs (the caller).
 * Tests: tools/doc-lint/test/commentOnlyMessage.test.mjs, tools/doc-lint/test/commentOnly.test.mjs,
 *   tools/doc-lint/test/commentOnlyEdges.test.mjs, tools/doc-lint/test/commentOnlyFixtures.test.mjs
 */

import { visible } from './visibleText.mjs';

const SHOWN = 100;
const CONTEXT = 30;

const textOf = (piece) => (typeof piece === 'string' ? piece : piece?.text);
const lineOf = (piece) => (typeof piece === 'object' && piece !== null ? piece.line : undefined);

/** How many UTF-16 units two texts share at their start, never ending inside a character. */
function sharedStart(was, is) {
  let index = 0;
  while (index < was.length && index < is.length && was[index] === is[index]) index += 1;
  // WHY: two letters outside the Basic Multilingual Plane may share their first unit; the difference starts at the
  // character, so its code point is counted whole.
  const high = index > 0 ? was.charCodeAt(index - 1) : 0;
  return high >= 0xd800 && high <= 0xdbff ? index - 1 : index;
}

/** A piece as a message shows it: whole when short, else around the place `at` where it differs. */
function shown(text, at) {
  if (text === undefined) return 'the end of the file';
  if (text.length <= SHOWN) return `«${visible(text)}»`;
  let start = Math.max(0, at - CONTEXT);
  const space = text.indexOf(' ', start);
  if (start > 0 && space !== -1 && space < at) start = space + 1;
  let end = Math.min(text.length, at + CONTEXT);
  const lastSpace = text.lastIndexOf(' ', end);
  if (end < text.length && lastSpace > at) end = lastSpace;
  return `«${start > 0 ? '…' : ''}${visible(text.slice(start, end))}${end < text.length ? '…' : ''}»`;
}

/** Up to three characters of a text from `at`, as code points (U+00E5). */
const codePoints = (text, at) =>
  [...text.slice(at)]
    .slice(0, 3)
    .map((character) => `U+${character.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`)
    .join(' ');

/** The code points from the difference on, when a character there prints but is not plain ASCII; else nothing. */
function pointsAt(was, is, at) {
  const near = [was, is].map((text) => text.slice(at, at + 3));
  // WHY: a character that does not print is already written out; one that prints can look like another.
  if (!near.some((text) => /[^\x20-\x7e\p{C}\p{Z}]/u.test(text))) return '';
  return ` (from the difference: ${codePoints(was, at)} became ${codePoints(is, at)})`;
}

/** " near line N", counting the line breaks inside the piece before the difference, or nothing without a line. */
function near(piece, text, at) {
  const line = lineOf(piece);
  if (typeof line !== 'number') return '';
  return ` near line ${line + (text.slice(0, at).match(/\n/g)?.length ?? 0)}`;
}

/**
 * Where two code views first differ, said in words.
 * @param {(string | {text: string, line?: number})[]} before - The view at the base.
 * @param {(string | {text: string, line?: number})[]} after - The view in the last commit.
 * @param {string} [what] - What differs, as the message names it.
 * @returns {string | undefined} The message, or undefined when the views are equal.
 */
export function firstDifference(before, after, what = 'the code') {
  const length = Math.max(before.length, after.length);
  for (let index = 0; index < length; index += 1) {
    const [was, is] = [textOf(before[index]), textOf(after[index])];
    if (was === is) continue;
    const [plainWas, plainIs] = [was, is].map((text) => text?.replace(/^\n/, ''));
    const piece = after[index] ?? before[index];
    const plain = plainIs ?? plainWas;
    if (plainWas !== plainIs) {
      const at = sharedStart(plainWas ?? '', plainIs ?? '');
      const points = plainWas === undefined || plainIs === undefined ? '' : pointsAt(plainWas, plainIs, at);
      return `${what} differs${near(piece, plain, at)}: ${shown(plainWas, at)} became ${shown(plainIs, at)}${points}`;
    }
    const how = is.startsWith('\n') ? 'added' : 'removed';
    return `${what} differs${near(piece, plain, 0)}: a line break was ${how} before ${shown(plainIs, 0)}`;
  }
  return undefined;
}

/**
 * The first code piece whose line differs between two views that hold the same pieces, said in words.
 * @param {{text: string, line: number}[]} before - The view at the base.
 * @param {{text: string, line: number}[]} after - The view in the last commit, piece for piece the same text.
 * @returns {string | undefined} The message, or undefined when every piece is on the same line.
 */
export function firstMovedLine(before, after) {
  const index = before.findIndex((piece, at) => lineOf(piece) !== lineOf(after[at]));
  if (index === -1) return undefined;
  const text = textOf(after[index]).replace(/^\n/, '');
  return `the code moved from line ${lineOf(before[index])} to line ${lineOf(after[index])} at ${shown(text, 0)}`;
}
