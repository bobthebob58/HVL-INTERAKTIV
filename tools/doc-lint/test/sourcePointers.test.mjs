/**
 * Tests of the papers' pointers to a file and line (D-194): which pointers are held, what is said when a pointed-at
 * line has moved, gone or doubled, what `pointers:fix` re-points and what it leaves for a reader, what
 * `pointers:record` writes, and that every pointer in this repository's living papers points at its recorded text.
 *
 * Spec: NFR-004
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { fixPointers, recordPointers } from '../lib/sourcePointerFixes.mjs';
import { heldDocuments, pointerProblems, pointersIn, readRecord } from '../lib/sourcePointers.mjs';
import { main } from '../sourcePointersCli.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const made = [];
afterAll(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

/** A throw-away repository holding the given files. */
function repo(files) {
  const root = mkdtempSync(join(tmpdir(), 'hvli-pointers-'));
  made.push(root);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}
const PAPER = 'docs/assurance/paper.md';
const CODE = 'apps/server/src/a.ts';
const code = (...lines) => `${lines.join('\n')}\n`;
/** A repository with one paper, one code file and the record of what the paper points at. */
function recorded(paper, lines) {
  const root = repo({ [PAPER]: paper, [CODE]: code(...lines), 'tools/doc-lint/keep.txt': '' });
  recordPointers(root);
  return root;
}
const write = (root, path, text) => writeFileSync(join(root, path), text);
const paperOf = (root) => readFileSync(join(root, PAPER), 'utf8');

