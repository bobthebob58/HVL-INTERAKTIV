/**
 * ProblemReportPage — `/hjelp/problem`, «Har du problem med HVL Interaktiv?»: four questions, then an e-mail the
 * person sends from their own mail program to HVL's support address.
 *
 * Why: PROD-015 and D-156. The footer of every page links here when HVL has set an address, also from Canvas in a
 *      new tab (UD-007); the link names the page it came from (`?fra=`), which the report shows as a fact.
 * Spec: PROD-015, UD-013
 * Invariants:
 *   - The page a report names is only a plain path (`fromPath`); any other `fra` value is ignored.
 *   - Without a support address the page says that reporting is not set up and links to the help page.
 *   - The page sends nothing to the server and stores nothing; it renders the form and the address.
 * Collaborators: ../../../../features/problemReport/ProblemReportForm.tsx, ../../../../config/supportAddress.ts,
 *   ../../../../config/paths.ts, ../../../../i18n/requestLocale.ts.
 * Tests: apps/server/e2e/problemReport.e2e.test.ts, apps/server/a11y/ (the page is in `PLAIN_ROUTES`)
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { FROM_QUERY, HELP_PATH, infoHref } from '../../../../config/paths';
import { requestSupportAddress } from '../../../../config/supportAddress';
import { ProblemReportForm } from '../../../../features/problemReport/ProblemReportForm';
import { fromPath } from '../../../../features/problemReport/reportText';
import { requestLocale } from '../../../../i18n/requestLocale';
import { t } from '../../../../i18n/translate';

/**
 * The page title, "Har du problem med HVL Interaktiv? – HVL Interaktiv" (WCAG 2.4.2).
 * @returns The page metadata.
 */
export async function generateMetadata(): Promise<Metadata> {
  return { title: t('problem.title', await requestLocale()) };
}

/**
 * The problem report page.
 * @param props - The query, with the page the person came from.
 * @returns The page content.
 */
export default async function ProblemReportPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [locale, address, query] = await Promise.all([
    requestLocale(),
    requestSupportAddress(),
    searchParams,
  ]);
  return (
    <>
      <h1>{t('problem.title', locale)}</h1>
      {address ? (
        <ProblemReportForm address={address} from={fromPath(query[FROM_QUERY])} />
      ) : (
        <>
          <p>{t('problem.notSetUp', locale)}</p>
          <p>
            <Link href={infoHref(HELP_PATH, locale)}>{t('problem.helpLink', locale)}</Link>
          </p>
        </>
      )}
    </>
  );
}
