/**
 * Tests the reviewer's lists of the apply command (D-215) through the whole command: which packages count as code
 * the service runs, which lock-file entries are listed, what is printed when the changed files cannot be listed, and
 * that text from npm, the lock file or the command line cannot steer the terminal.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { main } from '../applyCli.mjs';
import { entry, fakeRepository, fakeSeams, lock } from './applyFixture.mjs';

const TODAY = ['--no-install', '--today', '2026-12-11'];
/** Whether a text still holds ESC, CR or a right-to-left override. */
const hasUnsafe = (text) => ['\u001b', '\r', '\u202e'].some((character) => text.includes(character));
const diffs = (run) => run.calls.filter((call) => call[1] === 'diff');

describe('[NFR-009] code the service runs', () => {
  it('[SEC-007] a package the lock file keeps only as dev gets no npm diff, and the line says why', async () => {
    // Act
    const root = fakeRepository();
    const newLock = lock('3.2.6', { 'node_modules/prettier': entry('prettier', '3.6.2', { dev: true }) });
    const run = fakeSeams(root, { newLock });
    const code = await main([...TODAY, 'prettier@3.6.2'], run.seams);
    // Assert
    expect(code).toBe(0);
    expect(diffs(run)).toEqual([]);
    expect(run.out).toContain(
      'prettier is not kept by a production install, so its published files are not listed.',
    );
  });

  it('[SEC-007] a package whose only copy a production install keeps is nested still counts as running', async () => {
    // Act
    const root = fakeRepository();
    const newLock = lock('3.2.6', {
      'node_modules/prettier': entry('prettier', '3.6.2', { dev: true }),
      'apps/server/node_modules/prettier': entry('prettier', '3.6.2'),
    });
    const run = fakeSeams(root, { newLock });
    await main([...TODAY, 'prettier@3.6.2'], run.seams);
    // Assert
    expect(diffs(run)).toEqual([
      ['npm', 'diff', '--diff=prettier@3.6.0', '--diff=prettier@3.6.2', '--diff-name-only'],
    ]);
  });
});

describe('[NFR-009] the other lock-file entries', () => {
  it('[SEC-007] only the requested name at the requested version is left out; a nested copy at another version is listed with its age', async () => {
    // Act
    const root = fakeRepository();
    const newLock = lock('3.2.7', {
      'apps/web/node_modules/@fastify/busboy': entry('@fastify/busboy', '3.2.6'),
      'apps/server/node_modules/@fastify/busboy': entry('@fastify/busboy', '3.2.7'),
    });
    const run = fakeSeams(root, { newLock });
    await main([...TODAY, '@fastify/busboy@3.2.7'], run.seams);
    const text = run.out.join('\n');
    // Assert
    expect(text).toMatch(
      /Other lock-file entries that changed \(1\):\n {2}apps\/web\/node_modules\/@fastify\/busboy @fastify\/busboy \(added\) → 3\.2\.6, 344 days old/,
    );
    expect(text).not.toMatch(/ node_modules\/@fastify\/busboy @fastify/);
    expect(text).not.toMatch(/apps\/server\/node_modules\/@fastify\/busboy/);
  });
});

describe('[NFR-009] when the changed files cannot be listed', () => {
  it('[SEC-007] the command says to count the update as changing running code, and the exit code is the other steps’', async () => {
    // Act
    const root = fakeRepository();
    const run = fakeSeams(root, { output: new Error('timed out') });
    const code = await main([...TODAY, '@fastify/busboy@3.2.7'], run.seams);
    // Assert
    expect(code).toBe(0);
    expect(run.out).toContain(
      'The changed files of @fastify/busboy could not be listed. Count the update as changing code the service runs.',
    );
  });
});

describe('[SEC-007] text from outside reaches the terminal made harmless', () => {
  it('[SEC-007] ESC, CR and a right-to-left override in a file name from npm diff are printed as ?', async () => {
    // Act
    const root = fakeRepository();
    const run = fakeSeams(root, { output: 'lib/a\u001b[2J.js\nlib/b\r.js\nlib/\u202esj.js\n' });
    await main([...TODAY, '@fastify/busboy@3.2.7'], run.seams);
    const text = run.out.join('\n');
    // Assert
    expect(text).toMatch(/lib\/a\?\[2J\.js\n {4}lib\/b\?\.js\n {4}lib\/\?sj\.js/);
    expect(hasUnsafe(text)).toBe(false);
  });

  it('[SEC-007] the same characters in a request are printed as ? in its refusal', async () => {
    // Act
    const root = fakeRepository();
    const run = fakeSeams(root);
    const code = await main(['--today', '2026-12-11', 'zod\u001b[2J@4.2.0', 'zod@4.2.0\r\u202e'], run.seams);
    const text = run.err.join('\n');
    // Assert
    expect(code).toBe(1);
    expect(hasUnsafe(text)).toBe(false);
    expect(text).toMatch(/zod@4\.2\.0\?\? is refused/);
  });
});
