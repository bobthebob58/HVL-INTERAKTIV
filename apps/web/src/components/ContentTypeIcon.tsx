/**
 * ContentTypeIcon — a simple drawing for each of the ten content types, on a Blågrå lys tile (D-183).
 *
 * Why: the owner's mock-ups give each activity card and the activity page's header an icon for its type, so a teacher
 *      finds a video or a branching scenario at a glance. The icon helps the eye only: the type's name is always
 *      written beside it (UD-003), so the drawing is hidden from screen readers.
 * Spec: UD-001, UD-003, PROD-002
 * Invariants:
 *   - `aria-hidden="true"` and `focusable="false"` on every drawing; lines in `currentColor`, so the tile's token
 *     colours (`primary-dark` on `band`: Mørk blå 2 on Blågrå lys, reversed in dark mode, a declared pairing in both,
 *     D-176) and forced colours apply.
 *   - One drawing per authorable type (`AUTHORABLE_TYPES`); any other machine name gets a plain square.
 *   - Inline SVG written here, never an uploaded file (SVG uploads stay refused, D-155).
 *   - Inside a signal-coloured tag (`onSignal`, D-199) the tile is see-through and the lines take the tag's near-black
 *     text colour.
 * Collaborators: ../features/portal/ActivityList.tsx, ../features/activity/ActivityHeader.tsx,
 *   ../styles/warmLook.css (`.type-icon`), ../i18n/contentTypeName.ts.
 * Tests: apps/web/test/features/StartPageLook.test.tsx, apps/web/test/features/ActivityHeaderLook.test.tsx
 */
import type { ReactElement } from 'react';

/** The machine name without its version, e.g. `H5P.MultiChoice` from `H5P.MultiChoice 1.16`. */
const typeOf = (mainLibrary: string): string => mainLibrary.split(' ')[0] ?? mainLibrary;

/** Each type's lines, on a 24 × 24 grid. */
const DRAWINGS: Readonly<Record<string, ReactElement>> = {
  'H5P.CoursePresentation': (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M12 16v4M8 20h8" />
    </>
  ),
  'H5P.InteractiveVideo': (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M10 9l5 3-5 3z" />
    </>
  ),
  'H5P.QuestionSet': (
    <>
      <circle cx="6" cy="6" r="1.5" />
      <circle cx="6" cy="12" r="1.5" />
      <circle cx="6" cy="18" r="1.5" />
      <path d="M10 6h10M10 12h10M10 18h10" />
    </>
  ),
  'H5P.InteractiveBook': (
    <>
      <path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z" />
      <path d="M12 6v13" />
    </>
  ),
  'H5P.Column': (
    <>
      <rect x="5" y="3" width="14" height="5" rx="1" />
      <rect x="5" y="10" width="14" height="4" rx="1" />
      <rect x="5" y="16" width="14" height="5" rx="1" />
    </>
  ),
  'H5P.DragText': (
    <>
      <path d="M3 8h5M16 8h5M3 16h18" />
      <rect x="9" y="5" width="6" height="6" rx="1.5" />
    </>
  ),
  'H5P.MultiChoice': (
    <>
      <circle cx="6" cy="7" r="2" />
      <circle cx="6" cy="17" r="2" />
      <path d="M11 7h9M11 17h9" />
    </>
  ),
  'H5P.Blanks': (
    <>
      <path d="M3 12h5M16 12h5" />
      <rect x="9" y="9" width="6" height="6" rx="1" strokeDasharray="2 1.5" />
    </>
  ),
  'H5P.ImageHotspots': (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="14" cy="11" r="2.5" />
      <path d="M3 17l5-5 4 4" />
    </>
  ),
  'H5P.BranchingScenario': (
    <>
      <path d="M12 3v6M12 9l-6 6M12 9l6 6" />
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="18" r="2" />
    </>
  ),
};

/**
 * The type's icon on its tile.
 * @param props - The activity's main library (machine name, with or without its version), whether to draw it small,
 *   and whether it sits inside a signal-coloured tag.
 * @returns A decorative drawing, hidden from screen readers.
 */
export function ContentTypeIcon({
  mainLibrary,
  small = false,
  onSignal = false,
}: {
  readonly mainLibrary: string;
  readonly small?: boolean;
  readonly onSignal?: boolean;
}) {
  const drawing = DRAWINGS[typeOf(mainLibrary)] ?? <rect x="5" y="5" width="14" height="14" rx="2" />;
  const tile = ['type-icon', small ? 'type-icon-small' : '', onSignal ? 'type-icon-on-signal' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <span aria-hidden="true" className={tile}>
      <svg
        aria-hidden="true"
        focusable="false"
        width={small ? 18 : 24}
        height={small ? 18 : 24}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {drawing}
      </svg>
    </span>
  );
}
