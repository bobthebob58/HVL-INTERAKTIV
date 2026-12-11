/**
 * readAll — asks one source about many keys, at most eight at a time, and keeps the answers it got (D-185).
 *
 * Why: the weekly facts, the monthly report and the monthly update's sorter and apply command each ask the npm
 *      registry, git and GitHub about dozens of names. Asking them all at once would look like a flood to those
 *      services; asking one at a time would make a run take minutes. One small file holds the limit for all of them,
 *      and keeps the files that use it free of an import cycle.
 * Spec: NFR-009
 * Invariants:
 *   - At most eight questions are open at once; each key is asked once; the answers keep the keys' order.
 *   - A question that fails, or answers nothing, is left out of the answers; it never ends the run. The caller
 *     names what is missing as «not read».
 * Collaborators: ./weeklyFacts.mjs (re-exports it), ./monthlyRun.mjs, tools/dependency-update/sortGather.mjs,
 *   tools/dependency-update/applyCli.mjs.
 * Tests: tools/factory/test/weeklyReport.test.mjs («at most eight sources are asked at once»).
 */

/** How many questions may be open at once. */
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
