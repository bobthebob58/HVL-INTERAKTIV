/**
 * Tests which newer tag of a GitHub action is a candidate for the monthly update (D-215): the newest plain tag in the
 * pinned line whose release is old enough, with the commit of exactly that tag; a moving, pre-release or four-part
 * tag never; a version whose two spellings name different commits never; and Dependabot's proposal only where the
 * release date is not known.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { actionCandidate } from '../updateCandidates.mjs';

const TODAY = '2026-12-11';
const RULES = { minimumAgeDays: 7, held: [] };
const at = (day) => `${day}T00:00:00.000Z`;

describe('[NFR-009] the candidate for one action pin', () => {
  const commit = (digit) => digit.repeat(40);
  const pin = { action: 'actions/setup-node', commit: commit('a'), version: '7.1.0' };
  const tags = new Map([
    ['v7', commit('f')],
    ['v7.1.0', commit('a')],
    ['v7.2.0', commit('b')],
    ['v7.3.0', commit('c')],
    ['v7.4.0-rc.1', commit('d')],
    ['v8.0.0', commit('e')],
  ]);

  it('[SEC-007] the newest release old enough in the pinned major version carries its tag’s commit', () => {
    // Act
    const record = actionCandidate(pin, {
      tags,
      published: new Map([
        ['v7.2.0', at('2026-11-01')],
        ['v7.3.0', at('2026-12-08')],
      ]),
      today: TODAY,
      rules: RULES,
    });
    // Assert
    expect(record).toEqual({
      name: 'actions/setup-node',
      kind: 'action',
      from: '7.1.0',
      to: '7.2.0',
      commit: commit('b'),
      ageDays: 40,
      tooYoung: [{ version: '7.3.0', ageDays: 3 }],
      major: '8.0.0',
    });
  });

  it('[SEC-007] a moving major tag and a pre-release tag are never candidates', () => {
    // Act
    const record = actionCandidate(pin, {
      tags: new Map([...tags].filter(([tag]) => ['v7', 'v7.1.0', 'v7.4.0-rc.1'].includes(tag))),
      published: new Map([['v7.4.0-rc.1', at('2026-01-01')]]),
      today: TODAY,
      rules: RULES,
    });
    // Assert
    expect(record).toBeUndefined();
  });
  it('[SEC-007] a tag with a fourth part names no version and is never a candidate', () => {
    // Act
    const record = actionCandidate(pin, {
      tags: new Map([
        ['v7.1.0', commit('a')],
        ['v7.2.0.1', commit('b')],
      ]),
      published: new Map([['v7.2.0.1', at('2026-01-01')]]),
      today: TODAY,
      rules: RULES,
    });
    // Assert
    expect(record).toBeUndefined();
  });

  it('[SEC-007] the commit is the one of the tag that was chosen and dated, as written', () => {
    // Act
    const record = actionCandidate(pin, {
      tags: new Map([
        ['v7.1.0', commit('a')],
        ['7.2.0', commit('b')],
        ['v7.2.0', commit('b')],
        ['7.3.0', commit('c')],
      ]),
      published: new Map([
        ['v7.2.0', at('2026-11-01')],
        ['7.3.0', at('2026-11-02')],
      ]),
      today: TODAY,
      rules: RULES,
    });
    // Assert
    expect(record).toMatchObject({ to: '7.3.0', commit: commit('c'), ageDays: 39 });
  });

  it('[SEC-007] a version whose two spellings point at different commits is never a candidate, and the record says so', () => {
    // Arrange
    const published = new Map([
      ['7.2.0', at('2026-11-01')],
      ['v7.2.0', at('2026-11-01')],
    ]);
    // Act
    const record = actionCandidate(pin, {
      tags: new Map([
        ['v7.1.0', commit('a')],
        ['7.2.0', commit('c')],
        ['v7.2.0', commit('b')],
      ]),
      published,
      today: TODAY,
      rules: RULES,
    });
    // Assert
    expect(record.to).toBeUndefined();
    expect(record.commit).toBeUndefined();
    expect(record.ambiguous).toEqual(['7.2.0']);
  });

  it('[SEC-007] Dependabot’s proposal counts only for a release whose date is not known', () => {
    // Arrange
    const context = { tags, today: TODAY, rules: RULES, proposals: new Map([['v7.3.0', 75]]) };
    // Act
    const undated = actionCandidate(pin, { ...context, published: new Map() });
    const young = actionCandidate(pin, { ...context, published: new Map([['v7.3.0', at('2026-12-08')]]) });
    // Assert
    expect(undated).toMatchObject({ to: '7.3.0', commit: commit('c'), ageDays: null, dependabotPull: 75 });
    expect(young.to).toBeUndefined();
    expect(young.dependabotPull).toBeUndefined();
  });
});
