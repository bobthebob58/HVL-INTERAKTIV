/**
 * commentDirectives — tells whether a comment steers a tool (a compiler, linter, formatter, test runner, bundler or
 * build check) and so counts as code, not as prose.
 *
 * Why: a change of comments only leaves a program as it was, except when the comment is read by a tool:
 *      removing `@ts-expect-error` or changing an `eslint-disable` line changes what the checks accept. The proof
 *      that a change touched comments only must therefore treat these comments as code (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - Each rule reads the comment the way its tool does: ESLint's words open the comment and its configuration
 *     words (`eslint`, `global`, `globals`, `exported`, `eslint-env`) count only in a block comment; TypeScript's
 *     and JSX's tags may open any line of a comment; bundler markers such as the license tag or the pure-call
 *     note count wherever they stand, and so do the test environment markers of Vitest and Jest (with their
 *     `-options` form), since Vitest reads them anywhere in a test file, prose included.
 *   - A `#` comment that is nothing but a release (`# v7.0.1`) is a directive: the workflow check and Dependabot
 *     read it after an action pinned by commit.
 *   - When in doubt the rule leans to a directive: a directive mistaken for prose could hide a change of what a
 *     tool does, while prose mistaken for a directive only makes the proof stricter.
 * Collaborators: ./sourceComments.mjs (the only caller), ../../dependency-check/checkWorkflows.mjs (reads the
 *   release comment).
 * Tests: tools/doc-lint/test/commentDirectives.test.mjs
 */

/** Directives that open the comment's text, right after its marker (`//`, `/*` or `#`) and any spaces. */
const OPENING = [
  /^@ts-(?:expect-error|ignore|nocheck|check)\b/,
  /^eslint-(?:disable|enable)(?:-next-line|-line)?(?:\s|$)/,
  /^prettier-ignore(?:-start|-end)?(?:\s|$)/,
  /^(?:c8|v8|istanbul) ignore\b/,
  /^stylelint-(?:disable|enable)(?:-next-line|-line)?(?:\s|$)/,
  /^shellcheck\s+(?:disable|enable|source|shell)=/,
  /^(?:syntax|escape|check)=\S/,
  /^yaml-language-server:/,
];
/** ESLint's configuration words, which it reads only in a block comment. */
const BLOCK_OPENING = /^(?:eslint|eslint-env|globals?|exported)(?:\s|$)/;
/** Tags that may open any line of a comment, after its marker or a JSDoc line's `*`. */
const ANY_LINE = /^@(?:jsx(?:ImportSource|Runtime|Frag)?\s|ts-(?:expect-error|ignore|nocheck|check)\b)/;
/** Markers that count wherever they stand in the comment. */
const ANYWHERE = [
  /@(?:vitest|jest)-environment(?:-options)?\s/,
  /[#@]__(?:PURE|NO_SIDE_EFFECTS)__/,
  /@license\b/,
  /@preserve\b/,
  /\bwebpack[A-Z]\w*\s*:/,
  /@vite-ignore\b/,
];
/** TypeScript's triple-slash directives. */
const TRIPLE_SLASH = /^\/\/\/\s*<(?:reference|amd-module|amd-dependency)\b/;
/** A comment that bundlers keep as a legal notice: `/*!` or `//!`. */
const LEGAL = /^\/[*/]!/;
/** A release named after a pinned action, as the workflow check asks for it. */
const RELEASE = /^v\d+(?:\.\d+){0,3}(?:[-+][0-9A-Za-z.-]+)?$/;

/**
 * Whether a comment steers a tool and therefore counts as code.
 * @param {string} text - One comment exactly as written, its markers included (`// …`, `/* … *\/`, `# …`).
 * @returns {boolean} True for a directive, false for prose.
 */
export function isDirectiveComment(text) {
  const raw = text.trim();
  if (TRIPLE_SLASH.test(raw) || LEGAL.test(raw) || ANYWHERE.some((marker) => marker.test(raw))) return true;
  const block = raw.startsWith('/*');
  const hash = raw.startsWith('#');
  const body = (hash ? raw.slice(1) : raw.slice(2)).replace(/\*\/$/, '');
  const opening = body.trimStart();
  if (OPENING.some((rule) => rule.test(opening))) return true;
  if (block && BLOCK_OPENING.test(opening)) return true;
  if (hash && RELEASE.test(opening.trimEnd())) return true;
  return body.split('\n').some((line) => ANY_LINE.test(line.replace(/^[\s*/]*/, '')));
}
