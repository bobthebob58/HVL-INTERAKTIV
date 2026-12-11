/**
 * updateCandidates — which newer release of one pin the monthly update may take (D-215): the newest plain release in
 * the pinned line that is still published and old enough, with the releases that are too young, a newer major
 * version for information, and the hold when the pin is held.
 *
 * Why: the sorter (`npm run deps:sort`) and the weekly facts must name the same candidate, by the same rules a person
 *      and the AI's scheduled run follow, so the rules live in one pure function each for a package and an action.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - What a plain version is, which is newer and which step may be taken is said by ./versionSteps.mjs only: a
 *     registry version counts only when `versionParts` reads it (so `v1.2.0` and `1.02.0` never do), an action's tag
 *     only when `tagVersion` reads it (one leading `v`; `v7.2.0.1` names none), and a candidate satisfies
 *     `mayStep(to, pinned)`. A step from `0.x` to `0.y` is listed with the major versions, never taken.
 *   - A pre-release, a moving tag such as `v7`, a version the registry no longer lists and one newer than its
 *     `latest` tag are never candidates. A `latest` that is missing or not a plain version gives no bound, so no
 *     release of that package is taken.
 *   - An action's candidate carries the commit of exactly the tag that was chosen and dated. SECURITY: when two
 *     spellings of one version (`1.2.0`, `v1.2.0`) point at different commits, that version is never a candidate,
 *     and the record lists it under `ambiguous`.
 *   - SECURITY: a candidate is at least the rules' minimum age old (./updateRules.mjs `oldEnough`). Only for an
 *     action whose release date is not known does Dependabot's open pull request for exactly that version count
 *     instead (./dependabotProposal.mjs); its record then has `ageDays: null` and `dependabotPull`. A date that is
 *     known always wins.
 *   - SECURITY: a held name is never a candidate; it is reported with its decision, its reason and its newest release.
 *   - Nothing is returned when no newer release exists and the pin is not held.
 * Collaborators: ./versionSteps.mjs, ./updateRules.mjs, ./sortGather.mjs.
 * Tests: tools/dependency-update/test/updateCandidates.test.mjs, tools/dependency-update/test/actionCandidate.test.mjs,
 *        tools/dependency-update/test/sortGather.test.mjs
 */
import { heldItem, ageInDays, oldEnough } from './updateRules.mjs';
import { isNewer, mayStep, sameLine, tagVersion, versionParts } from './versionSteps.mjs';

/** Newest first. */
const newestFirst = (a, b) => (isNewer(a.version, b.version) ? -1 : isNewer(b.version, a.version) ? 1 : 0);

/** The age of a release in whole days, or null when its date is not known. */
const ageOf = (published, today) => {
  const days = ageInDays(published, today);
  return Number.isNaN(days) ? null : days;
};

/**
 * An action's tags read as versions: one tag per version, and the versions whose spellings disagree.
 * @param {Map<string, string>} tags - The repository's tags (tag → commit).
 * @returns {{ releases: { tag: string, version: string }[], ambiguous: string[] }} The releases, newest first,
 *   preferring the `v` spelling when both point at the same commit; and the versions left out.
 */
export function actionReleases(tags) {
  const byVersion = new Map();
  for (const [tag, commit] of tags) {
    const version = tagVersion(tag);
    if (version) byVersion.set(version, [...(byVersion.get(version) ?? []), { tag, commit }]);
  }
  const releases = [];
  const ambiguous = [];
  for (const [version, spellings] of byVersion) {
    if (new Set(spellings.map((each) => each.commit)).size > 1) ambiguous.push(version);
    else
      releases.push({
        tag: (spellings.find((each) => each.tag.startsWith('v')) ?? spellings[0]).tag,
        version,
      });
  }
  return { releases: releases.sort(newestFirst), ambiguous: ambiguous.sort() };
}

/**
 * Sorts the releases newer than a pin into the candidate, the too young and the newest major version.
 * @param {string} name - The pin's name.
 * @param {'npm' | 'action'} kind - What is pinned.
 * @param {string} from - The pinned version, `1.2.3`.
 * @param {{ tag: string, version: string }[]} releases - The plain releases that may be taken.
 * @param {{ timeOf: (tag: string) => string | undefined, proposalOf?: (tag: string) => number | undefined,
 *   today: string, rules: object }} context - When each release came out, Dependabot's proposals, today and the rules.
 * @returns {object | undefined} The record, or none when no newer release exists and the pin is not held.
 */
