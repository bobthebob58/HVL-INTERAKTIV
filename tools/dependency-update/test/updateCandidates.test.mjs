/**
 * Tests which newer release of an npm pin is a candidate for the monthly update (D-215): the newest plain release in
 * the pinned line that the registry still lists, no newer than a plain `latest` tag, at least the minimum age old,
 * and never for a held package. The actions' candidates are tested in ./actionCandidate.test.mjs.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { npmCandidate } from '../updateCandidates.mjs';

const TODAY = '2026-12-11';
const RULES = {
  minimumAgeDays: 7,
  held: [{ name: 'ltijs', kind: 'npm', decision: 'D-005', why: 'The LTI library.' }],
};
const at = (day) => `${day}T00:00:00.000Z`;

/** A registry answer that lists every version it has a time for, unless told otherwise. */
const answer = (latest, time, versions = Object.keys(time)) => ({ latest, time, versions });

describe('[NFR-009] the candidate for one npm pin', () => {
  it('[SEC-007] a release 7 days old is a candidate, one 6 days old is listed as too young', () => {
    // Act
    const record = npmCandidate(
      { name: 'next', version: '16.4.6' },
      answer('16.5.1', {
        '16.4.6': at('2026-10-01'),
        '16.5.0': at('2026-12-04'),
        '16.5.1': at('2026-12-05'),
      }),
      { today: TODAY, rules: RULES },
    );
    // Assert
    expect(record).toEqual({
      name: 'next',
      kind: 'npm',
      from: '16.4.6',
      to: '16.5.0',
      ageDays: 7,
      tooYoung: [{ version: '16.5.1', ageDays: 6 }],
    });
  });

  it('[SEC-007] a major version is never a candidate; the newest one is named for information only', () => {
    // Act
    const record = npmCandidate(
      { name: 'eslint', version: '10.15.0' },
      answer('11.1.0', {
        '10.15.0': at('2026-01-01'),
        '11.0.0': at('2026-03-01'),
        '11.1.0': at('2026-04-01'),
      }),
      { today: TODAY, rules: RULES },
    );
    // Assert
    expect(record.to).toBeUndefined();
    expect(record.major).toBe('11.1.0');
    expect(record.tooYoung).toEqual([]);
  });

  it('[SEC-007] a pre-release, a version the registry no longer lists and one above `latest` are never candidates', () => {
    // Arrange
    const time = {
      '2.0.0': at('2026-01-01'),
      '2.1.0': at('2026-02-01'),
      '2.2.0-beta.1': at('2026-03-01'),
      '2.3.0': at('2026-04-01'),
      '2.4.0': at('2026-05-01'),
    };
    // Act: 2.3.0 was unpublished (its time stays), 2.4.0 is above `latest`
    const record = npmCandidate(
      { name: 'alpha', version: '2.0.0' },
      answer('2.1.0', time, ['2.0.0', '2.1.0', '2.2.0-beta.1', '2.4.0']),
      { today: TODAY, rules: RULES },
    );
    // Assert
    expect(record.to).toBe('2.1.0');
    expect(record.tooYoung).toEqual([]);
    expect(
      npmCandidate(
        { name: 'alpha', version: '2.1.0' },
        answer('2.1.0', time, ['2.1.0', '2.2.0-beta.1', '2.4.0']),
        {
          today: TODAY,
          rules: RULES,
        },
      ),
    ).toBeUndefined();
  });

  it('[SEC-007] a held package is never a candidate, even when a newer release exists', () => {
    // Act
    const record = npmCandidate(
      { name: 'ltijs', version: '7.0.7' },
      answer('7.1.0', { '7.0.7': at('2026-01-01'), '7.1.0': at('2026-06-01') }),
      { today: TODAY, rules: RULES },
    );
    // Assert
    expect(record).toEqual({
      name: 'ltijs',
      kind: 'npm',
      from: '7.0.7',
      held: { decision: 'D-005', why: 'The LTI library.' },
      newest: '7.1.0',
    });
  });

  it('[NFR-009] nothing is returned when no newer release exists; a release without a date is too young', () => {
    // Arrange
    const options = { today: TODAY, rules: RULES };
    // Act
    const none = npmCandidate(
      { name: 'a', version: '1.0.0' },
      answer('1.0.0', { '1.0.0': at('2026-01-01') }),
      options,
    );
    const undated = npmCandidate(
      { name: 'a', version: '1.0.0' },
      answer('1.0.1', {}, ['1.0.0', '1.0.1']),
      options,
    );
    // Assert
    expect(none).toBeUndefined();
    expect(undated.to).toBeUndefined();
    expect(undated.tooYoung).toEqual([{ version: '1.0.1', ageDays: null }]);
  });

  it('[SEC-007] only a plain version from the registry counts: `v1.2.0` and `1.02.0` are never candidates', () => {
    // Act
    const record = npmCandidate(
      { name: 'a', version: '1.1.0' },
      answer('1.2.0', {
        '1.1.0': at('2026-01-01'),
        'v1.2.0': at('2026-02-01'),
        '1.02.0': at('2026-02-01'),
        '1.1.1': at('2026-03-01'),
        '1.2.0': at('2026-12-10'),
      }),
      { today: TODAY, rules: RULES },
    );
    // Assert
    expect(record.to).toBe('1.1.1');
    expect(record.tooYoung).toEqual([{ version: '1.2.0', ageDays: 1 }]);
  });

  it('[SEC-007] the parts are compared as numbers: 3.2.9 to 3.2.10 is a candidate', () => {
    // Act
    const record = npmCandidate(
      { name: 'a', version: '3.2.9' },
      answer('3.2.10', { '3.2.9': at('2026-01-01'), '3.2.10': at('2026-02-01') }),
      { today: TODAY, rules: RULES },
    );
    // Assert
    expect(record.to).toBe('3.2.10');
  });

  it('[SEC-007] a minor step before version 1 (0.28.20 to 0.29.0) is listed with the major versions', () => {
    // Act
    const record = npmCandidate(
      { name: 'a', version: '0.28.20' },
      answer('0.29.0', {
        '0.28.20': at('2026-01-01'),
        '0.28.21': at('2026-02-01'),
        '0.29.0': at('2026-03-01'),
      }),
      { today: TODAY, rules: RULES },
    );
    // Assert
    expect(record.to).toBe('0.28.21');
    expect(record.major).toBe('0.29.0');
    expect(record.tooYoung).toEqual([]);
  });

  it.each(['1.0.1-beta.1', 'next'])(
    '[SEC-007] a `latest` tag that is not a plain version (%s) is read as no `latest`: nothing is taken',
    (latest) => {
      // Act
      const record = npmCandidate(
        { name: 'a', version: '1.0.0' },
        answer(latest, { '1.0.0': at('2026-01-01'), '1.0.1': at('2026-02-01'), '1.0.2': at('2026-03-01') }),
        { today: TODAY, rules: RULES },
      );
      // Assert
      expect(record).toBeUndefined();
    },
  );
});
