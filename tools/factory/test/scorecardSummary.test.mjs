/**
 * Tests the Scorecard score's summary (D-188): the overall score and each check's score from Scorecard's result,
 * as lines for the run's log and summary and one notice; and a result that cannot be read says so.
 *
 * Spec: NFR-009
 */
import { describe, expect, it } from 'vitest';
import { scorecardSummary } from '../scorecardSummary.mjs';

const RESULT = {
  date: '2026-12-07T05:20:11Z',
  scorecard: { version: 'v5.1.1' },
  score: 7.4,
  checks: [
    { name: 'Token-Permissions', score: 10, reason: 'ignored' },
    { name: 'Branch-Protection', score: 3, reason: 'ignored' },
    { name: 'Fuzzing', score: 0 },
    { name: 'Signed-Releases', score: -1 },
  ],
};

describe('[NFR-009] the Scorecard score is printed', () => {
  it('[NFR-009] the overall score and each check’s score, lowest first, and one notice', () => {
    // Act
    const summary = scorecardSummary(JSON.stringify(RESULT));
    // Assert
    expect(summary.read).toBe(true);
    expect(summary.lines).toEqual([
      '## OpenSSF Scorecard: 7.4 of 10',
      '',
      'Scored 2026-12-07 with Scorecard v5.1.1. Each check is scored 0 to 10.',
      '',
      '- Fuzzing: 0',
      '- Branch-Protection: 3',
      '- Token-Permissions: 10',
      '- Signed-Releases: not scored',
    ]);
    expect(summary.notice).toBe(
      '::notice title=OpenSSF Scorecard::7.4 of 10. Lowest: Fuzzing 0, Branch-Protection 3, Token-Permissions 10.',
    );
  });

  it.each([['not json'], ['{}'], ['{"score":"high","checks":[]}'], ['{"score":7,"checks":"none"}'], ['']])(
    '[NFR-009] a result that cannot be read (%s) says so, and prints no score',
    (text) => {
      // Act
      const summary = scorecardSummary(text);
      // Assert
      expect(summary.read).toBe(false);
      expect(summary.lines).toEqual(['## OpenSSF Scorecard', '', 'The result could not be read this week.']);
      expect(summary.notice).toBe(
        '::notice title=OpenSSF Scorecard::The result could not be read this week.',
      );
    },
  );

  it('[NFR-009] SECURITY: only plain check names and numbers are printed, never text from the result', () => {
    // Arrange
    const checks = [
      { name: 'Fine-Check', score: 5 },
      { name: '::error::x\n[link](https://evil.example)', score: 1 },
      { name: 'Odd-Score', score: '<b>9</b>' },
      { name: 'Too-High', score: 99 },
    ];
    const many = Array.from({ length: 60 }, (_, i) => ({
      name: `Extra-${String.fromCharCode(65 + (i % 26))}`,
      score: 10,
    }));
    // Act
    const summary = scorecardSummary(
      JSON.stringify({ ...RESULT, date: '<script>', scorecard: { version: '`x`' }, score: 5.25, checks }),
    );
    const text = [...summary.lines, summary.notice].join('\n');
    // Assert
    expect(text).not.toMatch(/evil|error|<|`|\[link\]/);
    expect(summary.lines[0]).toBe('## OpenSSF Scorecard: 5.3 of 10');
    expect(summary.lines[2]).toBe('Each check is scored 0 to 10.');
    expect(summary.lines).toContain('- Fine-Check: 5');
    expect(summary.lines).toContain('- Odd-Score: not scored');
    expect(summary.lines).toContain('- Too-High: not scored');
    const long = scorecardSummary(JSON.stringify({ ...RESULT, checks: many })).lines;
    expect(long.filter((line) => line.startsWith('- '))).toHaveLength(40);
  });
});
