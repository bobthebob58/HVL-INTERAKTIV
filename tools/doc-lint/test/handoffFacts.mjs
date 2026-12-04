/**
 * handoffFacts — the figures the hand-off documents state, each compared with the file it comes from.
 *
 * Why: the README, the hand-off index and the meeting brief are what people outside the project read first. Their
 *      figures (the decision, question and residual ranges, the requirement count, the dates the audit exceptions
 *      end, the files they name) go stale when their sources change and nothing checks them (D-180). Each rule
 *      returns the problems it finds, so a test can show that the real documents agree and that a changed copy fails.
 *      The entry pages describe the present, not the build's history, so no rule reads step counts or dates of steps
 *      (DOC-015, D-206).
 * Spec: NFR-004
 * Invariants:
 *   - The sources: `PROGRESS.md`'s open questions, `docs/DECISIONS.md`, the DPIA input's §12 and
 *     `tools/dependency-check/audit-exceptions.json`, kept by hand and read as they stand; `docs/TRACEABILITY.md`'s
 *     summary, generated and checked by `npm run spec:trace -- --check`; the conformance report's criteria.
 * Collaborators: ./handoffFacts.test.mjs, ../../privacy/checkDpiaInput.mjs (`sectionOf`).
 * Tests: tools/doc-lint/test/handoffFacts.test.mjs
 */
import { sectionOf } from '../../privacy/checkDpiaInput.mjs';

/** The folders, besides the root and the document's own, that the hand-off documents write paths from. */
export const PATH_BASES = ['apps/server', 'apps/server/src', 'apps/server/test', 'apps/web', 'apps/web/src'];

const TOP_FOLDERS = ['apps', 'docs', 'tools', 'packages', 'content', 'deploy', '.github', '.claude'];
const SOURCE_FILE = /^[\w.-]+\.(?:ts|tsx|mjs|js|json|md|yml|yaml|sh|prisma|css)$/;
const maxOf = (text, pattern) => Math.max(0, ...[...text.matchAll(pattern)].map((m) => Number(m[1])));

/**
 * The number of requirements, from the summary table of `docs/TRACEABILITY.md`.
 * @param {string} traceability - The generated matrix.
 * @returns {number} The sum of the summary's «Total» column.
 */
export function requirementTotal(traceability) {
  const lines = traceability.split('\n');
  const start = lines.findIndex((line) => line.startsWith('| | MUST |'));
  const rows = [];
  for (let i = start + 2; start >= 0 && lines[i]?.startsWith('|'); i += 1) rows.push(lines[i]);
  return rows.reduce((sum, row) => sum + Number(row.split('|').at(-2).trim()), 0);
}

/**
 * The highest numbers the hand-off index ranges over.
 * @param {{decisions: string, progress: string, dpia: string}} sources - The three source documents.
 * @returns {{decision: number, question: number, residual: number}} The highest D, Q and R.
 */
export function highestNumbers({ decisions, progress, dpia }) {
  return {
    decision: maxOf(decisions, /^### D-(\d{3})\b/gm),
    question: maxOf(progress, /^\| (?:~~)?Q(\d+)(?:~~)? \|/gm),
    residual: maxOf(sectionOf(dpia, 12) ?? '', /^\| R(\d+) \|/gm),
  };
}

/**
 * Problems with the README's count of requirements.
 * @param {string} readme - `README.md`.
 * @param {number} total - From `requirementTotal`.
 * @returns {string[]} The problems.
 */
export function requirementCountProblems(readme, total) {
  const said = readme.match(/\*\*(\d+) numbered requirements\*\*/)?.[1];
  return Number(said) === total
    ? []
    : [`README names ${said ?? 'no'} requirements, TRACEABILITY has ${total}`];
}

/**
 * Problems with the hand-off index's ranges: every «D-001…D-n», «Q1–Qn», «R1–Rn» and «n verdicts» must end where its
 * source ends, and each must be there.
 * @param {string} index - `docs/handoff/README.md`.
 * @param {{decision: number, question: number, residual: number, verdicts: number}} highest - The sources' figures.
 * @returns {string[]} The problems.
 */
export function indexRangeProblems(index, { decision, question, residual, verdicts }) {
  const pad = String(decision).padStart(3, '0');
  const rules = [
    [/D-001…D-(\d{3})/g, pad, 'decisions'],
    [/Q1–Q(\d+)/g, String(question), 'open questions'],
    [/R1–R(\d+)/g, String(residual), 'residuals'],
    [/(\d+) verdicts/g, String(verdicts), 'accessibility verdicts'],
  ];
  return rules.flatMap(([pattern, want, what]) => {
    const said = [...index.matchAll(pattern)].map((m) => m[1]);
    if (said.length === 0) return [`the index names no range of ${what}`];
    return said.filter((s) => s !== want).map((s) => `${what}: the index says ${s}, the source says ${want}`);
  });
}

/**
 * The audit exceptions a document does not name with their end date: the package and its date must stand in the
 * same list item or paragraph.
 * @param {string} text - The document.
 * @param {{package: string, expires: string}[]} exceptions - The entries of `audit-exceptions.json`.
 * @returns {string[]} The problems.
 */
export function exceptionDateProblems(text, exceptions) {
  const blocks = text.split(/\n(?=\s*(?:[-*]|\d+\.) )|\n\s*\n/);
  const named = (e) => blocks.some((block) => block.includes(e.package) && block.includes(e.expires));
  return exceptions.filter((e) => !named(e)).map((e) => `names no end date ${e.expires} beside ${e.package}`);
}

/**
 * The files and folders a document names in code spans that do not exist. A path with a folder counts when it names
 * a top folder, a file with an extension or a folder (a trailing `/`); a bare source file name counts when a tracked
 * file has that name.
 * @param {string} file - The document's path from the root.
 * @param {string} text - The document.
 * @param {(path: string) => boolean} exists - Whether a path from the root exists.
 * @param {Set<string>} trackedNames - The names of the repository's tracked files.
 * @returns {string[]} The problems, with line numbers.
 */
export function pathProblems(file, text, exists, trackedNames) {
  const folder = file.split('/').slice(0, -1).join('/');
  const problems = [];
  for (const m of text.matchAll(/`([^`\s]+)`/g)) {
    const path = m[1];
    if (/[<>*{}$@]|^https?:|^\/\//.test(path)) continue;
    const bare = !path.includes('/') && SOURCE_FILE.test(path);
    const named =
      path.includes('/') &&
      (TOP_FOLDERS.includes(path.split('/')[0]) || /\.[A-Za-z0-9]{1,6}$/.test(path) || path.endsWith('/'));
    const found = bare
      ? trackedNames.has(path)
      : ['', folder, ...PATH_BASES].some((base) => exists(base ? `${base}/${path}` : path));
    const line = text.slice(0, m.index).split('\n').length;
    if ((bare || named) && !found) problems.push(`${file}:${line}: ${path} does not exist`);
  }
  return problems;
}
