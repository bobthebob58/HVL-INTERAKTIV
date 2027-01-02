/**
 * helpSections — the sections of the help page in reading order: what each holds, as message keys.
 *
 * Why: the help page says how to create an activity, which type suits which purpose, how to put several tasks
 *      together, how to bring in an activity made in H5P elsewhere, how to keep personal data out of an activity,
 *      how to check and publish, and how an activity is placed in Canvas (PROD-018, D-198). Its order lives
 *      apart from the page file, which Next.js allows to export only page fields, and apart from the component that
 *      draws it.
 * Spec: PROD-018, UD-013
 * Invariants:
 *   - Every key exists in nn, nb and en (the locale files are checked for the same keys).
 *   - A section's `id` is the same in every language: other pages link to it (`helpSectionHref`).
 *   - In the two lists of types a content type is named by `contentType.*`, the text the rest of the app uses for
 *     it. Where a sentence names a type, a test holds the name (`help.create3`, `help.combineMore`,
 *     `help.canvasAssignmentNote`, `help.canvasAssignmentWhen`, `help.canvasAssignmentColumn`,
 *     `help.privacyAdvice.scenarios`).
 *   - PEDAGOGY: the purposes, the «when to pick which» lines, the two pieces of advice, the advice on personal
 *     data and the two definitions are drafts for ALU (docs/reference/alu-review-s5.md §9b).
 * Collaborators: ./HelpSections.tsx (draws them), ../../app/(portal)/hjelp/page.tsx, ../../config/paths.ts.
 * Tests: apps/web/test/features/HelpSections.test.tsx, apps/web/test/features/HelpTextsShown.test.ts,
 *   apps/web/test/features/HelpCanvasCreate.test.tsx, apps/web/test/features/HelpPrivacyAdvice.test.tsx,
 *   apps/server/test/web/helpPageNames.test.ts
 */
import { HELP_TYPES_ID } from '../../config/paths';
import type { MessageKey } from '../../i18n/translate';

/** A word or a name with its explanation. */
export interface HelpTerm {
  readonly term: MessageKey;
  readonly text: MessageKey;
}

/** One piece of a section: prose, steps in order, points in no order, terms with explanations, or a sub-heading. */
export type HelpBlock =
  | { readonly kind: 'paragraphs' | 'steps' | 'points'; readonly texts: readonly MessageKey[] }
  | { readonly kind: 'terms'; readonly terms: readonly HelpTerm[] }
  | { readonly kind: 'subheading'; readonly text: MessageKey };

/** One section of the help page. */
export interface HelpSection {
  /** The ID of the section's heading: the fragment the list of sections and other pages link to. */
  readonly id: string;
  readonly heading: MessageKey;
  readonly blocks: readonly HelpBlock[];
}

const paragraphs = (...texts: MessageKey[]): HelpBlock => ({ kind: 'paragraphs', texts });
const steps = (...texts: MessageKey[]): HelpBlock => ({ kind: 'steps', texts });
const subheading = (text: MessageKey): HelpBlock => ({ kind: 'subheading', text });

/** The part of a message key after a prefix. */
type After<Key, Prefix extends string> = Key extends `${Prefix}${infer Rest}` ? Rest : never;
/** The content types that have a purpose text (`help.type.*`), and those with a text on combining. */
type Purposed = After<MessageKey, 'help.type.'>;
type Combining = After<MessageKey, 'help.combine.'>;

const terms = (list: readonly HelpTerm[]): HelpBlock => ({ kind: 'terms', terms: list });
// WHY: a type's name is the app's own (`contentType.*`), and a name without both texts does not compile.
const purposes = (names: readonly Purposed[]): HelpBlock =>
  terms(names.map((name) => ({ term: `contentType.${name}`, text: `help.type.${name}` })));
const combining = (names: readonly Combining[]): HelpBlock =>
  terms(names.map((name) => ({ term: `contentType.${name}`, text: `help.combine.${name}` })));

