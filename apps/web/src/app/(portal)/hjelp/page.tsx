/**
 * HelpPage — `/hjelp`, the help page the header links to on every page: how to create an activity, which type suits
 * which purpose, how to put several tasks together, how to bring in H5P made elsewhere, how to check and publish,
 * how to use an activity in Canvas, and where to get more help.
 *
 * Why: WCAG 3.2.6 (UD-013) wants help in the same place on every page; the header's Hjelp link leads here, also from
 *      Canvas (in a new tab). The page guides the choice of type and the way into Canvas (PROD-018, D-198), and its
 *      steps follow the product's own flow (PROD-003, PROD-011). When HVL has set a support address, «Meir hjelp»
 *      ends with the way to report a problem with the service itself (PROD-015); the server's own pages, which have
 *      Hjelp but not the web app's footer, reach the report this way.
 * Spec: UD-013, PROD-018, PROD-003, PROD-011, PROD-015
 * Collaborators: ../../../features/info/HelpSections.tsx, ../../../features/info/helpSections.ts,
 *   ../../../i18n/requestLocale.ts, ../../../i18n/translate.ts, ../../layout.tsx (title template),
 *   ../../../config/supportAddress.ts, ../../../config/paths.ts.
 * Tests: apps/web/test/features/HelpSections.test.tsx, apps/server/test/web/helpPage.browser.int.test.ts,
 *   apps/server/test/web/webApp.browser.int.test.ts
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { HELP_PATH, problemHref } from '../../../config/paths';
import { requestSupportAddress } from '../../../config/supportAddress';
import { HelpSections } from '../../../features/info/HelpSections';
import { HELP_SECTIONS } from '../../../features/info/helpSections';
import { requestLocale } from '../../../i18n/requestLocale';
import { t } from '../../../i18n/translate';

/**
 * The page title, "Hjelp – HVL Interaktiv" (WCAG 2.4.2).
 * @returns The page metadata.
 */
export async function generateMetadata(): Promise<Metadata> {
  return { title: t('nav.help', await requestLocale()) };
}

/**
 * The help page.
 * @returns The page content.
 */
export default async function HelpPage() {
  const [locale, supportAddress] = await Promise.all([requestLocale(), requestSupportAddress()]);
  return (
    <>
      <h1>{t('help.title', locale)}</h1>
      <p className="font-body">{t('help.intro', locale)}</p>
      <HelpSections sections={HELP_SECTIONS} locale={locale} />
      {supportAddress ? (
        <p className="font-body">
          {t('help.problemLine', locale)}{' '}
          <Link href={problemHref(locale, HELP_PATH)}>{t('nav.problem', locale)}</Link>
        </p>
      ) : null}
    </>
  );
}
