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
 *   - Reads the list it is given; asks nothing itself.
 * Collaborators: ./sortGather.mjs, ./applyRequests.mjs; tools/factory/updateFacts.mjs lists the same pull requests.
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
