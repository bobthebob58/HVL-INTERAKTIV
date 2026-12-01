/**
 * AdminPage — `/admin`: every activity with its owner, for admins only; archive, restore and hand over.
 *
 * Why: an admin sees who owns what and hands an activity over when a teacher leaves HVL (PROD-017, D-182, Q27). The
 *      page is a shell: its content comes from the Express API, which checks the admin role on every request (D-068).
 * Spec: PROD-017, UD-013
 * Invariants:
 *   - Titled "Administrasjon – HVL Interaktiv" (WCAG 2.4.2).
 * Collaborators: ../../../features/admin/AdminView.tsx, ../../layout.tsx (title template).
 * Tests: apps/web/test/features/AdminView.test.tsx, apps/server/a11y/axeArchiveAdmin.a11y.test.ts
 */
import type { Metadata } from 'next';
import { AdminView } from '../../../features/admin/AdminView';
import { requestLocale } from '../../../i18n/requestLocale';
import { t } from '../../../i18n/translate';

/**
 * The page title, "Administrasjon – HVL Interaktiv" (WCAG 2.4.2).
 * @returns The page metadata.
 */
export async function generateMetadata(): Promise<Metadata> {
  return { title: t('admin.pageTitle', await requestLocale()) };
}

/**
 * The admin page.
 * @returns The page content.
 */
export default function AdminPage() {
  return <AdminView />;
}
