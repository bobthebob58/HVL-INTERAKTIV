/**
 * Tests the weekly facts as a whole (D-185): gathered from the repository with the sources passed in, rendered in
 * four sections in a fixed order, with no e-mail address, and a run that fails when a decision is due. The proof of
 * the pins as a whole is in ./weeklyPins.test.mjs.
 *
 * Spec: NFR-009
 */
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderReport } from '../factsReport.mjs';
import { collectWeeklyFacts, decisionsDue } from '../weeklyFacts.mjs';
import { runWeekly } from '../weeklyRun.mjs';
import { QUIET_DAY, quietRoot, quietSources, ROOT } from './quietSources.mjs';

const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const QUIET_ROOT = quietRoot();

describe('[NFR-009] the weekly facts as a whole', () => {
  it('[NFR-009] the report has its four sections in order, and an empty one says so', () => {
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
        '## Updates waiting',
        '',
        'Nothing.',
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
    const facts = await collectWeeklyFacts({ root: ROOT, today: QUIET_DAY, sources: quietSources });
    const report = renderReport(facts, QUIET_DAY);
    // Assert
    expect(new Set(facts.map((fact) => fact.topic))).toEqual(
      new Set([
        'Advisory exceptions',
        'Operations calendar',
        'Rules on main',
        'Upstream drafts',
        'Newer releases',
        'Pinned versions',
        'Tools only',
        'Code that runs',
        'Build steps and images',
        'Dependabot',
      ]),
    );
    expect(report).not.toMatch(EMAIL);
    expect(facts.find((fact) => fact.topic === 'Build steps and images').text).toBe('No update waits.');
    // WHY: on the quiet day a real yearly row names a year still to come, which is a decision (D-188).
    expect(facts.filter((fact) => fact.section === 'decide' && fact.topic !== 'Operations calendar')).toEqual(
      [],
    );
    expect(facts.filter((fact) => fact.topic === 'Pinned versions')).toEqual([
      expect.objectContaining({
        section: 'fine',
        text: expect.stringMatching(/^All 1\d\d pinned tags and commits /),
      }),
    ]);
  });

  it('[NFR-009] a source that fails is to watch, and a decision makes the run fail', async () => {
    // Arrange
    const sources = {
      ...quietSources,
      npmLatest: async () => {
        throw new Error('503');
      },
      mainRules: async () => [],
    };
    // Act
    const facts = await collectWeeklyFacts({ root: QUIET_ROOT, today: QUIET_DAY, sources });
    // Assert
    expect(facts).toContainEqual(expect.objectContaining({ section: 'watch', topic: 'Newer releases' }));
    expect(facts.filter((fact) => fact.section === 'decide').map((fact) => fact.topic)).toEqual(
      Array(4).fill('Rules on main'),
    );
    expect(decisionsDue(facts)).toBe(true);
  });

  it('[NFR-009] the run writes its two files and the summary, and its exit code says whether a decision is due', async () => {
    // Arrange
    const out = mkdtempSync(join(tmpdir(), 'factory-run-'));
    const summary = join(out, 'summary.md');
    writeFileSync(summary, 'before\n');
    // Act
    const due = await runWeekly({
      root: QUIET_ROOT,
      today: QUIET_DAY,
      sources: { ...quietSources, mainRules: async () => [] },
      out,
      summaryFile: summary,
    });
    const quiet = await runWeekly({ root: QUIET_ROOT, today: QUIET_DAY, sources: quietSources, out });
    // Assert
    expect(due.exitCode).toBe(1);
    expect(quiet.exitCode).toBe(0);
    const written = JSON.parse(readFileSync(join(out, 'facts.json'), 'utf8'));
    expect(written.date).toBe(QUIET_DAY);
    expect(readFileSync(join(out, 'facts.md'), 'utf8')).toBe(renderReport(written.facts, QUIET_DAY));
    expect(readFileSync(summary, 'utf8')).toBe(`before\n${due.report}`);
  });

  it('[NFR-009] at most eight sources are asked at once, across every kind', async () => {
    // Arrange
    let open = 0;
    let most = 0;
    const counted = (answer) => async () => {
      open += 1;
      most = Math.max(most, open);
      await new Promise((resolve) => setTimeout(resolve, 2));
      open -= 1;
      return answer;
    };
    const sources = {
      ...quietSources,
      gitTagCommits: counted(new Map()),
      gitHead: counted(undefined),
      commitExists: counted(true),
      npmLatest: counted('1.0.0'),
    };
    // Act
    await collectWeeklyFacts({ root: ROOT, today: QUIET_DAY, sources });
    // Assert
    expect(most).toBeLessThanOrEqual(8);
    expect(most).toBeGreaterThan(1);
  });
});
