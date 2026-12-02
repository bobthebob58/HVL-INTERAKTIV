/**
 * AdminPager — the admin list's pages: «Førre side», «Side 2 av 5» and «Neste side».
 *
 * Why: the list comes 50 activities at a time (PROD-017, D-182); the page and the number of pages are said in words.
 * Spec: PROD-017, UD-008
 * Invariants:
 *   - «Førre side» shows from page 2 and «Neste side» while more pages follow, in a navigation landmark with a name.
 *   - A button that no longer applies is taken away, not disabled; ./useFocusAfterAction.ts then gives the focus a
 *     place (D-190).
 * Collaborators: ./AdminWorkspace.tsx.
 * Tests: apps/web/test/features/AdminView.test.tsx, apps/web/test/features/AdminFocus.test.tsx
 */
'use client';

import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';

/**
 * The pages of the admin list.
 * @param props - The page shown, the number of pages and what a move to another page does.
 * @returns The navigation.
 */
export function AdminPager({
  page,
  pages,
  onPage,
}: {
  readonly page: number;
  readonly pages: number;
  readonly onPage: (page: number) => void;
}) {
  const locale = useLocale();
  return (
    <nav aria-label={t('admin.pagesLabel', locale)} className="flex flex-wrap items-center gap-4">
      {page > 1 ? (
        <button type="button" className="button-secondary" onClick={() => onPage(page - 1)}>
          {t('admin.previous', locale)}
        </button>
      ) : null}
      <span>{t('admin.pageOf', locale, { page, pages })}</span>
      {page < pages ? (
        <button type="button" className="button-secondary" onClick={() => onPage(page + 1)}>
          {t('admin.next', locale)}
        </button>
      ) : null}
    </nav>
  );
}
