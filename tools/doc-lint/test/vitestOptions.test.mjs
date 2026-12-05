/**
 * Tests of Vitest's environment options in a test file's comments: Vitest hands their value, from after the white
 * space that follows the marker to the end of its line, to JSON.parse as written. So the value is compared exactly,
 * white space included, on the marker's line, on the line after a marker that ends its line, and in a comment that
 * another tool reads whole; the white space before the value and the prose around it may change.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf } from '../lib/sourceComments.mjs';

// WHY: Vitest reads this marker from the whole test file, strings included, so the samples build it from two parts:
// written whole, it would hand this file's text to JSON.parse.
const OPTIONS = '@vitest' + '-environment-options';
const TEST = "it('works', () => {});\n";

/** Whether two texts of a test file reduce to the same code. */
const same = (before, after) =>
  JSON.stringify(codeTokensOf('test/a.test.ts', before)) ===
  JSON.stringify(codeTokensOf('test/a.test.ts', after));

describe('[DOC-016] the value of Vitest environment options is code as written', () => {
  it('[DOC-016] a tab or a second space inside the value changes the code: JSON.parse reads them', () => {
    // Arrange: a tab inside a JSON string is an error, and two spaces are another string than one
    const samples = [
      [`/**\n * ${OPTIONS} {"url": "http://a.test/?q=a\tb"}\n */\n${TEST}`, '\t', ' '],
      [`/**\n * ${OPTIONS} {"ua": "a  b"}\n */\n${TEST}`, 'a  b', 'a b'],
      [`/**\n * ${OPTIONS}\n   {"ua": "a  b"}\n */\n${TEST}`, 'a  b', 'a b'],
      [`/**\n * ${OPTIONS}\n * {"ua": "a  b"}\n */\n${TEST}`, 'a  b', 'a b'],
      [`// ${OPTIONS} {"ua": "a  b"}\n${TEST}`, 'a  b', 'a b'],
    ];
    // Act
    const passing = samples.filter(([text, from, to]) => same(text, text.replace(from, to)));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] a `*/` that ends a line comment holding the value is part of it, spaces after it included', () => {
    // Arrange: Vitest cuts `*/` off the value only when it ends the line, so a space after it reaches JSON.parse
    const text = `// ${OPTIONS} {"a": 1} */\n${TEST}`;
    // Act
    const spaced = same(text, text.replace('*/\n', '*/ \n'));
    // Assert
    expect(spaced).toBe(false);
  });

  it('[DOC-016] the value in a comment that another tool reads whole keeps its white space too', () => {
    // Arrange: ESLint reads these comments whole, and Vitest still finds the options in them
    const samples = [
      `// eslint-disable-next-line -- ${OPTIONS} {"ua": "a  b"}\n${TEST}`,
      `/* eslint-disable -- ${OPTIONS} {"ua": "a  b"}\n */\n${TEST}`,
      `/* eslint-disable -- ${OPTIONS}\n {"ua": "a  b"}\n */\n${TEST}`,
    ];
    // Act
    const passing = samples.filter((text) => same(text, text.replace('a  b', 'a b')));
    // Assert
    expect(passing).toEqual([]);
  });
});

describe('[DOC-016] the white space Vitest skips around the options', () => {
  it('[DOC-016] the white space before the value and the prose beside it may change', () => {
    // Arrange: Vitest skips the white space after the marker, line breaks included
    const text = `/**\n * A sample.\n * ${OPTIONS} {"a": 1}\n */\n${TEST}`;
    const pairs = [
      [text, text.replace(` {"a"`, `   {"a"`)],
      [text, text.replace('A sample.', 'A  harmless\n * sample.')],
      [text, text.replace(` * ${OPTIONS}`, `*   ${OPTIONS}`)],
      [
        `/* eslint-disable -- ${OPTIONS} {} \n */\n${TEST}`,
        `/* eslint-disable  --  ${OPTIONS}\n\n  {} \n */\n${TEST}`,
      ],
    ];
    // Act
    const failing = pairs.filter(([before, after]) => !same(before, after));
    // Assert
    expect(failing).toEqual([]);
  });
});
