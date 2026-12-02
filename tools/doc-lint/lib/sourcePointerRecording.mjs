/**
 * sourcePointerRecording — writes the record of what each of the papers' pointers points at.
 *
 * Why: the record is what a pointer was read against. It may only be written after a person has read the
 *      pointers, because it makes the test pass whatever they point at (D-194). So this does as little as it
 *      can on its own: it records what it can judge and leaves the rest as it was.
 * Spec: NFR-004
 * Invariants:
 *   - Recorded: every pointer whose path names one file and whose lines the file has, starting on a line with
 *     text, with the number of times the paper names it. What no paper points at is dropped.
 *   - NOT recorded, and its old entry kept: a pointer whose lines the file lacks or that starts on an empty
 *     line, one that runs backwards, and one whose path fits several files. The check names each; the kept
 *     entry is the text ./sourcePointerFixes.mjs can still follow.
 *   - A record that cannot be read is written anew.
 *   - Returns what it changed, in words, so the command can print it. The command refuses to run this while a
 *     pointer's text has moved (`followable`): recorded then, a moved pointer would pass where it stands.
 * Collaborators: ./sourcePointers.mjs, ./sourcePointerMentions.mjs, ./sourcePointerFixes.mjs,
 *   ../sourcePointersCli.mjs.
 * Tests: tools/doc-lint/test/sourcePointers.test.mjs, tools/doc-lint/test/sourcePointerEdges.test.mjs
 */
import { countsOf, writeRecord } from './sourcePointerFixes.mjs';
import { heldDocuments, pointersIn, textAt, trimmedLines } from './sourcePointerMentions.mjs';
import { forgetFiles } from './sourcePointerPaths.mjs';
import { RECORD_FILE, entryOf, readRecord, recordedCount, recordedText } from './sourcePointers.mjs';

/** The record as stored, or none when it cannot be read; `changes` gets a line saying so. */
function recordBefore(root, changes) {
  try {
    return readRecord(root);
  } catch {
    changes.push(`${RECORD_FILE} could not be read and is written anew`);
    return {};
  }
}

/** Whether a pointer can be judged: one file, lines the file has in order, and text on its first line. */
function judged(root, pointer) {
  const lines = trimmedLines(root, pointer.file);
  const there = pointer.from >= 1 && pointer.to >= pointer.from && pointer.to < lines.length;
  return pointer.candidates.length === 1 && there && lines[pointer.from] !== '';
}

/**
 * Records what every held pointer points at now.
 * @param {string} root - The repository's folder.
 * @returns {string[]} One line per entry added, changed or dropped.
 */
export function recordPointers(root) {
  forgetFiles(root);
  const changes = [];
  const before = recordBefore(root, changes);
  const after = {};
  for (const document of heldDocuments(root)) {
    const all = pointersIn(root, document);
    const pointers = all.filter((pointer) => judged(root, pointer));
    const named = countsOf(pointers);
    // WHY: a pointer that cannot be judged keeps its entry: it is the text `pointers:fix` may still follow.
    for (const { key } of all)
      if (!named.has(key) && before[document]?.[key] !== undefined)
        (after[document] ??= {})[key] = before[document][key];
    for (const pointer of pointers) {
      if (after[document]?.[pointer.key] !== undefined) continue;
      const text = textAt(trimmedLines(root, pointer.file), pointer.from, pointer.to);
      const [was, count] = [before[document]?.[pointer.key], named.get(pointer.key)];
      (after[document] ??= {})[pointer.key] = entryOf(text, count);
      const how = was === undefined ? 'added' : 'changed';
      if (recordedText(was) !== text)
        changes.push(`${document}: ${pointer.key} ${how}: «${text.replaceAll('\n', '» … «')}»`);
      else if (recordedCount(was) !== count)
        changes.push(`${document}: ${pointer.key} named in ${count} places now`);
    }
  }
  for (const [document, entries] of Object.entries(before))
    for (const key of Object.keys(entries))
      if (after[document]?.[key] === undefined) changes.push(`${document}: ${key} dropped`);
  writeRecord(root, after);
  return changes;
}
