/**
 * Tests the order of the apply command (D-215) on a small repository in a temporary folder, with fake sources and
 * fake program runners (./applyFixture.mjs): all requests checked before anything is written, the lock file refreshed without install
 * scripts and never deduplicated, the reviewer's lists printed, and the checks run in order until one fails.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { main } from '../applyCli.mjs';
import { FILES, NEW, fakeRepository, fakeSeams, readFiles } from './applyFixture.mjs';

const seams = fakeSeams;
const read = readFiles;

describe('[NFR-009] the apply command', () => {
  it('[SEC-007] one refused request among three leaves every file untouched and runs nothing', async () => {
    // Act
    const root = fakeRepository();
    const run = seams(root);
    const code = await main(
      ['--today', '2026-12-11', '@fastify/busboy@3.2.7', 'zod@4.2.0', 'ltijs@7.0.8'],
      run.seams,
    );
    // Assert
    expect(code).toBe(1);
    expect(read(root)).toEqual(FILES);
    expect(run.calls).toEqual([]);
    expect(run.err.join('\n')).toMatch(/ltijs is held \(D-005\)/);
  });

  it('[NFR-009] a dry run checks and prints what it would write, and changes nothing', async () => {
    // Act
    const root = fakeRepository();
    const run = seams(root);
    const code = await main(
      ['--dry-run', '--today', '2026-12-11', '@fastify/busboy@3.2.7', 'actions/setup-node@7.2.0'],
      run.seams,
    );
    // Assert
    expect(code).toBe(0);
    expect(read(root)).toEqual(FILES);
    expect(run.calls).toEqual([]);
    const text = run.out.join('\n');
    expect(run.out[0]).toBe('Would write:');
    expect(text).toMatch(/@fastify\/busboy 3\.2\.6 → 3\.2\.7.*apps\/server\/package\.json/);
    expect(text).toMatch(/actions\/setup-node 7\.1\.0 → 7\.2\.0.*\.github\/workflows\/ci\.yml/);
  });

  it('[SEC-007] the commands run in order with exactly their arguments, and never dedupe', async () => {
    // Act
    const root = fakeRepository();
    const run = seams(root);
    const code = await main(['--today', '2026-12-11', '@fastify/busboy@3.2.7'], run.seams);
    // Assert
    expect(code).toBe(0);
    expect(run.calls).toEqual([
      ['npm', 'install', '--package-lock-only', '--ignore-scripts', '--before=2026-12-04T00:00:00.000Z'],
      ['npm', 'diff', '--diff=@fastify/busboy@3.2.6', '--diff=@fastify/busboy@3.2.7', '--diff-name-only'],
      ['npm', 'ci'],
      ['npm', 'run', 'sbom'],
      ['npm', 'run', 'check:pins'],
      ['npm', 'run', 'check:lockfile'],
      ['npm', 'run', 'check:licences'],
      ['npm', 'run', 'check:audit'],
    ]);
    expect(run.calls.flat()).not.toContain('dedupe');
    expect(JSON.parse(read(root)['apps/server/package.json']).dependencies['@fastify/busboy']).toBe('3.2.7');
  });

  it('[NFR-009] the reviewer’s lists name the other lock-file changes with their age, the changed files and the users', async () => {
    // Act
    const root = fakeRepository();
    const run = seams(root);
    await main(['--no-install', '--today', '2026-12-11', '@fastify/busboy@3.2.7'], run.seams);
    const text = run.out.join('\n');
    // Assert
    expect(text).toMatch(
      /node_modules\/streamsearch streamsearch \(added\) → 1\.1\.1, 3 days old.*younger than 7 days: named here, not refused/,
    );
    expect(text).toMatch(/node_modules\/zod zod 4\.1\.0 → 4\.1\.0/);
    expect(text).not.toMatch(/node_modules\/@fastify\/busboy @fastify/);
    expect(text).toMatch(/Code the service runs:\n {4}dist\/main\.js/);
    expect(text).toMatch(/Other files:\n {4}README\.md/);
    expect(text).toMatch(/Sources:\n {4}apps\/server\/src\/upload\.ts/);
    expect(text).toMatch(/Tests:\n {4}apps\/server\/test\/upload\.test\.ts/);
    expect(run.calls.map((call) => call[1])).toEqual(['install', 'diff']);
  });

  it('[NFR-009] the checks stop at the first that fails, which is named', async () => {
    // Act
    const root = fakeRepository();
    const run = seams(root, { failing: 'check:lockfile' });
    const code = await main(['--today', '2026-12-11', '@fastify/busboy@3.2.7'], run.seams);
    // Assert
    expect(code).toBe(1);
    expect(run.calls.at(-1)).toEqual(['npm', 'run', 'check:lockfile']);
    expect(run.err.join('\n')).toMatch(/npm run check:lockfile failed/);
  });

  it('[NFR-009] an action alone rewrites the workflows, leaves the lock file alone and adds the workflow check', async () => {
    // Act
    const root = fakeRepository();
    const run = seams(root);
    const code = await main(['--today', '2026-12-11', 'actions/setup-node@7.2.0'], run.seams);
    // Assert
    expect(code).toBe(0);
    expect(read(root)['.github/workflows/ci.yml']).toContain(`actions/setup-node@${NEW} # v7.2.0`);
    expect(read(root)['package-lock.json']).toBe(FILES['package-lock.json']);
    const checks = ['pins', 'lockfile', 'licences', 'audit', 'workflows'].map((name) => `run check:${name}`);
    expect(run.calls.map((call) => call.slice(1).join(' '))).toEqual(['ci', 'run sbom', ...checks]);
  });

  it('[NFR-009] a day that is not YYYY-MM-DD or not in the calendar, an unknown option or no request is refused', async () => {
    // Act
    const root = fakeRepository();
    const results = [];
    for (const argv of [
      ['--today', '11.12.2026', 'zod@4.2.0'],
      ['--today', '2026-02-30', 'zod@4.2.0'],
    ]) {
      const run = seams(root);
      results.push([await main(argv, run.seams), run.err.join('\n'), run.asked]);
    }
    // Assert
    for (const [code, err, asked] of results) {
      expect(code).toBe(1);
      expect(err).toMatch(/The day after --today must be a day the calendar has, written YYYY-MM-DD\./);
      expect(asked).toEqual([]);
    }
    expect(await main(['--force', 'zod@4.2.0'], seams(root).seams)).toBe(1);
    expect(await main([], seams(root).seams)).toBe(1);
  });

  it('[SEC-007] a --today later than the clock’s day is refused, so a release cannot be made to look older', async () => {
    // Act
    const root = fakeRepository();
    const run = seams(root, { now: () => new Date('2026-12-05T23:00:00Z') });
    const code = await main(['--today', '2026-12-06', '@fastify/busboy@3.2.7'], run.seams);
    const sameDay = seams(root, { now: () => new Date('2026-12-08T00:30:00Z') });
    // Assert
    expect(code).toBe(1);
    expect(run.err.join('\n')).toMatch(/--today 2026-12-06 is later than today in UTC \(2026-12-05\)/);
    expect([run.asked, run.calls]).toEqual([[], []]);
    expect(await main(['--dry-run', '--today', '2026-12-08', '@fastify/busboy@3.2.7'], sameDay.seams)).toBe(
      0,
    );
  });

  it('[NFR-009] without --today the ages are counted to the clock’s day', async () => {
    // Act
    const root = fakeRepository();
    const early = seams(root, { now: () => new Date('2026-12-05T23:00:00Z') });
    const late = seams(root, { now: () => new Date('2026-12-08T00:30:00Z') });
    const codes = [
      await main(['--dry-run', '@fastify/busboy@3.2.7'], early.seams),
      await main(['--dry-run', '@fastify/busboy@3.2.7'], late.seams),
    ];
    // Assert
    expect(codes).toEqual([1, 0]);
    expect(early.err.join('\n')).toMatch(/@fastify\/busboy@3\.2\.7 is 4 days old/);
  });
});
