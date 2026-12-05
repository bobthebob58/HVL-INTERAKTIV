/**
 * Tests of the edges of the build-history forms that real files showed (D-206): a quotation or code span that wraps
 * onto the next line, a pull request number after a comma or a bracket, a small step number followed by «review», a
 * decision credited to the owner without a possessive, the storage service S3 beside a colon or its providers, and an
 * allowance entry edited by hand.
 *
 * Spec: DOC-015, DOC-016
 */
import { describe, expect, it } from 'vitest';
import { historyIn } from '../lib/buildHistoryForms.mjs';
import { allowanceProblems } from '../lib/buildHistoryAllowance.mjs';

const words = (text, kind) => historyIn(text, kind).map((match) => `${match.form}:${match.text}`);

describe('[DOC-015] a quotation or code span that wraps onto the next line', () => {
  it.each([
    ['one "not\navailable" page. Session 4 added it.', 'document', ['session:Session 4']],
    [
      'the merges of `Claude\n<noreply@x>`. The others are merges of pull requests #8, #18 and #21.',
      'document',
      ['pull-request:pull requests #8', 'pull-request:#18', 'pull-request:#21'],
    ],
    ['/**\n * says "no\n * answers" (step 62, S5).\n */', 'comment', ['step:step 62', 'session:S5']],
    ['a «long\nquote» from Session 4 on', 'document', ['session:Session 4']],
  ])('[DOC-015] finds the history after the closing mark in %j', (text, kind, expected) => {
    expect(words(text, kind)).toEqual(expected);
  });

  it.each([
    ['a sample "Session 4" in quotes', 'document'],
    ['`--done-through=S1` and "S5 gate" are samples', 'document'],
    ['// e.g. "TODO(S4)" or `S5 gate`', 'comment'],
  ])('[DOC-015] where quotes are samples, still lets a quote closed on its line pass: %j', (text, kind) => {
    expect(historyIn(text, kind, { quotedSamples: true })).toEqual([]);
  });
});

describe('[DOC-015] a pull request number after punctuation', () => {
  it.each([
    ['The last pull request, #66, was merged.', ['pull-request:pull request, #66']],
    ['Merged in a pull request (#66).', ['pull-request:pull request (#66']],
    ['Two PRs, #67 and #68, merged.', ['pull-request:PRs, #67', 'pull-request:#68']],
  ])('[DOC-015] finds %j', (text, expected) => {
    expect(words(text, 'document')).toEqual(expected);
  });

  it('[DOC-015] a bare number after a comma is not a pull request', () => {
    expect(historyIn('Two pull requests, 4 files.', 'document')).toEqual([]);
  });
});

describe('[DOC-016] small step numbers and owner decisions', () => {
  it.each([
    ['// (D-107 amendment, step 5 review)', ['step:step 5']],
    ['// YouTube is never listed (owner decision, D-070).', ['owner:owner decision']],
    ['// two (owner decisions D-070, D-071)', ['owner:owner decisions']],
  ])('[DOC-016] finds %j', (text, expected) => {
    expect(words(text, 'comment')).toEqual(expected);
  });

  it('[DOC-016] a step of a described procedure still passes', () => {
    expect(historyIn('// step 4 validates the nonce; step 2 of 3', 'comment')).toEqual([]);
  });
});

describe('[DOC-016] the storage service S3', () => {
  it.each([
    ['# S3: the moto server emulates the S3 API in one container', 'comment'],
    ['// Writes go to MinIO or AWS (S3).', 'comment'],
    ['## S3: object storage\n\nThe bucket is made at start.', 'document'],
  ])('[DOC-016] lets %j pass', (text, kind) => {
    expect(historyIn(text, kind)).toEqual([]);
  });

  it('[DOC-016] the third session beside its marks still counts', () => {
    expect(words('// Kept for the evaluator (S3); S3 step 2 wrote it.', 'comment')).toEqual([
      'session:S3',
      'session:S3',
      'step:step 2',
    ]);
  });
});

describe('[DOC-016] an allowance entry edited by hand', () => {
  const options = { cleanFiles: [], exists: () => true };

  it.each([[null], [{}], [{ step: 0 }], [{ step: '2' }], [{ step: 1.5 }]])(
    '[DOC-016] %j is reported, not a crash',
    (record) => {
      // Act
      const problems = allowanceProblems(new Map(), { 'a.ts': record }, options);
      // Assert
      expect(problems.map((problem) => problem.message)).toContainEqual(
        expect.stringMatching(/whole numbers above 0/),
      );
    },
  );

  it('[DOC-016] a good entry is still compared as before', () => {
    const problems = allowanceProblems(new Map([['a.ts', { step: 2 }]]), { 'a.ts': { step: 2 } }, options);
    expect(problems).toEqual([]);
  });
});
