/**
 * Tests of how the build-history scan reads a comment that steers a tool (D-206): of a comment where only the lines
 * that hold a marker are code, the rest is read as prose; a comment that opens with a directive is not read; one
 * that only a later line makes a directive (a notice marker named, a TypeScript tag further down) is read whole.
 *
 * Spec: DOC-015, DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { withoutCodeLines } from '../lib/buildHistoryProse.mjs';
import { checkHistory as check, makeHistoryRepo as makeRepo, OVER } from './buildHistoryRepo.mjs';
import { removeTempRepos } from './tempRepo.mjs';

afterAll(removeTempRepos);
// WHY: the check reads this file too, so the samples of history are put together here and never written out whole.
const SESSION = ['Session', '6'].join(' ');
const STEP = ['step', '62'].join(' ');

/** A module header with one line of its own and one line of build history, then a line of code. */
const header = (line) =>
  [
    '/**',
    ' * sample — a sample file.',
    ` * ${line}`,
    ` * Built in ${SESSION}.`,
    ' */',
    'export const a = 1;',
    '',
  ].join('\n');

describe('[DOC-016] a comment where only the lines that hold a marker steer a tool', () => {
  it('[DOC-016] its prose is read, whether it names the marker in passing or holds it on a line of its own', () => {
    // Arrange
    const root = makeRepo({
      'apps/a/sample.config.ts': header(
        'Why: it runs under `@vitest-environment jsdom`, as it needs a document.',
      ),
      'apps/b/demo.test.ts': header('@vitest-environment jsdom'),
      'apps/c/demo.ts': header('@ts-check'),
      'apps/d/view.tsx': header('@jsxImportSource preact'),
    });
    // Act
    const found = check(root);
    // Assert
    expect(found).toEqual([
      `apps/a/sample.config.ts:4 has 1 build session labels, ${OVER}; on lines 4`,
      `apps/b/demo.test.ts:4 has 1 build session labels, ${OVER}; on lines 4`,
      `apps/c/demo.ts:4 has 1 build session labels, ${OVER}; on lines 4`,
      `apps/d/view.tsx:4 has 1 build session labels, ${OVER}; on lines 4`,
    ]);
  });

  it('[DOC-016] the line that holds the marker is not read, nor a comment that is that line alone', () => {
    const root = makeRepo({
      'apps/a/demo.test.ts':
        `/**\n * @vitest-environment jsdom ${STEP}\n * A sample test.\n */\n` +
        `// @vitest-environment jsdom ${SESSION}\nexport const a = 1;\n`,
    });
    expect(check(root)).toEqual([]);
  });

  it('[DOC-016] what is left of it counts as a bare decision number when that is all it holds', () => {
    const root = makeRepo({
      'apps/a/demo.test.ts': '/**\n * @vitest-environment jsdom\n * See D-123.\n */\n',
    });
    expect(check(root)).toEqual([
      `apps/a/demo.test.ts:1 has 1 comments that hold only a decision number, ${OVER}; on lines 1`,
    ]);
  });
});

describe('[DOC-016] a comment that steers a tool as a whole', () => {
  it('[DOC-016] is not read when it opens with the directive, though it holds the same words', () => {
    // Arrange
    const comments = [
      `/* eslint-disable no-console -- Built in ${SESSION}. */`,
      `/*\n  eslint-disable no-console -- Built in ${SESSION}.\n*/`,
      `// @ts-expect-error Built in ${SESSION}.`,
      `/**\n * @ts-ignore Built in ${SESSION}.\n */`,
      `/*! Built in ${SESSION}. */`,
      `/**\n * @license MIT\n * Built in ${SESSION}.\n */`,
    ];
    const root = makeRepo({ 'apps/a/a.ts': `${comments.join('\n')}\nexport const a = 1;\n` });
    // Act
    const found = check(root);
    // Assert
    expect(found).toEqual([]);
  });

  it('[DOC-016] is read when only a later line makes it one: a notice marker named, or a TypeScript tag', () => {
    // Arrange
    const root = makeRepo({
      'apps/a/a.ts': header('Why: a bundler keeps a `@license` notice whole.'),
      'apps/b/b.ts': header('Why: `@preserve` is kept as well.'),
      'apps/c/c.ts': header('@ts-ignore is refused here.'),
      'apps/d/d.ts': `/**\n * Built in ${SESSION}.\n * @ts-expect-error\n */\nexport const d = 1;\n`,
    });
    // Act
    const found = check(root);
    // Assert
    expect(found).toEqual([
      `apps/a/a.ts:4 has 1 build session labels, ${OVER}; on lines 4`,
      `apps/b/b.ts:4 has 1 build session labels, ${OVER}; on lines 4`,
      `apps/c/c.ts:4 has 1 build session labels, ${OVER}; on lines 4`,
      `apps/d/d.ts:2 has 1 build session labels, ${OVER}; on lines 2`,
    ]);
  });
});

describe('[DOC-016] the lines taken out of a comment', () => {
  it('[DOC-016] are the lines the directive reader lists, each from its offset to its end, and no others', () => {
    // Arrange: the reader lists the marker's line and, as a wider reader may, the line after it
    const text = '/**\n * @vitest-environment\n * jsdom\n * Built here.\n */';
    const codeLines = [
      { offset: text.indexOf(' * @vitest'), text: '@vitest-environment' },
      { offset: text.indexOf(' * jsdom'), text: 'jsdom' },
    ];
    // Act
    const prose = withoutCodeLines(text, codeLines);
    // Assert
    const blank = (line) => ' '.repeat(line.length);
    expect(prose).toBe(`/**\n${blank(' * @vitest-environment')}\n${blank(' * jsdom')}\n * Built here.\n */`);
    expect(withoutCodeLines('// a\r\n// b', [{ offset: 0, text: 'a' }])).toBe('    \r\n// b');
  });
});
