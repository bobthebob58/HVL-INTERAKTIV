/**
 * Tests which release of a library the resolver pins, against a fake git source: never one above a hold, never one
 * younger than the minimum age, also not by way of the default branch, and never a tag whose files are another
 * library's; that a new release whose tag has no date is named; and that the committed hold list and minimum age are
 * what the resolver works by.
 *
 * Spec: H5P-003, SEC-007
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { chooseRelease, committedLimits, NO_LIMITS, releaseChooser } from '../chooseRelease.mjs';
import { fakeSource, GITHUB, lib, TODAY, YOUNG } from './fakeSource.mjs';

const REPOSITORY = `${GITHUB}h5p-question`;
const WANTED = { machineName: 'H5P.Question', majorVersion: 1, minorVersion: 5 };
const LIMITS = { ...NO_LIMITS, rules: { minimumAgeDays: 7 }, today: TODAY };
const HOLD = { machineName: 'H5P.Question', line: '1.5', keep: '1.5.47' };

const root = mkdtempSync(join(tmpdir(), 'h5p-choose-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const dir = join(root, 'H5P.Question-1.5');

/** A fake repository of H5P.Question: each ref holds a version, and perhaps a date and another library's name. */
const repository = (refs) => {
  const libraries = Object.entries(refs).map(([ref, { version, name = 'H5P.Question', ...extra }]) => [
    ref,
    lib(name, version, [], extra),
  ]);
  return fakeSource({ 'h5p-question': Object.fromEntries(libraries) });
};
const choose = (refs, limits = LIMITS) => chooseRelease(WANTED, REPOSITORY, dir, repository(refs), limits);

describe('[H5P-003] which release of a library is pinned', () => {
  it('[H5P-003] a held library stays at its hold, and what was passed over is named', () => {
    // Act
    const release = choose(
      { '1.5.47': { version: '1.5.47' }, '1.5.57': { version: '1.5.57' }, HEAD: { version: '1.5.57' } },
      { ...LIMITS, held: [HOLD] },
    );
    // Assert
    expect(release).toMatchObject({
      ref: 'refs/tags/1.5.47',
      commit: 'commit of h5p-question refs/tags/1.5.47',
    });
    expect(release.passedOver).toEqual(['H5P.Question 1.5: 1.5.57 is held back']);
  });

  it('[H5P-003] a held library whose kept tag is gone is an error, never the newer default branch', () => {
    const refs = { '1.5.57': { version: '1.5.57' }, HEAD: { version: '1.5.57' } };
    expect(() => choose(refs, { ...LIMITS, held: [HOLD] })).toThrow(
      /^H5P\.Question 1\.5: .* 1\.5\.57, which is held back$/,
    );
  });

  it('[SEC-007] a release younger than the minimum age is passed over for the one before it', () => {
    // Act
    const release = choose({ '1.5.47': { version: '1.5.47' }, '1.5.48': { version: '1.5.48', date: YOUNG } });
    // Assert
    expect(release.ref).toBe('refs/tags/1.5.47');
    expect(release.passedOver).toEqual(['H5P.Question 1.5: 1.5.48 is younger than 7 days']);
  });

  it('[SEC-007] a new release whose tag has no date is named to be checked, the pinned one is not', () => {
    // Arrange
    const refs = { '1.5.48': { version: '1.5.48', undated: true } };
    const commit = 'commit of h5p-question refs/tags/1.5.48';
    const pin = { machineName: 'H5P.Question', version: '1.5.48', ref: 'refs/tags/1.5.48', commit };
    // Act and assert
    expect(choose(refs).toCheck).toEqual([
      'H5P.Question 1.5: the tag 1.5.48 has no date of its own, so its age was counted from its commit; ' +
        'check when it came out',
    ]);
    expect(choose(refs, { ...LIMITS, pinned: [pin] }).toCheck).toEqual([]);
    expect(choose({ '1.5.48': { version: '1.5.48' } }).toCheck).toEqual([]);
  });

  it('[H5P-003] a tag whose files are another library’s is passed over for the default branch', () => {
    // Act
    const release = choose({
      '1.5.9': { version: '1.5.9', name: 'H5P.Column' },
      HEAD: { version: '1.5.2' },
    });
    // Assert
    expect(release).toMatchObject({ ref: 'HEAD', untagged: true, library: { patchVersion: 2 } });
    expect(release.passedOver).toEqual(['H5P.Question 1.5: 1.5.9 holds H5P.Column']);
  });

  it('[H5P-003] a default branch that holds another library is an error', () => {
    const refs = { HEAD: { version: '1.5.2', name: 'H5P.Column' } };
    expect(() => choose(refs)).toThrow(/HEAD holds H5P\.Column/);
  });
});

describe('[H5P-003] the limits the resolver works by', () => {
  it('[SEC-007] are the committed holds, the present pins, and the minimum age of the monthly update', () => {
    // Arrange
    const read = (path) => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8'));
    // Act
    const limits = committedLimits(TODAY);
    // Assert
    expect(limits.held).toEqual(read('tools/h5p-libraries/held-libraries.json').held);
    expect(limits.held.map((hold) => hold.machineName)).toContain('H5P.Question');
    expect(limits.pinned).toEqual(read('tools/h5p-libraries/libraries.manifest.json').libraries);
    expect(limits.rules.minimumAgeDays).toBe(read('tools/dependency-update/updateRules.json').minimumAgeDays);
    expect(limits.today).toBe(TODAY);
  });

  it('[SEC-007] reach every choice: the held release and the young one are both passed over', () => {
    // Arrange
    const limits = committedLimits(TODAY);
    const [hold] = limits.held.filter((item) => item.machineName === 'H5P.Question');
    const { commit } = limits.pinned.find((pin) => pin.machineName === 'H5P.Question');
    const held = { [hold.keep]: { version: hold.keep, commit }, [hold.readUpTo]: { version: hold.readUpTo } };
    const young = { '1.99.0': { version: '1.99.0' }, '1.99.1': { version: '1.99.1', date: YOUNG } };
    const choice = (refs, wanted) => releaseChooser(repository(refs), TODAY)(wanted, REPOSITORY, dir);
    // Act and assert
    expect(choice(held, WANTED).ref).toBe(`refs/tags/${hold.keep}`);
    expect(choice(young, { ...WANTED, minorVersion: 99 }).ref).toBe('refs/tags/1.99.0');
  });
});
