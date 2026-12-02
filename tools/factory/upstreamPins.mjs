/**
 * upstreamPins — what the code pins from the projects it builds on, read from the repository's own files (D-185), and
 * which released versions are newer.
 *
 * Why: NFR-009's weekly list compares each pin with the newest release. The pins already live in the files that use
 *      them (the server's package.json, the core fetch script, the library manifest, the facts workflow); reading them
 *      there means the list can never disagree with what is built.
 * Spec: NFR-009
 * Invariants:
 *   - `@lumieducation/h5p-server` (D-003) and `ltijs` (D-005) from apps/server/package.json; H5P Core's tag and the
 *     editor's commit (D-022) from tools/h5p-core/fetchCoreClients.sh; the content-type libraries (D-078) from
 *     tools/h5p-libraries/libraries.manifest.json; the Scorecard image's version (D-185) from the comment beside its
 *     digest in .github/workflows/factory.yml.
 *   - Repository addresses lose a trailing `.git`, so one repository has one address.
 *   - Only release versions count (`1.2.3` or `v1.2.3`); a tag such as `wp-1.9.0` or `1.3.0-beta.1` is not one.
 *   - A library pinned at several versions is asked about by its newest pin (`newestPins`).
 * Collaborators: ./upstreamReleases.mjs, ./weeklyFacts.mjs.
 * Tests: tools/factory/test/upstreamReleases.test.mjs
 */
import { readFileSync } from 'node:fs';

const RELEASE = /^v?(\d+(?:\.\d+)*)$/;

/** The address of a repository without a trailing `.git`. */
export const plainRepository = (address) => address.replace(/\.git$/, '');

/** The numbers of a release version, or none for any other tag. */
const numbers = (tag) => RELEASE.exec(tag)?.[1].split('.').map(Number);

/** Compares two lists of version numbers; a missing number counts as 0. */
function compareNumbers(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

/**
 * The released versions newer than a pin, newest first.
 * @param {string} pinned - The pinned version or tag.
 * @param {string[]} tags - The tags or versions available.
 * @returns {string[]} The newer release versions, as written.
 */
export function newerVersions(pinned, tags) {
  const base = numbers(pinned);
  if (!base) return [];
  return tags
    .filter((tag) => numbers(tag) && compareNumbers(numbers(tag), base) > 0)
    .sort((a, b) => compareNumbers(numbers(b), numbers(a)));
}

/**
 * The newest pin of each library. WHY: a library pinned at several versions keeps the older ones for content or other
 * libraries that name that major and minor version (D-078); whether a newer release exists is asked of the newest.
 * @param {{ machineName: string, version: string }[]} libraries - The pinned libraries.
 * @returns {{ machineName: string, version: string }[]} One per library, in the order of first appearance.
 */
export function newestPins(libraries) {
  const newest = new Map();
  for (const library of libraries) {
    const kept = newest.get(library.machineName);
    if (!kept || compareNumbers(numbers(library.version) ?? [], numbers(kept.version) ?? []) > 0) {
      newest.set(library.machineName, library);
    }
  }
  return [...newest.values()];
}

/** The value of `NAME="…"` in a shell script. */
const shellValue = (script, name) => new RegExp(`^${name}="([^"]+)"$`, 'm').exec(script)?.[1];

/**
 * Reads the pins.
 * @param {URL} root - The repository's root folder.
 * @returns {{ npm: object[], tagged: object[], editor: object, libraries: object[] }} The pins, each with the decision
 *   whose local fixes a newer release would need rechecked.
 */
export function readPins(root) {
  const read = (path) => readFileSync(new URL(path, root), 'utf8');
  const server = JSON.parse(read('apps/server/package.json')).dependencies;
  const core = read('tools/h5p-core/fetchCoreClients.sh');
  const scorecard =
    / docker:\/\/ghcr\.io\/ossf\/scorecard-action@sha256:[0-9a-f]{64} # (v\d+\.\d+\.\d+)$/m.exec(
      read('.github/workflows/factory.yml'),
    )?.[1];
  const tagged = [
    {
      label: 'H5P Core',
      repository: plainRepository(shellValue(core, 'CORE_REPO')),
      version: shellValue(core, 'CORE_TAG'),
      decision: 'D-022',
    },
  ];
  if (scorecard) {
    tagged.push({
      label: 'OpenSSF Scorecard',
      repository: 'https://github.com/ossf/scorecard-action',
      version: scorecard,
      decision: 'D-185',
    });
  }
  return {
    npm: [
      { name: '@lumieducation/h5p-server', version: server['@lumieducation/h5p-server'], decision: 'D-003' },
      { name: 'ltijs', version: server.ltijs, decision: 'D-005' },
    ],
    tagged,
    editor: {
      label: 'H5P editor',
      repository: plainRepository(shellValue(core, 'EDITOR_REPO')),
      commit: shellValue(core, 'EDITOR_COMMIT'),
      decision: 'D-022',
    },
    libraries: JSON.parse(read('tools/h5p-libraries/libraries.manifest.json')).libraries.map((library) => ({
      machineName: library.machineName,
      version: library.version,
      repository: plainRepository(library.repository),
      ref: library.ref,
      commit: library.commit,
    })),
  };
}
