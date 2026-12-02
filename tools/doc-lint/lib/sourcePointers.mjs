/**
 * sourcePointers — finds the pointers to a file and line (`src/config/env.ts:81`) in the living papers, and tells
 * which of them no longer point at the text that is recorded for them.
 *
 * Why: the assurance papers send an evaluator to a line. A line added above it moves the code and leaves the
 *      pointer on other text: about 100 of some 350 pointers were stale on 2026-12-02, and nothing told anyone
 *      (D-194). The record holds the text each pointer was read against, so a moved line is found and named.
 * Spec: NFR-004
 * Invariants:
 *   - Held: every `.md` file directly in `HELD_FOLDERS` (not in their subfolders). The dated logs (`PROGRESS.md`, `docs/DECISIONS.md`) say what was
 *     true on their day and are not held; `docs/reference/` points into other projects' files.
 *   - A pointer is held when its path is a file of this repository: as written, or under one of `PATH_ROOTS` (the
 *     papers write `src/…` for `apps/server/src/…`). A path that is no file here (a package's or another project's
 *     file) is not held. A short path that fits under two roots is a problem; `./x` names `x` at the root.
 *   - A pointer is written in backticks. `a.ts:24-30,113-115` is two pointers, and so is `a.ts:24, 113–115`; a
 *     range may be written with a hyphen or an en dash. The record's key is the file's path from the repository
 *     root and the lines (with a hyphen), its value the trimmed text of the first line.
 *   - Reads files only; ./sourcePointerFixes.mjs changes them.
 * Collaborators: ./sourcePointerFixes.mjs, ../sourcePointersCli.mjs, ../pointerRecord.json.
 * Tests: tools/doc-lint/test/sourcePointers.test.mjs
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** The folders whose papers are held. */
export const HELD_FOLDERS = [
  'docs/assurance',
  'docs/ops',
  'docs/privacy',
  'docs/handoff',
  'docs/testing',
  'docs/accessibility',
];
/** Where a path that is not written from the repository root is looked for, in this order. */
export const PATH_ROOTS = ['', 'apps/server/', 'apps/server/src/', 'apps/web/', 'apps/web/src/'];
/** The record's place, from the repository root. */
export const RECORD_FILE = 'tools/doc-lint/pointerRecord.json';

