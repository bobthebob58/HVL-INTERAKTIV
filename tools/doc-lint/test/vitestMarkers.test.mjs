/**
 * Tests of the Vitest markers in a test file's comments: a module tag is code, and so is the value of a marker that
 * ends its line, on the next line of the comment that is not blank, unless a `*` stands first there, where Vitest
 * reads none. A value Vitest may read past the end of the comment makes the file one piece.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf, isDirectiveComment } from '../lib/sourceComments.mjs';

// WHY: Vitest reads these markers from the whole test file, strings included, so the samples build them from two
// parts: written whole, one would tag this file or change the environment it runs in.
const TAG = '@module' + '-tag';
const ENVIRONMENT = '@vitest' + '-environment';
const TEST = "it('works', () => {});\n";

/** Whether two texts of a test file reduce to the same code. */
const same = (before, after) =>
  JSON.stringify(codeTokensOf('test/a.test.ts', before)) ===
  JSON.stringify(codeTokensOf('test/a.test.ts', after));

describe('[DOC-016] a Vitest module tag is code', () => {
  it('[DOC-016] a module tag added to a header or a line comment, or changed, changes the code', () => {
    // Arrange
    const header = `/**\n * A sample test.\n */\n${TEST}`;
    const pairs = [
      [header, header.replace(' */', ` * ${TAG} slow\n */`)],
      [`// A note.\n${TEST}`, `// ${TAG} db/slow\n${TEST}`],
      [`// ${TAG} slow\n${TEST}`, `// ${TAG} fast\n${TEST}`],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
    expect(isDirectiveComment(`// ${TAG} slow`)).toBe(true);
  });

  it('[DOC-016] the prose beside a module tag may be reworded', () => {
    const before = `/**\n * A sample test.\n * ${TAG} slow\n */\n${TEST}`;
    expect(same(before, before.replace('A sample test.', 'A harmless sample test.'))).toBe(true);
  });

  it('[DOC-016] a tag Vitest reads differs from one it cannot read, with no `//` or `*` before it', () => {
    // Arrange: Vitest reads a tag only after `//` or `*` and white space, which may hold a line break
    const pairs = [
      [`/**\n * A sample.\n   ${TAG} slow\n */\n${TEST}`, `/**\n * A sample.\n * ${TAG} slow\n */\n${TEST}`],
      [`/**\n${TAG} slow */\n${TEST}`, `/** A sample.\n${TAG} slow */\n${TEST}`],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
  });
});

describe('[DOC-016] a Vitest marker that ends its line', () => {
  it('[DOC-016] the value on a later line is code, and so are the blank lines before it', () => {
    // Arrange: Vitest reads the value after white space, and a line break is white space
    const samples = [
      [`/* ${ENVIRONMENT}\n   node */\n${TEST}`, 'node', 'jsdom'],
      [`/* ${ENVIRONMENT}\n\n   node */\n${TEST}`, 'node', 'jsdom'],
      [`/* ${ENVIRONMENT}\n\n   node */\n${TEST}`, '\n\n', '\n * A note.\n'],
      [`/* ${TAG}\n   slow */\n${TEST}`, 'slow', 'fast'],
      [`/* ${ENVIRONMENT}-options\n   {"url": "http://a.test"} */\n${TEST}`, 'a.test', 'b.test'],
    ];
    // Act
    const passing = samples.filter(([text, from, to]) => same(text, text.replace(from, to)));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] a `*` line after it in the same comment holds no value, so it stays prose', () => {
    // Arrange: Vitest's white space stops at the `*`, and neither the name nor the tag may start with one
    const samples = [
      `/**\n * ${ENVIRONMENT}\n * node\n */\n${TEST}`,
      `/**\n * ${TAG}\n * node\n */\n${TEST}`,
    ];
    // Act
    const failing = samples.filter((text) => !same(text, text.replace(' node', ' jsdom')));
    // Assert
    expect(failing).toEqual([]);
  });

  it('[DOC-016] a tag may start with `/`, so a `//slow` line in the same comment is its value', () => {
    const text = `/* ${TAG}\n// slow */\n${TEST}`;
    expect(same(text, text.replace('// slow', '//slow'))).toBe(false);
  });
});

describe('[DOC-016] a Vitest value that may lie past the end of its comment', () => {
  it('[DOC-016] a `//` comment that ends with a marker makes the file one piece: the value comes from below', () => {
    // Arrange: Vitest reads on past the comment: `//slow` is a tag, and so is the first word of the next code
    const pairs = [
      [`// ${TAG}\n// slow\n${TEST}`, `// ${TAG}\n//slow\n${TEST}`],
      [`// ${TAG}\n${TEST}`, `// ${TAG}\n// A note.\n${TEST}`],
      [`// ${ENVIRONMENT}\n${TEST}`, `// ${ENVIRONMENT}\n\n// A note.\n${TEST}`],
      [`// ${ENVIRONMENT}-options\n{}\n${TEST}`, `// ${ENVIRONMENT}-options\n// A note.\n{}\n${TEST}`],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
    expect(codeTokensOf('test/a.test.ts', pairs[0][0])).toEqual([pairs[0][0]]);
  });

  it('[DOC-016] options on the line where a block comment closes run on to the end of that line', () => {
    const text = `/* ${ENVIRONMENT}-options {"a": 1} */ /* A note. */\n${TEST}`;
    expect(same(text, text.replace(' /* A note. */', ''))).toBe(false);
  });

  it('[DOC-016] options on a line of their own inside a header end with that line', () => {
    const text = `/**\n * A sample.\n * ${ENVIRONMENT}-options {"a": 1}\n */\n${TEST}`;
    expect(same(text, text.replace('A sample.', 'A harmless sample.'))).toBe(true);
    expect(same(text, text.replace('"a": 1', '"a": 2'))).toBe(false);
  });
});
