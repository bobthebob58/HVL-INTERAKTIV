/**
 * Tests of the reader for `.env.example` files: a line whose first character after spaces and tabs is `#` is a
 * comment, and every other line is code as written, a `#` inside a value included. A value that opens a quote it does
 * not close on its line may run over lines, where a `#` line is part of the value, so the file is then one piece.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf, commentsOf } from '../lib/sourceComments.mjs';

const PATH = 'apps/server/.env.example';
const EXAMPLE = [
  '# Purpose: the port the server listens on.',
  '#   Secret: no.',
  'PORT=3000',
  '',
  '  # Purpose: the colour of the banner.',
  'BANNER=#004357',
  'GREETING=hello # kept, as a parser may read it as part of the value',
  '',
].join('\n');

/** Whether two texts of a `.env.example` file reduce to the same code. */
const same = (before, after, path = PATH) =>
  JSON.stringify(codeTokensOf(path, before)) === JSON.stringify(codeTokensOf(path, after));

describe('[DOC-016] .env.example files', () => {
  it('[DOC-016] a line that starts with # may be reworded, added or removed', () => {
    // Arrange
    const reworded = EXAMPLE.replace(
      'the port the server listens on.',
      'the port the server answers on,\n#   in HTTP.',
    );
    // Act and assert
    expect(same(EXAMPLE, reworded)).toBe(true);
    expect(same(EXAMPLE, EXAMPLE.replace('  # Purpose: the colour of the banner.\n', ''))).toBe(true);
    expect(same(EXAMPLE, EXAMPLE.replace('#   Secret: no.', '    # Secret: no.'))).toBe(true);
  });

  it('[DOC-016] every other line is code as written, a # inside a value included', () => {
    // Arrange
    const changes = [
      ['PORT=3000', 'PORT=3001'],
      ['BANNER=#004357', 'BANNER=#004358'],
      ['# kept, as a parser', '# changed, as a parser'],
      ['PORT=3000', 'PORT = 3000'],
    ];
    // Act
    const passing = changes.filter(([from, to]) => same(EXAMPLE, EXAMPLE.replace(from, to)));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] a quoted value left open on its line makes the file one piece, since a # line may be its text', () => {
    const open = 'KEY="first line\n# second line of the value"\nPORT=1\n';
    expect(codeTokensOf(PATH, open)).toEqual([open]);
    expect(same(open, open.replace('# second', '# 2nd'))).toBe(false);
  });

  it('[DOC-016] the reader is chosen by the name .env.example or a name that ends in it', () => {
    // Act
    const read = ['.env.example', 'apps/server/live/.env.example', 'deploy/prod.env.example'].map(
      (path) => commentsOf(path, '# one\nA=1\n')?.map((entry) => entry.text) ?? null,
    );
    const unread = ['.env', 'apps/server/.env.example.bak', 'env.example.md'].map((path) =>
      commentsOf(path, ''),
    );
    // Assert
    expect(read).toEqual([['# one'], ['# one'], ['# one']]);
    expect(unread).toEqual([null, null, null]);
  });
});
