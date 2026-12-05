/**
 * yamlComments — finds the comments of a YAML file with the yaml package's own lexer, and checks that taking them
 * out leaves the data as it was.
 *
 * Why: whether a `#` starts a YAML comment depends on where a value can start, on quotes that run over lines and on
 *      block scalars, which only a YAML lexer follows. The yaml package (pinned, already used by the tools) has one;
 *      parsing the text with and without the comments then proves that the lexer's comments were comments (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - A comment is a lexer token that starts with `#` and is not the text of a scalar. The lexer's control tokens
 *     (document mode, scalar start, flow end) take no room in the text; if the other tokens do not add up to the
 *     whole text, the file is one piece.
 *   - The line starts inside a scalar's text (a block scalar, or a quoted or plain scalar over several lines) are
 *     significant: a blank line there is part of the value.
 *   - `sameData` parses every document of both texts and compares what they hold; a text with a parse error, or one
 *     whose data the parser cannot give, is never the same.
 * Collaborators: yaml (Lexer, parseAllDocuments); ./codeView.mjs (the only caller).
 * Tests: tools/doc-lint/test/yamlCommentEdges.test.mjs, tools/doc-lint/test/sourceCommentsRepo.test.mjs,
 *   tools/doc-lint/test/sourceCommentKinds.test.mjs
 */
import { isDeepStrictEqual } from 'node:util';
import { Lexer, parseAllDocuments } from 'yaml';

/** The lexer's tokens that stand for no text: document mode, scalar start and flow end. */
const NO_TEXT = new Set(['\u0002', '\u001f', '\u0018']);
/** The token that says the next token is a scalar's text. */
const SCALAR = '\u001f';

/**
 * Reads a YAML file.
 * @param {string} text - The file's text.
 * @returns {{comments: {pos: number, end: number, single: boolean}[], ranges: [number, number][],
 *   unsure: boolean}} The comments, the ranges of line starts inside a scalar's text, and whether the lexer's
 *   tokens failed to cover the text.
 */
export function readYaml(text) {
  const comments = [];
  const ranges = [];
  let offset = 0;
  let scalar = false;
  for (const token of new Lexer().lex(text)) {
    if (NO_TEXT.has(token)) {
      scalar = token === SCALAR;
      continue;
    }
    const value = scalar || token.startsWith('"') || token.startsWith("'");
    if (!value && token.startsWith('#'))
      comments.push({ pos: offset, end: offset + token.length, single: true });
    if (value && /[\n\r]/.test(token)) ranges.push([offset, offset + token.length]);
    offset += token.length;
    scalar = false;
  }
  return { comments, ranges, unsure: offset !== text.length };
}

/** The data of every document in a YAML text, or undefined when it has an error. */
function dataOf(text) {
  try {
    const documents = [...parseAllDocuments(text)];
    if (documents.some((document) => document.errors.length > 0)) return undefined;
    return documents.map((document) => document.toJS({ maxAliasCount: -1 }));
  } catch {
    return undefined;
  }
}

/**
 * Whether two YAML texts hold the same data.
 * @param {string} before - A YAML text, such as a file as written.
 * @param {string} after - Another, such as the same file without its comments.
 * @returns {boolean} True when both parse without error to deep-equal documents.
 */
export function sameData(before, after) {
  const data = dataOf(before);
  return data !== undefined && isDeepStrictEqual(data, dataOf(after));
}
