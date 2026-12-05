/**
 * buildHistoryScan — finds the build history in the repository's code comments and documents, per file and form.
 *
 * Why: the build-history check and the command that lowers its allowance list must count the same files the same
 *      way, or the list could never match the check (D-206).
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - Code: every file under CODE_ROOTS (and the root's own files) whose kind has a comment reader, except test
 *     fixtures; only its comments are read, each as one text, so a string or a regular expression never counts.
 *     The YAML files in content/ are code here.
 *   - A comment that steers a tool as a whole (an ESLint, TypeScript, formatter or coverage directive, a notice a
 *     bundler keeps) is code and is not read. Of a comment where only the lines that hold a marker steer a tool,
 *     those lines are taken out, by the lines ./commentDirectives.mjs lists as code (each from its offset to the end
 *     of its line), and the rest is read as prose: the comment-only proof reads it as prose too, so history added
 *     there must still be counted.
 *   - Documents: every Markdown file under DOCUMENT_ROOTS and at the root, except the history documents
 *     (HISTORY_DOCUMENTS), whose purpose is the build's history, and the generated ones. The specs are read, except
 *     their «Load in sessions» row; of the generated conformance report only the blocks people write are read
 *     (./buildHistoryReading.mjs).
 *   - A quoted span is a sample only in the files that describe the check itself (./buildHistoryReading.mjs).
 *   - The repository's own name is read from the `origin` remote, so that a link to one of its pull requests
 *     counts; without a GitHub remote, no pull request link counts.
 *   - A link to a claude.ai artifact, session, chat, share or project counts anywhere in a scanned file, in its code
 *     as well as its comments.
 *   - Each match keeps its 1-based line, so a message can point at it.
 * Collaborators: ./buildHistoryForms.mjs (the forms), ./buildHistoryReading.mjs (what of a file is read),
 *   ./sourceComments.mjs (the comments), ./commentDirectives.mjs (the lines of a comment that steer a tool),
 *   ./repo.mjs (the walk); callers: ../checks/buildHistory.mjs and ../historyAllowance.mjs.
 * Tests: tools/doc-lint/test/buildHistoryCheck.test.mjs, tools/doc-lint/test/buildHistoryScan.test.mjs,
 *   tools/doc-lint/test/buildHistoryDocuments.test.mjs, tools/doc-lint/test/buildHistoryDirectives.test.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { historyIn, isBareDecisionComment, privateLinksIn } from './buildHistoryForms.mjs';
import { quotesAreSamples, readable } from './buildHistoryReading.mjs';
import { directiveOf } from './commentDirectives.mjs';
import { listFiles, read } from './repo.mjs';
import { commentsOf } from './sourceComments.mjs';

/** The pages a first-time reader opens first; they hold no build history at all. */
export const ENTRY_PAGES = [
  'README.md',
  'apps/server/README.md',
  'apps/web/README.md',
  'docs/assurance/README.md',
  'docs/handoff/README.md',
  'docs/handoff/meeting-brief.md',
];

/** Documents whose purpose is the build's history, or that are generated; they are not scanned. */
export const HISTORY_DOCUMENTS = [
  'PROGRESS.md',
  'docs/DECISIONS.md',
  'docs/TRACEABILITY.md',
  'docs/assurance/how-it-was-built.md',
  'docs/site/',
  'docs/api/',
];

const CODE_ROOTS = ['apps', 'packages', 'tools', 'deploy', '.github', '.devcontainer', 'content'];
const DOCUMENT_ROOTS = [...CODE_ROOTS, 'docs', '.claude/skills'];
// WHY: a hook may set GIT_DIR for the repository it runs in; the remote must be the scanned tree's own.
const GIT_ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));

const isHistoryDocument = (file) =>
  HISTORY_DOCUMENTS.some((path) => (path.endsWith('/') ? file.startsWith(path) : file === path));

/** The files the root itself holds (no folders), sorted. */
const rootFiles = (root) =>
  readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();

/**
 * The files the scan reads, split into code and documents.
 * @param {string} root - Absolute repository root.
 * @returns {{code: string[], documents: string[]}} Repository-relative paths, each list sorted.
 */
