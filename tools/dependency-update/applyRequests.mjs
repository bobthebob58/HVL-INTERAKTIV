/**
 * applyRequests — reads the requests of the apply command (`npm run deps:apply -- <name>@<version> …`) and decides,
 * for each, whether it may be taken (D-215).
 *
 * Why: the apply command is run by a person or by the AI's scheduled run without a plan approved first. Every rule
 *      of the monthly update that a request can break is checked here, before anything is written, so that one
 *      refused request leaves the repository as it was.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - SECURITY: a name is a plain npm package name or `<owner>/<repo>`, and a version is a plain exact version
 *     (`1.2.3`); anything else (a range, a tag, a pre-release, an option) is refused before it can reach a command.
 *   - What the repository pins decides the kind: a name a workflow pins is an action, any other name must be pinned
 *     by a manifest. A name neither pins is refused.
 *   - Refused, each with a sentence that names the package and the rule: a held name, a name asked for twice, a
 *     version that is not newer than the pin, another major version, another minor version of a `0.x` package
 *     (before version 1 that counts as a major version), a version the registry does not list, a version newer
 *     than the registry's `latest` release (or any version when it names no plain one), a release younger
 *     than the minimum age or whose age cannot be read, an action without a tag `v<version>` or `<version>` that
 *     names a full 40-digit commit, and an action whose two tags name different commits. Versions are compared as
 *     numbers (./versionSteps.mjs).
 *   - SECURITY: a date that can be read decides the age. Only for an action whose release date cannot be read does
 *     Dependabot's open pull request for exactly that version count as old enough, since Dependabot waits the same
 *     minimum age before it proposes a release (./dependabotProposal.mjs), and only when that pull request pins
 *     the commit the tag names today: a tag moved since Dependabot read it is refused. The update then carries a
 *     sentence that says so. For an npm package the registry's date is the only evidence.
 *   - Pure: the pins, the registry's and GitHub's answers, the rules and today are passed in; nothing is read here.
 * Collaborators: ./updateRules.mjs (held items, the age count), ./versionSteps.mjs, ./dependabotProposal.mjs,
 *   ./applyPins.mjs (the pins), ./applyAnswers.mjs (the answers), ./applyCli.mjs.
 * Tests: tools/dependency-update/test/applyRequests.test.mjs
 */
import { dependabotEvidence } from './dependabotProposal.mjs';
import { ageInDays, heldItem } from './updateRules.mjs';
import { isNewer, sameLine, versionParts } from './versionSteps.mjs';

