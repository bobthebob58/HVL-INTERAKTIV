/**
 * Tests of the comment reader for the file kinds other than TypeScript: CSS, shell, YAML, Dockerfiles and Prisma
 * schemas, each read by a reader of its own, and the JavaScript and module variants of the script kinds.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf, commentsOf } from '../lib/sourceComments.mjs';

/** A comment entry as `commentsOf` gives it; a directive is code. */
const entry = (line, text, directive = false, code = directive) => ({ line, text, directive, code });

/** The view of a file read by line, its pieces joined: the lines that stay, without the prose comments. */
const viewText = (path, text) => codeTokensOf(path, text).join('');

describe('[DOC-016] CSS', () => {
  const css = [
    '/* The page. */',
    '.a::before { content: "/* not a comment */"; }',
    '.b { color: red; } /* trailing */',
    '/* stylelint-disable-next-line declaration-no-important */',
    '.c { color: blue !important; }',
  ].join('\n');

  it('[DOC-016] block comments are found; a string that holds one is code', () => {
    expect(commentsOf('src/page.css', css)).toEqual([
      entry(1, '/* The page. */'),
      entry(3, '/* trailing */'),
      entry(4, '/* stylelint-disable-next-line declaration-no-important */', true),
    ]);
  });

  it('[DOC-016] the code is the text without its prose comments, in words; a quoted string stays as written', () => {
    // Act
    const view = viewText('src/page.css', css);
    // Assert
    expect(view).toBe(
      [
        '.a::before { content: "/* not a comment */"; }',
        '.b { color: red; }',
        '/* stylelint-disable-next-line declaration-no-important */',
        '.c { color: blue !important; }',
      ].join('\n'),
    );
    expect(codeTokensOf('src/page.css', css)).toContain('red;');
    expect(codeTokensOf('src/page.css', css.replace('The page.', 'The whole page.'))).toEqual(
      codeTokensOf('src/page.css', css),
    );
  });
});

describe('[DOC-016] shell', () => {
  const shell = [
    '#!/usr/bin/env bash',
    '# Builds the image.',
    '# Second line.',
    'set -euo pipefail',
    'echo "a # not a comment" # but this is',
    'count=${#items[@]}',
    "cat <<'TEXT'",
    '# inside a here-document',
    'TEXT',
    '# shellcheck source=lib.sh',
    '. lib.sh',
  ].join('\n');

  it('[DOC-016] a # where a word starts is a comment; one after code, the shebang and a here-document are code', () => {
    // Act
    const comments = commentsOf('deploy/build.sh', shell);
    const view = viewText('deploy/build.sh', shell);
    // Assert
    expect(comments).toEqual([
      entry(2, '# Builds the image.\n# Second line.'),
      entry(5, '# but this is', false, true),
      entry(10, '# shellcheck source=lib.sh', true),
    ]);
    expect(view).toBe(shell.replace('# Builds the image.\n# Second line.\n', ''));
  });
});

describe('[DOC-016] YAML', () => {
  const yaml = [
    '# The workflow.',
    'name: ci # trailing',
    'jobs:',
    '  test:',
    '    steps:',
    '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1',
    '      - run: |',
    '          # a line of the block, not a comment',
    '          npm test',
    "      - name: it's here # a comment",
    "        with: { note: 'a # b' }",
  ].join('\n');

  it('[DOC-016] comments are found outside quotes and outside a block scalar; a pinned version names the action', () => {
    expect(commentsOf('.github/workflows/ci.yml', yaml)).toEqual([
      entry(1, '# The workflow.'),
      entry(2, '# trailing'),
      entry(6, '# v7.0.1', true),
      entry(10, '# a comment'),
    ]);
  });

  it('[DOC-016] a reworded comment leaves the code; indentation, a block line and the pinned version are code', () => {
    // Act
    const tokens = (text) => codeTokensOf('.github/workflows/ci.yml', text);
    const reworded = yaml.replace('# The workflow.', '# The checks that run on each change.');
    const changed = [
      yaml.replace('    steps:', '  steps:'),
      yaml.replace('# a line of the block', '# another line of the block'),
      yaml.replace('# v7.0.1', '# v7.0.2'),
    ].map(tokens);
    // Assert
    expect(tokens(reworded)).toEqual(tokens(yaml));
    expect(viewText('.github/workflows/ci.yml', yaml)).toContain("with: { note: 'a # b' }");
    expect(changed.filter((list) => JSON.stringify(list) === JSON.stringify(tokens(yaml)))).toEqual([]);
  });
});

describe('[DOC-016] Dockerfile', () => {
  it('[DOC-016] only a # that opens a line is a comment; elsewhere it is an argument', () => {
    // Arrange
    const docker = [
      '# syntax=docker/dockerfile:1',
      '# The server image.',
      'FROM node:24 AS base',
      "RUN npm query '#tsx, #tsx *' \\",
      '    && echo done # the shell reads this',
      'ENV A=b # part of the value',
    ].join('\n');
    // Act
    const comments = commentsOf('deploy/Dockerfile', docker);
    const view = viewText('deploy/Dockerfile', docker);
    // Assert
    expect(comments).toEqual([
      entry(1, '# syntax=docker/dockerfile:1', true),
      entry(2, '# The server image.'),
    ]);
    expect(view).toBe(docker.replace('# The server image.\n', ''));
  });
});

describe('[DOC-016] Prisma', () => {
  it('[DOC-016] // and /// are prose comments; a string that holds // is code; a line break counts', () => {
    // Arrange
    const prisma = [
      '/// A learner, by pseudonym.',
      'model Learner {',
      '  key String @id // the keyed pseudonym',
      '  note String @default("// not a comment")',
      '}',
    ].join('\n');
    // Act and assert
    expect(commentsOf('apps/server/prisma/schema.prisma', prisma)).toEqual([
      entry(1, '/// A learner, by pseudonym.'),
      entry(3, '// the keyed pseudonym'),
    ]);
    expect(viewText('apps/server/prisma/schema.prisma', prisma)).toBe(
      prisma.replace('/// A learner, by pseudonym.\n', '').replace(' // the keyed pseudonym', ''),
    );
    expect(codeTokensOf('a.prisma', 'a String\nb Int')).not.toEqual(
      codeTokensOf('a.prisma', 'a String b Int'),
    );
  });
});

describe('[DOC-016] the JavaScript and module variants', () => {
  it('[DOC-016] .js, .mjs, .cjs, .jsx, .mts and .cts are read by the script reader', () => {
    // Arrange
    const samples = {
      'a.js': 'const r = /\\/\\*/; // note',
      'a.mjs': 'export const r = /\\/\\*/; // note',
      'a.cjs': 'module.exports = 1; // note',
      'a.jsx': 'const v = <b>// text</b>; // note',
      'a.mts': 'export type T = string; // note',
      'a.cts': 'const t: number = 1; // note',
    };
    // Act
    const found = Object.entries(samples).map(([path, text]) => commentsOf(path, text));
    // Assert
    expect(found).toEqual(Object.keys(samples).map(() => [entry(1, '// note')]));
    expect(codeTokensOf('a.jsx', samples['a.jsx'])).toContain('// text');
  });
});
