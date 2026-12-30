/**
 * libraryReleases — the H5P libraries' part of «Newer releases» in the weekly facts (D-185): which pins a newer
 * release would replace, which libraries have a newer minor version, and which are held back.
 *
 * Why: the resolver (`fetchLibraries.mjs --resolve`) replaces each pin with a newer release of the same
 *      `major.minor`, so the list compares every pin, and not only a library's newest one: H5P.CoursePresentation is
 *      pinned at 1.27 and 1.28, and a new 1.27 release reaches the activities that hold a 1.27 piece. A newer minor
 *      version is another matter: it is installed beside the old one and is a choice of its own.
 * Spec: NFR-009
 * Invariants:
 *   - Every pin is compared with the releases of its own `major.minor`; a pin on a default branch counts as newer
 *     when that branch has moved.
 *   - The list says what is out; it does not say what may be taken. It reads tag names, neither a release's age nor what
 *     its files hold. `fetchLibraries.mjs --resolve` reads both, and may pass over a release named here.
 *   - Within a pin's line, only a tag of three numbers is a release, as for the resolver: `1.5.57.1` is not one.
 *   - A newer minor version is looked for once per library, above its newest pin and within its major version, since
 *     a tag of another major is a stray one (H5P.Collage's `1.3.17` beside its 0.3 line). It is named as not confirmed.
 *   - The tags do not count for a library whose newest pin has none, because they are not its releases: the repository
 *     `h5p-row-column` began as a copy of H5P.Column's and carries that library's tags. A real release moves the
 *     default branch, which such a pin is compared with.
 *   - A held library (tools/h5p-libraries/held-libraries.json) is «fine» until a release newer than the one the hold
 *     was decided on comes out; then it is to watch. It is never among those to take, and the counts leave it out and
 *     say so, because «no newer release» would be untrue of it.
 *   - Every library is named: a list cut short would hide the one that matters.
 *   - Pure: the releases are fetched elsewhere (./weeklyFacts.mjs) and passed in.
 * Collaborators: ./upstreamPins.mjs, ./upstreamReleases.mjs, ./weeklyFacts.mjs,
 *   ../h5p-libraries/heldLibraries.mjs, ../h5p-libraries/chooseRelease.mjs (decides what is taken).
 * Tests: tools/factory/test/libraryReleases.test.mjs, tools/factory/test/upstreamReleases.test.mjs
 */
import { holdOn, versionLine } from '../h5p-libraries/heldLibraries.mjs';
import { newerVersions, newestPins } from './upstreamPins.mjs';

const TAG = 'refs/tags/';
const isTagged = (library) => library.ref.startsWith(TAG);
/** The line and patch of a tag with exactly three numbers; none for any other tag. */
const releaseOf = (tag) => versionLine(tag.replace(/^v/, ''));
const lineOf = (version) => version.replace(/^v/, '').split('.').slice(0, 2).join('.');
const fact = (section, text) => ({ section, topic: 'Newer releases', text });

/** The newest release of a newer minor version, for each library whose newest pin names a tag. */
function newerMinors(libraries, tags) {
  return newestPins(libraries)
    .filter(isTagged)
    .flatMap(({ machineName, version, repository }) => {
      const newer = newerVersions(version, tags.get(repository) ?? [], { sameMajor: true });
      const tag = newer.find((candidate) => lineOf(candidate) !== lineOf(version));
      return tag ? [`${machineName} ${version} → ${tag}`] : [];
    });
}

/** The releases of the pins' own lines: those to take, those held back, how many are not held, and of these read. */
function ownLines(pins, latest, unreadable) {
  const found = { take: [], held: [], again: [], free: 0, read: 0 };
  for (const library of pins.libraries) {
    const name = `${library.machineName} ${library.version}`;
    const hold = holdOn(pins.held ?? [], library.machineName, lineOf(library.version));
    if (!hold) found.free += 1;
    const answer = (isTagged(library) ? latest.tags : latest.heads).get(library.repository);
    if (answer === undefined) {
      unreadable.push(library.repository);
      continue;
    }
    if (!hold) found.read += 1;
    if (!isTagged(library)) {
      if (answer !== library.commit) (hold ? found.again : found.take).push(`${name} → newer commits`);
      continue;
    }
    const [newest] = newerVersions(library.version, answer).filter(
      (tag) => releaseOf(tag)?.line === lineOf(library.version),
    );
    if (!newest) continue;
    if (!hold) found.take.push(`${name} → ${newest}`);
    else if (releaseOf(newest).patch > versionLine(hold.readUpTo).patch)
      found.again.push(`${name} → ${newest} (held after ${hold.readUpTo}, ${hold.decision})`);
    else found.held.push(`${name} (${hold.decision})`);
  }
  return found;
}

/**
 * Compares the H5P libraries' pins with their releases.
 * @param {{ libraries: object[], held?: object[] }} pins - The pinned and the held libraries.
 * @param {{ tags: Map<string, string[]>, heads: Map<string, string> }} latest - Each repository's tags and head commit.
 * @param {string[]} unreadable - Gets the repositories that were not read.
 * @returns {{ section: string, topic: string, text: string }[]} The facts, those to watch first.
 */
export function libraryFacts(pins, latest, unreadable) {
  const own = ownLines(pins, latest, unreadable);
  const facts = [];
  const add = (section, items, text) => {
    if (items.length > 0) facts.push(fact(section, `${text}: ${items.join(', ')}.`));
  };
  add(
    'watch',
    own.take,
    `${own.take.length} of ${own.free} H5P library pins that are not held back have a newer release (D-078)`,
  );
  add('watch', own.again, 'A held H5P library has a newer release than the one its hold was decided on');
  add(
    'watch',
    newerMinors(pins.libraries, latest.tags),
    'A newer minor version may be out (read from the tag’s name, not confirmed)',
  );
  if (own.read > 0 && own.take.length === 0)
    facts.push(fact('fine', `No newer release for the ${own.read} H5P library pins that are not held back.`));
  add('fine', own.held, 'Held back on purpose (tools/h5p-libraries/held-libraries.json)');
  return facts;
}
