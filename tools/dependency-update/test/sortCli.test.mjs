/**
 * Tests the sorter (`npm run deps:sort`, D-215) on a small repository of fixed pins with made-up sources: each candidate in its class,
 * the held, too young, new major and unread lists, as text and as the JSON document the apply step is fed from.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { renderSort, runSort } from '../sortCli.mjs';
import { sortRepository } from './sortFixture.mjs';

const ROOT = sortRepository();
const TODAY = '2026-12-11';
const at = (day) => `${day}T00:00:00.000Z`;
const commit = (digit) => digit.repeat(40);

/** What the made-up registry knows; any other package has no newer release. */
const REGISTRY = {
  next: {
    latest: '16.5.1',
    time: { '16.4.6': at('2026-10-01'), '16.5.0': at('2026-12-02'), '16.5.1': at('2026-12-08') },
  },
  eslint: {
    latest: '11.0.0',
    time: { '10.15.0': at('2026-09-01'), '10.16.0': at('2026-11-11'), '11.0.0': at('2026-11-20') },
  },
  ltijs: { latest: '7.1.0', time: { '7.0.7': at('2026-01-01'), '7.1.0': at('2026-06-01') } },
};

/** Made-up sources: npm, git's tags and GitHub's release dates. */
const sources = {
  npmTimes: async (name) => {
    if (name === '@fastify/busboy') throw new Error('503');
    const known = REGISTRY[name];
    return known
      ? { ...known, versions: Object.keys(known.time) }
      : { latest: undefined, time: {}, versions: [] };
  },
  gitTagCommits: async (address) =>
    address === 'https://github.com/actions/setup-node'
      ? new Map([
          ['v7.1.0', commit('a')],
          ['v7.2.0', commit('b')],
        ])
      : new Map(),
  releaseTime: async (repository, tag) => {
    if (repository === 'actions/setup-node' && tag === 'v7.2.0') return at('2026-11-01');
    throw new Error('404');
  },
};

/** Runs the sorter and keeps what it prints. */
async function sorted(args) {
  const printed = [];
  const exitCode = await runSort(args, { root: ROOT, sources, write: (text) => printed.push(text) });
  return { exitCode, output: printed.join('') };
}

describe('[NFR-009] the sorter', () => {
  it('[SEC-007] the JSON document names each candidate with its class, and the held, young, major and unread', async () => {
    // Act
    const { exitCode, output } = await sorted(['--json', '--today', TODAY]);
    const document = JSON.parse(output);
    // Assert
    expect(exitCode).toBe(0);
    expect(document.today).toBe(TODAY);
    expect(document.candidates).toEqual([
      { name: 'eslint', from: '10.15.0', to: '10.16.0', class: 'tools', ageDays: 30, kind: 'npm' },
      { name: 'next', from: '16.4.6', to: '16.5.0', class: 'runs', ageDays: 9, kind: 'npm' },
      {
        name: 'actions/setup-node',
        from: '7.1.0',
        to: '7.2.0',
        class: 'build',
        ageDays: 40,
        kind: 'action',
        commit: commit('b'),
      },
    ]);
    // WHY: a held package is listed with its decision whether or not a newer release exists
    expect(document.held).toEqual([
      { name: '@lumieducation/h5p-server', from: '10.0.4', decision: 'D-003', why: expect.any(String) },
      { name: 'ltijs', from: '7.0.7', decision: 'D-005', why: expect.any(String), newest: '7.1.0' },
    ]);
    expect(document.tooYoung).toEqual([{ name: 'next', version: '16.5.1', ageDays: 3 }]);
    expect(document.majors).toEqual([{ name: 'eslint', version: '11.0.0' }]);
    expect(document.unread).toEqual(['npm: @fastify/busboy']);
  });

  it('[NFR-009] the text lists the candidates per class, then the held, the young, the majors and the unread', async () => {
    // Act
    const { exitCode, output } = await sorted(['--today', TODAY]);
    const lines = output.split('\n');
    // Assert
    expect(exitCode).toBe(0);
    const order = [
      'Tools only',
      '  eslint 10.15.0 → 10.16.0, 30 days old',
      'Code that runs',
      '  next 16.4.6 → 16.5.0, 9 days old',
      'Build steps and images',
      '  actions/setup-node 7.1.0 → 7.2.0, 40 days old',
      'Held',
      'Too young',
      '  next: 16.5.1 (3 days old)',
      'A new major version exists (information only)',
      '  eslint 11.0.0',
      'Not read',
      '  npm: @fastify/busboy',
    ].map((line) => lines.indexOf(line));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(lines.find((line) => line.startsWith('  ltijs 7.0.7'))).toMatch(
      /held by D-005.*newest release: 7\.1\.0/i,
    );
  });

  it('[NFR-009] the releases too young to take are one line per package, and a day is counted in plain words', () => {
    // Act
    const text = renderSort({
      today: TODAY,
      minimumAgeDays: 7,
      candidates: [{ name: 'a', from: '1.0.0', to: '1.0.1', class: 'tools', ageDays: 1, kind: 'npm' }],
      held: [],
      tooYoung: [
        { name: 'b', version: '2.0.2', ageDays: -1 },
        { name: 'b', version: '2.0.1', ageDays: 0 },
        { name: 'c', version: '3.0.1', ageDays: null },
      ],
      majors: [],
      unread: [],
    });
    // Assert
    expect(text).toContain('\n  a 1.0.0 → 1.0.1, 1 day old\n');
    expect(text).toContain(
      '\n  b: 2.0.2 (less than a day old), 2.0.1 (less than a day old)\n  c: 3.0.1 (age not known)\n',
    );
    expect(text).toContain('\nHeld\n  None.\n');
  });

  it.each(['11.12.2026', '2026-02-30', '2026-13-01'])(
    '[NFR-009] a day the calendar does not have (%s) is refused with a plain sentence',
    async (day) => {
      // Arrange
      const errors = [];
      // Act
      const exitCode = await runSort(['--today', day], {
        root: ROOT,
        sources,
        write: () => {},
        warn: (text) => errors.push(text),
      });
      // Assert
      expect(exitCode).toBe(2);
      expect(errors.join('')).toMatch(/--today must be a day written as YYYY-MM-DD/);
    },
  );

  it('[SEC-007] a --today later than the clock’s day is refused, so a release cannot be made to look older', async () => {
    // Arrange
    const errors = [];
    const [write, warn] = [() => {}, (text) => errors.push(text)];
    const clock = () => new Date('2026-12-11T09:00:00Z');
    // Act
    const exitCode = await runSort(['--today', '2026-12-12'], { root: ROOT, sources, write, warn, clock });
    // Assert
    expect(exitCode).toBe(2);
    expect(errors.join('')).toMatch(/--today 2026-12-12 is later than today in UTC \(2026-12-11\)/);
  });

  it('[SEC-007] a candidate shown by Dependabot’s pull request names it and the wait it keeps', () => {
    // Act
    const text = renderSort({
      today: TODAY,
      minimumAgeDays: 7,
      candidates: [
        {
          name: 'actions/setup-node',
          from: '7.1.0',
          to: '7.2.0',
          class: 'build',
          ageDays: null,
          kind: 'action',
          commit: commit('b'),
          dependabotPull: 75,
        },
      ],
      held: [],
      tooYoung: [],
      majors: [],
      unread: [],
    });
    // Assert
    expect(text).toContain(
      "\nBuild steps and images\n  actions/setup-node 7.1.0 → 7.2.0 (Dependabot's pull request #75 proposes it, after its 7-day wait)\n",
    );
  });
});
