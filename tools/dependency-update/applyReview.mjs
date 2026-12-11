/**
 * applyReview — the reviewer's lists after the apply command has refreshed the lock file (D-215): the other lock-file
 * entries the update changed with their age, the published files that differ for a package the service runs, and
 * our files that import each package.
 *
 * Why: Dependabot's wait covers the named package only, so every other entry that changed is named with its age
 *      (D-163); and whether any file the service runs changed decides how much checking the update gets (D-147).
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - Left out of «other entries» is only what was asked for: an entry of a requested name at the requested
 *     version. Every other changed, added or removed entry is listed, nested copies of a requested name included.
 *   - A package runs in the service when the lock file keeps any copy of it (an entry whose path ends in
 *     `node_modules/<name>`) in a production install (keptByProductionInstall), the rule the sorter uses. Only then
 *     are its published files listed; otherwise a line says why not.
 *   - When `npm diff` fails, the lines say to count the update as changing code the service runs; the command's
 *     exit code stays what its other steps give.
 * Collaborators: ./lockChanges.mjs, ./publishedFiles.mjs, ./packageUsers.mjs, ./applyReport.mjs, ./updateRules.mjs,
 *   tools/dependency-check/lockFileProduction.mjs, tools/factory/weeklyFacts.mjs (readAll), ./applyCli.mjs.
 * Tests: tools/dependency-update/test/applyReview.test.mjs, tools/dependency-update/test/applyCli.test.mjs
 */
import { keptByProductionInstall } from '../dependency-check/lockFileProduction.mjs';
import { readAll } from '../factory/weeklyFacts.mjs';
import { lockChangeLines, publishedFileLines, userLines } from './applyReport.mjs';
import { lockChanges } from './lockChanges.mjs';
import { packageUsers } from './packageUsers.mjs';
import { publishedFileChanges, splitPublishedFiles } from './publishedFiles.mjs';
import { ageInDays } from './updateRules.mjs';

/**
 * Whether a production install keeps any copy of a package, by the lock file.
 * @param {{ packages?: Record<string, object> }} lock - The lock file.
 * @param {string} name - The package's name.
 * @returns {boolean} True when an entry whose path ends in `node_modules/<name>` is kept by a production install.
 */
export const runsInService = (lock, name) =>
  Object.entries(lock.packages ?? {}).some(
    ([path, entry]) =>
      (path === `node_modules/${name}` || path.endsWith(`/node_modules/${name}`)) &&
      keptByProductionInstall(entry),
  );

/** The published-file lines of one package step, or the sentence that says they could not be listed. */
const fileLines = (name, from, to, run) =>
  publishedFileChanges(name, from, to, { run }).then(
    (list) => publishedFileLines(name, from, to, splitPublishedFiles(list)),
    () => [
      `The changed files of ${name} could not be listed. Count the update as changing code the service runs.`,
    ],
  );

/**
 * The reviewer's lists for the packages an update changed.
 * @param {{ name: string, from: string[], to: string }[]} packages - The package updates.
 * @param {{ before: object, after: object, root: string, today: string, rules: { minimumAgeDays: number },
 *   sources: { npmTimes: Function }, runOutput: (program: string, args: string[]) => Promise<string> }} context -
 *   The lock file before and after, the repository's root, today, the rules, the registry and how to run npm.
 * @returns {Promise<string[]>} The lines.
 */
export async function reviewLines(packages, { before, after, root, today, rules, sources, runOutput }) {
  const asked = new Set(packages.map((update) => `${update.name}@${update.to}`));
  const changes = lockChanges(before, after).filter((change) => !asked.has(`${change.name}@${change.to}`));
  const times = await readAll(
    changes.filter((change) => change.to).map((change) => change.name),
    (name) => sources.npmTimes(name),
  );
  const ages = new Map(
    changes.map(({ name, to }) => [`${name}@${to}`, ageInDays(times.get(name)?.time?.[to], today)]),
  );
  const lines = lockChangeLines(changes, ages, rules.minimumAgeDays);
  for (const { name, from, to } of packages) {
    if (!runsInService(after, name))
      lines.push(`${name} is not kept by a production install, so its published files are not listed.`);
    else for (const version of from) lines.push(...(await fileLines(name, version, to, runOutput)));
    lines.push(...userLines(name, packageUsers(root, name)));
  }
  return lines;
}
