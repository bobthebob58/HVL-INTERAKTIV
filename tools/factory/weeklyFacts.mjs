/**
 * weeklyFacts — gathers the week's facts from the repository and the sources (D-185): the advisory exceptions, the
 * operations calendar, `main`'s rules, newer releases than the pins, whether upstream still holds the pins (D-188)
 * and the upstream drafts.
 *
 * Why: NFR-009's weekly report opens with what needs a decision. The facts are gathered by fixed code, so the AI's
 *      weekly run starts from the same list a person can rerun, and the list is tested.
 * Spec: NFR-009
 * Invariants:
 *   - A source that fails is caught and reads as «not read» (to watch); it never ends the run.
 *   - At most eight sources are asked at once: the packages, the tags, the heads and the pinned commits are read one
 *     kind after another, each kind eight at a time.
 *   - Each repository's tags are asked for once, and serve both the newer releases and the proof of the pins.
 *   - Reads files under the repository's root only; writes nothing.
 * Collaborators: ./exceptionDates.mjs, ./operationsCalendar.mjs, ./mainRules.mjs, ./upstreamPins.mjs,
 *   ./upstreamReleases.mjs, ./pinnedCommits.mjs, ./upstreamDrafts.mjs, ./weeklyCli.mjs; ./monthlyRun.mjs uses `readAll`
 *   (D-187).
 * Tests: tools/factory/test/weeklyReport.test.mjs, tools/factory/test/monthlyReport.test.mjs
 */
import { readFileSync } from 'node:fs';
import { exceptionFacts } from './exceptionDates.mjs';
import { rulesFacts } from './mainRules.mjs';
import { calendarFacts, calendarRows } from './operationsCalendar.mjs';
import { commitKey, pinFacts, pinsToProve } from './pinnedCommits.mjs';
import { draftFacts } from './upstreamDrafts.mjs';
import { readPins } from './upstreamPins.mjs';
import { upstreamFacts } from './upstreamReleases.mjs';

const AT_ONCE = 8;

/** Calls `fn` for each item, at most `limit` at a time, and returns the results in order. */
async function inTurns(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/** The answer of a source, or none when it failed. */
const attempt = async (call) => {
  try {
    return await call();
  } catch {
    return undefined;
  }
};

/**
 * Reads every key's answer into a map, at most eight at a time, leaving out the ones that could not be read.
 * @param {string[]} keys - The keys to ask about; each is asked once.
 * @param {(key: string) => Promise<unknown>} read - Asks one source about one key.
 * @returns {Promise<Map<string, unknown>>} The answers by key.
 */
export async function readAll(keys, read) {
  const unique = [...new Set(keys)];
  const answers = await inTurns(unique, AT_ONCE, (key) => attempt(() => read(key)));
  return new Map(unique.flatMap((key, i) => (answers[i] === undefined ? [] : [[key, answers[i]]])));
}

/**
 * Gathers the week's facts.
 * @param {{ root: URL, today: string, sources: { npmLatest: Function, gitTagCommits: Function, gitHead: Function,
 *   commitExists: Function, mainRules: Function } }} context - The repository's root, today (`YYYY-MM-DD`) and where
 *   to look.
 * @returns {Promise<{ section: string, topic: string, text: string }[]>} The facts, by topic.
 */
export async function collectWeeklyFacts({ root, today, sources }) {
  const read = (path) => readFileSync(new URL(path, root), 'utf8');
  const pins = readPins(root);
  const tagged = [
    ...pins.tagged.map((pin) => pin.repository),
    ...pins.libraries
      .filter((library) => library.ref.startsWith('refs/tags/'))
      .map((library) => library.repository),
  ];
  const headed = [
    ...(pins.editor ? [pins.editor.repository] : []),
    ...pins.libraries
      .filter((library) => !library.ref.startsWith('refs/tags/'))
      .map((library) => library.repository),
  ];
  const npm = await readAll(
    pins.npm.map((pin) => pin.name),
    sources.npmLatest,
  );
  const tagCommits = await readAll(tagged, sources.gitTagCommits);
  const tags = new Map([...tagCommits].map(([repository, commits]) => [repository, [...commits.keys()]]));
  const heads = await readAll(headed, sources.gitHead);
  const byCommit = new Map(pinsToProve(pins).byCommit.map((pin) => [commitKey(pin), pin]));
  const commits = await readAll([...byCommit.keys()], (key) =>
    sources.commitExists(byCommit.get(key).repository, byCommit.get(key).commit),
  );
  const rules = await attempt(() => sources.mainRules());
  return [
    ...exceptionFacts(JSON.parse(read('tools/dependency-check/audit-exceptions.json')), today),
    ...calendarFacts(calendarRows(read('docs/ops/runbook.md')), today),
    ...rulesFacts(rules),
    ...upstreamFacts(pins, { npm, tags, heads }),
    ...pinFacts(pins, { tagCommits, commits }),
    ...draftFacts(read('docs/upstream/README.md')),
  ];
}

/**
 * Whether a decision is due, which makes the run fail.
 * @param {{ section: string }[]} facts - The facts.
 * @returns {boolean} True when «Needs a decision» has an entry.
 */
export const decisionsDue = (facts) => facts.some((fact) => fact.section === 'decide');
