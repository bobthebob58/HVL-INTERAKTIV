/**
 * SessionChangedAlert — tells the person that someone else is now signed in in this browser, that their last change
 * was not saved, and offers to reload the page.
 *
 * Why: a page repeats a request refused for its CSRF token only when the server says the session is still the
 *      person's the page was opened by (D-177). When someone else signed in behind its cookie, the request stays
 *      refused; without a word the page would keep answering «Prøv igjen», which can never work.
 * Spec: AUTH-003, UD-003, UD-013
 * Invariants:
 *   - A11Y: the alert region is in the page from the start, so its text is read out when it appears; each refusal
 *     puts the message in anew, so a second one is read out too, and it is scrolled into view. The message is an
 *     icon and text, never colour alone (UD-003), in the page's language (nn, nb, en).
 *   - Shows once the page is told (`SESSION_CHANGED_EVENT` of ../api/csrfRetry.ts), on that page only: it is gone
 *     for good when the person goes to another page, which has read the session anew, or when a later request is
 *     repeated for the person's own session (`SESSION_SAME_EVENT`).
 * Collaborators: ../api/csrfRetry.ts, ./PortalChrome.tsx, ./ErrorSummary.tsx (`ERROR_ICON`).
 * Tests: apps/web/test/components/SessionChangedAlert.test.tsx, apps/server/e2e/sessionChanged.e2e.test.ts
 */
'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SESSION_CHANGED_EVENT, SESSION_SAME_EVENT } from '../api/csrfRetry';
import { useLocale } from '../i18n/LocaleContext';
import { t } from '../i18n/translate';
import { ERROR_ICON } from './ErrorSummary';

/** On which page the alert was raised, and how many times. */
interface Told {
  readonly path: string | null;
  readonly times: number;
}

/**
 * The alert, empty until someone else's session answers behind the page's cookie.
 * @returns An alert region, with the message and a reload button once the page is told.
 */
export function SessionChangedAlert() {
  const locale = useLocale();
  const path = usePathname();
  const [told, setTold] = useState<Told>();
  const message = useRef<HTMLDivElement>(null);
  // WHY: an alert raised on one page is forgotten on the next, so it does not come back on the way back.
  if (told !== undefined && told.path !== path) setTold(undefined);
  useEffect(() => {
    const show = () => setTold((was) => ({ path, times: (was?.path === path ? was.times : 0) + 1 }));
    const clear = () => setTold(undefined);
    window.addEventListener(SESSION_CHANGED_EVENT, show);
    window.addEventListener(SESSION_SAME_EVENT, clear);
    return () => {
      window.removeEventListener(SESSION_CHANGED_EVENT, show);
      window.removeEventListener(SESSION_SAME_EVENT, clear);
    };
  }, [path]);
  const shown = told !== undefined && told.path === path;
  useEffect(() => {
    if (shown) message.current?.scrollIntoView?.({ block: 'nearest' });
  }, [shown, told?.times]);
  return (
    <div role="alert">
      {shown ? (
        <div
          key={told.times}
          ref={message}
          className="mb-4 border-l-4 border-hvl-feedback-incorrect-border p-3"
        >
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
