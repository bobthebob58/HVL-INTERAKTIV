/**
 * buildHistoryDates — the dates in a code comment or a document that say when something was decided, written or
 * checked.
 *
 * Why: such a date is build history, which a comment or a page does not carry (DOC-015, DOC-016); a date the code or
 *      the reader needs, such as a deadline, an end date or a meeting, stays (D-206). The rule had to be one a reader
 *      can apply by eye.
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - The rule, in one sentence: an ISO date counts unless the words of its clause make it a limit, an example or a
 *     date to come. That is: one of the last three words before it is in NEEDED (until, expires, ends, deadline, due,
 *     before, after, valid, between, cut-off, starts, meeting, clock, later than, example, such as, released,
 *     published and the like); or the word right before it is «by», «like» or «from»; or its clause opens with an
 *     instruction (remove, renew, revisit, drop, replace, retire, upgrade); or a limit word (deadline, end, ends,
 *     expires, due, cut-off, meeting, starts, or «at the latest» that ends its clause) follows it in its clause,
 *     brackets skipped. After «of» the date belongs to the thing named before it («the amendment of …»), so a limit
 *     word later in the clause does not make it needed.
 *   - A clause ends at an opening bracket, a comma, a semicolon, a table cell's edge or the end of a sentence; a
 *     clause after the date also ends at a closing bracket. So a date that stands alone in brackets, or after a
 *     decision number and a comma, counts.
 *   - A date in a list of dates, joined by commas, «and» or «or», or in a range joined by «to» or a dash, is read
 *     with the words before the list's first date, so a list after «until» or «such as», or a range after «from»,
 *     passes as a whole.
 *   - A date right after a backtick or a straight or curly quote mark, or joined to a time by T, a colon or a space (a
 *     timestamp), is data and passes; so is a day that does not exist (the thirtieth of February), which can only be
 *     an example. A guillemet is not such a mark here: a quote that opens with a date names an entry of the build's
 *     log (./buildHistorySamples.mjs).
 *   - A date before the build began (BUILD_BEGAN) passes: such a date is a test fixture or an upstream fact. So
 *     does a date right after a version number (that release's date), a date in one bracket with a commit hash that
 *     opens it, perhaps after a branch name, or in brackets right after the hash (that commit's date), and a date
 *     alone in brackets after an exception, a deadline or an end date (its end). A date after a hash and a comma
 *     outside such a bracket («at <hash>, <date>») says when this tree was read at a commit, and counts.
 *   - Comment markers and quote markers at the start of a line are read as spaces, so a clause may run over lines.
 * Collaborators: ./buildHistoryForms.mjs (the only caller).
 * Tests: tools/doc-lint/test/buildHistoryDates.test.mjs, tools/doc-lint/test/buildHistoryDocuments.test.mjs
 */