// PEDAGOGY: from one task to many, so the first lines answer «I only want one question».
const BY_SIZE: readonly Purposed[] = [
  'MultiChoice',
  'Blanks',
  'DragText',
  'ImageHotspots',
  'QuestionSet',
  'Column',
  'InteractiveBook',
  'CoursePresentation',
  'InteractiveVideo',
  'BranchingScenario',
];

/** The help text, in reading order. */
export const HELP_SECTIONS: readonly HelpSection[] = [
  {
    id: 'lage',
    heading: 'help.createHeading',
    blocks: [steps('help.create1', 'help.create2', 'help.create3', 'help.create4')],
  },
  {
    id: HELP_TYPES_ID,
    heading: 'help.typesHeading',
    blocks: [paragraphs('help.typesIntro'), purposes(BY_SIZE)],
  },
  {
    id: 'setje-saman',
    heading: 'help.combineHeading',
    blocks: [
      paragraphs('help.combineIntro'),
      combining(['InteractiveBook', 'Column', 'QuestionSet', 'CoursePresentation']),
      paragraphs('help.combineMore'),
    ],
  },
  {
    id: 'h5p-fra-for',
    heading: 'help.importHeading',
    blocks: [
      paragraphs('help.importIntro'),
      steps('help.import1', 'help.import2', 'help.import3', 'help.import4'),
      subheading('help.importFilesHeading'),
      {
        kind: 'points',
        texts: [
          'help.importFiles1',
          'help.importFilesSize',
          'help.importFiles2',
          'help.importFiles3',
          'help.importFiles4',
          'help.importFiles5',
        ],
      },
    ],
  },
  {
    id: 'gode-rad',
    heading: 'help.adviceHeading',
    blocks: [
      terms([
        { term: 'help.advice.mistakesTerm', text: 'help.advice.mistakes' },
        { term: 'help.advice.smallTerm', text: 'help.advice.small' },
      ]),
    ],
  },
  {
    // PRIVACY: three risks that the service cannot prevent rest on this advice (DPIA-INPUT.md, R30, R31 and R43).
    id: 'personvern',
    heading: 'help.privacyHeading',
    blocks: [
      {
        kind: 'points',
        texts: ['help.privacyAdvice.tasks', 'help.privacyAdvice.scenarios', 'help.privacyAdvice.media'],
      },
    ],
  },
  {
    id: 'sjekke',
    heading: 'help.checkHeading',
    blocks: [steps('help.check1', 'help.check2', 'help.check3', 'help.check4')],
  },
  {
    id: 'canvas',
    heading: 'help.canvasHeading',
    blocks: [
      paragraphs('help.canvasIntro'),
      subheading('help.canvasModuleHeading'),
      steps('help.canvasModule1', 'help.canvasModule2', 'help.canvasModule3', 'help.canvasModule4'),
      paragraphs('help.canvasModuleNote'),
      subheading('help.canvasAssignmentHeading'),
      steps(
        'help.canvasAssignment1',
        'help.canvasAssignment2',
        'help.canvasAssignment3',
        'help.canvasAssignment4',
      ),
      paragraphs('help.canvasAssignmentNote', 'help.canvasAssignmentWhen', 'help.canvasAssignmentColumn'),
      subheading('help.canvasCreateHeading'),
      paragraphs('help.canvasCreateWhen'),
      steps('help.canvasCreate1', 'help.canvasCreate2', 'help.canvasCreate3', 'help.canvasCreate4'),
      paragraphs('help.canvasCreateNote'),
      subheading('help.canvasSeeHeading'),
      paragraphs('help.canvasSee1', 'help.canvasSee2', 'help.canvas2'),
    ],
  },
  {
    id: 'omgrep',
    heading: 'help.termsHeading',
    blocks: [
      terms([
        { term: 'help.term.asyncTerm', text: 'help.term.async' },
        { term: 'help.term.formativeTerm', text: 'help.term.formative' },
      ]),
    ],
  },
  { id: 'universell-utforming', heading: 'help.accessHeading', blocks: [paragraphs('help.access1')] },
  { id: 'meir-hjelp', heading: 'help.moreHeading', blocks: [paragraphs('help.more1', 'help.more2')] },
];
