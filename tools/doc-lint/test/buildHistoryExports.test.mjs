/**
 * Tests of the documentation of the build-history check, the command that lowers its list and doc-lint's own command:
 * every export has a summary, as DOC-002 asks of every file in tools/, and every module header names on its Tests
 * line each test file that tests it. The export-docs check reads only TypeScript, so these files are copied into a
 * tree under a `.ts` name and that check runs on the copies.
 *
 * Spec: DOC-016
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { run as exportDocs } from '../checks/exportDocs.mjs';
import { makeRepo, removeTempRepos } from './tempRepo.mjs';

afterAll(removeTempRepos);

const TOOL = fileURLToPath(new URL('..', import.meta.url));
const FILES = [
  'checks/buildHistory.mjs',
  'historyAllowance.mjs',
  'docLint.mjs',
  ...readdirSync(`${TOOL}/lib`)
    .filter((file) => file.startsWith('buildHistory'))
    .map((file) => `lib/${file}`),
];
const TESTS = readdirSync(`${TOOL}/test`)
  .filter((file) => file.endsWith('.test.mjs'))
  .map((file) => [file, readFileSync(`${TOOL}/test/${file}`, 'utf8')]);
/** How a test runs the check: through the helper that runs it, or by its name. */
const RUNS_CHECK = /\bcheckHistory\b|[='"]build-history['"]/;

/**
 * The test files that test a module: this one, which reads them all, each that imports the module or runs it as a
 * command, and, for the check itself, each that runs the check.
 */
function testersOf(file) {
  const name = file.split('/').pop();
  const tests = (text) =>
    text.includes(`'../${file}'`) ||
    text.includes(`/${file}\``) ||
    text.includes(`run('${name}'`) ||
    (file === 'checks/buildHistory.mjs' && RUNS_CHECK.test(text));
  const found = TESTS.filter(([, text]) => tests(text)).map(([test]) => test);
  return [...new Set(['buildHistoryExports.test.mjs', ...found])];
}

/** The test files a module's header names from its Tests label on, each as a pattern; `*` stands for any part. */
function namedTests(text) {
  const header = text.slice(0, text.indexOf('*/'));
  const names = header.slice(header.indexOf('Tests:')).match(/[\w.*-]+\.test\.mjs/g) ?? [];
  return names.map(
    (name) => new RegExp(`^${name.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`),
  );
}

describe('[DOC-016] the documentation of the check, its library and the two commands', () => {
  it('[DOC-016] every export of the check, its library and the two commands has a summary', () => {
    // Arrange
    const copies = Object.fromEntries(
      FILES.map((file) => [
        `tools/doc-lint/${file.replace(/\.mjs$/, '.ts')}`,
        readFileSync(`${TOOL}/${file}`, 'utf8'),
      ]),
    );
    const root = makeRepo(copies);
    // Act
    const found = exportDocs({ root, files: Object.keys(copies), ids: new Set() });
    // Assert
    expect(found.filter((problem) => /has no TSDoc/.test(problem.message))).toEqual([]);
    expect(FILES).toContain('lib/buildHistoryScan.mjs');
  });

  it('[DOC-016] each module header names every test file that imports the module or runs it', () => {
    // Arrange
    const named = FILES.map((file) => [file, namedTests(readFileSync(`${TOOL}/${file}`, 'utf8'))]);
    // Act
    const missing = named.flatMap(([file, patterns]) =>
      testersOf(file)
        .filter((test) => !patterns.some((pattern) => pattern.test(test)))
        .map((test) => `${file}: ${test}`),
    );
    // Assert
    expect(missing).toEqual([]);
    expect(testersOf('historyAllowance.mjs')).toContain('buildHistoryProblems.test.mjs');
  });
});
