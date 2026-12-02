/**
 * operationsCalendar — the dates HVL IT keeps in the runbook (§4.1), in the weekly facts (D-185).
 *
 * Why: a certificate, a Feide client secret or a Canvas key runs out on a date, and next year's pseudonym secret must
 *      be in place before 1 August (runbook §4). The server cannot see those dates, and the AI never reads the
 *      deployment's settings or secrets (software-factory.md §3.1), so HVL IT writes the dates into one table and
 *      NFR-009's weekly list reads them from there.
 * Spec: NFR-009
 * Invariants:
 *   - Only the table under the heading «4.1 The operations calendar» is read, up to the next heading.
 *   - A row's date is `YYYY-MM-DD`, or `yearly MM-DD, done YYYY` with the year the step was last done; anything else
 *     (a yearly row without its year done, or with a year still to come) needs a decision, as an advisory exception's
 *     unreadable date does (D-188), so a typing error cannot hide an expiry in a green run. A
 *     yearly step whose day has passed stays due, across the new year too, until its row names a later year
 *     (./dueDates.mjs).
 *   - A runbook without the calendar's heading is to watch, never «fine».
 *   - A passed date or one within 30 days needs a decision; within 60 days is to watch; the rest is one «fine» line.
 *   - The table holds dates and what falls due, never a secret; this module prints only what the table says.
 * Collaborators: docs/ops/runbook.md (§4.1), ./dueDates.mjs, ./weeklyFacts.mjs.
 * Tests: tools/factory/test/operationsCalendar.test.mjs
 */
import { daysBetween, isCalendarDate } from '../dependency-check/auditExceptionRules.mjs';
import { dueSection, laterLine, yearlyDue } from './dueDates.mjs';

const TOPIC = 'Operations calendar';
const HEADING = /^#{2,4} 4\.1 The operations calendar\s*$/;

/** The cells of a Markdown table row, trimmed. */
const cells = (line) =>
  line
    .slice(1, line.endsWith('|') ? -1 : undefined)
    .split('|')
    .map((cell) => cell.trim());

/**
 * Reads the calendar's rows from the runbook.
 * @param {string} runbook - The text of docs/ops/runbook.md.
 * @returns {{ date: string, what: string, who: string }[] | undefined} The rows, as written, or none when the
 *   runbook has no calendar.
 */
export function calendarRows(runbook) {
  const lines = runbook.split('\n');
  const start = lines.findIndex((line) => HEADING.test(line));
  if (start === -1) return undefined;
  const rows = [];
  let header = true;
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('#')) break;
    if (!line.startsWith('|')) continue;
    const [date, what, who] = cells(line);
    if (header || /^-+$/.test(date.replace(/:/g, ''))) {
      header = false;
      continue;
    }
    rows.push({ date, what, who });
  }
  return rows;
}

/** The date a row falls due, or none when its date cannot be read. */
function dueDate(written, today) {
  if (isCalendarDate(written)) return written;
  const yearly = /^yearly (\d{2}-\d{2}), done (\d{4})$/.exec(written);
  return yearly ? yearlyDue(yearly[1], Number(yearly[2]), today) : undefined;
}

/**
 * Sorts the calendar's rows into the weekly facts.
 * @param {{ date: string, what: string, who: string }[] | undefined} rows - The rows of `calendarRows`.
 * @param {string} today - `YYYY-MM-DD`.
 * @returns {{ section: string, topic: string, text: string }[]} The facts, in the table's order.
 */
export function calendarFacts(rows, today) {
  if (rows === undefined) {
    const text = `The runbook has no section «4.1 The operations calendar» (docs/ops/runbook.md); its dates were not read.`;
    return [{ section: 'watch', topic: TOPIC, text }];
  }
  const facts = [];
  const later = [];
  for (const row of rows) {
    const label = `${row.what} (${row.who})`;
    const date = dueDate(row.date, today);
    if (date === undefined) {
      // WHY: a date that cannot be read may hide an expiry, so the run fails until the row is corrected (D-188).
      facts.push({
        section: 'decide',
        topic: TOPIC,
        text: `${label}: «${row.date}» cannot be read (write YYYY-MM-DD, or yearly MM-DD, done YYYY).`,
      });
      continue;
    }
    const days = daysBetween(today, date);
    const section = dueSection(days);
    if (section === 'fine') later.push(date);
    else if (days < 0) {
      facts.push({
        section,
        topic: TOPIC,
        text: `${label}: the date ${date} has passed; record what was done and the next date.`,
      });
    } else facts.push({ section, topic: TOPIC, text: `${label}: due on ${date}, in ${days} days.` });
  }
  if (later.length > 0)
    facts.push({ section: 'fine', topic: TOPIC, text: laterLine(later, ['date', 'dates']) });
  if (rows.length === 0)
    facts.push({ section: 'fine', topic: TOPIC, text: 'The calendar has no dates yet.' });
  return facts;
}
