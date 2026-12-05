/**
 * Tests of the reader for `.env.example` files: a line whose first character after spaces and tabs is `#` is a
 * comment, and every other line is code as written, a `#` inside a value included. A value that opens a quote it does
 * not close on its line may run over lines, where a `#` line is part of the value, so the file is then one piece. So
 * is it where Node or dotenv takes a value or a key from another line, or reads an indented `#` line as a key.
 *
 * Spec: DOC-016
 */
import { parseEnv } from 'node:util';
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

  it('[DOC-016] a key with only spaces or tabs after = makes the file one piece, since Node reads on', () => {
    // Arrange: Node's parser takes the next line that is not blank as the value of `A= `, unless it is a # line.
    const before = 'A= \n# The next setting.\nB=1\n';
    const after = 'A= \nB=1\n';
    const spaced = ['A=\t\n# x\nB=1\n', 'A = \r\n# x\r\nB=1\r\n', 'A= \r \n# x\nB=1\n'];
    // Act
    const changed = JSON.stringify(parseEnv(before)) !== JSON.stringify(parseEnv(after));
    const views = spaced.map((text) => codeTokensOf(PATH, text));
    // Assert
    expect(changed).toBe(true);
    expect(same(before, after)).toBe(false);
    expect(views).toEqual(spaced.map((text) => [text]));
    expect(same('A=\n# x\nB=1\n', 'A=\nB=1\n')).toBe(true);
  });

  it('[DOC-016] a line that starts with a quote, or a bare KEY:, makes the file one piece, as dotenv reads on', () => {
    // Arrange: dotenv reads `A=` and a quoted line below it as A=v, and `A:` and the line below it as A=B=1.
    const texts = [
      'A=\n# x\n"v"\n',
      "A=\n\n  'v'\nB=1\n",
      'A:\n# x\nB=1\n',
      'export A.b-c:\r\n# x\r\nB=1\r\n',
    ];
    // Act
    const views = texts.map((text) => codeTokensOf(PATH, text));
    // Assert
    expect(views).toEqual(texts.map((text) => [text]));
    expect(same('A: 1\n# x\nB=1\n', 'A: 1\nB=1\n')).toBe(true);
  });

  it('[DOC-016] a line that starts with = makes the file one piece, as dotenv gives it to the key above', () => {
    // Arrange: dotenv allows line breaks between a key and its `=`, so it reads `A` and `=v` as A=v; a # line stops it.
    const texts = ['A\n# the next line\n=v\nB=1\n', 'export A\n\n  = v\n'];
    // Act
    const views = texts.map((text) => codeTokensOf(PATH, text));
    // Assert
    expect(views).toEqual(texts.map((text) => [text]));
  });

  it('[DOC-016] an indented # line that holds = makes the file one piece, since Node may read it as a key', () => {
    // Arrange: after a # line or a quoted value Node keeps a line's indent, so `  # see= ` there is the key `# see`,
    // which takes the next line as its value. An indented # line without = is skipped, as a comment is.
    const before = '# Database\n  # see= \nDATABASE_URL=postgres://db\n';
    const after = '# Database\nDATABASE_URL=postgres://db\n';
    const quoted = 'A="x"\n\t# N= \nB=1\n';
    // Act
    const changed = JSON.stringify(parseEnv(before)) !== JSON.stringify(parseEnv(after));
    // Assert
    expect(changed).toBe(true);
    expect(same(before, after)).toBe(false);
    expect(codeTokensOf(PATH, quoted)).toEqual([quoted]);
    expect(same('# a\n  # b\nB=1\n', '# a\nB=1\n')).toBe(true);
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
