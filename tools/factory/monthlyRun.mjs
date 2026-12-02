/**
 * monthlyRun — gathers and writes the monthly health report (D-187) from the repository's files, the list of merged
 * pull requests and the tickets' count the run passes in, and the npm registry.
 *
 * Why: one tested function does the whole report, so the AI's monthly run only fetches the two inputs it alone can
 *      reach and adds nothing to the facts (NFR-009, docs/ops/software-factory.md §2).
 * Spec: NFR-009
 * Invariants:
 *   - The registry is asked once per package, at most eight at a time (`readAll`); a source is passed in, so the
 *     tests run offline.
 *   - The report is written to `<out>/monthly-<month>.md` and returned.
 *   - A month is `YYYY-MM`; without one, the month before today's. The open tickets are a whole number as written,
 *     so an empty value is refused rather than read as 0.
 * Collaborators: ./monthlyMerged.mjs, ./monthlyReport.mjs, ./monthlyAccessibility.mjs, ./monthlyDependencies.mjs,
 *   ./monthlyPapers.mjs, ./weeklyFacts.mjs (`readAll`), ./monthlyCli.mjs.
 * Tests: tools/factory/test/monthlyReport.test.mjs
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { accessibilitySection } from './monthlyAccessibility.mjs';
import { dependencySection, readDirectPins } from './monthlyDependencies.mjs';
import { mergedSection } from './monthlyMerged.mjs';
import { questionSection, residualSection } from './monthlyPapers.mjs';
import { renderMonthly, ticketSection } from './monthlyReport.mjs';
import { readAll } from './weeklyFacts.mjs';

const MONTH = /^\d{4}-(?:0[1-9]|1[0-2])$/;

/**
 * The month a report covers.
 * @param {string | undefined} month - The month asked for, `YYYY-MM`.
 * @param {string} today - Today, `YYYY-MM-DD`.
 * @returns {string} The month, `YYYY-MM`: the one asked for, or the month before today's.
 * @throws {Error} When the month asked for is not `YYYY-MM`.
 */
export function parseMonth(month, today) {
  if (month === undefined) {
    const [year, number] = today.split('-').map(Number);
    return number === 1 ? `${year - 1}-12` : `${year}-${String(number - 1).padStart(2, '0')}`;
  }
  if (!MONTH.test(month)) throw new Error('write the month as YYYY-MM');
  return month;
}

/**
 * The open tickets' count as given on the command line.
 * @param {string | undefined} value - The value of `--open-tickets`.
 * @returns {number | undefined} The count, or nothing when no value was given.
 * @throws {Error} When the value is not a whole number written with digits only.
 */
export function parseCount(value) {
  if (value === undefined) return undefined;
  if (!/^\d+$/.test(value)) throw new Error('the open tickets must be a whole number, 0 or more');
  return Number(value);
}

/**
 * Gathers the report and writes it.
 * @param {{ root: URL, month: string, today: string, merged?: object[], openTickets?: number,
 *   sources: { npmTimes: (name: string) => Promise<object> }, out: string }} input - The repository, the month and
 *   today, the merged pull requests and the open tickets' count when given, where npm is read, and the folder to
 *   write to.
 * @returns {Promise<{ report: string }>} The report.
 */
export async function runMonthly({ root, month, today, merged, openTickets, sources, out }) {
  const read = (path) => readFileSync(new URL(path, root), 'utf8');
  const groups = readDirectPins(root);
  const times = await readAll(
    groups.flatMap(({ pins }) => pins.map((pin) => pin.name)),
    sources.npmTimes,
  );
  const report = renderMonthly(month, [
    mergedSection(merged, month),
    ticketSection(openTickets),
    accessibilitySection(
      JSON.parse(read('docs/accessibility/automated-run.json')),
      readdirSync(new URL('docs/accessibility/results/', root)),
    ),
    dependencySection(groups, times, today),
    residualSection(read('docs/privacy/DPIA-INPUT.md'), month),
    questionSection(read('PROGRESS.md')),
  ]);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, `monthly-${month}.md`), report);
  return { report };
}
