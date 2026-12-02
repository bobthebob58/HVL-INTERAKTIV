/**
 * handoffFacts — the figures the hand-off documents state, each compared with the file it comes from.
 *
 * Why: the README's status, the hand-off index and the meeting brief are what people outside the project read first.
 *      Their figures (steps, decision, question and residual ranges, the requirement count, the dates the audit
 *      exceptions end, the files they name) went stale with every step while nothing checked them (step 62, D-180).
 *      Each rule returns the problems it finds, so a test can show that the real documents agree and that a changed
 *      copy fails.
 * Spec: NFR-004
 * Invariants:
 *   - The sources: `PROGRESS.md`'s status rows and open questions, `docs/DECISIONS.md`, the DPIA input's §12 and
 *     `tools/dependency-check/audit-exceptions.json`, kept by hand and read as they stand; `docs/TRACEABILITY.md`'s
 *     summary, generated and checked by `npm run spec:trace -- --check`; the conformance report's criteria.
 *   - The rules cannot see what is merged: the steps on `main` may lag the last step by at most five, the most one
 *     pull request has carried (D-160's four; five in steps 69–73, by the owner's decision, D-188).
 *   - The README's status is a quoted block; its line starts are removed before matching.
 * Collaborators: ./handoffFacts.test.mjs, ../../privacy/checkDpiaInput.mjs (`sectionOf`).
 * Tests: tools/doc-lint/test/handoffFacts.test.mjs
 */
import { sectionOf } from '../../privacy/checkDpiaInput.mjs';

/** The folders, besides the root and the document's own, that the hand-off documents write paths from. */
export const PATH_BASES = ['apps/server', 'apps/server/src', 'apps/server/test', 'apps/web', 'apps/web/src'];

const TOP_FOLDERS = ['apps', 'docs', 'tools', 'packages', 'content', 'deploy', '.github', '.claude'];
const SOURCE_FILE = /^[\w.-]+\.(?:ts|tsx|mjs|js|json|md|yml|yaml|sh|prisma|css)$/;
const NO_PHASES =
  "PROGRESS.md's status rows «SR» and «IM» no longer read as «(from to to; D-a…D-b; session log, steps n–m)»";
const DATE = '(\\d{4}-\\d{2}-\\d{2})';
const maxOf = (text, pattern) => Math.max(0, ...[...text.matchAll(pattern)].map((m) => Number(m[1])));
const flat = (text) => text.replace(/\n> ?/g, ' ').replace(/\s+/g, ' ');

/**
 * One phase of `PROGRESS.md`'s status table («SR» or «IM») from its status cell.
 * @param {string} progress - `PROGRESS.md`.
 * @param {string} name - The phase's first cell.
 * @returns {{first: number, last: number, from: string, to: string, dFirst: string, dLast: string} | undefined}
 */
export function phaseOf(progress, name) {
  const row = progress.split('\n').find((line) => line.startsWith(`| ${name} |`)) ?? '';
  const m = row.match(
    new RegExp(`${DATE} to ${DATE}; (D-\\d{3})…(D-\\d{3}); session log, steps (\\d+)–(\\d+)\\)`),
  );
  if (!m) return undefined;
  return { from: m[1], to: m[2], dFirst: m[3], dLast: m[4], first: Number(m[5]), last: Number(m[6]) };
}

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

/** How many steps a pull request not yet merged may hold, so how far `main` may lag the last step. */
const MOST_STEPS_AHEAD = 5;

/**
 * Problems with the step counts, dates and the steps on `main` in a status text (the README's, the brief's).
 * @param {string} text - The document.
 * @param {{sr: object, im: object}} phases - The two phases from `phaseOf`.
 * @returns {string[]} The problems; none when they agree.
 */
export function statusProblems(text, { sr, im }) {
  if (!sr || !im) return [NO_PHASES];
  const problems = [];
  const said = [...flat(text).matchAll(new RegExp(`(\\d+) steps[^(]{0,40}\\(${DATE} to ${DATE}\\)`, 'g'))];
  [sr, im].forEach((phase, i) => {
    const want = `${phase.last - phase.first + 1} steps (${phase.from} to ${phase.to})`;
    const got = said[i] ? `${said[i][1]} steps (${said[i][2]} to ${said[i][3]})` : 'nothing';
    if (got !== want) problems.push(`step count ${i + 1}: says ${got}, PROGRESS gives ${want}`);
  });
  const onMain = flat(text).match(/Steps 1–(\d+) (?:are )?on `main`/);
  const last = onMain ? Number(onMain[1]) : NaN;
  if (!(last <= im.last && last >= im.last - MOST_STEPS_AHEAD)) {
    problems.push(`steps on main: says ${onMain?.[1] ?? 'nothing'}, PROGRESS's last step is ${im.last}`);
  }
  for (const m of flat(text).matchAll(new RegExp(`(?:Status \\(|describes |stands on )${DATE}`, 'g'))) {
    if (m[1] !== im.to) problems.push(`dated ${m[1]}, PROGRESS's last step is of ${im.to}`);
  }
  return problems;
}

/**
 * Problems with the two decision ranges in a status text: the repairs' first, then the improvements'.
 * @param {string} text - The document.
 * @param {{sr: object, im: object}} phases - The two phases from `phaseOf`.
 * @returns {string[]} The problems.
 */
export function decisionRangeProblems(text, { sr, im }) {
  if (!sr || !im) return [NO_PHASES];
  const said = [...flat(text).matchAll(/(D-\d{3}) to (D-\d{3})/g)].map((m) => `${m[1]}…${m[2]}`);
  const want = [`${sr.dFirst}…${sr.dLast}`, `${im.dFirst}…${im.dLast}`];
  const inOrder = want.flatMap((w, i) =>
    said[i] === w ? [] : [`decision range ${i + 1}: says ${said[i] ?? 'nothing'}, want ${w}`],
  );
  const later = said.slice(2).filter((s) => !want.includes(s));
  return [
    ...inOrder,
    ...later.map((s) => `a later decision range says ${s}, want one of ${want.join(', ')}`),
  ];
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
