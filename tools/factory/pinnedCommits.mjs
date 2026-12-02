/**
 * pinnedCommits — proves the pins in the weekly facts (D-188): each pinned tag still exists upstream and points at
 * the pinned commit, and each pin by commit alone is still on GitHub.
 *
 * Why: GitHub's Monday runs restore the saved copies of the H5P libraries, so a tag that H5P deleted or moved stayed
 *      unseen until a build without them failed. The pins are 120 library versions, H5P Core and the editor
 *      (D-022, D-078); upstream can delete or re-point a tag, and NFR-009's weekly list must show it.
 * Spec: NFR-009
 * Invariants:
 *   - Every pinned library version is proven, not only each library's newest pin.
 *   - A pinned tag that is gone, a tag that points at another commit than the pin's, and a pinned commit GitHub no
 *     longer has each need a decision: the run fails.
 *   - A pin whose source was not read is to watch, so silence never reads as proof; the «fine» line counts only the
 *     pins that were proven.
 *   - A tagged pin that has no commit line (the Scorecard image, pinned by digest) is not compared here; one whose
 *     commit line could not be read (H5P Core's) counts as not read.
 *   - At most ten pins are named in a line; the facts file the run keeps has the same lines.
 *   - Pure: what upstream answered is read elsewhere (./weeklyFacts.mjs) and passed in.
 * Collaborators: ./upstreamPins.mjs (the pins), ./factorySources.mjs (`gitTagCommits`, `commitExists`),
 *   ./weeklyFacts.mjs.
 * Tests: tools/factory/test/pinnedCommits.test.mjs, tools/factory/test/weeklyReport.test.mjs
 */

const TOPIC = 'Pinned versions';
const NAMED = 10;
const TAG = 'refs/tags/';
const WHAT = 'pinned tags and commits of H5P Core, the editor and the H5P libraries';
const REBUILD = 'A build without the saved copies would fail: choose a new pin (D-078, D-188).';

/** At most ten items, then «and N more». */
const firstTen = (items) =>
  items.slice(0, NAMED).join(', ') + (items.length > NAMED ? `, and ${items.length - NAMED} more` : '');
const fact = (section, text) => ({ section, topic: TOPIC, text });

/**
 * The key a commit pin is asked about by.
 * @param {{ repository: string, commit: string }} pin - The pin.
 * @returns {string} The repository and the commit, with a space between.
 */
export const commitKey = (pin) => `${pin.repository} ${pin.commit}`;

/**
 * The pins to prove.
 * @param {ReturnType<import('./upstreamPins.mjs').readPins>} pins - The pins.
 * @returns {{ byTag: object[], byCommit: object[] }} Each with its label, repository and commit; a tag pin with its tag.
 */
export function pinsToProve(pins) {
  const libraries = pins.libraries.map((library) => ({
    ...library,
    label: `${library.machineName} ${library.version}`,
  }));
  return {
    byTag: [
      // WHY: a pin read with a commit line is proven or named as unread, never left out: H5P Core's commit that
      // could not be read (the key is there, its value is not) must not read as «all proven».
      ...pins.tagged
        .filter((pin) => 'commit' in pin)
        .map((pin) => ({ ...pin, label: `${pin.label} ${pin.version}`, tag: pin.version })),
      ...libraries
        .filter((library) => library.ref.startsWith(TAG))
        .map((library) => ({ ...library, tag: library.ref.slice(TAG.length) })),
    ],
    byCommit: [...(pins.editor ? [pins.editor] : []), ...libraries.filter((l) => !l.ref.startsWith(TAG))],
  };
}

/**
 * Compares the pins with what upstream answered.
 * @param {ReturnType<import('./upstreamPins.mjs').readPins>} pins - The pins.
 * @param {{ tagCommits: Map<string, Map<string, string>>, commits: Map<string, boolean> }} asked - Each repository's
 *   tags with the commit each points at, and whether GitHub has each commit pin (by `commitKey`). A missing key means
 *   it could not be read.
 * @returns {{ section: string, topic: string, text: string }[]} The facts: decisions first, then to watch, then fine.
 */
export function pinFacts(pins, { tagCommits, commits }) {
  const { byTag, byCommit } = pinsToProve(pins);
  const found = { gone: [], moved: [], commitGone: [], unread: [] };
  let proven = 0;
  for (const pin of byCommit) {
    const there = commits.get(commitKey(pin));
    if (there === undefined) found.unread.push(pin.label);
    else if (there) proven += 1;
    else found.commitGone.push(pin.label);
  }
  for (const pin of byTag) {
    const tags = tagCommits.get(pin.repository);
    if (tags === undefined || !pin.commit) found.unread.push(pin.label);
    else if (!tags.has(pin.tag)) found.gone.push(pin.label);
    else if (tags.get(pin.tag) !== pin.commit) found.moved.push(pin.label);
    else proven += 1;
  }
  const count = (items, one, many) => `${items.length} ${items.length === 1 ? one : many}`;
  const facts = [];
  if (found.gone.length > 0) {
    const gone = count(found.gone, 'pinned tag is', 'pinned tags are');
    facts.push(fact('decide', `${gone} gone upstream: ${firstTen(found.gone)}. ${REBUILD}`));
  }
  if (found.moved.length > 0) {
    const moved = count(found.moved, 'pinned tag now points', 'pinned tags now point');
    const why = 'Find out why before a build trusts it (D-078, D-188).';
    facts.push(fact('decide', `${moved} at another commit than the pin’s: ${firstTen(found.moved)}. ${why}`));
  }
  if (found.commitGone.length > 0) {
    const gone = count(found.commitGone, 'pinned commit is', 'pinned commits are');
    facts.push(fact('decide', `${gone} gone from GitHub: ${firstTen(found.commitGone)}. ${REBUILD}`));
  }
  if (found.unread.length > 0) {
    const unread = count(found.unread, 'pin', 'pins');
    const why = 'could not be proven this week, since their sources were not read';
    facts.push(fact('watch', `${unread} ${why}: ${firstTen(found.unread)}.`));
  }
  const all = proven === byTag.length + byCommit.length;
  if (proven > 0)
    facts.push(fact('fine', `${all ? 'All ' : ''}${proven} ${WHAT} are still upstream as pinned.`));
  return facts;
}
