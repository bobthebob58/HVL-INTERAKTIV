/**
 * Tests that GitHub's check runs in parallel parts and still decides as one (D-161): seven parts of one matrix job
 * run side by side and all to the end, the unit and integration tests are split into thirds and the accessibility
 * suite into halves that together cover every test (D-247), each long suite runs in parts of its own, every step's
 * condition names a real part and every command runs in one, every job has a time limit, the end-to-end part keeps
 * its record when it fails, each accessibility half keeps its report under a name of its own, and the job named
 * «Session gate», which `main`'s ruleset requires, runs whatever happened and passes only when every part passed. No
 * part can be left out and no failure passed over. The checks part also compares the committed package list (SBOM)
 * with the installed packages (D-216). The commands CI runs are tested in ./ciWorkflow.test.mjs.
 *
 * Spec: NFR-004, SEC-007
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const workflow = parse(readFileSync(`${root}.github/workflows/ci.yml`, 'utf8'));
const jobs = workflow.jobs ?? {};
const parts = jobs.parts ?? {};
const PARTS = ['checks', 'tests-1', 'tests-2', 'tests-3', 'e2e', 'a11y-1', 'a11y-2'];

/**
 * The parts a step of the parts job runs in, read from its `if:`: every part without one, else the parts its
 * `matrix.part == '…'` or `!= '…'` tests leave; names that are not parts are returned apart, so a test can refuse them.
 */
function partsOf(step) {
  const condition = String(step.if ?? '');
  const named = [...condition.matchAll(/matrix\.part (==|!=) '([^']*)'/g)];
  const unknown = named.map((m) => m[2]).filter((name) => !PARTS.includes(name));
  let runsIn = PARTS;
  for (const [, op, name] of named)
    runsIn = runsIn.filter((part) => (op === '==' ? part === name : part !== name));
  return {
    runsIn,
    unknown,
    other: condition.replace(/matrix\.part (==|!=) '[^']*'|always\(\)|failure\(\)|&&|\s/g, ''),
  };
}

/** The `if:` of the parts job's step that runs a command, or undefined when no step runs it. */
const conditionOf = (command) =>
  (parts.steps ?? []).find((step) => String(step.run ?? '').includes(command))?.if;

/** Every step that runs a suite's command, in shards or whole. */
const runsOf = (command) => (parts.steps ?? []).filter((step) => String(step.run ?? '').includes(command));

/** What those steps run and where: `npm test -- --shard=1/3` with `matrix.part == 'tests-1'`. */
const shardsOf = (command) => runsOf(command).map((step) => [step.run, step.if]);

const E2E_RECORD = 'apps/server/var/e2e-artifacts';

/**
 * What is wrong with how the parts job keeps the record of a failed end-to-end run: exactly one upload step of
 * that folder, run only on failure and only in the e2e part, after the end-to-end tests, kept 14 days.
 */
function e2eRecordProblems(steps) {
  const uploads = steps.filter(
    (step) =>
      String(step.uses ?? '').startsWith('actions/upload-artifact@') && step.with?.path === E2E_RECORD,
  );
  if (uploads.length !== 1) return [`${uploads.length} upload steps of ${E2E_RECORD}`];
  const [upload] = uploads;
  const problems = [];
  if (!String(upload.if ?? '').includes('failure()')) problems.push('not run on failure');
  if (JSON.stringify(partsOf(upload).runsIn) !== JSON.stringify(['e2e'])) problems.push('not only in e2e');
  if (upload.with['if-no-files-found'] !== 'ignore') problems.push('a missing folder fails the step');
  if (upload.with['retention-days'] !== 14) problems.push('not kept 14 days');
  const tests = steps.findIndex((step) => step.run === 'npm run test:e2e');
  if (tests < 0 || steps.indexOf(upload) < tests) problems.push('not after the end-to-end tests');
  return problems;
}

