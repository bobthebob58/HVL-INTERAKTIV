/**
 * mainRules — `main`'s rules in the weekly facts (D-185): a pull request, the check «Session gate», no force-push
 * and no deletion.
 *
 * Why: these rules are what lets a person decide every change (software-factory.md §3.3, NFR-009). They live in
 *      GitHub's settings, outside the repository, where no test of the code can see them; a rule switched off by
 *      mistake would otherwise go unnoticed until something reached `main` without the gate.
 * Spec: NFR-009
 * Invariants:
 *   - Each missing rule is its own decision; with all four present there is one «fine» line.
 *   - «Session gate» must come from GitHub Actions (its app ID), so a check of the same name from another app cannot
 *     stand in for it.
 *   - Rules that could not be read are to watch, never «fine».
 *   - The «fine» line says that who may bypass the rules is not read: GitHub's answer for a branch does not hold it,
 *     and the owner looks in the repository's settings (D-188).
 *   - Pure: the rules are read elsewhere (./factorySources.mjs) and passed in.
 * Collaborators: ./factorySources.mjs (GitHub's «rules for a branch» answer), ./weeklyFacts.mjs.
 * Tests: tools/factory/test/mainRules.test.mjs
 */

const TOPIC = 'Rules on main';
const GATE = 'Session gate';
/** GitHub Actions' app ID: «Session gate» counts only when the workflow `ci.yml` reports it. */
const GITHUB_ACTIONS = 15368;

/** The «Session gate» checks a set of rules requires. */
const gateChecks = (rules) =>
  rules
    .filter((rule) => rule.type === 'required_status_checks')
    .flatMap((rule) => rule.parameters?.required_status_checks ?? [])
    .filter((check) => check.context === GATE);

/** What each rule holds, and what the report says when it is gone. */
const REQUIRED = [
  [(rules) => rules.some((rule) => rule.type === 'pull_request'), 'main no longer requires a pull request'],
  [(rules) => gateChecks(rules).length > 0, `main no longer requires the check «${GATE}»`],
  [
    (rules) =>
      gateChecks(rules).length === 0 ||
      gateChecks(rules).some((check) => check.integration_id === GITHUB_ACTIONS),
    `main's rule accepts the check «${GATE}» from any source, not only from GitHub Actions`,
  ],
  [(rules) => rules.some((rule) => rule.type === 'non_fast_forward'), 'main no longer blocks force-pushes'],
  [(rules) => rules.some((rule) => rule.type === 'deletion'), 'main no longer blocks deletion'],
];

/**
 * Sorts `main`'s rules into the weekly facts.
 * @param {{ type: string, parameters?: object }[] | undefined} rules - GitHub's answer, or none when unreadable.
 * @returns {{ section: string, topic: string, text: string }[]} The facts.
 */
export function rulesFacts(rules) {
  if (!Array.isArray(rules)) {
    return [
      {
        section: 'watch',
        topic: TOPIC,
        text: 'main’s rules could not be read from GitHub this week; look at Settings → Rules by hand.',
      },
    ];
  }
  const missing = REQUIRED.filter(([holds]) => !holds(rules));
  if (missing.length === 0) {
    return [
      {
        section: 'fine',
        topic: TOPIC,
        // WHY: GitHub does not show this token who may bypass the rules, so the line says what it did not read (D-188).
        text: `main still requires a pull request and the check «${GATE}», and blocks force-pushes and deletion. Who may bypass these rules is not read: look at Settings → Rules.`,
      },
    ];
  }
  return missing.map(([, gone]) => ({
    section: 'decide',
    topic: TOPIC,
    text: `${gone}: put the rule back in Settings → Rules, or record why it was changed (D-185).`,
  }));
}
