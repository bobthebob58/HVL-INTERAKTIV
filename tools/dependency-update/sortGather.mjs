/**
 * sortGather — gathers the monthly update's candidates (D-215): reads the rules, the direct pins and the action pins,
 * asks the sources about each, and returns one document with the candidates by class, the held, the too young, the
 * new major versions and the sources that did not answer.
 *
 * Why: the sorter (`npm run deps:sort`) and the weekly facts' «Updates waiting» list the same candidates; gathering
 *      them in one place keeps the two from disagreeing.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - Every source is passed in; a source that fails is named in `unread`, never dropped and never read as «no
 *     update». At most eight sources are asked at once (tools/factory/readAll.mjs).
 *   - The actions are read only when both `gitTagCommits` and `releaseTime` are given. For each action, the release
 *     dates of the newer tags in its line are asked for newest first, and no further once one is old enough.
 *   - SECURITY: an action's release is old enough by GitHub's release date, or, only when that date could not be
 *     read, by Dependabot's open pull request for exactly that version (./dependabotProposal.mjs). `openPulls` is
 *     asked at most once, and only when a date could not be read; when it fails, «GitHub pull requests» is unread.
 *     A date that was read always wins. For a package the registry's date is the only evidence.
 *   - A version whose two tag spellings name different commits is never taken, and is named in `unread`.
 *   - A rule file with a problem, or a lock file that cannot be read, stops the gathering.
 *   - Candidates are listed by class (tools, runs, build), then by name; the other lists by name, `unread` as text.
 * Collaborators: ./updateRules.mjs, ./actionPins.mjs, ./updateCandidates.mjs, ./updateClass.mjs,
 *                ./dependabotProposal.mjs, ./versionSteps.mjs, ./sortCli.mjs, tools/factory/readAll.mjs,
 *                tools/factory/monthlyDependencies.mjs (`readDirectPins`), tools/factory/updateFacts.mjs.
 * Tests: tools/dependency-update/test/sortGather.test.mjs, tools/dependency-update/test/sortCli.test.mjs,
 *        tools/factory/test/updateFacts.test.mjs
 */
import { readDirectPins } from '../factory/monthlyDependencies.mjs';
import { readAll } from '../factory/readAll.mjs';
import { actionRepository, readActionPins } from './actionPins.mjs';
import { dependabotProposal } from './dependabotProposal.mjs';
import { actionCandidate, actionReleases, npmCandidate } from './updateCandidates.mjs';
import { CLASS_HEADINGS, pinClass, runningPackages } from './updateClass.mjs';
import { ageInDays, heldItem, oldEnough, readUpdateRules } from './updateRules.mjs';
import { mayStep } from './versionSteps.mjs';

const CLASS_ORDER = Object.keys(CLASS_HEADINGS);
const byName = (a, b) => a.name.localeCompare(b.name);

/** The direct pins, each name and version once. */
function uniquePins(root) {
  const pins = new Map();
  for (const { pins: part } of readDirectPins(root)) {
    for (const pin of part) pins.set(`${pin.name}@${pin.version}`, pin);
  }
  return [...pins.values()];
}

/** Asks a source once per key, remembering the answer; a failure is named in `unread` and reads as none. */
function askedOnce(ask, unread, nameOf) {
  const asked = new Map();
  return (...args) => {
    const key = args.join(' ');
    if (!asked.has(key))
      asked.set(
        key,
        Promise.resolve()
          .then(() => ask(...args))
          .catch(() => {
            unread.push(nameOf(...args));
            return undefined;
          }),
      );
    return asked.get(key);
  };
}

/** The dates (and, where a date could not be read, Dependabot's proposals) of one action's newer releases. */
async function releaseEvidence(pin, tags, { today, rules, releaseTime, openPulls }) {
  const published = new Map();
  const proposals = new Map();
  if (heldItem(rules, pin.action)) return { published, proposals };
  const repository = actionRepository(pin.action).slice('https://github.com/'.length);
  const line = actionReleases(tags).releases.filter((each) => mayStep(each.version, pin.version));
  for (const { tag, version } of line) {
    const time = await releaseTime(repository, tag);
    if (time) published.set(tag, time);
    if (oldEnough(time, today, rules)) break;
    if (Number.isNaN(ageInDays(time, today))) {
      const proposal = dependabotProposal(await openPulls(), pin.action, version);
      if (proposal) {
        proposals.set(tag, proposal.number);
        break;
      }
    }
  }
  return { published, proposals };
}

