/**
 * ActivityList — the person's activities on the start page, as rounded cards (D-183): the type's icon, the status,
 * the title (a link to the activity), then the type, the role and when it last changed. A card has a band and a type
 * tag in its type's family colour, and rises a little under the pointer (D-199).
 *
 * Why: authors work from their own and co-authored activities (PROD-003, PROD-007); each one's status must be
 *      visible as a word, not colour alone (UD-003). A list of headed items reflows at 320 px, where a table would
 *      scroll sideways (UD-008).
 * Spec: PROD-003, UD-003, UD-005, UD-008, UD-009, UD-010
 * Invariants:
 *   - Items keep the server's order (newest change first).
 *   - The type is the content type's name in the page language; an unknown type shows its machine name.
 *   - A title in another language than the page carries that `lang` (WCAG 3.1.2, UD-010).
 *   - Each card is an `article` in a list item, its title link inside its heading, which comes first in the reading
 *     order: the row with the type and the status is drawn above it with CSS `order`, so a screen reader that jumps
 *     to the heading hears the title, then the type and the status. The type's icon is decoration, and its name is
 *     written beside it (UD-003). One column on a phone, more where there is room; a column is
 *     never wider than the list, so larger text never scrolls the page sideways (UD-008).
 *   - The title is the card's one link; its pointer area is stretched over the card (`.card-link::after`), so a press
 *     anywhere on the card opens the activity, and a screen reader still hears one link named by the title (UD-005).
 *   - The band and the tag's fill are decoration beside the written type; a type outside the ten has neither (D-199).
 *   - The card rises only where the device does not ask for less motion (`motion-safe:`, UD-009); its shadow deepens
 *     everywhere, since that moves nothing. Both follow the pointer on the list item, which stays where it is, so a
 *     pointer at the card's lower edge does not make it jump.
 * Collaborators: ./PortalHome.tsx, ../../components/StatusBadge.tsx, ../../components/ContentTypeIcon.tsx,
 *   ../../components/signalColours.ts, ../../i18n/contentTypeName.ts, ../../i18n/partLanguage.ts,
 *   ../../styles/pointerTouches.css (`.card-link`).
 * Tests: apps/web/test/features/PortalHome.test.tsx, apps/web/test/features/StartPageLook.test.tsx,
 *   apps/web/test/features/SignalColours.test.tsx, apps/server/a11y/pointerTouches.a11y.test.ts
 */
'use client';

import type { ContentSummary } from '@hvl-interaktiv/api-contract';
import { ContentTypeIcon } from '../../components/ContentTypeIcon';
import { typeSignal } from '../../components/signalColours';
import { StatusBadge } from '../../components/StatusBadge';
import { activityPath } from '../../config/paths';
import { contentTypeName } from '../../i18n/contentTypeName';
import { formatDateTime } from '../../i18n/formatDate';
import { useLocale } from '../../i18n/LocaleContext';
import { partLanguage } from '../../i18n/partLanguage';
import { t } from '../../i18n/translate';

/**
 * A card's shape and its pointer touches, read from its list item (`group`), which does not move: a deeper shadow,
 * and a 2 px rise only without a reduced-motion wish.
 */
const CARD =
  'relative flex h-full flex-col gap-3 rounded-card bg-hvl-surface p-5 text-hvl-ink shadow-card group-hover:shadow-card-raised motion-safe:transition-[translate] motion-safe:group-hover:-translate-y-0.5';

/** A type tag's shape; its fill and text colour come from the type's family. */
const TAG = 'rounded-pill px-3 font-bold';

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
      {items.map((item) => {
        const signal = typeSignal(item.mainLibrary);
        return (
          <li key={item.id} className="group">
            <article className={signal ? `${CARD} ${signal.band}` : CARD}>
              <h3 className="m-0">
                <a
                  href={activityPath(item.id)}
                  className="link-target card-link"
                  lang={partLanguage(item.language, locale)}
                >
                  {item.title}
                </a>
              </h3>
              <p className="order-first m-0 flex flex-wrap items-center gap-x-3 gap-y-2">
                <ContentTypeIcon mainLibrary={item.mainLibrary} />
                <span className={signal ? `${TAG} ${signal.fill}` : undefined}>
                  {contentTypeName(item.mainLibrary, locale)}
                </span>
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
        );
      })}
    </ul>
  );
}
