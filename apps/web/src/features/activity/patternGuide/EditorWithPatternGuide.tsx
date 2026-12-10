/**
 * EditorWithPatternGuide — the layout of «Rediger» (Edit): the pattern's guidance (./PatternGuidePanel.tsx)
 * beside the editor on a wide screen, above it on a narrow one, or nothing when the activity has no pattern.
 *
 * Why: the pattern's advice stands beside the editor, so the author writes with it in view (PED-012, D-202);
 *      H5P's editor for a Kurspresentasjon or an Interaktiv video needs the room on narrower screens, so the
 *      panel folds there.
 * Spec: PED-012
 * Invariants:
 *   - The editor's frame keeps its place in the tree whatever the panel does: its holder is always the wrapper's
 *     second child, so neither the panel's arrival nor a fold remounts the frame (a reload would lose unsaved work).
 *   - Open at first on a screen at least 80rem (1280 px) wide, where it stands in a 22rem column before the editor;
 *     folded at first on a narrower one. Folded, the editor has the whole width. The author's fold is kept; a later
 *     resize does not change it.
 *   - No pattern, or a pattern that cannot be read: no panel and no request beyond the one read; nothing else changes.
 *   - The pattern's texts are public (`GET /api/studio/patterns/:id`, D-089) and are fetched without a login, also
 *     in Canvas, so no Canvas login is sent where it is not needed.
 *   - A11Y: the panel comes first in the page, as it is first on screen (WCAG 1.3.2, 2.4.3).
 * Collaborators: ./PatternGuidePanel.tsx, ../tabs/EditTab.tsx, ../../lti/LtiPlayView.tsx, ../../../api/studioApi.ts.
 * Tests: apps/web/test/features/PatternGuidePanel.test.tsx, apps/web/test/features/PatternGuideWiring.test.tsx
 */
'use client';

import type { PatternDetail } from '@hvl-interaktiv/api-contract';
import { useEffect, useState, type ReactNode } from 'react';
import { getPatternDetail } from '../../../api/studioApi';
import { useLocale } from '../../../i18n/LocaleContext';
import { PatternGuidePanel } from './PatternGuidePanel';

/** The screen width from which the panel stands beside the editor (Tailwind's `xl`). */
export const WIDE_SCREEN = '(min-width: 80rem)';
const SIDE_BY_SIDE = 'xl:grid xl:grid-cols-[22rem_minmax(0,1fr)] xl:items-start xl:gap-6';

// WHY: the panel is shown only in the browser, after its read; a browser without `matchMedia` gets it folded.
const startsOpen = (): boolean =>
  typeof window !== 'undefined' && (window.matchMedia?.(WIDE_SCREEN).matches ?? false);

/**
 * The pattern's texts, once read.
 * @param patternId - The pattern's ID, if the activity has one.
 * @returns The pattern for that ID, or undefined while it is read, when there is none or when it cannot be read.
 */
function usePattern(patternId: string | undefined): PatternDetail | undefined {
  const [read, setRead] = useState<{ readonly id: string; readonly pattern?: PatternDetail }>();
  useEffect(() => {
    if (!patternId) return undefined;
    let active = true;
    void getPatternDetail(patternId).then((result) => {
      if (active) setRead({ id: patternId, pattern: result.ok ? result.data : undefined });
    });
    return () => {
      active = false;
    };
  }, [patternId]);
  return patternId && read?.id === patternId ? read.pattern : undefined;
}

/** The editor and, when the activity was made from a pattern, its guidance. */
export interface EditorWithPatternGuideProps {
  /** The pattern the activity was made from, if any. */
  readonly patternId: string | undefined;
  /** The editor's frame. */
  readonly children: ReactNode;
}

/**
 * Lays out «Rediger» with the pattern's guidance.
 * @param props - The pattern's ID and the editor.
 * @returns The panel, when there is one, and the editor.
 */
export function EditorWithPatternGuide({ patternId, children }: EditorWithPatternGuideProps) {
  const locale = useLocale();
  const pattern = usePattern(patternId);
  const [open, setOpen] = useState(startsOpen);
  return (
    <div className={pattern && open ? SIDE_BY_SIDE : undefined}>
      {pattern ? (
        <PatternGuidePanel pattern={pattern} locale={locale} open={open} onToggle={setOpen} />
      ) : null}
      <div className="min-w-0">{children}</div>
    </div>
  );
}
