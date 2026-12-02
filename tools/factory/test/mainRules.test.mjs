/**
 * Tests that the weekly facts hold `main`'s rules (D-185): a pull request, the check «Session gate», no force-push
 * and no deletion. A rule that is gone needs a decision; rules that cannot be read are to watch.
 *
 * Spec: NFR-009
 */
import { describe, expect, it } from 'vitest';
import { rulesFacts } from '../mainRules.mjs';

/** The answer of GitHub's «rules for a branch» endpoint for `main`, as read on 2026-12-02 (ids shortened). */
const RULES_2026_12_02 = [
  { type: 'deletion', ruleset_id: 1 },
  { type: 'non_fast_forward', ruleset_id: 1 },
  {
    type: 'required_status_checks',
    parameters: {
      strict_required_status_checks_policy: false,
      required_status_checks: [{ context: 'Session gate', integration_id: 15368 }],
    },
    ruleset_id: 1,
  },
  {
    type: 'pull_request',
    parameters: {
      required_approving_review_count: 0,
      require_code_owner_review: false,
      allowed_merge_methods: ['merge'],
    },
    ruleset_id: 1,
  },
];
const without = (type) => RULES_2026_12_02.filter((rule) => rule.type !== type);

describe('[NFR-009] main’s rules in the weekly facts', () => {
  it('[NFR-009] today’s rules are fine', () => {
    // Act and assert
    expect(rulesFacts(RULES_2026_12_02)).toEqual([
      {
        section: 'fine',
        topic: 'Rules on main',
        text: 'main still requires a pull request and the check «Session gate», and blocks force-pushes and deletion. Who may bypass these rules is not read: look at Settings → Rules.',
      },
    ]);
  });

  it.each([
    ['pull_request', /no longer requires a pull request/],
    ['required_status_checks', /no longer requires the check «Session gate»/],
    ['non_fast_forward', /no longer blocks force-pushes/],
    ['deletion', /no longer blocks deletion/],
  ])('[NFR-009] without the rule %s, a decision is needed', (type, message) => {
    // Act
    const facts = rulesFacts(without(type));
    // Assert
    expect(facts.map((fact) => fact.section)).toEqual(['decide']);
    expect(facts[0].text).toMatch(message);
  });

  it('[NFR-009] required checks without «Session gate» need a decision', () => {
    // Arrange
    const rules = [
      ...without('required_status_checks'),
      {
        type: 'required_status_checks',
        parameters: { required_status_checks: [{ context: 'Gate part (checks)' }] },
      },
    ];
    // Act and assert
    expect(rulesFacts(rules).map((fact) => [fact.section, fact.text])).toEqual([
      ['decide', expect.stringMatching(/no longer requires the check «Session gate»/)],
    ]);
  });

  it('[NFR-009] «Session gate» accepted from any source, not only from GitHub Actions, needs a decision', () => {
    // Arrange
    const rules = [
      ...without('required_status_checks'),
      {
        type: 'required_status_checks',
        parameters: { required_status_checks: [{ context: 'Session gate' }] },
      },
    ];
    // Act and assert
    expect(rulesFacts(rules).map((fact) => [fact.section, fact.text])).toEqual([
      ['decide', expect.stringMatching(/accepts the check «Session gate» from any source/)],
    ]);
  });

  it('[NFR-009] rules that could not be read are to watch, never «fine»', () => {
    // Act and assert
    expect(rulesFacts(undefined)).toEqual([
      {
        section: 'watch',
        topic: 'Rules on main',
        text: 'main’s rules could not be read from GitHub this week; look at Settings → Rules by hand.',
      },
    ]);
  });
});
