/**
 * Tests of the edges of the papers' pointers to a file and line that the code review of step 75 found (D-194): a
 * move that would land on a line another, stale pointer still names; a line past the end of a file; a short path
 * that names two files; a number after a comma that is no line; and that `pointers:fix` writes only what it changed.
 *
 * Spec: NFR-004
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { fixPointers, recordPointers } from '../lib/sourcePointerFixes.mjs';
import { RECORD_FILE, pointerProblems, pointersIn, readRecord } from '../lib/sourcePointers.mjs';

const made = [];
afterAll(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));
const PAPER = 'docs/assurance/paper.md';
const CODE = 'apps/server/src/a.ts';
/** A throw-away repository with one paper and the given files; `record` says whether its pointers are recorded. */
function repo(paper, files, record = true) {
  const root = mkdtempSync(join(tmpdir(), 'hvli-pointer-edges-'));
  made.push(root);
  const all = { [PAPER]: paper, 'tools/doc-lint/keep.txt': '', ...files };
  for (const [path, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  if (record) recordPointers(root);
  return root;
}

describe('[NFR-004] edges of the papers’ pointers', () => {
  it('[NFR-004] pointers:fix does not move a pointer onto lines a stale pointer of the paper still names', () => {
    // Arrange: «one» goes away, and «two» moves up to the line the first pointer still names
    const root = repo('`src/a.ts:1` `src/a.ts:2`\n', { [CODE]: 'one\ntwo\n' });
    writeFileSync(join(root, CODE), 'two\nother\n');
    // Act
    const moved = fixPointers(root);
    // Assert
    expect(moved).toEqual([]);
    expect(readRecord(root)[PAPER]).toEqual({ [`${CODE}:1`]: 'one', [`${CODE}:2`]: 'two' });
    expect(pointerProblems(root)).toHaveLength(2);
  });

  it('[NFR-004] the line after a file’s last line, and line 0, are lines the file does not have', () => {
    const root = repo('`src/a.ts:3` `src/a.ts:0`\n', { [CODE]: 'one\ntwo\n' });
    expect(pointerProblems(root)).toEqual([
      `${PAPER} points at ${CODE}:3, which the file does not have`,
      `${PAPER} points at ${CODE}:0, which the file does not have`,
    ]);
  });

  it('[NFR-004] a short path that names two files is named, not guessed', () => {
    const root = repo('`package.json:1` and `apps/server/package.json:1`\n', {
      'package.json': '{}\n',
      'apps/server/package.json': '{}\n',
    });
    expect(pointerProblems(root)).toEqual([
      `${PAPER} writes package.json, which is package.json and apps/server/package.json: write the path from the repository root, with ./ for a file at the root`,
    ]);
  });

  it('[NFR-004] ./ names the file at the root, and a number before a word is no line', () => {
    const root = repo('`./package.json:1`, `src/a.ts:1, 2 times` and `src/a.ts:1, 2`\n', {
      'package.json': '{}\n',
      'apps/server/package.json': '{}\n',
      [CODE]: 'one\ntwo\n',
    });
    expect(pointersIn(root, PAPER).map((pointer) => pointer.key)).toEqual([
      'package.json:1',
      `${CODE}:1`,
      `${CODE}:1`,
      `${CODE}:2`,
    ]);
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] a text on several lines follows the shift of the nearest pointer whose text is on one line', () => {
    // Arrange: «same» is on two lines; the pointer above it moves one line down, so «same» is taken one line down
    const root = repo('`src/a.ts:1` `src/a.ts:2`\n', { [CODE]: 'a\nsame\nb\nsame\n' });
    const alone = repo('`src/a.ts:2`\n', { [CODE]: 'a\nsame\nb\nsame\n' });
    for (const each of [root, alone]) writeFileSync(join(each, CODE), 'new\na\nsame\nb\nsame\n');
    // Act
    fixPointers(root);
    fixPointers(alone);
    // Assert
    expect(readFileSync(join(root, PAPER), 'utf8')).toBe('`src/a.ts:2` `src/a.ts:3`\n');
    expect(pointerProblems(root)).toEqual([]);
    // WHY: with no pointer nearby to show the shift, the choice between the two lines is a reader's.
    expect(readFileSync(join(alone, PAPER), 'utf8')).toBe('`src/a.ts:2`\n');
  });

  it('[NFR-004] pointers:fix writes neither a paper nor the record when nothing moved', () => {
    // Arrange
    const root = repo('`src/a.ts:1`\n', { [CODE]: 'one\n' });
    const before = [PAPER, RECORD_FILE].map((file) => statSync(join(root, file)).mtimeMs);
    const bare = repo('`src/a.ts:1`\n', { [CODE]: 'one\n' }, false);
    // Act
    fixPointers(root);
    fixPointers(bare);
    // Assert
    expect([PAPER, RECORD_FILE].map((file) => statSync(join(root, file)).mtimeMs)).toEqual(before);
    expect(() => readFileSync(join(bare, RECORD_FILE))).toThrow();
  });
});
