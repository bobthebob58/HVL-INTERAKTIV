/**
 * commentDirectives — tells whether a comment steers a tool (a compiler, linter, formatter, test runner, bundler or
 * build check), and which part of it the comment-only proof must read as code.
 *
 * Why: a change of comments only leaves a program as it was, except when the comment is read by a tool:
 *      removing `@ts-expect-error` or changing an `eslint-disable` line changes what the checks accept. The proof
 *      that a change touched comments only must therefore treat these comments as code (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - Each rule reads the comment the way its tool does: ESLint's words open the comment and its configuration
 *     words (`eslint`, `global`, `globals`, `exported`, `eslint-env`) count only in a block comment; TypeScript's
 *     error tags may open any line of a comment; a source map comment opens with `#` or `@`.
 *   - A directive that acts on the line it stands on or the next one (`eslint-disable-next-line`,
 *     `eslint-disable-line`, `@ts-expect-error`, `@ts-ignore`, the coverage `ignore` forms, the stylelint line forms,
 *     `prettier-ignore`, every shellcheck directive) is line-scoped: the reader keeps its place as code too. Of these,
 *     `eslint-disable-line`, `stylelint-disable-line` and a `// prettier-ignore` line comment act only on their own
 *     line when they trail code there (prettier attaches such a comment to the node before it); they are marked
 *     `ownLine`. A CSS `/* prettier-ignore *\/` acts on the next rule wherever it stands, so it is not. These rules
 *     come first: a line-scoped comment is code as a whole and keeps its place, so it is never read as less.
 *   - The markers a tool finds anywhere in a comment (the Vitest and Jest environment, Vitest's module tag, the
 *     pure-call notes, Vite's import note, the JSX pragmas, TypeScript's check and no-check notes) make only the lines
 *     that hold them, and the line that holds the value Vitest reads after one, code; the rest of such a comment is
 *     prose (./commentMarkers.mjs says which lines, and how each is compared). A comment that a bundler keeps whole in
 *     its output (`/*!`, `//!`, a licence or preserve tag) is code as a whole, and so is an import note of webpack or
 *     Turbopack (a key such as webpack's chunk name, followed by a colon): webpack runs the whole comment as the
 *     properties of an object.
 *   - Every directive, whatever rule makes it one, says whether Vitest may read a value past the end of the comment
 *     (`open`, ./commentMarkers.mjs): an ESLint or TypeScript directive that ends with a Vitest marker is still read
 *     by Vitest. Only the caller knows the file's kind, so ./codeView.mjs heeds `open` in scripts alone, the kinds
 *     Vitest reads; a `#` comment in YAML or shell that ends with a marker word leaves the file comparable.
 *   - A `#` comment that is nothing but a release (`# v7.0.1`) is a directive: the workflow check and Dependabot
 *     read it after an action pinned by commit.
 *   - When in doubt the rule leans to a directive: a directive mistaken for prose could hide a change of what a
 *     tool does, while prose mistaken for a directive only makes the proof stricter.
 * Collaborators: ./commentMarkers.mjs (the marked lines and `open`); the callers ./codeView.mjs, ./sourceComments.mjs
 *   (which passes isDirectiveComment on) and ./buildHistoryProse.mjs, through which ./buildHistoryScan.mjs reads it;
 *   ../../dependency-check/checkWorkflows.mjs reads the release comment.
 * Tests: tools/doc-lint/test/commentDirectives.test.mjs, tools/doc-lint/test/directiveScope.test.mjs,
 *   tools/doc-lint/test/vitestMarkers.test.mjs
 */
import { LINE_PARTS, markedLines } from './commentMarkers.mjs';

