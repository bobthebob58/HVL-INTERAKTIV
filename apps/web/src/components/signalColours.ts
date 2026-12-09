/**
 * signalColours — which of HVL's signal colours marks each content type and each phase (D-199), as Tailwind classes.
 *
 * Why: colour tells types and phases apart at a glance: an activity card has a band and a type tag in the
 *      colour of its type's family, and a phase tile's head and the activity page's phase tag have the
 *      phase's colour. The colour helps the eye only; the name is always written in the tag or head it fills
 *      (UD-003).
 * Spec: UD-001, UD-003, PED-030
 * Invariants:
 *   - Every one of the ten authorable types has a family (`Record<AuthorableContentType, …>`, so a new type fails the
 *     type check); any other type has none and keeps the plain look.
 *   - A phase's colour follows its key, never its place in a list.
 *   - A fill always carries `text-hvl-ink-on-signal`, a declared text pairing on all five fills in both modes
 *     (packages/design-tokens/tokens.json); the band is decoration.
 *   - Every class is written out in full here, so Tailwind finds it in the source.
 * Collaborators: ../features/portal/ActivityList.tsx, ../features/portal/PhaseTiles.tsx,
 *   ../features/activity/ActivityHeader.tsx.
 * Tests: apps/web/test/features/SignalColours.test.tsx, apps/web/test/styles/darkMode.test.ts
 */
import type { AuthorableContentType, PhaseKey } from '@hvl-interaktiv/api-contract';

/** A signal colour's classes: a fill behind near-black text, and a card's band along its top. */
export interface Signal {
  /** Background and text, for a tag or a tile's head. */
  readonly fill: string;
  /** A thick top border, for an activity card (`.card-band`, whose width the card's stretched link also covers). */
  readonly band: string;
}

const LIGHT_BLUE: Signal = {
  fill: 'bg-hvl-signal-light-blue text-hvl-ink-on-signal',
  band: 'card-band border-hvl-signal-light-blue',
};
const YELLOW: Signal = {
  fill: 'bg-hvl-signal-yellow text-hvl-ink-on-signal',
  band: 'card-band border-hvl-signal-yellow',
};
const GREEN: Signal = {
  fill: 'bg-hvl-signal-green text-hvl-ink-on-signal',
  band: 'card-band border-hvl-signal-green',
};
const ORANGE: Signal = {
  fill: 'bg-hvl-brand-orange text-hvl-ink-on-signal',
  band: 'card-band border-hvl-brand-orange',
};

/** The families: Lys blå for questions, Gul for video, Grønn for types that hold several parts, Oransje for the
 * two that are explored (D-199). */
const TYPE_SIGNALS: Readonly<Record<AuthorableContentType, Signal>> = {
  'H5P.MultiChoice': LIGHT_BLUE,
  'H5P.QuestionSet': LIGHT_BLUE,
  'H5P.Blanks': LIGHT_BLUE,
  'H5P.DragText': LIGHT_BLUE,
  'H5P.InteractiveVideo': YELLOW,
  'H5P.InteractiveBook': GREEN,
  'H5P.Column': GREEN,
  'H5P.CoursePresentation': GREEN,
  'H5P.ImageHotspots': ORANGE,
  'H5P.BranchingScenario': ORANGE,
};

/** Each phase's colour by its key; `samling` is the meeting the phases are planned around (D-199). */
const PHASE_SIGNALS: Readonly<Record<PhaseKey | 'samling', Signal>> = {
  forarbeid: LIGHT_BLUE,
  samling: YELLOW,
  underveis: ORANGE,
  etterarbeid: GREEN,
};

/**
 * The signal colour of a content type's family.
 * @param mainLibrary - E.g. `H5P.MultiChoice` or `H5P.MultiChoice 1.16`.
 * @returns Its classes, or `undefined` for a type outside the ten.
 */
export function typeSignal(mainLibrary: string): Signal | undefined {
  const type = mainLibrary.split(' ')[0] ?? '';
  return Object.hasOwn(TYPE_SIGNALS, type) ? TYPE_SIGNALS[type as AuthorableContentType] : undefined;
}

/**
 * The signal colour of a phase.
 * @param key - A phase key, or `samling`.
 * @returns Its classes, or `undefined` for a key that is neither.
 */
export function phaseSignal(key: string): Signal | undefined {
  return Object.hasOwn(PHASE_SIGNALS, key) ? PHASE_SIGNALS[key as PhaseKey | 'samling'] : undefined;
}
