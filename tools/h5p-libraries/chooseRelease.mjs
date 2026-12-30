/**
 * chooseRelease — picks, for one library, the release the resolver pins, and checks it out.
 *
 * Why: the newest tag is not always the right one. A held library stays at its release (./heldLibraries.mjs), a
 *      release a few days old may still be withdrawn, and a repository that began as a copy of another one carries
 *      the other library's tags: `h5p-row-column` holds H5P.Column's.
 * Spec: H5P-003, SEC-007
 * Invariants:
 *   - Releases of the asked `major.minor` are tried from the newest down. One above a hold is not tried; one younger
 *     than the minimum age, or whose files are another library's, is passed over and named in `passedOver`.
 *   - Choosing never goes below the release the manifest pins, unless a hold is lower. WHY: an older tag is no
 *     substitute for the present release when a newer one is too young, or when the pinned tag was deleted.
 *   - Without a usable tag, the default branch is taken (`untagged`), but only when no tag was passed over for its age
 *     and the branch itself is old enough. WHY: H5P often tags a commit weeks after it was made, so the branch's age
 *     would let in the very release whose tag is too young.
 *   - When neither a tag nor the branch can be taken, the commit the manifest pins from the default branch is kept;
 *     without one, choosing fails and says why.
 *   - An error is marked `mayNotSkip` when a release was too young, and every error is, whatever threw it, when the line
 *     is pinned or held: the resolver then stops instead of dropping a library that is only offered.
 *   - SECURITY: when the pinned tag is reached and points at another commit than the pinned one, choosing fails: a
 *     published tag that moves is a thing a person must look at. A pin on the default branch names no tag, so a newer
 *     commit there is normal.
 *   - A new release whose tag has no date of its own is named in `toCheck`: its age is counted from its commit, which can
 *     be much older than the tag.
 *   - The commit the manifest already pins is never too young: keeping it brings in nothing.
 *   - SECURITY: the default branch is refused when it is above the library's hold, so a deleted tag lifts no hold.
 *   - An age is counted from the later of the tag's and the commit's date, and the minimum is the one the monthly
 *     package update keeps (tools/dependency-update/updateRules.json).
 *   - A checkout that holds another `major.minor` than its tag says is an error, not a guess.
 *   - `releaseChooser` is what ./fetchLibraries.mjs uses: it always works by the committed limits.
 * Collaborators: ./gitSource.mjs (`listVersionTags`, `checkout`, `releasedOn`, `tagHasDate`), ./heldLibraries.mjs,
 *   ./resolveManifest.mjs, ./fetchLibraries.mjs, ../dependency-update/updateRules.mjs.
 * Tests: tools/h5p-libraries/test/chooseRelease.test.mjs, tools/h5p-libraries/test/presentPin.test.mjs,
 *   tools/h5p-libraries/test/resolveManifest.test.mjs, tools/h5p-libraries/test/resolveCommand.test.mjs
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { oldEnough, readUpdateRules } from '../dependency-update/updateRules.mjs';
import { holdOn, readHeldLibraries, versionLine } from './heldLibraries.mjs';

const ROOT = new URL('../../', import.meta.url);

/** No hold, no age to keep and no earlier pins: what the resolver's own tests start from. */
export const NO_LIMITS = { held: [], pinned: [], rules: undefined, today: undefined };

/** A checkout's `library.json`, or an empty object for a repository without one. */
const readLibrary = (dir) =>
  existsSync(join(dir, 'library.json')) ? JSON.parse(readFileSync(join(dir, 'library.json'), 'utf8')) : {};

/**
 * Picks and checks out the release to pin.
 * @param {{ machineName: string, majorVersion: number, minorVersion: number }} wanted - The library and its line.
 * @param {string} repository - Its repository's address.
 * @param {string} dir - The folder to check out into.
 * @param {{ listVersionTags: Function, checkout: Function, releasedOn?: Function, tagHasDate?: Function }} source - Git
 *   access.
 * @param {{ held: object[], pinned: object[], rules?: { minimumAgeDays: number }, today?: string }} limits - The
 *   hold list, the manifest's present pins, and the minimum age with today's date (no age is kept without them).
 * @returns {{ library: object, ref: string, commit: string, untagged: boolean, passedOver: string[],
 *   toCheck: string[] }} The checkout's `library.json`, what to pin, the newer releases that were passed over, each with
 *   the reason, and the chosen one when a person must check its age.
 * @throws {Error} When no release of the line can be pinned; with `mayNotSkip: true` when the library may not be
 *   left out of the set for it.
 */
export function chooseRelease(wanted, repository, dir, source, limits) {
  const { machineName, majorVersion, minorVersion } = wanted;
  const line = `${majorVersion}.${minorVersion}`;
  const present = limits.pinned.find(
    (pin) => pin.machineName === machineName && versionLine(pin.version)?.line === line,
  );
  const hold = holdOn(limits.held, machineName, line);
  try {
    return choose(wanted, repository, dir, source, { ...limits, present, hold });
  } catch (error) {
    if (present ?? hold) error.mayNotSkip = true;
    throw error;
  }
}

