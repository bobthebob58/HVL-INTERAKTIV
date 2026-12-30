/**
 * Tests what the resolver does with the release the manifest already pins, against a fake git source: it is never
 * exchanged for an older one, it stays while every newer one is too young, and the command stops when it cannot be
 * kept or when its tag has moved to another commit.
 *
 * Spec: H5P-003, SEC-007
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { chooseRelease, NO_LIMITS } from '../chooseRelease.mjs';
import { fakeSource, GITHUB, lib, OLD, TODAY, YOUNG } from './fakeSource.mjs';

const NAME = 'H5P.Question';
const root = mkdtempSync(join(tmpdir(), 'h5p-pin-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const release = (version, date = OLD) => lib(NAME, version, [], { date });
/** A pin by commit on the default branch, as the manifest marks a library without a usable tag. */
const branchPin = (version) => ({ machineName: NAME, version, ref: 'HEAD', commit: 'pinned' });
const tagPin = (version, commit = `commit of question refs/tags/${version}`) => ({
  machineName: NAME,
  version,
  ref: `refs/tags/${version}`,
  commit,
});

/** Chooses for H5P.Question 1.5 with seven days to wait; gives what was chosen, or the error, and every checkout. */
function choose(refs, limits) {
  const source = fakeSource({ question: refs });
  const wanted = { machineName: NAME, majorVersion: 1, minorVersion: 5 };
  const all = { ...NO_LIMITS, rules: { minimumAgeDays: 7 }, today: TODAY, ...limits };
  const act = () => chooseRelease(wanted, `${GITHUB}question`, join(root, 'question'), source, all);
  return { act, checkouts: source.checkouts };
}
/** The one checkout that must be proved to be the pinned commit. */
const PROVED = { repository: 'question', ref: 'pinned', expectedCommit: 'pinned' };

