/**
 * codeView — sorts the comments of a source file into prose and code, and builds the view of the file that the
 * comment-only proof compares: the code, without the comments that are only prose.
 *
 * Why: the comment-only proof says a change touched comments only when the view of each changed file is the same
 *      before and after. The view must therefore change with every change of code, including the comments a tool
 *      reads and the whitespace that is part of a value, and with nothing else (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - A comment is code when it steers a tool (./commentDirectives.mjs), when its reader keeps it (a shell comment
 *     after code, a Prisma doc comment that holds a generator's annotation, a comment inside a continued Dockerfile
 *     instruction or above a Dockerfile parser directive), or when it stands in the reach of a line-scoped
 *     directive: between it and the code it acts on. Every other comment is
 *     prose. Of a script comment that only some lines make a directive, those lines are code and the rest is prose.
 *   - Scripts: the view is the parser's tokens, with each directive as a piece of its own, whitespace collapsed. A
 *     directive that acts on its own line or the next one also says whether a line break stands before it, and is
 *     followed by a piece that holds the text from it to the next token, so a line or a comment put between it and
 *     its code changes the view. Of a comment that only some lines make a directive, those lines are the pieces.
 *   - Files read by line: the view is the text with the prose comments taken out (./exactView.mjs), as its words
 *     and its runs of spaces and tabs, the first piece of each line after the first marked by `\n`. A line-scoped
 *     directive keeps its line and every line down to the next line with code, blank lines and comments included.
 *     Every other directive stays whole.
 *   - A reading that is not sound gives no view (null), and the caller then compares the whole text. A YAML file is
 *     sound only when its view still holds the same data (./yamlComments.mjs).
 * Collaborators: ./scriptComments.mjs, ./delimitedComments.mjs, ./shellComments.mjs, ./dockerComments.mjs,
 *   ./yamlComments.mjs, ./exactView.mjs, ./commentDirectives.mjs; caller: ./sourceComments.mjs.
 * Tests: tools/doc-lint/test/directiveScope.test.mjs, tools/doc-lint/test/scriptSoundness.test.mjs,
 *   tools/doc-lint/test/sourceCommentsRepo.test.mjs, tools/doc-lint/test/sourceCommentKinds.test.mjs,
 *   tools/doc-lint/test/yamlCommentEdges.test.mjs
 */
import { directiveOf } from './commentDirectives.mjs';
import { cssJoin, readCss, readPrisma } from './delimitedComments.mjs';
import { readDockerfile, readDockerignore } from './dockerComments.mjs';
import { exactLines, insideRanges } from './exactView.mjs';
import { readScript } from './scriptComments.mjs';
import { readShell } from './shellComments.mjs';
import { readYaml, sameData } from './yamlComments.mjs';

/** For each kind read by line: its reader, what a blank line is in it, and what a comment between code leaves. */
const LINE_KINDS = {
  css: { read: readCss, blank: /^[ \t\r\f]*$/, join: cssJoin },
  prisma: { read: readPrisma, blank: /^[ \t\r]*$/ },
  shell: { read: readShell, blank: /^[ \t]*$/ },
  yaml: { read: readYaml, blank: /^[ \t\r]*$/ },
  docker: { read: readDockerfile, blank: /^[ \t\r]*$/ },
  dockerignore: { read: readDockerignore, blank: /^[ \t\r]*$/ },
};
const WHOLE = { lineScoped: false, codeLines: null };
const LINE_BREAK = /[\n\r\u2028\u2029]/;
/** White space that is not a line break. */
const ROW_SPACE = /[^\S\n\r\u2028\u2029]+/gu;
const collapsed = (text) => text.replace(/\s+/g, ' ').trim();

/** The reach of each line-scoped directive: from its line's start to the start of the next line with code. */
function directiveReach(text, comments, blank) {
  const scoped = comments.filter((comment) => comment.directive?.lineScoped);
  if (scoped.length === 0) return [];
  let [masked, at] = ['', 0];
  for (const comment of comments) {
    masked += text.slice(at, comment.pos) + text.slice(comment.pos, comment.end).replace(/[^\n]/g, ' ');
    at = comment.end;
  }
  masked += text.slice(at);
  return scoped.map((comment) => {
    const from = text.lastIndexOf('\n', comment.pos - 1) + 1;
    let start = text.indexOf('\n', comment.end) + 1;
    while (start > 0 && start < text.length) {
      const end = masked.indexOf('\n', start);
      if (!blank.test(masked.slice(start, end < 0 ? text.length : end))) break;
      start = end + 1;
    }
    return [from, start > 0 ? start : text.length];
  });
}

