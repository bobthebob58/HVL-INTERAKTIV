/**
 * Tests of the dates in a code comment or a document that the buildHistory check counts (D-206): a date that says
 * when something was decided, written or checked counts, and so do a document's own version-and-date line, a date
 * with a clock time in prose and «copied from … on» a date, a version line in emphasis that closes after its full stop
 * included; a date the code needs, an example, a deadline after «at the latest», an upstream release, a timestamp and
 * a year before the project began pass. A version line passes when a word stands between the version and the date (a
 * review date, an end date or a release) or a sentence follows the date.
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
  ['// Checked by hand 2026-11-05 against Canvas.', ['2026-11-05']],
  ['// Like D-153 of 2026-11-05, this keeps the route.', ['2026-11-05']],
  ['// updated 2026-11-06 at commit `8d4eaf0`', ['2026-11-06']],
  ['// the image-size exceptions (renewed on 2026-11-27, D-148)', ['2026-11-27']],
  ["/** Why: D-106's amendment of 2026-11-04 ends every insight period at midnight */", ['2026-11-04']],
  ['| **Checked** | 2026-11-05: npm `latest` is 10.0.4; `master` at 493cd3e (2026-10-13) |', ['2026-11-05']],
  ["// the owner's merges (`git log --format='%an'` at `43c6673`, 2026-11-06)", ['2026-11-06']],
  ['# Copied from docs/reference/proposals/phases.yaml on 2026-10-28 (S5, D-082)', ['2026-10-28']],
  ['Copied from the release notes on 2026-11-05.', ['2026-11-05']],
  ['# Copied from the meeting notes on 2026-11-05', ['2026-11-05']],
  ['**Version 1.2** · 2026-11-05', ['2026-11-05']],
  ['Version 1.2 (2026-11-05)', ['2026-11-05']],
  ['Version 0.3, 2026-11-05', ['2026-11-05']],
  ['| **Version** | 0.3, 2026-11-05 |', ['2026-11-05']],
  ['**Version 1.2** · 2026-11-05 · Draft', ['2026-11-05']],
  ['The run finished 2026-11-06 06:45:23 UTC.', ['2026-11-06']],
  ['// verified 2026-11-29 14:05', ['2026-11-29']],
  ['Latest check 2026-11-29: green.', ['2026-11-29']],
  ['// compared with the latest on 2026-11-29', ['2026-11-29']],
  ['// We looked at the latest on 2026-11-29 and nothing had changed.', ['2026-11-29']],
  ['_Version 1.2, 2026-11-20._', ['2026-11-20']],
  ['*Version 1.2, 2026-11-20.*', ['2026-11-20']],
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
  '// see the 2027-01-01 deadline',
  '// The 2027-03-27 end date comes from the audit exceptions.',
  '// Remove this shim on 2027-06-01 when Node 26 is LTS.',
  '// Cutoff: 2027-01-31.',
  '// The academic year starts 2027-08-01.',
  '// The test pins the clock to 2026-12-24 so the period ends on a Thursday.',
  '// renew it by 2027-01-31, like 2027-03-27 before it',
  '// the upstream commit of 2026-03-11, before the build began in October 2026',
  '// Lumi master (493cd3e, 2026-10-13) already defaults to Core 1.28',
  '// H5P.InteractiveVideo **1.28.37** (2026-10-02) is the one we pin',
  '// set the end date no later than 2027-03-27',
  '// the image-size exceptions (2027-03-27) and the advisory exceptions',
  '// - **2027-01-31**: the exceptions for two advisories end (D-178). Before then, renew them.',
  '// the exception is valid from 2027-01-01 to 2027-03-31; the next one from 2027-04-01–2027-06-30',
  '// Valid from 2027-01-01; the H5P WordPress plugin (master 0583b6f, 2026-10-20) pins the editor',
  '// **1.27.27** (64640e64fa, 2026-10-01, coreApi 1.28); Core `master` 1e21b7a (2026-10-20)',
  '// renew it 2027-03-27 at the latest',
  '// the exception holds 2027-03-27 at the latest',
  'HVL must answer at the latest 2027-01-15.',
  '// renew it at the latest 2027-03-27, and the exception with it',
  '**Version 1.2** · next review 2027-06-01',
  'Version 1.2 · valid until 2027-06-01',
  'Version 1.2 · 2027-06-01 is the deadline for the review',
  '| Version | 24.22.3, released 2026-11-20 |',
  '// version 2.18.2 (2026-11-05) fixes the cleaner',
  '- the player at version 1.28.37 (2026-10-02) and the editor',
  '// the timestamp 2026-11-29T12:00 is data',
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