describe('[H5P-003] the release the manifest pins', () => {
  it('[SEC-007] when every tag is too young, the pinned commit is kept, however old the default branch looks', () => {
    // Arrange: the young tag sits on an old commit, which is also the newest one of the default branch
    const refs = { '1.5.48': release('1.5.48', YOUNG), HEAD: release('1.5.48'), pinned: release('1.5.47') };
    const otherLine = { ...branchPin('1.4.30'), commit: 'another line' };
    const { act, checkouts } = choose(refs, { pinned: [otherLine, branchPin('1.5.47')] });
    // Act
    const chosen = act();
    // Assert
    expect(chosen).toMatchObject({ ref: 'HEAD', commit: 'pinned', library: { patchVersion: 47 } });
    expect(chosen.passedOver).toEqual(['H5P.Question 1.5: 1.5.48 is younger than 7 days']);
    expect(checkouts.at(-1)).toEqual(PROVED);
  });

  it('[H5P-003] a commit pinned from the default branch is not exchanged for an older tag', () => {
    // Arrange
    const refs = {
      '1.5.2': release('1.5.2'),
      '1.5.9': release('1.5.9', YOUNG),
      HEAD: release('1.5.9'),
      pinned: release('1.5.8'),
    };
    const { act, checkouts } = choose(refs, { pinned: [branchPin('1.5.8')] });
    // Act
    const chosen = act();
    // Assert
    expect(chosen).toMatchObject({ ref: 'HEAD', commit: 'pinned', untagged: true });
    expect(chosen.library.patchVersion).toBe(8);
    expect(checkouts.at(-1)).toEqual(PROVED);
  });

  it('[H5P-003] a pinned tag that was deleted stops the command, and no older release takes its place', () => {
    // Arrange
    const older = { '1.5.2': release('1.5.2'), HEAD: release('1.5.7') };
    const pinned = [tagPin('1.5.8')];
    const stops = {
      message: expect.stringMatching(/pinned release 1\.5\.8 cannot be kept$/),
      mayNotSkip: true,
    };
    // Act and assert
    const withYoung = choose({ ...older, '1.5.9': release('1.5.9', YOUNG) }, { pinned });
    expect(withYoung.act).toThrow(expect.objectContaining(stops));
    expect(choose(older, { pinned }).act).toThrow(expect.objectContaining(stops));
  });

  it('[H5P-003] only a hold lets an older release take the place of the pinned one', () => {
    const refs = { '1.5.2': release('1.5.2'), '1.5.8': release('1.5.8') };
    const held = [{ machineName: NAME, line: '1.5', keep: '1.5.2' }];
    expect(choose(refs, { pinned: [tagPin('1.5.8')] }).act().ref).toBe('refs/tags/1.5.8');
    expect(choose(refs, { pinned: [tagPin('1.5.8')], held }).act().ref).toBe('refs/tags/1.5.2');
  });

  it('[H5P-003] a commit pinned from the default branch stays when the branch cannot be taken, with the reason', () => {
    // Arrange
    const pinned = [branchPin('1.5.8')];
    const held = [{ machineName: NAME, line: '1.5', keep: '1.5.8' }];
    const branches = [
      [release('1.5.9', YOUNG), {}, /the default branch changed less than 7 days ago$/],
      [release('1.6.0'), {}, /HEAD holds 1\.6$/],
      [release('1.5.9'), { held }, /1\.5\.9, which is held back$/],
      [release('1.5.7'), {}, /1\.5\.7, older than the pinned release$/],
    ];
    for (const [HEAD, limits, reason] of branches) {
      const { act, checkouts } = choose({ HEAD, pinned: release('1.5.8') }, { pinned, ...limits });
      // Act
      const chosen = act();
      // Assert
      expect(chosen).toMatchObject({ commit: 'pinned', library: { patchVersion: 8 } });
      expect(chosen.passedOver).toEqual([expect.stringMatching(reason)]);
      expect(checkouts.at(-1)).toEqual(PROVED);
    }
  });

  it('[SEC-007] when nothing is old enough and nothing is pinned, choosing fails, says why and may not be skipped', () => {
    // Arrange
    const tagged = { '1.5.48': release('1.5.48', YOUNG), HEAD: release('1.5.48') };
    const stops = (reason) =>
      expect.objectContaining({
        message: `H5P.Question 1.5: ${reason}, and the manifest pins no release to keep`,
        mayNotSkip: true,
      });
    // Act and assert
    expect(choose(tagged).act).toThrow(stops('1.5.48 is younger than 7 days'));
    const untagged = choose({ HEAD: release('1.5.9', YOUNG) });
    expect(untagged.act).toThrow(stops('the default branch changed less than 7 days ago'));
  });

  it('[SEC-007] a young release that is pinned already stays, and is not exchanged for an older one', () => {
    const refs = { '1.5.47': release('1.5.47'), '1.5.48': release('1.5.48', YOUNG) };
    const pin = tagPin('1.5.48');
    expect(choose(refs, { pinned: [pin] }).act()).toMatchObject({ ref: pin.ref, passedOver: [] });
  });

  it('[SEC-007] a pinned tag that points at another commit stops the command, also for a held library', () => {
    // Arrange
    const refs = { '1.5.8': release('1.5.8'), '1.5.9': release('1.5.9', YOUNG), HEAD: release('1.5.9') };
    const pinned = [tagPin('1.5.8', 'pinned')];
    const held = [{ machineName: NAME, line: '1.5', keep: '1.5.8' }];
    const stops = expect.objectContaining({
      message: expect.stringMatching(
        /^H5P\.Question 1\.5: the tag 1\.5\.8 points at commit of question \S+, but the manifest pins it at pinned/,
      ),
      mayNotSkip: true,
    });
    // Act and assert
    expect(choose(refs, { pinned }).act).toThrow(stops);
    expect(choose(refs, { pinned, held }).act).toThrow(stops);
  });

  it('[H5P-003] a newer commit is normal for a library pinned to the default branch, tagged or not', () => {
    const pinned = [branchPin('1.5.8')];
    const branch = choose({ HEAD: release('1.5.8') }, { pinned }).act();
    expect(branch).toMatchObject({ ref: 'HEAD', commit: 'commit of question HEAD', untagged: true });
    const tagged = choose({ '1.5.8': release('1.5.8') }, { pinned }).act();
    expect(tagged).toMatchObject({ ref: 'refs/tags/1.5.8', untagged: false });
  });
});
