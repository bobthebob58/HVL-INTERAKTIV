/**
 * HelpPage — `/hjelp`, the help page the header links to on every page: how to create, check and publish an
 * activity, how to use it in Canvas, and where to get more help.
 *
 * Why: WCAG 3.2.6 (UD-013) wants help in the same place on every page; the header's Hjelp link leads here, also from
 *      Canvas (in a new tab). The steps follow the product's own flow (PROD-003, PROD-011). When HVL has set a support
 *      address, «Meir hjelp» ends with the way to report a problem with the service itself (PROD-015); the server's
 *      own pages, which have Hjelp but not the web app's footer, reach the report this way.
 * Spec: UD-013, PROD-003, PROD-011, PROD-015
 * Collaborators: ../../../components/TextSections.tsx, ../../../i18n/requestLocale.ts, ../../../i18n/translate.ts,
 *   ../../layout.tsx (title template), ../../../config/supportAddress.ts, ../../../config/paths.ts.
 * Tests: apps/web/test/components/TextSections.test.tsx, apps/server/test/web/webApp.browser.int.test.ts
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { TextSections } from '../../../components/TextSections';
import { HELP_PATH, problemHref } from '../../../config/paths';
import { requestSupportAddress } from '../../../config/supportAddress';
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
      <TextSections sections={HELP_SECTIONS} locale={locale} />
      {supportAddress ? (
        <p className="font-body">
          {t('help.problemLine', locale)}{' '}
          <Link href={problemHref(locale, HELP_PATH)}>{t('nav.problem', locale)}</Link>
        </p>
      ) : null}
    </>
  );
}
