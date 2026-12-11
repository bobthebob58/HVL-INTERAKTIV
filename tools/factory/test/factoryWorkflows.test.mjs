/**
 * Tests the weekly runs and the checks' code owner (D-185): GitHub runs the full check and the image build on `main`
 * every Monday and by hand; «Weekly facts» runs after them with a token that only reads, installs nothing and takes
 * no outside pull request; and CODEOWNERS names the owner for every tool folder a workflow runs, the checks' own
 * files and each workspace's test settings (D-192).
 *
 * Spec: NFR-009
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const ROOT = new URL('../../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), 'utf8');
const workflow = (name) => parse(read(`.github/workflows/${name}`));
const WEEKLY = /^(\d{1,2}) (\d{1,2}) \* \* 1$/;
/** Minutes after Monday 00:00 UTC of a weekly cron line. */
const mondayMinute = (cron) => {
  const [, minute, hour] = WEEKLY.exec(cron) ?? [];
  return Number(hour) * 60 + Number(minute);
};
const steps = (doc) => Object.values(doc.jobs).flatMap((job) => job.steps ?? []);

describe('[NFR-009] GitHub runs the checks on main every week', () => {
  it.each(['ci.yml', 'docker.yml'])(
    '[NFR-009] %s runs every Monday and by hand, and still on pushes and pull requests',
    (name) => {
      // Act
      const on = workflow(name).on;
      // Assert
      expect(on.schedule).toEqual([{ cron: expect.stringMatching(WEEKLY) }]);
      expect(on.schedule[0].cron).not.toMatch(/^0 /);
      expect(on).toHaveProperty('workflow_dispatch');
      expect(on.push).toEqual({ branches: ['main'] });
      expect(on).toHaveProperty('pull_request');
    },
  );

  it('[NFR-009] a weekly or by-hand run never cancels the run of a merge, nor the other way round', () => {
    // Act
    const groups = ['ci.yml', 'docker.yml'].map((name) => workflow(name).concurrency);
    const facts = workflow('factory.yml').concurrency;
    // Assert
    for (const group of groups) expect(group.group).toContain('${{ github.event_name }}');
    expect(facts['cancel-in-progress']).toBe(false);
  });

  it('[NFR-009] «Weekly facts» runs after both, on a schedule and by hand only', () => {
    // Act
    const on = workflow('factory.yml').on;
    const facts = mondayMinute(on.schedule[0].cron);
    // Assert
    expect(Object.keys(on).sort()).toEqual(['schedule', 'workflow_dispatch']);
    expect(facts).toBeGreaterThan(mondayMinute(workflow('ci.yml').on.schedule[0].cron) + 60);
    expect(facts).toBeGreaterThan(mondayMinute(workflow('docker.yml').on.schedule[0].cron) + 60);
  });

  it('[NFR-009] SECURITY: «Weekly facts» only reads, uses no secret, installs nothing and pins the Scorecard image', () => {
    // Arrange
    const text = read('.github/workflows/factory.yml');
    const doc = parse(text);
    // Act
    const runs = steps(doc)
      .map((step) => step.run)
      .filter(Boolean);
    const scorecard = steps(doc).find((step) => String(step.uses).includes('scorecard'));
    // Assert
    expect(doc.permissions).toEqual({ contents: 'read' });
    // WHY: the facts job lists this repository's open pull requests (Dependabot's), which a private repository
    // answers only for a token that may read pull requests.
    expect(doc.jobs.facts.permissions).toEqual({ contents: 'read', 'pull-requests': 'read' });
    for (const job of Object.values(doc.jobs)) {
      expect(Object.values(job.permissions ?? {}).every((level) => level === 'read')).toBe(true);
    }
    expect(text).not.toMatch(/secrets\./);
    expect(runs.filter((run) => /\bnpm (ci|install|i)\b|\bnpx\b|\byarn\b/.test(run))).toEqual([]);
    expect(runs).toContainEqual(expect.stringMatching(/^node tools\/factory\/weeklyCli\.mjs\b/));
    expect(scorecard.uses).toMatch(/^docker:\/\/ghcr\.io\/ossf\/scorecard-action@sha256:[0-9a-f]{64}$/);
    expect(scorecard.with.publish_results).toBe(false);
  });

  it('[NFR-009] the score is printed after Scorecard has run, by a step that gets no token (D-188)', () => {
    // Act
    const job = workflow('factory.yml').jobs.scorecard.steps;
    const scored = job.findIndex((step) => String(step.uses).includes('scorecard-action'));
    const printed = job.findIndex((step) => /scorecardSummary\.mjs/.test(step.run ?? ''));
    // Assert
    expect(scored).toBeGreaterThan(-1);
    expect(printed).toBeGreaterThan(scored);
    expect(job[printed].run).toBe('node tools/factory/scorecardSummary.mjs scorecard.json');
    expect(job[printed].if).toBe('always()');
    expect(job[printed].env).toBeUndefined();
    expect(job.some((step) => String(step.uses).startsWith('actions/setup-node@'))).toBe(true);
  });
});

