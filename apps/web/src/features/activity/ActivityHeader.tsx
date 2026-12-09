/**
 * ActivityHeader — the top of the activity page in the warmer look (D-183): a breadcrumb back to
 * «Aktivitetane dine» (Your activities), the activity's title as the page's one `h1`, and a row of badges:
 * the status, the content type beside its icon, and the phase when the author has set one. The type and the
 * phase are tags in their signal colours (D-199).
 *
 * Why: the header shows where the page sits and what kind of activity it is at a glance (D-183). The
 *      status keeps its word and icon (UD-003); the type's icon helps the eye only, its name is written beside it.
 * Spec: UD-001, UD-003, UD-006, UD-010, PROD-003, PED-030
 * Invariants:
 *   - The breadcrumb is a `nav` named «Her er du» (You are here) holding an ordered list; the last item is
 *     the current page, a link marked `aria-current="page"`; the separators are drawn by CSS and hidden from
 *     screen readers.
 *   - The title and its breadcrumb item carry the activity's own language when it differs from the page's (UD-010).
 *   - The phase is read only for those who may edit (./../learningDesign/useActivityPhase.ts); its name comes from
 *     content through `getStudioOverview` (D-083), and it is left out until both have arrived.
 *   - A tag's fill sits behind its written name in near-black (`ink-on-signal`), a declared text pairing in both
 *     modes; a type outside the ten keeps the white badge (D-199).
 * Collaborators: ./ActivityView.tsx, ../../components/StatusBadge.tsx, ../../components/ContentTypeIcon.tsx,
 *   ../learningDesign/useActivityPhase.ts, ../../api/studioApi.ts, ../../components/signalColours.ts,
 *   ../../styles/warmLook.css (`.breadcrumb`, `.type-icon-on-signal`).
 * Tests: apps/web/test/features/ActivityHeaderLook.test.tsx, apps/web/test/features/ActivityView.test.tsx,
 *   apps/web/test/features/SignalColours.test.tsx
 */
'use client';

import type { ContentDetail, PhaseKey, StudioOverview } from '@hvl-interaktiv/api-contract';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useApiAuth } from '../../api/ApiAuthContext';
import { getStudioOverview } from '../../api/studioApi';
import { ContentTypeIcon } from '../../components/ContentTypeIcon';
import { phaseSignal, typeSignal } from '../../components/signalColours';
import { StatusBadge } from '../../components/StatusBadge';
import { activityPath, HOME_PATH } from '../../config/paths';
import { contentTypeName } from '../../i18n/contentTypeName';
import { useLocale } from '../../i18n/LocaleContext';
import { partLanguage } from '../../i18n/partLanguage';
import { t } from '../../i18n/translate';
import { useActivityPhase } from '../learningDesign/useActivityPhase';

/** The breadcrumb's last item is the page itself (WAI-ARIA `aria-current`). */
const CURRENT_PAGE = 'page';

/** A badge's shape: a white pill with ink text (a declared pairing in both modes, D-176). */
const BADGE = 'inline-flex items-center gap-2 rounded-pill bg-hvl-surface px-3 py-1 text-hvl-ink';

/** A tag's shape; its fill and near-black text come from the type's family or the phase (D-199). */
const TAG = 'inline-flex items-center gap-2 rounded-pill px-3 py-1 font-bold';

/**
 * A badge's classes: a tag in its signal colour, or the white badge when there is none.
 * @param fill - The signal's fill classes, if any.
 * @returns The class list.
 */
const tagClass = (fill: string | undefined): string => (fill ? `${TAG} ${fill}` : BADGE);

/**
 * The name of the activity's phase, from content.
 * @param phase - The phase the author set, if any.
 * @returns The phase's name in the page's language, or `undefined` until it is known.
 */
function usePhaseName(phase: PhaseKey | undefined): string | undefined {
  const locale = useLocale();
  const auth = useApiAuth();
  const [overview, setOverview] = useState<StudioOverview>();
  useEffect(() => {
    // WHY: most activities show no phase badge; the overview is asked for only once there is a phase to name.
    if (!phase || overview) return undefined;
    let active = true;
    void getStudioOverview(auth).then((result) => {
      if (active && result.ok) setOverview(result.data);
    });
    return () => {
      active = false;
    };
  }, [phase, overview, auth]);
  return phase ? overview?.phases.find((item) => item.key === phase)?.label[locale] : undefined;
}

/**
 * The activity page's header.
 * @param props - The activity as the page last loaded it.
 * @returns The breadcrumb, the title and the badges.
 */
export function ActivityHeader({ detail }: { readonly detail: ContentDetail }) {
  const locale = useLocale();
  const lang = partLanguage(detail.language, locale);
  const phase = useActivityPhase(detail);
  const phaseName = usePhaseName(phase);
  const typeFill = typeSignal(detail.mainLibrary)?.fill;
  return (
    <header className="mb-6">
      <nav aria-label={t('activity.breadcrumbLabel', locale)} className="breadcrumb mb-3">
        <ol>
          <li>
            <Link href={HOME_PATH}>{t('home.activities', locale)}</Link>
          </li>
          <li>
            <Link href={activityPath(detail.id)} aria-current={CURRENT_PAGE} lang={lang}>
              {detail.title}
            </Link>
          </li>
        </ol>
      </nav>
      <h1 lang={lang}>{detail.title}</h1>
      <ul
        aria-label={t('activity.badgesLabel', locale)}
        className="m-0 flex list-none flex-wrap items-center gap-2 p-0"
      >
        <li>
          <StatusBadge status={detail.status} locale={locale} />
        </li>
        <li className={tagClass(typeFill)}>
          <ContentTypeIcon mainLibrary={detail.mainLibrary} small onSignal={typeFill !== undefined} />
          <span>{contentTypeName(detail.mainLibrary, locale)}</span>
        </li>
        {phaseName ? (
          <li className={tagClass(phaseSignal(phase ?? '')?.fill)}>
            <span>{phaseName}</span>
          </li>
        ) : null}
      </ul>
    </header>
  );
}