/** Directives that open the comment's text and act on their own line or the next one. */
const LINE_SCOPED = [
  /^@ts-(?:expect-error|ignore)\b/,
  /^eslint-disable-(?:next-)?line(?:\s|$)/,
  /^prettier-ignore(?:\s|$)/,
  /^(?:c8|v8|istanbul) ignore\b/,
  /^stylelint-disable-(?:next-)?line(?:\s|$)/,
  /^shellcheck\s+(?:disable|enable|source|shell|source-path|external-sources)=/,
];
/** Of those, the ones that act only on the line they stand on when they trail code there. */
const OWN_LINE = /^(?:eslint|stylelint)-disable-line(?:\s|$)/;
/** One more that does so in a script's line comment: prettier attaches it to the node before it on its line. */
const SCRIPT_OWN_LINE = /^prettier-ignore(?:\s|$)/;
/** Directives that open the comment's text and act on the file or on what follows until they end. */
const WHOLE = [
  /^@ts-(?:nocheck|check)\b/,
  /^eslint-(?:disable|enable)(?:\s|$)/,
  /^prettier-ignore-(?:start|end)(?:\s|$)/,
  /^stylelint-(?:disable|enable)(?:\s|$)/,
  /^(?:syntax|escape|check)=\S/,
  /^yaml-language-server:/,
  /^[#@]\s*source(?:Mapping)?URL=/,
];
/** ESLint's configuration words, which it reads only in a block comment. */
const BLOCK_OPENING = /^(?:eslint|eslint-env|globals?|exported)(?:\s|$)/;
/** TypeScript's error tags, which may open any line of a comment, after its marker or a JSDoc line's `*`. */
const ANY_LINE = /^@ts-(?:expect-error|ignore)\b/;
/** Markers whose whole comment a bundler keeps in its output or, for webpack's import notes, runs as code. */
const KEPT_WHOLE = [/@license\b/, /@preserve\b/, /\b(?:webpack|turbopack)[A-Z]\w*\s*:/];
/** TypeScript's triple-slash directives. */
const TRIPLE_SLASH = /^\/\/\/\s*<(?:reference|amd-module|amd-dependency)\b/;
/** A comment that bundlers keep as a legal notice: `/*!` or `//!`. */
const LEGAL = /^\/[*/]!/;
/** A release named after a pinned action, as the workflow check asks for it. */
const RELEASE = /^v\d+(?:\.\d+){0,3}(?:[-+][0-9A-Za-z.-]+)?$/;

/**
 * What in a comment steers a tool.
 * @param {string} text - One comment exactly as written, its markers included (`// …`, `/* … *\/`, `# …`).
 * @returns {{lineScoped: boolean, codeLines: {offset: number, text: string}[] | null, ownLine?: boolean,
 *   open: boolean} | null} Null for prose. Otherwise whether the directive acts on its own line or the next one,
 *   the lines that are code (each with the offset it starts at in `text`, and its text as ./commentMarkers.mjs
 *   compares it) or null when the whole comment is code, for a line-scoped directive whether, after code on its
 *   line, it acts on that line only, and whether Vitest may read a value past the end of the comment.
 */
export function directiveOf(text) {
  const raw = text.trim();
  const block = raw.startsWith('/*');
  const hash = raw.startsWith('#');
  const body = (hash ? raw.slice(1) : raw.slice(2)).replace(/\*\/$/, '');
  const opening = body.trimStart();
  const { codeLines, open } = markedLines(text, block);
  const whole = { lineScoped: false, codeLines: null, open };
  if (LINE_SCOPED.some((rule) => rule.test(opening))) {
    const ownLine = OWN_LINE.test(opening) || (raw.startsWith('//') && SCRIPT_OWN_LINE.test(opening));
    return { lineScoped: true, codeLines: null, ownLine, open };
  }
  if (body.split(LINE_PARTS).some((line) => ANY_LINE.test(line.replace(/^[\s*/]*/, '')))) {
    return { lineScoped: true, codeLines: null, ownLine: false, open };
  }
  if (TRIPLE_SLASH.test(raw) || LEGAL.test(raw) || KEPT_WHOLE.some((marker) => marker.test(raw)))
    return whole;
  if (WHOLE.some((rule) => rule.test(opening))) return whole;
  if (block && BLOCK_OPENING.test(opening)) return whole;
  if (hash && RELEASE.test(opening.trimEnd())) return whole;
  return codeLines.length > 0 ? { lineScoped: false, codeLines, open } : null;
}

/**
 * Whether a comment steers a tool, as a whole or in some of its lines.
 * @param {string} text - One comment exactly as written, its markers included (`// …`, `/* … *\/`, `# …`).
 * @returns {boolean} True for a directive, false for prose.
 */
export const isDirectiveComment = (text) => directiveOf(text) !== null;
