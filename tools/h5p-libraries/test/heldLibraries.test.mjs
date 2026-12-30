/**
 * Tests the list of H5P libraries that stay at their pinned release: the committed list can be used, and a list with
 * a problem stops the command instead of holding nothing.
 *
 * Spec: H5P-003, NFR-009
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HELD_FILE, heldProblems, holdOn, readHeldLibraries } from '../heldLibraries.mjs';

const ROOT = new URL('../../../', import.meta.url);
const ITEM = {
  machineName: 'H5P.Question',
  line: '1.5',
  keep: '1.5.47',
  readUpTo: '1.5.57',
  decision: 'D-078',
  why: 'A fault.',
  takeWhen: 'A test passes.',
};

describe('[H5P-003] the held H5P libraries', () => {
  it('[H5P-003] each committed hold names a decision that exists', () => {
    // Arrange
    const decisions = readFileSync(new URL('docs/DECISIONS.md', ROOT), 'utf8');
    // Act
    const held = readHeldLibraries();
    // Assert
    const missing = held.filter((item) => !decisions.includes(`### ${item.decision} · `));
    expect(missing).toEqual([]);
    expect(holdOn([ITEM], 'H5P.Question', '1.5')).toBe(ITEM);
    expect(holdOn([ITEM], 'H5P.Question', '1.6')).toBeUndefined();
  });

  it('[H5P-003] a list with a problem is refused, naming the library', () => {
    // Act and assert
    expect(heldProblems({ held: [ITEM] })).toEqual([]);
    expect(heldProblems({})).toEqual(['held must be a list']);
    expect(heldProblems({ held: [{ ...ITEM, why: ' ' }] })[0]).toMatch(
      /^H5P\.Question 1\.5 needs a machineName/,
    );
    expect(heldProblems({ held: [{ ...ITEM, decision: 'later' }] })[0]).toMatch(/needs a decision/);
    for (const wrong of [{ keep: '1.4.9' }, { readUpTo: '1.5.47' }, { readUpTo: undefined }])
      expect(heldProblems({ held: [{ ...ITEM, ...wrong }] })[0]).toMatch(/needs keep and a higher readUpTo/);
    expect(heldProblems({ held: [ITEM, ITEM] })).toEqual(['H5P.Question 1.5 is listed twice']);
    expect(HELD_FILE).toBe('tools/h5p-libraries/held-libraries.json');
  });
});
