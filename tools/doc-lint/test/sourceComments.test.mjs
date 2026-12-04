/**
 * Tests of the comment reader for TypeScript and JavaScript: where each comment starts and which comments belong
 * together, the places where the language's syntax looks like a comment but is not, and the code a file reduces
 * to, with the comments that steer a tool kept in it. A token that follows a line break starts with `\n` (except a
 * closing bracket or separator, where a line break never changes the meaning).
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf, commentsOf } from '../lib/sourceComments.mjs';

// WHY: Vitest picks a test's environment from this marker wherever it stands in the file, strings included, so the
// samples build it from two parts and this file keeps running in Node.
const ENVIRONMENT = '@vitest' + '-environment';

/** A comment entry as `commentsOf` gives it; a directive is code unless only some of its lines are. */
const entry = (line, text, directive = false, code = directive) => ({ line, text, directive, code });

describe('[DOC-016] the comments of a TypeScript file', () => {
  it('[DOC-016] each comment is found on the line it starts, and adjacent line comments are one', () => {
    // Arrange
    const file = [
      '/**',
      ' * The most a file may hold.',
      ' */',
      "import { a } from 'b'; // after the import",
      '// first of two',
      '// second of two',
      '',
      '// apart',
      'const c = 1; /* inline */ const d = 2;',
      '/* block */',
      '// after a block',
    ].join('\n');
    // Act
    const comments = commentsOf('src/limit.ts', file);
    // Assert
    expect(comments).toEqual([
      entry(1, '/**\n * The most a file may hold.\n */'),
      entry(4, '// after the import'),
      entry(5, '// first of two\n// second of two'),
      entry(8, '// apart'),
      entry(9, '/* inline */'),
      entry(10, '/* block */'),
      entry(11, '// after a block'),
    ]);
  });

  it('[DOC-016] a comment that steers a tool stands alone, even beside other line comments', () => {
    const file = [`// ${ENVIRONMENT} jsdom`, '// The page needs a document.', 'export const x = 1;'].join(
      '\n',
    );
    expect(commentsOf('test/page.test.ts', file)).toEqual([
      entry(1, `// ${ENVIRONMENT} jsdom`, true, false),
      entry(2, '// The page needs a document.'),
    ]);
  });

  it('[DOC-016] regular expressions, strings, templates, JSX text and a shebang are code, not comments', () => {
    // Arrange
    const file = [
      '#!/usr/bin/env node',
      '/// <reference types="vite/client" />',
      'const pattern = /\\/\\/ not a comment/g;',
      "const text = '// not /* a comment */';",
      'const tpl = `// not ${pattern /* inside */} either`;',
      'export const View = () => (',
      '  <p className="x">',
      '    // shown as text',
      '    {/* a JSX comment */}',
      '  </p>',
      ');',
    ].join('\n');
    // Act
    const comments = commentsOf('src/View.tsx', file);
    const tokens = codeTokensOf('src/View.tsx', file);
    // Assert
    expect(comments).toEqual([
      entry(2, '/// <reference types="vite/client" />', true),
      entry(5, '/* inside */'),
      entry(9, '/* a JSX comment */'),
    ]);
    expect(tokens).toEqual([
      '#!/usr/bin/env node',
      '/// <reference types="vite/client" />',
      ...['\nconst', 'pattern', '=', '/\\/\\/ not a comment/g', ';'],
      ...['\nconst', 'text', '=', "'// not /* a comment */'", ';'],
      ...['\nconst', 'tpl', '=', '`// not ${', 'pattern', '} either`', ';'],
      ...['\nexport', 'const', 'View', '=', '(', ')', '=>', '(', '\n<', 'p', 'className', '=', '"x"', '>'],
      ...['\n    // shown as text\n    ', '<', '/', 'p', '>', ')', ';'],
    ]);
  });

  it('[DOC-016] a JSDoc block is a comment only: its tags are not read as code; a line break marks its token', () => {
    // Arrange
    const file =
      '/** Doubles.\n * @param n - A number.\n */\nexport function double(n) {\n  return n * 2;\n}\n';
    // Act and assert
    expect(commentsOf('src/double.ts', file)).toEqual([
      entry(1, '/** Doubles.\n * @param n - A number.\n */'),
    ]);
    expect(codeTokensOf('src/double.ts', file)).toEqual([
      'export',
      'function',
      'double',
      '(',
      'n',
      ')',
      '{',
      '\nreturn',
      'n',
      '*',
      '2',
      ';',
      '}',
    ]);
  });

  it('[DOC-016] JSX text is kept as written; a line break of spaces alone is dropped', () => {
    // Arrange
    const file = 'const a = (\n  <b>\n    one   two\n    three\n  </b>\n);\nconst c = <i>x</i>;\n';
    // Act
    const pieces = codeTokensOf('src/a.tsx', file);
    // Assert
    expect(pieces).toEqual([
      ...[
        'const',
        'a',
        '=',
        '(',
        '\n<',
        'b',
        '>',
        '\n    one   two\n    three\n  ',
        '<',
        '/',
        'b',
        '>',
        ')',
        ';',
      ],
      ...['\nconst', 'c', '=', '<', 'i', '>', 'x', '<', '/', 'i', '>', ';'],
    ]);
  });
});

describe('[DOC-016] the code a file reduces to', () => {
  const before = [
    '// The limit, in bytes.',
    'export const LIMIT = 1024; /* one KiB */',
    '// @ts-expect-error the old library has no types',
    "import old from 'old';",
    '// eslint-disable-next-line no-console -- the command line prints',
    'console.log(old, LIMIT);',
  ].join('\n');

  it('[DOC-016] a reworded comment leaves the code as it was', () => {
    const reworded = before
      .replace('// The limit, in bytes.', '/**\n * The most a file may hold, in bytes.\n */')
      .replace('/* one KiB */', '// a KiB');
    expect(codeTokensOf('src/a.ts', reworded)).toEqual(codeTokensOf('src/a.ts', before));
  });

  it('[DOC-016] a changed token, a removed @ts-expect-error and a changed eslint-disable change the code', () => {
    // Act
    const base = codeTokensOf('src/a.ts', before);
    const changed = [
      before.replace('1024', '2048'),
      before.replace('// @ts-expect-error the old library has no types\n', ''),
      before.replace('no-console -- the command line prints', 'no-console'),
    ].map((text) => codeTokensOf('src/a.ts', text));
    // Assert
    expect(base).toContain('\n// @ts-expect-error the old library has no types');
    expect(base).toContain('\n// eslint-disable-next-line no-console -- the command line prints');
    expect(changed.filter((tokens) => JSON.stringify(tokens) === JSON.stringify(base))).toEqual([]);
  });

  it('[DOC-016] a file kind without a reader gives null', () => {
    for (const path of ['README.md', 'package.json', 'logo.png', 'tool.py']) {
      expect([commentsOf(path, '# x'), codeTokensOf(path, '# x')]).toEqual([null, null]);
    }
  });
});
