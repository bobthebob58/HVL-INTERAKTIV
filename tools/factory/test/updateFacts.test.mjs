/**
 * Tests the weekly facts' section «Updates waiting» (D-215): one fact per class of update with the count and the
 * names of the candidates (the actions among them), and one fact with Dependabot's open pull requests, each title
 * kept to one short line. The registry, git and GitHub are made up.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { renderReport } from '../factsReport.mjs';
import { dependabotFact, updateFacts } from '../updateFacts.mjs';
import { sortRepository } from '../../dependency-update/test/sortFixture.mjs';

const ROOT = sortRepository();

const TODAY = '2026-12-11';
const at = (day) => `${day}T00:00:00.000Z`;
const REGISTRY = {
  next: { latest: '16.5.0', time: { '16.4.6': at('2026-10-01'), '16.5.0': at('2026-12-02') } },
  eslint: { latest: '10.16.0', time: { '10.15.0': at('2026-09-01'), '10.16.0': at('2026-11-11') } },
  vitest: { latest: '4.9.9', time: { '4.9.9': at('2026-12-10') } },
};
const npmTimes = async (name) => {
  if (name === 'lint-staged') throw new Error('503');
  const known = REGISTRY[name];
  return known
    ? { ...known, versions: Object.keys(known.time) }
    : { latest: undefined, time: {}, versions: [] };
};
const pull = (number, title, login = 'dependabot[bot]') => ({
  number,
  title,
  user: { login, type: login.endsWith('[bot]') ? 'Bot' : 'User' },
});
const commit = (digit) => digit.repeat(40);
/** git's tags of the actions: only actions/setup-node has newer ones. */
const gitTagCommits = async (address) =>
  address === 'https://github.com/actions/setup-node'
    ? new Map([
        ['v7.1.0', commit('a')],
        ['v7.2.0', commit('b')],
      ])
    : new Map();

describe('[NFR-009] the weekly section «Updates waiting»', () => {
  it('[NFR-009] one fact per class names the candidates, and a package not read is named in its class', async () => {
    // Act
    const facts = await updateFacts({
      root: ROOT,
      today: TODAY,
      sources: {
        npmTimes,
        gitTagCommits,
        releaseTime: async (repository, tag) => {
          if (repository === 'actions/setup-node' && tag === 'v7.2.0') return at('2026-11-01');
          throw new Error('403');
        },
        openPulls: async () => [],
      },
    });
    // Assert
    expect(facts.every((fact) => fact.section === 'updates')).toBe(true);
    expect(facts.map((fact) => fact.topic)).toEqual([
      'Tools only',
      'Code that runs',
      'Build steps and images',
      'Dependabot',
    ]);
    expect(facts[0].text).toBe(
      '1 update waits: eslint 10.15.0 → 10.16.0 (30 days old). 1 package could not be read this week: lint-staged.',
    );
    expect(facts[1].text).toBe('1 update waits: next 16.4.6 → 16.5.0 (9 days old).');
    expect(facts[2].text).toBe('1 update waits: actions/setup-node 7.1.0 → 7.2.0 (40 days old).');
    expect(facts[3].text).toBe('No pull request from Dependabot is open.');
  });

  it('[SEC-007] an action whose date cannot be read waits by Dependabot’s proposal; a source not read is named', async () => {
    // Arrange
    const proposal = pull(75, 'Bump actions/setup-node from 7.1.0 to 7.2.0');
    let asked = 0;
    // Act
    const facts = await updateFacts({
      root: ROOT,
      today: TODAY,
      sources: {
        npmTimes,
        gitTagCommits: async (address) => {
          if (address === 'https://github.com/actions/checkout') throw new Error('git failed');
          return gitTagCommits(address);
        },
        releaseTime: async () => {
          throw new Error('403');
        },
        openPulls: async () => {
          asked += 1;
          return [proposal];
        },
      },
    });
    // Assert
    expect(facts[2].text).toBe(
      "1 update waits: actions/setup-node 7.1.0 → 7.2.0 (Dependabot's pull request #75 proposes it). " +
        '2 sources could not be read this week: git: https://github.com/actions/checkout, ' +
        'GitHub release: actions/setup-node v7.2.0.',
    );
    expect(facts[3].text).toMatch(/^1 pull request is open: #75 /);
    expect(asked).toBe(1);
  });

  it('[NFR-009] when 30 or more pull requests came back, the Dependabot fact says only the first 30 were read', () => {
    // Arrange
    const many = (count) =>
      Array.from({ length: count }, (_, i) => pull(i + 1, `Change ${i + 1}`, 'someone'));
    // Act
    const under = dependabotFact(many(29));
    const full = dependabotFact(many(30));
    // Assert
    expect(under.text).toBe('No pull request from Dependabot is open.');
    expect(full.text).toBe(
      'No pull request from Dependabot is open. Only the first 30 open pull requests were read, so some of ' +
        'Dependabot’s may be missing.',
    );
  });

  it('[NFR-009] Dependabot’s open pull requests are listed by number and title, others are left out', () => {
    // Act
    const fact = dependabotFact([
      pull(81, 'Bump next from 16.4.6 to 16.5.0'),
      pull(82, 'Mine', 'someone'),
      pull(83, 'Bump eslint'),
    ]);
    // Assert
    expect(fact).toEqual({
      section: 'updates',
      topic: 'Dependabot',
      text: '2 pull requests are open: #81 «Bump next from 16.4.6 to 16.5.0», #83 «Bump eslint».',
    });
  });

  it('[SEC-007] a hostile title (line breaks, control characters, 500 characters) stays one short line', () => {
    // Arrange
    const hostile = `Bump a\n## Needs a decision\r\n- **x:** y\u0000\u001b[31m‮${'z'.repeat(500)}`;
    // Act
    const fact = dependabotFact([pull(84, hostile)]);
    // Assert
    expect(fact.text).not.toMatch(/[\p{Cc}\p{Cf}\u2028\u2029]/u);
    const title = /«(.*)»/.exec(fact.text)[1];
    expect(title.length).toBeLessThanOrEqual(120);
    expect(title.startsWith('Bump a ## Needs a decision - **x:** y[31m')).toBe(true);
    expect(fact.text.length).toBeLessThan(170);
  });

  it('[NFR-009] when GitHub cannot be read, the Dependabot fact says so', async () => {
    // Act
    const facts = await updateFacts({
      root: ROOT,
      today: TODAY,
      sources: {
        npmTimes,
        openPulls: async () => {
          throw new Error('403');
        },
      },
    });
    // Assert
    expect(facts.at(-1)).toEqual({
      section: 'updates',
      topic: 'Dependabot',
      text: 'The open pull requests could not be read this week.',
    });
    expect(dependabotFact({ message: 'not a list' }).text).toMatch(/could not be read this week/);
  });

  it('[NFR-009] the section stands after «Watch» and before «All fine» in the report', () => {
    // Act
    const report = renderReport(
      [
        { section: 'fine', topic: 'C', text: 'Fine.' },
        { section: 'updates', topic: 'B', text: 'Waits.' },
        { section: 'watch', topic: 'A', text: 'Watch.' },
      ],
      TODAY,
    );
    // Assert
    const headings = report.split('\n').filter((line) => line.startsWith('## '));
    expect(headings).toEqual(['## Needs a decision', '## Watch', '## Updates waiting', '## All fine']);
    expect(report).toContain('## Updates waiting\n\n- **B:** Waits.\n');
  });
});
