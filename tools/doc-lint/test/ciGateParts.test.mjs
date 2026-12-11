/**
 * Tests that GitHub's check runs in parallel parts and still decides as one (D-161): five parts of one matrix job run
 * side by side and all to the end, the unit and integration tests are split into halves that together cover every
 * test, each long suite runs in its own part, every step's condition names a real part and every command runs in
 * one, every job has a time limit, the end-to-end part keeps its record when it fails, and the job named «Session
 * gate», which `main`'s ruleset requires, runs whatever happened and passes only when every part passed. The checks
 * part also compares the committed package list (SBOM) with the installed packages (D-216). The commands CI runs
 * are tested in ./ciWorkflow.test.mjs.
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
const PARTS = ['checks', 'tests-1', 'tests-2', 'e2e', 'a11y'];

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
  it('[NFR-004] runs the five parts side by side, and every part to the end when another fails', () => {
    // Assert
    expect(parts.strategy?.matrix?.part).toEqual(PARTS);
    expect(parts.strategy?.['fail-fast']).toBe(false);
  });

  it('[NFR-004] splits the unit and integration tests into halves that together cover every test', () => {
    // Act
    const shards = (parts.steps ?? [])
      .map((step) => /^npm test -- --shard=(\d+)\/(\d+)$/.exec(String(step.run ?? '')))
      .filter(Boolean)
      .map((m) => `${m[1]}/${m[2]}`);
    // Assert
    expect(shards).toEqual(['1/2', '2/2']);
    expect(conditionOf('--shard=1/2')).toBe("matrix.part == 'tests-1'");
    expect(conditionOf('--shard=2/2')).toBe("matrix.part == 'tests-2'");
  });

  it('[NFR-004] runs each long suite in a part of its own', () => {
    // Assert
    expect(conditionOf('npm run test:e2e')).toBe("matrix.part == 'e2e'");
    expect(conditionOf('npm run test:live')).toBe("matrix.part == 'e2e'");
    expect(conditionOf('npm run test:a11y')).toBe("matrix.part == 'a11y'");
    expect(conditionOf('npm run typecheck')).toBe("matrix.part == 'checks'");
  });

  it('[SEC-007] the checks part compares the committed package list with the installed packages (D-216)', () => {
    // Act
    const runs = (parts.steps ?? []).map((step) => String(step.run ?? ''));
    // Assert: after the install, since the list is made from the installed packages
    expect(conditionOf('npm run sbom -- --check')).toBe("matrix.part == 'checks'");
    expect(runs.indexOf('npm run sbom -- --check')).toBeGreaterThan(runs.indexOf('npm ci'));
  });

  it('[NFR-004] every condition names one of the five parts, and every command runs in at least one part', () => {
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
