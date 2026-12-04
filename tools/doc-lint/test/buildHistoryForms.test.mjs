/**
 * Tests of the forms of build history that the buildHistory check counts (D-206): what each form finds in a code
 * comment and in a document, what each lets pass, the comment that holds only a decision number, and the links to a
 * private claude.ai artifact.
 *
 * Spec: DOC-015, DOC-016
 */
import { describe, expect, it } from 'vitest';
import { FORMS, historyIn, isBareDecisionComment, privateLinksIn } from '../lib/buildHistoryForms.mjs';

const found = (text, kind, form) =>
  historyIn(text, kind)
    .filter((match) => match.form === form)
    .map((match) => match.text);
// WHY: the check reads this file too, so a sample link is put together here and never written out whole.
const HOST = 'claude' + '.ai/';
const ARTIFACT = 'artifact/';

const CAUGHT_IN_COMMENTS = [
  ["// WHY: kept, the owner's decision (D-123).", 'owner', ["the owner's decision"]],
  ["// Two columns, by the owner's request.", 'owner', ["the owner's request"]],
  ["/* Two columns (owner's choice). */", 'owner', ["owner's choice"]],
  ['// The owner decided to keep both.', 'owner', ['The owner decided']],
  ['// the owner asked for a second button', 'owner', ['the owner asked']],
  ['# Agreed with the repository owner.', 'owner', ['Agreed with the repository owner']],
  [
    "// the repository owner's decision; approved by the owner",
    'owner',
    ["the repository owner's decision", 'approved by the owner'],
  ],
  ['// The repository owner decided to keep both.', 'owner', ['The repository owner decided']],
  ["// The owner's idea, kept.", 'owner', ["The owner's idea"]],
  ['// Added in Session 6.', 'session', ['Session 6']],
  ['// sessions 1–6 kept this', 'session', ['sessions 1–6']],
  ['// SESSION 2 kept this', 'session', ['SESSION 2']],
  ['// From S5 on, the picker warns.', 'session', ['S5']],
  ['// S4+ only', 'session', ['S4+']],
  ['// S1–S3 used the old route.', 'session', ['S1–S3']],
  ['// Kept for the evaluator (S3).', 'session', ['S3']],
  ['// S3 step 2 wrote this.', 'session', ['S3']],
  ['// S3: mock OIDC and LTI platform', 'session', ['S3']],
  ['// run in the S6 gate', 'session', ['S6']],
  ['// Added in step 62.', 'step', ['step 62']],
  ['// steps 69–73 moved it', 'step', ['steps 69–73']],
  ['// step 66a split the file', 'step', ['step 66a']],
  ['// Step 85 rewrote this.', 'step', ['Step 85']],
  ['// STEP 62 moved it', 'step', ['STEP 62']],
  ['// security repair step 44', 'step', ['step 44']],
  ['// S6 step 3 added the hook', 'step', ['step 3']],
  ['// S3 step 2 wrote this.', 'step', ['step 2']],
  ['// steps 52–55 changed the texts', 'step', ['steps 52–55']],
  ['// open in S6 steps 5, 6 and 7', 'step', ['steps 5, 6 and 7']],
  ['// found in the step-3 security review', 'step', ['step-3']],
  ['/**\n * the insight scope (S6\n *   step 4) reads it\n */', 'step', ['step 4']],
  ['// pull request #70 added it', 'pull-request', ['pull request #70']],
  ['// see PR #67', 'pull-request', ['PR #67']],
  ['// pull requests #67 and #68', 'pull-request', ['pull requests #67', '#68']],
  ['// PR 71 moved it', 'pull-request', ['PR 71']],
  ['// kept (2026-11-29)', 'date', ['2026-11-29']],
];

