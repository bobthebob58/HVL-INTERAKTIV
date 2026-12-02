/**
 * Tests of the forms in which a paper may write a pointer to a file and line (D-194): which written paths name a
 * file here, that the files are the ones git tracks, a name that fits two files, a path that names no file or
 * climbs out of the repository, which numbers after a comma are lines, lines named in words, and `--list`.
 *
 * Spec: NFR-004
 */
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { recordPointers } from '../lib/sourcePointerRecording.mjs';
import { linesInWords } from '../lib/sourcePointerForms.mjs';
import { pointersIn } from '../lib/sourcePointerMentions.mjs';
import { pointerProblems, readRecord } from '../lib/sourcePointers.mjs';
import { CODE, PAPER, recorded, removePointerRepos, repo, write } from './pointerRepo.mjs';

afterAll(removePointerRepos);
const keys = (root) => pointersIn(root, PAPER).map((pointer) => pointer.key);
const NO_FILE =
  'which is no file of this repository: correct the path (a package’s file is written from node_modules/)';

describe('[NFR-004] the forms of the papers’ pointers', () => {
  it('[NFR-004] a pointer is held without backticks, in brackets, without an extension and by its name alone', () => {
    // Arrange
    const paper =
      'See src/a.ts:1 (and `deploy/Dockerfile:2`), ci.yml:1, `.gitignore:1`, [src/a.ts:2], `config/c.ts:1` and `src/b.tsx:1`.\n';
    const root = recorded(paper, {
      [CODE]: 'one\ntwo\n',
      'apps/server/src/config/c.ts': 'c\n',
      'apps/web/src/b.tsx': 'b\n',
      'deploy/Dockerfile': 'FROM a\nRUN b\n',
      '.github/workflows/ci.yml': 'name: CI\n',
      '.gitignore': 'dist/\n',
      'node_modules/pkg/ci.yml': 'name: theirs\n',
    });
    // Act and assert
    expect(keys(root)).toEqual([
      `${CODE}:1`,
      'deploy/Dockerfile:2',
      '.github/workflows/ci.yml:1',
      '.gitignore:1',
      `${CODE}:2`,
      'apps/server/src/config/c.ts:1',
      'apps/web/src/b.tsx:1',
    ]);
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] in a git checkout a path names only a file git tracks or would track, never an ignored one', () => {
    // Arrange: an ignored folder holds a second ci.yml and a fetched library
    const root = repo({
      [PAPER]: '`ci.yml:1` and `fetched/lib.js:1`\n',
      '.gitignore': 'fetched/\n',
      '.github/workflows/ci.yml': 'name: CI\n',
      'fetched/ci.yml': 'name: theirs\n',
      'fetched/lib.js': 'theirs\n',
    });
    execFileSync('git', ['init', '-q'], { cwd: root });
    // Act: git knows every file; then one it knows is taken off the disk
    execFileSync('git', ['add', '-A'], { cwd: root });
    rmSync(join(root, 'tools/doc-lint/keep.txt'));
    recordPointers(root);
    write(root, PAPER, '`ci.yml:1`, `fetched/lib.js:1` and `tools/doc-lint/keep.txt:1`\n');
    // Assert
    expect(keys(root)).toEqual(['.github/workflows/ci.yml:1']);
    expect(readRecord(root)[PAPER]).toEqual({ '.github/workflows/ci.yml:1': 'name: CI' });
    expect(pointerProblems(root)).toEqual([
      `${PAPER}:1 writes fetched/lib.js:1, ${NO_FILE}`,
      `${PAPER}:1 writes tools/doc-lint/keep.txt:1, ${NO_FILE}`,
    ]);
  });

  it('[NFR-004] a path that names no file here is a problem, unless it is written as a package’s file', () => {
    // Arrange: a mistyped path, a Markdown link target, and three files of packages
    const paper =
      '`src/aa.ts:1`, [code](src/a.ts:2), `node_modules/pkg/x.js:3`, `LUMI/H5PEditor.js:121`, `CORE/h5p.js:9`, 12:30, redis:7, hvl.no:443\n';
    const root = recorded(paper, { [CODE]: 'one\ntwo\n', 'node_modules/pkg/x.js': '1\n2\n3\n' });
    // Act and assert
    expect(keys(root)).toEqual([]);
    expect(pointerProblems(root)).toEqual([
      `${PAPER}:1 writes src/aa.ts:1, ${NO_FILE}`,
      `${PAPER}:1 writes code](src/a.ts:2, ${NO_FILE}`,
    ]);
  });

  it('[NFR-004] a path that climbs out of the repository is never read, and is a problem', () => {
    // Arrange: a file beside the repository, in the test's own folder
    const root = recorded('`../outside.txt:1` and `src/../../../../outside.txt:1`\n', { [CODE]: 'one\n' });
    write(root, '../outside.txt', 'not for the record\n');
    // Act
    const changes = recordPointers(root);
    // Assert
    expect(keys(root)).toEqual([]);
    expect(changes).toEqual([]);
    expect(readRecord(root)).toEqual({});
    expect(pointerProblems(root)).toHaveLength(2);
    expect(pointerProblems(root)[0]).toBe(`${PAPER}:1 writes ../outside.txt:1, ${NO_FILE}`);
  });

  it('[NFR-004] a short path or a name that fits two files is named, not guessed', () => {
    const root = recorded('`package.json:1`, `apps/server/package.json:1` and `ci.yml:1`\n', {
      'package.json': '{}\n',
      'apps/server/package.json': '{ }\n',
      '.github/workflows/ci.yml': 'name: CI\n',
      'tools/old/ci.yml': 'name: old\n',
    });
    expect(pointerProblems(root)).toEqual([
      `${PAPER} writes package.json, which is package.json and apps/server/package.json: write the path from the repository root, with ./ for a file at the root`,
      `${PAPER} writes ci.yml, which is .github/workflows/ci.yml and tools/old/ci.yml: write the path from the repository root, with ./ for a file at the root`,
    ]);
  });

  it('[NFR-004] ./ names the file at the root; every number after a comma is a line, and lines after it are named', () => {
    // Arrange: «and 2» after the third pointer, a line break in the fourth, a long dash in the fifth
    const paper =
      '`./package.json:1`, `src/a.ts:1, 2 times`, src/a.ts:1 and 2, `src/a.ts:1,\n2`, `src/a.ts:1—2` and `src/a.ts:1`, 3 parts.\n';
    const root = recorded(paper, {
      'package.json': '{}\n',
      'apps/server/package.json': '{ }\n',
      [CODE]: 'one\ntwo\n',
    });
    const more = (line, words) =>
      `${PAPER}:${line} writes more lines after src/a.ts:1 («${words}») that are not held: write them in one list (a.ts:1, 3-4, 9)`;
    // Act and assert
    expect(keys(root)).toEqual(['package.json:1', `${CODE}:1`, `${CODE}:2`, ...Array(4).fill(`${CODE}:1`)]);
    expect(readRecord(root)[PAPER][`${CODE}:1`]).toEqual({ text: 'one', places: 5 });
    expect(pointerProblems(root)).toEqual([more(1, 'and 2'), more(1, ', 2'), more(2, '—2')]);
  });

  it('[NFR-004] every «line» or «lines» with a number is found, in either case', () => {
    // Arrange
    const text = [
      'The rule (lines 71–72) and `SECURITY.md` (lines 14, 44; line 12).',
      'See runbook.md, lines 12–14 and 42–44. Lines 59 to 64; Line 26; ci.yml#L28; lines',
      '7–9; line 12 of `ci.yml`; line 3 in docs/ops/runbook.md.',
      'It keeps the lines 30 days, line 3 of the table.',
      'Not found: the lines for 30 days, a timeline 3, the line-height 1.5.',
    ].join('\n');
    // Act
    const found = linesInWords(text).map(({ line, words }) => `${line}: ${words}`);
    // Assert
    expect(found).toEqual([
      '1: lines 71–72',
      '1: lines 14',
      '1: line 12',
      '2: lines 12–14',
      '2: Lines 59 to 64',
      '2: Line 26',
      '2: #L28',
      '2: lines\n7–9',
      '3: line 12',
      '3: line 3',
      '4: lines 30',
      '4: line 3',
    ]);
  });

  it('[NFR-004] a held paper that names lines in words has a problem', () => {
    const root = recorded('First.\nSee `src/a.ts` (lines 1–2).\n', { [CODE]: 'one\ntwo\n' });
    expect(pointerProblems(root)).toEqual([
      `${PAPER}:2 names «lines 1–2» in words: write the file, a colon and the lines`,
    ]);
  });
});
