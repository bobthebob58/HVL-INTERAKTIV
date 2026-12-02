/**
 * Tests of the forms in which a paper may write a pointer to a file and line (D-194): which written paths name a
 * file here (from the root, from `apps/server`, by the file's name alone, without an extension, without backticks),
 * a name that fits two files, which numbers after a comma are lines, and lines named in words, which are refused.
 *
 * Spec: NFR-004
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { recordPointers } from '../lib/sourcePointerFixes.mjs';
import { linesInWords } from '../lib/sourcePointerForms.mjs';
import { pointerProblems, pointersIn } from '../lib/sourcePointers.mjs';
import { main } from '../sourcePointersCli.mjs';

const made = [];
afterAll(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));
const PAPER = 'docs/assurance/paper.md';
const CODE = 'apps/server/src/a.ts';
/** A throw-away repository with one paper and the given files, its pointers recorded. */
function repo(paper, files) {
  const root = mkdtempSync(join(tmpdir(), 'hvli-pointer-forms-'));
  made.push(root);
  const all = { [PAPER]: paper, 'tools/doc-lint/keep.txt': '', ...files };
  for (const [path, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  recordPointers(root);
  return root;
}
const keys = (root) => pointersIn(root, PAPER).map((pointer) => pointer.key);

describe('[NFR-004] the forms of the papers’ pointers', () => {
  it('[NFR-004] a pointer is held without backticks, in brackets, without an extension and by its name alone', () => {
    // Arrange
    const paper =
      'See src/a.ts:1 (and `deploy/Dockerfile:2`), ci.yml:1, `.gitignore:1`, [src/a.ts:2] and `ltijs/x.js:9`.\n';
    const root = repo(paper, {
      [CODE]: 'one\ntwo\n',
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
    ]);
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] a path that climbs out of the repository names nothing, so no file outside it is read', () => {
    // Arrange: a file beside the throw-away repository, and a paper that points at it
    const root = repo('`../outside.txt:1`, `src/../../../outside.txt:1` and `/etc/hostname:1`\n', {
      [CODE]: 'one\n',
    });
    writeFileSync(join(root, '..', 'outside.txt'), 'not for the record\n');
    made.push(join(root, '..', 'outside.txt'));
    // Act
    const changes = recordPointers(root);
    // Assert
    expect(keys(root)).toEqual([]);
    expect(changes).toEqual([]);
  });

  it('[NFR-004] a short path or a name that fits two files is named, not guessed', () => {
    const root = repo('`package.json:1`, `apps/server/package.json:1` and `ci.yml:1`\n', {
      'package.json': '{}\n',
      'apps/server/package.json': '{}\n',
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
    const root = repo(paper, {
      'package.json': '{}\n',
      'apps/server/package.json': '{}\n',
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
    expect(pointerProblems(root)).toEqual([]);
  });

  it('[NFR-004] lines named in words are found; a number that counts something is not', () => {
    // Arrange
    const text = [
      'The rule (lines 71–72) and `SECURITY.md` (lines 14, 44; line 12).',
      'See runbook.md, lines 12–14 and 42–44.',
      'It keeps the lines 30 days, line 3 of the table, and the line-height 1.5.',
    ].join('\n');
    // Act
    const found = linesInWords(text);
    // Assert
    expect(found).toEqual([
      { line: 1, words: 'lines 71–72' },
      { line: 1, words: 'lines 14' },
      { line: 1, words: 'line 12' },
      { line: 2, words: 'lines 12–14' },
    ]);
  });

  it('[NFR-004] --list shows each pointer of a paper with the paper’s line and the text it points at now', () => {
    // Arrange
    const root = repo('First.\nSee `src/a.ts:1-2` and\n`src/a.ts:2`, `src/a.ts:9`.\n', {
      [CODE]: 'one\n  two\n',
    });
    const lines = [];
    // Act
    const exit = main(['--list', PAPER], root, (line) => lines.push(line));
    // Assert
    expect(exit).toBe(0);
    expect(lines).toEqual([
      `${PAPER}:2  ${CODE}:1-2  «one» … «two»`,
      `${PAPER}:3  ${CODE}:2  «two»`,
      `${PAPER}:3  ${CODE}:9  not in the file`,
    ]);
    expect(main(['--list', 'docs/assurance/other.md'], root, (line) => lines.push(line))).toBe(0);
    expect(lines).toHaveLength(3);
  });

  it('[NFR-004] a held paper that names lines in words has a problem', () => {
    const root = repo('First.\nSee `src/a.ts` (lines 1–2).\n', { [CODE]: 'one\ntwo\n' });
    expect(pointerProblems(root)).toEqual([
      `${PAPER}:2 names «lines 1–2» in words: write the file, a colon and the lines`,
    ]);
  });
});
