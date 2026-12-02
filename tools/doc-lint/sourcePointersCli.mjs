/**
 * sourcePointersCli — the commands for the papers' pointers to a file and line: check them, re-point the ones whose
 * text has moved, list what they point at, or record it.
 *
 * Why: the test in ./test/sourcePointers.test.mjs says what is wrong; these commands are how it is put right
 *      (D-194). `--fix` is the everyday one: it follows text that moved. `--list` shows a reader the text at each
 *      pointer, to hold against the paper's sentence. `--record` is for after a person has read a pointer whose
 *      text was changed or removed and has re-pointed it.
 * Spec: NFR-004
 * Invariants:
 *   - `--check` and `--list` change nothing; `--check` exits 1 when a pointer is wrong, and `--list` when the
 *     paper it is asked for is not a held one.
 *   - `--fix` and `--record` print every change they make; `--fix` then checks, and exits 1 when something is left
 *     for a person. `--record` records nothing and exits 1 while the text of a pointer has moved: `--fix` first.
 *   - A record that cannot be read is said in one line, with exit code 1; `--record` writes it anew.
 * Usage:
 *   npm run pointers:check             which pointers are wrong
 *   npm run pointers:fix               re-point every pointer whose text is in one other place now
 *   npm run pointers:list -- <paper>   each pointer of a paper (or of all), with the text it points at now: the
 *                                      line, or a range's first and last line
 *   npm run pointers:record            record what every pointer points at now (after reading them)
 * Collaborators: ./lib/sourcePointers.mjs, ./lib/sourcePointerMentions.mjs, ./lib/sourcePointerFixes.mjs,
 *   ./lib/sourcePointerRecording.mjs.
 * Tests: tools/doc-lint/test/sourcePointerCommands.test.mjs
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixPointers, followable } from './lib/sourcePointerFixes.mjs';
import { heldDocuments, pointersIn, textAt, trimmedLines } from './lib/sourcePointerMentions.mjs';
import { recordPointers } from './lib/sourcePointerRecording.mjs';
import { RECORD_FILE, pointerProblems } from './lib/sourcePointers.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

/** One line per pointer: where the paper names it, what it points at, and the text on those lines now. */
function listed(root, papers) {
  return papers.flatMap((document) => {
    const paper = readFileSync(join(root, document), 'utf8');
    return pointersIn(root, document).map((pointer) => {
      const lines = trimmedLines(root, pointer.file);
      const there = pointer.from >= 1 && pointer.to < lines.length;
      const text = there
        ? `«${textAt(lines, pointer.from, pointer.to).replaceAll('\n', '» … «')}»`
        : 'not in the file';
      const now =
        pointer.candidates.length > 1 ? `${text} (the path fits several files; this is the first)` : text;
      return `${document}:${paper.slice(0, pointer.start).split('\n').length}  ${pointer.key}  ${now}`;
    });
  });
}

/** Runs `--list`: every held paper, or the one named. */
function list(asked, root, print) {
  const only = asked?.replace(/^\.\//, '');
  const papers = heldDocuments(root).filter((document) => only === undefined || document === only);
  if (papers.length === 0 && only !== undefined) {
    print(`✗ ${only} is not a held paper: name one from the repository root, or none for all.`);
    return 1;
  }
  listed(root, papers).forEach((line) => print(line));
  return 0;
}

/** Runs `--record`, unless the text of a pointer has moved: recorded then, it would pass where it stands. */
function record(root, print) {
  const moved = followable(root);
  moved.forEach((line) => print(line));
  if (moved.length > 0) {
    print(
      `✗ Not recorded: the text of ${moved.length} pointer${moved.length === 1 ? ' has' : 's have'} moved. Run npm run pointers:fix first; where it leaves one, correct the pointer that stands on its new lines and run it again.`,
    );
    return 1;
  }
  const changes = recordPointers(root);
  changes.forEach((line) => print(line));
  print(`Recorded: ${changes.length} entries added, changed or dropped.`);
  return 0;
}

/** Runs one command; an unreadable record throws. */
function run(argv, root, print) {
  if (argv.includes('--list')) return list(argv[argv.indexOf('--list') + 1], root, print);
  if (argv.includes('--record')) return record(root, print);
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

/**
 * Runs one command.
 * @param {string[]} argv - The arguments after the script.
 * @param {string} [root] - The repository's folder.
 * @param {(line: string) => void} [print] - Where the lines go.
 * @returns {number} The exit code.
 */
export function main(argv, root = ROOT, print = console.log) {
  try {
    return run(argv, root, print);
  } catch (error) {
    // WHY: only the record's own fault is said in a line; any other error is a fault of this tool and is thrown.
    if (!(error instanceof Error) || !error.message.startsWith(RECORD_FILE)) throw error;
    print(`✗ ${error.message}`);
    return 1;
  }
}

// WHY: the exit code is set, and the process ends by itself: `process.exit` would cut a long list short when
// the output goes to a pipe that is read slowly (seen through `npm run`: 429 of 539 lines).
if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
