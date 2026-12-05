/**
 * Tests that the TypeScript and JavaScript reader refuses a text it cannot read soundly, keeps JSX text exactly as
 * written, and reads a JSX expression that holds only comments as a comment.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf } from '../lib/sourceComments.mjs';

/** Whether two texts of one kind reduce to the same code. */
const same = (path, before, after) =>
  JSON.stringify(codeTokensOf(path, before)) === JSON.stringify(codeTokensOf(path, after));

describe('[DOC-016] a script the parser cannot read soundly is one piece', () => {
  const base = 'export const a = 1;\n// a note\nexport const b = 2;\n';

  it('[DOC-016] conflict markers change the code, whatever the other side holds', () => {
    // Arrange
    const conflicts = [
      'export const a = 1;\n<<<<<<< HEAD\n// old note\n=======\n// new note\n>>>>>>> cleanup\nexport const b = 2;\n',
      [
        'export const a = 1;',
        '<<<<<<< ours',
        '// a note',
        '||||||| base',
        '// a note',
        '=======',
        'process.exit(3);',
        '>>>>>>> theirs',
        'export const b = 2;',
        '',
      ].join('\n'),
    ];
    // Act
    const passing = conflicts.filter((text) => same('src/a.ts', base, text));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] an open block comment at the end, U+200B and U+0085 between tokens change the code', () => {
    const changed = [
      `${base}/** an open note`,
      base.replace('const a =', 'const a\u200B ='),
      base.replace('const a =', 'const a\u0085='),
    ];
    expect(changed.filter((text) => same('src/a.ts', base, text))).toEqual([]);
  });

  it('[DOC-016] a text with a parse error is one piece: any change to it changes the code', () => {
    const broken = 'export const a = ;\n// a note\n';
    expect(codeTokensOf('src/a.ts', broken)).toEqual([broken]);
    expect(same('src/a.ts', broken, broken.replace('a note', 'another note'))).toBe(false);
  });
});

describe('[DOC-016] JSX text and JSX comments', () => {
  it('[DOC-016] JSX text is kept as written: a no-break space and a run of spaces are code', () => {
    const view = 'export const P = () => <p>10\u00A0%  of it</p>;\n';
    expect(same('src/p.tsx', view, view.replace('\u00A0', ' '))).toBe(false);
    expect(same('src/p.tsx', view, view.replace('%  of', '% of'))).toBe(false);
  });

  it('[DOC-016] JSX text of spaces with a line break is dropped, as JSX drops it', () => {
    const tight = 'export const V = () => <div><b /><i /></div>;\n';
    const loose = 'export const V = () => <div>\n  <b />\n  <i />\n</div>;\n';
    expect(same('src/v.tsx', tight, loose)).toBe(true);
  });

  it('[DOC-016] a JSX comment on its own line between elements is a comment: deleting it leaves the code', () => {
    // Arrange
    const before = [
      'export const V = () => (',
      '  <div>',
      '    <b />',
      '    {/* Step 12: added for the owner */}',
      '    <i />',
      '  </div>',
      ');',
      '',
    ].join('\n');
    // Act
    const after = before.replace('    {/* Step 12: added for the owner */}\n', '');
    // Assert
    expect(same('src/v.tsx', before, after)).toBe(true);
    expect(same('src/v.tsx', before, before.replace('{/* Step', '{/* A step'))).toBe(true);
  });

  it('[DOC-016] an empty JSX expression is code, not a comment', () => {
    const before = 'export const V = () => <div>{}</div>;\n';
    expect(same('src/v.tsx', before, before.replace('{}', ''))).toBe(false);
  });
});
