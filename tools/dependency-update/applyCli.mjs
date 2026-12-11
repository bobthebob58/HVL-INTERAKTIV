#!/usr/bin/env node
/**
 * applyCli — `npm run deps:apply -- <name>@<version> …`: takes reviewed updates of packages and GitHub actions into
 * the repository, refreshes the lock file, prints what a reviewer needs and runs the dependency checks (D-215).
 *
 * Why: the monthly update is run by a person or by the AI's scheduled run without a plan approved first. The same
 *      commands each time, in the same order, with every rule checked before anything is written, keep it from
 *      taking a held package, a major version, a range or a release younger than the minimum age.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - All or nothing: every request is checked (./applyRequests.mjs) before any file is written; one refusal
 *     writes nothing and exits 1 with one sentence per refused request on standard error.
 *   - SECURITY: names and versions pass strict patterns before they reach a command line; programs run without a
 *     shell, each argument separate (./applySteps.mjs, ./publishedFiles.mjs).
 *   - SECURITY: the job's token (`GITHUB_TOKEN`) goes to GitHub's API only (./updateSources.mjs). Every program the
 *     command starts (npm, git and the checks) gets the environment without `GITHUB_TOKEN`, `GH_TOKEN` and the
 *     askpass variables (gitEnvironment), so `npm ci` and the install scripts it runs never see the token.
 *   - SECURITY: every printed line passes through printable (./applyPrintable.mjs), since it can hold text from
 *     npm, the lock file, GitHub or the command line.
 *   - The day ages are counted to is `--today`, which must be a day the calendar has, or else the clock's day (UTC).
 *     SECURITY: a `--today` later than the clock's day is refused, since it would make a young release look old.
 *   - The list of files is headed «Would write:» with `--dry-run`, which writes and runs nothing, and «Writes:»
 *     otherwise. When the lock refresh fails after the manifests are written, the message names the written files
 *     and the `git checkout -- …` that undoes them.
 *   - Then, unless `--no-install`: `npm ci`, `npm run sbom` and the checks (./applySteps.mjs); it stops at the first
 *     that fails and names it.
 * Usage:
 *   npm run deps:apply -- @fastify/busboy@3.2.7 actions/setup-node@7.2.0
 *   npm run deps:apply -- --dry-run --today YYYY-MM-DD zod@4.2.0     check only; ages are counted to that day
 * Collaborators: ./applyRequests.mjs, ./applyAnswers.mjs, ./applyPins.mjs, ./applyReview.mjs, ./applySteps.mjs,
 *   ./applyReport.mjs, ./applyPrintable.mjs, ./publishedFiles.mjs, ./updateRules.mjs, ./updateSources.mjs,
 *   tools/dependency-check/lockFileProduction.mjs (LOCK_FILE), npm.
 * Tests: tools/dependency-update/test/applyCli.test.mjs, applyAnswers.test.mjs, applyReview.test.mjs,
 *   applySteps.test.mjs (same folder)
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LOCK_FILE } from '../dependency-check/lockFileProduction.mjs';
import { readAnswers, sourcesToRead } from './applyAnswers.mjs';
import { plannedWrites, readRepositoryPins, writePlanned } from './applyPins.mjs';
import { printable } from './applyPrintable.mjs';
import { plannedWriteLines } from './applyReport.mjs';
import { checkRequests } from './applyRequests.mjs';
import { reviewLines } from './applyReview.mjs';
import { lockRefreshFailure, lockRefreshLine, refreshLock, runChecks, runVisible } from './applySteps.mjs';
import { npmDiffRunner } from './publishedFiles.mjs';
import { isDay, readUpdateRules } from './updateRules.mjs';
import { ownRepository, realSources } from './updateSources.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

/** The options and the requests, or the problem with them. */
function readOptions(argv, now) {
  const options = { dryRun: false, install: true, today: now.toISOString().slice(0, 10), requests: [] };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--dry-run') options.dryRun = true;
    else if (argv[i] === '--no-install') options.install = false;
    else if (argv[i] === '--today') options.today = argv[(i += 1)];
    else if (argv[i].startsWith('-')) return { problem: `${argv[i]} is not an option of deps:apply.` };
    else options.requests.push(argv[i]);
  }
  if (!isDay(options.today))
    return { problem: 'The day after --today must be a day the calendar has, written YYYY-MM-DD.' };
  // SECURITY: a later day would make every release look older and move the lock refresh's limit forward.
  const clockDay = now.toISOString().slice(0, 10);
  if (options.today > clockDay)
    return {
      problem: `--today ${options.today} is later than today in UTC (${clockDay}), so it is refused.`,
    };
  if (options.requests.length === 0)
    return { problem: 'Name at least one update: npm run deps:apply -- <name>@<version> …' };
  return options;
}