const PACKAGE = /^(@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/;
const ACTION = /^[A-Za-z0-9][\w.-]*\/[A-Za-z0-9][\w.-]*$/;
const COMMIT = /^[0-9a-f]{40}$/;

/**
 * Reads one request.
 * @param {string} text - `<package>@<version>` or `<owner>/<repo>@<version>`.
 * @returns {{ name: string, version: string } | { problem: string }} The name and the version, or why the text is
 *   refused.
 */
export function parseRequest(text) {
  const at = typeof text === 'string' ? text.lastIndexOf('@') : -1;
  const name = at > 0 ? text.slice(0, at) : '';
  if (!PACKAGE.test(name) && !ACTION.test(name))
    return {
      problem: `${JSON.stringify(text)} is not a request: write <package>@<version> or <owner>/<repo>@<version>.`,
    };
  const version = text.slice(at + 1);
  if (!versionParts(version))
    return {
      problem: `${name}@${version} is refused: the version must be a plain exact version such as 1.2.3, not a range, a tag or a pre-release.`,
    };
  return { name, version };
}

/**
 * Whether a name is an action or a package, by what the repository pins.
 * @param {string} name - The requested name.
 * @param {{ packages: Map<string, unknown[]>, actions: Map<string, unknown[]> }} pins - What the manifests and the
 *   workflows pin.
 * @returns {'action' | 'package' | undefined} The kind; none when nothing pins the name.
 */
export function requestKind(name, pins) {
  if (pins.actions.has(name)) return 'action';
  return pins.packages.has(name) ? 'package' : undefined;
}

/** Why a version cannot replace the pinned ones, if it cannot. */
function versionProblem(name, version, from) {
  for (const pinned of from) {
    if (!isNewer(version, pinned))
      return `${name}@${version} is not newer than the pinned version ${pinned}.`;
    if (sameLine(version, pinned)) continue;
    if (versionParts(version)[0] !== versionParts(pinned)[0])
      return `${name}@${version} is another major version than the pinned ${pinned}; a major version is taken only in a planned step.`;
    return `${name}@${version} is another minor version of a 0.x package than the pinned ${pinned}; before version 1 that counts as a major version and is taken only in a planned step.`;
  }
  return undefined;
}

/** Why a release's age keeps it out, if it does; an unread age adds the sentence `unread` gives. */
function ageProblem(name, version, published, { today, rules }, source, unread = '') {
  const age = ageInDays(published, today);
  if (Number.isNaN(age))
    return `The age of ${name}@${version} cannot be read (${source}), so it is not taken.${unread}`;
  if (age < rules.minimumAgeDays)
    return `${name}@${version} is ${age} days old; a release is taken only when it is at least ${rules.minimumAgeDays} days old.`;
  return undefined;
}

/** The update for one package, or why it is refused. */
function checkPackage(name, version, from, context) {
  const answer = context.answers.npm.get(name);
  if (!answer)
    return { problem: `${name}: the npm registry could not be read, so ${name}@${version} is not taken.` };
  if (!answer.versions.includes(version))
    return { problem: `${name}@${version} is not a version the npm registry lists.` };
  if (!versionParts(answer.latest))
    return {
      problem: `The npm registry names no plain latest release of ${name}, so ${name}@${version} is not taken.`,
    };
  if (isNewer(version, answer.latest))
    return {
      problem: `${name}@${version} is newer than ${answer.latest}, the release the npm registry names as the latest, so it is not taken.`,
    };
  const problem = ageProblem(name, version, answer.time[version], context, "the registry's time");
  const pins = context.pins.packages.get(name);
  return problem ? { problem } : { update: { kind: 'package', name, from, to: version, pins } };
}

/**
 * The tag of an action's release, as the tag list writes it: `v<version>`, the form the pins use, else `<version>`.
 * @param {string} name - The action's name.
 * @param {string} version - The plain version asked for.
 * @param {Map<string, string>} tags - The action's tags, each with its commit (gitTagCommits).
 * @returns {{ tag: string, commit: string } | { problem: string }} The tag and its full commit, or why there is none.
 */
export function actionTag(name, version, tags) {
  const [prefixed, bare] = [`v${version}`, version].map((tag) => ({ tag, commit: tags.get(tag) }));
  if (prefixed.commit !== undefined && bare.commit !== undefined && prefixed.commit !== bare.commit)
    return {
      problem: `${name} has two tags for ${version} at different commits (${prefixed.tag} at ${prefixed.commit}, ${bare.tag} at ${bare.commit}), so it is not taken.`,
    };
  const found = prefixed.commit !== undefined ? prefixed : bare;
  if (!COMMIT.test(found.commit ?? ''))
    return { problem: `${name} has no tag v${version} or ${version} that names a full commit.` };
  return found;
}

/** The update for one action, or why it is refused. */
function checkAction(name, version, from, context) {
  const tags = context.answers.tags.get(name);
  if (!tags)
    return { problem: `${name}: the repository's tags could not be read, so ${version} is not taken.` };
  const found = actionTag(name, version, tags);
  if (found.problem) return found;
  const published = context.answers.releases.get(`${name}@${version}`);
  const files = [...new Set(context.pins.actions.get(name).flatMap((pin) => pin.files))];
  const update = { kind: 'action', name, from, to: version, commit: found.commit, files };
  const unread = Number.isNaN(ageInDays(published, context.today));
  const proposal = unread ? dependabotEvidence(context.answers, name, version, found) : undefined;
  if (proposal?.problem) return proposal;
  if (proposal)
    return {
      update,
      note: `The age of ${name}@${version} is taken from Dependabot's pull request #${proposal.number}, which waits ${context.rules.minimumAgeDays} days before it proposes a release.`,
    };
  const either = ' Dependabot has no open pull request for exactly this version either.';
  const problem = ageProblem(name, version, published, context, `GitHub's release ${found.tag}`, either);
  return problem ? { problem } : { update };
}

/** The update for one request, or why it is refused. */
function checkOne(text, seen, context) {
  const request = parseRequest(text);
  if (request.problem) return request;
  const { name, version } = request;
  if (seen.has(name)) return { problem: `${name} is requested more than once.` };
  seen.add(name);
  const held = heldItem(context.rules, name);
  if (held)
    return {
      problem: `${name} is held (${held.decision}): ${held.why} It changes only in a step the owner has approved a plan for.`,
    };
  const kind = requestKind(name, context.pins);
  if (!kind)
    return { problem: `${name} is not pinned by any manifest or workflow, so there is nothing to update.` };
  const current = kind === 'action' ? context.pins.actions.get(name) : context.pins.packages.get(name);
  const from = [...new Set(current.map((pin) => pin.version))];
  const problem = versionProblem(name, version, from);
  if (problem) return { problem };
  return (kind === 'action' ? checkAction : checkPackage)(name, version, from, context);
}

/**
 * Checks every request.
 * @param {string[]} texts - The requests as given on the command line.
 * @param {{ pins: object, answers: { npm: Map<string, { time: Record<string, string>, versions: string[] }>,
 *   releases: Map<string, string>, tags: Map<string, Map<string, string>>, pulls?: unknown,
 *   pullFiles?: Map<number, unknown> },
 *   rules: { minimumAgeDays: number, held: object[] }, today: string }} context - The pins
 *   (applyPins.readRepositoryPins); the answers by package name, the release dates that could be read by
 *   `<action>@<version>`, the tags by action, this repository's open pull requests (none when not read) and the
 *   files of Dependabot's pull requests by number; the rules and today (`YYYY-MM-DD`).
 * @returns {{ updates: object[], problems: string[], notes: string[] }} The updates to make, one sentence per refused
 *   request, and one per action whose age Dependabot's pull request shows.
 */
export function checkRequests(texts, context) {
  const seen = new Set();
  const results = texts.map((text) => checkOne(text, seen, context));
  return {
    updates: results.flatMap((result) => (result.update ? [result.update] : [])),
    problems: results.flatMap((result) => (result.problem ? [result.problem] : [])),
    notes: results.flatMap((result) => (result.note ? [result.note] : [])),
  };
}
