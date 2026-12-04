/**
 * Tests of the edges of the comment reader for TypeScript and JavaScript: a comment that adds or removes a line
 * break between two tokens changes what the code means, and a regular expression whose text holds `//` or `/*`
 * stays one token of code.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf, commentsOf } from '../lib/sourceComments.mjs';

/** The code tokens of a TypeScript file. */
const tokens = (text) => codeTokensOf('src/f.ts', text);

describe('[DOC-016] a line break that a comment holds is part of the code', () => {
  it('[DOC-016] a comment that brings a line break between two tokens changes the code', () => {
    // Arrange: each pair is the same code, with a comment on one line and then over two (return, postfix ++,
    // async and declare each mean something else when a line break follows them)
    const pairs = [
      [
        'export function f() {\n  return /* the limit */ 1;\n}\n',
        'export function f() {\n  return /* the limit,\n     in bytes */ 1;\n}\n',
      ],
      [
        'export function f() {\n  return /* the limit */ 1;\n}\n',
        'export function f() {\n  return // the limit\n  1;\n}\n',
      ],
      ['x /* once */ ++;\n', 'x /* once,\n */ ++;\n'],
      ['const g = async /* note */ () => 1;\n', 'const g = async /* a\n note */ () => 1;\n'],
      ['declare /* ambient */ const h: number;\n', 'declare /* ambient,\n */ const h: number;\n'],
    ];
    // Act
    const same = pairs.filter(
      ([before, after]) => JSON.stringify(tokens(after)) === JSON.stringify(tokens(before)),
    );
    // Assert
    expect(same).toEqual([]);
  });

  it('[DOC-016] a reworded comment that keeps the line breaks between the tokens leaves the code as it was', () => {
    // Arrange
    const before = [
      '// The header of the file.',
      'export const a = [1, /* one */ 2]; // a note',
      '/** Doubles. */',
      'export const double = (n: number) =>',
      '  n * 2;',
      'export const View = () => <p>{/* the text */}</p>;',
    ].join('\n');
    const after = [
      'export const a = [1, /* the first */ 2];',
      '/**',
      ' * Doubles a number.',
      ' */',
      'export const double = (n: number) => // the arrow',
      '  n * 2;',
      'export const View = () => <p>{/* the text,',
      '  over two lines */}</p>;',
    ].join('\n');
    // Act and assert
    expect(codeTokensOf('src/a.tsx', after)).toEqual(codeTokensOf('src/a.tsx', before));
  });
});

describe('[DOC-016] a regular expression whose text holds a comment marker', () => {
  it('[DOC-016] /[//]/ and /\\/*x/ are one code token each, and only the note after them is a comment', () => {
    // Arrange
    const file = [
      'const r = /[//]/g; // note',
      'const s = /\\/*x/; // note',
      'const t = /a[/*]b/; // note',
    ].join('\n');
    // Act
    const comments = commentsOf('src/r.ts', file);
    const code = tokens(file);
    // Assert
    expect(file).toContain('//]');
    expect(file).toContain('/*x');
    expect(comments).toEqual(
      [1, 2, 3].map((line) => ({ line, text: '// note', directive: false, code: false })),
    );
    expect(code).toEqual([
      ...['const', 'r', '=', '/[//]/g', ';'],
      ...['\nconst', 's', '=', '/\\/*x/', ';'],
      ...['\nconst', 't', '=', '/a[/*]b/', ';'],
    ]);
  });
});
