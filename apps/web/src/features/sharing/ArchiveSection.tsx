/**
 * ArchiveSection — «Arkiver aktiviteten» at the end of the **Deling** tab, for the activity's owner only.
 *
 * Why: a delete archives instead (PROD-016, D-181); the owner archives from the activity's page and finds it again
 *      under «Arkivert» on the start page, where they can restore it for 30 days.
 * Spec: PROD-016, UD-006
 * Invariants:
 *   - Shown only to the owner (`role` `owner`); the server checks the owner or an admin again. A co-author sees
 *     nothing here.
 *   - The press asks first, naming the Canvas courses (./useArchiveQuestion.tsx); after an archive the start page
 *     opens with its note (`?arkivert=1`), since the activity's own page is gone for everyone.
 *   - A refusal is shown in words with ✗ as an alert, and the page stays.
 * Collaborators: ./useArchiveQuestion.tsx, ./SharingPanel.tsx, ./SharingFeedback.tsx, ../../config/paths.ts.
 * Tests: apps/web/test/features/ArchiveSection.test.tsx
 */
'use client';

import type { ContentDetail } from '@hvl-interaktiv/api-contract';
import { useId, useState } from 'react';
import { ARCHIVED_HOME_PATH } from '../../config/paths';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';
import { SharingProblem } from './SharingFeedback';
import { useArchiveQuestion } from './useArchiveQuestion';

/** What the section needs. */
export interface ArchiveSectionProps {
  readonly detail: ContentDetail;
  /** Opens a page; the browser's own navigation by default (tests pass their own). */
  readonly navigate?: (path: string) => void;
}

/**
 * The owner's «Arkiver» section.
 * @param props - The activity and the navigation.
 * @returns The section, or nothing for anyone but the owner.
 */
export function ArchiveSection({
  detail,
  navigate = (path) => window.location.assign(path),
}: ArchiveSectionProps) {
  const locale = useLocale();
  const headingId = useId();
  const [problem, setProblem] = useState<string>();
  const { ask, dialog } = useArchiveQuestion({
    onArchived: () => navigate(ARCHIVED_HOME_PATH),
    onFailed: setProblem,
  });
  if (detail.role !== 'owner') return null;
  return (
    <section aria-labelledby={headingId} className="mt-6">
      <h3 id={headingId}>{t('archive.heading', locale)}</h3>
      <p>{t('archive.intro', locale)}</p>
      <button
        type="button"
        className="button-secondary"
        onClick={() => {
          setProblem(undefined);
          void ask({ id: detail.id, title: detail.title });
        }}
      >
        {t('archive.button', locale)}
      </button>
      {problem ? <SharingProblem text={problem} /> : null}
      {dialog}
    </section>
  );
}