/** The reach of each line-scoped directive in a script: from its end to the next token. */
function scriptReach(tokens, comments, length) {
  let index = 0;
  return comments
    .filter((comment) => comment.directive?.lineScoped)
    .map((comment) => {
      while (index < tokens.length && tokens[index].pos < comment.end) index += 1;
      return [comment.end, tokens[index]?.pos ?? length];
    });
}

/**
 * Reads a source file of a known kind.
 * @param {{name: string, scriptKind?: number}} kind - The reader's name (`script`, or a key of the line kinds) and,
 *   for a script, TypeScript's script kind.
 * @param {string} path - The file's path.
 * @param {string} text - The file's text.
 * @returns {{kind: object, text: string, reading: object, reach: [number, number][], comments: {pos: number,
 *   end: number, single: boolean, body: string, directive: object | null, code: boolean}[]}} The reading, with
 *   each comment's text, what in it steers a tool, and whether the view keeps it as code.
 */
export function readSource(kind, path, text) {
  const script = kind.name === 'script';
  const reading = script ? readScript(path, text, kind.scriptKind) : LINE_KINDS[kind.name].read(text);
  const comments = reading.comments.map((comment) => {
    const body = text.slice(comment.pos, comment.end);
    return { ...comment, body, directive: comment.directive ? WHOLE : directiveOf(body) };
  });
  const reach = script
    ? scriptReach(reading.tokens, comments, text.length)
    : directiveReach(text, comments, LINE_KINDS[kind.name].blank);
  const reached = insideRanges(reach);
  for (const comment of comments) {
    const scriptCode = comment.directive !== null && comment.directive.codeLines === null;
    const lineCode = comment.keep || comment.directive !== null;
    comment.code = (script ? scriptCode : lineCode) || reached(comment.pos);
  }
  return { kind, text, reading, reach, comments };
}

/** The pieces of a script: its tokens and its directives, in file order. */
function scriptPieces({ text, reading, comments }) {
  const { tokens } = reading;
  const pieces = [...tokens];
  let index = 0;
  for (const comment of comments.filter((entry) => entry.directive !== null)) {
    while (index < tokens.length && tokens[index].pos < comment.pos) index += 1;
    const { lineScoped, codeLines } = comment.directive;
    if (codeLines !== null) {
      pieces.push(...codeLines.map((line) => ({ pos: comment.pos + line.offset, text: line.text })));
      continue;
    }
    if (!lineScoped) {
      pieces.push({ pos: comment.pos, text: collapsed(comment.body) });
      continue;
    }
    const previous = tokens[index - 1];
    const broken = previous !== undefined && LINE_BREAK.test(text.slice(previous.end, comment.pos));
    const reach = text.slice(comment.end, tokens[index]?.pos ?? text.length).replace(ROW_SPACE, ' ');
    pieces.push({ pos: comment.pos, text: `${broken ? '\n' : ''}${collapsed(comment.body)}` });
    // WHY: half an offset past the directive, so the piece sorts after it and before any token.
    pieces.push({ pos: comment.pos + 0.5, text: `up to the next code: ${JSON.stringify(reach)}` });
  }
  return pieces.sort((a, b) => a.pos - b.pos);
}

/**
 * The view of a source file that the comment-only proof compares.
 * @param {ReturnType<typeof readSource>} source - The file as `readSource` read it.
 * @returns {{pos: number, text: string}[] | null} The pieces in file order, each with the offset it stands at, or
 *   null when the reading is not sound and the whole text must be compared.
 */
export function viewOf(source) {
  const { kind, text, reading, reach, comments } = source;
  if (kind.name === 'script') return reading.sound ? scriptPieces(source) : null;
  if (reading.unsure) return null;
  const { blank, join } = LINE_KINDS[kind.name];
  const inside = insideRanges([...reading.ranges, ...reach]);
  const continued = reading.continued ?? new Set();
  const lines = exactLines(text, {
    remove: comments.filter((comment) => !comment.code),
    significant: (pos) => inside(pos) || continued.has(pos),
    blank,
    join,
  });
  if (kind.name === 'yaml' && !sameData(text, lines.map((line) => line.text).join('\n'))) return null;
  // WHY: each line is split into its words and its runs of spaces and tabs, so a difference is named by the word
  // that changed; the first piece of each line after the first starts with `\n`, so the pieces joined are the lines.
  return lines.flatMap((line, index) => {
    const parts = line.text.split(/([ \t]+)/).filter((part) => part !== '');
    if (parts.length === 0) parts.push('');
    if (index > 0) parts[0] = `\n${parts[0]}`;
    return parts.map((part) => ({ pos: line.pos, text: part }));
  });
}
