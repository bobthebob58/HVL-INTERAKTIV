/**
 * buildHistoryAllowance — compares each file's count of build history with its allowance, and lowers the allowance.
 *
 * Why: the comments and documents held hundreds of pieces of build history when the rule came in, too many to rewrite
 *      in one change. Each file may keep at most its count of that day, per form, and the list only shrinks: a file
 *      that drops below its allowance fails until the list is lowered in the same change, so it reaches zero (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - A file that is not on the list has an allowance of 0 for every form.
 *   - An entry page is held to no history at all and may not be on the list.
 *   - A listed file that no longer exists is a problem of its own, and its counts are not compared; so is an entry
 *     that is not a set of whole numbers above 0 (a hand edit), which never crashes the check.
 *   - Lowering never raises an allowance; a count above its allowance is returned as a rise for the caller to refuse,
 *     except when no list exists yet (null), when every count of today becomes the allowance.
 *   - Lowering never writes an entry page to the list, even when no list exists yet: its counts are rises against an
 *     allowance of 0.
 *   - The written list has its files and forms sorted, two-space indentation and a newline at the end, as prettier
 *     writes it, so that each lowering shows as a small diff.
 *   - A count above its allowance is worded in one place (riseProblem): the form in words and the lines its matches
 *     stand on, each line once, at most LINES_SHOWN of them and then «…». The check and the command that lowers the
 *     list both use it, so a person who runs either reads the same line and can go straight to the history.
 * Collaborators: ./buildHistoryForms.mjs (the forms and their labels); callers: ../checks/buildHistory.mjs and
 *   ../historyAllowance.mjs.
 * Tests: tools/doc-lint/test/buildHistoryAllowance.test.mjs, tools/doc-lint/test/buildHistoryProblems.test.mjs,
 *   tools/doc-lint/test/buildHistoryCheck.test.mjs, tools/doc-lint/test/buildHistoryAllowanceFile.test.mjs,
 *   tools/doc-lint/test/buildHistoryEdges.test.mjs, tools/doc-lint/test/buildHistoryExports.test.mjs
 */
import { FORMS } from './buildHistoryForms.mjs';

/** The repository-relative path of the allowance list. */
export const ALLOWANCE_FILE = 'tools/doc-lint/build-history-allowance.json';

const FORM_ORDER = FORMS.map((form) => form.id);
const LABELS = new Map(FORMS.map((form) => [form.id, form.label]));

/** The forms named by either record, in the order of FORMS, then any unknown name. */
const formsOf = (...records) => {
  const named = new Set(records.flatMap((record) => Object.keys(record)));
  return [...FORM_ORDER.filter((id) => named.has(id)), ...[...named].filter((id) => !LABELS.has(id)).sort()];
};

/** True when an allowance entry is an object of forms, not empty, each with a whole number above 0. */
const isRecord = (record) =>
  record !== null &&
  typeof record === 'object' &&
  !Array.isArray(record) &&
  Object.keys(record).length > 0 &&
  Object.values(record).every((n) => Number.isInteger(n) && n > 0);

const filesOf = (counts, allowance) => [...new Set([...counts.keys(), ...Object.keys(allowance)])].sort();

/** The most lines a problem names before it ends with «…». */
export const LINES_SHOWN = 12;

/**
 * A count above its allowance as a problem, worded the same for the check and for the command that lowers the list.
 * @param {{file: string, form: string, count: number, allowed: number, lines?: number[]}} rise - The file, the form,
 *   its count and its allowance, and the lines of the form's matches in file order.
 * @returns {{file: string, line: number, message: string}} The problem on the first of those lines (line 1 when none
 *   is given), naming the form in words and at most LINES_SHOWN of the lines, each once, then «…».
 */
export function riseProblem({ file, form, count, allowed, lines = [] }) {
  const message =
    `has ${count} ${LABELS.get(form) ?? form}, its allowance is ${allowed}: ` +
    'write the reason in words instead (DOC-015, DOC-016)';
  const distinct = [...new Set(lines)];
  if (distinct.length === 0) return { file, line: 1, message };
  const shown = distinct.slice(0, LINES_SHOWN).join(', ') + (distinct.length > LINES_SHOWN ? ', …' : '');
  return { file, line: distinct[0], message: `${message}; on lines ${shown}` };
}

