/**
 * Tests that the figures the hand-off documents state agree with the files they come from (step 62, D-180): the
 * README's requirement count, step counts, dates and the steps on `main`; the meeting brief's step counts, decision
 * ranges and date; the hand-off index's decision, question and residual ranges and its count of accessibility
 * verdicts; the dates the audit exceptions end; and every file the hand-off documents name. Each rule is also shown to
 * fail on a changed copy of a real document.
 *
 * Spec: NFR-004
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CRITERIA } from '../../a11y-report/wcagCriteria.mjs';
import {
  decisionRangeProblems,
  highestNumbers,
  indexRangeProblems,
  missingDateProblems,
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
const exceptionDates = [
  ...new Set(JSON.parse(read('tools/dependency-check/audit-exceptions.json')).map((e) => e.expires)),
].sort();
const handoffFiles = readdirSync(join(root, 'docs/handoff'))
  .filter((name) => name.endsWith('.md'))
  .map((name) => `docs/handoff/${name}`);

/** Whether a path from the root exists, or a file in its folder starts with its last part (`docs/specs/00`). */
function exists(path) {
  const full = join(root, path.replace(/\/$/, ''));
  if (existsSync(full)) return true;
  const folder = dirname(full);
  return existsSync(folder) && readdirSync(folder).some((name) => name.startsWith(basename(full)));
}

/** Every problem the rules find in the given documents. */
function allProblems({ readme, index, brief }) {
  return [
    ...requirementCountProblems(readme, requirementTotal(read('docs/TRACEABILITY.md'))),
    ...statusProblems(readme, phases).map((p) => `README: ${p}`),
    ...statusProblems(brief, phases).map((p) => `brief: ${p}`),
    ...decisionRangeProblems(brief, phases).map((p) => `brief: ${p}`),
    ...indexRangeProblems(index, highest),
    ...missingDateProblems(index, exceptionDates).map((p) => `index: ${p}`),
    ...missingDateProblems(brief, exceptionDates.slice(0, 1)).map((p) => `brief: ${p}`),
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
    const problems = handoffFiles.flatMap((file) => pathProblems(file, read(file), exists));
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
    ['an exception’s end date in the index', 'index', new RegExp(exceptionDates[0], 'g'), '2099-01-01'],
    ['the brief’s first decision range', 'brief', /D-\d{3} to D-\d{3}/, 'D-117 to D-147'],
    ['the brief’s improvements step count', 'brief', /\d+ steps (?=\(2026-11-28)/, '9 steps '],
  ])('[NFR-004] a changed copy fails on %s', (_what, doc, pattern, replacement) => {
    // Arrange
    const docs = real();
    expect(docs[doc]).toMatch(pattern);
    // Act
    const problems = allProblems({ ...docs, [doc]: docs[doc].replace(pattern, replacement) });
    // Assert
    expect(problems.length).toBeGreaterThan(0);
  });

  it('[NFR-004] a changed copy fails on a file it names that does not exist', () => {
    // Arrange
    const text = `${read('docs/handoff/README.md')}\nSee \`apps/server/src/nowhere/missing.ts\`.\n`;
    // Act
    const problems = pathProblems('docs/handoff/README.md', text, exists);
    // Assert
    expect(problems).toEqual([expect.stringContaining('apps/server/src/nowhere/missing.ts does not exist')]);
  });
});
