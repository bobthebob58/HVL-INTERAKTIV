/**
 * personalData — finds the personal data a problem ticket must not hold before the AI reads it (D-186): an e-mail
 * address or a Feide ID, and an 11-digit number that can be a national identity number, D-number or H-number.
 *
 * Why: a person may type their address or number into a problem report (PROD-015), and support may miss it when the
 *      report becomes a ticket. The AI that works from tickets never reads personal data (NFR-010,
 *      docs/ops/software-factory.md §3.1), so a fixed check looks first.
 * Spec: NFR-010
 * Invariants:
 *   - The text is first brought to one standard form (Unicode NFKC), so a full-width `＠`, a small `﹫` or full-width
 *     digits count as what they look like, and invisible format characters (a zero-width space, a soft hyphen) are
 *     taken out.
 *   - An address is a character of an address right before an `@` and a place right after it, with any spaces, tabs
 *     or line breaks between: a place is a name, a dot and a last part of two or more letters (`hvl.no`, `3t.no`),
 *     with at most one space on each side of a dot, and then only before a last part in small letters. `(at)`, `[at]`,
 *     `{at}`, `(krøllalfa)` and `%40` count as `@`, and so does the word `at` when the word before it holds a dot, an
 *     underscore or a digit (`ola.nordmann at hvl.no`) or `dot` follows the next word (`ola at hvl dot no`): the word
 *     is common in Norwegian sentences (`veit at bilete.jpg …`). `(dot)`, `[.]`, `(punktum)` and the word `dot` count
 *     as a dot. An `@` that names no such place (`@hvl`, `5 @ stk.`, `@ 14.30`, `ltijs@7.0.7`, `@hvl. Takk`) is no
 *     address, also when a sentence in small letters follows digits (`ltijs@7.0.7. den kom`): a spaced dot counts
 *     only after a part that holds a letter. Neither is the image naming `@2x.png` or `@1.5x.png` (a scale, `x`, a
 *     dot and an image extension; D-192). WHY: a refused ticket only goes back to support, so a rare false alarm
 *     (`@kari. ho`) is accepted; a place of digits alone written with a spaced dot (`@123 . no`) is missed.
 *   - PRIVACY: a number is refused when its first six digits can be a date of birth, whatever its control digits (the
 *     control-digit rule changes for numbers issued from 2032; D-186): a day 01–31 or 41–71 (D-number), a month
 *     01–12, 41–52 (H-number) or 81–92 (synthetic test numbers). Digits written in groups with up to three spaces,
 *     dots, slashes, hyphens or dashes (U+2010 to U+2015) between them are read together, and groups in the shapes a
 *     number is written in make one: 11 together; the six of the date (one group, or three of two) followed by the
 *     five (one group, or three and two, or two and three); the date as four and two, or with its year in full,
 *     followed by the five as one group: `010190 12345`, `010190/12345`, `01.01.90 12345`, `010190 123 45`,
 *     `0101 90 12345`, `01.01.1990 12345`. WHY: other shapes are version numbers (`Edg/131.0.2903.112`), which
 *     every report's browser description holds. A Norwegian bank account number written `1503.26.12345` has the
 *     four-two-five shape, and is refused when its first four digits can be a day and a month: it is personal data
 *     too, and a refused ticket only goes back to support.
 *   - SECURITY: the text is read in linear time: each `@` looks only as far as the next one, each word `at` only at
 *     its neighbours, the digits are read in one pass with a few fixed shapes per start, and no pattern backtracks (tested with hostile text at the
 *     length limit, and with the slow-pattern lint rules).
 *   - Only the kinds found are returned, never the text.
 * Collaborators: ./ticketRules.mjs.
 * Tests: tools/ticket-check/test/personalData.test.mjs, tools/ticket-check/test/linearPatterns.test.mjs
 */

/** The kinds of personal data, in the order a verdict names them. */
export const KINDS = ['address', 'identityNumber'];

const FORMAT = /\p{Cf}/gu;
const AT_WORD = / ?[([{] ?(?:at|krøllalfa|alfakrøll) ?[)\]}] ?/giu;
const DOT_WORD = / ?[([{] ?(?:dot|punktum|\.) ?[)\]}] ?/giu;
const ADDRESS_CHARACTER = /[\p{L}\p{N}._%+-]/u;
const NAME = /[\p{L}\p{N}-]+/uy;
const DOT = /\s?\.\s?/y;
const LAST_PART = /^\p{L}{2,}$/u;
const WHITE = /\s/;
const SEPARATORS = new Set([' ', '.', '/', '-', '\u2010', '\u2011', '\u2012', '\u2013', '\u2014', '\u2015']);
/** The image naming `@2x.png`: no place, though it follows an `@` (D-192). */
const IMAGE_SCALE = /\d{1,2}(?:\.\d)?x\.(?:png|jpe?g|gif|webp|avif|svg)(?![\p{L}\p{N}])/iuy;
const HAS_LETTER = /\p{L}/u;
const MOST_SEPARATORS = 3;
/** The shapes a national identity number is written in, as the lengths of its groups of digits. */
const SHAPES = [
  [11],
  [6, 5],
  [6, 3, 2],
  [6, 2, 3],
  [4, 2, 5],
  [2, 2, 2, 5],
  [2, 2, 2, 3, 2],
  [2, 2, 2, 2, 3],
  [2, 2, 4, 5],
];
const AT_ALONE = /(?<=\s)at(?=\s)/giu;
const LOCAL_SIGN = /[._\d]/u;
const DOT_AFTER = /[\p{L}\p{N}-]+\s+dot\s/iuy;