/**
 * The problems of the allowance list against today's counts.
 * @param {Map<string, Record<string, number>>} counts - Per file, the count of each form; a file without history may
 *   be absent.
 * @param {Record<string, Record<string, number>>} allowance - The allowance list's content.
 * @param {{cleanFiles: string[], exists: (file: string) => boolean, linesOf?: (file: string, form: string) =>
 *   number[]}} options - The entry pages, which must have no history and no allowance; whether a listed file still
 *   exists; and the lines of a form's matches in a file, which a count above its allowance names (none by default).
 * @returns {{file: string, line: number, message: string}[]} One problem per form that differs and per bad entry.
 */
export function allowanceProblems(counts, allowance, { cleanFiles, exists, linesOf = () => [] }) {
  const clean = new Set(cleanFiles);
  const problems = [];
  const problem = (file, message) => problems.push({ file, line: 1, message });
  for (const file of filesOf(counts, allowance)) {
    const listed = Object.hasOwn(allowance, file);
    if (listed && clean.has(file)) problem(file, 'is an entry page and may not have an allowance');
    if (listed && !exists(file)) {
      problem(file, 'no longer exists: remove it from the allowance');
      continue;
    }
    if (listed && !isRecord(allowance[file])) {
      problem(
        file,
        `has an allowance entry that is not a set of whole numbers above 0: correct ${ALLOWANCE_FILE}`,
      );
      continue;
    }
    const allowed = listed && !clean.has(file) ? allowance[file] : {};
    const found = counts.get(file) ?? {};
    for (const form of formsOf(found, allowed)) {
      const [count, cap, label] = [found[form] ?? 0, allowed[form] ?? 0, LABELS.get(form) ?? form];
      if (count > cap) {
        problems.push(riseProblem({ file, form, count, allowed: cap, lines: linesOf(file, form) }));
      } else if (count < cap) {
        problem(
          file,
          `has ${count} ${label}, fewer than its allowance ${cap}: lower it in ${ALLOWANCE_FILE} ` +
            '(npm run doc:history-allowance)',
        );
      }
    }
  }
  return problems;
}

/** Keeps the forms whose count is above 0, and the files that keep any. */
const withoutZeros = (entries) =>
  Object.fromEntries(
    entries
      .map(([file, record]) => [file, Object.fromEntries(Object.entries(record).filter(([, n]) => n > 0))])
      .filter(([, record]) => Object.keys(record).length > 0),
  );

/**
 * The allowance list lowered to today's counts, and the counts that rose above it.
 * @param {Map<string, Record<string, number>>} counts - Per file, the count of each form.
 * @param {Record<string, Record<string, number>> | null} allowance - The list's content, or null when there is none:
 *   then every count of today becomes the allowance, except an entry page's.
 * @param {{cleanFiles?: string[]}} [options] - The entry pages, which are never written to the list; their counts are
 *   rises against an allowance of 0.
 * @returns {{allowance: Record<string, Record<string, number>>, rises: {file: string, form: string, count: number,
 *   allowed: number}[]}} The lowered list (forms at 0 and files with nothing left dropped) and every rise.
 */
export function loweredAllowance(counts, allowance, { cleanFiles = [] } = {}) {
  const clean = new Set(cleanFiles);
  const rises = [];
  const lowered = filesOf(counts, allowance ?? {}).map((file) => {
    const found = counts.get(file) ?? {};
    const allowed = clean.has(file) ? {} : allowance === null ? found : (allowance[file] ?? {});
    const kept = formsOf(found, allowed).map((form) => {
      const [count, cap] = [found[form] ?? 0, allowed[form] ?? 0];
      if (count > cap) rises.push({ file, form, count, allowed: cap });
      return [form, Math.min(count, cap)];
    });
    return [file, Object.fromEntries(kept)];
  });
  return { allowance: withoutZeros(lowered), rises };
}

/**
 * The allowance list as the text of its file.
 * @param {Record<string, Record<string, number>>} allowance - The list's content.
 * @returns {string} JSON with files and forms sorted, two-space indentation and a newline at the end.
 */
export function formatAllowance(allowance) {
  const sortedKeys = (record, value) =>
    Object.fromEntries(
      Object.keys(record)
        .sort()
        .map((key) => [key, value(record[key])]),
    );
  return `${JSON.stringify(
    sortedKeys(allowance, (forms) => sortedKeys(forms, (count) => count)),
    null,
    2,
  )}\n`;
}
