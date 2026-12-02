/**
 * Tests of the papers' pointers to a file and line (D-194): which pointers are held, what the check says when a
 * pointed-at line has moved, gone or doubled, what `pointers:fix` re-points and what it leaves for a reader, what
 * `pointers:record` writes, and that every pointer in this repository's living papers points at its recorded text.
 *
 * Spec: NFR-004
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { fixPointers, recordPointers } from '../lib/sourcePointerFixes.mjs';
import { heldDocuments, pointersIn } from '../lib/sourcePointerMentions.mjs';
import { RECORD_FILE, pointerProblems, readRecord } from '../lib/sourcePointers.mjs';
import { main } from '../sourcePointersCli.mjs';
import { CODE, PAPER, code, read, recorded, removePointerRepos, repo, write } from './pointerRepo.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
afterAll(removePointerRepos);
/** A recorded tree with one paper and the code file of the given lines. */
const withCode = (paper, lines) => recorded(paper, { [CODE]: code(...lines) });

describe('[NFR-004] the papers’ pointers to a file and line', () => {
  it('[NFR-004] a pointer is held when its path is a file here; a range list is one pointer per range', () => {
    // Arrange
    const root = repo({
      [PAPER]:
        'See `src/a.ts:2`, `apps/server/src/a.ts:1-2,4`, `src/a.ts:1, 3–4` and `node_modules/x/y.js:9`.\n',
      'docs/assurance/drafts/older.md': 'In a subfolder: `src/a.ts:3`.\n',
      'docs/DECISIONS.md': 'On its day: `src/a.ts:3`.\n',
      'docs/reference/other.md': 'Upstream: `src/a.ts:3`.\n',
      [CODE]: code('one', 'two', 'three', 'four'),
    });
    // Act
    const keys = pointersIn(root, PAPER).map((pointer) => pointer.key);
    // Assert
    expect(heldDocuments(root)).toEqual([PAPER]);
    expect(keys).toEqual([`${CODE}:2`, `${CODE}:1-2`, `${CODE}:4`, `${CODE}:1`, `${CODE}:3-4`]);
  });

  it('[NFR-004] a pointer at its recorded text is fine, and stays fine when lines are added below it', () => {
    const root = withCode('`src/a.ts:2`\n', ['one', 'two', 'three']);
    write(root, CODE, code('one', '  two', 'three', 'four'));
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] a line added above is found, and the new line is named', () => {
    const root = withCode('`src/a.ts:2`\n', ['one', 'two', 'three']);
    write(root, CODE, code('zero', 'one', 'two', 'three'));
    expect(pointerProblems(root)).toEqual([
      `${PAPER} points at ${CODE}:2, but the text it was read against is on line 3 now: run npm run pointers:fix`,
    ]);
  });

  it('[NFR-004] a text that is gone or in two places, a line the file lacks and a new pointer are a reader’s', () => {
    // Arrange
    const root = withCode('`src/a.ts:2` `src/a.ts:3`\n', ['one', 'two', 'three']);
    write(root, CODE, code('three', 'zero', 'other', 'three'));
    write(root, PAPER, '`src/a.ts:2` `src/a.ts:3` `src/a.ts:2-3` `src/a.ts:9` `src/a.ts:3-2` `src/a.ts:0`\n');
    // Act
    const problems = pointerProblems(root);
    // Assert
    expect(problems).toHaveLength(6);
    expect(problems[0]).toContain(
      `${CODE}:2, but the text it was read against («two») is gone from the file`,
    );
    expect(problems[1]).toContain(`${CODE}:3, but the text it was read against («three») is in 2 places`);
    expect(problems[2]).toContain(`${CODE}:2-3, which is not in the record`);
    for (const lines of ['9', '3-2', '0'])
      expect(problems).toContain(`${PAPER} points at ${CODE}:${lines}, which the file does not have`);
  });

  it('[NFR-004] the record may not hold what no paper points at', () => {
    const root = withCode('`src/a.ts:2` and `src/a.ts:3`\n', ['one', 'two', 'three']);
    write(root, PAPER, '`src/a.ts:2`\n');
    expect(pointerProblems(root)).toEqual([
      `the record holds ${CODE}:3 for ${PAPER}, which no longer points there: run npm run pointers:record`,
    ]);
  });

  it('[NFR-004] pointers:fix follows moved text in the paper and the record, and a range keeps its length', () => {
    // Arrange
    const root = withCode('First `src/a.ts:2–4, 6`, then `src/a.ts:1`.\n', ['a', 'b', 'c', 'd', 'e', 'f']);
    write(root, CODE, code('new', 'new too', 'a', 'b', 'c', 'd', 'e', 'f'));
    // Act
    const moved = fixPointers(root);
    // Assert
    expect(read(root, PAPER)).toBe('First `src/a.ts:4–6, 8`, then `src/a.ts:3`.\n');
    expect(moved).toHaveLength(3);
    expect(readRecord(root)[PAPER]).toEqual({
      [`${CODE}:4-6`]: 'b\nd',
      [`${CODE}:8`]: 'f',
      [`${CODE}:3`]: 'a',
    });
    // WHY: the record is written in order, so that a change shows as a small diff.
    expect(Object.keys(readRecord(root)[PAPER])).toEqual([`${CODE}:3`, `${CODE}:4-6`, `${CODE}:8`]);
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] pointers:fix moves every mention of a pointer that a paper names more than once', () => {
    const root = withCode('`src/a.ts:1`, and again `src/a.ts:1`.\n', ['one', 'two']);
    write(root, CODE, code('zero', 'one', 'two'));
    fixPointers(root);
    expect(read(root, PAPER)).toBe('`src/a.ts:2`, and again `src/a.ts:2`.\n');
    expect(readRecord(root)[PAPER]).toEqual({ [`${CODE}:2`]: { text: 'one', places: 2 } });
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] pointers:fix keeps a pointer that moves onto a line another pointer has just left', () => {
    const root = withCode('`src/a.ts:2` and `src/a.ts:1`\n', ['one', 'two']);
    write(root, CODE, code('zero', 'one', 'two'));
    fixPointers(root);
    expect(read(root, PAPER)).toBe('`src/a.ts:3` and `src/a.ts:2`\n');
    expect(readRecord(root)[PAPER]).toEqual({ [`${CODE}:2`]: 'one', [`${CODE}:3`]: 'two' });
  });

  it('[NFR-004] pointers:fix leaves a pointer whose text is gone or doubled, and never re-records it', () => {
    // Arrange
    const root = withCode('`src/a.ts:1` `src/a.ts:2`\n', ['one', 'two']);
    write(root, CODE, code('zero', 'other', 'two', 'two'));
    // Act
    const moved = fixPointers(root);
    // Assert
    expect(moved).toEqual([]);
    expect(read(root, PAPER)).toBe('`src/a.ts:1` `src/a.ts:2`\n');
    expect(readRecord(root)[PAPER]).toEqual({ [`${CODE}:1`]: 'one', [`${CODE}:2`]: 'two' });
    expect(pointerProblems(root)).toHaveLength(2);
  });

  it('[NFR-004] pointers:record writes what each pointer points at now, and says what it changed', () => {
    // Arrange
    const root = withCode('`src/a.ts:1` `src/a.ts:2`\n', ['one', 'two']);
    write(root, CODE, code('uno', 'two', 'three'));
    write(root, PAPER, '`src/a.ts:1` `src/a.ts:3`\n');
    // Act
    const changes = recordPointers(root);
    // Assert
    expect(changes).toEqual([
      `${PAPER}: ${CODE}:1 changed: «uno»`,
      `${PAPER}: ${CODE}:3 added: «three»`,
      `${PAPER}: ${CODE}:2 dropped`,
    ]);
    expect(readRecord(root)[PAPER]).toEqual({ [`${CODE}:1`]: 'uno', [`${CODE}:3`]: 'three' });
    expect(read(root, RECORD_FILE).endsWith('}\n')).toBe(true);
  });

  it('[NFR-004] the command exits 1 while a pointer is wrong; --fix prints what it moved and what is left', () => {
    // Arrange
    const root = withCode('`src/a.ts:1` `src/a.ts:3`\n', ['one', 'two', 'three']);
    write(root, CODE, code('zero', 'one', 'two', 'three, edited'));
    const lines = [];
    // Act
    const check = main(['--check'], root, () => undefined);
    const fix = main(['--fix'], root, (line) => lines.push(line));
    // Assert
    expect([check, fix]).toEqual([1, 1]);
    expect(lines.slice(0, 2)).toEqual([`${PAPER}: ${CODE}:1 → ${CODE}:2`, 'Re-pointed: 1.']);
    expect(lines[2]).toContain(
      `✗ ${PAPER} points at ${CODE}:3, but the text it was read against («three») is gone`,
    );
    write(root, CODE, code('zero', 'one', 'two', 'three'));
    expect(main(['--fix'], root, (line) => lines.push(line))).toBe(0);
    expect(lines.at(-1)).toBe('✓ every pointer to a file and line points at its recorded text.');
  });
});

describe('[NFR-004] this repository’s papers', () => {
  it('[NFR-004] every pointer to a file and line in the living papers points at its recorded text', () => {
    // Act
    const held = heldDocuments(ROOT).flatMap((document) => pointersIn(ROOT, document));
    // Assert
    // WHY: a scan that finds nothing would pass; the papers held 539 pointers when this was written.
    expect(held.length).toBeGreaterThan(400);
    expect(pointerProblems(ROOT)).toEqual([]);
  });

  it('[NFR-004] the command writes all of a long list before it ends', () => {
    // Arrange: every pointer of the repository, more than a pipe holds at once
    const held = heldDocuments(ROOT).flatMap((document) => pointersIn(ROOT, document));
    const cli = fileURLToPath(new URL('../sourcePointersCli.mjs', import.meta.url));
    // Act
    const listed = execFileSync(process.execPath, [cli, '--list'], {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    });
    // Assert
    expect(listed.length).toBeGreaterThan(64 * 1024);
    expect(listed.trimEnd().split('\n')).toHaveLength(held.length);
  });
});