/** The choice itself, with the line's present pin and its hold among the limits. */
function choose({ machineName, majorVersion, minorVersion }, repository, dir, source, limits) {
  const { present, hold } = limits;
  const line = `${majorVersion}.${minorVersion}`;
  const key = `${machineName} ${line}`;
  const passedOver = [];
  const highest = versionLine(hold?.keep)?.patch ?? Infinity;
  const pinned = versionLine(present?.version)?.patch ?? 0;
  const days = limits.rules?.minimumAgeDays;
  let tooYoung;
  const failure = (reason) =>
    Object.assign(new Error(`${key}: ${reason}`), { mayNotSkip: Boolean(tooYoung) });
  const young = (commit) =>
    limits.rules &&
    commit !== present?.commit &&
    !oldEnough(source.releasedOn(dir), limits.today, limits.rules);
  const otherLine = (library, ref) =>
    library.majorVersion === majorVersion && library.minorVersion === minorVersion
      ? undefined
      : `${repository} ${ref} holds ${library.majorVersion}.${library.minorVersion}`;
  const tags = source
    .listVersionTags(repository)
    .filter(({ version }) => version[0] === majorVersion && version[1] === minorVersion)
    .sort((a, b) => b.version[2] - a.version[2]);
  for (const { tag, version } of tags) {
    if (version[2] > highest) {
      passedOver.push(`${key}: ${tag} is held back`);
      continue;
    }
    // WHY: an older tag is no substitute for the pinned release, whatever kept the newer ones out.
    if (version[2] < Math.min(pinned, highest)) break;
    const ref = `refs/tags/${tag}`;
    const commit = source.checkout(repository, ref, dir);
    if (ref === present?.ref && commit !== present.commit)
      throw failure(
        `the tag ${tag} points at ${commit}, but the manifest pins it at ${present.commit}; look at why it moved`,
      );
    const library = readLibrary(dir);
    const wrong = otherLine(library, ref);
    if (wrong) throw failure(wrong);
    if (library.machineName !== machineName) passedOver.push(`${key}: ${tag} holds ${library.machineName}`);
    else if (young(commit)) {
      tooYoung = `${tag} is younger than ${days} days`;
      passedOver.push(`${key}: ${tooYoung}`);
    } else {
      const undated = limits.rules && commit !== present?.commit && !source.tagHasDate(dir);
      const check = `${key}: the tag ${tag} has no date of its own, so its age was counted from its commit; check when it came out`;
      return { library, ref, commit, untagged: false, passedOver, toCheck: undated ? [check] : [] };
    }
  }

  /** Why the default branch, just checked out at `commit`, cannot be pinned; none when it can. */
  const refusedBranch = (library, commit) => {
    const release = `the default branch holds ${line}.${library.patchVersion}`;
    if (otherLine(library, 'HEAD')) return otherLine(library, 'HEAD');
    if (library.machineName !== machineName) return `${repository} HEAD holds ${library.machineName}`;
    if (library.patchVersion > highest) return `${release}, which is held back`;
    if (library.patchVersion < Math.min(pinned, highest)) return `${release}, older than the pinned release`;
    if (young(commit)) tooYoung = `the default branch changed less than ${days} days ago`;
    return tooYoung;
  };
  // SECURITY: a branch holds the release just passed over, and its commit can look old enough (D-239).
  let refusal = tooYoung;
  if (!refusal) {
    const commit = source.checkout(repository, 'HEAD', dir);
    const library = readLibrary(dir);
    refusal = refusedBranch(library, commit);
    if (!refusal) return { library, ref: 'HEAD', commit, untagged: true, passedOver, toCheck: [] };
    passedOver.push(`${key}: ${refusal}`);
  }
  if (present?.ref === 'HEAD' && pinned <= highest) {
    const commit = source.checkout(repository, present.commit, dir, present.commit);
    return { library: readLibrary(dir), ref: 'HEAD', commit, untagged: true, passedOver, toCheck: [] };
  }
  if (present) throw failure(`${refusal}, and the pinned release ${present.version} cannot be kept`);
  throw failure(tooYoung ? `${refusal}, and the manifest pins no release to keep` : refusal);
}

/**
 * The limits as committed: what is held, what is pinned, and how old a release must be.
 * @param {string} today - Today, `YYYY-MM-DD`.
 * @returns {{ held: object[], pinned: object[], rules: { minimumAgeDays: number }, today: string }} The limits.
 * @throws {Error} When one of the three files cannot be read or has a problem.
 */
export const committedLimits = (today) => ({
  held: readHeldLibraries(ROOT),
  pinned: JSON.parse(readFileSync(new URL('tools/h5p-libraries/libraries.manifest.json', ROOT), 'utf8'))
    .libraries,
  rules: readUpdateRules(ROOT),
  today,
});

/**
 * The choice as the resolver makes it, by the committed limits.
 * @param {{ listVersionTags: Function, checkout: Function, releasedOn: Function, tagHasDate: Function }} source - Git
 *   access.
 * @param {string} [today] - The day ages are counted to, `YYYY-MM-DD`; today (UTC) by default.
 * @returns {Function} `chooseRelease` for a library, its repository's address and a folder.
 */
export function releaseChooser(source, today = new Date().toISOString().slice(0, 10)) {
  const limits = committedLimits(today);
  return (wanted, repository, dir) => chooseRelease(wanted, repository, dir, source, limits);
}
