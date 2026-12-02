/**
 * Tests of the forms in which a paper may write a pointer to a file and line (D-194): which written paths name a
 * file here, that the files are the ones git tracks, a name that fits two files, a path that names no file or
 * climbs out of the repository, which numbers after a comma are lines, lines named in words, and `--list`.
 *
 * Spec: NFR-004
 */
import { execFileSync } from 'node:child_process';
import { afterAll, describe, expect, it } from 'vitest';
import { recordPointers } from '../lib/sourcePointerFixes.mjs';
import { linesInWords } from '../lib/sourcePointerForms.mjs';
import { pointersIn } from '../lib/sourcePointerMentions.mjs';
import { pointerProblems, readRecord } from '../lib/sourcePointers.mjs';
import { main } from '../sourcePointersCli.mjs';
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
    // Act
    recordPointers(root);
    // Assert
    expect(keys(root)).toEqual(['.github/workflows/ci.yml:1']);
    expect(readRecord(root)[PAPER]).toEqual({ '.github/workflows/ci.yml:1': 'name: CI' });
    expect(pointerProblems(root)).toEqual([`${PAPER}:1 writes fetched/lib.js:1, ${NO_FILE}`]);
  });

  it('[NFR-004] a path that names no file here is a problem, unless it is written as a package’s file', () => {
    // Arrange: a mistyped path, a Markdown link target, and three files of packages
    const paper =
      '`src/aa.ts:1`, [code](src/a.ts:2), `node_modules/pkg/x.js:3`, `LUMI/H5PEditor.js:121`, `CORE/h5p.js:9`, 12:30, redis:7\n';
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
    const changes = main(['--record'], root, () => undefined);
    // Assert
    expect(keys(root)).toEqual([]);
    expect(changes).toBe(0);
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

  it('[NFR-004] ./ names the file at the root, and a number before a word is no line', () => {
    // Arrange
    const paper =
      '`./package.json:1`, `src/a.ts:1, 2 times`, `src/a.ts:1, 2`, src/a.ts:1, 25 times and src/a.ts:1, 12-14 x\n';
    const root = recorded(paper, {
      'package.json': '{}\n',
      'apps/server/package.json': '{ }\n',
      [CODE]: 'one\ntwo\n',
    });
    // Act and assert
    expect(keys(root)).toEqual([
      'package.json:1',
      `${CODE}:1`,
      `${CODE}:1`,
      `${CODE}:2`,
      `${CODE}:1`,
      `${CODE}:1`,
    ]);
    expect(readRecord(root)[PAPER][`${CODE}:1`]).toEqual({ text: 'one', places: 4 });
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] lines named in words are found; a number that counts something is not', () => {
    // Arrange
    const text = [
      'The rule (lines 71–72) and `SECURITY.md` (lines 14, 44; line 12).',
      'See runbook.md, lines 12–14 and 42–44. Lines 59 to 64; Line 26; ci.yml#L28; lines',
      '7–9; line 12 of `ci.yml`; line 3 in docs/ops/runbook.md.',
      'It keeps the lines 30 days, line 3 of the table, and the line-height 1.5.',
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
    ]);
  });

  it('[NFR-004] a held paper that names lines in words has a problem', () => {
    const root = recorded('First.\nSee `src/a.ts` (lines 1–2).\n', { [CODE]: 'one\ntwo\n' });
    expect(pointerProblems(root)).toEqual([
      `${PAPER}:2 names «lines 1–2» in words: write the file, a colon and the lines`,
    ]);
  });

  it('[NFR-004] --list shows each pointer of a paper with the paper’s line and the text it points at now', () => {
    // Arrange
    const root = recorded('First.\nSee `src/a.ts:1-2` and\n`src/a.ts:2`, `src/a.ts:9`.\n', {
      [CODE]: 'one\n  two\n',
    });
    const lines = [];
    const print = (line) => lines.push(line);
    // Act
    const exits = [
      main(['--list', PAPER], root, print),
      main(['--list', `./${PAPER}`], root, () => undefined),
    ];
    const unknown = main(['--list', 'docs/assurance/other.md'], root, print);
    // Assert
    expect(exits).toEqual([0, 0]);
    expect(lines.slice(0, 3)).toEqual([
      `${PAPER}:2  ${CODE}:1-2  «one» … «two»`,
      `${PAPER}:3  ${CODE}:2  «two»`,
      `${PAPER}:3  ${CODE}:9  not in the file`,
    ]);
    expect(unknown).toBe(1);
    expect(lines[3]).toBe(
      '✗ docs/assurance/other.md is not a held paper: name one from the repository root, or none for all.',
    );
  });
});
