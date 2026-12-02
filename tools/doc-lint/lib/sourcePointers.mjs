/**
 * sourcePointers — finds the pointers to a file and line (`src/config/env.ts:81`) in the living papers, and tells
 * which of them no longer point at the text that is recorded for them.
 *
 * Why: the assurance papers send an evaluator to a line. A line added above it moves the code and leaves the
 *      pointer on other text: 140 of some 400 pointers were stale on 2026-12-02, and nothing told anyone (D-194).
 *      The record holds the text each pointer was read against, so a moved line is found and named.
 * Spec: NFR-004
 * Invariants:
 *   - Held: every `.md` file directly in `HELD_FOLDERS` (not in their subfolders). The dated logs (`PROGRESS.md`,
 *     `docs/DECISIONS.md`) say what was true on their day and are not held; `docs/reference/` points into other
 *     projects' files.
 *   - A pointer is a path, a colon and lines, with or without backticks: `a.ts:24-30,113-115` is two pointers, and
 *     so is `a.ts:24, 113–115`. It is held when ./sourcePointerPaths.mjs finds the file; a path that fits several
 *     files is a problem. Lines named in words («runbook.md, lines 12–14») cannot be held, and are a problem
 *     (./sourcePointerForms.mjs).
 *   - The record's key is the file's path from the repository root and the lines (with a hyphen). Its value is the
 *     trimmed text of the line, and for a range the first and the last line, so lines added inside a range are
 *     found too. A pointer may not start on an empty line: an empty line is no evidence.
 *   - Reads files only; ./sourcePointerFixes.mjs changes them.
 * Collaborators: ./sourcePointerPaths.mjs, ./sourcePointerForms.mjs, ./sourcePointerFixes.mjs,
 *   ../sourcePointersCli.mjs, ../pointerRecord.json.
 * Tests: tools/doc-lint/test/sourcePointers.test.mjs, tools/doc-lint/test/sourcePointerEdges.test.mjs
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { linesInWords } from './sourcePointerForms.mjs';
import { forgetFiles, isFile, pathCandidates } from './sourcePointerPaths.mjs';

/** The folders whose papers are held. */
export const HELD_FOLDERS = [
  'docs/assurance',
  'docs/ops',
  'docs/privacy',
  'docs/handoff',
  'docs/testing',
  'docs/accessibility',
];
/** The record's place, from the repository root. */
export const RECORD_FILE = 'tools/doc-lint/pointerRecord.json';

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
 * The pointers a paper holds, one per range of lines.
 * @param {string} root - The repository's folder.
 * @param {string} document - The paper, from the root.
 * @returns {{document: string, file: string, written: string, candidates: string[], from: number, to: number,
 *   key: string, dash: string, start: number, end: number}[]} Each with the files its path fits, the place of its
 *   line numbers in the paper's text (`start` to `end`) and the dash its range is written with.
 */
