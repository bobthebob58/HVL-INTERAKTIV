/**
 * upstreamReleases — newer releases than the code's pins, in the weekly facts (D-185), each with the decision whose
 * local fixes it would need rechecked.
 *
 * Why: the code carries local fixes for gaps in H5P, Lumi's server and ltijs (D-003, D-005, D-022, D-078). A newer
 *      release may make a fix unneeded or break it, and nobody watched for one; NFR-009's weekly list does.
 * Spec: NFR-009
 * Invariants:
 *   - A newer release is to watch, never a decision by itself: taking it is a step of its own.
 *   - A library pinned to a commit of its default branch (`HEAD`) counts as newer when that branch has moved; a library
 *     pinned at several versions counts once, by its newest pin.
 *   - At most ten libraries and ten unreadable sources are named; the facts file the run keeps has the full lists.
 *   - A source that could not be read is to watch, so silence never reads as «nothing new».
 *   - Pure: the releases are fetched elsewhere (./weeklyFacts.mjs) and passed in.
 * Collaborators: ./upstreamPins.mjs, ./weeklyFacts.mjs.
 * Tests: tools/factory/test/upstreamReleases.test.mjs
 */
import { newerVersions, newestPins } from './upstreamPins.mjs';

const TOPIC = 'Newer releases';
const NAMED = 10;

/** A list in prose: «a», «a or b», «a, b or c». */
const either = (items) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} or ${items.at(-1)}`;
/** At most ten items, then «and N more». */
const firstTen = (items) =>
  items.slice(0, NAMED).join(', ') + (items.length > NAMED ? `, and ${items.length - NAMED} more` : '');
const fact = (section, text) => ({ section, topic: TOPIC, text });

/**
 * Compares the pins with the releases.
 * @param {ReturnType<import('./upstreamPins.mjs').readPins>} pins - The pins.
 * @param {{ npm: Map<string, string>, tags: Map<string, string[]>, heads: Map<string, string> }} latest - What was
 *   read: each package's newest version, each repository's tags and each repository's head commit. A missing key means
 *   it could not be read.
 * @returns {{ section: string, topic: string, text: string }[]} The facts.
 */
export function upstreamFacts(pins, latest) {
  const watch = [];
  const fine = [];
  const current = [];
  const unreadable = [];
  const compare = (label, version, decision, available, source) => {
    if (available === undefined) unreadable.push(source);
    else if (newerVersions(version, available).length > 0) {
      const [newest] = newerVersions(version, available);
      watch.push(
        fact(
          'watch',
          `${label} ${newest} is out (we pin ${version}): recheck the local fixes of ${decision}.`,
        ),
      );
    } else current.push(`${label} (${version})`);
  };
  for (const pin of pins.npm) {
    const version = latest.npm.get(pin.name);
    compare(pin.name, pin.version, pin.decision, version === undefined ? undefined : [version], pin.name);
  }
  for (const pin of pins.tagged)
    compare(pin.label, pin.version, pin.decision, latest.tags.get(pin.repository), pin.repository);
  if (current.length > 0) fine.push(fact('fine', `No newer release of ${either(current)}.`));

  const { editor } = pins;
  const head = latest.heads.get(editor.repository);
  const short = editor.commit.slice(0, 8);
  if (head === undefined) unreadable.push(editor.repository);
  else if (head !== editor.commit) {
    watch.push(
      fact(
        'watch',
        `The ${editor.label}’s default branch has moved past the pinned commit ${short}: recheck the local fixes of ${editor.decision}.`,
      ),
    );
  } else
    fine.push(fact('fine', `The ${editor.label}’s default branch is still at the pinned commit ${short}.`));

  const newer = [];
  let read = 0;
  const libraries = newestPins(pins.libraries);
  for (const library of libraries) {
    const name = `${library.machineName} ${library.version}`;
    if (library.ref.startsWith('refs/tags/')) {
      const tags = latest.tags.get(library.repository);
      if (tags === undefined) unreadable.push(library.repository);
      else {
        read += 1;
        const [newest] = newerVersions(library.ref.slice('refs/tags/'.length), tags);
        if (newest) newer.push(`${name} → ${newest}`);
      }
    } else {
      const libraryHead = latest.heads.get(library.repository);
      if (libraryHead === undefined) unreadable.push(library.repository);
      else {
        read += 1;
        if (libraryHead !== library.commit) newer.push(`${name} → newer commits`);
      }
    }
  }
  if (newer.length > 0) {
    const count = `${newer.length} of ${libraries.length} content-type libraries have a newer release`;
    watch.push(fact('watch', `${count} (D-078): ${firstTen(newer)}.`));
  } else if (read > 0) fine.push(fact('fine', `No newer release of the ${read} content-type libraries.`));

  const sources = [...new Set(unreadable)];
  if (sources.length > 0) {
    const noun = sources.length === 1 ? 'source' : 'sources';
    watch.push(
      fact(
        'watch',
        `The releases of ${sources.length} ${noun} could not be read this week: ${firstTen(sources)}.`,
      ),
    );
  }
  return [...watch, ...fine];
}
