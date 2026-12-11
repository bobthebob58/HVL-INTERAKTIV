/**
 * repo — file discovery and requirement-ID lookup shared by every doc-lint check.
 *
 * Why: all checks must agree on which files are "source files" and which requirement IDs exist,
 *      otherwise one check could pass a file another check rejects.
 * Spec: DOC-001
 * Invariants:
 *   - Source files are the files under apps/, packages/ and tools/ (SOURCE_ROOTS, also the package roots), the
 *     settings files at the top named `<name>.config.<ext>` (eslint.config.mjs, stylelint.config.mjs,
 *     vitest.config.mjs) and the files under deploy/, each with a source extension.
 *   - Vendored, generated and fetched third-party files are never checked (they are not ours).
 *   - Requirement IDs are read with the same heading pattern as tools/spec-trace.
 * Collaborators: every module in ../checks, ../docLint.mjs.
 * Tests: tools/doc-lint/test/docLint.headers.test.mjs (exercised through the checks).
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

/** Directories that hold our own code and therefore must follow the Documentation Standard. */
export const SOURCE_ROOTS = ['apps', 'packages', 'tools'];
/** Folders outside SOURCE_ROOTS whose files the checks read too: the deployment files are code of ours. */
export const EXTRA_SOURCE_DIRS = ['deploy'];
/** The settings files at the repository's top that the checks read: `<name>.config.<source extension>`. */
const ROOT_SETTINGS_FILE = /^[\w-]+\.config\.[cm]?[jt]s$/;
/** File extensions treated as source code. */
export const SOURCE_EXTENSIONS = new Set(['.ts', '.mts', '.tsx', '.js', '.mjs', '.cjs', '.css', '.sh']);

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'coverage',
  '.next',
  'vendor',
  'generated',
  'migrations',
  'var',
]);
// WHY: apps/server/h5p holds H5P's own core and editor files, fetched and hash-verified (D-027). Next.js writes
// apps/web/next-env.d.ts itself whenever it builds, runs or generates types, and it is not committed (D-068).
const SKIP_PATHS = ['apps/server/h5p/', 'apps/web/next-env.d.ts'];

/**
 * Lists every file under `dir` (repository-relative), skipping build output and third-party code.
 * @param {string} root - Absolute repository root.
 * @param {string} dir - Repository-relative directory.
 * @returns {string[]} Sorted repository-relative paths.
 */
export function listFiles(root, dir) {
  const abs = join(root, dir);
  if (!existsSync(abs) || !statSync(abs).isDirectory()) return [];
  return readdirSync(abs, { withFileTypes: true })
    .flatMap((entry) => {
      const rel = dir === '.' ? entry.name : `${dir}/${entry.name}`;
      if (SKIP_DIRS.has(entry.name) || SKIP_PATHS.some((p) => `${rel}/`.startsWith(p))) return [];
      return entry.isDirectory() ? listFiles(root, rel) : [rel];
    })
    .sort();
}

/**
 * Lists our own source files (see the header's Invariants), excluding test fixtures (which may be broken on
 * purpose).
 * @param {string} root - Absolute repository root.
 * @returns {string[]} Repository-relative paths.
 */
export function sourceFiles(root) {
  // WHY: the lint and test settings at the top and the deployment scripts are code people read and change, so
  // they follow the same Documentation Standard as apps/, packages/ and tools/ (D-212).
  const settings = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && ROOT_SETTINGS_FILE.test(entry.name))
    .map((entry) => entry.name)
    .sort();
  return [
    ...SOURCE_ROOTS.flatMap((d) => listFiles(root, d)),
    ...settings,
    ...EXTRA_SOURCE_DIRS.flatMap((d) => listFiles(root, d)),
  ].filter((f) => SOURCE_EXTENSIONS.has(extname(f)) && !f.includes('/fixtures/'));
}

/** True for test files, which follow lighter header rules but must name requirements. */
export const isTestFile = (file) => /\.(test|spec|int\.test)\.[cm]?[jt]sx?$/.test(file);

/**
 * Reads a repository file as UTF-8 text.
 * @param {string} root - Absolute repository root.
 * @param {string} file - Repository-relative path.
 */
export const read = (root, file) => readFileSync(join(root, file), 'utf8');

/**
 * Collects every requirement ID defined in docs/specs and the Documentation Standard.
 * @param {string} root - Absolute repository root.
 * @returns {Set<string>} IDs such as "SEC-001".
 */
export function knownRequirementIds(root) {
  const ids = new Set();
  const sources = [...listFiles(root, 'docs/specs'), 'docs/DOCUMENTATION-STANDARD.md'];
  for (const file of sources.filter((f) => f.endsWith('.md') && existsSync(join(root, f)))) {
    for (const m of read(root, file).matchAll(/^#### ([A-Z][A-Z0-9]*-\d{3}) · /gm)) ids.add(m[1]);
  }
  return ids;
}

/** Matches requirement-shaped tokens such as "H5P-001". */
export const ID_PATTERN = /\b[A-Z][A-Z0-9]{1,5}-\d{3}\b/g;
