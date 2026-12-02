/**
 * sourcePointerFixes — re-points the papers' pointers whose text has moved, and writes the record of what each
 * pointer points at.
 *
 * Why: a line added above a pointed-at line is the common case, and it has one right answer: the pointer follows
 *      its text. Doing that by hand for every such change would make the test of ./sourcePointers.mjs a chore that
 *      people learn to silence (D-194). A pointer whose text is gone, or is in several places, needs a reader.
 * Spec: NFR-004
 * Invariants:
 *   - `fixPointers` moves a pointer only when its recorded text is in exactly one place of its file; a range keeps
 *     its length. It never guesses between two places, never changes a recorded text, and never moves a pointer
 *     onto lines that a pointer staying behind still names with another text (that pointer would then pass
 *     against the mover's text). It writes a paper, and the record, only when something moved.
 *   - `recordPointers` records what every held pointer points at now, and drops what no paper points at. It is for
 *     after a person has read the pointers: it makes the test pass whatever they point at. It keeps an entry
 *     whose file is gone while the paper still names it, so that problem stays until the paper is corrected.
 *   - Both return what they changed, in words, so the command can print it.
 * Collaborators: ./sourcePointers.mjs, ./sourcePointerPaths.mjs, ../sourcePointersCli.mjs.
 * Tests: tools/doc-lint/test/sourcePointers.test.mjs, tools/doc-lint/test/sourcePointerEdges.test.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { forgetFiles } from './sourcePointerPaths.mjs';
import {
  RECORD_FILE,
  goneButNamed,
  heldDocuments,
  placesOf,
  pointersIn,
  readRecord,
  textAt,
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

/** The moves one paper's pointers can make: each pointer whose recorded text is in exactly one other place. */
function plannedMoves(root, document, was) {
  const plans = [];
  const pointers = pointersIn(root, document);
  const named = new Set(pointers.map((pointer) => pointer.key));
  for (const pointer of pointers) {
    const recorded = was[pointer.key];
    if (recorded === undefined || pointer.candidates.length > 1) continue;
    const lines = trimmedLines(root, pointer.file);
    if (textAt(lines, pointer.from, pointer.to) === recorded) continue;
    const now = placesOf(lines, recorded, pointer.to - pointer.from);
    if (now.length !== 1) continue;
    const to = now[0] + pointer.to - pointer.from;
    const range = pointer.to === pointer.from ? `${now[0]}` : `${now[0]}-${to}`;
    plans.push({ pointer, recorded, range, key: `${pointer.file}:${range}` });
  }
  // SECURITY: a move never lands on lines that a pointer staying behind still names with another text: that
  // pointer would then pass against the mover's text, and a stale pointer would read as true. Leaving one move
  // out can make another unsafe, so the moves are sifted until none is left out. A key that only the record
  // still holds (the paper's pointer was re-pointed by hand) is free.
  for (let safe = plans; ;) {
    const left = new Set(safe.map((plan) => plan.pointer.key));
    const taken = (key, text) =>
      named.has(key) && !left.has(key) && was[key] !== undefined && was[key] !== text;
    const next = safe.filter((plan) => !taken(plan.key, plan.recorded));
    if (next.length === safe.length) return safe;
    safe = next;
  }
}

/**
 * Re-points every pointer whose recorded text is in exactly one other place, in the papers and in the record.
 * @param {string} root - The repository's folder.
 * @returns {string[]} One line per pointer moved.
 */
export function fixPointers(root) {
  forgetFiles(root);
  const record = readRecord(root);
  const moved = [];
  for (const document of heldDocuments(root)) {
    // WHY: a paper may name one pointer several times; each mention is read against the record as it was.
    const moves = plannedMoves(root, document, { ...record[document] });
    if (moves.length === 0) continue;
    let text = readFileSync(join(root, document), 'utf8');
    // WHY: from the last pointer to the first, so an edit never shifts the places still to be edited; the paper
    // keeps the dash it was written with, and the record's key always has a hyphen.
    for (const { pointer, range } of [...moves].reverse())
      text = text.slice(0, pointer.start) + range.replace('-', pointer.dash) + text.slice(pointer.end);
    // WHY: first what was left, then what was reached: one pointer may move onto a line another has just left.
    for (const { pointer } of moves) delete record[document][pointer.key];
    for (const { key, recorded } of moves) record[document][key] = recorded;
    moved.push(...moves.map(({ pointer, key }) => `${document}: ${pointer.key} → ${key}`));
    writeFileSync(join(root, document), text);
  }
  if (moved.length > 0) writeRecord(root, record);
  return moved;
}

/**
 * Records what every held pointer points at now.
 * @param {string} root - The repository's folder.
 * @returns {string[]} One line per entry added, changed, dropped or kept because its file is gone.
 */
export function recordPointers(root) {
  forgetFiles(root);
  const before = readRecord(root);
  const after = {};
  const changes = [];
  for (const document of heldDocuments(root)) {
    for (const pointer of pointersIn(root, document)) {
      const lines = trimmedLines(root, pointer.file);
      const text = pointer.to < lines.length ? textAt(lines, pointer.from, pointer.to) : '';
      (after[document] ??= {})[pointer.key] = text;
      const was = before[document]?.[pointer.key];
      const shown = text.replace('\n', '» … «');
      if (was !== text)
        changes.push(`${document}: ${pointer.key} ${was === undefined ? 'added' : 'changed'}: «${shown}»`);
    }
  }
  for (const [document, entries] of Object.entries(before)) {
    for (const [key, text] of Object.entries(entries)) {
      if (after[document]?.[key] !== undefined) continue;
      const kept = goneButNamed(root, document, key);
      if (kept) (after[document] ??= {})[key] = text;
      changes.push(
        `${document}: ${key} ${kept ? 'kept: its file is gone and the paper still names it' : 'dropped'}`,
      );
    }
  }
  writeRecord(root, after);
  return changes;
}
