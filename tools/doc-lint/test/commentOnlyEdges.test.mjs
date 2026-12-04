/**
 * Tests of the edges of the comment-only proof tool: a change of file mode or of a link is not a change of comments,
 * a data file named on the command line is allowed and listed, and a comment that adds a line break between two
 * tokens is named as such.
 *
 * Spec: DOC-016
 */
import { chmodSync, symlinkSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { commentOnlyProblems, main } from '../commentOnly.mjs';
import { CODE, commit, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

describe('[DOC-016] the edges of the comment-only proof tool', () => {
  it('[DOC-016] a change of file mode is not proven to be comments only, though the text is the same', () => {
    const { root, base } = repository();
    chmodSync(join(root, 'src/limit.ts'), 0o755);
    commit(root);
    expect(commentOnlyProblems({ root, base }).problems).toEqual([
      {
        file: 'src/limit.ts',
        problem: 'mode changed from 100644 to 100755: not proven to be comments only',
      },
    ]);
  });

  it('[DOC-016] a changed symbolic link is not read through: it is not proven to be comments only', () => {
    // Arrange: a link committed as the base, then pointed at a file that does not exist
    const { root } = repository();
    symlinkSync('limit.ts', join(root, 'src/current.ts'));
    const base = commit(root);
    unlinkSync(join(root, 'src/current.ts'));
    symlinkSync('missing.ts', join(root, 'src/current.ts'));
    commit(root);
    // Act
    const { problems } = commentOnlyProblems({ root, base });
    // Assert
    expect(problems).toEqual([
      {
        file: 'src/current.ts',
        problem: 'a symbolic link (mode 120000): not proven to be comments only',
      },
    ]);
  });

  it('[DOC-016] a comment that adds a line break between two tokens is named in the problem', () => {
    const { root, base } = repository();
    write(root, 'src/limit.ts', CODE.replace('LIMIT = 1024; // bytes', 'LIMIT = /* in\n bytes */ 1024;'));
    commit(root);
    expect(commentOnlyProblems({ root, base }).problems).toEqual([
      { file: 'src/limit.ts', problem: 'the code differs near line 5: a line break was added before «1024»' },
    ]);
  });

  it('[DOC-016] --allow names a data file the change may touch; the command lists it', () => {
    // Arrange
    const { root, base } = repository();
    write(root, 'data/extra.json', '{ "line": "// a reworded comment" }\n');
    write(root, 'docs/site/index.html', '<p>regenerated</p>\n');
    commit(root);
    const lines = [];
    const print = (line) => lines.push(line);
    // Act
    const codes = [
      main(['--base', base], root, print),
      main(['--base', base, '--allow', 'data/extra.json', '--allow=docs/site/index.html'], root, print),
    ];
    // Assert
    expect(codes).toEqual([1, 0]);
    expect(lines).toEqual([
      '✗ data/extra.json: modified: not proven to be comments only',
      '✗ docs/site/index.html: added: not proven to be comments only',
      '  allowed without comparing: data/extra.json, docs/site/index.html',
      '✓ comment-only: 0 source files compared, 0 documents changed',
    ]);
  });

  it('[DOC-016] an --allow without a path and an unknown option are refused with the usage', () => {
    // Arrange
    const { root, base } = repository();
    const lines = [];
    const print = (line) => lines.push(line);
    // Act
    const codes = [
      main(['--base', base, '--allow'], root, print),
      main(['--base', base, '--allow', '--base'], root, print),
      main(['--base', base, '--alow', 'data/extra.json'], root, print),
    ];
    // Assert
    expect(codes).toEqual([2, 2, 2]);
    expect(lines.filter((line) => line.startsWith('usage:'))).toHaveLength(3);
    expect(lines.filter((line) => line.startsWith('✗ '))).toEqual([
      '✗ --allow needs a path',
      '✗ --allow needs a path',
      '✗ unknown argument: --alow',
    ]);
  });
});
