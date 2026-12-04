/**
 * buildHistoryDates — the dates in a code comment that say when something was decided, written or checked.
 *
 * Why: such a date is build history, which a comment does not carry (DOC-016); a date the code needs, such as a
 *      deadline or an expiry, stays (D-206). The rule had to be one a reader can apply by eye.
 * Spec: DOC-016
 * Invariants:
 *   - The rule, in one sentence: an ISO date counts unless the last three words before it, in the same clause, make
 *     it a limit the code needs (a word such as until, expires, ends, deadline, due, by, before, after, from, valid or
 *     between), an example (e.g., i.e., example, such as, like) or an upstream release (released, published); NEEDED
 *     below holds every such word.
 *   - A clause ends at an opening bracket, a comma, a semicolon or the end of a sentence; so a date that stands alone
 *     in brackets, or after a decision number and a comma, counts.
 *   - A date in a list of dates, joined by commas, «and» or «or», is read with the words before the list's first
 *     date, so a list after «until» or «such as» passes as a whole.
 *   - A date right after a quote mark or backtick, or joined to a time by T, a colon or a space (a timestamp), is
 *     data and passes; so is a day that does not exist (the thirtieth of February), which can only be an example.
 *   - A year before 2026, when the project began, passes: such a date is a test fixture or an upstream fact.
 *   - Comment markers at the start of a line are read as spaces, so a clause may run over two comment lines.
 * Collaborators: ./buildHistoryForms.mjs (the only caller).
 * Tests: tools/doc-lint/test/buildHistoryDates.test.mjs, tools/doc-lint/test/buildHistoryForms.test.mjs
 */

const DATE = /(?<![\w-])20(?:2[6-9]|[3-9]\d)-[01]\d-[0-3]\d(?![\w-]|T\d|:\d| \d\d?:\d\d)/g;
// WHY: the earlier dates of a list, each with its time and the comma, «and» or «or» after it.
const LIST_BEFORE = /(?:\b\d{4}-[01]\d-[0-3]\d(?:T[\d:.]+Z?)?\s*(?:,|\band\b|\bor\b)\s*)+$/i;
const QUOTE = /[`'"«“‘]$/;
const NEEDED =
  /\b(?:until|till|through|expires?|expired|expiry|expiring|ends?|ending|deadline|due|by|before|after|from|valid|between|released?|published|e_g_|i_e_|example|such\s+as|like)\b/i;

/**
 * The last three words before an offset, within their clause, with comment markers read as spaces and the earlier
 * dates of a list skipped.
 * @param {string} text - The comment.
 * @param {number} index - Where the date starts.
 * @returns {string} Up to three words.
 */
function wordsBefore(text, index) {
  const clause = text
    .slice(Math.max(0, index - 100), index)
    .replace(/\n[ \t]*(?:\/\/+|\*+|#+)?/g, ' ')
    .replace(LIST_BEFORE, '')
    .replace(/\be\.g\.,?/gi, 'e_g_')
    .replace(/\bi\.e\.,?/gi, 'i_e_')
    .split(/[(,;]|[.!?]\s/)
    .pop();
  return clause.trim().split(/\s+/).slice(-3).join(' ');
}

/** True for a day the calendar has. */
function isRealDay(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * The dates in a comment that record when something happened, rather than a date the code needs.
 * @param {string} text - One source comment with its markers.
 * @returns {{index: number, text: string}[]} Each date and its offset in the comment.
 */
export const datesIn = (text) =>
  [...text.matchAll(DATE)]
    .filter((m) => isRealDay(m[0]) && !QUOTE.test(text.slice(0, m.index)))
    .filter((m) => !NEEDED.test(wordsBefore(text, m.index)))
    .map((m) => ({ index: m.index, text: m[0] }));
