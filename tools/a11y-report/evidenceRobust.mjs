/**
 * evidenceRobust — which of our checks and manual protocol steps give evidence for WCAG principle 4 (Robust), criterion
 * by criterion. axe's rules are added from axe-core's own tags (./axeRuleIndex.mjs).
 *
 * Why: UD-040 maps every criterion to its evidence. Which test speaks to which criterion is a judgement, so it is
 *      written down here, reviewed like code, rather than guessed from test titles.
 * Spec: UD-040, UD-003, UD-006, UD-013
 * Invariants:
 *   - One key per criterion of principle 4 in ./wcagCriteria.mjs, even when nothing checks it.
 *   - `protocol` names steps of docs/accessibility/manual-test-protocol.md §6 or checks of its §7; the generator
 *     stops on one the protocol does not have.
 *   - `note` states a fact about scope, never a verdict.
 * Collaborators: ./evidenceShapes.mjs, ./criterionEvidence.mjs.
 * Tests: tools/a11y-report/test/a11yReport.test.mjs
 */
import { suiteCheck, testCheck } from './evidenceShapes.mjs';

/** Evidence for criteria 4.1.1 to 4.1.3. */
export const ROBUST = {
  '4.1.1': {
    checks: [],
    protocol: [],
    note: 'Obsolete in WCAG 2.2, where it is always satisfied; listed for WCAG 2.1 and EN 301 549.',
  },
  '4.1.2': {
    checks: [
      testCheck(['UD-006'], 'Tabs follow the WAI-ARIA tabs pattern; dialogs are labelled modals', {
        contains: ['WAI-ARIA', 'labelled modal', 'names the tab list'],
      }),
      testCheck(['UD-003'], 'Right and wrong answers carry their state in the accessibility tree', {
        contains: 'accessibility tree',
      }),
    ],
    protocol: ['J1.2', 'J1.5', 'J1.6', 'J2.2'],
  },
  '4.1.3': {
    checks: [
      suiteCheck(
        'keyboardJourneys.a11y.test.ts',
        ['UD-006'],
        'A student answers a MultiChoice question in Canvas and hears the verdict',
        'H5P.MultiChoice in Canvas',
        'hears the verdict',
      ),
      suiteCheck(
        'axeGradeSync.a11y.test.ts',
        ['UD-006'],
        'The outcome of a retry on «Poeng til Canvas» is announced',
        'an activity page in the portal',
      ),
      suiteCheck(
        'axeInsight.a11y.test.ts',
        ['UD-006'],
        'Adding a question to «Ta opp i samlinga» is said',
        'an activity page in the portal',
      ),
      testCheck(['UD-006'], 'Status messages are heard every time', { contains: ['status', 'announce'] }),
      testCheck(
        ['UD-013'],
        'A status region says each new message of H5P’s editor once, not again on a re-check',
        {
          path: 'editorErrors',
          contains: ['status region', 'said once', 'says nothing'],
        },
      ),
    ],
    protocol: ['J1.9', 'J1.10', 'J2.3', 'J3.3', 'J4.3', 'J4.4'],
  },
};
