/**
 * weeklyCli — `npm run factory:weekly`: one run of the weekly facts (D-185) from the command line, printed, with the
 * run's exit code. The monthly report has its own command line, ./monthlyCli.mjs.
 *
 * Why: NFR-009's «Weekly facts» workflow runs this every Monday with Node alone; a person can run it the same way.
 * Spec: NFR-009
 * Invariants:
 *   - Options: `--out <folder>` (default `weekly-facts`), `--repository <owner/repo>` (default `GITHUB_REPOSITORY`).
 *   - The token is read from `GITHUB_TOKEN` and handed to ./factorySources.mjs, which sends it to GitHub's API only;
 *     it reads `main`'s rules, asks whether the pinned commits exist, lists this repository's open pull requests
 *     and asks for the release dates of the pinned actions (./updateFacts.mjs).
 *   - The sources of «Updates waiting» (the registry's dates, git's tags, the actions' release dates and the open
 *     pull requests) are tools/dependency-update/updateSources.mjs `realSources`, the same as `npm run deps:sort`.
 *   - Exit 1 when «Needs a decision» has an entry, after the files and the summary are written (./weeklyRun.mjs).
 * Collaborators: ./weeklyRun.mjs, ./factorySources.mjs, tools/dependency-update/updateSources.mjs,
 *   .github/workflows/factory.yml.
 * Tests: tools/factory/test/weeklyReport.test.mjs (./weeklyRun.mjs), tools/factory/test/factoryWorkflows.test.mjs (the
 *   workflow calls this file); the workflow's own run.
 */
import { parseArgs } from 'node:util';
import { realSources } from '../dependency-update/updateSources.mjs';
import { commitExists, githubJson, gitHead, npmLatest } from './factorySources.mjs';
import { runWeekly } from './weeklyRun.mjs';

const { values } = parseArgs({
  options: { out: { type: 'string', default: 'weekly-facts' }, repository: { type: 'string' } },
});
const repository = values.repository ?? process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const updates = realSources({ token, repository });

const run = await runWeekly({
  root: new URL('../../', import.meta.url),
  today: new Date().toISOString().slice(0, 10),
  out: values.out,
  summaryFile: process.env.GITHUB_STEP_SUMMARY,
  sources: {
    ...updates,
    npmLatest: (name) => npmLatest(name),
    gitHead: (address) => gitHead(address),
    commitExists: (address, commit) => commitExists(address, commit, { token }),
    mainRules: () => {
      if (!repository) throw new Error('no repository named');
      return githubJson(`/repos/${repository}/rules/branches/main`, { token });
    },
  },
});
process.stdout.write(run.report);
if (run.exitCode !== 0) console.error('A decision is due: see «Needs a decision» above.');
process.exitCode = run.exitCode;
