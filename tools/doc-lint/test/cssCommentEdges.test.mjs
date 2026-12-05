/**
 * Tests of the CSS reader: a comment is not whitespace, an unquoted url( holds no comment, and a backslash at the end
 * of a line continues a string.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf } from '../lib/sourceComments.mjs';

/** Whether two style sheets reduce to the same code. */
const same = (before, after) =>
  JSON.stringify(codeTokensOf('a.css', before)) === JSON.stringify(codeTokensOf('a.css', after));

describe('[DOC-016] CSS code that looks like a comment', () => {
  it('[DOC-016] a comment between two compound selectors is not a space; url( and a continued string hold none', () => {
    // Arrange
    const pairs = [
      ['.a/* Step 12 */.b { color: red; }\n', '.a .b { color: red; }\n'],
      ['.a/* x */b { color: red; }\n', '.ab { color: red; }\n'],
      [
        '.a { background: url(/img/*/x.png); }\n.b { color: red; } /* end */\n',
        '.a { background: url(/img/*/x.png); }\n.b { color: blue; } /* end */\n',
      ],
      ['.a::before { content: "a\\\n /* one */ b"; }\n', '.a::before { content: "a\\\n /* two */ b"; }\n'],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
  });
});

describe('[DOC-016] CSS comments', () => {
  it('[DOC-016] a removed comment leaves one space where whitespace touched it, and nothing where none did', () => {
    expect(same('.a/* x */.b {}\n', '.a.b {}\n')).toBe(true);
    expect(same('.a /* x */ .b {}\n', '.a .b {}\n')).toBe(true);
    expect(same('.a /* x */.b {}\n', '.a .b {}\n')).toBe(true);
    expect(same('.a/* x */.b {}\n', '.a .b {}\n')).toBe(false);
  });

  it('[DOC-016] a comment line, a trailing comment and a blank line beside them may go; a reflowed comment is the same', () => {
    // Arrange
    const before = [
      '/* The page. */',
      '',
      '.a {',
      '  /* The colour, from the tokens. */',
      '  color: red; /* trailing */',
      '  margin: 0; /* one',
      '     two */',
      '}',
      '',
    ].join('\n');
    // Act
    const after = ['.a {', '  color: red;', '  margin: 0; /* one two, reflowed */', '}', ''].join('\n');
    // Assert
    expect(same(before, after)).toBe(true);
  });

  it('[DOC-016] a comment over two lines between code on both sides breaks the line; reworded, it is the same', () => {
    const before = '.a { color: red; } /* one\n two */ .b { color: blue; }\n';
    expect(same(before, before.replace('one\n two', 'three\n four'))).toBe(true);
    expect(same(before, before.replace('one\n two', 'one two'))).toBe(false);
    expect(same(before, '.a { color: red; }\n.b { color: blue; }\n')).toBe(true);
  });

  it('[DOC-016] a comment over two lines that touches code on both sides is no space, so it is not a line break', () => {
    // Arrange: in CSS `.a/*…*/.b` is one compound selector, and `.a` and `.b` on two lines are two
    const pairs = [
      ['.a/*\n*/.b { color: red; }\n', '.a\n.b { color: red; }\n'],
      ['.card/* the card\n when hovered */:hover {}\n', '.card/* the card when hovered */\n:hover {}\n'],
      ['.a/*\f*/.b { color: red; }\n', '.a\n.b { color: red; }\n'],
      ['.a { width: calc(1px/*\n*/+ 2px); }\n', '.a { width: calc(1px\n+ 2px); }\n'],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
    expect(same('.a/* one\n two */.b {}\n', '.a/* three\n four */.b {}\n')).toBe(true);
    expect(same('.a /*\n*/.b {}\n', '.a\n.b {}\n')).toBe(true);
  });

  it('[DOC-016] a string and the whitespace that is code stay byte for byte', () => {
    const before = '.a::before { content: "a  b"; }\n.b  .c { color: red; }\n';
    expect(same(before, before.replace('a  b', 'a b'))).toBe(false);
    expect(same(before, before.replace('.b  .c', '.b .c'))).toBe(false);
  });
});