/** The records of the actions: tags from git, release dates from GitHub, Dependabot's proposals from this repository. */
async function actionRecords(root, { today, rules, sources, unread }) {
  const pins = readActionPins(root);
  const tagsOf = await readAll(
    pins.map((pin) => actionRepository(pin.action)),
    sources.gitTagCommits,
  );
  const releaseTime = askedOnce(
    sources.releaseTime,
    unread,
    (repository, tag) => `GitHub release: ${repository} ${tag}`,
  );
  const pulls = askedOnce(sources.openPulls ?? (async () => undefined), unread, () => 'GitHub pull requests');
  const records = await readAll(
    pins.map((pin) => `${pin.action}@${pin.commit}`),
    async (key) => {
      const pin = pins.find((each) => `${each.action}@${each.commit}` === key);
      const tags = tagsOf.get(actionRepository(pin.action));
      if (!tags) return undefined;
      const evidence = await releaseEvidence(pin, tags, { today, rules, releaseTime, openPulls: pulls });
      return { record: actionCandidate(pin, { tags, ...evidence, today, rules }) };
    },
  );
  for (const address of new Set(pins.map((pin) => actionRepository(pin.action)))) {
    if (!tagsOf.has(address)) unread.push(`git: ${address}`);
  }
  for (const { record } of records.values()) {
    for (const version of record?.ambiguous ?? [])
      unread.push(`git: ${record.name} ${version} (its tags with and without «v» name different commits)`);
  }
  return [...records.values()].map(({ record }) => record).filter(Boolean);
}

/**
 * Gathers the candidates of the monthly update.
 * @param {{ root: URL, today: string, sources: { npmTimes: (name: string) => Promise<object>,
 *   gitTagCommits?: (address: string) => Promise<Map<string, string>>,
 *   releaseTime?: (repository: string, tag: string) => Promise<string | undefined>,
 *   openPulls?: () => Promise<unknown> } }} context - The repository's root, today (`YYYY-MM-DD`), and the registry,
 *   git, GitHub (`releaseTime` takes `<owner>/<repo>` and a tag) and this repository's open pull requests.
 * @returns {Promise<{ today: string, minimumAgeDays: number, candidates: object[], held: object[],
 *   tooYoung: object[], majors: object[], unread: string[] }>} The document the sorter prints.
 * @throws {Error} When the rule file, a manifest or the lock file cannot be read.
 */
export async function gatherUpdates({ root, today, sources }) {
  const rules = readUpdateRules(root);
  const running = runningPackages(root);
  const pins = uniquePins(root);
  const unread = [];
  const answers = await readAll(
    pins.map((pin) => pin.name),
    sources.npmTimes,
  );
  const records = [];
  for (const pin of pins) {
    if (!answers.has(pin.name)) continue;
    const record = npmCandidate(pin, answers.get(pin.name), { today, rules });
    if (record) records.push({ ...record, class: pinClass({ name: pin.name, kind: 'npm' }, running) });
  }
  unread.push(
    ...[...new Set(pins.map((pin) => pin.name))]
      .filter((name) => !answers.has(name))
      .map((name) => `npm: ${name}`),
  );
  if (sources.gitTagCommits && sources.releaseTime) {
    const actions = await actionRecords(root, { today, rules, sources, unread });
    records.push(...actions.map((record) => ({ ...record, class: 'build' })));
  }
  return {
    today,
    minimumAgeDays: rules.minimumAgeDays,
    candidates: records
      .filter((record) => record.to)
      .sort((a, b) => CLASS_ORDER.indexOf(a.class) - CLASS_ORDER.indexOf(b.class) || byName(a, b))
      .map(({ name, from, to, ageDays, kind, commit, dependabotPull, ...rest }) => ({
        name,
        from,
        to,
        class: rest.class,
        ageDays,
        kind,
        ...(commit ? { commit } : {}),
        ...(dependabotPull ? { dependabotPull } : {}),
      })),
    held: records
      .filter((record) => record.held)
      .sort(byName)
      .map(({ name, from, held, newest }) => ({ name, from, ...held, ...(newest ? { newest } : {}) })),
    tooYoung: records
      .flatMap((record) => (record.tooYoung ?? []).map((young) => ({ name: record.name, ...young })))
      .sort(byName),
    majors: records
      .filter((record) => record.major)
      .sort(byName)
      .map(({ name, major }) => ({ name, version: major })),
    unread: unread.sort((a, b) => a.localeCompare(b)),
  };
}
