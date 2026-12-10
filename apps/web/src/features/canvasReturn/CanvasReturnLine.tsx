/**
 * CanvasReturnLine — the line under the header of every page in a tab that the teacher opened from the Canvas
 * picker: what to do here, and, once the activity is published, to go back to the Canvas tab, where it waits at the
 * top of the list.
 *
 * Why: the making route opens in a new tab beside Canvas (D-201); without a word, a teacher who has published does
 *      not know that the Canvas tab is where the activity is placed.
 * Spec: PROD-001, LTI-005, UD-003, UD-013
 * Invariants:
 *   - Only in a tab marked as coming from Canvas (./canvasReturnFlag.ts); any other tab gets nothing, not even an
 *     empty region, so the pages of the portal keep one status region each.
 *   - Once marked, the line stays while the page frame does (moves between pages keep it), so a browser that refuses
 *     the tab's memory shows it until the next full page load, such as the return from the Feide login.
 *   - A11Y: in a marked tab the status region is in the page from its first showing in the browser, so the published
 *     wording is read out when it comes, once (`role="status"`, polite). The line before it is plain text.
 *   - A11Y: words carry the meaning; the info colours and the icon only group it (UD-003). Text in the page's language.
 * Collaborators: ./canvasReturnFlag.ts, ./useCanvasPublishedSignal.ts, ../../components/PortalChrome.tsx,
 *   ../../components/infoIcon.ts (`INFO_ICON`).
 * Tests: apps/web/test/features/canvasReturn.test.tsx
 */
'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { INFO_ICON } from '../../components/infoIcon';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';
import { readCanvasReturn } from './canvasReturnFlag';
import { CANVAS_PUBLISHED_EVENT } from './useCanvasPublishedSignal';

const LINE_CLASS =
  'mb-4 border-l-4 border-hvl-primary-dark bg-hvl-feedback-info-bg p-3 text-hvl-feedback-info-fg';
const noSubscription = () => () => undefined;
const fromCanvas = () => readCanvasReturn(window.location.search);
// WHY: the tab's memory exists only in the browser, so the server's page has no line and the browser adds it.
const notOnServer = () => false;

/**
 * The line for a tab that came from Canvas.
 * @returns The line and the status region in a tab that came from Canvas, else nothing.
 */
export function CanvasReturnLine() {
  const locale = useLocale();
  const marked = useSyncExternalStore(noSubscription, fromCanvas, notOnServer);
  // WHY: the address says `kjelde=canvas` on the first page only; without the tab's memory the frame remembers it.
  const [seen, setSeen] = useState(false);
  if (marked && !seen) setSeen(true);
  const [published, setPublished] = useState(false);
  useEffect(() => {
    const heard = () => setPublished(true);
    window.addEventListener(CANVAS_PUBLISHED_EVENT, heard);
    return () => window.removeEventListener(CANVAS_PUBLISHED_EVENT, heard);
  }, []);
  if (!marked && !seen) return null;
  return (
    <>
      {published ? null : (
        <p className={LINE_CLASS}>
          <span aria-hidden="true">{INFO_ICON} </span>
          {t('canvasReturn.line', locale)}
        </p>
      )}
      <div role="status">
        {published ? (
          <p className={LINE_CLASS}>
            <span aria-hidden="true">{INFO_ICON} </span>
            {t('canvasReturn.published', locale)}
          </p>
        ) : null}
      </div>
    </>
  );
}
