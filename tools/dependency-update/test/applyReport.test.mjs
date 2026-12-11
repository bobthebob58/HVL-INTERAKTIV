/**
 * Tests the lists the apply command prints for a reviewer (D-215): what it would write, the other lock-file entries
 * with their age and a mark on a young one, the published files split by whether the service runs them with the
 * package's own test files in a group of their own (D-217), and our files that import the package.
 *
 * Spec: NFR-009
 */
import { describe, expect, it } from 'vitest';
import { lockChangeLines, plannedWriteLines, publishedFileLines, userLines } from '../applyReport.mjs';

describe('[NFR-009] the printed lists', () => {
  it('[NFR-009] what would be written names each update, its versions and its files; a real run says «Writes:»', () => {
    // Act
    const lines = plannedWriteLines(
      [
        {
          kind: 'package',
          name: 'zod',
          from: ['4.1.0'],
          to: '4.2.0',
          pins: [{ file: 'a/package.json' }, { file: 'a/package.json' }, { file: 'b/package.json' }],
        },
        {
          kind: 'action',
          name: 'actions/cache',
          from: ['6.1.0'],
          to: '6.2.0',
          commit: 'c'.repeat(40),
          files: ['ci.yml'],
        },
      ],
      true,
    );
    // Assert
    expect(lines).toEqual([
      'Would write:',
      '  zod 4.1.0 → 4.2.0 in a/package.json, b/package.json',
      `  actions/cache 6.1.0 → 6.2.0 (commit ${'c'.repeat(40)}) in ci.yml`,
    ]);
    expect(plannedWriteLines([], false)).toEqual(['Writes:']);
  });

  it('[NFR-009] a lock-file entry younger than the minimum age is marked, and one whose age is unknown says so', () => {
    // Act
    const lines = lockChangeLines(
      [
        { path: 'node_modules/a', name: 'a', from: undefined, to: '1.0.0' },
        { path: 'node_modules/b', name: 'b', from: '1.0.0', to: '1.1.0' },
        { path: 'node_modules/c', name: 'c', from: '2.0.0', to: undefined },
        { path: 'node_modules/d', name: 'd', from: '1.0.0', to: '1.0.1' },
      ],
      new Map([
        ['a@1.0.0', 6],
        ['b@1.1.0', 7],
        ['d@1.0.1', Number.NaN],
      ]),
      7,
    );
    // Assert
    expect(lines).toEqual([
      'Other lock-file entries that changed (4):',
      '  node_modules/a a (added) → 1.0.0, 6 days old  ! younger than 7 days: named here, not refused',
      '  node_modules/b b 1.0.0 → 1.1.0, 7 days old',
      '  node_modules/c c 2.0.0 → (removed)',
      '  node_modules/d d 1.0.0 → 1.0.1, age could not be read',
    ]);
    expect(lockChangeLines([], new Map(), 7)).toEqual(['No other lock-file entry changed.']);
  });

  it('[NFR-009] published files are listed in three groups and users in two, with (none) for an empty group', () => {
    // Act
    const files = publishedFileLines('x', '1.0.0', '1.0.1', { running: [], other: ['README.md'] });
    const users = userLines('x', { sources: ['a.ts'], tests: [] });
    // Assert
    expect(files).toEqual([
      'Published files of x that differ between 1.0.0 and 1.0.1:',
      '  Code the service runs:',
      '    (none)',
      "  The package's own test files (they count as code that runs):",
      '    (none)',
      '  Other files:',
      '    README.md',
    ]);
    expect(users).toEqual(['Our files that import x:', '  Sources:', '    a.ts', '  Tests:', '    (none)']);
  });

  it("[NFR-009] the package's own test files are printed in a third group, after the other running files", () => {
    // Act
    const split = {
      running: ['dist/a.js', 'test/a.test.js'],
      other: ['README.md'],
      ownTests: ['test/a.test.js'],
    };
    const lines = publishedFileLines('x', '1.0.0', '1.0.1', split);
    // Assert
    expect(lines).toEqual([
      'Published files of x that differ between 1.0.0 and 1.0.1:',
      '  Code the service runs:',
      '    dist/a.js',
      "  The package's own test files (they count as code that runs):",
      '    test/a.test.js',
      '  Other files:',
      '    README.md',
    ]);
  });
});
