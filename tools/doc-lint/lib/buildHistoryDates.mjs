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
 *     before, after, valid, between, cut-off, starts, meeting, clock, next, later than, example, such as, released,
 *     published and the like; «latest» alone is not one); or the word right before it is «by», «like» or «from»; or
 *     «at the latest» stands right before it, perhaps with a colon or «on» between («answer at the latest <date>»); or
 *     its clause opens with an instruction (remove, renew, revisit, drop, replace, retire, upgrade); or a limit word
 *     (deadline, end, ends, expires, due, cut-off, meeting, starts, or «at the latest» that ends its clause) follows
 *     it in its clause, brackets skipped. After «of» the date belongs to the thing named before it («the amendment of
 *     …»), so a limit word later in the clause does not make it needed.
 *   - Two shapes count whatever the rest of the clause says: a document's own version line, one that opens with
 *     «Version» and a version number with the date right after it, only marks between (when that text was written),
 *     and nothing after the date but marks or a new item after a separator (|, ·, comma, semicolon, bracket, or a
 *     full stop, perhaps inside the emphasis that closes the line, as in «_Version 1.2, <date>._»); and a
 *     date after «copied from <a source> on» (when the copy was taken). A date with words between it and the version
 *     («next review», «released»), or with a sentence after it, is judged like any other.
 *   - A clause ends at an opening bracket, a comma, a semicolon, a table cell's edge or the end of a sentence; a
 *     clause after the date also ends at a closing bracket. So a date that stands alone in brackets, or after a
 *     decision number and a comma, counts.
 *   - A date in a list of dates, joined by commas, «and» or «or», or in a range joined by «to» or a dash, is read
 *     with the words before the list's first date, so a list after «until» or «such as», or a range after «from»,
 *     passes as a whole.
 *   - A date right after a backtick or a straight single quote, or joined to a time by T or a colon (a timestamp), is
 *     data and passes; so is a day that does not exist (the thirtieth of February), which can only be an example. A
 *     date followed by a space and a clock time is prose («finished 2026-11-06 06:45 UTC») and is judged like any
 *     other. Right after a double or curly quote a date is data only where quoted spans are samples (the files that
 *     describe the check itself); a guillemet is never such a mark, since a quote that opens with a date names an
 *     entry of the build's log (./buildHistorySamples.mjs).
 *   - A date before the build began (BUILD_BEGAN) passes: such a date is a test fixture or an upstream fact. So
 *     does a date right after a version number (that release's date), a date in one bracket with a commit hash that
 *     opens it, perhaps after a branch name, or in brackets right after the hash (that commit's date), and a date
 *     alone in brackets after an exception, a deadline or an end date (its end). A date after a hash and a comma
 *     outside such a bracket («at <hash>, <date>») says when this tree was read at a commit, and counts.
 *   - Comment markers and quote markers at the start of a line are read as spaces, so a clause may run over lines.
 * Collaborators: ./buildHistoryForms.mjs (the only caller).
 * Tests: tools/doc-lint/test/buildHistoryDates.test.mjs, tools/doc-lint/test/buildHistoryDocuments.test.mjs,
 *   tools/doc-lint/test/buildHistoryExports.test.mjs
 */

const DATE = /(?<![\w-])20(?:2[6-9]|[3-9]\d)-[01]\d-[0-3]\d(?![\w-]|T\d|:\d)/g;
// WHY: the first build session was in October of that year; no earlier date can say when the build did something.
const BUILD_BEGAN = '2026-10-01';
// WHY: each date of a list or a range is judged by the words before the first one («until <date> or <date>»), so the
// earlier dates, each with its time and the comma, «and», «or», «to» or dash after it, are skipped to reach them.
const LIST_BEFORE = /(?:\b\d{4}-[01]\d-[0-3]\d(?:T[\d:.]+Z?)?\s*(?:,|\band\b|\bor\b|\bto\b|[–—])\s*)+$/i;
// WHY: a guillemet is left out: a quote that opens with a date names an entry of the build's log.
const CODE_QUOTE = /[`']$/;
const PROSE_QUOTE = /["“‘]$/;
// WHY: a version line dates the text below it, and a copy's date says when it was taken; both are the build's history.
// A word between the version and the date, or a sentence after the date, makes it a deadline or a release instead.
const VERSION_LINE = /^[\s/>*#|_-]*version\b[\s|*:_]*v?\d+(?:\.\d+)+\b[\s|*_,·(–—-]*$/i;
// WHY: writers put the full stop inside the emphasis that closes the line as often as after it
// («_Version 1.2, <date>._»), and either way the date ends the version line.
const VERSION_END = /^[*_)]*\s*(?:$|\*+\/|[|·,;(]|[.–—-][*_]*(?:\s|$))/;
const COPIED = /\bcopied\s+from\s+(?:\S+\s+){1,8}?on\s+$/i;
const NEEDED =
  /\b(?:until|till|through|expires?|expired|expiry|expiring|ends?|ending|deadline|due|before|after|valid|between|cut-?off|starts?|begins?|opens?|closes?|clock|meeting|scheduled|planned|next|(?:later|earlier|sooner)\s+than|released?|published|e_g_|i_e_|example|such\s+as)\b/i;
// WHY: «from» makes a start date only right before it; further back it names a source («copied from x on …»).
const NEEDED_LAST = /^(?:by|like|from)$/i;
// WHY: a deadline is written in either order, «by <date> at the latest» or «at the latest <date>»; after «looked»
// the words are the verb «look at» and «the latest», and the date says when someone looked.
const AT_LATEST_BEFORE =
  /(?<!\b(?:look|looks|looked|looking|glance|glances|glanced|glancing)\s+)\bat\s+the\s+latest:?\s+(?:on\s+)?$/i;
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
  const lineEnd = text.indexOf('\n', end);
  const rest = text.slice(end, lineEnd < 0 ? text.length : lineEnd);
  if (VERSION_LINE.test(text.slice(text.lastIndexOf('\n', index - 1) + 1, index)) && VERSION_END.test(rest)) {
    return false;
  }
  if (COPIED.test(text.slice(Math.max(0, index - 160), index).replace(LINE_MARKERS, ' '))) return false;
  const before = text.slice(Math.max(0, index - 60), index).replace(LINE_MARKERS, ' ');
  if (RELEASE_BEFORE.test(before)) return true;
  if (ENDS_BEFORE.test(before) && /^\s*\)/.test(text.slice(end))) return true;
  const clause = clauseBefore(text, index);
  const words = clause.trim().split(/\s+/);
  if (NEEDED.test(words.slice(-3).join(' ')) || NEEDED_LAST.test(words.at(-1))) return true;
  if (AT_LATEST_BEFORE.test(clause)) return true;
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

/** True when a date right after a quote mark is data: always after a backtick or a straight single quote. */
const isQuotedData = (before, quotedSamples) =>
  CODE_QUOTE.test(before) || (quotedSamples && PROSE_QUOTE.test(before));

/**
 * The dates in a comment or a document that record when something happened, rather than a date that is needed.
 * @param {string} text - One source comment with its markers, or a whole Markdown document.
 * @param {{quotedSamples?: boolean}} [options] - Whether a date right after a double or curly quote is data, as it
 *   is in the files that describe the check itself.
 * @returns {{index: number, text: string}[]} Each date and its offset in the text.
 */
export const datesIn = (text, { quotedSamples = false } = {}) =>
  [...text.matchAll(DATE)]
    .filter(
      (m) => m[0] >= BUILD_BEGAN && isRealDay(m[0]) && !isQuotedData(text.slice(0, m.index), quotedSamples),
    )
    .filter((m) => !isNeeded(text, m.index, m.index + m[0].length))
    .map((m) => ({ index: m.index, text: m[0] }));
