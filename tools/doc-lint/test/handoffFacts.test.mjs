/**
 * Tests that the figures the hand-off documents state agree with the files they come from (step 62, D-180): the
 * README's requirement count, step counts, dates and the steps on `main`; the meeting brief's step counts, decision
 * ranges and date; the hand-off index's decision, question and residual ranges and its count of accessibility
 * verdicts; the dates the audit exceptions end; and every file and folder the hand-off documents name. Each rule is
 * also shown to fail on a changed copy of a real document, and reworded status rows are named, not a crash.
 *
 * Spec: NFR-004
 */
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CRITERIA } from '../../a11y-report/wcagCriteria.mjs';
import {
  decisionRangeProblems,
  exceptionDateProblems,
  highestNumbers,
  indexRangeProblems,
  pathProblems,
  phaseOf,
  requirementCountProblems,
  requirementTotal,
  statusProblems,
} from './handoffFacts.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const progress = read('PROGRESS.md');
const phases = { sr: phaseOf(progress, 'SR'), im: phaseOf(progress, 'IM') };
const highest = {
  ...highestNumbers({
    decisions: read('docs/DECISIONS.md'),
    progress,
    dpia: read('docs/privacy/DPIA-INPUT.md'),
  }),
  verdicts: CRITERIA.length,
};
const exceptions = JSON.parse(read('tools/dependency-check/audit-exceptions.json'));
const handoffFiles = readdirSync(join(root, 'docs/handoff'))
  .filter((name) => name.endsWith('.md'))
  .map((name) => `docs/handoff/${name}`);

const trackedNames = new Set(
  execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .map((path) => path.split('/').at(-1)),
);

/** Whether a path from the root exists; a number may also start a file's name (`docs/specs/00`). */
function exists(path) {
  const full = join(root, path.replace(/\/$/, ''));
  if (existsSync(full)) return true;
  const folder = dirname(full);
  const prefix = /^\d+$/.test(basename(full));
  return prefix && existsSync(folder) && readdirSync(folder).some((name) => name.startsWith(basename(full)));
}

/** Every problem the rules find in the given documents. */
function allProblems({ readme, index, brief }) {
  return [
    ...requirementCountProblems(readme, requirementTotal(read('docs/TRACEABILITY.md'))),
    ...statusProblems(readme, phases).map((p) => `README: ${p}`),
    ...statusProblems(brief, phases).map((p) => `brief: ${p}`),
    ...decisionRangeProblems(brief, phases).map((p) => `brief: ${p}`),
    ...indexRangeProblems(index, highest),
    ...exceptionDateProblems(index, exceptions).map((p) => `index: ${p}`),
    ...exceptionDateProblems(brief, exceptions).map((p) => `brief: ${p}`),
  ];
}

const real = () => ({
  readme: read('README.md'),
  index: read('docs/handoff/README.md'),
  brief: read('docs/handoff/meeting-brief.md'),
});

describe('[NFR-004] the hand-off documents state what their sources say', () => {
  it('[NFR-004] the status table of PROGRESS.md gives both phases, which the other rules compare with', () => {
    // Assert
    expect(phases.sr).toMatchObject({ first: 1, dFirst: 'D-117' });
    expect(phases.im?.first).toBe(phases.sr ? phases.sr.last + 1 : NaN);
  });

  it('[NFR-004] the README, the hand-off index and the meeting brief agree with their sources', () => {
    // Act
    const problems = allProblems(real());
    // Assert
    expect(problems).toEqual([]);
  });

  it('[NFR-004] every file the hand-off documents name exists', () => {
    // Act
    const problems = handoffFiles.flatMap((file) => pathProblems(file, read(file), exists, trackedNames));
    // Assert
    expect(problems).toEqual([]);
  });

  it.each([
    ['the requirement count', 'readme', /\*\*\d+ numbered requirements\*\*/, '**12 numbered requirements**'],
    ['the repairs’ step count', 'readme', /took \d+ steps/, 'took 3 steps'],
    ['the steps on main', 'readme', /Steps 1–\d+ are on/, 'Steps 1–7 are on'],
    ['the README’s date', 'readme', /Status \(\d{4}-\d{2}-\d{2}\)/, 'Status (2020-01-01)'],
    ['the index’s decision range', 'index', /D-001…D-\d{3}/, 'D-001…D-116'],
    ['the index’s question range', 'index', /Q1–Q\d+/, 'Q1–Q3'],
    ['the index’s residual range', 'index', /R1–R\d+/, 'R1–R4'],
    ['the index’s verdict count', 'index', /\d+ verdicts/, '5 verdicts'],
    ['an exception’s end date in the index', 'index', /2027-01-31/g, '2099-01-01'],
    ['the index’s bullet for the image-size date', 'index', /\n- \*\*2027-03-27\*\*[^\n]*\n[^\n]*\n/, '\n'],
    ['the brief’s first decision range', 'brief', /D-\d{3} to D-\d{3}/, 'D-117 to D-147'],
    ['the brief’s improvements step count', 'brief', /\d+ steps (?=\(2026-11-28)/, '9 steps '],
    ['a stale later decision range in the brief', 'brief', /\n## 7\./, '\nOnce D-156 to D-170.\n\n## 7.'],
  ])('[NFR-004] a changed copy fails on %s', (_what, doc, pattern, replacement) => {
    // Arrange
    const docs = real();
    expect(docs[doc]).toMatch(pattern);
    // Act
    const problems = allProblems({ ...docs, [doc]: docs[doc].replace(pattern, replacement) });
    // Assert
    expect(problems.length).toBeGreaterThan(0);
  });

  it.each([
    ['a file in a folder', 'apps/server/src/nowhere/missing.ts'],
    ['a file name cut short', 'docs/DECISIONS.m'],
    ['a folder', 'src/nowhere/'],
    ['a bare file name', 'nowhereToBeFound.ts'],
  ])('[NFR-004] a changed copy fails on %s it names that does not exist', (_what, path) => {
    // Arrange
    const text = `${read('docs/handoff/README.md')}\nSee \`${path}\`.\n`;
    // Act
    const problems = pathProblems('docs/handoff/README.md', text, exists, trackedNames);
    // Assert
    expect(problems).toEqual([expect.stringContaining(`${path} does not exist`)]);
  });

  it('[NFR-004] the steps on main may lag the last step by a pull request of up to five steps, no more', () => {
    // Arrange
    const said = /Steps 1–\d+ are on `main`/;
    const lagging = (steps) =>
      read('README.md').replace(said, `Steps 1–${phases.im.last - steps} are on \`main\``);
    // Act
    const problems = (steps) =>
      statusProblems(lagging(steps), phases).filter((p) => p.startsWith('steps on main')).length;
    // Assert
    expect(read('README.md')).toMatch(said);
    expect([problems(0), problems(5), problems(6), problems(-1)]).toEqual([0, 0, 1, 1]);
  });

  it('[NFR-004] the requirement count adds every row of the summary, so a status added later counts too', () => {
    // Arrange
    const matrix = read('docs/TRACEABILITY.md');
    // Act
    const total = requirementTotal(matrix.replace('| tested |', '| deferred | 0 | 0 | 2 | 2 |\n| tested |'));
    // Assert
    expect(total).toBe(requirementTotal(matrix) + 2);
  });

  it('[NFR-004] reworded status rows in PROGRESS.md are named as a problem, not a crash', () => {
    // Act
    const problems = statusProblems(read('README.md'), { sr: phases.sr, im: undefined });
    // Assert
    expect(problems).toEqual([expect.stringContaining('no longer read as')]);
  });
});
