/**
 * historyAllowance — lowers the build-history allowance list to today's counts (`npm run doc:history-allowance`).
 *
 * Why: a change that removes build history from a file must lower that file's allowance in the same change, or the
 *      check fails; this command does it, and it never raises an allowance, so the list only shrinks (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - Writes tools/doc-lint/build-history-allowance.json only when no count rose above its allowance and no entry
 *     page holds history; otherwise it writes nothing, prints each rise in the check's own words and exits 1
 *     (`✗ <file>:<line> [DOC-016 build-history] has N <form in words>, its allowance is M: …; on lines …`), so
 *     the person who runs it is told the same lines as the check would tell them.
 *   - A list that is not valid JSON, names a key twice, or is not an object of files is not touched: the command
 *     prints the same line as the check (`✗ <file>:<line> [DOC-016 build-history] …`) and exits 1, since lowering
 *     it would throw away the counts a reader has to choose between by hand.
 *   - With no list yet, today's counts become the list (entry pages excluded).
 *   - `--root=<dir>` works on another tree (used by the tests).
 * Usage: npm run doc:history-allowance
 * Collaborators: ./lib/buildHistoryScan.mjs, ./lib/buildHistoryAllowance.mjs (the lowering, and the words of a rise),
 *   ./lib/buildHistoryAllowanceFile.mjs, ./checks/buildHistory.mjs (the check's id and name).
 * Tests: tools/doc-lint/test/buildHistoryCheck.test.mjs, tools/doc-lint/test/buildHistoryProblems.test.mjs,
 *   tools/doc-lint/test/buildHistoryAllowanceFile.test.mjs, tools/doc-lint/test/buildHistoryExports.test.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALLOWANCE_FILE,
  formatAllowance,
  loweredAllowance,
  riseProblem,
} from './lib/buildHistoryAllowance.mjs';
import { readAllowance } from './lib/buildHistoryAllowanceFile.mjs';
import { ENTRY_PAGES, historyCounts } from './lib/buildHistoryScan.mjs';
import { id, name } from './checks/buildHistory.mjs';

/**
 * Lowers the allowance list of a tree to its counts of today.
 * @param {string} root - Absolute repository root.
 * @returns {{written: boolean, rises: {file: string, form: string, count: number, allowed: number, lines: number[]}[],
 *   problem?: {file: string, line: number, message: string}}} Whether the list was written, and every count above
 *   its allowance with the lines of its matches (then nothing is written); or the problem with the list itself, when
 *   it cannot be read.
 */
export function lowerAllowance(root) {
  const { allowance: listed, problem } = readAllowance(root);
  if (problem) return { written: false, rises: [], problem };
  const found = historyCounts(root);
  const counts = new Map([...found].map(([file, entry]) => [file, entry.counts]));
  const { allowance, rises: risen } = loweredAllowance(counts, listed, { cleanFiles: ENTRY_PAGES });
  const rises = risen.map((rise) => ({ ...rise, lines: found.get(rise.file)?.lines[rise.form] ?? [] }));
  if (rises.length > 0) return { written: false, rises };
  const path = join(root, ALLOWANCE_FILE);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, formatAllowance(allowance));
  return { written: true, rises };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rootArg = process.argv.find((a) => a.startsWith('--root='))?.slice('--root='.length);
  const root = resolve(rootArg ?? fileURLToPath(new URL('../../', import.meta.url)));
  const { written, rises, problem } = lowerAllowance(root);
  for (const shown of [...(problem ? [problem] : []), ...rises.map(riseProblem)]) {
    console.error(`✗ ${shown.file}:${shown.line} [${id} ${name}] ${shown.message}`);
  }
  if (!written) process.exit(1);
  console.log(`✓ ${ALLOWANCE_FILE} lowered to today's counts.`);
}
