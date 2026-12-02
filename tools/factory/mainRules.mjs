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
 *   - Rules that could not be read are to watch, never «fine».
 *   - Pure: the rules are read elsewhere (./factorySources.mjs) and passed in.
 * Collaborators: ./factorySources.mjs (GitHub's «rules for a branch» answer), ./weeklyFacts.mjs.
 * Tests: tools/factory/test/mainRules.test.mjs
 */

const TOPIC = 'Rules on main';
const GATE = 'Session gate';

/** What each rule holds, and what the report says when it is gone. */
const REQUIRED = [
  ['pull_request', () => true, 'main no longer requires a pull request'],
  [
    'required_status_checks',
    (rule) => (rule.parameters?.required_status_checks ?? []).some((check) => check.context === GATE),
    `main no longer requires the check «${GATE}»`,
  ],
  ['non_fast_forward', () => true, 'main no longer blocks force-pushes'],
  ['deletion', () => true, 'main no longer blocks deletion'],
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
  const missing = REQUIRED.filter(
    ([type, holds]) => !rules.some((rule) => rule.type === type && holds(rule)),
  );
  if (missing.length === 0) {
    return [
      {
        section: 'fine',
        topic: TOPIC,
        text: `main still requires a pull request and the check «${GATE}», and blocks force-pushes and deletion.`,
      },
    ];
  }
  return missing.map(([, , gone]) => ({
    section: 'decide',
    topic: TOPIC,
    text: `${gone}: put the rule back in Settings → Rules, or record why it was changed (D-185).`,
  }));
}
