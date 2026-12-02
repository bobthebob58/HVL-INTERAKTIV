/**
 * cli — `npm run factory:weekly`: gathers the week's facts (D-185), writes them as `facts.json` and `facts.md` in the
 * output folder, adds the Markdown to the run's summary on GitHub, and fails when a decision is due.
 *
 * Why: NFR-009's «Weekly facts» workflow runs this every Monday with Node alone. A failed scheduled run is GitHub's
 *      own signal to the owner, so a due decision reaches them even when no report does.
 * Spec: NFR-009
 * Invariants:
 *   - Options: `--out <folder>` (default `weekly-facts`), `--repository <owner/repo>` (default `GITHUB_REPOSITORY`).
 *   - The token is read from `GITHUB_TOKEN` and handed to ./factorySources.mjs, which sends it to GitHub's API only.
 *   - Exit 1 when «Needs a decision» has an entry, after the files and the summary are written; 0 otherwise.
 * Collaborators: ./weeklyFacts.mjs, ./factsReport.mjs, ./factorySources.mjs, .github/workflows/factory.yml.
 * Tests: tools/factory/test/weeklyReport.test.mjs (what it writes); the workflow's own run.
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { renderReport } from './factsReport.mjs';
import { githubJson, gitHead, gitTags, npmLatest } from './factorySources.mjs';
import { collectWeeklyFacts, decisionsDue } from './weeklyFacts.mjs';

const { values } = parseArgs({
  options: { out: { type: 'string', default: 'weekly-facts' }, repository: { type: 'string' } },
});
const repository = values.repository ?? process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const today = new Date().toISOString().slice(0, 10);

const facts = await collectWeeklyFacts({
  root: new URL('../../', import.meta.url),
  today,
  sources: {
    npmLatest: (name) => npmLatest(name),
    gitTags: (address) => gitTags(address),
    gitHead: (address) => gitHead(address),
    mainRules: () => {
      if (!repository) throw new Error('no repository named');
      return githubJson(`/repos/${repository}/rules/branches/main`, { token });
    },
  },
});
const report = renderReport(facts, today);
mkdirSync(values.out, { recursive: true });
writeFileSync(join(values.out, 'facts.json'), `${JSON.stringify({ date: today, facts }, null, 2)}\n`);
writeFileSync(join(values.out, 'facts.md'), report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
process.stdout.write(report);
if (decisionsDue(facts)) {
  console.error('A decision is due: see «Needs a decision» above.');
  process.exitCode = 1;
}
