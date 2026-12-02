/**
 * sourcePointers — tells which of the papers' pointers to a file and line (`src/config/env.ts:81`) no longer
 * point at the text that is recorded for them, and what else is wrong with how a paper names lines.
 *
 * Why: a line added above a pointed-at line moves the code and leaves the pointer on other text. When each of the
 *      471 pointers of the assurance papers was read against its sentence on 2026-12-02, 106 were wrong, and
 *      nothing had told anyone (D-194). The record holds the text each pointer was read against, so a moved line
 *      is found and named.
 * Spec: NFR-004
 * Invariants:
 *   - The record holds, per paper and pointer key, the text read (./sourcePointerMentions.mjs `textAt`), and with
 *     it how many times the paper names those lines when that is more than once (`{ text, places: 2 }`).
 *   - A problem, in this order for each paper: lines named in words; a path that reads as a file of ours and
 *     names none, and lines that follow a pointer unheld; then per pointer: a path that fits several files
 *     (such a mention is counted for none of them); lines the paper names more or fewer times than the record
 *     holds (one of them was not read); a start on an empty line; a text that is in several places of its file
 *     (it could not be followed, and would pass on the wrong place); a pointer that is not recorded; a text
 *     that has moved (also off the end of its file) or gone; and lines the file lacks. Last, what the record
 *     holds and no paper points at.
 *   - Reads files only; ./sourcePointerFixes.mjs changes them.
 * Collaborators: ./sourcePointerMentions.mjs, ./sourcePointerPaths.mjs, ./sourcePointerForms.mjs,
 *   ./sourcePointerFixes.mjs, ../sourcePointersCli.mjs, ../pointerRecord.json.
 * Tests: tools/doc-lint/test/sourcePointers.test.mjs, tools/doc-lint/test/sourcePointerEdges.test.mjs
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { linesInWords } from './sourcePointerForms.mjs';
import { heldDocuments, mentionsIn, placesOf, textAt, trimmedLines } from './sourcePointerMentions.mjs';
import { forgetFiles, readsAsOurFile } from './sourcePointerPaths.mjs';

/** The record's place, from the repository root. */
export const RECORD_FILE = 'tools/doc-lint/pointerRecord.json';

/**
 * The record as it is stored.
 * @param {string} root - The repository's folder.
 * @returns {Record<string, Record<string, string | {text: string, places: number}>>} Per paper, per pointer
 *   key, the entry.
 * @throws {Error} When the file is there and is not JSON, as after a merge that left its marks.
 */
export function readRecord(root) {
  if (!existsSync(join(root, RECORD_FILE))) return {};
  try {
    return JSON.parse(readFileSync(join(root, RECORD_FILE), 'utf8'));
  } catch {
    throw new Error(
      `${RECORD_FILE} cannot be read (did a merge leave its marks?): mend it, or read the pointers and run npm run pointers:record, which writes it anew`,
    );
  }
}

/**
 * The text of a record entry.
 * @param {string | {text: string, places: number} | undefined} entry - The entry.
 * @returns {string | undefined} The recorded text.
 */
export const recordedText = (entry) => (typeof entry === 'object' ? entry.text : entry);

/**
 * How many times the paper named a recorded pointer.
 * @param {string | {text: string, places: number} | undefined} entry - The entry.
 * @returns {number} 0 for no entry.
 */
export const recordedCount = (entry) =>
  typeof entry === 'object' ? entry.places : entry === undefined ? 0 : 1;

/**
 * The entry for a text named a number of times.
 * @param {string} text - The text.
 * @param {number} count - How many times the paper names the lines.
 * @returns {string | {text: string, places: number}} The text alone when named once.
 */
export const entryOf = (text, count) => (count > 1 ? { text, places: count } : text);

/**
 * What is wrong with one pointer.
 * @param {string} root - The repository's folder.
 * @param {ReturnType<typeof mentionsIn>[number]} pointer - The pointer.
 * @param {string | undefined} recorded - The text recorded for it.
 * @returns {string | undefined} The problem in words, or undefined.
 */
