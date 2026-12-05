/**
 * buildHistoryAllowanceFile — reads the build-history allowance list from a tree, and refuses a list that cannot be
 * compared with today's counts.
 *
 * Why: the list may only shrink (D-206). A list that is not valid JSON has no counts to compare, and a list that
 *      names a key twice is worse: JSON keeps the last of the two, so a second, higher entry added below the first
 *      raises an allowance while the diff shows only an added line, not a raised number. Both are reported as a
 *      problem of the list itself, by the check and by the command that lowers the list, rather than read.
 * Spec: DOC-016
 * Invariants:
 *   - A tree without the list has no allowance (null) and no problem.
 *   - A list that is not valid JSON is a problem on the line the parser names (line 1 when it names none).
 *   - A list that names a file twice, or a form twice within one file's entry, is a problem on the line of the second
 *     key; keys are compared as JSON reads them, so an escape («a») does not hide a repeat.
 *   - A list that is JSON but not an object of files is a problem on line 1.
 *   - Every problem ends with how to correct it: by hand, keeping the lower count where two versions differ.
 * Collaborators: ./buildHistoryAllowance.mjs (ALLOWANCE_FILE), ../checks/buildHistory.mjs and
 *   ../historyAllowance.mjs (the callers).
 * Tests: tools/doc-lint/test/buildHistoryAllowanceFile.test.mjs, tools/doc-lint/test/buildHistoryProblems.test.mjs,
 *   tools/doc-lint/test/buildHistoryExports.test.mjs
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ALLOWANCE_FILE } from './buildHistoryAllowance.mjs';

/** A problem with the allowance list itself, on the line given. */
const listProblem = (line, message) => ({
  file: ALLOWANCE_FILE,
  line,
  message: `${message}; correct it by hand, keeping the lower count where two versions of it differ`,
});

/** The offset of the quote that closes the JSON string opened at `start`. */
function stringEnd(text, start) {
  let i = start + 1;
  while (i < text.length && text[i] !== '"') i += text[i] === '\\' ? 2 : 1;
  return i;
}

/**
 * The first key that an object of a JSON text names twice.
 * @param {string} text - A valid JSON text.
 * @returns {{key: string, lines: [number, number]} | null} The key, as JSON reads it, and the lines of its first and
 *   second appearance; or null when every object names each key once.
 */
export function duplicateKey(text) {
  const objects = [];
  let [line, expectKey] = [1, false];
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '\n') line += 1;
    else if (char === '{' || char === '[') {
      objects.push(char === '{' ? new Map() : null);
      expectKey = char === '{';
    } else if (char === '}' || char === ']') {
      objects.pop();
      expectKey = false;
    } else if (char === ',') expectKey = objects.at(-1) instanceof Map;
    else if (char === '"') {
      const end = stringEnd(text, i);
      const seen = objects.at(-1);
      if (expectKey && seen instanceof Map) {
        const key = JSON.parse(text.slice(i, end + 1));
        if (seen.has(key)) return { key, lines: [seen.get(key), line] };
        seen.set(key, line);
      }
      [expectKey, i] = [false, end];
    }
  }
  return null;
}

/**
 * Reads the allowance list of a tree.
 * @param {string} root - Absolute repository root.
 * @returns {{allowance: Record<string, Record<string, number>> | null, problem: {file: string, line: number,
 *   message: string} | null}} The list's content, or null when the tree has none; and a problem instead when the list
 *   is not valid JSON, names a key twice or is not an object of files.
 */
export function readAllowance(root) {
  const path = join(root, ALLOWANCE_FILE);
  if (!existsSync(path)) return { allowance: null, problem: null };
  const text = readFileSync(path, 'utf8');
  let allowance;
  try {
    allowance = JSON.parse(text);
  } catch (error) {
    const line = Number(/\(line (\d+) column \d+\)/.exec(error.message)?.[1] ?? 1);
    return { allowance: null, problem: listProblem(line, `is not valid JSON: ${error.message}`) };
  }
  const twice = duplicateKey(text);
  if (twice) {
    const [first, second] = twice.lines;
    const message = `names ${JSON.stringify(twice.key)} twice (lines ${first} and ${second}), and JSON keeps only the last`;
    return { allowance: null, problem: listProblem(second, message) };
  }
  if (allowance === null || typeof allowance !== 'object' || Array.isArray(allowance)) {
    return { allowance: null, problem: listProblem(1, 'is not a JSON object of files and their counts') };
  }
  return { allowance, problem: null };
}
