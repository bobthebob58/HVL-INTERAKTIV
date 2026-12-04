/**
 * Tests of `--allow` in the comment-only proof tool: the spellings a person types (`./path`, a folder with a closing
 * slash) are understood, a value that matches no changed file is named in the output, and an allowed folder never
 * skips the comparison of a file the proof can read.
 *
 * Spec: DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { main } from '../commentOnly.mjs';
import { CODE, commit, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

/** Runs the command and gives its exit code and the lines it printed. */
function run(root, ...args) {
  const lines = [];
  const code = main(args, root, (line) => lines.push(line));
  return { code, lines };
}

/** A repository with two data files changed and committed since the base. */
function dataChanged() {
  const { root, base } = repository();
  write(root, 'data/extra.json', '{ "more": true }\n');
  write(root, 'data/added.json', '{}\n');
  commit(root);
  return { root, base };
}

describe('[DOC-016] --allow in the comment-only proof tool', () => {
  it('[DOC-016] a leading ./ is dropped, so the path a shell completes is allowed', () => {
    const { root, base } = dataChanged();
    expect(run(root, '--base', base, '--allow', './data/extra.json', '--allow=./data/added.json')).toEqual({
      code: 0,
      lines: [
        '  allowed without comparing: data/added.json, data/extra.json',
        '✓ comment-only: 0 source files compared, 0 documents changed',
      ],
    });
  });

  it('[DOC-016] a value that ends in / allows every changed file under that folder', () => {
    const { root, base } = dataChanged();
    expect(run(root, '--base', base, '--allow', 'data/').code).toBe(0);
  });

  it('[DOC-016] a value that matches no changed file is named, so a folder without its slash is noticed', () => {
    // Arrange
    const { root, base } = dataChanged();
    // Act
    const result = run(root, '--base', base, '--allow', 'data', '--allow', 'data/added.json');
    // Assert
    expect(result).toEqual({
      code: 1,
      lines: [
        '✗ data/extra.json: modified: not proven to be comments only',
        '  --allow data matched no changed file',
      ],
    });
  });

  it('[DOC-016] an allowed folder does not skip the comparison of a source file in it', () => {
    // Arrange
    const { root, base } = repository();
    write(root, 'src/limit.ts', CODE.replace('1024', '2048'));
    commit(root);
    // Act
    const result = run(root, '--base', base, '--allow', 'src/');
    // Assert
    expect(result).toEqual({
      code: 1,
      lines: ['✗ src/limit.ts: the code differs near line 4: «1024» became «2048»'],
    });
  });
});