describe('[NFR-004] the papers’ pointers to a file and line', () => {
  it('[NFR-004] a pointer is held when its path is a file here; a range list is one pointer per range', () => {
    // Arrange
    const root = repo({
      [PAPER]:
        'See `src/a.ts:2`, `apps/server/src/a.ts:1-2,4`, `src/a.ts:1, 3–4` and `ltijs/x.js:9`; src/a.ts:3.\n',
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
    const root = recorded('`src/a.ts:2`\n', ['one', 'two', 'three']);
    write(root, CODE, code('one', '  two', 'three', 'four'));
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] a line added above is found, and the new line is named', () => {
    const root = recorded('`src/a.ts:2`\n', ['one', 'two', 'three']);
    write(root, CODE, code('zero', 'one', 'two', 'three'));
    expect(pointerProblems(root)).toEqual([
      `${PAPER} points at ${CODE}:2, but the text it was read against is on line 3 now: run npm run pointers:fix`,
    ]);
  });

  it('[NFR-004] a text that is gone, on two lines, past the end or not recorded is left to a reader', () => {
    // Arrange
    const root = recorded('`src/a.ts:2` `src/a.ts:3`\n', ['one', 'two', 'three']);
    write(root, CODE, code('three', 'zero', 'other', 'three'));
    write(root, PAPER, '`src/a.ts:2` `src/a.ts:3` `src/a.ts:1` `src/a.ts:9`\n');
    // Act
    const problems = pointerProblems(root);
    // Assert
    expect(problems).toHaveLength(4);
    expect(problems[0]).toContain(
      `${CODE}:2, but the text it was read against («two») is gone from the file`,
    );
    expect(problems[1]).toContain(`${CODE}:3, but the text it was read against («three») is on 2 lines`);
    expect(problems[2]).toContain(`${CODE}:1, which is not in the record`);
    expect(problems[3]).toContain(`${CODE}:9, which the file does not have`);
  });

  it('[NFR-004] the record may not hold what no paper points at', () => {
    const root = recorded('`src/a.ts:2` and `src/a.ts:3`\n', ['one', 'two', 'three']);
    write(root, PAPER, '`src/a.ts:2`\n');
    expect(pointerProblems(root)).toEqual([
      `the record holds ${CODE}:3 for ${PAPER}, which no longer points there: run npm run pointers:record`,
    ]);
  });

  it('[NFR-004] pointers:fix follows moved text in the paper and the record, and a range keeps its length', () => {
    // Arrange
    const root = recorded('First `src/a.ts:2–3, 5`, then `src/a.ts:1`.\n', [
      'one',
      'two',
      'three',
      'four',
      'five',
    ]);
    write(root, CODE, code('new', 'new too', 'one', 'two', 'three', 'four', 'five'));
    // Act
    const moved = fixPointers(root);
    // Assert
    expect(paperOf(root)).toBe('First `src/a.ts:4–5, 7`, then `src/a.ts:3`.\n');
    expect(moved).toHaveLength(3);
    expect(readRecord(root)[PAPER]).toEqual({
      [`${CODE}:4-5`]: 'two',
      [`${CODE}:7`]: 'five',
      [`${CODE}:3`]: 'one',
    });
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] pointers:fix moves every mention of a pointer that a paper names more than once', () => {
    const root = recorded('`src/a.ts:1`, and again `src/a.ts:1`.\n', ['one', 'two']);
    write(root, CODE, code('zero', 'one', 'two'));
    fixPointers(root);
    expect(paperOf(root)).toBe('`src/a.ts:2`, and again `src/a.ts:2`.\n');
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] pointers:fix keeps a pointer that moves onto a line another pointer has just left', () => {
    const root = recorded('`src/a.ts:2` and `src/a.ts:1`\n', ['one', 'two']);
    write(root, CODE, code('zero', 'one', 'two'));
    fixPointers(root);
    expect(paperOf(root)).toBe('`src/a.ts:3` and `src/a.ts:2`\n');
    expect(readRecord(root)[PAPER]).toEqual({ [`${CODE}:2`]: 'one', [`${CODE}:3`]: 'two' });
  });

  it('[NFR-004] pointers:fix leaves a pointer whose text is gone or doubled, and never re-records it', () => {
    // Arrange
    const root = recorded('`src/a.ts:1` `src/a.ts:2`\n', ['one', 'two']);
    write(root, CODE, code('zero', 'other', 'two', 'two'));
    // Act
    const moved = fixPointers(root);
    // Assert
    expect(moved).toEqual([]);
    expect(paperOf(root)).toBe('`src/a.ts:1` `src/a.ts:2`\n');
    expect(readRecord(root)[PAPER]).toEqual({ [`${CODE}:1`]: 'one', [`${CODE}:2`]: 'two' });
    expect(pointerProblems(root)).toHaveLength(2);
  });

  it('[NFR-004] pointers:record writes what each pointer points at now, and says what it changed', () => {
    // Arrange
    const root = recorded('`src/a.ts:1` `src/a.ts:2`\n', ['one', 'two']);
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
  });

  it('[NFR-004] the command exits 1 while a pointer is wrong, and --fix prints what it moved', () => {
    // Arrange
    const root = recorded('`src/a.ts:1`\n', ['one']);
    write(root, CODE, code('zero', 'one'));
    const lines = [];
    // Act
    const check = main(['--check'], root, () => undefined);
    const fix = main(['--fix'], root, (line) => lines.push(line));
    // Assert
    expect([check, fix]).toEqual([1, 0]);
    expect(lines).toEqual([
      `${PAPER}: ${CODE}:1 → ${CODE}:2`,
      'Re-pointed: 1.',
      '✓ every pointer to a file and line points at its recorded text.',
    ]);
  });
});

describe('[NFR-004] this repository’s papers', () => {
  it('[NFR-004] every pointer to a file and line in the living papers points at its recorded text', () => {
    // Act
    const held = heldDocuments(ROOT).flatMap((document) => pointersIn(ROOT, document));
    // Assert
    // WHY: a scan that finds nothing would pass; the papers held some 350 pointers when this was written.
    expect(held.length).toBeGreaterThan(250);
    expect(pointerProblems(ROOT)).toEqual([]);
  });
});
