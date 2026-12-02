/**
 * ActivityList — the person's activities on the start page, as rounded cards (D-183): the type's icon, the status,
 * the title (a link to the activity), then the type, the role and when it last changed.
 *
 * Why: authors work from their own and co-authored activities (PROD-003, PROD-007); each one's status must be
 *      visible as a word, not colour alone (UD-003). A list of headed items reflows at 320 px, where a table would
 *      scroll sideways (UD-008).
 * Spec: PROD-003, UD-003, UD-008, UD-010
 * Invariants:
 *   - Items keep the server's order (newest change first).
 *   - The type is the content type's name in the page language; an unknown type shows its machine name.
 *   - A title in another language than the page carries that `lang` (WCAG 3.1.2, UD-010).
 *   - Each card is an `article` in a list item, its title link inside its heading, which comes first in the reading
 *     order: the row with the type and the status is drawn above it with CSS `order`, so a screen reader that jumps
 *     to the heading hears the title, then the type and the status. The type's icon is decoration, and its name is
 *     written beside it (UD-003). One column on a phone, more where there is room; a column is
 *     never wider than the list, so larger text never scrolls the page sideways (UD-008).
 * Collaborators: ./PortalHome.tsx, ../../components/StatusBadge.tsx, ../../components/ContentTypeIcon.tsx,
 *   ../../i18n/contentTypeName.ts, ../../i18n/partLanguage.ts.
 * Tests: apps/web/test/features/PortalHome.test.tsx, apps/web/test/features/StartPageLook.test.tsx
 */
'use client';

import type { ContentSummary } from '@hvl-interaktiv/api-contract';
import { ContentTypeIcon } from '../../components/ContentTypeIcon';
import { StatusBadge } from '../../components/StatusBadge';
import { activityPath } from '../../config/paths';
import { contentTypeName } from '../../i18n/contentTypeName';
import { formatDateTime } from '../../i18n/formatDate';
import { useLocale } from '../../i18n/LocaleContext';
import { partLanguage } from '../../i18n/partLanguage';
import { t } from '../../i18n/translate';

/**
 * The list of activities.
 * @param props - The activities from `GET /api/content`.
 * @returns The list, or a sentence when there are none.
 */
export function ActivityList({ items }: { readonly items: readonly ContentSummary[] }) {
  const locale = useLocale();
  if (items.length === 0) return <p>{t('home.empty', locale)}</p>;
  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(17rem,100%),1fr))] gap-4 p-0">
      {items.map((item) => (
        <li key={item.id}>
          <article className="flex h-full flex-col gap-3 rounded-card bg-hvl-surface p-5 text-hvl-ink shadow-card">
            <h3 className="m-0">
              <a
                href={activityPath(item.id)}
                className="link-target"
                lang={partLanguage(item.language, locale)}
              >
                {item.title}
              </a>
            </h3>
            <p className="order-first m-0 flex flex-wrap items-center gap-x-3 gap-y-2">
              <ContentTypeIcon mainLibrary={item.mainLibrary} />
              <span>{contentTypeName(item.mainLibrary, locale)}</span>
              <StatusBadge status={item.status} locale={locale} />
            </p>
            <p className="m-0 flex flex-wrap gap-x-4 gap-y-1">
              <span>{t('home.role', locale, { role: t(`role.${item.role}`, locale) })}</span>
              <span className="text-hvl-ink-muted">
                {t('home.updated', locale, { date: formatDateTime(item.updatedAt, locale) })}
              </span>
            </p>
          </article>
        </li>
      ))}
    </ul>
  );
}
