/**
 * dependabotProposal — finds the open pull request in which Dependabot proposes exactly one version of a package
 * or a GitHub action (D-215).
 *
 * Why: a release is taken only when it is old enough. For an action that age is GitHub's release date, and a run in
 *      a place that may read only this repository cannot ask another repository for it. Dependabot keeps the same
 *      wait before it proposes a release (`.github/dependabot.yml`; a test holds the two equal), so its open pull
 *      request for exactly that version shows that the wait is over.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - SECURITY: only a pull request whose author GitHub names as the bot `dependabot[bot]` counts; a person cannot
 *     hold that account name.
 *   - SECURITY: the title must say «Bump <name> from <version> to <version>» with exactly the name and the version
 *     asked about, word for word. A title that names a group of updates proves nothing about one version.
 *   - SECURITY: a title can be edited by whoever may write to the repository; the same people can change the rule
 *     file, and the update still waits for the owner's merge.
 *   - SECURITY: for the apply command the pull request shows the age of one commit, not of whatever the tag names
 *     later: its files must pin the action to exactly one full commit, and that commit must be the one the tag
 *     names today (dependabotEvidence). A tag moved since Dependabot read it, or files that cannot be read, refuse.
 *   - Reads the lists it is given; asks nothing itself.
 * Collaborators: ./sortGather.mjs, ./applyRequests.mjs, ./applyAnswers.mjs (reads the files);
 *   tools/factory/updateFacts.mjs lists the same pull requests.
 * Tests: tools/dependency-update/test/dependabotProposal.test.mjs
 */

/** The account GitHub gives Dependabot. */
export const DEPENDABOT = 'dependabot[bot]';

/** Whether GitHub names Dependabot as a pull request's author. */
const byDependabot = (pull) => pull?.user?.login === DEPENDABOT && pull?.user?.type === 'Bot';

/** Whether a title says «Bump <name> from <something> to <version>». */
function proposes(title, name, version) {
  const words = typeof title === 'string' ? title.split(/\s+/) : [];
  return words.some(
    (word, at) =>
      word.toLowerCase() === 'bump' &&
      words[at + 1] === name &&
      words[at + 2] === 'from' &&
      words[at + 4] === 'to' &&
      words[at + 5] === version,
  );
}

/**
 * Dependabot's open pull request that proposes exactly this version.
 * @param {unknown} pulls - GitHub's list of open pull requests (`number`, `title`, `user.login`, `user.type`).
 * @param {string} name - The package's or the action's name, as pinned.
 * @param {string} version - The plain version asked about.
 * @returns {{ number: number } | undefined} The pull request's number; none when no such pull request is open.
 */
export function dependabotProposal(pulls, name, version) {
  if (!Array.isArray(pulls) || !name || !version) return undefined;
  const found = pulls.find(
    (pull) => byDependabot(pull) && Number.isInteger(pull.number) && proposes(pull.title, name, version),
  );
  return found ? { number: found.number } : undefined;
}

/** An added line of a workflow that uses an action: `+ - uses: <name>@<reference>`, quoted or not. */
const ADDED_STEP = /^\+\s*(?:-\s*)?uses:\s*["']?([^@\s"']+)@([^\s"'#]+)/;
const FULL_COMMIT = /^[0-9a-f]{40}$/;

/**
 * The one commit a pull request pins an action to.
 * @param {unknown} files - GitHub's list of the pull request's files (`filename`, `patch`).
 * @param {string} name - The action's name, as pinned.
 * @returns {string | undefined} The full commit on every added line that uses the action; none when the files
 *   could not be read, no added line uses the action, or the lines name two references or one that is not 40 hex
 *   digits (a tag or a short commit).
 */
export function proposedCommit(files, name) {
  if (!Array.isArray(files)) return undefined;
  const commits = new Set();
  for (const file of files) {
    const lines = typeof file?.patch === 'string' ? file.patch.split('\n') : [];
    for (const line of lines) {
      const [, action, reference] = ADDED_STEP.exec(line) ?? [];
      if (action === name) commits.add(reference);
    }
  }
  const [commit] = commits;
  return commits.size === 1 && FULL_COMMIT.test(commit) ? commit : undefined;
}

/**
 * Whether Dependabot's open pull request shows that an action's release is old enough.
 * @param {{ pulls?: unknown, pullFiles?: Map<number, unknown> }} answers - This repository's open pull requests and
 *   the files of Dependabot's, by number (applyAnswers.readAnswers).
 * @param {string} name - The action's name, as pinned.
 * @param {string} version - The plain version asked about.
 * @param {{ tag: string, commit: string }} found - The tag of that version and the commit it names today.
 * @returns {{ number: number } | { problem: string } | undefined} The pull request; why it does not count although
 *   it proposes the version; or none when Dependabot has no open pull request for exactly this version.
 */
export function dependabotEvidence(answers, name, version, { tag, commit }) {
  const proposal = dependabotProposal(answers.pulls, name, version);
  if (!proposal) return undefined;
  const pull = `Dependabot's pull request #${proposal.number}`;
  const proposed = proposedCommit(answers.pullFiles?.get(proposal.number), name);
  if (!proposed)
    return {
      problem: `${pull} proposes ${name}@${version}, but the one commit it pins could not be read from its files, so the action is not taken.`,
    };
  if (proposed !== commit)
    return {
      problem: `${name}: the tag ${tag} names commit ${commit} today, but ${pull} pins ${version} to ${proposed}. The tag may have moved since Dependabot read it, so the action is not taken.`,
    };
  return proposal;
}
