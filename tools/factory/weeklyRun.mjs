/**
 * weeklyRun — one run of the weekly facts (D-185): gathers them, writes `facts.json` and `facts.md` into the output
 * folder, adds the Markdown to the run's summary file when one is named, and says whether a decision is due.
 *
 * Why: NFR-009's workflow «Weekly facts» fails when a decision is due, so GitHub's own notice of a failed scheduled
 *      run reaches the owner even when no report does. Kept apart from the command line so that what a run writes and
 *      its exit code are tested.
 * Spec: NFR-009
 * Invariants:
 *   - The files and the summary are written before the exit code is decided, so a failed run still shows its facts.
 *   - Exit code 1 when «Needs a decision» has an entry, 0 otherwise.
 *   - Writes only into the output folder and the summary file it is given.
 * Collaborators: ./weeklyFacts.mjs, ./factsReport.mjs, ./weeklyCli.mjs.
 * Tests: tools/factory/test/weeklyReport.test.mjs
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderReport } from './factsReport.mjs';
import { collectWeeklyFacts, decisionsDue } from './weeklyFacts.mjs';

/**
 * Runs the weekly facts once.
 * @param {{ root: URL, today: string, sources: object, out: string, summaryFile?: string }} context - The repository's
 *   root, today (`YYYY-MM-DD`), where to look (./factorySources.mjs), the output folder and, on GitHub, the run's
 *   summary file (`GITHUB_STEP_SUMMARY`).
 * @returns {Promise<{ exitCode: 0 | 1, report: string, facts: object[] }>} The exit code, the Markdown and the facts.
 */
export async function runWeekly({ root, today, sources, out, summaryFile }) {
  const facts = await collectWeeklyFacts({ root, today, sources });
  const report = renderReport(facts, today);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'facts.json'), `${JSON.stringify({ date: today, facts }, null, 2)}\n`);
  writeFileSync(join(out, 'facts.md'), report);
  if (summaryFile) appendFileSync(summaryFile, report);
  return { exitCode: decisionsDue(facts) ? 1 : 0, report, facts };
}
