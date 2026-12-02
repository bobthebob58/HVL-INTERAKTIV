/**
 * sourcePointerMentions — finds, in the living papers, every place that is written like a pointer to a file and
 * line (`src/config/env.ts:81`), and reads the lines a pointer names.
 *
 * Why: the assurance papers send an evaluator to a line. To hold such a pointer, the check must first see it, in
 *      every form the papers write it, and know which file it means (D-194).
 * Spec: NFR-004
 * Invariants:
 *   - Held: every `.md` file directly in `HELD_FOLDERS` (not in their subfolders). The dated logs (`PROGRESS.md`,
 *     `docs/DECISIONS.md`) say what was true on their day and are not held; `docs/reference/` points into other
 *     projects' files.
 *   - A mention is a path, a colon and lines, with or without backticks: `a.ts:24-30,113-115` is two mentions,
 *     and so is `a.ts:24, 113–115`. A mention whose path names a file here (./sourcePointerPaths.mjs) is a
 *     pointer; its key is that file's path from the repository root and the lines, with a hyphen.
 *   - What is compared for a pointer is the trimmed text of its line, and for a range of its first and its last
 *     line, so lines added to or taken from a range are found.
 *   - Reads files only.
 * Collaborators: ./sourcePointerPaths.mjs, ./sourcePointers.mjs, ./sourcePointerFixes.mjs.
 * Tests: tools/doc-lint/test/sourcePointers.test.mjs, tools/doc-lint/test/sourcePointerForms.test.mjs
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isFile, pathCandidates } from './sourcePointerPaths.mjs';

/** The folders whose papers are held. */
export const HELD_FOLDERS = [
  'docs/assurance',
  'docs/ops',
  'docs/privacy',
  'docs/handoff',
  'docs/testing',
  'docs/accessibility',
];

// WHY: a number after «, » is a line only when no digit, dash or word follows it («12, 3 tests» is one line).
const MORE = /(?:, ?\d+(?:[-–]\d+)?(?![\d–-]| ?[A-Za-z]))*/.source;
const POINTER = new RegExp(`([A-Za-z0-9_@.()[\\]/-]+):(\\d+(?:[-–]\\d+)?${MORE})`, 'g');
const RANGE = /(\d+)(?:([-–])(\d+))?/g;

/**
 * The held papers of a repository.
 * @param {string} root - The repository's folder.
 * @returns {string[]} Paths from the root, sorted.
 */
export function heldDocuments(root) {
  return HELD_FOLDERS.filter((folder) => existsSync(join(root, folder)))
    .flatMap((folder) => readdirSync(join(root, folder)).map((name) => `${folder}/${name}`))
    .filter((file) => file.endsWith('.md') && isFile(join(root, file)))
    .sort();
}

/**
 * Every mention in a paper, one per range of lines, whether or not its path names a file here.
 * @param {string} root - The repository's folder.
 * @param {string} document - The paper, from the root.
 * @returns {{document: string, file: string | undefined, written: string, candidates: string[], from: number,
 *   to: number, lines: string, key: string, dash: string, start: number, end: number}[]} Each with the files its
 *   path fits (`file` is the first), the place of its line numbers in the paper's text (`start` to `end`) and
 *   the dash its range is written with.
 */
export function mentionsIn(root, document) {
  const text = readFileSync(join(root, document), 'utf8');
  const found = [];
  for (const match of text.matchAll(POINTER)) {
    const written = match[1].replace(/^[([]+/, '');
    const candidates = pathCandidates(root, written);
    const list = match.index + match[1].length + 1;
    for (const range of match[2].matchAll(RANGE)) {
      const [from, to] = [Number(range[1]), Number(range[3] ?? range[1])];
      const lines = `${from}${range[3] ? `-${to}` : ''}`;
      const [start, dash] = [list + range.index, range[2] ?? '-'];
      const [file, end] = [candidates[0], start + range[0].length];
      found.push({
        document,
        file,
        written,
        candidates,
        from,
        to,
        lines,
        key: `${file}:${lines}`,
        dash,
        start,
        end,
      });
    }
  }
  return found;
}

/**
 * The pointers a paper holds: the mentions whose path names a file here.
 * @param {string} root - The repository's folder.
 * @param {string} document - The paper, from the root.
 * @returns {ReturnType<typeof mentionsIn>} The pointers.
 */
export const pointersIn = (root, document) =>
  mentionsIn(root, document).filter((mention) => mention.candidates.length > 0);

/**
 * The lines of a file, trimmed, the first at index 1.
 * @param {string} root - The repository's folder.
 * @param {string} file - The file, from the root.
 * @returns {string[]} The lines.
 */
export const trimmedLines = (root, file) => [
  '',
  ...readFileSync(join(root, file), 'utf8')
    // WHY: the line end after the last line starts no line.
    .replace(/\n$/, '')
    .split('\n')
    .map((line) => line.trim()),
];

/**
 * What is compared for lines: the line's text, and for a range its first and last line.
 * @param {string[]} lines - The file's trimmed lines (`trimmedLines`).
 * @param {number} from - The first line.
 * @param {number} to - The last line.
 * @returns {string} The text to record or compare.
 */
export const textAt = (lines, from, to) => (to === from ? lines[from] : `${lines[from]}\n${lines[to]}`);

/**
 * Where a text is in a file.
 * @param {string[]} lines - The file's trimmed lines.
 * @param {string} text - The text (`textAt`); an empty text is nowhere.
 * @param {number} length - How many lines the pointer spans beyond its first (0 for one line).
 * @returns {number[]} Every first line at which the file holds exactly that text.
 */
export const placesOf = (lines, text, length) =>
  text === ''
    ? []
    : lines.flatMap((_, at) =>
        at > 0 && at + length < lines.length && textAt(lines, at, at + length) === text ? [at] : [],
      );
