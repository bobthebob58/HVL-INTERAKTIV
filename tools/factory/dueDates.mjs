/**
 * dueDates — how soon a date falls due, as a section of the weekly facts (D-185): passed or within 30 days needs a
 * decision, within 60 days is to watch, later is fine.
 *
 * Why: NFR-009's report puts what runs out (an advisory exception, a certificate, a yearly key) where a person sees it
 *      while there is still time to act, and one rule for every date keeps the sections comparable.
 * Spec: NFR-009
 * Invariants:
 *   - Dates are calendar days in UTC (`YYYY-MM-DD`), counted with the audit check's own helper.
 *   - A count of days that is not a number (an unreadable date) is a decision, never «fine».
 *   - A yearly step falls due on its day in the year after the one its row says it was last done; once that day has
 *     passed, it stays due, also across the new year, until the row names a later year.
 *   - Pure: no clock is read; today is passed in.
 * Collaborators: ./exceptionDates.mjs, ./operationsCalendar.mjs, tools/dependency-check/auditExceptionRules.mjs.
 * Tests: tools/factory/test/exceptionDates.test.mjs, tools/factory/test/operationsCalendar.test.mjs
 */
import { isCalendarDate } from '../dependency-check/auditExceptionRules.mjs';

/** Days ahead within which a date needs a decision. */
export const DECIDE_WITHIN_DAYS = 30;
/** Days ahead within which a date is to watch. */
export const WATCH_WITHIN_DAYS = 60;

/**
 * The section a date belongs in.
 * @param {number} days - Days from today to the date; negative when it has passed.
 * @returns {'decide' | 'watch' | 'fine'} The section; `decide` when `days` is not a number.
 */
export function dueSection(days) {
  if (!Number.isFinite(days) || days <= DECIDE_WITHIN_DAYS) return 'decide';
  return days <= WATCH_WITHIN_DAYS ? 'watch' : 'fine';
}

/**
 * The date a yearly step falls due.
 * @param {string} monthDay - `MM-DD`.
 * @param {number} doneYear - The year the row says the step was last done.
 * @param {string} today - `YYYY-MM-DD`.
 * @returns {string | undefined} `YYYY-MM-DD`: the day in the year after `doneYear` (or the next year in which the day
 *   exists, for 29 February), even when it has passed; none when `doneYear` lies after today's year, which is a
 *   typing error.
 */
export function yearlyDue(monthDay, doneYear, today) {
  if (doneYear > Number(today.slice(0, 4))) return undefined;
  const first = doneYear + 1;
  for (let candidate = first; candidate <= first + 4; candidate += 1) {
    const date = `${candidate}-${monthDay}`;
    if (isCalendarDate(date)) return date;
  }
  return undefined;
}

/**
 * The «fine» line for the dates that fall due later than the watch window.
 * @param {string[]} later - Their dates, `YYYY-MM-DD`.
 * @param {string[]} noun - What they are, in the singular and the plural (`['date', 'dates']`).
 * @returns {string} For example «2 more dates; the next on 2027-08-01.».
 */
export function laterLine(later, [one, many]) {
  const next = [...later].sort()[0];
  return `${later.length} more ${later.length === 1 ? one : many}; the next on ${next}.`;
}