const CODE_SPAN = /`([^`\n]+)`/g;
const POINTER =
  /([A-Za-z0-9_@.()[\]/-]+\.[A-Za-z0-9]+):(\d+(?:[-–]\d+)?(?:, ?\d+(?:[-–]\d+)?(?! ?[A-Za-z]))*)/g;
const RANGE = /(\d+)(?:([-–])(\d+))?/g;
const isFile = (path) => existsSync(path) && statSync(path).isFile();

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
 * The file a written path names.
 * @param {string} root - The repository's folder.
 * @param {string} written - The path as the paper writes it.
 * @returns {string | undefined} The path from the root, or undefined when it is no file of this repository.
 */
export const resolvePath = (root, written) => pathCandidates(root, written)[0];

/**
 * Every file a written path could name.
 * @param {string} root - The repository's folder.
 * @param {string} written - The path as the paper writes it; `./x` is `x` at the repository root and nothing else.
 * @returns {string[]} Paths from the root; more than one when the short path fits under several roots.
 */
export function pathCandidates(root, written) {
  if (written.includes('node_modules/') || written.startsWith('/')) return [];
  const paths = written.startsWith('./') ? [written.slice(2)] : PATH_ROOTS.map((prefix) => prefix + written);
  return paths.filter((path) => isFile(join(root, path)));
}

/**
 * The pointers a paper holds, one per range of lines.
 * @param {string} root - The repository's folder.
 * @param {string} document - The paper, from the root.
 * @returns {{document: string, file: string, from: number, to: number, key: string, dash: string, start: number,
 *   end: number}[]} Each with the place of its line numbers in the paper's text (`start` to `end`) and the dash
 *   its range is written with.
 */
export function pointersIn(root, document) {
  const text = readFileSync(join(root, document), 'utf8');
  const found = [];
  for (const span of text.matchAll(CODE_SPAN)) {
    for (const match of span[1].matchAll(POINTER)) {
      const candidates = pathCandidates(root, match[1]);
      const file = candidates[0];
      if (!file) continue;
      const list = span.index + 1 + match.index + match[1].length + 1;
      for (const range of match[2].matchAll(RANGE)) {
        const from = Number(range[1]);
        const to = Number(range[3] ?? range[1]);
        const key = `${file}:${from}${range[3] ? `-${to}` : ''}`;
        const start = list + range.index;
        found.push({
          document,
          file,
          written: match[1],
          candidates,
          from,
          to,
          key,
          dash: range[2] ?? '-',
          start,
          end: start + range[0].length,
        });
      }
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
 * The record as it is stored.
 * @param {string} root - The repository's folder.
 * @returns {Record<string, Record<string, string>>} Per paper, per pointer key, the recorded text.
 */
export const readRecord = (root) =>
  existsSync(join(root, RECORD_FILE)) ? JSON.parse(readFileSync(join(root, RECORD_FILE), 'utf8')) : {};

/**
 * Where a recorded text is in a file now.
 * @param {string[]} lines - The file's trimmed lines (`trimmedLines`).
 * @param {string} text - The recorded text.
 * @returns {number[]} The numbers of the lines that hold exactly that text.
 */
export const linesWith = (lines, text) => lines.flatMap((line, at) => (at > 0 && line === text ? [at] : []));

/**
 * What is wrong with one pointer.
 * @param {string} root - The repository's folder.
 * @param {ReturnType<typeof pointersIn>[number]} pointer - The pointer.
 * @param {string | undefined} recorded - The text recorded for it.
 * @returns {string | undefined} The problem in words, or undefined.
 */
export function pointerProblem(root, pointer, recorded) {
  if (pointer.candidates.length > 1)
    return `${pointer.document} writes ${pointer.written}, which is ${pointer.candidates.join(' and ')}: write the path from the repository root, with ./ for a file at the root`;
  const lines = trimmedLines(root, pointer.file);
  const at = `${pointer.document} points at ${pointer.key}`;
  if (pointer.from < 1 || pointer.to < pointer.from || pointer.to >= lines.length)
    return `${at}, which the file does not have`;
  if (recorded === undefined)
    return `${at}, which is not in the record: read it, then run npm run pointers:record`;
  if (lines[pointer.from] === recorded) return undefined;
  const now = linesWith(lines, recorded);
  if (now.length === 1)
    return `${at}, but the text it was read against is on line ${now[0]} now: run npm run pointers:fix`;
  const where = now.length === 0 ? 'is gone from the file' : `is on ${now.length} lines`;
  return `${at}, but the text it was read against («${recorded.slice(0, 60)}») ${where}: try npm run pointers:fix; if it stays, read the paper, re-point it, then run npm run pointers:record`;
}

/**
 * Every problem with the pointers of the held papers.
 * @param {string} root - The repository's folder.
 * @param {Record<string, Record<string, string>>} [record] - The record; the stored one by default.
 * @returns {string[]} Problems; empty when every pointer points at its recorded text and the record holds no more.
 */
export function pointerProblems(root, record = readRecord(root)) {
  const problems = [];
  const seen = new Set();
  for (const document of heldDocuments(root)) {
    for (const pointer of pointersIn(root, document)) {
      seen.add(`${document}|${pointer.key}`);
      const problem = pointerProblem(root, pointer, record[document]?.[pointer.key]);
      if (problem) problems.push(problem);
    }
  }
  for (const [document, entries] of Object.entries(record))
    for (const key of Object.keys(entries))
      if (!seen.has(`${document}|${key}`))
        problems.push(
          `the record holds ${key} for ${document}, which no longer points there: run npm run pointers:record`,
        );
  return problems;
}
