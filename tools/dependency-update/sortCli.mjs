/**
 * sortCli — `npm run deps:sort`: lists the updates the monthly update may take (D-215), by class: tools only, code
 * that runs, build steps and images; then the held packages, the releases too young to take, the new major versions
 * and the sources that did not answer. `--json` prints the same as one document the apply step can be fed from.
 *
 * Why: a person or the AI's scheduled run starts the monthly update from this list. It reads only, so it can be run
 *      at any time; the rules it follows are the committed ones (./updateRules.json).
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - Options: `--json`, `--today YYYY-MM-DD` (default: today in UTC). Anything else is refused with exit code 2.
 *   - Reads only: it changes no file and installs nothing. Exit code 0 when the list is printed, 1 when the rules,
 *     a manifest or the lock file cannot be read.
 *   - `--today` must be a day the calendar has (./updateRules.mjs `isDay`): `2026-02-30` is refused. SECURITY: a
 *     day later than the clock's day (UTC) is refused too, since it would make a young release look old.
 *   - SECURITY: the token (`GITHUB_TOKEN`, else `GH_TOKEN`) is handed to ./updateSources.mjs, which sends it to
 *     GitHub's API only; npm and git get none. This repository's name comes from `ownRepository`, for the list of
 *     its open pull requests.
 *   - A candidate that Dependabot's pull request showed old enough says so, with the number and the wait, instead of
 *     an age in days.
 *   - Every source is a parameter of `runSort`, so a test passes made-up ones; the real ones are used only when the
 *     file is run as a program.
 * Collaborators: ./sortGather.mjs, ./updateClass.mjs (`CLASS_HEADINGS`), ./updateRules.mjs (`isDay`),
 *                ./updateSources.mjs, package.json (`deps:sort`).
 * Tests: tools/dependency-update/test/sortCli.test.mjs
 */
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { gatherUpdates } from './sortGather.mjs';
import { CLASS_HEADINGS } from './updateClass.mjs';
import { isDay } from './updateRules.mjs';
import { ownRepository, realSources } from './updateSources.mjs';

/** A release's age in words: unknown, less than a day (also when out after midnight UTC), or whole days. */
function days(count) {
  if (count === null || count === undefined) return 'age not known';
  if (count < 1) return 'less than a day old';
  return count === 1 ? '1 day old' : `${count} days old`;
}

/** The releases too young to take, one line per package, in the order they came. */
function youngLines(tooYoung) {
  const byName = new Map();
  for (const each of tooYoung) {
    byName.set(each.name, [...(byName.get(each.name) ?? []), `${each.version} (${days(each.ageDays)})`]);
  }
  return [...byName].map(([name, versions]) => `  ${name}: ${versions.join(', ')}`);
}

/**
 * The sorter's document as text: one line per candidate, held package, too young package, major version and
 * source not read.
 * @param {{ today: string, minimumAgeDays: number, candidates: object[], held: object[], tooYoung: object[],
 *   majors: object[], unread: string[] }} document - What ./sortGather.mjs gathered.
 * @returns {string} The text, ending with a line break.
 */
export function renderSort(document) {
  const lines = [
    `Updates on ${document.today}: the newest release in each pin's major version (before 1.0, its minor version) that is at least ` +
      `${document.minimumAgeDays} days old.`,
  ];
  const block = (heading, entries) =>
    lines.push('', heading, ...(entries.length > 0 ? entries : ['  None.']));
  for (const [kind, heading] of Object.entries(CLASS_HEADINGS)) {
    const entries = document.candidates.filter((candidate) => candidate.class === kind);
    block(
      heading,
      entries.map(
        (each) =>
          `  ${each.name} ${each.from} → ${each.to}` +
          (each.dependabotPull
            ? ` (Dependabot's pull request #${each.dependabotPull} proposes it, after its ` +
              `${document.minimumAgeDays}-day wait)`
            : `, ${days(each.ageDays)}`),
      ),
    );
  }
  block(
    'Held',
    document.held.map(
      (each) =>
        `  ${each.name} ${each.from}: held by ${each.decision}. ${each.why}` +
        (each.newest ? ` Newest release: ${each.newest}.` : ''),
    ),
  );
  block('Too young', youngLines(document.tooYoung));
  block(
    'A new major version exists (information only)',
    document.majors.map((each) => `  ${each.name} ${each.version}`),
  );
  block(
    'Not read',
    document.unread.map((each) => `  ${each}`),
  );
  return `${lines.join('\n')}\n`;
}

/**
 * Runs the sorter once.
 * @param {string[]} args - The command line's arguments.
 * @param {{ root: URL, sources: object, write?: (text: string) => void, warn?: (text: string) => void,
 *   clock?: () => Date }} context - The repository's root, the sources (./updateSources.mjs `realSources`), where
 *   to print and the clock.
 * @returns {Promise<0 | 1 | 2>} The exit code.
 */
export async function runSort(
  args,
  {
    root,
    sources,
    write = (text) => process.stdout.write(text),
    warn = (text) => process.stderr.write(text),
    clock = () => new Date(),
  },
) {
  let values;
  try {
    ({ values } = parseArgs({ args, options: { json: { type: 'boolean' }, today: { type: 'string' } } }));
  } catch (error) {
    warn(`deps:sort: ${error.message}. The options are --json and --today YYYY-MM-DD.\n`);
    return 2;
  }
  const clockDay = clock().toISOString().slice(0, 10);
  const today = values.today ?? clockDay;
  if (!isDay(today)) {
    warn('deps:sort: --today must be a day written as YYYY-MM-DD.\n');
    return 2;
  }
  // SECURITY: a later day would make every release look older than it is.
  if (today > clockDay) {
    warn(`deps:sort: --today ${today} is later than today in UTC (${clockDay}), so it is refused.\n`);
    return 2;
  }
  try {
    const document = await gatherUpdates({ root, today, sources });
    write(values.json ? `${JSON.stringify(document, null, 2)}\n` : renderSort(document));
    return 0;
  } catch (error) {
    warn(`deps:sort: the list could not be made: ${error.message}\n`);
    return 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || undefined;
  const root = new URL('../../', import.meta.url);
  const repository = await ownRepository({ folder: fileURLToPath(root) });
  process.exitCode = await runSort(process.argv.slice(2), {
    root,
    sources: realSources({ token, repository }),
  });
}
