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
 *     `ownLine`. A CSS `/* prettier-ignore *\/` acts on the next rule wherever it stands, so it is not.
 *   - The markers a tool finds anywhere in a comment (the Vitest and Jest environment, Vitest's module tag, the
 *     pure-call notes, Vite's import note, the JSX pragmas, TypeScript's check and no-check notes) make only the lines
 *     that hold them code; the rest of such a comment is prose. A comment that a bundler keeps whole in its output
 *     (`/*!`, `//!`, a licence or preserve tag) is code as a whole, and so is an import note of webpack or Turbopack
 *     (a key such as webpack's chunk name, followed by a colon): webpack runs the whole comment as the properties of
 *     an object.
 *   - Vitest reads the value of the environment, its options and a module tag after white space, and a line break is
 *     white space. So when such a marker ends its line, the next line that is not blank, and the blank lines before
 *     it, are code too if the value can start there: a name for the environment and the tag, any text for the
 *     options. A `//` or `*` that opens that line stops Vitest's white space, so for the name it holds no value and
 *     stays prose. A `//` comment that ends with such a marker would take its value from the code on the line below
 *     it; the reader does not follow it there.
 *   - Vitest reads a module tag only right after `//` or `*` and white space, line breaks included. A tag it cannot
 *     read keeps its line as code with a note that says so, so adding or removing the `*` before it is a change.
 *   - A `#` comment that is nothing but a release (`# v7.0.1`) is a directive: the workflow check and Dependabot
 *     read it after an action pinned by commit.
 *   - When in doubt the rule leans to a directive: a directive mistaken for prose could hide a change of what a
 *     tool does, while prose mistaken for a directive only makes the proof stricter.
 * Collaborators: ./codeView.mjs and ./sourceComments.mjs (the callers), ../../dependency-check/checkWorkflows.mjs
 *   (reads the release comment).
 * Tests: tools/doc-lint/test/commentDirectives.test.mjs, tools/doc-lint/test/directiveScope.test.mjs,
 *   tools/doc-lint/test/vitestMarkers.test.mjs
 */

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
/** Markers a tool finds anywhere in a comment; only the lines that hold them are code. */
const MARKERS = [
  /@(?:vitest|jest)-environment\b/,
  /@module-tag\b/,
  /[#@]__(?:PURE|NO_SIDE_EFFECTS)__/,
  /@vite-ignore\b/,
  /@jsx(?:ImportSource|Runtime|Frag)?\b/,
  /@ts-(?:nocheck|check)\b/,
];
/** Vitest's markers that take a value after white space, each when it ends its line, with what may start the value. */
const VALUE_AFTER = [
  [/@(?:vitest|jest)-environment-options\s*$/, /^\S/],
  [/@(?:vitest|jest)-environment\s*$/, /^[\w-]/],
  [/@module-tag\s*$/, /^[\w\-/]/],
];
/** Vitest's module tag. */
const MODULE_TAG = /@module-tag\b/g;
/** TypeScript's triple-slash directives. */
const TRIPLE_SLASH = /^\/\/\/\s*<(?:reference|amd-module|amd-dependency)\b/;
/** A comment that bundlers keep as a legal notice: `/*!` or `//!`. */
const LEGAL = /^\/[*/]!/;
/** A release named after a pinned action, as the workflow check asks for it. */
const RELEASE = /^v\d+(?:\.\d+){0,3}(?:[-+][0-9A-Za-z.-]+)?$/;
/** JavaScript's line terminators, which also end a line of a comment. */
const LINE_END = /\r\n|[\n\r\u2028\u2029]/;

/** The same, kept by `split` as parts of their own between the lines. */
const LINE_PARTS = /(\r\n|[\n\r\u2028\u2029])/;

/** A line of a comment without its markers, its whitespace collapsed. */
const bareLine = (line) =>
  line
    .replace(/^[\s*/#]*/, '')
    .replace(/\*\/\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();

/** A line that holds a marker's value, with its whitespace collapsed: a `*` or `/` that opens it is part of it. */
const valueLine = (line) =>
  line
    .replace(/\*\/\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Whether a line of a comment holds a module tag that Vitest does not read: no `//` or `*` before it. */
const unreadTag = (text, line) =>
  [...line.text.matchAll(MODULE_TAG)].some((match) => {
    const before = text.slice(0, line.offset + match.index).trimEnd();
    return !before.endsWith('*') && !before.endsWith('//');
  });

/** The lines of a comment that hold a marker, or the value of one that ends its line, with their code text. */
function markedLines(text) {
  const lines = [];
  let offset = 0;
  for (const part of text.split(LINE_PARTS)) {
    if (!LINE_END.test(part)) lines.push({ offset, text: part });
    offset += part.length;
  }
  const marker = (line) => MARKERS.some((rule) => rule.test(line.text));
  const code = new Set();
  lines.forEach((line, index) => {
    if (!marker(line)) return;
    code.add(index);
    const value = VALUE_AFTER.find(([rule]) => rule.test(line.text))?.[1];
    let next = index + 1;
    while (value && /^\s*$/.test(lines[next]?.text ?? '-')) next += 1;
    if (value?.test(lines[next]?.text.trimStart() ?? ''))
      for (let at = index + 1; at <= next; at += 1) code.add(at);
  });
  return [...code]
    .sort((a, b) => a - b)
    .map((index) => {
      const line = lines[index];
      if (!marker(line)) return { offset: line.offset, text: valueLine(line.text) };
      const note = unreadTag(text, line) ? ' (a tag Vitest does not read)' : '';
      return { offset: line.offset, text: `${bareLine(line.text)}${note}` };
    });
}

/**
 * What in a comment steers a tool.
 * @param {string} text - One comment exactly as written, its markers included (`// …`, `/* … *\/`, `# …`).
 * @returns {{lineScoped: boolean, codeLines: {offset: number, text: string}[] | null, ownLine?: boolean} | null}
 *   Null for prose. Otherwise whether the directive acts on its own line or the next one, the lines that are code
 *   (each with the offset it starts at in `text`, and its text with its whitespace collapsed: a marker's line
 *   without the comment markers, and with a note when it holds a module tag Vitest does not read) or null when the
 *   whole comment is code, and for a line-scoped directive whether, after code on its line, it acts on that line only.
 */
export function directiveOf(text) {
  const raw = text.trim();
  const whole = { lineScoped: false, codeLines: null };
  if (TRIPLE_SLASH.test(raw) || LEGAL.test(raw) || KEPT_WHOLE.some((marker) => marker.test(raw)))
    return whole;
  const block = raw.startsWith('/*');
  const hash = raw.startsWith('#');
  const body = (hash ? raw.slice(1) : raw.slice(2)).replace(/\*\/$/, '');
  const opening = body.trimStart();
  if (LINE_SCOPED.some((rule) => rule.test(opening))) {
    const ownLine = OWN_LINE.test(opening) || (raw.startsWith('//') && SCRIPT_OWN_LINE.test(opening));
    return { lineScoped: true, codeLines: null, ownLine };
  }
  if (WHOLE.some((rule) => rule.test(opening))) return whole;
  if (block && BLOCK_OPENING.test(opening)) return whole;
  if (hash && RELEASE.test(opening.trimEnd())) return whole;
  const lines = body.split(LINE_END);
  if (lines.some((line) => ANY_LINE.test(line.replace(/^[\s*/]*/, '')))) {
    return { lineScoped: true, codeLines: null, ownLine: false };
  }
  const marked = markedLines(text);
  return marked.length > 0 ? { lineScoped: false, codeLines: marked } : null;
}

/**
 * Whether a comment steers a tool, as a whole or in some of its lines.
 * @param {string} text - One comment exactly as written, its markers included (`// …`, `/* … *\/`, `# …`).
 * @returns {boolean} True for a directive, false for prose.
 */
export const isDirectiveComment = (text) => directiveOf(text) !== null;