const DATE = /(?<![\w-])20(?:2[6-9]|[3-9]\d)-[01]\d-[0-3]\d(?![\w-]|T\d|:\d| \d\d?:\d\d)/g;
// WHY: the first build session was in October of that year; no earlier date can say when the build did something.
const BUILD_BEGAN = '2026-10-01';
// WHY: the earlier dates of a list or a range, each with its time and the comma, «and», «or», «to» or dash after it.
const LIST_BEFORE = /(?:\b\d{4}-[01]\d-[0-3]\d(?:T[\d:.]+Z?)?\s*(?:,|\band\b|\bor\b|\bto\b|[–—])\s*)+$/i;
// WHY: a guillemet is left out: a quote that opens with a date names an entry of the build's log.
const QUOTE = /[`'"“‘]$/;
const NEEDED =
  /\b(?:until|till|through|expires?|expired|expiry|expiring|ends?|ending|deadline|due|before|after|valid|between|cut-?off|starts?|begins?|opens?|closes?|clock|meeting|scheduled|planned|next|latest|(?:later|earlier|sooner)\s+than|released?|published|e_g_|i_e_|example|such\s+as)\b/i;
// WHY: «from» makes a start date only right before it; further back it names a source («copied from x on …»).
const NEEDED_LAST = /^(?:by|like|from)$/i;
const INSTRUCTION = /^(?:remove|renew|revisit|drop|delete|replace|retire|bump|upgrade)\b/i;
const LIMIT_AFTER =
  /\b(?:deadline|end|ends|ending|expires?|expiry|due|cut-?off|meeting|starts?|begins?)\b|\bat\s+the\s+latest\b(?!\s+\w)/i;
const LINE_MARKERS = /\n[ \t]*(?:\/\/+|\*+|#+|>+)?/g;
const HASH = '\\b(?=[0-9a-f]*\\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}[`*_]*';
// WHY: a date right after a version number, or bracketed with a commit hash, is that release's or commit's date, an
// upstream fact; «at `<hash>`, <date>» says instead on which day this tree was read at that commit.
const RELEASE_BEFORE = new RegExp(
  `(?:\\((?:[\\w\`-]+\\s+)?${HASH},\\s*|${HASH}\\s*\\(|(?<![\\w.§-])v?\\d+\\.\\d+(?:\\.\\d+)*[\`*_]*,?\\s*\\(?)$`,
  'i',
);
// WHY: a date alone in brackets after something that ends is its end date («the image-size exceptions (2027-03-27)»).
const ENDS_BEFORE = /\b(?:exceptions?|deadlines?|expiry|end\s+dates?)\s*\($/i;

/**
 * The clause before an offset, with comment and quote markers read as spaces and the earlier dates of a list skipped.
 * @param {string} text - The comment or document.
 * @param {number} index - Where the date starts.
 * @returns {string} The clause, from its first word to the date.
 */
function clauseBefore(text, index) {
  return text
    .slice(Math.max(0, index - 100), index)
    .replace(LINE_MARKERS, ' ')
    .replace(LIST_BEFORE, '')
    .replace(/\be\.g\.,?/gi, 'e_g_')
    .replace(/\bi\.e\.,?/gi, 'i_e_')
    .split(/[(,;|]|[.!?]\s/)
    .pop()
    .replace(/^[\s/*#>-]+/, '');
}

/** The clause after a date, with the marks that close it (bold, a colon) and bracketed asides skipped. */
const clauseAfter = (text, end) =>
  text
    .slice(end, end + 160)
    .replace(LINE_MARKERS, ' ')
    .replace(/^[*_`»”'"]*:?/, '')
    .replace(/\([^()]*\)/g, ' ')
    .split(/[(),;|]|[.!?](?:\s|$)/)[0];

/** True when the words of a date's clause make it a date the code or the reader needs. */
function isNeeded(text, index, end) {
  const before = text.slice(Math.max(0, index - 60), index).replace(LINE_MARKERS, ' ');
  if (RELEASE_BEFORE.test(before)) return true;
  if (ENDS_BEFORE.test(before) && /^\s*\)/.test(text.slice(end))) return true;
  const clause = clauseBefore(text, index);
  const words = clause.trim().split(/\s+/);
  if (NEEDED.test(words.slice(-3).join(' ')) || NEEDED_LAST.test(words.at(-1))) return true;
  if (INSTRUCTION.test(clause)) return true;
  // WHY: after «of» the date belongs to the thing before it («the amendment of …»), whatever the clause goes on to say.
  if (words.at(-1)?.toLowerCase() === 'of') return false;
  return LIMIT_AFTER.test(clauseAfter(text, end));
}

/** True for a day the calendar has. */
function isRealDay(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * The dates in a comment or a document that record when something happened, rather than a date that is needed.
 * @param {string} text - One source comment with its markers, or a whole Markdown document.
 * @returns {{index: number, text: string}[]} Each date and its offset in the text.
 */
export const datesIn = (text) =>
  [...text.matchAll(DATE)]
    .filter((m) => m[0] >= BUILD_BEGAN && isRealDay(m[0]) && !QUOTE.test(text.slice(0, m.index)))
    .filter((m) => !isNeeded(text, m.index, m.index + m[0].length))
    .map((m) => ({ index: m.index, text: m[0] }));
