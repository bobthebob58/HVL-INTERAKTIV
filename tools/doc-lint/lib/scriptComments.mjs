/**
 * scriptComments — reads a TypeScript or JavaScript file with TypeScript's own parser: where its comments are, the
 * tokens of its code, and whether the parser read it soundly.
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
 *   - JSX text is a token exactly as written. Text of spaces, tabs and line breaks with at least one line break is
 *     dropped, as JSX drops it. A JSX child `{…}` that holds only comments is a comment: its braces are not tokens.
 *     An empty `{}` stays code.
 *   - A shebang line is code: TypeScript skips it as trivia, so it is the first token, as written.
 *   - A token that a line break separates from the token before it starts with `\n`. JavaScript reads a comment
 *     that holds a line break as a line break, and a line break changes what some code means: after `return`,
 *     `throw`, `break`, `continue`, `yield`, `async`, `declare` or `type`, and before a postfix `++` or `--`. So a
 *     comment that gains or loses a line break between two tokens changes the code; a reworded comment that keeps
 *     its line breaks does not. A closing bracket, a comma, a semicolon and the end of a template's `${…}` carry
 *     no mark, since no line break before them changes the meaning; neither does the first token of the file.
 *     This is stricter than JavaScript: a comment reflowed between two tokens of one statement is a change.
 *   - The reading is sound only when the parser reports no error and nothing but comments and ECMAScript white
 *     space or line terminators stands between the tokens. TypeScript also skips U+0085 and U+200B as white space,
 *     which JavaScript does not, and recovers from conflict markers and unclosed comments; each makes it unsound.
 *   - The walk keeps its own stack, so a deeply nested expression cannot exhaust the call stack.
 * Collaborators: typescript (the parser); the callers ./codeView.mjs (readScript) and ./sourceComments.mjs
 *   (SCRIPT_KINDS, which chooses the files read as scripts).
 * Tests: tools/doc-lint/test/sourceComments.test.mjs, tools/doc-lint/test/scriptSoundness.test.mjs,
 *   tools/doc-lint/test/scriptCommentEdges.test.mjs, tools/doc-lint/test/sourceCommentsRepo.test.mjs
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

const { FirstJSDocNode, LastJSDocNode, FirstNode, JsxText, JsxExpression, JsxElement, JsxFragment } =
  ts.SyntaxKind;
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
/** ECMAScript's white space and line terminators: all that may stand between two tokens besides comments. */
const SPACE = /^[\t\v\f \u00A0\uFEFF\p{Zs}\n\r\u2028\u2029]*$/u;

/** Whether a node is a JSX child `{…}` with no expression and something other than white space inside. */
const commentOnlyChild = (node, source, text) =>
  node.kind === JsxExpression &&
  node.expression === undefined &&
  (node.parent?.kind === JsxElement || node.parent?.kind === JsxFragment) &&
  !SPACE.test(text.slice(node.getStart(source) + 1, node.end - 1));

/** The tokens of the tree in file order, JSDoc nodes left out; `dropped` for the braces of a comment-only child. */
function leavesOf(source, text) {
  const leaves = [];
  const stack = [{ node: source, dropped: false }];
  while (stack.length > 0) {
    const { node, dropped } = stack.pop();
    if (node.kind >= FirstJSDocNode && node.kind <= LastJSDocNode) continue;
    if (node.kind < FirstNode) {
      leaves.push({ node, dropped });
      continue;
    }
    const drop = dropped || commentOnlyChild(node, source, text);
    const children = node.getChildren(source);
    for (let index = children.length - 1; index >= 0; index -= 1)
      stack.push({ node: children[index], dropped: drop });
  }
  return leaves;
}

/** The comments around each token, once per position, in file order. */
function commentRangesOf(text, leaves) {
  const found = new Map();
  const keep = (ranges) => ranges?.forEach((range) => found.set(range.pos, range));
  leaves.forEach(({ node }, index) => {
    if (node.kind === JsxText) return;
    keep(ts.getLeadingCommentRanges(text, node.pos));
    if (leaves[index + 1]?.node.kind !== JsxText) keep(ts.getTrailingCommentRanges(text, node.end));
  });
  return [...found.values()]
    .sort((a, b) => a.pos - b.pos)
    .map((range) => ({
      pos: range.pos,
      end: range.end,
      single: range.kind === ts.SyntaxKind.SingleLineCommentTrivia,
    }));
}

/** Whether only comments and ECMAScript white space stand outside the spans, which are in file order. */
function onlySpaceBetween(text, spans, comments) {
  let [at, next] = [0, 0];
  for (const [start, end] of spans) {
    for (; next < comments.length && comments[next].end <= start; next += 1) {
      if (comments[next].pos < at) continue;
      if (!SPACE.test(text.slice(at, comments[next].pos))) return false;
      at = comments[next].end;
    }
    if (!SPACE.test(text.slice(at, start))) return false;
    at = Math.max(at, end);
  }
  return true;
}

/**
 * Reads a script file.
 * @param {string} path - The file's path; TypeScript uses it only in messages.
 * @param {string} text - The file's text.
 * @param {number} scriptKind - One of `SCRIPT_KINDS`.
 * @returns {{comments: {pos: number, end: number, single: boolean}[], tokens: {pos: number, end: number,
 *   text: string}[], sound: boolean}} The comments (`single` for a `//` comment), the code tokens with their
 *   offsets in file order (one that follows a line break starts with `\n`), and whether the reading is sound.
 */
export function readScript(path, text, scriptKind) {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, scriptKind);
  const leaves = leavesOf(source, text);
  const comments = commentRangesOf(text, leaves);
  const shebang = /^#!.*/.exec(text)?.[0];
  const tokens = shebang ? [{ pos: 0, end: shebang.length, text: shebang }] : [];
  const spans = shebang ? [[0, shebang.length]] : [];
  // WHY: a line break is looked for only after the token just before, kept or dropped, so the line breaks inside a
  // dropped blank JSX text, which JSX drops too, mark nothing; the file's first token has none before it (-1).
  let previousEnd = shebang ? shebang.length : -1;
  for (const { node, dropped } of leaves) {
    const start = node.kind === JsxText ? node.pos : node.getStart(source);
    const value = text.slice(start, node.end);
    spans.push([start, node.end]);
    const blankText = node.kind === JsxText && /^[ \t\r\n]*$/.test(value) && /[\r\n]/.test(value);
    if (!dropped && !blankText && value !== '') {
      const broken =
        previousEnd >= 0 && !CLOSING.has(node.kind) && LINE_BREAK.test(text.slice(previousEnd, start));
      tokens.push({ pos: start, end: node.end, text: broken ? `\n${value}` : value });
    }
    previousEnd = node.end;
  }
  const sound = source.parseDiagnostics.length === 0 && onlySpaceBetween(text, spans, comments);
  return { comments, tokens, sound };
}