function sortReleases(name, kind, from, releases, { timeOf, proposalOf = () => undefined, today, rules }) {
  const newer = releases.filter((each) => isNewer(each.version, from)).sort(newestFirst);
  const hold = heldItem(rules, name);
  if (hold) {
    const record = { name, kind, from, held: { decision: hold.decision, why: hold.why } };
    return newer.length > 0 ? { ...record, newest: newer[0].version } : record;
  }
  if (newer.length === 0) return undefined;
  const line = newer.filter((each) => mayStep(each.version, from));
  const evidence = (each) => {
    const ageDays = ageOf(timeOf(each.tag), today);
    if (oldEnough(timeOf(each.tag), today, rules)) return { ageDays };
    const pull = ageDays === null ? proposalOf(each.tag) : undefined;
    return pull === undefined ? undefined : { ageDays: null, dependabotPull: pull };
  };
  const chosen = line.find((each) => evidence(each));
  const younger = chosen ? line.slice(0, line.indexOf(chosen)) : line;
  const record = { name, kind, from };
  if (chosen) Object.assign(record, { to: chosen.version, tag: chosen.tag, ...evidence(chosen) });
  record.tooYoung = younger.map((each) => ({
    version: each.version,
    ageDays: ageOf(timeOf(each.tag), today),
  }));
  const majors = newer.filter((each) => !sameLine(each.version, from));
  if (majors.length > 0) record.major = majors[0].version;
  return record;
}

/**
 * The candidate for one npm pin.
 * @param {{ name: string, version: string }} pin - The direct pin.
 * @param {{ latest?: string, time: Record<string, string>, versions: string[] }} answer - The registry's answer
 *   (tools/factory/factorySources.mjs `npmTimes`).
 * @param {{ today: string, rules: { minimumAgeDays: number, held: object[] } }} context - Today (`YYYY-MM-DD`) and
 *   the rules (./updateRules.mjs).
 * @returns {object | undefined} `{ name, kind: 'npm', from, to?, ageDays?, tooYoung, major? }`, or
 *   `{ name, kind, from, held, newest? }` for a held pin, or none when no newer release exists.
 */
export function npmCandidate(pin, answer, { today, rules }) {
  const listed = (answer?.versions ?? []).filter((version) => versionParts(version));
  // WHY: without a plain `latest` tag there is no published bound, so nothing may be taken.
  const latest = versionParts(answer?.latest) ? answer.latest : undefined;
  const releases = latest ? listed.filter((version) => !isNewer(version, latest)) : [];
  const timeOf = (version) => answer?.time?.[version];
  const record = sortReleases(
    pin.name,
    'npm',
    pin.version,
    releases.map((version) => ({ tag: version, version })),
    { timeOf, today, rules },
  );
  if (record) delete record.tag;
  return record;
}

/**
 * The candidate for one action pin; the candidate carries the commit of its tag.
 * @param {{ action: string, commit: string, version: string }} pin - The action pin (./actionPins.mjs).
 * @param {{ tags: Map<string, string>, published: Map<string, string>, proposals?: Map<string, number>,
 *   today: string, rules: object }} context - The repository's tags (tag → commit), when each tag's release came
 *   out (tag → time), Dependabot's pull request for each tag whose date is not known (tag → number), today and the
 *   rules.
 * @returns {object | undefined} As `npmCandidate`, with `kind: 'action'`, `commit` beside `to`, `dependabotPull`
 *   when Dependabot's proposal stood in for the date, and `ambiguous` when a version's spellings disagree.
 */
export function actionCandidate(pin, { tags, published, proposals = new Map(), today, rules }) {
  const { releases, ambiguous } = actionReleases(tags);
  const record = sortReleases(pin.action, 'action', pin.version, releases, {
    timeOf: (tag) => published.get(tag),
    proposalOf: (tag) => proposals.get(tag),
    today,
    rules,
  });
  const unclear = ambiguous.filter((version) => mayStep(version, pin.version));
  if (!record && unclear.length === 0) return record;
  const { tag, ...rest } = record ?? { name: pin.action, kind: 'action', from: pin.version, tooYoung: [] };
  return {
    ...rest,
    ...(tag ? { commit: tags.get(tag) } : {}),
    ...(unclear.length > 0 ? { ambiguous: unclear } : {}),
  };
}
