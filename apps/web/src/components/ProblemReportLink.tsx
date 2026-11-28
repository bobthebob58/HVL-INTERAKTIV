/**
 * ProblemReportLink — «Har du problem med HVL Interaktiv?» in the footer: the problem report page, in the page's
 * language, naming the page the person is on.
 *
 * Why: a problem report says where the problem happened (PROD-015, D-156). The footer is the same on every page, so
 *      the link reads the page's path itself. In Canvas it opens in a new tab and says so, like «Hjelp» (UD-007): the
 *      launch in the frame is kept, and a `mailto:` link works in a tab of its own.
 * Spec: PROD-015, UD-013, UD-007
 * Invariants:
 *   - PRIVACY: only the path goes into the link (`usePathname`), never the query or the fragment, so never an `ltik`.
 *   - Shown only when HVL has set a support address; ./SiteFooter.tsx decides.
 * Collaborators: ./SiteFooter.tsx, ./ExternalLink.tsx, ../config/paths.ts (`problemHref`).
 * Tests: apps/web/test/components/SiteFooter.test.tsx
 */
'use client';

import { usePathname } from 'next/navigation';
import { problemHref } from '../config/paths';
import { t, type Locale } from '../i18n/translate';
import { ExternalLink } from './ExternalLink';

/**
 * The link to the problem report page.
 * @param props - The page locale and whether the page is inside Canvas.
 * @returns The link.
 */
export function ProblemReportLink({
  locale,
  inCanvas,
}: {
  readonly locale: Locale;
  readonly inCanvas: boolean;
}) {
  const path = usePathname();
  return (
    <ExternalLink
      href={problemHref(locale, path)}
      locale={locale}
      newTab={inCanvas}
      external={false}
      className="link-target"
    >
      {t('nav.problem', locale)}
    </ExternalLink>
  );
}