const PASSING_IN_COMMENTS = [
  "// Only the activity's owner may archive it; its owner or an admin can restore it.",
  '// the owner of the content keeps the files; hand the activity to a new owner',
  '/** @param {{ owner: string, ownerId: string }} row - the consent text version the owner accepted */',
  '// «owner» and «Repository owner» are one answerer',
  '// S3 storage, one S3 bucket, any S3-compatible service, the S3 client, S3_ENDPOINT, AWS S3',
  '// the file is written in S3 first; encryption at rest for the database, Redis or S3: the checklist asks',
  '// PKCE with S256, tokens signed with ES256, AES-GCM, key S1A2B3 and the class .stack-S2',
  '// the s5 and s3 sizes',
  '// a session (`S4`), e.g. "TODO(S4)" or «S5 gate»',
  '// step 2 of the launch checks the nonce; step 2 of 3',
  '// journey J1, step 3: the teacher publishes; journey J1, step 13: the teacher shares',
  '// the third step reads it',
  '// OIDC login step 2 sends the form; J3 step 4 opens the picker',
  '// step 4 validates the nonce',
  '// colours #004357, #123 and #fff; see issue #12 upstream; the #1 chart mistake',
  '// the fix is in upstream PR #343, and in the upstream dependabot pull request #12',
  '/* .step-1 is the first card; see #step-12-publish and e2e/step-12-publish.spec.ts */',
  '/**\n * @example\n * ```\n * npm run spec:trace -- --done-through=S1\n * ```\n */',
  '// the token expires 2027-01-31; a sample date "2026-11-29" in quotes',
  '// For example «2 more dates; the next on 2027-08-01.»',
  '// WHY: see D-123 and also D-124.',
  `// the plan is at https://${HOST}${ARTIFACT}abc`,
];

const CAUGHT_IN_DOCUMENTS = [
  ["Kept by the owner's decision.", 'owner', ["the owner's decision"]],
  ['Sessions 1–6 built the server.', 'session', ['Sessions 1–6']],
  ['| E2E | `npm run test:e2e` (from S3) |', 'session', ['S3']],
  ['## Status\n\nStep 85 rewrote the README.', 'step', ['Step 85']],
  ['Merged in pull request #70.', 'pull-request', ['pull request #70']],
  ['The upstream fix came later, in PR #70.', 'pull-request', ['PR #70']],
  ['```\nnpm run spec:trace -- --done-through=S1\n```\nAdded in Session 6.', 'session', ['Session 6']],
  ['```S1``` is inline code, not a fence.\n\nAdded in Session 6.', 'session', ['Session 6']],
  ["The repository owner's decision.", 'owner', ["The repository owner's decision"]],
  ['```bash\nnpm run privacy:purge   # operations (S6, from apps/server)\n```', 'session', ['S6']],
  ['```mermaid\nNote over A,B: Yearly purge (S6): rows deleted\n```', 'session', ['S6']],
];

const PASSING_IN_DOCUMENTS = [
  '#### SEC-001 · MUST · S1 · SVG is refused',
  '## Install\n\nStep 1: install Node.\n\nStep 12: start the server.',
  'The audit exception was checked 2026-11-29.',
  'Files are kept in S3 (`S3_BUCKET`).',
  'See [the check](#the-check) and the colour `#004357`.',
  '| Who | Repository owner, until a maintainer is named |',
  '| S1 | the design manual |\n| S10 | the news page |\n\nThe colour is used widely (S1, S6).',
  '```bash\nnpm run spec:trace -- --check --done-through=S1             # also require a test for every S1 MUST\n```',
  '~~~text\nSee PR #70 and step 62.\n~~~~\n',
  '1. Run:\n\n   ```bash\n   npm run spec:trace -- --check --done-through=S1\n   ```',
  '| **The repository owner** | Network access for the build (Q7), committing seed packages (Q10) |',
  '| **For** | An HVL developer, before a first meeting with the repository owner |',
  'The repository owner approves every plan and merges every pull request.',
  '| `src/h5p/storage/` | The adapters: content (PostgreSQL + S3), temporary files (S3), settings (Redis) |',
  'See [Step 2](#step-2-start-the-services) below, and [Step 12](#step-12-publish).',
  '… an untagged `master` merge commit (2026-03-11, upstream dependabot PR #343) …',
];