/** Every file under a folder of the repository, as paths relative to it. */
const filesUnder = (folder) =>
  readdirSync(new URL(folder, ROOT), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(relative(fileURLToPath(ROOT), entry.parentPath), entry.name));

/**
 * The tool folders and files a workflow runs: directly, through a root script, or through the image's build and the
 * smoke test under deploy/, which docker.yml runs.
 */
function checkedPaths() {
  const scripts = JSON.parse(read('package.json')).scripts;
  const commands = readdirSync(new URL('.github/workflows/', ROOT))
    .flatMap((name) =>
      steps(workflow(name))
        .map((step) => step.run)
        .filter(Boolean),
    )
    .flatMap((run) => [
      run,
      ...[...run.matchAll(/\bnpm run ([\w:-]+)/g)].map((match) => scripts[match[1]] ?? ''),
    ])
    .concat(filesUnder('deploy/').map((path) => read(path)));
  return new Set(
    commands.flatMap((command) => [...command.matchAll(/\b(tools\/[\w-]+\/|deploy\/)/g)].map((m) => m[1])),
  );
}

/** Whether a CODEOWNERS pattern (`/dir/` or `/file`) covers a repository path. */
const covers = (pattern, path) =>
  pattern.endsWith('/')
    ? `${path}/`.startsWith(pattern.slice(1)) || path.startsWith(pattern.slice(1))
    : pattern.slice(1) === path;

describe('[NFR-009] CODEOWNERS names the owner for the checks themselves', () => {
  const rules = read('.github/CODEOWNERS')
    .split('\n')
    .filter((line) => line.trim() !== '' && !line.startsWith('#'))
    .map((line) => line.trim().split(/\s+/));

  it('[NFR-009] every rule is an anchored folder or file that exists, with the one owner', () => {
    // Act
    const owners = new Set(rules.map(([, ...names]) => names.join(' ')));
    // Assert
    expect(owners).toEqual(new Set(['@bobthebob58']));
    for (const [pattern] of rules) {
      expect(pattern).toMatch(/^\/[\w./-]+$/);
      expect(existsSync(new URL(pattern.slice(1), ROOT)), pattern).toBe(true);
    }
  });

  it('[NFR-009] every tool folder a workflow runs, and the checks’ own files, are covered', () => {
    // Arrange
    const required = [
      ...checkedPaths(),
      '.github/',
      'CLAUDE.md',
      '.claude/',
      'package.json',
      'vitest.config.mjs',
      'eslint.config.mjs',
      'stylelint.config.mjs',
      // WHY: the bans eslint.config.mjs applies live in this folder; a change there changes what the lint refuses.
      'tools/lint-config/',
      '.husky/',
      'tools/factory/',
      // WHY: the server's tests, the end-to-end flows and the live-contract seam run against the mock Canvas and Feide.
      'tools/mock-platform/',
    ];
    // Act
    const uncovered = required.filter((path) => !rules.some(([pattern]) => covers(pattern, path)));
    // Assert
    expect(checkedPaths()).toContain('tools/dependency-check/');
    expect(checkedPaths()).toContain('tools/h5p-bundle/');
    expect(uncovered).toEqual([]);
  });

  it('[NFR-009] every workspace’s test settings are covered: they decide what «Session gate» runs', () => {
    // Arrange
    const workspaces = ['apps', 'packages'].flatMap((folder) =>
      readdirSync(new URL(`${folder}/`, ROOT)).map((name) => `${folder}/${name}`),
    );
    // Act
    const settings = workspaces.flatMap((workspace) =>
      readdirSync(new URL(`${workspace}/`, ROOT))
        .filter((name) => /^vitest\.[\w.]*config\.\w+$/.test(name))
        .map((name) => `${workspace}/${name}`),
    );
    // Assert
    expect(settings).toContain('apps/server/vitest.a11y.config.ts');
    expect(settings.length).toBeGreaterThanOrEqual(7);
    expect(settings.filter((path) => !rules.some(([pattern]) => covers(pattern, path)))).toEqual([]);
  });
});
