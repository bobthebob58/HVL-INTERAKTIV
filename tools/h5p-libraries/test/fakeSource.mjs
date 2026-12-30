/**
 * fakeSource — stands in for git in the resolver's tests: repositories as plain objects, and a record of what was
 * asked of them.
 *
 * Why: the tests decide which tags exist, how old they are and what their files hold, without a network.
 * Spec: H5P-003
 * Invariants:
 *   - `checkout` writes the ref's `library.json` (and `semantics.json`, when it has one), as a real checkout leaves
 *     them, and throws for a ref the repository does not have.
 *   - `checkouts` records every call with its fourth argument, the commit a checkout must be: ../gitSource.mjs proves
 *     the commit only when it is given.
 * Collaborators: ./resolveManifest.test.mjs, ./chooseRelease.test.mjs, ./presentPin.test.mjs.
 * Tests: itself test support.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Where the fake repositories are, as the registry names them. */
export const GITHUB = 'https://github.com/h5p/';
/** A date long before `TODAY`, which a ref has unless it names its own. */
export const OLD = '2026-01-01T00:00:00.000Z';
/** A date two days before `TODAY`. */
export const YOUNG = '2026-03-08T12:00:00.000Z';
/** The day the tests count ages to. */
export const TODAY = '2026-03-10';

/**
 * A `library.json`, with what a test adds to it.
 * @param {string} name - The machine name.
 * @param {string} version - `1.2.3`.
 * @param {string[]} [deps] - Its preloaded dependencies, each `H5P.Name 1.2`.
 * @param {object} [extra] - More fields; `commit`, `date`, `undated`, `files` and `semantics` are read by
 *   `fakeSource` alone.
 * @returns {object} The library.
 */
export function lib(name, version, deps = [], extra = {}) {
  const [majorVersion, minorVersion, patchVersion] = version.split('.').map(Number);
  const toDep = (dep) => {
    const [machineName, line] = dep.split(' ');
    const [major, minor] = line.split('.').map(Number);
    return { machineName, majorVersion: major, minorVersion: minor };
  };
  const numbers = { majorVersion, minorVersion, patchVersion };
  return { machineName: name, ...numbers, preloadedDependencies: deps.map(toDep), ...extra };
}

/**
 * A fake git source.
 * @param {Record<string, Record<string, object>>} repos - Per repository, by its name on GitHub: each tag, `HEAD` or
 *   commit, and the library it holds.
 * @returns {object} `listVersionTags`, `checkout`, `releasedOn` and `tagHasDate`, with the records `asked` and `checkouts`.
 */
export function fakeSource(repos) {
  const checkouts = [];
  const asked = [];
  let current;
  const named = (address) => {
    asked.push(address);
    return address.replace(GITHUB, '');
  };
  return {
    checkouts,
    asked,
    listVersionTags: (address) =>
      Object.keys(repos[named(address)])
        .filter((ref) => /^\d/.test(ref))
        .map((tag) => ({ tag, version: tag.split('.').map(Number) })),
    checkout: (address, ref, dir, expectedCommit) => {
      const repository = named(address);
      current = repos[repository][ref.replace('refs/tags/', '')];
      checkouts.push({ repository, ref, expectedCommit });
      if (!current) throw new Error(`${repository} has no ${ref}`);
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'library.json'), JSON.stringify(current));
      if (current.semantics) writeFileSync(join(dir, 'semantics.json'), JSON.stringify(current.semantics));
      for (const file of current.files ?? []) writeFileSync(join(dir, file), '');
      return expectedCommit ?? current.commit ?? `commit of ${repository} ${ref}`;
    },
    releasedOn: () => current.date ?? OLD,
    tagHasDate: () => !current.undated,
  };
}
