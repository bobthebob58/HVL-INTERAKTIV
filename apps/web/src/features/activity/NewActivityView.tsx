/**
 * NewActivityView — the new-activity page (`/aktivitet/ny`): H5P's editor for a new activity, then the activity's
 * own page after the first save.
 *
 * Why: authors create activities in H5P's editor (H5P-002), framed from Express (`/h5p/new`, D-067). After the first
 *      save the editor reports the new activity's ID (`hvli:content-saved`), and the page moves to `/aktivitet/<id>`,
 *      where it can be checked and published (PROD-003). When a file that the form names is gone, the editor reports
 *      the save only when the author goes on or a later save has every file, so that its list of them can be read
 *      (apps/server/src/h5p/render/client/editorLostFiles.js). The formative-use notice is shown with the editor
 *      (PROD-011).
 *      An author can stay on this page after the first save. The next save can then meet the editor's question about a
 *      newer stored version (D-248), so the page answers the editor's dialog as the activity page does.
 *      The first thing an author does here is to choose a type, so the page links to the help page's section on
 *      which type suits what (PROD-018, D-198).
 * Spec: H5P-002, PROD-003, PROD-011, PROD-013, H5P-006, PROD-018
 * Invariants:
 *   - Only authors and admins get the editor; the server refuses everyone else again (`requireRole`).
 *   - The page navigates only to an ID that came from its own editor frame and looks like an activity ID.
 *   - The help link opens a new tab and says so: the editor below it holds work that is not saved yet.
 * Collaborators: ../../messaging/useEditorSaved.ts, ../../messaging/useEditorSaveChoice.ts,
 *   ../../components/H5pFrame.tsx, ../../components/FormativeUseNotice.tsx, ../../components/ExternalLink.tsx,
 *   ../../api/usePortalSession.ts,
 *   ./useFullPageLinks.ts (leaving asks about unsaved work), ./openNextPage.ts (the author may choose to stay),
 *   ../../app/(portal)/aktivitet/ny/page.tsx.
 * Tests: apps/web/test/features/NewActivityView.test.tsx
 */
'use client';

import { useMemo, useRef, useState } from 'react';
import { ApiAuthProvider } from '../../api/ApiAuthContext';
import type { ApiAuth } from '../../api/apiRequest';
import { isAuthor, type PortalSession } from '../../api/portalSession';
import { usePortalSession } from '../../api/usePortalSession';
import {
  activityPath,
  HELP_TYPES_ID,
  helpSectionHref,
  NEW_ACTIVITY_PATH,
  NEW_EDITOR_PATH,
} from '../../config/paths';
import { ExternalLink } from '../../components/ExternalLink';
import { H5pFrame } from '../../components/H5pFrame';
import { LoginPrompt } from '../../components/LoginPrompt';
import { FormativeUseNotice } from '../../components/FormativeUseNotice';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';
import { useEditorSaveChoice } from '../../messaging/useEditorSaveChoice';
import { useEditorSaved } from '../../messaging/useEditorSaved';
import { openNextPage } from './openNextPage';
import { EDIT_TAB_ID } from './tabs/EditTab';
import { useFullPageLinks } from './useFullPageLinks';

function Editor({
  session,
  onSaved,
  onCopied,
}: {
  readonly session: PortalSession;
  readonly onSaved: (id: string) => void;
  readonly onCopied: (id: string) => void;
}) {
  const locale = useLocale();
  const auth = useMemo<ApiAuth>(
    () => ({ kind: 'portal', csrfToken: session.csrfToken }),
    [session.csrfToken],
  );
  const frame = useRef<HTMLIFrameElement>(null);
  useEditorSaved(frame, onSaved);
  useEditorSaveChoice(frame, onCopied);
  return (
    <ApiAuthProvider auth={auth}>
      <FormativeUseNotice />
      <H5pFrame editor src={NEW_EDITOR_PATH} title={t('newActivity.frame', locale)} frameRef={frame} />
    </ApiAuthProvider>
  );
}

/**
 * The new-activity page's content.
 * @param props - Where to go after the first save; the browser's own navigation by default.
 * @returns The editor, or why it is not shown.
 */
export function NewActivityView({
  navigate = (path: string) => window.location.assign(path),
}: {
  readonly navigate?: (path: string) => void;
}) {
  const locale = useLocale();
  const session = usePortalSession();
  useFullPageLinks();
  const [opening, setOpening] = useState('');
  const open = (path: string, text: string) => {
    setOpening(text);
    openNextPage(path, navigate, () => setOpening(''));
  };
  const onSaved = (contentId: string) => open(activityPath(contentId), t('newActivity.opening', locale));
  const onCopied = (copyId: string) =>
    open(activityPath(copyId, EDIT_TAB_ID), t('safeEditing.openingCopy', locale));
  return (
    <>
      <h1>{t('newActivity.title', locale)}</h1>
      {session.status === 'loading' ? <p role="status">{t('common.loading', locale)}</p> : null}
      {session.status === 'error' ? <p role="alert">{t('common.loadFailed', locale)}</p> : null}
      {session.status === 'signedOut' ? (
        <LoginPrompt locale={locale} message={t('login.required', locale)} returnTo={NEW_ACTIVITY_PATH} />
      ) : null}
      {session.status === 'signedIn' && !isAuthor(session.session) ? (
        <p role="alert">{t('newActivity.notAllowed', locale)}</p>
      ) : null}
      {session.status === 'signedIn' && isAuthor(session.session) ? (
        <>
          <p>
            {t('newActivity.intro', locale)}{' '}
            <ExternalLink
              href={helpSectionHref(locale, HELP_TYPES_ID)}
              locale={locale}
              newTab
              external={false}
            >
              {t('help.typesHeading', locale)}
            </ExternalLink>
          </p>
          <p role="status">{opening}</p>
          <Editor session={session.session} onSaved={onSaved} onCopied={onCopied} />
        </>
      ) : null}
    </>
  );
}
