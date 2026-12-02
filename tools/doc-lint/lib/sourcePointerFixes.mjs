/**
 * sourcePointerFixes — re-points the papers' pointers whose text has moved, and writes the record of what each
 * pointer points at.
 *
 * Why: a line added above a pointed-at line is the common case, and it has one right answer: the pointer follows
 *      its text. Doing that by hand for every such change would make the test of ./sourcePointers.mjs a chore that
 *      people learn to silence (D-194). A pointer whose text is gone, or is on several lines, needs a reader.
 * Spec: NFR-004
 * Invariants:
 *   - `fixPointers` moves a pointer when its recorded text is on exactly one line of its file, or on several and
 *     one of them is where the nearest such pointer of the same file shows the lines have moved to; a range keeps
 *     its length. It never changes a recorded text, and never moves a pointer onto lines that a pointer staying
 *     behind still names with another text.
 *   - `recordPointers` records what every held pointer points at now, and drops what no paper points at. It is for
 *     after a person has read the pointers: it makes the test pass whatever they point at.
 *   - Both return what they changed, in words, so the command can print it.
 * Collaborators: ./sourcePointers.mjs, ../sourcePointersCli.mjs.
 * Tests: tools/doc-lint/test/sourcePointers.test.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  RECORD_FILE,
  heldDocuments,
  linesWith,
  pointersIn,
  readRecord,
  trimmedLines,
} from './sourcePointers.mjs';

/** The record's text: papers and keys in order, so a change shows as a small diff. */
const recordText = (record) => {
  const sorted = Object.fromEntries(
    Object.keys(record)
      .sort()
      .map((document) => [
        document,
        Object.fromEntries(Object.entries(record[document]).sort(([a], [b]) => a.localeCompare(b, 'en'))),
      ]),
  );
  return `${JSON.stringify(sorted, null, 2)}\n`;
};

/**
 * Writes the record.
 * @param {string} root - The repository's folder.
 * @param {Record<string, Record<string, string>>} record - The record.
 * @returns {void}
 */
export const writeRecord = (root, record) => writeFileSync(join(root, RECORD_FILE), recordText(record));

/**
 * How far the text of each file's pointers has moved.
 * @param {string} root - The repository's folder.
 * @param {Record<string, Record<string, string>>} record - The record.
 * @returns {Map<string, {from: number, by: number}[]>} Per file: the recorded line and the shift of every pointer
 *   whose text is on exactly one line now.
 */
function knownShifts(root, record) {
  const shifts = new Map();
  for (const document of heldDocuments(root)) {
    for (const pointer of pointersIn(root, document)) {
      const recorded = record[document]?.[pointer.key];
      const now = recorded === undefined ? [] : linesWith(trimmedLines(root, pointer.file), recorded);
      if (now.length !== 1) continue;
      shifts.set(pointer.file, [
        ...(shifts.get(pointer.file) ?? []),
        { from: pointer.from, by: now[0] - pointer.from },
      ]);
    }
  }
  return shifts;
}

/**
 * The line a pointer's recorded text is on now, when that can be told.
 * @param {string[]} lines - The file's trimmed lines.
 * @param {{file: string, from: number}} pointer - The pointer.
 * @param {string} recorded - The recorded text.
 * @param {Map<string, {from: number, by: number}[]>} shifts - `knownShifts`.
 * @returns {number | undefined} The line, or undefined when the text is gone or the choice is a reader's.
 */
function lineNow(lines, pointer, recorded, shifts) {
  const now = linesWith(lines, recorded);
  if (now.length === 1) return now[0];
  // WHY: a text on several lines (a fence, a repeated command) moves with the lines around it: it is taken at
  // the shift of the nearest pointer of the same file whose text is on one line, if it is there.
  const distance = (shift) => Math.abs(shift.from - pointer.from);
  const [near] = [...(shifts.get(pointer.file) ?? [])].sort((a, b) => distance(a) - distance(b));
  const guess = near ? pointer.from + near.by : 0;
  return now.includes(guess) ? guess : undefined;
}

/**
 * Re-points every pointer whose recorded text has moved and can be followed, in the papers and in the record.
 * @param {string} root - The repository's folder.
 * @returns {string[]} One line per pointer moved.
 */
export function fixPointers(root) {
  const record = readRecord(root);
  const shifts = knownShifts(root, record);
  const moved = [];
  for (const document of heldDocuments(root)) {
    // WHY: a paper may name one pointer several times; each mention is read against the record as it was.
    const was = { ...record[document] };
    const plans = [];
    for (const pointer of pointersIn(root, document)) {
      const recorded = was[pointer.key];
      const lines = trimmedLines(root, pointer.file);
      if (recorded === undefined || lines[pointer.from] === recorded) continue;
      const at = lineNow(lines, pointer, recorded, shifts);
      if (at === undefined) continue;
      const range = pointer.to === pointer.from ? `${at}` : `${at}-${at + pointer.to - pointer.from}`;
      plans.push({ pointer, recorded, range, key: `${pointer.file}:${range}` });
    }
    const left = new Set(plans.map((plan) => plan.pointer.key));
    // SECURITY: a move never lands on a key that a pointer staying behind still holds with another text: that
    // pointer would then pass against the mover's text, and a stale pointer would read as true.
    const safe = plans.filter(
      (plan) => was[plan.key] === undefined || left.has(plan.key) || was[plan.key] === plan.recorded,
    );
    if (safe.length === 0) continue;
    let text = readFileSync(join(root, document), 'utf8');
    // WHY: from the last pointer to the first, so an edit never shifts the places still to be edited.
    for (const { pointer, range } of [...safe].reverse())
      // WHY: the paper keeps the dash it was written with; the record's key always has a hyphen.
      text = text.slice(0, pointer.start) + range.replace('-', pointer.dash) + text.slice(pointer.end);
    // WHY: first what was left, then what was reached: one pointer may move onto a line another has just left.
    for (const { pointer } of safe) delete record[document][pointer.key];
    for (const { key, recorded } of safe) record[document][key] = recorded;
    moved.push(...safe.map(({ pointer, key }) => `${document}: ${pointer.key} → ${key}`));
    writeFileSync(join(root, document), text);
  }
  if (moved.length > 0) writeRecord(root, record);
  return moved;
}

/**
 * Records what every held pointer points at now.
 * @param {string} root - The repository's folder.
 * @returns {string[]} One line per entry added, changed or dropped.
 */
export function recordPointers(root) {
  const before = readRecord(root);
  const after = {};
  const changes = [];
  for (const document of heldDocuments(root)) {
    for (const pointer of pointersIn(root, document)) {
      const text = trimmedLines(root, pointer.file)[pointer.from] ?? '';
      (after[document] ??= {})[pointer.key] = text;
      const was = before[document]?.[pointer.key];
      if (was !== text)
        changes.push(`${document}: ${pointer.key} ${was === undefined ? 'added' : 'changed'}: «${text}»`);
    }
  }
  for (const [document, entries] of Object.entries(before))
    for (const key of Object.keys(entries))
      if (after[document]?.[key] === undefined) changes.push(`${document}: ${key} dropped`);
  writeRecord(root, after);
  return changes;
}