export function pointersIn(root, document) {
  const text = readFileSync(join(root, document), 'utf8');
  const found = [];
  for (const match of text.matchAll(POINTER)) {
    const written = match[1].replace(/^[([]+/, '');
    const candidates = pathCandidates(root, written);
    if (candidates.length === 0) continue;
    const list = match.index + match[1].length + 1;
    for (const range of match[2].matchAll(RANGE)) {
      const [from, to] = [Number(range[1]), Number(range[3] ?? range[1])];
      const key = `${candidates[0]}:${from}${range[3] ? `-${to}` : ''}`;
      const [start, dash] = [list + range.index, range[2] ?? '-'];
      const end = start + range[0].length;
      found.push({ document, file: candidates[0], written, candidates, from, to, key, dash, start, end });
    }
  }
  return found;
}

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
 * What the record holds for lines: the line's text, and for a range its first and last line.
 * @param {string[]} lines - The file's trimmed lines (`trimmedLines`).
 * @param {number} from - The first line.
 * @param {number} to - The last line.
 * @returns {string} The text to record or compare.
 */
export const textAt = (lines, from, to) => (to === from ? lines[from] : `${lines[from]}\n${lines[to]}`);

/**
 * Where recorded text is in a file now.
 * @param {string[]} lines - The file's trimmed lines.
 * @param {string} recorded - The recorded text.
 * @param {number} length - How many lines the pointer spans beyond its first (0 for one line).
 * @returns {number[]} Every first line at which the file holds exactly that text.
 */
export const placesOf = (lines, recorded, length) =>
  lines.flatMap((_, at) =>
    at > 0 && at + length < lines.length && textAt(lines, at, at + length) === recorded ? [at] : [],
  );

/**
 * The record as it is stored.
 * @param {string} root - The repository's folder.
 * @returns {Record<string, Record<string, string>>} Per paper, per pointer key, the recorded text.
 */
export const readRecord = (root) =>
  existsSync(join(root, RECORD_FILE)) ? JSON.parse(readFileSync(join(root, RECORD_FILE), 'utf8')) : {};

/**
 * Whether a recorded pointer's file is gone while its paper still names it.
 * @param {string} root - The repository's folder.
 * @param {string} document - The paper.
 * @param {string} key - The record's key.
 * @returns {boolean} True when the file does not exist and the paper holds its name with that first line.
 */
export function goneButNamed(root, document, key) {
  const [file, lines] = [key.slice(0, key.lastIndexOf(':')), key.slice(key.lastIndexOf(':') + 1)];
  if (isFile(join(root, file)) || !isFile(join(root, document))) return false;
  // WHY: «a.ts:1» is not named by «a.ts:12»: the first line must end where the paper's number ends.
  const name = basename(file).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`${name}:${lines.split('-')[0]}(?!\\d)`).test(readFileSync(join(root, document), 'utf8'));
}

/**
 * What is wrong with one pointer.
 * @param {string} root - The repository's folder.
 * @param {ReturnType<typeof pointersIn>[number]} pointer - The pointer.
 * @param {string | undefined} recorded - The text recorded for it.
 * @returns {string | undefined} The problem in words, or undefined.
 */
export function pointerProblem(root, pointer, recorded) {
  const { document, key, from, to } = pointer;
  if (pointer.candidates.length > 1)
    return `${document} writes ${pointer.written}, which is ${pointer.candidates.slice(0, 3).join(' and ')}: write the path from the repository root, with ./ for a file at the root`;
  const lines = trimmedLines(root, pointer.file);
  const at = `${document} points at ${key}`;
  if (from < 1 || to < from || to >= lines.length) return `${at}, which the file does not have`;
  if (lines[from] === '')
    return `${at}, which starts on an empty line: start it on the line that holds the text`;
  if (recorded === undefined)
    return `${at}, which is not in the record: read it, then run npm run pointers:record`;
  if (textAt(lines, from, to) === recorded) return undefined;
  const now = placesOf(lines, recorded, to - from);
  if (now.length === 1)
    return `${at}, but the text it was read against is on line ${now[0]} now: run npm run pointers:fix`;
  const where = now.length === 0 ? 'is gone from the file' : `is in ${now.length} places`;
  return `${at}, but the text it was read against («${recorded.replace('\n', '» … «').slice(0, 80)}») ${where}: read the paper, re-point it, then run npm run pointers:record`;
}

/**
 * Every problem with the pointers of the held papers.
 * @param {string} root - The repository's folder.
 * @param {Record<string, Record<string, string>>} [record] - The record; the stored one by default.
 * @returns {string[]} Problems; empty when every pointer points at its recorded text and the record holds no more.
 */
export function pointerProblems(root, record = readRecord(root)) {
  forgetFiles(root);
  const problems = [];
  const seen = new Set();
  for (const document of heldDocuments(root)) {
    for (const { line, words } of linesInWords(readFileSync(join(root, document), 'utf8')))
      problems.push(`${document}:${line} names «${words}» in words: write the file, a colon and the lines`);
    for (const pointer of pointersIn(root, document)) {
      seen.add(`${document}|${pointer.key}`);
      const problem = pointerProblem(root, pointer, record[document]?.[pointer.key]);
      if (problem) problems.push(problem);
    }
  }
  for (const [document, entries] of Object.entries(record)) {
    for (const key of Object.keys(entries).filter((each) => !seen.has(`${document}|${each}`))) {
      problems.push(
        goneButNamed(root, document, key)
          ? `${document} points at ${key}, a file that is gone: correct the path in the paper, then run npm run pointers:record`
          : `the record holds ${key} for ${document}, which no longer points there: run npm run pointers:record`,
      );
    }
  }
  return problems;
}
