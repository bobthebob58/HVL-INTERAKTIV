/**
 * AdminView — the admin page's content: its heading and introduction, and for an admin the list of every activity.
 *
 * Why: the admin page (PROD-017, D-182) is for admins only; anyone else is told so in words, and the list is never
 *      asked for. The server checks the admin role again on every request.
 * Spec: PROD-017, UD-013
 * Invariants:
 *   - Signed out: the Feide login link back to `/admin`; signed in without the admin role: one sentence as an alert.
 *   - PRIVACY: the introduction says the page shows no learner's answers or results.
 * Collaborators: ../../components/AuthorGate.tsx, ./AdminWorkspace.tsx, ../../app/(portal)/admin/page.tsx.
 * Tests: apps/web/test/features/AdminView.test.tsx
 */
'use client';

import { AuthorGate } from '../../components/AuthorGate';
import { ADMIN_PATH } from '../../config/paths';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';
import { AdminWorkspace } from './AdminWorkspace';

/**
 * The admin page's content.
 * @returns The heading, and the workspace for an admin.
 */
export function AdminView() {
  const locale = useLocale();
  return (
    <>
      <h1>{t('admin.heading', locale)}</h1>
      <AuthorGate returnTo={ADMIN_PATH} adminOnly>
        {() => (
          <>
            <p>{t('admin.intro', locale)}</p>
            <AdminWorkspace />
          </>
        )}
      </AuthorGate>
    </>
  );
}