const readLock = (root) => JSON.parse(readFileSync(join(root, LOCK_FILE), 'utf8'));

/** The real registry, git and GitHub, with this repository's name for its pull requests. */
async function commandSources(root, token) {
  return realSources({ token, repository: await ownRepository({ folder: root }) });
}

/**
 * Runs the command.
 * @param {string[]} argv - The arguments after the script.
 * @param {object} [seams] - Replaceable parts, for the tests.
 * @param {string} [seams.root] - The repository's root folder.
 * @param {{ npmTimes: Function, gitTagCommits: Function, releaseTime: Function, openPulls: Function, pullFiles:
 *   Function }} [seams.sources] - Where the registry's and GitHub's answers come from (updateSources.realSources).
 * @param {(program: string, args: string[]) => Promise<number>} [seams.runStep] - Runs a step, its output shown.
 * @param {(program: string, args: string[]) => Promise<string>} [seams.runOutput] - Runs npm for its output.
 * @param {(line: string) => void} [seams.print] - Writes a line to standard output.
 * @param {(line: string) => void} [seams.warn] - Writes a line to standard error.
 * @param {() => Date} [seams.now] - The clock, for the day when `--today` is not given.
 * @param {Record<string, string | undefined>} [seams.env] - The environment: the token is read from it, and the
 *   steps start from it without the token.
 * @returns {Promise<number>} The exit code: 0 when everything passed, 1 for a refusal or a failed step.
 */
export async function main(argv, seams = {}) {
  const { root = ROOT, env = process.env, now = () => new Date() } = seams;
  const { runStep = runVisible(root, env), runOutput = npmDiffRunner(root, { env }) } = seams;
  const say = (line) => (seams.print ?? console.log)(printable(line));
  const fail = (line) => (seams.warn ?? console.error)(printable(`✗ deps:apply: ${line}`));
  const options = readOptions(argv, now());
  if (options.problem) return (fail(options.problem), 1);
  const rules = readUpdateRules(pathToFileURL(`${root.replace(/\/$/, '')}/`));
  const pins = readRepositoryPins(root);
  const sources = seams.sources ?? (await commandSources(root, env.GITHUB_TOKEN));
  const answers = await readAnswers(sourcesToRead(options.requests, pins, rules), sources);
  const context = { pins, answers, rules, today: options.today };
  const { updates, problems, notes } = checkRequests(options.requests, context);
  if (problems.length > 0) {
    problems.forEach(fail);
    return (fail('nothing was written, since every request must pass.'), 1);
  }
  const writes = plannedWrites(root, updates);
  [...plannedWriteLines(updates, options.dryRun), ...notes].forEach(say);
  if (options.dryRun) return (say('Dry run: nothing was written and nothing was run.'), 0);
  const packages = updates.filter((update) => update.kind === 'package');
  const before = readLock(root);
  writePlanned(root, writes);
  say(`Wrote ${writes.map((write) => write.file).join(', ')}.`);
  if (packages.length > 0) {
    const way = await refreshLock(runStep, options.today, rules.minimumAgeDays);
    if (!way) return (lockRefreshFailure(writes.map((write) => write.file)).forEach(fail), 1);
    say(lockRefreshLine(way, rules.minimumAgeDays));
    const review = { before, after: readLock(root), root, today: options.today, rules, sources, runOutput };
    (await reviewLines(packages, review)).forEach(say);
  }
  if (!options.install) return (say('Skipped npm ci and the checks (--no-install).'), 0);
  const failed = await runChecks(
    runStep,
    updates.some((update) => update.kind === 'action'),
  );
  if (failed) return (fail(`${failed} failed; the steps after it did not run.`), 1);
  say('✓ deps:apply: the updates are written and every check passed.');
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      console.error(printable(`✗ deps:apply: ${error.message}`));
      process.exitCode = 1;
    },
  );
}