export function pointerProblem(root, pointer, recorded) {
  const { document, key, from, to } = pointer;
  if (pointer.candidates.length > 1)
    return `${document} writes ${pointer.written}, which is ${pointer.candidates.slice(0, 3).join(' and ')}: write the path from the repository root, with ./ for a file at the root`;
  const lines = trimmedLines(root, pointer.file);
  const at = `${document} points at ${key}`;
  const lacking = `${at}, which the file does not have: correct its lines in the paper`;
  if (to < from) return lacking;
  const there = from >= 1 && to < lines.length;
  if (there && lines[from] === '')
    return `${at}, which starts on an empty line: start it on the line that holds the text`;
  const here = there ? textAt(lines, from, to) : undefined;
  const alike = there ? placesOf(lines, here, to - from).length : 0;
  if (alike > 1)
    return `${at}, whose text is in ${alike} places of the file: widen it until its first and last line are in one place only, then run npm run pointers:record`;
  if (recorded === undefined)
    return there ? `${at}, which is not in the record: read it, then run npm run pointers:record` : lacking;
  if (here === recorded) return undefined;
  // WHY: a pointer whose lines the file lost is followed like any other, when its text is still in one place.
  const now = placesOf(lines, recorded, to - from);
  if (now.length === 1)
    return `${at}, but the text it was read against is on line ${now[0]} now: run npm run pointers:fix`;
  const where = now.length === 0 ? 'is gone from the file' : `is in ${now.length} places`;
  return `${at}, but the text it was read against («${recorded.replaceAll('\n', '» … «').slice(0, 80)}») ${where}: read the paper, re-point it, then run npm run pointers:record`;
}

/** The problems of one paper; `seen` collects the keys it points at. */
function paperProblems(root, document, entries, seen) {
  const text = readFileSync(join(root, document), 'utf8');
  const problems = linesInWords(text).map(
    ({ line, words }) =>
      `${document}:${line} names «${words}» in words: write the file, a colon and the lines`,
  );
  const mentions = mentionsIn(root, document);
  for (const { written, lines, start, candidates, more } of mentions) {
    const where = `${document}:${text.slice(0, start).split('\n').length} writes`;
    if (candidates.length === 0 && readsAsOurFile(written))
      problems.push(
        `${where} ${written}:${lines}, which is no file of this repository: correct the path (a package’s file is written from node_modules/)`,
      );
    if (candidates.length > 0 && more !== undefined)
      problems.push(
        `${where} more lines after ${written}:${lines} («${more}») that are not held: write them in one list (a.ts:1, 3-4, 9)`,
      );
  }
  const pointers = mentions.filter((mention) => mention.candidates.length > 0);
  const named = new Map();
  // WHY: a mention whose path fits several files is named by itself and counted for none of them.
  for (const { key, candidates } of pointers)
    if (candidates.length === 1) named.set(key, (named.get(key) ?? 0) + 1);
  for (const pointer of pointers) {
    const [entry, first] = [entries[pointer.key], !seen.has(`${document}|${pointer.key}`)];
    seen.add(`${document}|${pointer.key}`);
    if (pointer.candidates.length > 1) {
      problems.push(pointerProblem(root, pointer, undefined));
      continue;
    }
    // WHY: with a mention the record does not know among them, none can be judged: they share one key.
    if (entry !== undefined && named.get(pointer.key) !== recordedCount(entry)) {
      if (first)
        problems.push(
          `${document} names ${pointer.key} in ${named.get(pointer.key)} places and the record holds ${recordedCount(entry)}: read each against its sentence, re-point by hand the one whose text moved, then run npm run pointers:record`,
        );
      continue;
    }
    const problem = pointerProblem(root, pointer, recordedText(entry));
    if (problem) problems.push(problem);
  }
  return problems;
}

/**
 * Every problem with the pointers of the held papers.
 * @param {string} root - The repository's folder.
 * @param {ReturnType<typeof readRecord>} [record] - The record; the stored one by default.
 * @returns {string[]} Problems; empty when every pointer points at its recorded text and the record holds no more.
 */
export function pointerProblems(root, record = readRecord(root)) {
  forgetFiles(root);
  const seen = new Set();
  const problems = heldDocuments(root).flatMap((document) =>
    paperProblems(root, document, record[document] ?? {}, seen),
  );
  for (const [document, entries] of Object.entries(record))
    for (const key of Object.keys(entries).filter((each) => !seen.has(`${document}|${each}`)))
      problems.push(
        `the record holds ${key} for ${document}, which no longer points there: run npm run pointers:record`,
      );
  return problems;
}
