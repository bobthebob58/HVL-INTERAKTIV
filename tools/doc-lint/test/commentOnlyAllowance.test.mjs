/**
 * Tests of the build-history allowance list in the comment-only proof tool: the list may only shrink, so the proof
 * reads it at the base and in the last commit and fails when a count rose, or a file or form appeared, and when either
 * side is not valid JSON. `--allow` cannot let a rise through.
 *
 * Spec: DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { commentOnlyProblems, main } from '../commentOnly.mjs';
import { ALLOWANCE, commit, git, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const LIST = { 'src/a.ts': { date: 2, step: 1 }, 'src/b.ts': { session: 3 } };
const json = (list) => `${JSON.stringify(list, null, 2)}\n`;

/** The result of a change from LIST, or the base text given, to the text `after` (null deletes the list). */
function changedList(after, { before = json(LIST), allowedData = [] } = {}) {
  const { root } = repository();
  write(root, ALLOWANCE, before);
  const base = commit(root);
  if (after === null) git(root, 'rm', '--quiet', ALLOWANCE);
  else write(root, ALLOWANCE, after);
  commit(root);
  return { root, base, result: commentOnlyProblems({ root, base, allowedData }) };
}

describe('[DOC-016] the allowance list may only shrink', () => {
  it('[DOC-016] a lowered count, a dropped form or file, and a deleted list pass, and the list is named', () => {
    // Act
    const lowered = changedList(json({ 'src/a.ts': { date: 1 } }));
    const deleted = changedList(null);
    const lines = [];
    main(['--base', lowered.base], lowered.root, (line) => lines.push(line));
    // Assert
    expect(lowered.result.problems).toEqual([]);
    expect(deleted.result.problems).toEqual([]);
    expect(lines[0]).toBe(`  the allowance list only shrank: ${ALLOWANCE}`);
  });

  it('[DOC-016] a count that rose, a new form and a new file fail, each named', () => {
    // Arrange
    const raised = {
      'src/a.ts': { date: 3, step: 1, owner: 1 },
      'src/b.ts': { session: 3 },
      'src/c.ts': { date: 1 },
    };
    // Act
    const { problems } = changedList(json(raised)).result;
    // Assert
    expect(problems).toEqual([
      {
        file: ALLOWANCE,
        problem:
          'the list may only shrink, but src/a.ts date rose from 2 to 3, src/a.ts owner appeared, src/c.ts ' +
          'appeared: not proven to be comments only',
      },
    ]);
  });

  it('[DOC-016] --allow does not let a rise through', () => {
    const { problems } = changedList(json({ ...LIST, 'src/c.ts': { date: 1 } }), {
      allowedData: [ALLOWANCE],
    }).result;
    expect(problems).toEqual([
      {
        file: ALLOWANCE,
        problem: 'the list may only shrink, but src/c.ts appeared: not proven to be comments only',
      },
    ]);
  });

  it('[DOC-016] a list that is not valid JSON on either side fails with one line', () => {
    // Act
    const broken = changedList('{ "src/a.ts": { "date": 1 }\n').result.problems;
    const brokenBase = changedList(json({}), { before: '{ oops\n' }).result.problems;
    // Assert
    expect(broken).toEqual([
      { file: ALLOWANCE, problem: 'not valid JSON in the last commit: not proven to be comments only' },
    ]);
    expect(brokenBase).toEqual([
      { file: ALLOWANCE, problem: 'not valid JSON at the base: not proven to be comments only' },
    ]);
  });
});
