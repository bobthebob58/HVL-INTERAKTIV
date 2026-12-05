/**
 * commentMarkers — reads the markers a tool finds anywhere in a comment: which lines of the comment hold one or the
 * value Vitest reads after one, the text the comment-only proof compares for each, and whether Vitest may read such
 * a value past the end of the comment.
 *
 * Why: a marker such as Vitest's environment steers a tool from any line of a comment, so only the lines that hold
 *      one are code and the rest of the comment stays prose. Vitest reads its values with patterns that run over
 *      line breaks and on past the comment, so the proof must know where a value may lie (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - The markers (the Vitest and Jest environment and its options, Vitest's module tag, the pure-call notes, Vite's
 *     import note, the JSX pragmas, TypeScript's check and no-check notes) make only the lines that hold them code.
 *   - Vitest reads the value of the environment, its options and a module tag after white space, line breaks
 *     included. When such a marker ends its line, the next line of the comment that is not blank, and the blank lines
 *     before it, are code if the value can start there: a name for the environment, a name or `/` for the tag (so
 *     `//slow` is one), any text for the options. A `*` that opens that line starts no environment name or tag, so
 *     after those two markers the line stays prose; the options take any text, so a `* {…}` line is their value.
 *     That next line, when it is code, keeps what opens it, so a `*`, `//`, `/` or `#` there is compared: it decides
 *     whether the line holds the value. Every other line that holds a marker is compared without its comment markers.
 *   - Vitest hands the options' value, from after the white space that follows the marker to the end of its line,
 *     to JSON.parse as written, a `*\/` at the very end cut off. So that value keeps its white space: on the marker's
 *     line, on the line after a marker that ends its line, and in a comment another tool reads whole
 *     (`directiveText`). Every other run of white space is collapsed to one space, since no tool reads it.
 *   - A value Vitest may read past the end of the comment marks it `open`: after a line comment that ends with such
 *     a marker (`//slow` on the next line is a tag, and so is the first word of the code below), and after options
 *     on the line where a block comment closes, which run on to the end of that line. Any comment may be open,
 *     whatever else it is; only its caller knows whether Vitest reads the file.
 *   - Vitest reads a module tag only right after `//` or `*` and white space, line breaks included. A tag it cannot
 *     read keeps its line as code with a note that says so, so adding or removing the `*` before it is a change.
 * Collaborators: the callers ./commentDirectives.mjs (markedLines, LINE_PARTS) and ./codeView.mjs (directiveText).
 * Tests: tools/doc-lint/test/vitestMarkers.test.mjs, tools/doc-lint/test/vitestOptions.test.mjs,
 *   tools/doc-lint/test/directiveScope.test.mjs, tools/doc-lint/test/commentDirectives.test.mjs
 */

