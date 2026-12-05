/**
 * Tests of the Vitest markers in a test file's comments: a module tag is code, and so is the value of a marker that
 * ends its line, on the next line of the comment that is not blank, unless that line cannot start the value: a `*`
 * starts no environment name or tag, while the options take any text, a `* {…}` line included; that line keeps the
 * `*`, `//`, `/` or `#` that opens it, even when it holds a marker of its own. In a script, a value Vitest may read
 * past the end of the comment makes the file one piece, whatever else the comment is; in the kinds Vitest does not
 * read, such a comment is code and the rest of the file is compared as usual.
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

/** Whether two texts of the file at a path reduce to the same code. */
const sameAt = (path, before, after) =>
  JSON.stringify(codeTokensOf(path, before)) === JSON.stringify(codeTokensOf(path, after));

/** Whether two texts of a test file reduce to the same code. */
const same = (before, after) => sameAt('test/a.test.ts', before, after);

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

  it('[DOC-016] a `*` line after an environment or tag marker in a block comment holds no value: it is prose', () => {
    // Arrange: Vitest's white space stops at the `*`, and neither the name nor the tag may start with one; nor may a
    // name start with `/`
    const samples = [
      [`/**\n * ${ENVIRONMENT}\n * node\n */\n${TEST}`, ' node', ' jsdom'],
      [`/* ${ENVIRONMENT}\n * node */\n${TEST}`, ' node', ' jsdom'],
      [`/* ${ENVIRONMENT}\n// node */\n${TEST}`, '// node', '// jsdom'],
      [`/**\n * ${TAG}\n * slow\n */\n${TEST}`, ' slow', ' fast'],
      [`/* ${TAG}\n * slow */\n${TEST}`, ' slow', ' fast'],
    ];
    // Act
    const failing = samples.filter(([text, from, to]) => !same(text, text.replace(from, to)));
    // Assert
    expect(failing).toEqual([]);
  });

  it('[DOC-016] the options take any text, so a `*` line after their marker is their value and code', () => {
    const text = `/**\n * ${ENVIRONMENT}-options\n * {"a": 1}\n */\n${TEST}`;
    expect(same(text, text.replace('"a": 1', '"a": 2'))).toBe(false);
  });

  it('[DOC-016] a tag may start with `/`, so a `//slow` line in the same comment is its value', () => {
    const text = `/* ${TAG}\n// slow */\n${TEST}`;
    expect(same(text, text.replace('// slow', '//slow'))).toBe(false);
  });

  it('[DOC-016] a line after a marker keeps its opening `*`, `//`, `/` or `#`, which decides the value', () => {
    // Arrange: `A` after the first marker is the environment, while `* A`, `// A` and `#A` hold none
    const value = (start) => `/** ${ENVIRONMENT}\n   ${start}A ${ENVIRONMENT}\n */\n${TEST}`;
    const tag = (start) => `/* ${TAG}\n   ${start}x ${TAG} y */\n${TEST}`;
    const pairs = [...['* ', '// ', '#'].map((start) => [value(''), value(start)]), [tag(''), tag('/')]];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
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

  it('[DOC-016] a comment that another tool reads whole and that ends with a marker makes the file one piece', () => {
    // Arrange: ESLint, TypeScript or a bundler reads each of these comments, and Vitest still reads on past its end
    const pairs = [
      [
        `// eslint-disable -- // ${TAG}\n// A note.\n${TEST}`,
        `// eslint-disable -- // ${TAG}\n//slow\n${TEST}`,
      ],
      [
        `// @ts-nocheck - ${ENVIRONMENT}\njsdom;\n${TEST}`,
        `// @ts-nocheck - ${ENVIRONMENT}\n// A note.\njsdom;\n${TEST}`,
      ],
      [`//! ${ENVIRONMENT}\njsdom;\n${TEST}`, `//! ${ENVIRONMENT}\n// A note.\njsdom;\n${TEST}`],
      [`// @preserve // ${TAG}\n// A note.\n${TEST}`, `// @preserve // ${TAG}\n//slow\n${TEST}`],
      [
        `/// <reference types="node" /> ${ENVIRONMENT}\njsdom;\n`,
        `/// <reference types="node" /> ${ENVIRONMENT}\n// A note.\njsdom;\n`,
      ],
      [`//// @ts-ignore ${ENVIRONMENT}\njsdom;\n`, `//// @ts-ignore ${ENVIRONMENT}\n// A note.\njsdom;\n`],
      [
        `/* global a -- ${ENVIRONMENT}-options */ /* A note. */\n${TEST}`,
        `/* global a -- ${ENVIRONMENT}-options */\n${TEST}`,
      ],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] options on a line of their own inside a header end with that line', () => {
    const text = `/**\n * A sample.\n * ${ENVIRONMENT}-options {"a": 1}\n */\n${TEST}`;
    expect(same(text, text.replace('A sample.', 'A harmless sample.'))).toBe(true);
    expect(same(text, text.replace('"a": 1', '"a": 2'))).toBe(false);
  });
});

describe('[DOC-016] a Vitest marker in a file Vitest does not read', () => {
  it('[DOC-016] a comment that ends with a marker is code, and the rest of the file is compared as usual', () => {
    // Arrange: Vitest reads only test files, which are scripts, so no value of its can lie past these comments
    const samples = [
      ['config/a.yaml', `# see ${ENVIRONMENT}\nkey: 1\n# A note.\nother: 2\n`],
      ['scripts/a.sh', `#!/bin/sh\n# the ${TAG}\necho 1\n# A note.\n`],
      ['a.css', `/* ${ENVIRONMENT}-options {} */ .a {}\n/* A note. */\n.b {}\n`],
    ];
    // Act
    const failing = samples.filter(
      ([path, text]) => !sameAt(path, text, text.replace('A note.', 'A longer note.')),
    );
    // Assert
    expect(failing).toEqual([]);
    expect(sameAt('scripts/a.sh', samples[1][1], samples[1][1].replace('the ', 'a '))).toBe(false);
  });
});
