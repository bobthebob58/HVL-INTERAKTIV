/**
 * upstreamPins — what the code pins from the projects it builds on, read from the repository's own files (D-185), and
 * which released versions are newer.
 *
 * Why: NFR-009's weekly list compares each pin with the newest release. The pins already live in the files that use
 *      them (the server's package.json, the core fetch script, the library manifest, the facts workflow); reading them
 *      there means the list can never disagree with what is built.
 * Spec: NFR-009
 * Invariants:
 *   - `@lumieducation/h5p-server` (D-003) and `ltijs` (D-005) from apps/server/package.json; H5P Core's tag with its
 *     commit, and the editor's commit (D-022), from tools/h5p-core/fetchCoreClients.sh; the H5P libraries (D-078) from
 *     tools/h5p-libraries/libraries.manifest.json; the Scorecard image's version (D-185) from the comment beside its
 *     digest in .github/workflows/factory.yml.
 *   - A pin that cannot be read is listed in `unreadable` with its file, never dropped and never a crash.
 *   - Repository addresses lose a trailing `.git`, so one repository has one address.
 *   - Only release versions count (`1.2.3` or `v1.2.3`); a tag such as `wp-1.9.0` or `1.3.0-beta.1` is not one. H5P
 *     Core's tags for Moodle (`moodle-1.28.2`) count for Core too, although such a tag may change no file a browser
 *     loads (D-219): a reader of the weekly facts checks what it changes.
 *   - A library is compared within its pinned major version, since H5P names a library by major and minor version and
 *     a stray tag of another major (H5P.Collage's `1.3.17` beside its 0.3 line) is no release of it; a library pinned
 *     at several versions is asked about by its newest pin (`newestPins`).
 * Collaborators: ./upstreamReleases.mjs, ./pinnedCommits.mjs, ./weeklyFacts.mjs.
 * Tests: tools/factory/test/upstreamPins.test.mjs, tools/factory/test/upstreamReleases.test.mjs
 */
import { readFileSync } from 'node:fs';

const RELEASE = /^v?(\d+(?:\.\d+)*)$/;
const CORE_FILE = 'tools/h5p-core/fetchCoreClients.sh';
const WORKFLOW_FILE = '.github/workflows/factory.yml';
const SCORECARD = / docker:\/\/ghcr\.io\/ossf\/scorecard-action@sha256:[0-9a-f]{64} # (v\d+\.\d+\.\d+)$/m;

/** The address of a repository without a trailing `.git`. */
export const plainRepository = (address) => address.replace(/\.git$/, '');

/** The numbers of a release version after one of the prefixes, or none for any other tag. */
const numbers = (tag, prefixes = []) => {
  const prefix = prefixes.find((candidate) => tag.startsWith(candidate)) ?? '';
  return RELEASE.exec(tag.slice(prefix.length))?.[1].split('.').map(Number);
};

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
 * @param {{ prefixes?: string[], sameMajor?: boolean }} [options] - Tag prefixes that also name a release, and
 *   whether only the pin's own major version counts.
 * @returns {string[]} The newer release versions, as written.
 */
export function newerVersions(pinned, tags, { prefixes = [], sameMajor = false } = {}) {
  const base = numbers(pinned);
  if (!base) return [];
  const candidates = tags
    .map((tag) => ({ tag, version: numbers(tag, prefixes) }))
    .filter(({ version }) => version && compareNumbers(version, base) > 0)
    .filter(({ version }) => !sameMajor || version[0] === base[0]);
  return candidates.sort((a, b) => compareNumbers(b.version, a.version)).map(({ tag }) => tag);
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
 * @returns {{ npm: object[], tagged: object[], editor: object | undefined, libraries: object[],
 *   unreadable: { label: string, file: string }[] }} The pins, each with the decision whose local fixes a newer release
 *   would need rechecked, and the pins that could not be read.
 */
export function readPins(root) {
  const read = (path) => readFileSync(new URL(path, root), 'utf8');
  const server = JSON.parse(read('apps/server/package.json')).dependencies;
  const core = read(CORE_FILE);
  const unreadable = [];
  const tagged = [];
  const coreRepository = shellValue(core, 'CORE_REPO');
  const coreTag = shellValue(core, 'CORE_TAG');
  if (coreRepository && coreTag) {
    const repository = plainRepository(coreRepository);
    tagged.push({
      label: 'H5P Core',
      repository,
      version: coreTag,
      // WHY: the commit the tag must still point at, which the weekly facts prove (D-188).
      commit: shellValue(core, 'CORE_COMMIT'),
      decision: 'D-022',
      tagPrefixes: ['moodle-'],
    });
  } else unreadable.push({ label: 'H5P Core', file: CORE_FILE });
  const scorecard = SCORECARD.exec(read(WORKFLOW_FILE))?.[1];
  if (scorecard) {
    const repository = 'https://github.com/ossf/scorecard-action';
    tagged.push({
      label: 'OpenSSF Scorecard',
      repository,
      version: scorecard,
      decision: 'D-185',
      tagPrefixes: [],
    });
  } else unreadable.push({ label: 'OpenSSF Scorecard', file: WORKFLOW_FILE });
  const editorRepository = shellValue(core, 'EDITOR_REPO');
  const editorCommit = shellValue(core, 'EDITOR_COMMIT');
  const editor =
    editorRepository && editorCommit
      ? {
          label: 'H5P editor',
          repository: plainRepository(editorRepository),
          commit: editorCommit,
          decision: 'D-022',
        }
      : undefined;
  if (!editor) unreadable.push({ label: 'H5P editor', file: CORE_FILE });
  const npm = [
    { name: '@lumieducation/h5p-server', version: server['@lumieducation/h5p-server'], decision: 'D-003' },
    { name: 'ltijs', version: server.ltijs, decision: 'D-005' },
  ];
  for (const pin of npm.filter((item) => !item.version))
    unreadable.push({ label: pin.name, file: 'apps/server/package.json' });
  const libraries = JSON.parse(read('tools/h5p-libraries/libraries.manifest.json')).libraries.map(
    (library) => ({
      machineName: library.machineName,
      version: library.version,
      repository: plainRepository(library.repository),
      ref: library.ref,
      commit: library.commit,
    }),
  );
  return { npm: npm.filter((item) => item.version), tagged, editor, libraries, unreadable };
}
