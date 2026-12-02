/**
 * Tests the weekly facts as a whole (D-185): gathered from the repository with the sources passed in, rendered in
 * three sections in a fixed order, with no e-mail address, and a run that fails when a decision is due.
 *
 * Spec: NFR-009
 */
import { describe, expect, it } from 'vitest';
import { renderReport } from '../factsReport.mjs';
import { collectWeeklyFacts, decisionsDue } from '../weeklyFacts.mjs';

const ROOT = new URL('../../../', import.meta.url);
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;

/** Sources that answer as if nothing upstream had changed, and `main`'s rules as read on 2026-12-02. */
const quietSources = {
  npmLatest: async (name) => ({ '@lumieducation/h5p-server': '10.0.4', ltijs: '7.0.7' })[name],
  gitTags: async () => [],
  gitHead: async () => undefined,
  mainRules: async () => [
    { type: 'deletion' },
    { type: 'non_fast_forward' },
    { type: 'required_status_checks', parameters: { required_status_checks: [{ context: 'Session gate' }] } },
    { type: 'pull_request', parameters: {} },
  ],
};

describe('[NFR-009] the weekly facts as a whole', () => {
  it('[NFR-009] the report has its three sections in order, and an empty one says so', () => {
    // Act
    const report = renderReport(
      [
        { section: 'fine', topic: 'B', text: 'Fine thing.' },
        { section: 'watch', topic: 'A', text: 'Watch thing.' },
      ],
      '2026-12-07',
    );
    // Assert
    expect(report).toBe(
      [
        '# Weekly facts, 2026-12-07',
        '',
        '## Needs a decision',
        '',
        'Nothing.',
        '',
        '## Watch',
        '',
        '- **A:** Watch thing.',
        '',
        '## All fine',
        '',
        '- **B:** Fine thing.',
        '',
      ].join('\n'),
    );
  });

  it('[NFR-009] gathered from the repository, every topic is present and no e-mail address is written', async () => {
    // Act
    const facts = await collectWeeklyFacts({ root: ROOT, today: '2026-12-02', sources: quietSources });
    const report = renderReport(facts, '2026-12-02');
    // Assert
    expect(new Set(facts.map((fact) => fact.topic))).toEqual(
      new Set([
        'Advisory exceptions',
        'Operations calendar',
        'Rules on main',
        'Upstream drafts',
        'Newer releases',
      ]),
    );
    expect(report).not.toMatch(EMAIL);
    expect(decisionsDue(facts)).toBe(false);
  });

  it('[NFR-009] a source that fails is to watch, and a decision makes the run fail', async () => {
    // Arrange
    const failing = {
      ...quietSources,
      mainRules: async () => {
        throw new Error('403');
      },
    };
    // Act
    const facts = await collectWeeklyFacts({ root: ROOT, today: '2027-01-15', sources: failing });
    // Assert
    expect(facts).toContainEqual(expect.objectContaining({ section: 'watch', topic: 'Rules on main' }));
    expect(facts).toContainEqual(
      expect.objectContaining({ section: 'decide', topic: 'Advisory exceptions' }),
    );
    expect(decisionsDue(facts)).toBe(true);
  });
});
