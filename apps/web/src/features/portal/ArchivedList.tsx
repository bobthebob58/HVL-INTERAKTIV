/**
 * ArchivedList — «Arkivert» on the start page: the author's own archived activities, each with the day it will be
 * removed and «Hent fram att».
 *
 * Why: an archived activity is hidden everywhere at once (PROD-016, D-181), so its owner needs one place to find it
 *      and restore it within 30 days, exactly as it was.
 * Spec: PROD-016, UD-006, UD-008
 * Invariants:
 *   - Shown only when there is something archived; the list keeps the server's order (latest archived first).
 *   - A title is text, not a link: an archived activity cannot be opened until it is restored.
 *   - A11Y: a region named by its heading; each «Hent fram att» button names its activity (visible text first, the
 *     title for screen readers), so the buttons can be told apart (WCAG 2.4.6, 2.5.3). A restore does not take
 *     anything away, so it does not ask first; its result is said in the page's status region.
 * Collaborators: ./PortalHome.tsx, ../../api/archiveApi.ts, ../../i18n/formatDate.ts,
 *   ../../styles/pointerTouches.css (`.section-heading`).
 * Tests: apps/web/test/features/ArchivedList.test.tsx, apps/web/test/features/SectionHeadingLines.test.tsx
 */
'use client';

import type { ArchivedContent } from '@hvl-interaktiv/api-contract';
import { useId } from 'react';
import { formatLongDate } from '../../i18n/formatDate';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';

/** What the section needs. */
export interface ArchivedListProps {
  readonly items: readonly ArchivedContent[];
  /** Restores one activity; the start page reloads both lists and says so. */
  readonly onRestore: (item: ArchivedContent) => void;
}

/**
 * The archived activities.
 * @param props - The list and the restore.
 * @returns The section, or nothing when the list is empty.
 */
export function ArchivedList({ items, onRestore }: ArchivedListProps) {
  const locale = useLocale();
  const headingId = useId();
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="mt-8">
      <h2 id={headingId} className="section-heading">
        {t('home.archivedHeading', locale)}
      </h2>
      <p>{t('home.archivedIntro', locale)}</p>
      <ul className="m-0 grid list-none gap-3 p-0">
        {items.map((item) => (
          <li key={item.id} className="rounded bg-hvl-surface p-4">
            <h3 className="mb-1">{item.title}</h3>
            <p className="m-0 mb-2">
              {t('home.removeAfter', locale, { date: formatLongDate(item.removeAfter, locale) })}
            </p>
            <button type="button" className="button-secondary" onClick={() => onRestore(item)}>
              {t('home.restore', locale)}
              <span className="sr-only"> «{item.title}»</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
