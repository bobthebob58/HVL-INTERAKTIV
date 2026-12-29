/**
 * Tests that the figures the hand-off documents state agree with the files they come from (D-180, as reduced by
 * D-206): the README's requirement count; the hand-off index's decision, question and residual ranges and its count of
 * accessibility verdicts; the dates the audit exceptions end; and every file and folder the hand-off documents name.
 * Each rule is also shown to fail on a changed copy of a real document (./handoffExceptionDates.test.mjs shows the
 * rule for the exceptions on its own), and the rules the hand-off pages keep under the writing rules for a first-time
 * reader name the problem they find.
 *
 * Spec: NFR-004, DOC-016
 */
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CRITERIA } from '../../a11y-report/wcagCriteria.mjs';
import {
  exceptionDateProblems,
  highestNumbers,
  indexRangeProblems,
  pathProblems,
  requirementCountProblems,
  requirementTotal,
} from './handoffFacts.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const progress = read('PROGRESS.md');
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
function allProblems({ readme, index, brief }, listed = exceptions) {
  return [
    ...requirementCountProblems(readme, requirementTotal(read('docs/TRACEABILITY.md'))),
    ...indexRangeProblems(index, highest),
    ...exceptionDateProblems(index, listed).map((p) => `index: ${p}`),
    ...exceptionDateProblems(brief, listed).map((p) => `brief: ${p}`),
  ];
}

const real = () => ({
  readme: read('README.md'),
  index: read('docs/handoff/README.md'),
  brief: read('docs/handoff/meeting-brief.md'),
});

/** A made-up exception, because the real list may be empty, and a bullet that names it with its end date. */
const MADE_UP = [{ package: 'made-up-package', expires: '2099-03-27' }];
const BULLET = '\n- **2099-03-27**: the exception for `made-up-package` ends.\n';

describe('[NFR-004] the hand-off documents state what their sources say', () => {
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
    ['the index’s decision range', 'index', /D-001…D-\d{3}/, 'D-001…D-116'],
    ['the index’s question range', 'index', /Q1–Q\d+/, 'Q1–Q3'],
    ['the index’s residual range', 'index', /R1–R\d+/, 'R1–R4'],
    ['the index’s verdict count', 'index', /\d+ verdicts/, '5 verdicts'],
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

  it('[NFR-004] the requirement count adds every row of the summary, so a status added later counts too', () => {
    // Arrange
    const matrix = read('docs/TRACEABILITY.md');
    // Act
    const total = requirementTotal(matrix.replace('| tested |', '| deferred | 0 | 0 | 2 | 2 |\n| tested |'));
    // Assert
    expect(total).toBe(requirementTotal(matrix) + 2);
  });
});

describe('[DOC-016] each rule the hand-off pages keep names its problem on a changed copy', () => {
  it.each([
    [
      'the index’s question range, left out',
      'index',
      /Q1–Q\d+/g,
      'the questions',
      'names no range of open questions',
    ],
  ])('[DOC-016] a changed copy names the problem with %s', (_what, doc, pattern, replacement, expected) => {
    // Arrange
    const docs = real();
    expect(docs[doc]).toMatch(pattern);
    // Act
    const problems = allProblems({ ...docs, [doc]: docs[doc].replace(pattern, replacement) });
    // Assert
    expect(problems).toContainEqual(expect.stringContaining(expected));
  });

  it.each(['index', 'brief'])(
    '[DOC-016] an exception the %s does not name with its end date is a problem',
    (doc) => {
      // Arrange: both pages name the exception, then one of them gives another date
      const docs = { ...real(), index: `${real().index}\n${BULLET}`, brief: `${real().brief}\n${BULLET}` };
      const changed = { ...docs, [doc]: docs[doc].replaceAll('2099-03-27', '2099-01-01') };
      const about = (pages) => allProblems(pages, MADE_UP).filter((p) => p.includes('made-up-package'));
      // Act
      const [named, problems] = [about(docs), about(changed)];
      // Assert
      expect(named).toEqual([]);
      expect(problems).toEqual([`${doc}: names no end date 2099-03-27 beside made-up-package`]);
    },
  );
});
