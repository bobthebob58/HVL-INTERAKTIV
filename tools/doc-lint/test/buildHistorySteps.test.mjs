/**
 * Tests of the build step numbers the buildHistory check counts (D-206): a step after the name of a flow or a
 * requirement's number passes only when it is that flow's step, and a step below ten counts when the words around it
 * say it is a build step (a session's possessive before it, a decision number in its bracket, «since», a possessive
 * outside a journey's block, a verb of building or a part the build made, a trap or finding of it, the end of a
 * bracket after a comma, the repairs it belongs to), while the steps of a described procedure and of a journey still
 * pass.
 *
 * Spec: DOC-015, DOC-016
 */
import { describe, expect, it } from 'vitest';
import { historyIn } from '../lib/buildHistoryForms.mjs';

const steps = (text, kind) =>
  historyIn(text, kind)
    .filter((match) => match.form === 'step')
    .map((match) => match.text);

describe('[DOC-015] a step next to the name of a flow', () => {
  it.each([
    ['Creating from Canvas came with the LTI launch in step 83.', 'document', ['step 83']],
    ['Deep Linking (LTI, step 83) opens the portal tab.', 'document', ['step 83']],
    ['The Feide login since step 60 checks the account.', 'document', ['step 60']],
    ['The weekly workflow (step 66) runs Scorecard.', 'document', ['step 66']],
    ['# The CI workflow since step 45 runs in five parts.', 'comment', ['step 45']],
  ])('[DOC-015] counts the build step in %j', (text, kind, expected) => {
    expect(steps(text, kind)).toEqual(expected);
  });

  it.each([
    "J1's step 3 publishes; the login's step 2 sends the form; step 2 of the LTI launch checks the nonce.",
    'journey J1, step 13: the teacher shares; OIDC login step 12 sends the form; J3 step 4 opens the picker.',
    "The runbook's step 14 restores the database; step 11 of the rotation removes the old key.",
    'The flow step 12 posts the form; step 12 of 14 waits.',
  ])('[DOC-015] lets the flow step in %j pass', (text) => {
    expect(steps(text, 'document')).toEqual([]);
  });
});

describe('[DOC-016] a build step below ten', () => {
  it.each([
    ['# the image writes CLAMD_CONF_* into clamd.conf (D-110, step 7).', ['step 7']],
    ["# and Redis none (D-110's amendment, step 7). Never publish them", ['step 7']],
    ['// WHY: «Send inn rapport» shows since step 3 turned `reportingIsEnabled` on', ['step 3']],
    ['/** (the xAPI route and the DATA-012 mapper, step 3) */', ['step 3']],
    ['/** the status and retry routes (the routes, step 3) */', ['step 3']],
    ['// against the mock Canvas, before step 3 builds it', ['step 3']],
    ['// the ingestion route that step 3 builds in parallel', ['step 3']],
    ['// (D-210, step 9)', ['step 9']],
    ['// Added in step 7 of the security repairs (D-110).', ['step 7']],
    ["// step 3's mapper, schema and bridge tests read them", ['step 3']],
    ['// the second read in «S5», step 6 found two', ['step 6']],
    ['// (D-103, step 3 integration)', ['step 3']],
    ["// server's refusals say nothing a retry could change (trap (a) of step 3).", ['step 3']],
    ['// then review the diff and the step 3 unit tests that read the files', ['step 3']],
    ['/** (step 3 sets it with the bridge, for learners only: D-115, Q18) */', ['step 3']],
    ["// S6's step 3 sets the header", ['step 3']],
    ["// Session 6's step 3 sets the header; milestone 5's step 2 reads it", ['step 3', 'step 2']],
    ['/** In S5’s step 2 the picker warns. */', ['step 2']],
  ])('[DOC-016] counts %j', (text, expected) => {
    expect(steps(text, 'comment')).toEqual(expected);
  });

  it.each([
    '// SECURITY: the API takes the ltik only as a header (LTI-003 step 3).',
    "// WHY: step 1 is the platform's form_post; step 2 is ltijs's own; step 2 validates the token",
    '/** an older key, as in step 2 of a rotation (D-056) */',
    "// the form «Barriere» (protocol §9, step 4); the year's secret ([purge](ops/purge.md), step 4)",
    '// remove the old key at least 13 months after step 2',
    '// spike step 3 (spec 01 §7) needs one command',
    "// journey J2, steps 1–3, in full; J3 step 2's «62 % chose option B»",
    '// stop the nodes, restore (section 6, steps 1–5), start',
    '// the API takes the ltik as a header (LTI-003 step 3, D-050)',
  ])('[DOC-016] lets the procedure step in %j pass', (text) => {
    expect(steps(text, 'comment')).toEqual([]);
  });
});

describe('[DOC-016] a decision number in the bracket of a step below ten', () => {
  it.each([
    ['// (step 3, D-115)', ['step 3']],
    ['/** the bridge (D-115: step 3 reads it) */', ['step 3']],
  ])('[DOC-016] makes it a build step in %j', (text, expected) => {
    expect(steps(text, 'comment')).toEqual(expected);
  });

  it.each([
    '// (step 3 reads it), as D-115 says',
    '// (D-115) step 3 reads the nonce',
    '// (see step 3 below)',
  ])('[DOC-016] outside its bracket, or missing, leaves it a procedure step in %j', (text) => {
    expect(steps(text, 'comment')).toEqual([]);
  });
});

describe('[DOC-015] a journey step with a possessive', () => {
  it.each([
    '/**\n * End-to-end test of journey J2, steps 1–3. Step 1\'s "under 3 s" is timed on the test machine.\n */',
    "// J3, where the tab writes an option's count, not step 2's share",
  ])('[DOC-015] lets the journey step in %j pass', (text) => {
    expect(steps(text, 'comment')).toEqual([]);
  });

  it("[DOC-015] a step that owns a journey's test is a build step", () => {
    const comment = "// Arrange: an end-to-end test that speaks to 1.4.1, as step 8's J2 test does";
    expect(steps(comment, 'comment')).toEqual(['step 8']);
  });

  it('[DOC-015] a journey step in a list item that names the journey passes, the build step beside it counts', () => {
    // Arrange
    const item = [
      "- **Amended (D-201, step 83):** step 2's *Create new* is «Lag ny aktivitet» in the picker; steps 2–5",
      "  happen there. J1 runs whole in `pickerCreateNew.e2e`. Step 5's findings stay proved elsewhere.",
      '',
      "The xAPI bridge came later; step 3's bridge tests read the fixtures.",
    ].join('\n');
    // Act
    const found = steps(item, 'document');
    // Assert
    expect(found).toEqual(['step 83', 'step 3']);
  });
});
