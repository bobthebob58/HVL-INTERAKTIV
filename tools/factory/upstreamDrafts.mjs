/**
 * upstreamDrafts — the reports owed to the projects we build on, in the weekly facts (D-185): how many drafts in
 * docs/upstream/README.md are not filed yet.
 *
 * Why: the drafts are filed by the owner, never by an agent (D-112), and a draft that waits is a fix that does not
 *      reach H5P or Lumi. NFR-009's weekly list keeps the count in front of the owner.
 * Spec: NFR-009
 * Invariants:
 *   - No draft row at all is to watch (the table has changed), never «fine».
 *   - A draft is a table row whose first cell links to a `.md` file; the private security drafts, which have no file
 *     here, are left out.
 *   - A draft is filed when its last cell starts with «Filed»; «Needs the owner's check» waits for the owner; any
 *     other status counts as ready.
 * Collaborators: docs/upstream/README.md, ./weeklyFacts.mjs.
 * Tests: tools/factory/test/upstreamDrafts.test.mjs
 */

const TOPIC = 'Upstream drafts';
const DRAFT_ROW = /^\| \[[^\]]+\]\([^)]+\.md\)/;

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/**
 * Counts the drafts by status.
 * @param {string} readme - The text of docs/upstream/README.md.
 * @returns {{ section: string, topic: string, text: string }[]} A «watch» line for drafts not filed, and a
 *   «fine» line for the filed ones.
 */
export function draftFacts(readme) {
  const statuses = readme
    .split('\n')
    .filter((line) => DRAFT_ROW.test(line))
    .map((line) =>
      line
        .replace(/\|\s*$/, '')
        .split('|')
        .at(-1)
        .trim(),
    );
  if (statuses.length === 0) {
    const text = 'No draft could be read in docs/upstream/README.md; has its table changed?';
    return [{ section: 'watch', topic: TOPIC, text }];
  }
  const filed = statuses.filter((status) => /^Filed\b/i.test(status)).length;
  const waiting = statuses.filter((status) => /^Needs the owner['’]s check/i.test(status)).length;
  const open = statuses.length - filed;
  const facts = [];
  if (open > 0) {
    facts.push({
      section: 'watch',
      topic: TOPIC,
      text:
        `${plural(open, 'upstream draft is', 'upstream drafts are')} not filed yet: ${open - waiting} ready, ` +
        `${waiting} waiting for your check (docs/upstream/README.md).`,
    });
  }
  if (filed > 0 || open === 0) {
    facts.push({
      section: 'fine',
      topic: TOPIC,
      text: `${plural(filed, 'upstream draft is', 'upstream drafts are')} filed.`,
    });
  }
  return facts;
}