describe('[DOC-016] build history in a code comment', () => {
  it('[DOC-016] the forms are named, each with a label for messages', () => {
    const ids = 'owner session step pull-request date bare-decision private-link';
    expect(FORMS.map((form) => form.id).join(' ')).toBe(ids);
    expect(FORMS.every((form) => form.label.length > 0)).toBe(true);
  });

  it.each(CAUGHT_IN_COMMENTS)('[DOC-016] finds %j as %s', (text, form, words) => {
    expect(found(text, 'comment', form)).toEqual(words);
  });

  it.each(PASSING_IN_COMMENTS)('[DOC-016] lets %j pass', (text) => {
    expect(historyIn(text, 'comment')).toEqual([]);
  });

  it('[DOC-016] a match gives its form, its offset in the text and its words', () => {
    expect(historyIn('// S5: see pull request #70 (2026-11-29)', 'comment')).toEqual([
      { form: 'session', index: 3, text: 'S5' },
      { form: 'pull-request', index: 11, text: 'pull request #70' },
      { form: 'date', index: 29, text: '2026-11-29' },
    ]);
  });

  it('[DOC-016] a text of another kind is refused', () => {
    expect(() => historyIn('// S5', 'code')).toThrow(/kind/);
  });
});

describe('[DOC-015] build history in a document', () => {
  it.each(CAUGHT_IN_DOCUMENTS)('[DOC-015] finds %j as %s', (text, form, words) => {
    expect(found(text, 'document', form)).toEqual(words);
  });

  it.each(PASSING_IN_DOCUMENTS)('[DOC-015] lets %j pass', (text) => {
    expect(historyIn(text, 'document')).toEqual([]);
  });
});

describe('[DOC-016] a comment that holds only a decision number', () => {
  it.each([
    ['// D-123', true],
    ['// See D-123.', true],
    ['// WHY: D-123, D-124.', true],
    ['/* (see also D-123) */', true],
    ['# per D-123 and D-124', true],
    ['/** @see D-123 */', true],
    ['// SECURITY: as in D-123.', true],
    ['// WHY: see D-123\n// and D-124.', true],
    ['/**\n * D-123\n */', true],
    ['// SPEC-DEVIATION: D-123', false],
    ['// WHY: the hub returns 202, not 200 (D-123).', false],
    ['// WHY: the hub returns 202', false],
    ['// see the config', false],
    ['// D-123 refuses SVG', false],
    ['// WHY: see D-123\n// because the hub is slow.', false],
  ])('[DOC-016] %j is bare: %s', (text, bare) => {
    expect(isBareDecisionComment(text)).toBe(bare);
  });
});

describe('[DOC-015] links to a private claude.ai artifact', () => {
  it.each([
    [`see https://${HOST}${ARTIFACT}abc-123 for the plan`, [`https://${HOST}${ARTIFACT}abc-123`]],
    [`(${HOST}code/${ARTIFACT}0f9e)`, [`${HOST}code/${ARTIFACT}0f9e`]],
    [
      `http://${HOST}${ARTIFACT}x and ${HOST}${ARTIFACT}y`,
      [`http://${HOST}${ARTIFACT}x`, `${HOST}${ARTIFACT}y`],
    ],
    [`https://claude.com/claude-code and https://${HOST}new and ${HOST}${ARTIFACT}{id}`, []],
  ])('[DOC-015] finds the links in %j', (text, links) => {
    expect(privateLinksIn(text).map((link) => link.text)).toEqual(links);
  });

  it('[DOC-015] a link gives its offset in the text', () => {
    expect(privateLinksIn(`a ${HOST}${ARTIFACT}b`)).toEqual([{ index: 2, text: `${HOST}${ARTIFACT}b` }]);
  });
});
