/**
 * buildHistoryOwner — the owner form of the build-history check: the repository owner credited with a decision or a
 * request.
 *
 * Why: who asked for something is build history, and a newcomer needs the reason instead (D-206). The owner is also a
 *      role the project's rules name (a new dependency needs the owner's approval) and the word for the owner of an
 *      activity; those present-tense uses must pass, or the clean-up would reword correct text.
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - Counts the word owner, or repository owner, after «the» or «our», or where it opens a line, a bracket, a list
 *     item, a quote or a table cell, when a possessive and a noun of deciding follow (one of NOUNS, such as decision,
 *     request, choice, mock-up or try, perhaps after first, own or final), or a verb of deciding in the past or
 *     perfect tense (one of VERBS, such as decided, asked or approved, also after «has» or «had»), or decision,
 *     request or choice without the possessive.
 *   - Also counts such a verb followed by «by» or «with» the owner, such a noun followed by «of the owner», the
 *     owner followed by a comma and a date, the shape «(owner, YYYY-MM-DD)», and «by the owner on» a date.
 *   - A phrase may wrap onto the next line: the comment or quote marker that opens that line is read as spaces, so
 *     offsets do not move.
 *   - Passes: the owner's noun after a word of need (needs, requires, without, waits for, asks for, seeks), which
 *     states a rule; «of the owner's choice», which means any the owner picks; a decision or choice followed by a
 *     colon and two ways joined by «or», which is a question still open; an owner named with another possessive or
 *     article, followed by «of», accepting a consent text, or written as an identifier.
 *   - Known limit: an activity's owner written as «the owner» before a verb of deciding counts; write «the
 *     activity's owner» there.
 * Collaborators: ./buildHistoryForms.mjs (the only caller).
 * Tests: tools/doc-lint/test/buildHistoryOwner.test.mjs, tools/doc-lint/test/buildHistoryForms.test.mjs
 */

const NOUNS =
  'decision|request|choice|approval|wish|idea|instruction|answer|go-ahead|preference|mock-?up|try|tries|suggestion';
const ORDER = '(?:(?:first|second|third|own|final|last|latest|earlier|later|original)\\s+)?';
// WHY: «accepted» and «confirmed» are left out: an activity's owner accepts a consent text.
const VERBS = 'decided|asked|chose|approved|wanted|wished|agreed|requested|picked|preferred';
const WHO = '(?:repository\\s+)?owner';
const OPENS = '(?:\\b(?:the|our)\\s+|(?<=(?:^|[(|>*#/-])[ \\t]*))';
const OWNER = new RegExp(
  [
    `${OPENS}${WHO}(?:['’]s\\s+${ORDER}(?:${NOUNS})s?|\\s+(?:(?:has|had)\\s+(?:${VERBS}|chosen)|${VERBS})|\\s+(?:decision|request|choice)s?)\\b`,
    `\\b(?:${VERBS})\\s+(?:by|with)\\s+the\\s+${WHO}\\b`,
    `\\b(?:${NOUNS})s?\\s+of\\s+(?:the|our)\\s+${WHO}\\b(?!['’])`,
    `(?<![\\w'’-])(?:the\\s+)?${WHO}(?=,\\s*20\\d\\d-[01]\\d-[0-3]\\d)`,
    `\\bby\\s+(?:the|our)\\s+${WHO}(?=\\s+on\\s+20\\d\\d-[01]\\d-[0-3]\\d)`,
  ].join('|'),
  'gim',
);
const RULE_BEFORE =
  /\b(?:needs?|needing|requires?|requiring|without|awaits?|awaiting|(?:waits?|waiting|asks?|asking)\s+for|seeks?|seeking)\s+$/i;
const LINE_MARKERS = /\n[ \t]*(?:\/\/+|\*+(?!\/)|#+|>+)/g;
// WHY: «Owner decision: pin it or wait» asks for a decision that has not been made; it is present-tense text.
const OPEN_QUESTION = /^\s*:(?:[^.|\n]|\.(?!\s|$))*\bor\b/i;

/**
 * Every place in a text where the repository owner is credited with a decision or a request.
 * @param {string} text - One source comment with its markers, or a whole Markdown document.
 * @returns {{index: number, text: string}[]} Each match and its offset in the text.
 */
export function ownersIn(text) {
  const flat = text.replace(LINE_MARKERS, (marker) => `\n${' '.repeat(marker.length - 1)}`);
  return [...flat.matchAll(OWNER)]
    .filter((m) => {
      const before = flat.slice(Math.max(0, m.index - 30), m.index);
      if (RULE_BEFORE.test(before)) return false;
      const end = m.index + m[0].length;
      if (/\b(?:decision|choice)$/i.test(m[0]) && OPEN_QUESTION.test(flat.slice(end, end + 200)))
        return false;
      return !(/\bof\s+$/i.test(before) && /\bchoice\b/i.test(m[0]));
    })
    .map((m) => ({ index: m.index, text: m[0] }));
}
