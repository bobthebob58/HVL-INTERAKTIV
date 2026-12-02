/**
 * Tests of what `pointers:record` writes, keeps and drops for the papers' pointers to a file and line (D-194): a
 * pointed-at file that is renamed; a pointer the file lacks, that starts empty or runs backwards; a pointer whose
 * lines the file lost; a path that fits two files; lines named more times; and a paper that is no longer held.
 *
 * Spec: NFR-004
 */
import { renameSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { fixPointers } from '../lib/sourcePointerFixes.mjs';
import { recordPointers } from '../lib/sourcePointerRecording.mjs';
import { RECORD_FILE, pointerProblems, readRecord } from '../lib/sourcePointers.mjs';
import { CODE, PAPER, code, recorded, removePointerRepos, write } from './pointerRepo.mjs';

afterAll(removePointerRepos);
const withCode = (paper, lines) => recorded(paper, { [CODE]: code(...lines) });

describe('[NFR-004] recording the papers’ pointers', () => {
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

  it('[NFR-004] a pointer the file lacks, that starts empty or runs backwards is never recorded or moved', () => {
    // Arrange
    const root = withCode('`src/a.ts:9` `src/a.ts:2` `src/a.ts:3-1` `src/a.ts:0`\n', ['one', '', 'three']);
    const nothing = readRecord(root);
    // Act: a record written by hand holds two of them all the same, and the file gets a new first line
    write(
      root,
      RECORD_FILE,
      JSON.stringify({ [PAPER]: { [`${CODE}:2`]: '', [`${CODE}:3-1`]: 'three\none' } }),
    );
    write(root, CODE, code('zero', 'one', 'filled', 'three', ''));
    const moved = fixPointers(root);
    const changes = recordPointers(root);
    // Assert
    expect(nothing).toEqual({});
    expect(moved).toEqual([]);
    expect(changes).toEqual([`${PAPER}: ${CODE}:2 changed: «one»`]);
    expect(Object.keys(readRecord(root)[PAPER])).toEqual([`${CODE}:2`, `${CODE}:3-1`]);
  });

  it('[NFR-004] pointers:record keeps the entry of a pointer whose lines the file lost, and pointers:fix follows it', () => {
    // Arrange: lines 3 to 7 are taken out, so line 9 is no line of the file any more
    const ten = Array.from({ length: 10 }, (_, index) => `line ${index + 1}`);
    const root = withCode('`src/a.ts:9` and `src/a.ts:2`\n', ten);
    write(root, CODE, code(...ten.slice(0, 2), ...ten.slice(7)));
    // Act
    const problems = pointerProblems(root);
    const changes = recordPointers(root);
    const moved = fixPointers(root);
    // Assert
    expect(problems).toEqual([
      `${PAPER} points at ${CODE}:9, but the text it was read against is on line 4 now: run npm run pointers:fix`,
    ]);
    expect(changes).toEqual([]);
    expect(moved).toEqual([`${PAPER}: ${CODE}:9 → ${CODE}:4`]);
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] a path that fits two files is named by itself, is not counted, and is neither recorded nor moved', () => {
    // Arrange: the same lines once by a clear path and once by a name that fits two files; then a second ci.yml
    const two = {
      'package.json': '{}\n',
      'apps/server/package.json': '{ }\n',
      '.github/workflows/ci.yml': 'name: CI\n',
    };
    const root = recorded('`./package.json:1`, `package.json:1` and `ci.yml:1`\n', two);
    const unclear = `${PAPER} writes package.json, which is package.json and apps/server/package.json: write the path from the repository root, with ./ for a file at the root`;
    // Act
    const before = pointerProblems(root);
    write(root, 'tools/old/ci.yml', 'name: old\n');
    write(root, '.github/workflows/ci.yml', '# new first line\nname: CI\n');
    const moved = fixPointers(root);
    const changes = recordPointers(root);
    // Assert
    expect(before).toEqual([unclear]);
    expect(moved).toEqual([]);
    expect(changes).toEqual([]);
    expect(readRecord(root)[PAPER]).toEqual({
      'package.json:1': '{}',
      '.github/workflows/ci.yml:1': 'name: CI',
    });
    expect(pointerProblems(root)).toEqual([
      unclear,
      `${PAPER} writes ci.yml, which is .github/workflows/ci.yml and tools/old/ci.yml: write the path from the repository root, with ./ for a file at the root`,
    ]);
  });

  it('[NFR-004] pointers:record says when a paper names lines more times, and drops a paper that is no longer held', () => {
    // Arrange
    const root = withCode('`src/a.ts:1`\n', ['one']);
    write(root, PAPER, '`src/a.ts:1`, and again `src/a.ts:1`\n');
    write(
      root,
      RECORD_FILE,
      JSON.stringify({ ...readRecord(root), 'docs/assurance/gone.md': { [`${CODE}:1`]: 'one' } }),
    );
    // Act
    const problems = pointerProblems(root);
    const changes = recordPointers(root);
    // Assert
    expect(problems).toEqual([
      expect.stringContaining(`${PAPER} names ${CODE}:1 in 2 places and the record holds 1`),
      `the record holds ${CODE}:1 for docs/assurance/gone.md, which no longer points there: run npm run pointers:record`,
    ]);
    expect(changes).toEqual([
      `${PAPER}: ${CODE}:1 named in 2 places now`,
      `docs/assurance/gone.md: ${CODE}:1 dropped`,
    ]);
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] pointers:record reads the list of files anew: a file made since the last run can be pointed at', () => {
    const root = withCode('`src/a.ts:1`\n', ['one']);
    write(root, 'apps/server/src/later.ts', 'made later\n');
    write(root, PAPER, '`src/a.ts:1` and `later.ts:1`\n');
    expect(recordPointers(root)).toEqual([`${PAPER}: apps/server/src/later.ts:1 added: «made later»`]);
  });
});
