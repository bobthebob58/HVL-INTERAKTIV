/**
 * SessionChangedAlert — tells the person that someone else is now signed in in this browser, that their last change
 * was not saved, and offers to reload the page.
 *
 * Why: a page repeats a request refused for its CSRF token only for the person it was opened by (D-177). When
 *      someone else signed in behind its cookie, the request stays refused; without a word the page would keep
 *      answering «Prøv igjen», which can never work.
 * Spec: AUTH-003, UD-003, UD-013
 * Invariants:
 *   - A11Y: the alert region is in the page from the start, so its text is read out when it appears; the message is
 *     an icon and text, never colour alone (UD-003), in the page's language (nn, nb, en).
 *   - Shows once the page is told (`SESSION_CHANGED_EVENT` of ../api/csrfRetry.ts), and stays until a reload.
 * Collaborators: ../api/csrfRetry.ts, ./PortalChrome.tsx, ./ErrorSummary.tsx (`ERROR_ICON`).
 * Tests: apps/web/test/components/SessionChangedAlert.test.tsx, apps/server/e2e/sessionChanged.e2e.test.ts
 */
'use client';

import { useEffect, useState } from 'react';
import { SESSION_CHANGED_EVENT } from '../api/csrfRetry';
import { useLocale } from '../i18n/LocaleContext';
import { t } from '../i18n/translate';
import { ERROR_ICON } from './ErrorSummary';

/**
 * The alert, empty until someone else's session answers behind the page's cookie.
 * @returns An alert region, with the message and a reload button once the page is told.
 */
export function SessionChangedAlert() {
  const locale = useLocale();
  const [changed, setChanged] = useState(false);
  useEffect(() => {
    const show = () => setChanged(true);
    window.addEventListener(SESSION_CHANGED_EVENT, show);
    return () => window.removeEventListener(SESSION_CHANGED_EVENT, show);
  }, []);
  return (
    <div role="alert">
      {changed ? (
        <div className="mb-4 border-l-4 border-hvl-feedback-incorrect-border p-3">
          <p className="m-0 font-bold">
            <span aria-hidden="true">{ERROR_ICON} </span>
            {t('session.changed', locale)}
          </p>
          <p className="mb-2 mt-1">{t('session.changedNote', locale)}</p>
          <button type="button" className="button-primary" onClick={() => window.location.reload()}>
            {t('session.reload', locale)}
          </button>
        </div>
      ) : null}
    </div>
  );
}