/** The text in one standard form, with the written-out `@` and dots as signs. */
const standardForm = (text) =>
  text
    .normalize('NFKC')
    .replace(FORMAT, '')
    .replace(/%40/gi, '@')
    .replace(AT_WORD, '@')
    .replace(DOT_WORD, '.')
    .replace(AT_ALONE, (word, at, text) => (writtenAt(text, at) ? '@' : word))
    .replace(/\sdot\s/giu, '.');

/** The word before `at` (at index `at` in `text`), back to the space before it. */
function wordBefore(text, at) {
  let start = pastSpaces(text, at - 1, -1);
  const end = start + 1;
  while (start >= 0 && !WHITE.test(text[start])) start -= 1;
  return text.slice(start + 1, end);
}

/** Whether the word `at` at index `at` stands for `@`: the word before looks like an address's, or `dot` follows. */
function writtenAt(text, at) {
  if (LOCAL_SIGN.test(wordBefore(text, at))) return true;
  DOT_AFTER.lastIndex = pastSpaces(text, at + 2, 1);
  return DOT_AFTER.test(text);
}

/** The index past any spaces, tabs or line breaks from `index`, stepping by `step` (1 forwards, -1 back). */
function pastSpaces(text, index, step) {
  let at = index;
  while (WHITE.test(text[at] ?? '')) at += step;
  return at;
}

/** Whether a place starts at `start`: a name, then dotted parts, one of them a last part of two or more letters. */
function placeAt(text, start) {
  IMAGE_SCALE.lastIndex = start;
  if (IMAGE_SCALE.test(text)) return false;
  NAME.lastIndex = start;
  const first = NAME.exec(text)?.[0];
  if (!first) return false;
  let named = HAS_LETTER.test(first);
  for (let at = NAME.lastIndex; ; at = NAME.lastIndex) {
    DOT.lastIndex = at;
    const dot = DOT.exec(text);
    if (!dot) return false;
    NAME.lastIndex = DOT.lastIndex;
    const part = NAME.exec(text)?.[0];
    if (!part) return false;
    // WHY: «hvl . no» hides an address, «@hvl. Takk» ends a sentence; a spaced dot counts before small letters only,
    // and only after a part with a letter: «ltijs@7.0.7. den» and «@ 14.30. deretter» end a sentence after digits.
    const spaced = dot[0] !== '.';
    if (LAST_PART.test(part) && (!spaced || (named && part === part.toLowerCase()))) return true;
    named ||= HAS_LETTER.test(part);
  }
}

/** Whether the text holds an address: some `@` with an address character before it and a place after it. */
function holdsAddress(text) {
  for (let at = text.indexOf('@'); at !== -1; at = text.indexOf('@', at + 1)) {
    const before = pastSpaces(text, at - 1, -1);
    if (before < 0 || !ADDRESS_CHARACTER.test(text[before])) continue;
    if (placeAt(text, pastSpaces(text, at + 1, 1))) return true;
  }
  return false;
}

/** Whether two digits can be a day of birth: 01–31, or 41–71 in a D-number. */
const canBeDay = (digits) => {
  const day = Number(digits);
  return (day >= 1 && day <= 31) || (day >= 41 && day <= 71);
};

/** Whether two digits can be a month of birth: 01–12, 41–52 in an H-number, 81–92 in a synthetic test number. */
const canBeMonth = (digits) => {
  const month = Number(digits) % 40;
  return Number(digits) < 93 && month >= 1 && month <= 12;
};

/** Whether some groups in a row, in a shape a number is written in, make 11 digits that can start with a birth date. */
function groupsHoldNumber(groups) {
  for (let first = 0; first < groups.length; first += 1) {
    for (const shape of SHAPES) {
      const taken = groups.slice(first, first + shape.length);
      if (taken.length !== shape.length || taken.some((group, i) => group.length !== shape[i])) continue;
      const digits = taken.join('');
      if (canBeDay(digits.slice(0, 2)) && canBeMonth(digits.slice(2, 4))) return true;
    }
  }
  return false;
}

/** Whether the text holds digits that can be a national identity number, D-number or H-number. */
function holdsIdentityNumber(text) {
  const isDigit = (character) => character >= '0' && character <= '9';
  let groups = [];
  for (let at = 0; at < text.length;) {
    if (!isDigit(text[at])) {
      at += 1;
      continue;
    }
    const start = at;
    while (isDigit(text[at])) at += 1;
    groups.push(text.slice(start, at));
    let gap = at;
    while (gap - at < MOST_SEPARATORS && SEPARATORS.has(text[gap])) gap += 1;
    if (gap > at && isDigit(text[gap])) {
      at = gap;
      continue;
    }
    if (groupsHoldNumber(groups)) return true;
    groups = [];
  }
  return false;
}

/**
 * The kinds of personal data a text holds.
 * @param {string} text - A ticket's title, text and comments.
 * @returns {('address' | 'identityNumber')[]} The kinds found, each once, in the order of `KINDS`.
 */
export function personalDataKinds(text) {
  const standard = standardForm(text);
  const found = { address: holdsAddress(standard), identityNumber: holdsIdentityNumber(standard) };
  return KINDS.filter((kind) => found[kind]);
}