export function historyFiles(root) {
  const under = (roots) =>
    roots.filter((dir) => existsSync(join(root, dir))).flatMap((dir) => listFiles(root, dir));
  const code = [...rootFiles(root), ...under(CODE_ROOTS)].filter(
    (file) => extname(file) !== '.md' && !file.includes('/fixtures/') && commentsOf(file, '') !== null,
  );
  const documents = [...rootFiles(root), ...under(DOCUMENT_ROOTS)].filter(
    (file) => extname(file) === '.md' && !isHistoryDocument(file),
  );
  return { code: [...new Set(code)].sort(), documents: [...new Set(documents)].sort() };
}

/**
 * The name of the scanned tree's repository on GitHub, from its `origin` remote.
 * @param {string} root - Absolute repository root.
 * @returns {string | null} The repository's name, or null when the tree has no GitHub remote.
 */
export function repositoryName(root) {
  try {
    const url = execFileSync('git', ['-C', root, 'config', '--get', 'remote.origin.url'], {
      encoding: 'utf8',
      env: GIT_ENV,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return /github\.com[:/][\w.-]+\/([\w.-]+?)(?:\.git)?\/?\s*$/.exec(url)?.[1] ?? null;
  } catch {
    return null;
  }
}

/** The 1-based line of an offset in a text, counted from a first line. */
const lineAt = (text, offset, first = 1) => first + (text.slice(0, offset).match(/\n/g)?.length ?? 0);

/** JavaScript's line terminators, which end a line of a comment for the directive reader too. */
const LINE_END = /[\n\r\u2028\u2029]/;

/**
 * A comment with the given lines blanked: each from its offset to the end of its line becomes spaces, so the offsets
 * and the lines of the rest stay where they were.
 * @param {string} text - One comment exactly as written, its markers included.
 * @param {{offset: number}[]} codeLines - The lines to take out, each by the offset it starts at in `text`.
 * @returns {string} The comment's text without those lines.
 */
export function withoutCodeLines(text, codeLines) {
  let prose = text;
  for (const { offset } of codeLines) {
    const found = prose.slice(offset).search(LINE_END);
    const end = found < 0 ? prose.length : offset + found;
    prose = prose.slice(0, offset) + ' '.repeat(end - offset) + prose.slice(end);
  }
  return prose;
}

/** The prose of a comment: all of it, without the lines that steer a tool, or null when it steers one as a whole. */
function proseOf(comment) {
  if (!comment.directive) return comment.text;
  const codeLines = directiveOf(comment.text)?.codeLines ?? null;
  return codeLines === null ? null : withoutCodeLines(comment.text, codeLines);
}

/** Every match in one code file: the forms in each comment, bare decisions, and private links anywhere. */
function codeMatches(file, text, repository) {
  const matches = privateLinksIn(text).map((m) => ({ form: 'private-link', line: lineAt(text, m.index) }));
  for (const comment of commentsOf(file, text) ?? []) {
    const prose = proseOf(comment);
    if (prose === null) continue;
    for (const m of historyIn(prose, 'comment', { repository, quotedSamples: quotesAreSamples(file) })) {
      matches.push({ form: m.form, line: lineAt(prose, m.index, comment.line) });
    }
    if (isBareDecisionComment(prose)) matches.push({ form: 'bare-decision', line: comment.line });
  }
  return matches;
}

/** Every match in one document: the forms, and private links. */
function documentMatches(file, text, repository) {
  const options = { repository, quotedSamples: quotesAreSamples(file) };
  return [
    ...historyIn(text, 'document', options).map((m) => ({ form: m.form, line: lineAt(text, m.index) })),
    ...privateLinksIn(text).map((m) => ({ form: 'private-link', line: lineAt(text, m.index) })),
  ];
}

/**
 * The build history of every scanned file that has any.
 * @param {string} root - Absolute repository root.
 * @returns {Map<string, {counts: Record<string, number>, lines: Record<string, number[]>}>} Per file, the count of
 *   each form and the lines of its matches, in file order.
 */
export function historyCounts(root) {
  const { code, documents } = historyFiles(root);
  const repository = repositoryName(root);
  const found = new Map();
  const scan = (file, matches) => {
    if (matches.length === 0) return;
    const entry = { counts: {}, lines: {} };
    for (const { form, line } of matches.sort((a, b) => a.line - b.line)) {
      entry.counts[form] = (entry.counts[form] ?? 0) + 1;
      (entry.lines[form] ??= []).push(line);
    }
    found.set(file, entry);
  };
  for (const file of code) scan(file, codeMatches(file, read(root, file), repository));
  for (const file of documents)
    scan(file, documentMatches(file, readable(file, read(root, file)), repository));
  return found;
}
