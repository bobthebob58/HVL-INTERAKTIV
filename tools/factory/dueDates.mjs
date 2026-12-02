/**
 * dueDates — how soon a date falls due, as a section of the weekly facts (D-185): passed or within 30 days needs a
 * decision, within 60 days is to watch, later is fine.
 *
 * Why: NFR-009's report puts what runs out (an advisory exception, a certificate, a yearly key) where a person sees it
 *      while there is still time to act, and one rule for every date keeps the sections comparable.
 * Spec: NFR-009
 * Invariants:
 *   - Dates are calendar days in UTC (`YYYY-MM-DD`), counted with the audit check's own helpers.
 *   - A yearly day (`MM-DD`) falls due on its next occurrence on or after today.
 *   - Pure: no clock is read; today is passed in.
 * Collaborators: ./exceptionDates.mjs, ./operationsCalendar.mjs, tools/dependency-check/auditExceptionRules.mjs.
 * Tests: tools/factory/test/exceptionDates.test.mjs, tools/factory/test/operationsCalendar.test.mjs
 */
import { daysBetween, isCalendarDate } from '../dependency-check/auditExceptionRules.mjs';

/** Days ahead within which a date needs a decision. */
export const DECIDE_WITHIN_DAYS = 30;
/** Days ahead within which a date is to watch. */
export const WATCH_WITHIN_DAYS = 60;

export { daysBetween, isCalendarDate };

/**
 * The section a date belongs in.
 * @param {number} days - Days from today to the date; negative when it has passed.
 * @returns {'decide' | 'watch' | 'fine'} The section.
 */
export function dueSection(days) {
  if (days <= DECIDE_WITHIN_DAYS) return 'decide';
  return days <= WATCH_WITHIN_DAYS ? 'watch' : 'fine';
}

/**
 * The next occurrence of a yearly day on or after today.
 * @param {string} monthDay - `MM-DD`.
 * @param {string} today - `YYYY-MM-DD`.
 * @returns {string | undefined} `YYYY-MM-DD`, or none when the day does not exist (29 February counts in
 *   leap years only).
 */
export function nextYearly(monthDay, today) {
  const year = Number(today.slice(0, 4));
  for (const candidate of [year, year + 1, year + 2, year + 3, year + 4]) {
    const date = `${candidate}-${monthDay}`;
    if (isCalendarDate(date) && daysBetween(today, date) >= 0) return date;
  }
  return undefined;
}

/**
 * The «fine» line for the dates that fall due later than the watch window.
 * @param {string[]} later - Their dates, `YYYY-MM-DD`.
 * @param {string} noun - What they are, in the singular and the plural (`['date', 'dates']`).
 * @returns {string} For example «2 more dates; the next on 2027-08-01.».
 */
export function laterLine(later, [one, many]) {
  const next = [...later].sort()[0];
  return `${later.length} more ${later.length === 1 ? one : many}; the next on ${next}.`;
}
