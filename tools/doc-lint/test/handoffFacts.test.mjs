/**
 * Tests that the figures the hand-off documents state agree with the files they come from (D-180, as reduced by
 * D-206): the README's requirement count; the hand-off index's decision, question and residual ranges and its count of
 * accessibility verdicts; the dates the audit exceptions end; and every file and folder the hand-off documents name.
 * Each rule is also shown to fail on a changed copy of a real document, and the rules the hand-off pages keep under
 * the writing rules for a first-time reader name the problem they find.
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
function allProblems({ readme, index, brief }) {
  return [
    ...requirementCountProblems(readme, requirementTotal(read('docs/TRACEABILITY.md'))),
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
    ['an exception’s end date in the index', 'index', /2027-03-27/g, '2099-01-01'],
    ['the index’s bullet for the image-size date', 'index', /\n- \*\*2027-03-27\*\*[^\n]*\n[^\n]*\n/, '\n'],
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

  it('[NFR-004] each exception is judged on its own: one that is named does not excuse another', () => {
    // Arrange
    const text =
      '- **2027-03-27**: the exceptions for `first-package` end.\n- **2027-05-01**: a date alone.\n';
    const list = [
      { package: 'first-package', expires: '2027-03-27' },
      { package: 'second-package', expires: '2027-05-01' },
    ];
    // Act
    const problems = exceptionDateProblems(text, list);
    // Assert
    expect(problems).toEqual(['names no end date 2027-05-01 beside second-package']);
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
      'the brief’s end date of an exception',
      'brief',
      /2027-03-27/g,
      '2099-01-01',
      'brief: names no end date 2027-03-27',
    ],
    [
      'the index’s question range, left out',
      'index',
      /Q1–Q\d+/g,
      'the questions',
      'names no range of open questions',
    ],
    [
      'an end date moved away from its package',
      'index',
      /\*\*2027-03-27\*\*(?<rest>[^]*)$/,
      '**The second date**$<rest>\n\nThe second date is 2027-03-27.\n',
      'index: names no end date 2027-03-27 beside image-size',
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
});
