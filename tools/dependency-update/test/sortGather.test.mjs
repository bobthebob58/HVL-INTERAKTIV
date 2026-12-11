/**
 * Tests how the monthly update's candidates are gathered (D-215) on a small repository of fixed pins with made-up sources: an action's
 * release dates are asked newest first and no further once one is old enough, and where a date cannot be read,
 * Dependabot's open pull request for exactly that version stands in for it, asked for at most once.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { gatherUpdates } from '../sortGather.mjs';
import { sortRepository } from './sortFixture.mjs';

const ROOT = sortRepository();
const TODAY = '2026-12-11';
const at = (day) => `${day}T00:00:00.000Z`;
const commit = (digit) => digit.repeat(40);
const SETUP_NODE = 'https://github.com/actions/setup-node';
const proposal = (number, to) => ({
  number,
  title: `Bump actions/setup-node from 7.1.0 to ${to}`,
  user: { login: 'dependabot[bot]', type: 'Bot' },
});

/** Made-up sources: no package has a newer release; actions/setup-node has the given tags and dates. */
function madeUp({ tags, dates = {}, pulls = [] }) {
  const asked = { releases: [], pulls: 0 };
  const sources = {
    npmTimes: async () => ({ latest: undefined, time: {}, versions: [] }),
    gitTagCommits: async (address) => (address === SETUP_NODE ? new Map(tags) : new Map()),
    releaseTime: async (repository, tag) => {
      asked.releases.push(`${repository} ${tag}`);
      if (repository === 'actions/setup-node' && dates[tag]) return dates[tag];
      throw new Error('403');
    },
    openPulls: async () => {
      asked.pulls += 1;
      if (pulls instanceof Error) throw pulls;
      return pulls;
    },
  };
  return { asked, sources };
}

const TAGS = [
  ['v7.1.0', commit('a')],
  ['v7.2.0', commit('b')],
  ['v7.3.0', commit('c')],
];
const setupNode = (list) => list.filter((each) => each.name === 'actions/setup-node');

describe('[NFR-009] gathering an action’s candidate', () => {
  it('[SEC-007] dates are asked newest first and no further once one is old enough', async () => {
    // Arrange
    const { asked, sources } = madeUp({
      tags: [...TAGS, ['v7.4.0', commit('d')]],
      dates: { 'v7.4.0': at('2026-12-10'), 'v7.3.0': at('2026-11-01'), 'v7.2.0': at('2026-10-01') },
    });
    // Act
    const document = await gatherUpdates({ root: ROOT, today: TODAY, sources });
    // Assert
    expect(setupNode(document.candidates)).toEqual([
      expect.objectContaining({ to: '7.3.0', ageDays: 40, commit: commit('c') }),
    ]);
    expect(setupNode(document.tooYoung)).toEqual([
      { name: 'actions/setup-node', version: '7.4.0', ageDays: 1 },
    ]);
    expect(asked.releases).toEqual(['actions/setup-node v7.4.0', 'actions/setup-node v7.3.0']);
    expect(asked.pulls).toBe(0);
  });

  it('[SEC-007] a date that cannot be read is replaced by Dependabot’s proposal of exactly that version', async () => {
    // Arrange
    const { asked, sources } = madeUp({ tags: TAGS.slice(0, 2), pulls: [proposal(75, '7.2.0')] });
    // Act
    const document = await gatherUpdates({ root: ROOT, today: TODAY, sources });
    // Assert
    expect(setupNode(document.candidates)).toEqual([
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
    ]);
    expect(document.unread).toContain('GitHub release: actions/setup-node v7.2.0');
    expect(asked.pulls).toBe(1);
  });

  it('[SEC-007] without a date and without a proposal no release is taken, and openPulls is asked once', async () => {
    // Arrange
    const { asked, sources } = madeUp({ tags: TAGS, pulls: [proposal(76, '7.9.9')] });
    // Act
    const document = await gatherUpdates({ root: ROOT, today: TODAY, sources });
    // Assert
    expect(setupNode(document.candidates)).toEqual([]);
    expect(setupNode(document.tooYoung)).toEqual([
      { name: 'actions/setup-node', version: '7.3.0', ageDays: null },
      { name: 'actions/setup-node', version: '7.2.0', ageDays: null },
    ]);
    expect(asked.pulls).toBe(1);
  });

  it('[SEC-007] a date that was read wins: a release too young is not taken although Dependabot proposes it', async () => {
    // Arrange
    const { asked, sources } = madeUp({
      tags: TAGS.slice(0, 2),
      dates: { 'v7.2.0': at('2026-12-08') },
      pulls: [proposal(75, '7.2.0')],
    });
    // Act
    const document = await gatherUpdates({ root: ROOT, today: TODAY, sources });
    // Assert
    expect(setupNode(document.candidates)).toEqual([]);
    expect(setupNode(document.tooYoung)).toEqual([
      { name: 'actions/setup-node', version: '7.2.0', ageDays: 3 },
    ]);
    expect(asked.pulls).toBe(0);
  });

  it('[NFR-009] when the pull requests cannot be read, they are named among the sources not read', async () => {
    // Arrange
    const { sources } = madeUp({ tags: TAGS.slice(0, 2), pulls: new Error('403') });
    // Act
    const document = await gatherUpdates({ root: ROOT, today: TODAY, sources });
    // Assert
    expect(setupNode(document.candidates)).toEqual([]);
    expect(document.unread.filter((each) => each === 'GitHub pull requests')).toEqual([
      'GitHub pull requests',
    ]);
  });

  it('[SEC-007] a version whose two tag spellings name different commits is not taken and is named', async () => {
    // Arrange
    const { sources } = madeUp({
      tags: [...TAGS.slice(0, 2), ['7.2.0', commit('e')]],
      dates: { 'v7.2.0': at('2026-11-01'), '7.2.0': at('2026-11-01') },
    });
    // Act
    const document = await gatherUpdates({ root: ROOT, today: TODAY, sources });
    // Assert
    expect(setupNode(document.candidates)).toEqual([]);
    expect(document.unread).toContainEqual(expect.stringMatching(/^git: actions\/setup-node 7\.2\.0 /));
  });
});
