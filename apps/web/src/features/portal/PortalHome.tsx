/**
 * PortalHome — the start page's content: a welcome band (D-183); the Feide login link when signed out; the person's
 * activities, the ways to start and plan by phase, their archived activities («Arkivert») and logout when signed in.
 *
 * Why: Feide login returns to `/` and logout ends there (AUTH-001, AUTH-003). Authors start from their own and
 *      co-authored activities (`GET /api/content`), with each one's status (PROD-003); learners find theirs in Canvas.
 * Spec: AUTH-001, AUTH-003, PROD-003, PROD-016
 * Invariants:
 *   - Logout is a POST form to `/auth/logout` carrying the session's CSRF token in the field `csrf` (D-057).
 *   - «Lag ny aktivitet», «Finn eit mønster» and «Planlegg etter fasane» are offered only to authors and admins; the
 *     server checks the role again. The band's heading is the page's one `h1`: «Velkomen tilbake» once signed in.
 *   - Nothing is shown about a person but their own activities (DATA-002).
 *   - Authors also get their archived activities with «Hent fram att» (./ArchivedList.tsx, D-181); a restore is said
 *     in the status region and reloads both lists; a refused one is shown in words with ✗. After an archive
 *     (`?arkivert=1`) the page says once where it went: the flag is taken off the address, so a reload does not repeat
 *     it, and a restore ends it. A press sends nothing while that restore is on its way, nor after it until a list
 *     arrives without it (../sharing/restoreGuard.ts). After it, focus moves to «Aktivitetane dine», since the
 *     pressed button has left the page (A11Y, WCAG 2.4.3). A list of archived activities that could not be fetched
 *     says so in words, as an alert (D-190).
 * Collaborators: ../../api/usePortalSession.ts, ../../api/contentApi.ts, ../../api/archiveApi.ts, ./ActivityList.tsx,
 *   ./ArchivedList.tsx, ./WelcomeBand.tsx, ./PhaseTiles.tsx, ../../components/LoginPrompt.tsx,
 *   ../../app/(portal)/page.tsx, ../../styles/pointerTouches.css (`.section-heading`).
 * Tests: apps/web/test/features/PortalHome.test.tsx, apps/web/test/features/ArchivedList.test.tsx,
 *   apps/web/test/features/StartPageLook.test.tsx, apps/web/test/features/RestoreOnce.test.tsx
 */
'use client';

import type { ArchivedContent, ContentSummary } from '@hvl-interaktiv/api-contract';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ApiAuth } from '../../api/apiRequest';
import { listArchivedContent, restoreContent } from '../../api/archiveApi';
import { listContent } from '../../api/contentApi';
import { isAuthor, type PortalSession } from '../../api/portalSession';
import { usePortalSession } from '../../api/usePortalSession';
import { LoginPrompt } from '../../components/LoginPrompt';
import { useAnnouncement } from '../../components/useAnnouncement';
import { ARCHIVED_QUERY, LOGOUT_PATH } from '../../config/paths';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';
import { createRestoreGuard } from '../sharing/restoreGuard';
import { SharingProblem } from '../sharing/SharingFeedback';
import { ActivityList } from './ActivityList';
import { ArchivedList } from './ArchivedList';
import { PhaseTiles } from './PhaseTiles';
import { StartActions, WelcomeBand } from './WelcomeBand';

/** The CSRF form field of `/auth/logout` (apps/server/src/auth/session/csrfToken.ts, `CSRF_PARAM`). */
export const LOGOUT_CSRF_FIELD = 'csrf';

/**
 * The logout button: a POST form with the CSRF token.
 * @param props - The session and its locale.
 * @returns The form.
 */
export function LogoutForm({ session }: { readonly session: PortalSession }) {
  const locale = useLocale();
  return (
    <form method="post" action={LOGOUT_PATH}>
      <input type="hidden" name={LOGOUT_CSRF_FIELD} value={session.csrfToken} />
      <button type="submit" className="button-secondary">
        {t('login.logout', locale)}
      </button>
    </form>
  );
}

/** Whether the address says an activity was just archived (`?arkivert=1`). */
const justArchived = (): boolean =>
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has(ARCHIVED_QUERY);

