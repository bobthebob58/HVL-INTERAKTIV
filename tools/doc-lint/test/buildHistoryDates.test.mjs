/**
 * Tests of the dates in a code comment that the buildHistory check counts (D-206): a date that says when something
 * was decided, written or checked counts; a date the code needs, an example, an upstream release, a timestamp and a
 * year before the project began pass.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { datesIn } from '../lib/buildHistoryDates.mjs';

const dates = (text) => datesIn(text).map((match) => match.text);

const CAUGHT = [
  ['// D-110 amendment of 2026-11-05', ['2026-11-05']],
  ['// kept (2026-11-29)', ['2026-11-29']],
  ['// verified 2026-10-16', ['2026-10-16']],
  ['// as of 2026-12-02, the hub answers 202', ['2026-12-02']],
  ['// one rule (D-160, 2026-11-29)', ['2026-11-29']],
  ['// decided 2026-12-01', ['2026-12-01']],
  ['/**\n * Why: D-104 amendment of\n *      2026-11-04 (review).\n */', ['2026-11-04']],
  ['// decided 2026-11-29, verified 2026-12-01', ['2026-11-29', '2026-12-01']],
  ['// amended 2026-11-05 and 2026-11-29', ['2026-11-05', '2026-11-29']],
  ['// expires 2027-01-31, written 2026-11-29', ['2026-11-29']],
];

const PASSING = [
  '// the token expires 2027-01-31, accepted until 2027-03-27; the exception ends 2027-01-31',
  '// deadline 2027-01-31; end date 2027-02-28',
  '// a date in the format YYYY-MM-DD, e.g. 2026-01-01; Date accepts 2027-02-30 and moves it to March',
  '// h5p-server 10.0.4 was released 2026-09-01',
  '// 2026-11-29 12:00 UTC is the cut-off, and so is 2026-11-29T12:00',
  '// a timestamp such as 2026-01-01T00:00, 2026-01-02 or 2026-01-03',
  '// valid until 2027-01-31, 2027-02-28 and 2027-03-31',
  '// on the quiet day (2000-01-01) a real row is written; the old format (2025-06-30) stays readable',
];

describe('[DOC-016] dates in a code comment', () => {
  it.each(CAUGHT)('[DOC-016] finds the dates in %j', (text, found) => {
    expect(dates(text)).toEqual(found);
  });

  it.each(PASSING)('[DOC-016] lets %j pass', (text) => {
    expect(dates(text)).toEqual([]);
  });

  it('[DOC-016] a date gives its offset in the comment', () => {
    expect(datesIn('// kept (2026-11-29)')).toEqual([{ index: 9, text: '2026-11-29' }]);
  });
});
