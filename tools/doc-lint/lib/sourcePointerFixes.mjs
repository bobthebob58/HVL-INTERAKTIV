/**
 * sourcePointerFixes — re-points the papers' pointers whose text has moved, and writes the record of what each
 * pointer points at.
 *
 * Why: a line added above a pointed-at line is the common case, and it has one right answer: the pointer follows
 *      its text. Doing that by hand for every such change would make the test of ./sourcePointers.mjs a chore that
 *      people learn to silence (D-194). A pointer whose text is gone, or is on several lines, needs a reader.
 * Spec: NFR-004
 * Invariants:
 *   - `fixPointers` moves a pointer only when its recorded text is on exactly one line of its file; a range keeps
 *     its length. It never changes a recorded text.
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
 * Re-points every pointer whose recorded text is on exactly one other line, in the papers and in the record.
 * @param {string} root - The repository's folder.
 * @returns {string[]} One line per pointer moved.
 */
export function fixPointers(root) {
  const record = readRecord(root);
  const moved = [];
  for (const document of heldDocuments(root)) {
    let text = readFileSync(join(root, document), 'utf8');
    // WHY: a paper may name one pointer several times; each mention is read against the record as it was.
    const was = { ...record[document] };
    const left = [];
    const reached = {};
    // WHY: from the last pointer to the first, so an edit never shifts the places still to be edited.
    for (const pointer of pointersIn(root, document).reverse()) {
      const recorded = was[pointer.key];
      const lines = trimmedLines(root, pointer.file);
      if (recorded === undefined || lines[pointer.from] === recorded) continue;
      const now = linesWith(lines, recorded);
      if (now.length !== 1) continue;
      const to = now[0] + pointer.to - pointer.from;
      const range = pointer.to === pointer.from ? `${now[0]}` : `${now[0]}-${to}`;
      // WHY: the paper keeps the dash it was written with; the record's key always has a hyphen.
      text = text.slice(0, pointer.start) + range.replace('-', pointer.dash) + text.slice(pointer.end);
      left.push(pointer.key);
      reached[`${pointer.file}:${range}`] = recorded;
      moved.push(`${document}: ${pointer.key} → ${pointer.file}:${range}`);
    }
    // WHY: first what was left, then what was reached: one pointer may move onto a line another has just left.
    for (const key of left) delete record[document][key];
    Object.assign((record[document] ??= {}), reached);
    writeFileSync(join(root, document), text);
  }
  writeRecord(root, record);
  return moved.reverse();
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
