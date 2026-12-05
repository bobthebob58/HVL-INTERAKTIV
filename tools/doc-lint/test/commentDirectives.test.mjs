/**
 * Tests of which comments steer a tool and so count as code: each form the repository uses or its tools read, and
 * prose that only mentions a tool.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf, isDirectiveComment } from '../lib/sourceComments.mjs';

// WHY: Vitest picks a test's environment from these markers wherever they stand in the file, strings included, so
// the samples build them from two parts and this file keeps running in Node.
const ENVIRONMENT = '@vitest' + '-environment';
const JEST_ENVIRONMENT = '@jest' + '-environment';

describe('[DOC-016] comments that steer a tool', () => {
  const directives = [
    '// @ts-expect-error the type is wrong upstream',
    '// @ts-ignore',
    '// @ts-nocheck',
    '// @ts-check',
    '// eslint-disable-next-line no-control-regex -- the control characters are what is removed',
    '/* eslint-disable */',
    '// eslint-disable-line no-console',
    '/* eslint-enable */',
    '/* eslint no-console: "off" */',
    '/* global hvliSaveContent -- from ./editorSaveRequests.js, loaded before this file */',
    '/* globals window, document */',
    '/* exported hvliGoToField */',
    '// prettier-ignore',
    `// ${ENVIRONMENT} jsdom`,
    `/**\n * ${ENVIRONMENT} jsdom\n */`,
    `// ${JEST_ENVIRONMENT} node`,
    `// ${ENVIRONMENT}-options {"url":"http://x"}`,
    `/** Reads the \`${ENVIRONMENT} jsdom\` line of a test. */`,
    '/* #__PURE__ */',
    '/* @__PURE__ */',
    '/* c8 ignore next */',
    '/* istanbul ignore else */',
    '/* v8 ignore next 3 */',
    '/** @jsx h */',
    '/** @jsxImportSource preact */',
    '/// <reference types="node" />',
    '/* webpackChunkName: "editor" */',
    '/* turbopackIgnore: true */',
    '/* turbopackOptional: true */',
    '/* @vite-ignore */',
    '/* stylelint-disable-next-line declaration-no-important */',
    '/* stylelint-enable */',
    '# shellcheck disable=SC2086',
    '# shellcheck source=deploy/smoke/smokeBuild.sh',
    '/*! A bundle notice that minifiers keep */',
    '/** @license MIT */',
    '/** @preserve */',
    '# v7.0.1',
    '# syntax=docker/dockerfile:1',
  ];
  const prose = [
    '// The limit, in bytes.',
    '// eslint is set up in eslint.config.mjs',
    '// global state lives in the store',
    '/**\n * globals — the stylesheet every page shares.\n */',
    '// prettier formats this file',
    '# Build the image',
    '// v2 of the format',
    '/** Vitest reads the environment of a test from a marker anywhere in its file. */',
    '/// A learner, by pseudonym.',
  ];

  it('[DOC-016] each directive form is recognised', () => {
    expect(directives.filter((text) => !isDirectiveComment(text))).toEqual([]);
  });

  it('[DOC-016] prose that only mentions a tool is not a directive', () => {
    expect(prose.filter((text) => isDirectiveComment(text))).toEqual([]);
  });

  it('[DOC-016] a reworded comment that now names a test environment changes the code: Vitest reads it anywhere', () => {
    // Arrange
    const before = "/** The page test. */\nimport { it } from 'vitest';\nit('x', () => {});\n";
    const after = before.replace('The page test.', `The page test; see the \`${ENVIRONMENT} jsdom\` note.`);
    // Act and assert
    expect(codeTokensOf('test/page.test.ts', after)).not.toEqual(codeTokensOf('test/page.test.ts', before));
  });
});
