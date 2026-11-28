/**
 * PortalLayout — wraps every portal page (start page, activity pages, help, privacy) in the portal chrome.
 *
 * Why: the route group `(portal)` gives these pages the same header with **Hjelp** (UD-013), the `main#main` skip link
 *      target (UD-006) and the footer with **Personvern** (DATA-006), without changing their addresses. The Canvas
 *      page (`/app/play`) has its own chrome, whose links open in a new tab. The footer's problem report link needs
 *      HVL's support address, which Express passes with the request (PROD-015).
 * Spec: UD-006, UD-013, DATA-006, PROD-015
 * Collaborators: ../../components/PortalChrome.tsx, ../../i18n/requestLocale.ts, ../../config/supportAddress.ts.
 * Tests: apps/server/test/web/webPages.browser.int.test.ts
 */
import type { ReactNode } from 'react';
import { PortalChrome } from '../../components/PortalChrome';
import { requestSupportAddress } from '../../config/supportAddress';
import { requestLocale } from '../../i18n/requestLocale';

/**
 * The portal layout.
 * @param props - The page.
 * @returns The page inside the portal chrome.
 */
export default async function PortalLayout({ children }: { readonly children: ReactNode }) {
  const [locale, supportAddress] = await Promise.all([requestLocale(), requestSupportAddress()]);
  return (
    <PortalChrome locale={locale} supportAddress={supportAddress}>
      {children}
    </PortalChrome>
  );
}
