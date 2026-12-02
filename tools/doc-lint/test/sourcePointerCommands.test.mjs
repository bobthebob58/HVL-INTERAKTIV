/**
 * Tests of the commands for the papers' pointers to a file and line (D-194): the exit codes, what `--fix` prints
 * and leaves, that `--record` refuses while a pointer's text has moved, a record that cannot be read, `--list`,
 * and that a long list is written whole.
 *
 * Spec: NFR-004
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { heldDocuments, pointersIn } from '../lib/sourcePointerMentions.mjs';
import { recordPointers } from '../lib/sourcePointerRecording.mjs';
import { RECORD_FILE, pointerProblems, readRecord } from '../lib/sourcePointers.mjs';
import { main } from '../sourcePointersCli.mjs';
import { CODE, PAPER, code, read, recorded, removePointerRepos, write } from './pointerRepo.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
afterAll(removePointerRepos);
const withCode = (paper, lines) => recorded(paper, { [CODE]: code(...lines) });

describe('[NFR-004] the commands for the papers’ pointers', () => {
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

  it('[NFR-004] --record refuses while the text of a pointer has moved, so it cannot record it where it stands', () => {
    // Arrange: «check()» moves down a line, and the limit's line is edited and re-pointed by hand
    const root = withCode('The check `src/a.ts:1`. The limit `src/a.ts:3`.\n', ['check()', 'x', 'limit = 5']);
    write(root, CODE, code('import y', 'check()', 'x', 'limit = 9'));
    write(root, PAPER, 'The check `src/a.ts:1`. The limit `src/a.ts:4`.\n');
    const lines = [];
    // Act
    const refused = main(['--record'], root, (line) => lines.push(line));
    const fixed = main(['--fix'], root, () => undefined);
    const recordedNow = main(['--record'], root, () => undefined);
    // Assert
    expect(refused).toBe(1);
    expect(lines).toEqual([
      `${PAPER}: ${CODE}:1 → ${CODE}:2`,
      '✗ Not recorded: the text of 1 pointer has moved. Run npm run pointers:fix first; where it leaves one, correct the pointer that stands on its new lines and run it again.',
    ]);
    expect([fixed, recordedNow]).toEqual([1, 0]);
    expect(readRecord(root)[PAPER]).toEqual({ [`${CODE}:2`]: 'check()', [`${CODE}:4`]: 'limit = 9' });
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
      `${PAPER}:2  ${CODE}:1-2  «one» … «  two»`,
      `${PAPER}:3  ${CODE}:2  «  two»`,
      `${PAPER}:3  ${CODE}:9  not in the file`,
    ]);
    expect(unknown).toBe(1);
    expect(lines[3]).toBe(
      '✗ docs/assurance/other.md is not a held paper: name one from the repository root, or none for all.',
    );
  });

  it('[NFR-004] --list says when a path fits several files, and a fault that is not the record’s is thrown', () => {
    // Arrange
    const root = recorded('`package.json:1`\n', {
      'package.json': '{}\n',
      'apps/server/package.json': '{ }\n',
    });
    const lines = [];
    let calls = 0;
    const failing = () => {
      // WHY: only the first line fails, so a command that caught the fault and said it in a line would return.
      calls += 1;
      if (calls === 1) throw new Error('the printer broke');
    };
    // Act
    main(['--list'], root, (line) => lines.push(line));
    // Assert
    expect(lines).toEqual([
      `${PAPER}:1  package.json:1  «{}» (the path fits several files; this is the first)`,
    ]);
    expect(() => main(['--check'], root, failing)).toThrow('the printer broke');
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
