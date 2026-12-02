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
 *     pinned at several versions counts once, by its newest pin, and only releases of its own major version count.
 *   - H5P Core's `moodle-` tags count as its releases.
 *   - A pin that could not be read (./upstreamPins.mjs) is to watch, with its file.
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
/** A list in prose with «and»: «a», «a and b», «a, b and c». */
const both = (items) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
/** At most ten items, then «and N more». */
const firstTen = (items) =>
  items.slice(0, NAMED).join(', ') + (items.length > NAMED ? `, and ${items.length - NAMED} more` : '');
const fact = (section, text) => ({ section, topic: TOPIC, text });
const recheck = (decision) => `recheck the local fixes of ${decision}`;

/** The npm packages and the tagged pins: one line per newer release, one line for the current ones. */
function releaseFacts(pins, latest, unreadable) {
  const watch = [];
  const current = [];
  const compare = (label, version, decision, available, source, options) => {
    if (available === undefined) return unreadable.push(source);
    const [newest] = newerVersions(version, available, options);
    if (newest)
      watch.push(fact('watch', `${label} ${newest} is out (we pin ${version}): ${recheck(decision)}.`));
    else current.push(`${label} (${version})`);
  };
  for (const pin of pins.npm) {
    const version = latest.npm.get(pin.name);
    compare(pin.name, pin.version, pin.decision, version === undefined ? undefined : [version], pin.name);
  }
  for (const pin of pins.tagged) {
    const options = { prefixes: pin.tagPrefixes };
    compare(pin.label, pin.version, pin.decision, latest.tags.get(pin.repository), pin.repository, options);
  }
  const fine = current.length > 0 ? [fact('fine', `No newer release of ${either(current)}.`)] : [];
  return { watch, fine };
}

/** The editor, pinned to a commit of its default branch. */
function editorFacts(editor, latest, unreadable) {
  if (!editor) return [];
  const head = latest.heads.get(editor.repository);
  const short = editor.commit.slice(0, 8);
  if (head === undefined) {
    unreadable.push(editor.repository);
    return [];
  }
  if (head === editor.commit) {
    return [fact('fine', `The ${editor.label}’s default branch is still at the pinned commit ${short}.`)];
  }
  const moved = `The ${editor.label}’s default branch has moved past the pinned commit ${short}`;
  return [fact('watch', `${moved}: ${recheck(editor.decision)}.`)];
}

/** The H5P libraries, each by its newest pin, within its major version. */
function libraryFacts(pins, latest, unreadable) {
  const newer = [];
  let read = 0;
  const libraries = newestPins(pins.libraries);
  for (const library of libraries) {
    const name = `${library.machineName} ${library.version}`;
    const tagged = library.ref.startsWith('refs/tags/');
    const answer = tagged ? latest.tags.get(library.repository) : latest.heads.get(library.repository);
    if (answer === undefined) {
      unreadable.push(library.repository);
      continue;
    }
    read += 1;
    if (tagged) {
      const [newest] = newerVersions(library.ref.slice('refs/tags/'.length), answer, { sameMajor: true });
      if (newest) newer.push(`${name} → ${newest}`);
    } else if (answer !== library.commit) newer.push(`${name} → newer commits`);
  }
  if (newer.length > 0) {
    const count = `${newer.length} of ${libraries.length} H5P libraries have a newer release`;
    return [fact('watch', `${count} (D-078): ${firstTen(newer)}.`)];
  }
  return read > 0 ? [fact('fine', `No newer release of the ${read} H5P libraries.`)] : [];
}

/**
 * Compares the pins with the releases.
 * @param {ReturnType<import('./upstreamPins.mjs').readPins>} pins - The pins.
 * @param {{ npm: Map<string, string>, tags: Map<string, string[]>, heads: Map<string, string> }} latest - What was
 *   read: each package's newest version, each repository's tags and each repository's head commit. A missing key means
 *   it could not be read.
 * @returns {{ section: string, topic: string, text: string }[]} The facts, those to watch first.
 */
export function upstreamFacts(pins, latest) {
  const unreadable = [];
  const releases = releaseFacts(pins, latest, unreadable);
  const editor = editorFacts(pins.editor, latest, unreadable);
  const libraries = libraryFacts(pins, latest, unreadable);
  const facts = [...releases.watch, ...editor, ...libraries];
  const sources = [...new Set(unreadable)];
  if (sources.length > 0) {
    const noun = sources.length === 1 ? 'source' : 'sources';
    facts.push(
      fact(
        'watch',
        `The releases of ${sources.length} ${noun} could not be read this week: ${firstTen(sources)}.`,
      ),
    );
  }
  const pinsUnread = (pins.unreadable ?? []).map((pin) => `${pin.label} (${pin.file})`);
  if (pinsUnread.length > 0) {
    const [noun, pronoun] = pinsUnread.length === 1 ? ['pin', 'its'] : ['pins', 'their'];
    const text = `The ${noun} of ${both(pinsUnread)} could not be read; ${pronoun} releases were not compared.`;
    facts.push(fact('watch', text));
  }
  return [
    ...facts.filter((item) => item.section === 'watch'),
    ...releases.fine,
    ...facts.filter((item) => item.section === 'fine'),
  ];
}
