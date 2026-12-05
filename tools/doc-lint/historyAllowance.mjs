/**
 * historyAllowance — lowers the build-history allowance list to today's counts (`npm run doc:history-allowance`).
 *
 * Why: a change that removes build history from a file must lower that file's allowance in the same change, or the
 *      check fails; this command does it, and it never raises an allowance, so the list only shrinks (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - Writes tools/doc-lint/build-history-allowance.json only when no count rose above its allowance and no entry
 *     page holds history; otherwise it writes nothing, lists the rises and exits 1.
 *   - A list that is not valid JSON, names a key twice, or is not an object of files is not touched: the command
 *     prints the same line as the check (`✗ <file>:<line> [DOC-016 build-history] …`) and exits 1, since lowering it
 *     would throw away the counts a reader has to choose between by hand.
 *   - With no list yet, today's counts become the list (entry pages excluded).
 *   - `--root=<dir>` works on another tree (used by the tests).
 * Usage: npm run doc:history-allowance
 * Collaborators: ./lib/buildHistoryScan.mjs, ./lib/buildHistoryAllowance.mjs, ./lib/buildHistoryAllowanceFile.mjs,
 *   ./checks/buildHistory.mjs (the check's id and name).
 * Tests: tools/doc-lint/test/buildHistoryCheck.test.mjs, tools/doc-lint/test/buildHistoryProblems.test.mjs,
 *   tools/doc-lint/test/buildHistoryAllowanceFile.test.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALLOWANCE_FILE, formatAllowance, loweredAllowance } from './lib/buildHistoryAllowance.mjs';
import { readAllowance } from './lib/buildHistoryAllowanceFile.mjs';
import { ENTRY_PAGES, historyCounts } from './lib/buildHistoryScan.mjs';
import { id, name } from './checks/buildHistory.mjs';

/**
 * Lowers the allowance list of a tree to its counts of today.
 * @param {string} root - Absolute repository root.
 * @returns {{written: boolean, rises: {file: string, form: string, count: number, allowed: number}[],
 *   problem?: {file: string, line: number, message: string}}} Whether the list was written, and every count above
 *   its allowance (then nothing is written); or the problem with the list itself, when it cannot be read.
 */
export function lowerAllowance(root) {
  const { allowance: listed, problem } = readAllowance(root);
  if (problem) return { written: false, rises: [], problem };
  const counts = new Map([...historyCounts(root)].map(([file, entry]) => [file, entry.counts]));
  const { allowance, rises } = loweredAllowance(counts, listed, { cleanFiles: ENTRY_PAGES });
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
  if (problem) console.error(`✗ ${problem.file}:${problem.line} [${id} ${name}] ${problem.message}`);
  for (const rise of rises) {
    console.error(
      `✗ ${rise.file}: ${rise.count} ${rise.form}, allowed ${rise.allowed}; write the reason in words`,
    );
  }
  if (!written) process.exit(1);
  console.log(`✓ ${ALLOWANCE_FILE} lowered to today's counts.`);
}
