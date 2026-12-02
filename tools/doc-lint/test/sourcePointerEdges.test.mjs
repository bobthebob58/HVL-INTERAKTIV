/**
 * Tests of the edges of the papers' pointers to a file and line that the reviews of step 75 found (D-194): a move
 * that would land on lines another pointer still names; a new pointer that shares a stale pointer's lines; a text
 * that is in two places; lines added inside a range; a pointed-at file that is renamed; a pointer at an empty
 * line or past the file's end; a record that cannot be read; and that `pointers:fix` writes only what it changed.
 *
 * Spec: NFR-004
 */
import { renameSync, statSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { fixPointers, recordPointers } from '../lib/sourcePointerFixes.mjs';
import { RECORD_FILE, pointerProblems, readRecord } from '../lib/sourcePointers.mjs';
import { main } from '../sourcePointersCli.mjs';
import { CODE, PAPER, code, read, recorded, removePointerRepos, write } from './pointerRepo.mjs';

afterAll(removePointerRepos);
const withCode = (paper, lines) => recorded(paper, { [CODE]: code(...lines) });

describe('[NFR-004] edges of the papers’ pointers', () => {
  it('[NFR-004] pointers:fix moves nothing onto lines a stale pointer names, also when another move is left out', () => {
    // Arrange: a line is added on top and «three» is edited, so the third pointer stays and blocks the others
    const root = withCode('`src/a.ts:1` `src/a.ts:2` `src/a.ts:3`\n', ['one', 'two', 'three']);
    write(root, CODE, code('zero', 'one', 'two', 'three, edited'));
    // Act
    const moved = fixPointers(root);
    // Assert
    expect(moved).toEqual([]);
    expect(read(root, PAPER)).toBe('`src/a.ts:1` `src/a.ts:2` `src/a.ts:3`\n');
    expect(pointerProblems(root)).toHaveLength(3);
  });

  it('[NFR-004] when a reader has re-pointed the pointer that stayed, pointers:fix moves the one it blocked', () => {
    // Arrange: a new first line moves «a» down onto the lines of a pointer whose own text was edited
    const root = withCode('`src/a.ts:1` `src/a.ts:2`\n', ['a', 'soon gone', 'c']);
    write(root, CODE, code('new', 'a', 'edited', 'c'));
    // Act
    const first = fixPointers(root);
    write(root, PAPER, '`src/a.ts:1` `src/a.ts:3`\n');
    const second = fixPointers(root);
    // Assert
    expect(first).toEqual([]);
    expect(second).toEqual([`${PAPER}: ${CODE}:1 → ${CODE}:2`]);
    expect(pointerProblems(root)).toEqual([
      `${PAPER} points at ${CODE}:3, which is not in the record: read it, then run npm run pointers:record`,
    ]);
  });

  it('[NFR-004] a new pointer with a stale pointer’s lines is not moved with it: the paper names them twice', () => {
    // Arrange: a line is added above the pointed-at line, and the paper gets a sentence about the new line
    const root = withCode('The old `src/a.ts:2`.\n', ['one', 'two', 'three']);
    write(root, CODE, code('one', 'new', 'two', 'three'));
    write(root, PAPER, 'The new `src/a.ts:2`. The old `src/a.ts:2`.\n');
    // Act
    const moved = fixPointers(root);
    // Assert
    expect(moved).toEqual([]);
    expect(read(root, PAPER)).toBe('The new `src/a.ts:2`. The old `src/a.ts:2`.\n');
    expect(pointerProblems(root)).toEqual([
      `${PAPER} names ${CODE}:2 in 2 places and the record holds 1: read each against its sentence, re-point by hand the one whose text moved, then run npm run pointers:record`,
    ]);
  });

  it('[NFR-004] a move onto the lines of a pointer that was never recorded does not record that pointer', () => {
    const root = withCode('`src/a.ts:1`\n', ['one', 'two']);
    write(root, CODE, code('zero', 'one', 'two'));
    write(root, PAPER, '`src/a.ts:1` and the new `src/a.ts:2`\n');
    expect(fixPointers(root)).toEqual([`${PAPER}: ${CODE}:1 → ${CODE}:2`]);
    expect(pointerProblems(root)).toEqual([
      expect.stringContaining(`names ${CODE}:2 in 2 places and the record holds 1`),
    ]);
  });

  it('[NFR-004] a range records its first and last line, so lines added inside it are found', () => {
    const root = withCode('`src/a.ts:2-3`\n', ['one', 'two', 'three', 'four']);
    write(root, CODE, code('one', 'two', 'new', 'three', 'four'));
    expect(readRecord(root)[PAPER]).toEqual({ [`${CODE}:2-3`]: 'two\nthree' });
    expect(fixPointers(root)).toEqual([]);
    expect(pointerProblems(root)).toEqual([
      `${PAPER} points at ${CODE}:2-3, but the text it was read against («two» … «three») is gone from the file: read the paper, re-point it, then run npm run pointers:record`,
    ]);
  });

  it('[NFR-004] a pointed-at file that is renamed is a problem of the paper, and no command is stuck on it', () => {
    // Arrange
    const root = withCode('`src/a.ts:1`\n', ['one']);
    renameSync(join(root, CODE), join(root, 'apps/server/src/moved.ts'));
    const noFile = `${PAPER}:1 writes src/a.ts:1, which is no file of this repository: correct the path (a package’s file is written from node_modules/)`;
    // Act
    const before = pointerProblems(root);
    const changes = recordPointers(root);
    // Assert
    expect(before).toEqual([
      noFile,
      `the record holds ${CODE}:1 for ${PAPER}, which no longer points there: run npm run pointers:record`,
    ]);
    expect(changes).toEqual([`${PAPER}: ${CODE}:1 dropped`]);
    expect(pointerProblems(root)).toEqual([noFile]);
    write(root, PAPER, '`src/moved.ts:1`\n');
    recordPointers(root);
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] a pointer may not start on an empty line, and its text must be in one place of the file', () => {
    // Arrange: line 2 is empty, and «}» is on lines 3 and 5
    const paper = '`src/a.ts:2` `src/a.ts:1-2` `src/a.ts:3` `src/a.ts:3-4`\n';
    const root = withCode(paper, ['one', '', '}', 'two', '}']);
    // Act
    const problems = pointerProblems(root);
    // Assert
    expect(problems).toEqual([
      `${PAPER} points at ${CODE}:2, which starts on an empty line: start it on the line that holds the text`,
      `${PAPER} points at ${CODE}:3, whose text is in 2 places of the file: widen it until its first and last line are in one place only, then run npm run pointers:record`,
    ]);
  });

  it('[NFR-004] a pointer past the file’s end is not recorded, so pointers:fix has no text to follow', () => {
    const root = withCode('`src/a.ts:9`\n', ['one', '', 'three']);
    expect(readRecord(root)).toEqual({});
    expect(fixPointers(root)).toEqual([]);
    expect(pointerProblems(root)).toEqual([`${PAPER} points at ${CODE}:9, which the file does not have`]);
  });

  it('[NFR-004] a record that cannot be read is named by the check and written anew by pointers:record', () => {
    // Arrange: a merge left its marks in the record
    const root = withCode('`src/a.ts:1`\n', ['one']);
    write(root, RECORD_FILE, `<<<<<<< ours\n${read(root, RECORD_FILE)}`);
    const lines = [];
    // Act
    const check = main(['--check'], root, (line) => lines.push(line));
    const changes = recordPointers(root);
    // Assert
    expect(check).toBe(1);
    expect(lines).toEqual([expect.stringContaining(`✗ ${RECORD_FILE} cannot be read`)]);
    expect(changes).toEqual([
      `${RECORD_FILE} could not be read and is written anew`,
      `${PAPER}: ${CODE}:1 added: «one»`,
    ]);
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] pointers:fix edits a line’s pointers from the last to the first, and writes nothing when nothing moved', () => {
    // Arrange: the first new number is longer than the old one, which would shift the second pointer's place
    const ten = Array.from({ length: 10 }, (_, index) => `line ${index + 1}`);
    const root = withCode('`src/a.ts:9` `src/a.ts:10`\n', ten);
    write(root, CODE, code('new', ...ten));
    const longAgo = new Date('2020-01-01T00:00:00Z');
    // Act
    fixPointers(root);
    for (const file of [PAPER, RECORD_FILE]) utimesSync(join(root, file), longAgo, longAgo);
    const again = fixPointers(root);
    // Assert
    expect(read(root, PAPER)).toBe('`src/a.ts:10` `src/a.ts:11`\n');
    expect(again).toEqual([]);
    for (const file of [PAPER, RECORD_FILE]) expect(statSync(join(root, file)).mtime).toEqual(longAgo);
  });
});
