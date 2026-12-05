/**
 * docLint — runs every Documentation Standard check and reports problems as `file:line message`.
 *
 * Why: the standard only holds if a machine checks it on every commit and in CI; review alone
 *      lets documentation drift.
 * Spec: DOC-001
 * Invariants:
 *   - Exit code 1 when any check reports a problem, 0 otherwise.
 *   - `--only=<name>` runs a single check (e.g. `--only=file-size` for `npm run check:filesize`). A name that matches
 *     no check is refused with exit code 2 and the list of the checks' names, and lint() throws for it: running no
 *     check must never read as a pass.
 *   - `--root=<dir>` lints another tree (used by the tests).
 * Collaborators: ./checks/*.mjs (one rule each), ./lib/repo.mjs.
 * Tests: tools/doc-lint/test/docLint.*.test.mjs (docLint.only.test.mjs for `--only`),
 *   tools/doc-lint/test/buildHistoryProblems.test.mjs, tools/doc-lint/test/buildHistoryExports.test.mjs
 */
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { sourceFiles, knownRequirementIds } from './lib/repo.mjs';
import * as moduleHeader from './checks/moduleHeader.mjs';
import * as exportDocs from './checks/exportDocs.mjs';
import * as rationaleTags from './checks/rationaleTags.mjs';
import * as packageReadme from './checks/packageReadme.mjs';
import * as testReadability from './checks/testReadability.mjs';
import * as fileSize from './checks/fileSize.mjs';
import * as envDocumented from './checks/envDocumented.mjs';
import * as localeParity from './checks/localeParity.mjs';
import * as deviations from './checks/deviations.mjs';
import * as leftovers from './checks/leftovers.mjs';
import * as contentGuides from './checks/contentGuides.mjs';
import * as buildHistory from './checks/buildHistory.mjs';

/** Every check, in the order of the Documentation Standard. */
export const CHECKS = [
  moduleHeader,
  exportDocs,
  rationaleTags,
  packageReadme,
  testReadability,
  fileSize,
  envDocumented,
  localeParity,
  deviations,
  leftovers,
  contentGuides,
  buildHistory,
];

/** A check name that `--only` was given and no check has. */
class UnknownCheckError extends Error {
  /**
   * Words the refusal with the names of the checks there are, so the right one can be picked from it.
   * @param {string} only - The name given.
   */
  constructor(only) {
    super(`no check is named «${only}»; the checks are: ${CHECKS.map((c) => c.name).join(', ')}`);
    this.name = 'UnknownCheckError';
  }
}

/**
 * Runs the selected checks against a repository tree.
 * @param {string} root - Absolute repository root.
 * @param {string} [only] - Name of a single check to run; every check runs when it is left out.
 * @returns {{check: string, id: string, file: string, line: number, message: string}[]} All problems.
 * @throws {UnknownCheckError} When `only` names no check, since running none would look like a pass.
 */
export function lint(root, only) {
  const selected = only === undefined ? CHECKS : CHECKS.filter((c) => c.name === only);
  if (selected.length === 0) throw new UnknownCheckError(only);
  const ctx = { root, files: sourceFiles(root), ids: knownRequirementIds(root) };
  return selected.flatMap((c) => c.run(ctx).map((p) => ({ check: c.name, id: c.id, ...p })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (key) => process.argv.find((a) => a.startsWith(`--${key}=`))?.split('=')[1];
  const root = resolve(arg('root') ?? fileURLToPath(new URL('../../', import.meta.url)));
  let problems;
  try {
    problems = lint(root, arg('only'));
  } catch (error) {
    if (!(error instanceof UnknownCheckError)) throw error;
    console.error(`✗ doc-lint: ${error.message}`);
    process.exit(2);
  }
  for (const p of problems) console.error(`✗ ${p.file}:${p.line} [${p.id} ${p.check}] ${p.message}`);
  if (problems.length > 0) process.exit(1);
  console.log(`✓ doc-lint: ${arg('only') ?? `${CHECKS.length} checks`} passed.`);
}
