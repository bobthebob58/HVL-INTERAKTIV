/**
 * buildHistoryScan — finds the build history in the repository's code comments and documents, per file and form.
 *
 * Why: the build-history check and the command that lowers its allowance list must count the same files the same
 *      way, or the list could never match the check (D-206).
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - Code: every file under CODE_ROOTS (and the root's own files) whose kind has a comment reader, except test
 *     fixtures; only its comments are read, each as one text, so a string or a regular expression never counts.
 *     A comment that steers a tool is code, not prose, and is skipped. The YAML files in content/ are code here.
 *   - Documents: every Markdown file under DOCUMENT_ROOTS and at the root, except the history documents
 *     (HISTORY_DOCUMENTS), whose purpose is the build's history, and the generated ones. The specs are read, except
 *     their «Load in sessions» row, which names the build sessions that load each section.
 *   - The repository's own name is read from the `origin` remote, so that a link to one of its pull requests
 *     counts; without a GitHub remote, no pull request link counts.
 *   - A link to a claude.ai artifact, session, chat, share or project counts anywhere in a scanned file, in its code
 *     as well as its comments.
 *   - Each match keeps its 1-based line, so a message can point at it.
 * Collaborators: ./buildHistoryForms.mjs (the forms), ./sourceComments.mjs (the comments), ./repo.mjs (the walk);
 *   callers: ../checks/buildHistory.mjs and ../historyAllowance.mjs.
 * Tests: tools/doc-lint/test/buildHistoryCheck.test.mjs, tools/doc-lint/test/buildHistoryScan.test.mjs,
 *   tools/doc-lint/test/buildHistoryDocuments.test.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { historyIn, isBareDecisionComment, privateLinksIn } from './buildHistoryForms.mjs';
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
  // WHY: the report's generator (tools/a11y-report, whose sources are scanned) writes its run date and commit again on
  // every run, and the dates of its manual status lines say when each verdict was set, which a conformance report needs.
  'docs/accessibility/WCAG-CONFORMANCE-REPORT.md',
  'docs/site/',
  'docs/api/',
];

const CODE_ROOTS = ['apps', 'packages', 'tools', 'deploy', '.github', '.devcontainer', 'content'];
const DOCUMENT_ROOTS = [...CODE_ROOTS, 'docs', '.claude/skills'];
// WHY: the specs' opening table names the build sessions that load each section; that row is history by design.
const LOAD_ROW = /^\|\s*\*\*Load in sessions\*\*\s*\|.*$/gm;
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

/** A document's text as the scan reads it: a spec without its «Load in sessions» row, the lines kept. */
const readable = (file, text) =>
  file.startsWith('docs/specs/') ? text.replace(LOAD_ROW, (row) => ' '.repeat(row.length)) : text;

/** The 1-based line of an offset in a text, counted from a first line. */
const lineAt = (text, offset, first = 1) => first + (text.slice(0, offset).match(/\n/g)?.length ?? 0);

/** Every match in one code file: the forms in each comment, bare decisions, and private links anywhere. */
function codeMatches(file, text, repository) {
  const matches = privateLinksIn(text).map((m) => ({ form: 'private-link', line: lineAt(text, m.index) }));
  for (const comment of commentsOf(file, text) ?? []) {
    if (comment.directive) continue;
    for (const m of historyIn(comment.text, 'comment', { repository })) {
      matches.push({ form: m.form, line: lineAt(comment.text, m.index, comment.line) });
    }
    if (isBareDecisionComment(comment.text)) matches.push({ form: 'bare-decision', line: comment.line });
  }
  return matches;
}

/** Every match in one document: the forms, and private links. */
const documentMatches = (text, repository) => [
  ...historyIn(text, 'document', { repository }).map((m) => ({ form: m.form, line: lineAt(text, m.index) })),
  ...privateLinksIn(text).map((m) => ({ form: 'private-link', line: lineAt(text, m.index) })),
];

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
  for (const file of documents) scan(file, documentMatches(readable(file, read(root, file)), repository));
  return found;
}
