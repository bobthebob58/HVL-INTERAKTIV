/**
 * exceptionDates — the accepted advisory exceptions in the weekly facts (D-185), by how soon each ends.
 *
 * Why: an exception lets a known advisory through the audit check until its date (D-145). When the date passes, the
 *      daily advisory run turns red; NFR-009's weekly list shows it a month before, while it can still be read again,
 *      renewed with a reason, or ended by an update.
 * Spec: NFR-009
 * Invariants:
 *   - Ended or ending within 30 days needs a decision; within 60 days is to watch; the rest is one «fine» line.
 *   - An end date that cannot be read is a decision, never «fine».
 *   - Each line names the advisory, its package and its decision; never the mitigation text.
 * Collaborators: tools/dependency-check/audit-exceptions.json, ./dueDates.mjs, ./weeklyFacts.mjs.
 * Tests: tools/factory/test/exceptionDates.test.mjs
 */
import { daysBetween, isCalendarDate } from '../dependency-check/auditExceptionRules.mjs';
import { dueSection, laterLine } from './dueDates.mjs';

const TOPIC = 'Advisory exceptions';

/**
 * Sorts the exceptions into the weekly facts.
 * @param {{ advisory: string, package: string, decision: string, expires: string }[]} exceptions - The parsed list.
 * @param {string} today - `YYYY-MM-DD`.
 * @returns {{ section: string, topic: string, text: string }[]} The facts, soonest first.
 */
export function exceptionFacts(exceptions, today) {
  if (exceptions.length === 0)
    return [{ section: 'fine', topic: TOPIC, text: 'No advisory exception is accepted.' }];
  const facts = [];
  const later = [];
  const readable = exceptions.filter((entry) => isCalendarDate(entry.expires));
  for (const entry of exceptions.filter((item) => !readable.includes(item))) {
    const name = `${entry.advisory} (${entry.package}, ${entry.decision})`;
    facts.push({
      section: 'decide',
      topic: TOPIC,
      text: `The audit exception ${name} has no readable end date («${entry.expires}»).`,
    });
  }
  for (const entry of readable.sort((a, b) => a.expires.localeCompare(b.expires))) {
    const days = daysBetween(today, entry.expires);
    const section = dueSection(days);
    if (section === 'fine') {
      later.push(entry.expires);
      continue;
    }
    const name = `${entry.advisory} (${entry.package}, ${entry.decision})`;
    const when = days < 0 ? `ended on ${entry.expires}` : `ends on ${entry.expires}, in ${days} days`;
    facts.push({ section, topic: TOPIC, text: `The audit exception ${name} ${when}.` });
  }
  if (later.length > 0)
    facts.push({ section: 'fine', topic: TOPIC, text: laterLine(later, ['ends later', 'end later']) });
  return facts;
}