describe('[NFR-004] GitHub runs its check in parallel parts and decides as one (D-161)', () => {
  it('[NFR-004] runs the seven parts side by side, and every part to the end when another fails', () => {
    // Assert
    expect(parts.strategy?.matrix).toEqual({ part: PARTS });
    expect(parts.strategy?.['fail-fast']).toBe(false);
  });

  it('[NFR-004] leaves no part out and passes over no failure', () => {
    // Assert: GitHub counts a skipped job, and a failure a job may continue after, as a success
    expect(parts.if).toBeUndefined();
    expect(JSON.stringify(jobs)).not.toContain('continue-on-error');
  });

  it('[NFR-004] splits the unit and integration tests into thirds that together cover every test', () => {
    expect(shardsOf('npm test')).toEqual([
      ['npm test -- --shard=1/3', "matrix.part == 'tests-1'"],
      ['npm test -- --shard=2/3', "matrix.part == 'tests-2'"],
      ['npm test -- --shard=3/3', "matrix.part == 'tests-3'"],
    ]);
  });

  it('[UD-030] splits the accessibility suite into halves, and keeps each half’s report under its own name', () => {
    // Act
    const reports = (parts.steps ?? []).filter((step) => step.with?.path === 'a11y-report');
    // Assert: two parts of one run may not store under one name
    expect(shardsOf('npm run test:a11y')).toEqual([
      ['npm run test:a11y -- --shard=1/2', "matrix.part == 'a11y-1'"],
      ['npm run test:a11y -- --shard=2/2', "matrix.part == 'a11y-2'"],
    ]);
    for (const step of runsOf('npm run test:a11y'))
      expect(step.env, step.name).toEqual({ A11Y_REPORT_DIR: 'a11y-report' });
    expect(reports.map((step) => [step.with.name, step.if])).toEqual([
      ['a11y-report-1', "always() && matrix.part == 'a11y-1'"],
      ['a11y-report-2', "always() && matrix.part == 'a11y-2'"],
    ]);
  });

  it('[NFR-004] runs the end-to-end flows in a part of their own, and the quick checks in another', () => {
    // Assert
    expect(conditionOf('npm run test:e2e')).toBe("matrix.part == 'e2e'");
    expect(conditionOf('npm run test:live')).toBe("matrix.part == 'e2e'");
    expect(conditionOf('npm run typecheck')).toBe("matrix.part == 'checks'");
  });

  it('[SEC-007] the checks part compares the committed package list with the installed packages (D-216)', () => {
    // Act
    const runs = (parts.steps ?? []).map((step) => String(step.run ?? ''));
    // Assert: after the install, since the list is made from the installed packages
    expect(conditionOf('npm run sbom -- --check')).toBe("matrix.part == 'checks'");
    expect(runs.indexOf('npm run sbom -- --check')).toBeGreaterThan(runs.indexOf('npm ci'));
  });

  it('[NFR-004] every condition names one of the seven parts, and every command runs in at least one part', () => {
    // Act
    const steps = (parts.steps ?? []).map((step) => ({ name: step.name ?? step.uses, ...partsOf(step) }));
    // Assert: a misspelt part would leave its step running nowhere while the run stays green
    for (const step of steps) {
      expect(step.unknown, step.name).toEqual([]);
      expect(step.other, step.name).toBe('');
      expect(step.runsIn.length, step.name).toBeGreaterThan(0);
    }
    expect(steps.length).toBeGreaterThan(30);
  });

  it('[NFR-004] gives every job a time limit, each part at least an hour', () => {
    // Assert
    for (const [name, job] of Object.entries(jobs)) expect(job['timeout-minutes'], name).toBeGreaterThan(0);
    expect(parts['timeout-minutes']).toBeGreaterThanOrEqual(60);
  });

  it('[NFR-004] keeps the record of a failed end-to-end run, from the e2e part only, for 14 days', () => {
    // Arrange: a copy whose upload runs whatever happened, as a broken condition would
    const steps = parts.steps ?? [];
    const broken = structuredClone(steps);
    const upload = broken.find((step) => step.with?.path === E2E_RECORD) ?? {};
    upload.if = "always() && matrix.part == 'e2e'";
    // Act
    const [real, changed] = [e2eRecordProblems(steps), e2eRecordProblems(broken)];
    // Assert
    expect(real).toEqual([]);
    expect(changed).toEqual(['not run on failure']);
  });

  it('[NFR-004] «Session gate» waits for every part, runs whatever happened, and passes only when all of them passed', () => {
    // Act
    const gate = jobs.gate ?? {};
    const step = (gate.steps ?? [])[0] ?? {};
    // Assert: SECURITY: GitHub counts a skipped job as passed, also a required check, so the gate runs after any
    // outcome, a cancelled run included, and reads the matrix's combined result
    expect(gate.name).toBe('Session gate');
    expect(gate.needs).toEqual(['parts']);
    expect(gate.if).toBe('always()');
    expect(gate.steps).toHaveLength(1);
    expect(step.env?.RESULT).toBe('${{ needs.parts.result }}');
    expect(step.run).toMatch(/\[ "\$RESULT" = success \]/);
    // SECURITY: it checks nothing out and runs no action, so it holds no code from the pull request.
    expect(JSON.stringify(gate)).not.toMatch(/"uses"|checkout/);
  });
});
