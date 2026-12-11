/**
 * packageUsers — the repository's own files that import a package, sources and tests apart (D-215).
 *
 * Why: after an update, the tests of the files that use the package are the ones to run first, and a reviewer reads
 *      the sources to see what the package is used for.
 * Spec: NFR-009
 * Invariants:
 *   - Searches `apps/`, `packages/` and `tools/`, without `node_modules`, `dist`, `.next`, `coverage`, `var` (the
 *     server's runtime storage, which git ignores) and hidden folders.
 *   - Leaves out `tools/dependency-update/test`, this tool's own tests, whose files hold import lines as sample
 *     text (D-217). A test elsewhere that imports the package is kept, as is a source in `tools/dependency-update`.
 *   - A file uses a package when it names it exactly, or a path inside it, in `from '…'`, `import '…'`,
 *     `require('…')`, `import('…')`, or a mock of it (`vi.mock`, `vi.doMock`, `jest.mock`, `jest.doMock`), with
 *     single, double or back quotes in a call. A test that only mocks the package is among the tests to run. A name
 *     that is only the start of another name (`next` and `next-intl` or `@next/env`) does not match.
 *   - A test is a file under a `test`, `tests`, `__tests__`, `e2e` or `a11y` folder, or with `.test.` or `.spec.`
 *     in its name; every other file is a source.
 *   - Reads files only.
 * Collaborators: ./applyReview.mjs.
 * Tests: tools/dependency-update/test/packageUsers.test.mjs
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const FOLDERS = ['apps', 'packages', 'tools'];
const SKIPPED = new Set(['node_modules', 'dist', '.next', 'coverage', 'var']);
const OWN_TESTS = 'tools/dependency-update/test';
const CODE = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const TEST_FOLDER = /(^|\/)(test|tests|__tests__|e2e|a11y)\//;
const TEST_NAME = /\.(test|spec)\.[^/]+$/;

/** A text with every regular-expression character escaped. */
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/**
 * Whether a file's text imports a package.
 * @param {string} text - The file's text.
 * @param {string} name - The package's name.
 * @returns {boolean} True when it imports the package or a path inside it.
 */
export function importsPackage(text, name) {
  const quoted = (mark) => `${mark}${escaped(name)}(?:\\/[^${mark}]*)?${mark}`;
  const target = `(?:${quoted("'")}|${quoted('"')})`;
  const called = `(?:${target}|${quoted('`')})`;
  const call = '(?:require|import|(?:vi|jest)\\.(?:mock|doMock))';
  const pattern = new RegExp(
    `(\\bfrom\\s*${target})|(\\bimport\\s*${target})|((?:^|[^\\w.])${call}\\s*\\(\\s*${called}\\s*[,)])`,
  );
  return pattern.test(text);
}

/** Every code file under a folder, as repository-relative paths. */
function codeFiles(root, folder) {
  const found = [];
  const walk = (relative) => {
    for (const item of readdirSync(join(root, relative), { withFileTypes: true })) {
      const path = `${relative}/${item.name}`;
      const searched = !SKIPPED.has(item.name) && !item.name.startsWith('.') && path !== OWN_TESTS;
      if (item.isDirectory() && searched) walk(path);
      else if (item.isFile() && CODE.test(item.name)) found.push(path);
    }
  };
  if (existsSync(join(root, folder))) walk(folder);
  return found;
}

/**
 * The repository's own files that import a package.
 * @param {string} root - The repository's root folder (an absolute path).
 * @param {string} name - The package's name.
 * @returns {{ sources: string[], tests: string[] }} Repository-relative paths, sorted.
 */
export function packageUsers(root, name) {
  const users = FOLDERS.flatMap((folder) => codeFiles(root, folder))
    .filter((file) => importsPackage(readFileSync(join(root, file), 'utf8'), name))
    .sort();
  const isTest = (file) => TEST_FOLDER.test(file) || TEST_NAME.test(file);
  return { sources: users.filter((file) => !isTest(file)), tests: users.filter(isTest) };
}
