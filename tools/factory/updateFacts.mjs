/**
 * updateFacts — the weekly facts' section «Updates waiting» (D-215): one fact per class of update (tools only, code
 * that runs, build steps and images) with the count and the names of the candidates, and one fact with Dependabot's
 * open pull requests.
 *
 * Why: the owner sees each week what the monthly update would take, from the same code as `npm run deps:sort`
 *      (tools/dependency-update/sortGather.mjs), next to what Dependabot has proposed.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - Every fact is in the section `updates`, which never makes the run fail (./weeklyFacts.mjs `decisionsDue`).
 *   - The npm pins and the actions are sorted here with the same sources as `npm run deps:sort`: the registry, git's
 *     tags, GitHub's release dates and this repository's open pull requests, which are asked for at most once and
 *     serve both the actions' evidence and the Dependabot fact.
 *   - A package the registry did not answer for is named in its class's fact; any other source not read (git, a
 *     GitHub release date, the pull requests) is named in the fact for build steps. A rule file, manifest or lock
 *     file that cannot be read becomes one fact to watch, never a crash and never «nothing waits».
 *   - SECURITY: a pull request counts only when GitHub names its author `dependabot[bot]`; its title is cut to one
 *     line of at most 120 characters, with control and format characters removed, so a title cannot add lines or
 *     sections to the report.
 *   - When GitHub cannot be read, the Dependabot fact says «could not be read this week». GitHub answers with the
 *     first 30 open pull requests only, so when 30 or more came back the fact says that some may be missing.
 * Collaborators: tools/dependency-update/sortGather.mjs, tools/dependency-update/updateClass.mjs, ./weeklyFacts.mjs,
 *                ./weeklyCli.mjs (`openPulls`), ./factsReport.mjs.
 * Tests: tools/factory/test/updateFacts.test.mjs, tools/factory/test/weeklyReport.test.mjs
 */
import { gatherUpdates } from '../dependency-update/sortGather.mjs';
import { CLASS_HEADINGS, pinClass, runningPackages } from '../dependency-update/updateClass.mjs';

/** The longest pull request title the report prints. */
export const TITLE_LENGTH = 120;

const BOT = 'dependabot[bot]';
/** How many open pull requests GitHub lists in one answer. */
const PAGE = 30;
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const fact = (topic, text, section = 'updates') => ({ section, topic, text });

/**
 * A text as one short line: line breaks become spaces, control and format characters go, and the end is cut.
 * @param {unknown} text - The text, as an outside source gave it.
 * @param {number} [limit] - The most characters kept.
 * @returns {string} The line.
 */
export function oneLine(text, limit = TITLE_LENGTH) {
  const flat = String(text ?? '')
    .replace(/[\n\r\t\v\f\u0085\u2028\u2029]+/gu, ' ')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
  const characters = Array.from(flat);
  return characters.length > limit ? `${characters.slice(0, limit - 1).join('')}…` : flat;
}

/**
 * The fact with Dependabot's open pull requests.
 * @param {unknown} pulls - GitHub's list of open pull requests, or none when it could not be read.
 * @returns {{ section: string, topic: string, text: string }} The fact.
 */
export function dependabotFact(pulls) {
  if (!Array.isArray(pulls)) return fact('Dependabot', 'The open pull requests could not be read this week.');
  const own = pulls.filter((pull) => pull?.user?.login === BOT && Number.isInteger(pull?.number));
  const listed = own.map((pull) => `#${pull.number} «${oneLine(pull.title)}»`).join(', ');
  const verb = own.length === 1 ? 'is' : 'are';
  const text =
    own.length === 0
      ? 'No pull request from Dependabot is open.'
      : `${plural(own.length, 'pull request', 'pull requests')} ${verb} open: ${listed}.`;
  const cut =
    pulls.length >= PAGE
      ? ` Only the first ${PAGE} open pull requests were read, so some of Dependabot’s may be missing.`
      : '';
  return fact('Dependabot', `${text}${cut}`);
}

/** How one candidate is named: its step and its age, or the pull request that showed it old enough. */
const named = (each) =>
  `${each.name} ${each.from} → ${each.to} (` +
  (each.dependabotPull
    ? `Dependabot's pull request #${each.dependabotPull} proposes it)`
    : `${each.ageDays} days old)`);

/** The text of one class's fact. */
function classText(kind, candidates, unread) {
  const waits =
    candidates.length === 0
      ? 'No update waits.'
      : `${plural(candidates.length, 'update waits', 'updates wait')}: ${candidates.map(named).join(', ')}.`;
  if (unread.length === 0) return waits;
  const what = kind === 'build' ? ['source', 'sources'] : ['package', 'packages'];
  return `${waits} ${plural(unread.length, ...what)} could not be read this week: ${unread.join(', ')}.`;
}

/** Asks a source once and keeps the answer, or the failure. */
const once = (ask) => {
  let answer;
  return () => {
    answer ??= Promise.resolve().then(() => ask());
    return answer;
  };
};

/**
 * The section «Updates waiting».
 * @param {{ root: URL, today: string, sources: { npmTimes: (name: string) => Promise<object>,
 *   gitTagCommits: (address: string) => Promise<Map<string, string>>,
 *   releaseTime: (repository: string, tag: string) => Promise<string | undefined>,
 *   openPulls: () => Promise<unknown> } }} context - The repository's root, today (`YYYY-MM-DD`), the registry,
 *   git's tags, an action's release date and GitHub's list of the repository's open pull requests
 *   (tools/dependency-update/updateSources.mjs `realSources`).
 * @returns {Promise<{ section: string, topic: string, text: string }[]>} One fact per class, then Dependabot's.
 */
export async function updateFacts({ root, today, sources }) {
  const openPulls = once(sources.openPulls);
  let facts;
  try {
    const { npmTimes, gitTagCommits, releaseTime } = sources;
    const document = await gatherUpdates({
      root,
      today,
      sources: { npmTimes, gitTagCommits, releaseTime, openPulls },
    });
    const running = runningPackages(root);
    const npm = document.unread.filter((entry) => entry.startsWith('npm: '));
    const others = document.unread.filter((entry) => !entry.startsWith('npm: '));
    const names = npm.map((entry) => entry.slice('npm: '.length));
    facts = Object.entries(CLASS_HEADINGS).map(([kind, heading]) =>
      fact(
        heading,
        classText(
          kind,
          document.candidates.filter((candidate) => candidate.class === kind),
          kind === 'build'
            ? others
            : names.filter((name) => pinClass({ name, kind: 'npm' }, running) === kind),
        ),
      ),
    );
  } catch (error) {
    facts = [fact('Updates waiting', `The pins could not be sorted: ${oneLine(error?.message)}.`, 'watch')];
  }
  let pulls;
  try {
    pulls = await openPulls();
  } catch {
    pulls = undefined;
  }
  return [...facts, dependabotFact(pulls)];
}
