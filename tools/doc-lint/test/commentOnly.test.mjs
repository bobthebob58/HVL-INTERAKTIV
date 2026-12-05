/**
 * Tests of the comment-only proof tool: in a small git repository of its own, a committed change of comments passes,
 * and a committed change of code, of a comment that steers a tool, or of the files themselves fails.
 *
 * Spec: DOC-016
 */
import { renameSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { commentOnlyProblems, main } from '../commentOnly.mjs';
import {
  ALLOWANCE,
  CODE,
  commit,
  git,
  removeCommentOnlyRepos,
  repository,
  write,
} from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

describe('[DOC-016] the comment-only proof tool', () => {
  it('[DOC-016] a change of comments only passes over several commits, and a changed document is listed', () => {
    // Arrange: one change in a commit of its own, the rest in the commit after it
    const { root, base } = repository();
    write(root, 'src/page.css', '/* The page every view shares. */\n.page { color: black; }\n');
    commit(root);
    const reworded = CODE.replace(
      ' * The most a file may hold.',
      ' * The most bytes one file may hold,\n * in all.',
    ).replace('// bytes', '// in bytes, the size of one block');
    write(root, 'src/limit.ts', reworded);
    write(root, 'README.md', '# Readme\n\nMore.\n');
    commit(root);
    // Act
    const result = commentOnlyProblems({ root, base });
    // Assert
    expect(result.problems).toEqual([]);
    expect(result.documents).toEqual(['README.md']);
    expect(result.compared).toBe(2);
  });

  it('[DOC-016] a changed line of code fails and names the token and its line', () => {
    const { root, base } = repository();
    write(root, 'src/limit.ts', CODE.replace('1024', '2048'));
    commit(root);
    expect(commentOnlyProblems({ root, base }).problems).toEqual([
      { file: 'src/limit.ts', problem: 'the code differs near line 4: «1024» became «2048»' },
    ]);
  });

  it('[DOC-016] a removed @ts-expect-error and a changed eslint-disable comment fail: they steer a tool', () => {
    // Arrange
    const first = repository();
    write(first.root, 'src/limit.ts', CODE.replace('// @ts-expect-error the old library has no types\n', ''));
    commit(first.root);
    const second = repository();
    write(second.root, 'src/limit.ts', CODE.replace(' -- the command line prints', ''));
    commit(second.root);
    // Act
    const removed = commentOnlyProblems(first).problems;
    const changed = commentOnlyProblems(second).problems;
    // Assert
    expect(removed).toEqual([
      {
        file: 'src/limit.ts',
        problem:
          'the code differs near line 6: «// @ts-expect-error the old library has no types» became «import»',
      },
    ]);
    expect(changed).toEqual([
      {
        file: 'src/limit.ts',
        problem:
          'the code differs near line 8: «// eslint-disable-next-line no-console -- the command line prints» became «// eslint-disable-next-line no-console»',
      },
    ]);
  });

  it('[DOC-016] an added file and a renamed file are not proven to be comments only: a rename is a delete and an add', () => {
    // Arrange
    const { root, base } = repository();
    write(root, 'src/new.ts', '// A new file.\n');
    git(root, 'mv', 'src/page.css', 'src/site.css');
    renameSync(join(root, 'data/extra.json'), join(root, 'data/moved.json'));
    commit(root);
    // Act
    const { problems } = commentOnlyProblems({ root, base });
    // Assert
    expect(problems).toEqual([
      { file: 'data/extra.json', problem: 'deleted: not proven to be comments only' },
      { file: 'data/moved.json', problem: 'added: not proven to be comments only' },
      { file: 'src/new.ts', problem: 'added: not proven to be comments only' },
      { file: 'src/page.css', problem: 'deleted: not proven to be comments only' },
      { file: 'src/site.css', problem: 'added: not proven to be comments only' },
    ]);
  });

  it('[DOC-016] an allowance list that shrank and the named data files are allowed; other data is not', () => {
    // Arrange: the allowance list at the base allows two dates, and the change lowers it to one
    const { root } = repository();
    write(root, ALLOWANCE, '{ "src/limit.ts": { "date": 2 } }\n');
    const base = commit(root);
    write(root, ALLOWANCE, '{ "src/limit.ts": { "date": 1 } }\n');
    write(root, 'data/extra.json', '{ "more": true }\n');
    commit(root);
    // Act
    const named = commentOnlyProblems({ root, base, allowedData: ['data/extra.json'] });
    const unnamed = commentOnlyProblems({ root, base });
    // Assert
    expect(named).toEqual({
      problems: [],
      documents: [],
      readers: [],
      projects: ['tools'],
      compared: 0,
      allowed: ['data/extra.json'],
      shrank: [ALLOWANCE],
      unmatched: [],
    });
    expect(unnamed.problems).toEqual([
      { file: 'data/extra.json', problem: 'modified: not proven to be comments only' },
    ]);
  });

  it('[DOC-016] the command prints the result and refuses a missing or wrong base', () => {
    // Arrange
    const { root, base } = repository();
    write(root, 'README.md', '# Readme, reworded\n');
    commit(root);
    const lines = [];
    const print = (line) => lines.push(line);
    // Act
    const codes = [
      main(['--base', base], root, print),
      main([], root, print),
      main(['--base', 'no-such-commit'], root, print),
      main(['--base', '--output=/tmp/x'], root, print),
    ];
    // Assert
    expect(codes).toEqual([0, 2, 2, 2]);
    expect(lines.slice(0, 2)).toEqual([
      '  documents changed: README.md',
      '✓ comment-only: 0 source files compared, 1 documents changed',
    ]);
    expect(lines.filter((line) => line.startsWith('usage:'))).toHaveLength(3);
    expect(lines.filter((line) => line.includes('does not name a commit'))).toHaveLength(2);
  });

  it('[DOC-016] the command lists each problem and exits 1', () => {
    const { root, base } = repository();
    write(root, 'src/page.css', '/* The page. */\n.page { color: white; }\n');
    commit(root);
    const lines = [];
    expect(main([`--base=${base}`], root, (line) => lines.push(line))).toBe(1);
    expect(lines[0]).toBe('✗ src/page.css: the code differs near line 2: «black;» became «white;»');
  });
});
