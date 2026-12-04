/**
 * scriptComments — reads a TypeScript or JavaScript file with TypeScript's own parser: where its comments are, and
 * the tokens of its code.
 *
 * Why: a comment cannot be found reliably with a pattern. `//` and `/*` also stand in regular expressions,
 *      strings, templates and JSX text, and only a parser knows which is which. TypeScript is already a dependency
 *      of the repository and parses every kind of script it holds (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - The code tokens are the leaves of the syntax tree, read with `getChildren`, which also gives the punctuation.
 *     JSDoc nodes are skipped: `getChildren` lists them too, but they lie over comments, not code.
 *   - The comments are the leading and trailing comment ranges around every token, kept once per position, the
 *     ones before the end of the file included. JSX text is never scanned for comments, and neither is the gap
 *     just before it: a `//` there is text on the page.
 *   - JSX text is reduced the way JSX itself reads it: each line trimmed where it meets a line break, empty lines
 *     dropped, the rest joined with one space. Text of spaces with a line break is then empty and dropped.
 *   - A shebang line is code: TypeScript skips it as trivia, so it is added as the first token.
 *   - A token that a line break separates from the token before it starts with `\n`. JavaScript reads a comment
 *     that holds a line break as a line break, and a line break changes what some code means: after `return`,
 *     `throw`, `break`, `continue`, `yield`, `async`, `declare` or `type`, and before a postfix `++` or `--`. So a
 *     comment that gains or loses a line break between two tokens changes the code; a reworded comment that keeps
 *     its line breaks does not. A closing bracket, a comma, a semicolon and the end of a template's `${…}` carry
 *     no mark, since no line break before them changes the meaning; neither does the first token of the file.
 *   - The walk keeps its own stack, so a deeply nested expression cannot exhaust the call stack.
 * Collaborators: typescript (the parser), ./sourceComments.mjs (the only caller).
 * Tests: tools/doc-lint/test/sourceComments.test.mjs, tools/doc-lint/test/sourceCommentKinds.test.mjs,
 *   tools/doc-lint/test/scriptCommentEdges.test.mjs
 */
import ts from 'typescript';

/** The script kind TypeScript parses each file ending as; `.js` files may hold JSX, which the JS kind allows. */
export const SCRIPT_KINDS = {
  '.ts': ts.ScriptKind.TS,
  '.mts': ts.ScriptKind.TS,
  '.cts': ts.ScriptKind.TS,
  '.tsx': ts.ScriptKind.TSX,
  '.js': ts.ScriptKind.JS,
  '.mjs': ts.ScriptKind.JS,
  '.cjs': ts.ScriptKind.JS,
  '.jsx': ts.ScriptKind.JSX,
};

const { FirstJSDocNode, LastJSDocNode, FirstNode, JsxText, SingleLineCommentTrivia } = ts.SyntaxKind;
/** The tokens before which a line break never changes what the code means. */
const CLOSING = new Set([
  ts.SyntaxKind.CloseParenToken,
  ts.SyntaxKind.CloseBracketToken,
  ts.SyntaxKind.CloseBraceToken,
  ts.SyntaxKind.CommaToken,
  ts.SyntaxKind.SemicolonToken,
  ts.SyntaxKind.TemplateMiddle,
  ts.SyntaxKind.TemplateTail,
]);
/** JavaScript's line terminators. */
const LINE_BREAK = /[\n\r\u2028\u2029]/;

/** The tokens of the tree in file order, JSDoc nodes left out. */
function leavesOf(source) {
  const leaves = [];
  const stack = [source];
  while (stack.length > 0) {
    const node = stack.pop();
    if (node.kind >= FirstJSDocNode && node.kind <= LastJSDocNode) continue;
    if (node.kind < FirstNode) {
      leaves.push(node);
      continue;
    }
    const children = node.getChildren(source);
    for (let index = children.length - 1; index >= 0; index -= 1) stack.push(children[index]);
  }
  return leaves;
}

/** JSX text as JSX reads it: lines trimmed at their breaks, empty ones dropped, the rest joined by one space. */
function jsxTextValue(raw) {
  const lines = raw.split(/\r\n|\r|\n/);
  return lines
    .map((line, index) => {
      const start = index > 0 ? line.trimStart() : line;
      return index < lines.length - 1 ? start.trimEnd() : start;
    })
    .filter((line) => line !== '')
    .join(' ')
    .replace(/\s+/g, ' ');
}

/** The comments around each token, once per position, in file order. */
function commentRangesOf(text, leaves) {
  const found = new Map();
  const keep = (ranges) => ranges?.forEach((range) => found.set(range.pos, range));
  leaves.forEach((leaf, index) => {
    if (leaf.kind === JsxText) return;
    keep(ts.getLeadingCommentRanges(text, leaf.pos));
    if (leaves[index + 1]?.kind !== JsxText) keep(ts.getTrailingCommentRanges(text, leaf.end));
  });
  return [...found.values()]
    .sort((a, b) => a.pos - b.pos)
    .map((range) => ({ pos: range.pos, end: range.end, single: range.kind === SingleLineCommentTrivia }));
}

/**
 * Reads a script file.
 * @param {string} path - The file's path; TypeScript uses it only in messages.
 * @param {string} text - The file's text.
 * @param {number} scriptKind - One of `SCRIPT_KINDS`.
 * @returns {{comments: {pos: number, end: number, single: boolean}[], tokens: {pos: number, text: string}[]}}
 *   The comments (`single` for a `//` comment) and the code tokens, each with its offset, in file order; a token
 *   that follows a line break starts with `\n`.
 */
export function readScript(path, text, scriptKind) {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, false, scriptKind);
  const leaves = leavesOf(source);
  const tokens = [];
  const shebang = /^#!.*/.exec(text);
  if (shebang) tokens.push({ pos: 0, text: shebang[0].trim() });
  // WHY: the end of the token before, whether it was kept or not; -1 before the first, which has none.
  let previousEnd = shebang ? shebang[0].length : -1;
  for (const leaf of leaves) {
    const jsx = leaf.kind === JsxText;
    const start = jsx ? leaf.pos : leaf.getStart(source);
    const value = jsx ? jsxTextValue(text.slice(leaf.pos, leaf.end)) : leaf.getText(source);
    const broken =
      previousEnd >= 0 && !CLOSING.has(leaf.kind) && LINE_BREAK.test(text.slice(previousEnd, start));
    if (value !== '') tokens.push({ pos: start, text: broken ? `\n${value}` : value });
    previousEnd = leaf.end;
  }
  return { comments: commentRangesOf(text, leaves), tokens };
}
