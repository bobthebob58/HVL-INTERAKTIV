/**
 * Tests of the edges of the papers' pointers to a file and line that the reviews of step 75 found (D-194): a move
 * that would land on lines another, stale pointer still names (also at one remove); a text in two places, which is
 * a reader's to place; lines added inside a range; a pointed-at file that is renamed; a pointer at an empty line; a
 * line the file does not have; and that `pointers:fix` writes only what it changed.
 *
 * Spec: NFR-004
 */
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { fixPointers, recordPointers } from '../lib/sourcePointerFixes.mjs';
import { RECORD_FILE, pointerProblems, readRecord } from '../lib/sourcePointers.mjs';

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

  it('[NFR-004] pointers:fix moves nothing onto lines a stale pointer names, also when another move is left out', () => {
    // Arrange: a line is added on top and «three» is edited, so the third pointer stays and blocks the others
    const root = repo('`src/a.ts:1` `src/a.ts:2` `src/a.ts:3`\n', { [CODE]: 'one\ntwo\nthree\n' });
    writeFileSync(join(root, CODE), 'zero\none\ntwo\nthree, edited\n');
    // Act
    const moved = fixPointers(root);
    // Assert
    expect(moved).toEqual([]);
    expect(readFileSync(join(root, PAPER), 'utf8')).toBe('`src/a.ts:1` `src/a.ts:2` `src/a.ts:3`\n');
    expect(pointerProblems(root)).toHaveLength(3);
  });

  it('[NFR-004] a text in two places is a reader’s to place; when it is placed, pointers:fix moves the rest', () => {
    // Arrange: «same» is on two lines, and a new first line moves everything one line down
    const root = repo('`src/a.ts:1` `src/a.ts:2`\n', { [CODE]: 'a\nsame\nb\nsame\n' });
    writeFileSync(join(root, CODE), 'new\na\nsame\nb\nsame\n');
    // Act
    const first = fixPointers(root);
    writeFileSync(join(root, PAPER), '`src/a.ts:1` `src/a.ts:3`\n');
    const second = fixPointers(root);
    // Assert
    expect(first).toEqual([]);
    expect(second).toEqual([`${PAPER}: ${CODE}:1 → ${CODE}:2`]);
    expect(pointerProblems(root)).toEqual([
      `${PAPER} points at ${CODE}:3, which is not in the record: read it, then run npm run pointers:record`,
    ]);
  });

  it('[NFR-004] a range records its first and last line, so lines added inside it are found', () => {
    const root = repo('`src/a.ts:2-3`\n', { [CODE]: 'one\ntwo\nthree\nfour\n' });
    writeFileSync(join(root, CODE), 'one\ntwo\nnew\nthree\nfour\n');
    expect(readRecord(root)[PAPER]).toEqual({ [`${CODE}:2-3`]: 'two\nthree' });
    expect(fixPointers(root)).toEqual([]);
    expect(pointerProblems(root)).toEqual([
      `${PAPER} points at ${CODE}:2-3, but the text it was read against («two» … «three») is gone from the file: read the paper, re-point it, then run npm run pointers:record`,
    ]);
  });

  it('[NFR-004] a pointed-at file that is renamed stays a problem until the paper is corrected', () => {
    // Arrange
    const root = repo('`src/a.ts:1`\n', { [CODE]: 'one\n' });
    renameSync(join(root, CODE), join(root, 'apps/server/src/b.ts'));
    const gone = `${PAPER} points at ${CODE}:1, a file that is gone: correct the path in the paper, then run npm run pointers:record`;
    // Act
    const before = pointerProblems(root);
    const changes = recordPointers(root);
    // Assert
    expect(before).toEqual([gone]);
    expect(changes).toEqual([`${PAPER}: ${CODE}:1 kept: its file is gone and the paper still names it`]);
    expect(pointerProblems(root)).toEqual([gone]);
  });

  it('[NFR-004] a corrected paper lets the gone file’s entry go, also when the new pointer starts alike', () => {
    // Arrange: the paper now points at line 12 of another file with the same name
    const root = repo('`src/a.ts:1`\n', { [CODE]: 'one\n', 'tools/x/a.ts': 'x\n'.repeat(12) });
    rmSync(join(root, CODE));
    writeFileSync(join(root, PAPER), '`tools/x/a.ts:12`\n');
    // Act
    const changes = recordPointers(root);
    // Assert
    expect(changes).toEqual([`${PAPER}: tools/x/a.ts:12 added: «x»`, `${PAPER}: ${CODE}:1 dropped`]);
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] a pointer may not start on an empty line', () => {
    const root = repo('`src/a.ts:2` `src/a.ts:1-2`\n', { [CODE]: 'one\n\nthree\n' });
    expect(pointerProblems(root)).toEqual([
      `${PAPER} points at ${CODE}:2, which starts on an empty line: start it on the line that holds the text`,
    ]);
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
