/**
 * Tests of the comment-only proof tool's message when two code views differ: it shows where they first differ, with
 * a little context on both sides, so two long pieces that differ late, or differ only in a character that cannot be
 * seen, are told apart.
 *
 * Spec: DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { commentOnlyProblems } from '../commentOnly.mjs';
import { commit, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

/** The one problem a committed change from `before` to `after` in src/note.ts gives. */
function problemOf(before, after) {
  const { root } = repository();
  write(root, 'src/note.ts', before);
  const base = commit(root);
  write(root, 'src/note.ts', after);
  commit(root);
  const { problems } = commentOnlyProblems({ root, base });
  expect(problems).toHaveLength(1);
  return problems[0].problem;
}

describe('[DOC-016] the message of the comment-only proof tool', () => {
  it('[DOC-016] two long pieces that differ late are shown around the difference, not by their same start', () => {
    // Arrange
    const prose = 'the command line prints its report to the person who runs it, '.repeat(3);
    const before = `// eslint-disable-next-line no-console -- ${prose}once\nconsole.log(1);\n`;
    // Act
    const problem = problemOf(before, before.replace('once\n', 'twice\n'));
    // Assert
    expect(problem).toBe(
      'the code differs near line 1: «…to the person who runs it, once» became «…to the person who runs it, twice»',
    );
  });

  it('[DOC-016] a difference late in a piece that spans lines names the line where it is', () => {
    const before = 'export const T = `first line\nsecond line\nthird line`;\n';
    expect(problemOf(before, before.replace('third', 'fourth'))).toBe(
      'the code differs near line 3: «`first line\\nsecond line\\nthird line`» became ' +
        '«`first line\\nsecond line\\nfourth line`»',
    );
  });

  it.each([
    ['a composed and a decomposed letter', "'å'", "'å'", 'U+00E5 U+0027 became U+0061 U+030A U+0027'],
    ['a Latin and a Cyrillic letter', "'a'", "'а'", 'U+0061 U+0027 became U+0430 U+0027'],
    [
      'two letters outside the Basic Multilingual Plane',
      "'\u{1D400}'",
      "'\u{1D401}'",
      'U+1D400 U+0027 became U+1D401 U+0027',
    ],
  ])('[DOC-016] %s that look alike are told apart by their code points', (_, was, is, points) => {
    const before = `export const S = ${was};\n`;
    expect(problemOf(before, before.replace(was, is))).toBe(
      `the code differs near line 1: «${was}» became «${is}» (from the difference: ${points})`,
    );
  });

  it('[DOC-016] a character that cannot be seen is written out, so the two pieces do not look the same', () => {
    const before = "export const P = '10 %';\n";
    expect(problemOf(before, before.replace(' %', ' %'))).toBe(
      "the code differs near line 1: «'10 %'» became «'10\\u{a0}%'»",
    );
  });
});
