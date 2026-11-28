/**
 * SiteFooter — the band at the bottom of every page, with the **Personvern** link to the privacy notice and, when HVL
 * has set a support address, «Har du problem med HVL Interaktiv?».
 *
 * Why: DATA-006 asks the player footer to link to a short privacy notice, and students meet the player in Canvas
 *      as well as in the portal. In Canvas (`inCanvas`) the link opens in a new tab, says so, and keeps the launch in
 *      the frame (UD-007).
 * Spec: DATA-006, UD-007, UD-013, PROD-015
 * Invariants:
 *   - The footer is the `contentinfo` landmark; its links are in a labelled `nav`.
 *   - The privacy link is on every page, in the same place, and carries the page's locale: the notice opened in a new
 *     tab from Canvas has no launch to take the language from (DATA-006, ../config/paths.ts `infoHref`).
 *   - The problem report link follows it on every page when `supportAddress` is set, and is absent otherwise
 *     (PROD-015, D-156).
 * Collaborators: ./PortalChrome.tsx, ../features/lti/LtiChrome.tsx, ./ExternalLink.tsx, ./ProblemReportLink.tsx,
 *   ../app/(portal)/personvern.
 * Tests: apps/web/test/components/SiteFooter.test.tsx
 */
import { infoHref, PRIVACY_PATH } from '../config/paths';
import { t, type Locale } from '../i18n/translate';
import { ExternalLink } from './ExternalLink';
import { ProblemReportLink } from './ProblemReportLink';

/**
 * The site footer.
 * @param props - The locale, whether the page is inside Canvas, and HVL's support address when one is set.
 * @returns The `contentinfo` landmark.
 */
export function SiteFooter({
  locale,
  inCanvas = false,
  supportAddress,
}: {
  readonly locale: Locale;
  readonly inCanvas?: boolean;
  readonly supportAddress?: string;
}) {
  return (
    <footer className="mt-8 bg-hvl-band text-hvl-ink">
      <nav aria-label={t('site.footerNav', locale)} className="mx-auto max-w-6xl px-4 py-4">
        <ul className="m-0 flex list-none flex-wrap gap-4 p-0">
          <li>
            <ExternalLink
              href={infoHref(PRIVACY_PATH, locale)}
              locale={locale}
              newTab={inCanvas}
              external={false}
              className="link-target"
            >
              {t('nav.privacy', locale)}
            </ExternalLink>
          </li>
          {supportAddress ? (
            <li>
              <ProblemReportLink locale={locale} inCanvas={inCanvas} />
            </li>
          ) : null}
        </ul>
      </nav>
    </footer>
  );
}
