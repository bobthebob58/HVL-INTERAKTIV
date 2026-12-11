/**
 * applyAnswers — reads what the apply command's checks need (D-215): each requested package's release times from
 * the registry, each requested action's tags from git and its release date from GitHub, and, only when an action's
 * date cannot be read, this repository's open pull requests, where Dependabot's proposal can stand in for it, with
 * the files of that proposal.
 *
 * Why: the checks in ./applyRequests.mjs are pure; reading happens here, once, for the requests that can still be
 *      taken. An action's release date comes from the action's own repository, which a run that may read only this
 *      repository cannot ask; Dependabot's pull request for exactly that version shows the same wait is over.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - A held name, a name nothing pins and a request that cannot be read are not looked up.
 *   - The release date is asked for the tag as the tag list writes it (actionTag: `v<version>`, else `<version>`).
 *   - The open pull requests are asked for at most once, and only when an action with a tag has no date that can
 *     be read; an answer that cannot be read counts as «no pull request».
 *   - The files of a pull request are asked for only when it is Dependabot's proposal for such an action, so that
 *     the checks can compare the commit it pins with the commit the tag names; files that cannot be read are none.
 *   - Every source that fails leaves its answer out; the checks then refuse with «cannot be read».
 * Collaborators: ./applyRequests.mjs, ./updateRules.mjs (heldItem), ./actionPins.mjs, ./updateSources.mjs (the real
 *   sources), tools/factory/weeklyFacts.mjs (readAll), ./applyCli.mjs.
 * Tests: tools/dependency-update/test/applyAnswers.test.mjs
 */
import { readAll } from '../factory/weeklyFacts.mjs';
import { actionRepository } from './actionPins.mjs';
import { actionTag, parseRequest, requestKind } from './applyRequests.mjs';
import { dependabotProposal } from './dependabotProposal.mjs';
import { heldItem } from './updateRules.mjs';

/**
 * What must be read from the registry and from GitHub to check the requests that can still be taken.
 * @param {string[]} texts - The requests.
 * @param {{ packages: Map<string, unknown[]>, actions: Map<string, unknown[]> }} pins - The pins.
 * @param {{ held: { name: string }[] }} rules - The rules.
 * @returns {{ packages: string[], actions: { name: string, version: string }[] }} The packages and the action
 *   releases to read.
 */
export function sourcesToRead(texts, pins, rules) {
  const needed = { packages: [], actions: [] };
  for (const request of texts.map(parseRequest)) {
    if (request.problem || heldItem(rules, request.name)) continue;
    const kind = requestKind(request.name, pins);
    if (kind === 'package' && !needed.packages.includes(request.name)) needed.packages.push(request.name);
    if (kind === 'action') needed.actions.push({ name: request.name, version: request.version });
  }
  return needed;
}

/** What a source answers, or none when it fails, also when it throws before it returns a promise. */
const attempt = (read) =>
  Promise.resolve()
    .then(read)
    .catch(() => undefined);

/** A release date that can be read, or none. */
const readable = (time) => (typeof time === 'string' && !Number.isNaN(Date.parse(time)) ? time : undefined);

/**
 * Reads the answers the checks need.
 * @param {{ packages: string[], actions: { name: string, version: string }[] }} needed - What to read
 *   (sourcesToRead).
 * @param {{ npmTimes: Function, gitTagCommits: Function, releaseTime: Function, openPulls: Function, pullFiles:
 *   Function }} sources - The registry, git, GitHub's release dates, this repository's open pull requests and one
 *   pull request's files (updateSources.realSources).
 * @returns {Promise<{ npm: Map<string, object>, tags: Map<string, Map<string, string>>, releases: Map<string,
 *   string>, pulls: unknown, pullFiles: Map<number, unknown> }>} The answers that could be read; `pulls` is none
 *   when it was not asked or failed; `pullFiles` holds the files of each of Dependabot's proposals that was read.
 */
export async function readAnswers(needed, sources) {
  const npm = await readAll(needed.packages, (name) => sources.npmTimes(name));
  const names = needed.actions.map(({ name }) => name);
  const tags = await readAll(names, (name) => sources.gitTagCommits(actionRepository(name)));
  const releases = new Map();
  const unread = [];
  for (const { name, version } of needed.actions) {
    const found = tags.has(name) ? actionTag(name, version, tags.get(name)) : { problem: 'no tags' };
    if (found.problem) continue;
    const repository = actionRepository(name).slice('https://github.com/'.length);
    const time = readable(await attempt(() => sources.releaseTime(repository, found.tag)));
    if (time) releases.set(`${name}@${version}`, time);
    else unread.push({ name, version });
  }
  const pulls = unread.length > 0 ? await attempt(() => sources.openPulls()) : undefined;
  const pullFiles = new Map();
  for (const { name, version } of unread) {
    const number = dependabotProposal(pulls, name, version)?.number;
    if (number !== undefined) pullFiles.set(number, await attempt(() => sources.pullFiles(number)));
  }
  return { npm, tags, releases, pulls, pullFiles };
}
