/**
 * Tests four sections of the monthly health report (D-187): the fixes merged, accessibility, the privacy risks and the
 * questions waiting on HVL, each built from fixture files with fixed dates.
 *
 * Spec: NFR-009
 */
import { describe, expect, it } from 'vitest';
import { accessibilitySection } from '../monthlyAccessibility.mjs';
import { mergedSection } from '../monthlyMerged.mjs';
import { questionSection, residualSection } from '../monthlyPapers.mjs';

const pull = (number, title, merged_at, ref = 'main') => ({ number, title, merged_at, base: { ref } });

describe('[NFR-009] the fixes merged in the month', () => {
  it('[NFR-009] lists the pull requests merged into main that month, by number and title', () => {
    // Arrange
    const pulls = [
      pull(63, 'Step 66: the weekly check', '2026-12-02T09:00:00Z'),
      pull(61, 'Step 65: a warmer look', '2026-11-30T23:59:59Z'),
      pull(60, 'Steps 63–64: archive and the admin page', '2026-11-01T00:00:00Z'),
      pull(59, 'Not merged', null),
      pull(58, 'Into another branch', '2026-11-15T10:00:00Z', 'release'),
      pull(57, 'October', '2026-10-31T23:59:59Z'),
    ];
    // Act
    const section = mergedSection(pulls, '2026-11');
    // Assert
    expect(section).toEqual({
      title: 'Fixes merged',
      lines: [
        '2 pull requests were merged into `main` in 2026-11 (dates in UTC).',
        '#61 Step 65: a warmer look',
        '#60 Steps 63–64: archive and the admin page',
      ],
    });
  });

  it('[NFR-009] reads the pages that `gh api --paginate --slurp` gives as one list', () => {
    // Act
    const section = mergedSection(
      [[pull(61, 'Step 65', '2026-11-30T12:00:00Z')], [pull(60, 'Steps 63–64', '2026-11-02T12:00:00Z')]],
      '2026-11',
    );
    // Assert
    expect(section.lines).toEqual([
      '2 pull requests were merged into `main` in 2026-11 (dates in UTC).',
      '#61 Step 65',
      '#60 Steps 63–64',
    ]);
  });

  it('[NFR-009] PRIVACY: a title that may hold personal data is left out, its number kept', () => {
    // Act
    const section = mergedSection(
      [pull(70, 'Sak T-3: svar til kari.nordmann@hvl.no', '2026-11-20T12:00:00Z')],
      '2026-11',
    );
    // Assert
    expect(section.lines).toEqual([
      '1 pull request was merged into `main` in 2026-11 (dates in UTC).',
      '#70 (title left out: it may hold personal data)',
    ]);
  });

  it('[NFR-009] a month without merges, or without the list, says so', () => {
    // Act and assert
    expect(mergedSection([], '2026-11').lines).toEqual([
      'No pull request was merged into `main` in 2026-11.',
    ]);
    expect(mergedSection(undefined, '2026-11').lines).toEqual([
      'Not given: the run passed no list of pull requests.',
    ]);
  });
});

describe('[NFR-009] accessibility in the month', () => {
  it('[NFR-009] gives the automated run and counts only dated manual result files', () => {
    // Arrange
    const run = {
      date: '2026-12-02',
      totals: { files: 26, failedFiles: 0, passed: 680, failed: 0, skipped: 0 },
    };
    // Act
    const none = accessibilitySection(run, ['README.md']);
    const two = accessibilitySection(run, [
      'README.md',
      '2026-11-20-v0.4.0-AT-1.md',
      '2026-12-01-abcd1234-KB.md',
    ]);
    // Assert
    expect(none.title).toBe('Accessibility');
    expect(none.lines).toEqual([
      'The automated suite last ran on 2026-12-02: 680 checks passed and 0 failed, in 26 files.',
      'No manual result file yet (docs/accessibility/results/): the manual run with screen readers is still to do.',
    ]);
    expect(two.lines[1]).toBe('2 manual result files; the newest is from 2026-12-01.');
  });
});

describe('[NFR-009] the privacy risks and the questions waiting on HVL', () => {
  it('[NFR-009] counts the DPIA residuals in §12 and names those added in the month', () => {
    // Arrange
    const dpia = [
      '## 11. Something else',
      '| R99 | not a residual row in §12 |',
      '## 12. Risks and residuals',
      '| # | Residual |',
      '|---|---|',
      '| R1 | **An old one.** text |',
      '| R2 | **Added in November** *(added 2026-11-28)*. text |',
      '| R3 | **Added in December** *(added 2026-12-01)*. text |',
      '## 13. Questions for the DPO',
    ].join('\n');
    // Act
    const section = residualSection(dpia, '2026-11');
    // Assert
    expect(section).toEqual({
      title: 'Privacy risks',
      lines: [
        'The DPIA lists 3 residual risks for the data protection officer (docs/privacy/DPIA-INPUT.md §12).',
        'Added in 2026-11: R2.',
      ],
    });
  });

  it('[NFR-009] lists the open questions under each one who answers, and skips the resolved ones', () => {
    // Arrange
    const progress = [
      '## Open questions and blockers',
      '| # | Question | Owner | Blocks |',
      '|---|---|---|---|',
      '| Q1 | ~~Confirm the licence~~ Resolved 2026-10-16 | Owner | — |',
      '| Q3 | Feide registration | HVL IT | S3 |',
      '| Q5 | Hosting | HVL IT | S6 |',
      '| Q6 | Legal basis | HVL DPO | S6 |',
      '| Q22 | Counts | HVL DPO, owner | S6 |',
      '| Q10 | Seed packages | Repository owner | S2 |',
      '| Q4 | Canvas key | TeCopp / HVL IT | S3 |',
      '## Risk register',
      '| Q9 | not in the table | Nobody | — |',
    ].join('\n');
    // Act
    const section = questionSection(progress);
    // Assert
    expect(section).toEqual({
      title: 'Waiting on HVL and others',
      lines: [
        '6 open questions in PROGRESS.md. By who answers (a question with two answerers is under both):',
        'HVL IT: Q3, Q4, Q5',
        'HVL DPO: Q6, Q22',
        'Owner: Q10, Q22',
        'TeCopp: Q4',
      ],
    });
  });
});
