/**
 * Tests of how the pull-request form tells another project's numbers from this project's (D-206): a tool this
 * project uses (Playwright, Node, Prisma, Express) named before a pull request, or a cited project followed by a word
 * of this project's topic, leaves the pull request this project's; every number of a list after an issue or another
 * project's name belongs to it; and Dependabot's pull request in a table row whose first cell names an H5P
 * repository is that repository's.
 *
 * Spec: DOC-015, DOC-016
 */
import { describe, expect, it } from 'vitest';
import { historyIn } from '../lib/buildHistoryForms.mjs';

const pullRequests = (text) =>
  historyIn(text, 'document')
    .filter((match) => match.form === 'pull-request')
    .map((match) => match.text);

// WHY: a copy of the editor row of the seed packages' reference page, kept as text so its rewording changes nothing.
const EDITOR_ROW =
  '| **Editor 1.28** (h5p-editor-php-library) | **No 1.28 release tag exists.** | Lumi master pins editor ' +
  '`ab2daa18bd61b19e7f8729e22eec88f3b637a868`, an untagged `master` merge commit (2026-03-11, dependabot PR #343). |';

describe('[DOC-016] a tool this project uses is not another project', () => {
  it.each([
    ['The Playwright PR #33 updated the browser.', ['PR #33']],
    ['Node 24 PR #52 moved the image.', ['PR #52']],
    ['The Prisma migration PR #30 added the column.', ['PR #30']],
    ['The H5P texts PR #73 added Nynorsk; the Lumi fix PR #74 followed.', ['PR #73', 'PR #74']],
    ['the Express PR #80 and Playwright #81', ['PR #80', '#81']],
    ["the H5P team's dependabot PR #343", ['PR #343']],
  ])('[DOC-016] counts this project’s pull request in %j', (text, expected) => {
    expect(pullRequests(text)).toEqual(expected);
  });

  it.each([
    "H5P's Dependabot PR #343 and the Lumi team's PR #3501",
    'Lumi PR #4123, ltijs PR #212, h5p-php-library PR #200 and h5p-editor-php-library PR #12',
    'upstream dependabot PR #343 and lumieducation/h5p-nodejs-library dependabot PR #4200',
    "The ltijs repository's pull request #200 adds it.",
  ])('[DOC-016] still lets another project’s pull request in %j pass', (text) => {
    expect(pullRequests(text)).toEqual([]);
  });
});

describe('[DOC-016] every number of a list belongs to what names its first', () => {
  it.each([
    'Upstream H5P issue #12 and #13.',
    'See issue #12, #13 or #14 upstream.',
    'Lumi #401 and #402 changed the same.',
  ])('[DOC-016] lets %j pass', (text) => {
    expect(pullRequests(text)).toEqual([]);
  });

  it('[DOC-016] a list of this project’s numbers still counts whole', () => {
    expect(pullRequests('All are on `main` (#67 and #68, and #69).')).toEqual(['#67', '#68', '#69']);
  });
});

describe('[DOC-016] Dependabot in a table row about an H5P repository', () => {
  it('[DOC-016] lets the editor row of the seed packages page pass', () => {
    expect(pullRequests(EDITOR_ROW)).toEqual([]);
  });

  it.each([
    ['| `apps/server` | an untagged merge commit (2026-03-11, dependabot PR #343) |', ['PR #343']],
    ['| **Editor 1.28** (h5p-editor-php-library) | our pull request #12 pins it |', ['pull request #12']],
    ['a merge commit (2026-03-11, dependabot PR #343) of h5p-editor-php-library', ['PR #343']],
  ])('[DOC-016] still counts %j', (text, expected) => {
    expect(pullRequests(text)).toEqual(expected);
  });
});
