/**
 * Tests of the build history a Markdown document can carry besides session labels and numbered steps (D-206): a date
 * that says when something was decided, written or checked, a count of the build's steps, a bare pull request number
 * and a link to one of this repository's pull requests. Beside them, what passes: a date the reader needs, the steps
 * of a named procedure, a colour, a heading anchor, another project's pull request and a link to a GitHub Actions run.
 *
 * Spec: DOC-015
 */
import { execFileSync } from 'node:child_process';
import { afterAll, describe, expect, it } from 'vitest';
import { historyIn } from '../lib/buildHistoryForms.mjs';
import { checkHistory, makeHistoryRepo } from './buildHistoryRepo.mjs';
import { removeTempRepos } from './tempRepo.mjs';

afterAll(removeTempRepos);

const words = (text, options) => historyIn(text, 'document', options).map((m) => `${m.form}:${m.text}`);
const OWN = { repository: 'demo' };
const PULL = 'https://github.com/acme/demo/pull/70';

const CAUGHT = [
  ['> **Status (2026-12-02):** a security review followed.', ['date:2026-12-02']],
  ['| **Written** | 2026-11-05, by reading the repository |', ['date:2026-11-05']],
  ['The audit exception was checked 2026-11-29.', ['date:2026-11-29']],
  ['Its repairs took 39 steps, and all 85 steps are on `main`.', ['step:39 steps', 'step:85 steps']],
  ['36 steps of improvements came after.', ['step:36 steps']],
  ['All are on `main` (#67 and #68, and #69).', ['pull-request:#67', 'pull-request:#68', 'pull-request:#69']],
  ['On #18, run 42166052880 passed.', ['pull-request:#18']],
  [`See ${PULL} for the change.`, [`pull-request:${PULL}`]],
  ['Milestones 1–5 passed their gates.', ['session:Milestones 1–5']],
];

const PASSING = [
  "- **2027-01-31**: the exceptions for `cross-spawn`'s two advisories end (D-178, R-11). Before then, renew them.",
  '- **2027-03-27**: the `image-size` exceptions (D-030, R-08; renewed under D-148) end, during your term.',
  '| **The Lumi path** before 2027-03-27 (D-112) | [lumi-path.md](lumi-path.md) |',
  'test-environment.md §4 proposes 2027-03-27 at the latest.',
  'Bring the list to the meeting on 2026-12-09.',
  'The test install runs until 2027-03-27; mind the 2027-01-31 deadline.',
  'Two automated checks followed: the local gate\n(144 steps in the last milestone) and GitHub CI.',
  'The launch has 12 steps.',
  'The colour is #004357; see [§5.2](#52-the-targeted-check) below.\n\n## 5.2 The targeted check',
  'The run is https://github.com/acme/demo/actions/runs/42166052880.',
  'The fix is https://github.com/h5p/h5p-php-library/pull/123, and the interface came in (#4600).',
  'See issue #12 for the upstream report.',
  'An upstream commit (2026-03-11) added the files.',
];

describe('[DOC-015] build history in a document beyond labels and numbered steps', () => {
  it.each(CAUGHT)('[DOC-015] finds %j', (text, expected) => {
    expect(words(text, OWN)).toEqual(expected);
  });

  it.each(PASSING)('[DOC-015] lets %j pass', (text) => {
    expect(words(text, OWN)).toEqual([]);
  });

  it('[DOC-015] without a known repository, a link to a pull request is not counted', () => {
    expect(words(`See ${PULL}.`)).toEqual([]);
  });
});

describe('[DOC-015] the old status shape in an entry page', () => {
  it('[DOC-015] fails with its dates, step counts and pull requests, the repository read from git', () => {
    // Arrange
    const status = [
      '# Demo',
      '',
      '> **Status (2026-12-02):** a security review followed; its repairs took 39 steps (2026-11-20 to',
      '> 2026-11-28), and 36 steps of improvements came after. All are on `main` (#67 and #68 of 2026-12-03,',
      `> and #69 of 2026-12-04; ${PULL}).`,
      '',
    ].join('\n');
    const root = makeHistoryRepo({ 'README.md': status });
    execFileSync('git', ['init', '-q', root]);
    execFileSync('git', ['-C', root, 'remote', 'add', 'origin', 'https://github.com/acme/demo.git']);
    // Act
    const found = checkHistory(root);
    // Assert
    expect(found).toEqual([
      expect.stringMatching(/^README\.md:3 has 2 build step numbers/),
      expect.stringMatching(/^README\.md:4 has 4 pull request numbers/),
      expect.stringMatching(/^README\.md:3 has 5 dates of when something was decided, written or checked/),
    ]);
  });
});
