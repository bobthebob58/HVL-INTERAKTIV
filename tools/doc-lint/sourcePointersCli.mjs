/**
 * sourcePointersCli — the commands for the papers' pointers to a file and line: check them, re-point the ones whose
 * text has moved, or record what they point at.
 *
 * Why: the test in ./test/sourcePointers.test.mjs says what is wrong; these commands are how it is put right
 *      (D-194). `--fix` is the everyday one: it follows text that moved. `--record` is for after a person has read a
 *      pointer whose text was changed or removed and has re-pointed it.
 * Spec: NFR-004
 * Invariants:
 *   - `--check` changes nothing and exits 1 when a pointer is wrong.
 *   - `--fix` and `--record` print every change they make; `--fix` then checks, and exits 1 when something is left
 *     for a person.
 * Usage:
 *   npm run pointers:check    which pointers are wrong
 *   npm run pointers:fix      re-point every pointer whose text is on one other line now
 *   npm run pointers:record   record what every pointer points at now (after reading them)
 * Collaborators: ./lib/sourcePointers.mjs, ./lib/sourcePointerFixes.mjs.
 * Tests: tools/doc-lint/test/sourcePointers.test.mjs
 */
import { fileURLToPath } from 'node:url';
import { fixPointers, recordPointers } from './lib/sourcePointerFixes.mjs';
import { pointerProblems } from './lib/sourcePointers.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

/**
 * Runs one command.
 * @param {string[]} argv - The arguments after the script.
 * @param {string} [root] - The repository's folder.
 * @param {(line: string) => void} [print] - Where the lines go.
 * @returns {number} The exit code.
 */
export function main(argv, root = ROOT, print = console.log) {
  if (argv.includes('--record')) {
    const changes = recordPointers(root);
    changes.forEach((line) => print(line));
    print(`Recorded: ${changes.length} entries added, changed or dropped.`);
    return 0;
  }
  if (argv.includes('--fix')) {
    const moved = fixPointers(root);
    moved.forEach((line) => print(line));
    print(`Re-pointed: ${moved.length}.`);
  }
  const problems = pointerProblems(root);
  problems.forEach((line) => print(`✗ ${line}`));
  if (problems.length === 0) print('✓ every pointer to a file and line points at its recorded text.');
  return problems.length === 0 ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