function SignedIn({ session }: { readonly session: PortalSession }) {
  const locale = useLocale();
  const author = isAuthor(session);
  const auth = useMemo<ApiAuth>(
    () => ({ kind: 'portal', csrfToken: session.csrfToken }),
    [session.csrfToken],
  );
  const [items, setItems] = useState<readonly ContentSummary[] | 'loading' | 'failed'>('loading');
  const [archived, setArchived] = useState<readonly ArchivedContent[] | 'failed'>([]);
  const [revision, setRevision] = useState(0);
  const [announcement, announce] = useAnnouncement();
  const [problem, setProblem] = useState<string>();
  const [archivedNotice, setArchivedNotice] = useState(justArchived);
  // WHY: a second press while a restore is on its way would be refused, and say «failed» after «restored».
  const [restoring] = useState(createRestoreGuard);
  // A11Y: the pressed button leaves the page with the restored activity; focus goes to the list it went back to.
  const activitiesHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // WHY: the notice is for the moment after an archive; a reload or a bookmark of the address must not repeat it.
    const url = new URL(window.location.href);
    if (!url.searchParams.has(ARCHIVED_QUERY)) return;
    url.searchParams.delete(ARCHIVED_QUERY);
    window.history.replaceState(window.history.state, '', url);
  }, []);
  useEffect(() => {
    let active = true;
    void listContent(auth).then((result) => {
      if (active) setItems(result.ok ? result.data.items : 'failed');
    });
    // PRIVACY: a learner has no activities of their own, so the archive is not asked for.
    if (author) {
      void listArchivedContent(auth).then((result) => {
        if (!active) return;
        if (!result.ok) return setArchived('failed');
        // WHY: a restored activity's button sends nothing until a list arrives that no longer holds it.
        restoring.listed(new Set(result.data.items.map((item) => item.id)));
        setArchived(result.data.items);
      });
    }
    return () => {
      active = false;
    };
  }, [auth, author, revision, restoring]);
  const restore = (item: ArchivedContent) => {
    if (!restoring.begin(item.id)) return;
    setProblem(undefined);
    void restoreContent(item.id, auth).then((result) => {
      if (!result.ok) {
        restoring.failed(item.id);
        return setProblem(result.error?.message ?? t('home.restoreFailed', locale, { title: item.title }));
      }
      restoring.sent(item.id);
      setArchivedNotice(false);
      activitiesHeading.current?.focus();
      announce(t('home.restored', locale, { title: item.title }));
      setRevision((value) => value + 1);
    });
  };
  return (
    <>
      {archivedNotice ? <p className="font-bold">{t('home.archivedNotice', locale)}</p> : null}
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <LogoutForm session={session} />
      </div>
      {author ? null : <p>{t('home.learner', locale)}</p>}
      <h2 ref={activitiesHeading} tabIndex={-1} className="section-heading">
        {t('home.activities', locale)}
      </h2>
      {items === 'loading' ? <p role="status">{t('common.loading', locale)}</p> : null}
      {items === 'failed' ? <p role="alert">{t('common.loadFailed', locale)}</p> : null}
      {Array.isArray(items) ? <ActivityList items={items} /> : null}
      {author ? <PhaseTiles /> : null}
      {archived === 'failed' ? (
        <p role="alert">{t('home.archivedFailed', locale)}</p>
      ) : (
        <ArchivedList items={archived} onRestore={restore} />
      )}
      {problem ? <SharingProblem text={problem} /> : null}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}

/**
 * The start page's content.
 * @returns The signed-out or signed-in view.
 */
export function PortalHome() {
  const locale = useLocale();
  const session = usePortalSession();
  const signedIn = session.status === 'signedIn' ? session.session : undefined;
  return (
    <>
      <WelcomeBand
        heading={t(signedIn ? 'home.welcomeBack' : 'site.name', locale)}
        intro={t('home.intro', locale)}
      >
        {signedIn && isAuthor(signedIn) ? <StartActions /> : null}
      </WelcomeBand>
      {session.status === 'loading' ? <p role="status">{t('common.loading', locale)}</p> : null}
      {session.status === 'error' ? <p role="alert">{t('common.loadFailed', locale)}</p> : null}
      {session.status === 'signedOut' ? (
        <LoginPrompt locale={locale} message={t('home.signedOut', locale)} />
      ) : null}
      {signedIn ? <SignedIn session={signedIn} /> : null}
    </>
  );
}
