/**
 * PatternGuidePanel — the pattern's guidance on «Rediger» (Edit): a disclosure «Rettleiing for mønsteret»
 * (Guidance for the pattern) with the pattern's name, «Når passar mønsteret?» (When does the pattern fit?),
 * «Døme» (Example) and «Kvifor det verkar» (Why it works) with its numbered sources.
 *
 * Why: an activity made from a pattern carries the pattern's advice only as placeholders in the skeleton (D-086); the
 *      author writes better content with the advice in view (PED-012, D-202).
 * Spec: PED-012, PED-010, PED-002
 * Invariants:
 *   - A11Y: a native `<details>`; the `<summary>` holds plain text, never a heading (some screen readers expose it as
 *     a button, which drops its children's roles). The name is the panel's `h2`, its parts `h3`, and the source list's
 *     heading `h3` (WCAG 1.3.1).
 *   - The texts are the pattern's own, in the page's language, shown as text (no markup); a citation links to its
 *     entry in the list here, whose anchor (`kjelde-<key>`) is the only one on the page.
 *   - Every other link in the text opens a new tab and says so: following it in place would unload the editor's
 *     unsaved work, and in Canvas the frame with its launch (`newTabLinks`).
 *   - Its state is its holder's (./EditorWithPatternGuide.tsx): it reports each fold or unfold, so the layout follows.
 * Collaborators: ./EditorWithPatternGuide.tsx, ../../studio/pattern/patternParagraphs.tsx,
 *   ../../studio/guide/GuideProse.tsx, ../../studio/guide/ReferenceList.tsx, ../../studio/guide/guideCitations.ts.
 * Tests: apps/web/test/features/PatternGuidePanel.test.tsx
 */
'use client';

import type { PatternDetail } from '@hvl-interaktiv/api-contract';
import { t, type Locale } from '../../../i18n/translate';
import { citationNumbers } from '../../studio/guide/guideCitations';
import { GuideProse } from '../../studio/guide/GuideProse';
import { ReferenceList } from '../../studio/guide/ReferenceList';
import { patternParagraphs } from '../../studio/pattern/patternParagraphs';

// WHY: the same card as the learner info above the player (../../../components/LearnerInfo.tsx), from the tokens.
const PANEL_CLASS = 'mb-6 rounded-card border border-hvl-band bg-hvl-surface shadow-card';
const SUMMARY_CLASS = 'cursor-pointer rounded-card px-4 py-3 font-semibold';

/** What the panel shows and how it reports a fold. */
export interface PatternGuidePanelProps {
  readonly pattern: PatternDetail;
  readonly locale: Locale;
  readonly open: boolean;
  /** Called with the new state each time the author folds or unfolds the panel. */
  readonly onToggle: (open: boolean) => void;
}

/**
 * The guidance panel.
 * @param props - The pattern, the page's language and the fold state.
 * @returns The disclosure.
 */
export function PatternGuidePanel({ pattern, locale, open, onToggle }: PatternGuidePanelProps) {
  return (
    <details open={open} onToggle={(event) => onToggle(event.currentTarget.open)} className={PANEL_CLASS}>
      <summary className={SUMMARY_CLASS}>{t('patternGuide.summary', locale)}</summary>
      <div className="px-4 pb-4">
        <h2 className="mt-0 text-xl">{pattern.name[locale]}</h2>
        <h3>{t('patterns.whenToUse', locale)}</h3>
        {patternParagraphs(pattern.whenToUse[locale])}
        <h3>{t('patterns.example', locale)}</h3>
        {patternParagraphs(pattern.example[locale])}
        <h3>{t('patterns.whyItWorks', locale)}</h3>
        <GuideProse
          nodes={pattern.whyItWorks[locale]}
          locale={locale}
          citationNumber={citationNumbers(pattern.references)}
          newTabLinks
        />
        <ReferenceList references={pattern.references} locale={locale} headingLevel={3} />
      </div>
    </details>
  );
}