/** Markers a tool finds anywhere in a comment; only the lines that hold them are code. */
const MARKERS = [
  /@(?:vitest|jest)-environment\b/,
  /@module-tag\b/,
  /[#@]__(?:PURE|NO_SIDE_EFFECTS)__/,
  /@vite-ignore\b/,
  /@jsx(?:ImportSource|Runtime|Frag)?\b/,
  /@ts-(?:nocheck|check)\b/,
];
/** Vitest's environment options, whose value runs to the end of the line it starts on. */
const OPTIONS = /@(?:vitest|jest)-environment-options\b/;
/** The options' marker when it ends its line, so that their value starts on a later line. */
const OPTIONS_AT_END = /@(?:vitest|jest)-environment-options\s*$/;
/** Each marker that ends its line and takes a value after white space, with what may start the value. */
const VALUE_AFTER = [
  [OPTIONS_AT_END, /^\S/],
  [/@(?:vitest|jest)-environment\s*$/, /^[\w-]/],
  [/@module-tag\s*$/, /^[\w\-/]/],
];
/** The options and their value as Vitest reads it, when a value follows the marker in the same text. */
const OPTIONS_VALUE = /@(?:vitest|jest)-environment-options\s+(\S.*)/;
/** Vitest's module tag. */
const MODULE_TAG = /@module-tag\b/g;
/** JavaScript's line terminators, which also end a line of a comment; `split` keeps them as parts of their own. */
export const LINE_PARTS = /(\r\n|[\n\r\u2028\u2029])/;

const collapse = (text) => text.replace(/\s+/g, ' ').trim();

/**
 * The text of a directive as the comment-only proof compares it.
 * @param {string} text - A comment, or a line of one.
 * @returns {string} The text with every run of white space collapsed to one space, but for the value of Vitest's
 *   environment options, which stays as written, and the line break after it, which stays as `\n`.
 */
export function directiveText(text) {
  const match = OPTIONS_VALUE.exec(text);
  if (match === null) return collapse(text);
  const end = match.index + match[0].length;
  const rest = collapse(text.slice(end));
  return `${collapse(text.slice(0, end - match[1].length))} ${match[1]}${rest === '' ? '' : `\n${rest}`}`;
}

/**
 * A code line of a comment as the proof compares it: as `directiveText` says, without a closing `*\/` at its end,
 * and without its comment markers unless `keepStart`, which the line that may hold a value after a marker asks for.
 */
function bareLine(line, keepStart) {
  const bare = keepStart ? line : line.replace(/^[\s*/#]*/, '');
  // WHY: Vitest cuts `*/` off the options' value only when nothing follows it, so a space after it reaches JSON.parse.
  return OPTIONS.test(bare) ? directiveText(bare) : collapse(bare.replace(/\*\/\s*$/, ''));
}

/** Whether a line of a comment holds a module tag that Vitest does not read: no `//` or `*` before it. */
const unreadTag = (text, line) =>
  [...line.text.matchAll(MODULE_TAG)].some((match) => {
    const before = text.slice(0, line.offset + match.index).trimEnd();
    return !before.endsWith('*') && !before.endsWith('//');
  });

/**
 * The lines of a comment that a marker makes code, and whether Vitest may read a value past its end.
 * @param {string} text - One comment exactly as written, its markers included.
 * @param {boolean} block - Whether it is a block comment, which ends on its last line.
 * @returns {{codeLines: {offset: number, text: string}[], open: boolean}} The lines that hold a marker or its
 *   value, each with the offset it starts at in `text` and its text as the proof compares it (a marker's line
 *   without the comment markers, with a note when it holds a module tag Vitest does not read; the options' value
 *   as written but for the white space before it), in file order; and whether the comment is open.
 */
export function markedLines(text, block) {
  const lines = [];
  let offset = 0;
  for (const part of text.split(LINE_PARTS)) {
    if (!LINE_PARTS.test(part)) lines.push({ offset, text: part });
    offset += part.length;
  }
  const marker = (line) => MARKERS.some((rule) => rule.test(line.text));
  const closing = block ? lines.length - 1 : -1;
  const [code, exact, kept] = [new Set(), new Set(), new Set()];
  let open = false;
  lines.forEach((line, index) => {
    if (!marker(line)) return;
    code.add(index);
    const [ending, value] = VALUE_AFTER.find(([rule]) => rule.test(line.text)) ?? [];
    let next = index + 1;
    while (value && /^\s*$/.test(lines[next]?.text ?? '-')) next += 1;
    if (value) kept.add(next);
    if (value?.test(lines[next]?.text.trimStart() ?? '') === true) {
      for (let at = index + 1; at <= next; at += 1) code.add(at);
      if (ending === OPTIONS_AT_END) exact.add(next);
    }
    open ||= value !== undefined && next === lines.length;
    open ||= OPTIONS.test(line.text) && (ending === OPTIONS_AT_END ? next : index) === closing;
  });
  const codeLines = [...code]
    .sort((a, b) => a - b)
    .map((index) => {
      const line = lines[index];
      if (exact.has(index)) return { offset: line.offset, text: line.text.trimStart() };
      const note = unreadTag(text, line) ? ' (a tag Vitest does not read)' : '';
      return { offset: line.offset, text: `${bareLine(line.text, kept.has(index))}${note}` };
    });
  return { codeLines, open };
}
