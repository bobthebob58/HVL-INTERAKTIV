/**
 * Tests of the owner form for the repository owner as the subject of a past-tense verb of acting on the project
 * (D-206): «the owner made them public», «the owner deleted the codespaces» and «The owner also tried the app» count,
 * with one adverb allowed between the owner and the verb. The same words pass where they are not the past tense or
 * not about the repository owner: an infinitive after «lets» or a modal, a subjunctive after «requires that», a
 * participle followed by a preposition, a noun compound followed by a form of «be», the perfect tense of a condition,
 * and verbs an activity's owner does in the app («listed», «accepted»).
 *
 * Spec: DOC-015, DOC-016
 */
import { describe, expect, it } from 'vitest';
import { historyIn } from '../lib/buildHistoryForms.mjs';

const owners = (text, kind = 'document') =>
  historyIn(text, kind)
    .filter((match) => match.form === 'owner')
    .map((match) => match.text.replace(/\s+/g, ' '));

// WHY: copies of real comments and table cells, kept as text so that a later rewording of those files changes
// nothing here; the dates are joined from pieces, as every history sample in these tests is.
const DAY = ['2026', '10', '28'].join('-');
const STUDIO_ROUTES_HEADER = [
  '/**',
  ' * Why: the web app reads no files (D-068), so the guide and the catalogue reach it as read-only JSON (D-082), and',
  ` *      the owner made them public on ${DAY} (D-089). This is the area's one router, mounted by the studio router`,
  ' */',
].join('\n');
const GUIDE_PAGE_HEADER = [
  '/**',
  ' * Why: the guide and the catalogue hold research summaries and patterns, nothing about people, so the owner made them',
  ` *      public (D-089, ${DAY}). The page is a shell; its content comes from the Express API in the browser, because`,
  ' */',
].join('\n');
const CODESPACES_CELL =
  '| **Low**: no old build was ever made public; the owner deleted the codespaces that could have built with the ' +
  'old recipe, and no Codespaces secrets existed. |';
const REVIEW_ITEM =
  '- **The owner also tried the app** in a Codespace and received screenshots of the views.';
const LISTED_FIELD =
  '/// When the owner listed the activity in the HVL content bank (PROD-007, D-091); null when it is not listed.';
const CONSENT_PARAM =
  '/** @param consentVersion - The consent text version the owner accepted (`BANK_CONSENT_VERSION`). */';

describe('[DOC-015] the owner as the subject of a past-tense verb', () => {
  it.each([
    ['studioContentRoutes.ts', STUDIO_ROUTES_HEADER, 'comment', ['the owner made']],
    ['laeringsdesign/page.tsx', GUIDE_PAGE_HEADER, 'comment', ['the owner made']],
    ['threat-model.md and DPIA-INPUT.md', CODESPACES_CELL, 'document', ['the owner deleted']],
    ['human-review.md', REVIEW_ITEM, 'document', ['The owner also tried']],
  ])('[DOC-015] counts the owner in the copied text of %s', (_file, text, kind, expected) => {
    expect(owners(text, kind)).toEqual(expected);
  });

  it.each([
    ['// the owner made them public', ['the owner made']],
    [
      '// The owner set the colour, and the owner turned on private reporting.',
      ['The owner set', 'the owner turned'],
    ],
    [
      '// the owner opened the pull request; the owner removed the old route',
      ['the owner opened', 'the owner removed'],
    ],
    [
      '// the owner added a button, the owner kept both and the owner gave it a name',
      ['the owner added', 'the owner kept', 'the owner gave'],
    ],
    ['// - Owner let the test run twice.', ['Owner let']],
    [
      '// The owner moved the check to CI; the owner changed the colour.',
      ['The owner moved', 'the owner changed'],
    ],
    ['// the owner wrote the text, the owner named the page', ['the owner wrote', 'the owner named']],
    ['// the owner allowed one more run; the owner tried it', ['the owner allowed', 'the owner tried']],
  ])('[DOC-015] finds %j', (text, expected) => {
    expect(owners(text, 'comment')).toEqual(expected);
  });

  it.each([
    ['The owner later removed the route.', ['The owner later removed']],
    ['The owner then made them public.', ['The owner then made']],
    ['The owner later decided to keep it.', ['The owner later decided']],
  ])('[DOC-015] finds %j with an adverb before the verb', (text, expected) => {
    expect(owners(text)).toEqual(expected);
  });
});

describe('[DOC-015] the same verbs where they are not the past tense', () => {
  it.each([
    'The owner sets the colour, and the owner removes the activity when it is done.',
    'The page lets the owner set the colour and makes the owner let a colleague in.',
    'The ticket runs begin once the owner has made the private ticket place.',
    'An activity removed by the owner is archived; an owner added by an admin may edit.',
    'The owner removed from the course loses access; the owner added to the bank is listed.',
  ])('[DOC-015] lets %j pass', (text) => {
    expect(owners(text)).toEqual([]);
  });

  it.each([
    'Can the owner set the colour?',
    'Should the owner put it back?',
    'Will the owner let a colleague in?',
    'Does the owner set the colour?',
    'The rule requires that the owner set a password.',
  ])('[DOC-015] lets the base form after a modal or «requires that» pass in %j', (text) => {
    expect(owners(text)).toEqual([]);
  });

  it.each([
    'The owner kept as co-author loses edit rights.',
    'The value the owner set in the row is used.',
    'The owner set is empty when nobody owns it.',
    'The owner named in the row gets the mail.',
  ])('[DOC-015] lets a participle or a noun compound pass in %j', (text) => {
    expect(owners(text)).toEqual([]);
  });

  it.each([
    '/**\n * A listing is shown for a published activity whose\n * owner made it public.\n */',
    '// the co-owner set the colour',
    '// A non-owner made no change.',
  ])("[DOC-015] lets an owner inside a word or at a wrapped line's start pass in %j", (comment) => {
    expect(owners(comment, 'comment')).toEqual([]);
  });

  it.each([
    '// A co-author the owner removed loses access at once.',
    '// The list holds the co-authors the owner added.',
    '// When the owner added a co-author, the row is written.',
  ])('[DOC-015] lets a co-author the owner added or removed pass in %j', (comment) => {
    expect(owners(comment, 'comment')).toEqual([]);
  });

  it.each([
    ['/**\n * The page went public because the\n * owner made it so.\n */', ['the owner made']],
    ['| owner made the call | yes |', ['owner made']],
    ['The page (owner made it public) is listed.', ['owner made']],
    ['1. Owner set the colour.', ['Owner set']],
  ])(
    '[DOC-015] still finds the owner after «the», a cell, a bracket or a list number in %j',
    (text, expected) => {
      expect(owners(text, text.startsWith('/**') ? 'comment' : 'document')).toEqual(expected);
    },
  );

  it.each([
    ['prisma/schema/content.prisma', LISTED_FIELD],
    ['collaboration/bankListingWrites.ts', CONSENT_PARAM],
  ])("[DOC-015] lets an activity's owner in the copied comment of %s pass", (_file, comment) => {
    expect(owners(comment, 'comment')).toEqual([]);
  });
});
