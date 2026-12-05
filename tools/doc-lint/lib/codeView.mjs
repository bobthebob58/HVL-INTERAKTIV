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
 *     instruction, a Dockerfile parser directive in the block at the top, an SQL block comment between two strings
 *     in single quotes, which stops PostgreSQL joining them, a CSS comment before a first rule `@charset` or inside
 *     that rule up to its first `;`, since CSS honours the rule only as the first bytes of the file, written exactly
 *     so), or when it stands in the reach of a line-scoped directive (./directiveReach.mjs). Every other comment is
 *     prose, and so is a comment its reader marks `plain` (a line of a parser directive's form below a Dockerfile's
 *     top block). Of a script comment that only some lines make a directive, those lines are code and the rest is
 *     prose.
 *   - Scripts: the view is the parser's tokens, with each directive as a piece of its own, its white space collapsed
 *     but in the value of Vitest's environment options, which JSON.parse reads as written (./commentMarkers.mjs). A
 *     directive that acts on its own line or the next one also says whether a line break stands before it, and is
 *     followed by a piece that holds the text from it to the next token, so a line or a comment put between it and
 *     its code changes the view; one that trails code and acts on that line only is followed instead by a piece
 *     that holds the code of its line. Of a comment that only some lines make a directive, those lines are the pieces.
 *   - Files read by line (CSS, Prisma, shell, YAML, Dockerfiles, `.dockerignore`, `.env.example`, SQL): the view is
 *     the text with the prose comments taken out (./exactView.mjs), as its words and its runs of spaces and tabs, the
 *     first piece of each line after the first marked by `\n`. A line-scoped directive keeps its line and every line
 *     down to the next line with code, blank lines and comments included, or its own line alone when it trails code
 *     and acts on that line only. Every other directive stays whole. In CSS a comment over lines that touches code on
 *     both sides leaves the mark `/**\/` where it stood, since it joins what a line break would part, and a space or
 *     tab that a backslash escapes or that ends a hex escape stays beside a removed comment, since it is part of a
 *     name; in the other kinds a backslash is literal or a comment there is code, so such a space is layout.
 *   - A reading that is not sound gives no view (null), and the caller then compares the whole text. A YAML file is
 *     sound only when its view still holds the same data (./yamlComments.mjs). A script with a comment whose Vitest
 *     value may lie past the comment's end (`open`, ./commentDirectives.mjs) gives no view either; in the other
 *     kinds, which Vitest does not read, such a comment is only code.
 * Collaborators: ./scriptComments.mjs, ./delimitedComments.mjs, ./cssJoins.mjs, ./shellComments.mjs,
 *   ./dockerComments.mjs, ./yamlComments.mjs, ./envComments.mjs, ./sqlComments.mjs, ./exactView.mjs,
 *   ./directiveReach.mjs, ./commentDirectives.mjs, ./commentMarkers.mjs; caller: ./sourceComments.mjs.
 * Tests: tools/doc-lint/test/directiveScope.test.mjs, tools/doc-lint/test/scriptSoundness.test.mjs,
 *   tools/doc-lint/test/sourceCommentsRepo.test.mjs, tools/doc-lint/test/sourceCommentKinds.test.mjs,
 *   tools/doc-lint/test/yamlCommentEdges.test.mjs, tools/doc-lint/test/cssCommentEdges.test.mjs,
 *   tools/doc-lint/test/envComments.test.mjs, tools/doc-lint/test/sqlComments.test.mjs,
 *   tools/doc-lint/test/vitestMarkers.test.mjs, tools/doc-lint/test/vitestOptions.test.mjs
 */
import { directiveOf } from './commentDirectives.mjs';
import { directiveText } from './commentMarkers.mjs';
import { cssEscapedSpace, cssJoin } from './cssJoins.mjs';
import { readCss, readPrisma } from './delimitedComments.mjs';
import { directiveReach, scriptReach } from './directiveReach.mjs';
import { readDockerfile, readDockerignore } from './dockerComments.mjs';
import { readEnv } from './envComments.mjs';
import { exactLines, insideRanges } from './exactView.mjs';
import { readScript } from './scriptComments.mjs';
import { readShell } from './shellComments.mjs';
import { readSql } from './sqlComments.mjs';
import { readYaml, sameData } from './yamlComments.mjs';

/**
 * For each kind read by line: its reader, what a blank line is in it, what a comment between code leaves, what
 * marks the place of a comment over lines that touches code on both sides, and whether a space or tab after some
 * text belongs to that text.
 */
const LINE_KINDS = {
  // WHY: in CSS `.a/*…*/.b` is one selector and `.a` and `.b` on two lines are two, so the place keeps a mark.
  css: { read: readCss, blank: /^[ \t\r\f]*$/, join: cssJoin, glued: '/**/', escaped: cssEscapedSpace },
  prisma: { read: readPrisma, blank: /^[ \t\r]*$/ },
  shell: { read: readShell, blank: /^[ \t]*$/ },
  yaml: { read: readYaml, blank: /^[ \t\r]*$/ },
  docker: { read: readDockerfile, blank: /^[ \t\r]*$/ },
  dockerignore: { read: readDockerignore, blank: /^[ \t\r]*$/ },
  env: { read: readEnv, blank: /^[ \t\r]*$/ },
  sql: { read: readSql, blank: /^[ \t\r\f\v]*$/ },
};
const WHOLE = { lineScoped: false, codeLines: null };
const LINE_BREAK = /[\n\r\u2028\u2029]/;
/** White space that is not a line break. */
const ROW_SPACE = /[^\S\n\r\u2028\u2029]+/gu;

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
    // WHY: a comment its reader marks `plain` is prose whatever its words, because no tool reads it where it stands.
    const directive = comment.plain ? null : comment.directive ? WHOLE : directiveOf(body);
    return { ...comment, body, directive };
  });
  const reach = script
    ? scriptReach(text, reading.tokens, comments)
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
      pieces.push({ pos: comment.pos, text: directiveText(comment.body) });
      continue;
    }
    const previous = tokens[index - 1];
    const broken = previous !== undefined && LINE_BREAK.test(text.slice(previous.end, comment.pos));
    const reach = text.slice(comment.end, tokens[index]?.pos ?? text.length).replace(ROW_SPACE, ' ');
    pieces.push({ pos: comment.pos, text: `${broken ? '\n' : ''}${directiveText(comment.body)}` });
    const what = comment.trailing
      ? `the code of its line: ${JSON.stringify(comment.lineCode)}`
      : `up to the next code: ${JSON.stringify(reach)}`;
    // WHY: half an offset past the directive, so this piece sorts after it and before any token.
    pieces.push({ pos: comment.pos + 0.5, text: what });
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
  if (kind.name === 'script') {
    // WHY: Vitest reads only test files, which are scripts, so only there can a value lie past a comment's end.
    const open = comments.some((comment) => comment.directive?.open);
    return reading.sound && !open ? scriptPieces(source) : null;
  }
  if (reading.unsure) return null;
  const { blank, join, glued, escaped } = LINE_KINDS[kind.name];
  const inside = insideRanges([...reading.ranges, ...reach]);
  const continued = reading.continued ?? new Set();
  const lines = exactLines(text, {
    remove: comments.filter((comment) => !comment.code),
    significant: (pos) => inside(pos) || continued.has(pos),
    blank,
    join,
    glued,
    escaped,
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
