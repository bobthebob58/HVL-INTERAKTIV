/**
 * deepLinkCreateBox — the picker's «Lag ny aktivitet» (Create a new activity) box: a link to the portal's
 * making route in a new tab, the line for a teacher's first time, and the button that updates the list
 * (D-201).
 *
 * Why: LTI-005 (b) lets a teacher make a new activity from the picker. The making route needs a Feide login and room
 *      for the editor, which Canvas's frame cannot give, so it opens in a new tab of the portal; the list below
 *      updates when the teacher comes back (./client/deepLinkRefresh.js).
 * Spec: LTI-005, PROD-001, UD-013, UD-007
 * Invariants:
 *   - The link carries the page's language and `kjelde=canvas`, never the ltik (LTI-003).
 *   - It opens a new tab with `rel="noopener noreferrer"` and says so in words for screen readers, as the
 *     Hjelp (Help) link does (../../http/pages/htmlPage.ts); the arrow is hidden from them.
 *   - The first-time line is shown only while the launch's account is not joined to a Feide account.
 *   - The update says what it did in its own status line under «Oppdater lista» (Update the list), where the
 *     teacher looks; the picker's status line by «Legg inn i Canvas» (Add to Canvas) is for sending (UD-013).
 *   - Every text comes from the locale files; every value is escaped (`markup`).
 * Collaborators: ./deepLinkPickerPage.ts, ../deepLinking/deepLinkCreateOffer.ts, ./client/deepLinkRefresh.js.
 * Tests: apps/server/test/lti/pages/deepLinkCreateBox.test.ts, apps/server/test/lti/pages/deepLinkPickerPage.test.ts
 */
import { markup, type SafeHtml } from '../../http/pages/htmlPage.js';
import { t, type Locale } from '../../i18n/translate.js';
import type { CreateOffer } from '../deepLinking/deepLinkCreateOffer.js';

/** The portal's making route: the pattern catalogue (apps/web `/laeringsdesign`). */
export const CREATE_PATH = '/laeringsdesign';

/**
 * Builds the box.
 * @param locale - The page language, which the new tab starts in.
 * @param offer - Whether the launch's account is joined to a Feide account.
 * @returns The box markup.
 */
export function deepLinkCreateBox(locale: Locale, offer: CreateOffer): SafeHtml {
  // PEDAGOGY: the teacher learns before leaving that the new activity comes back to this list.
  const firstTime = offer.joined
    ? undefined
    : markup`<p id="deep-link-first-time">${t('deepLink.create.firstTime', {}, locale)}</p>`;
  // SECURITY: the new tab cannot reach this window and gets no Referer; its address holds no ltik (LTI-003, D-201).
  return markup`<section class="hvl-create-box" aria-labelledby="deep-link-create-title">
<h2 id="deep-link-create-title">${t('deepLink.create.title', {}, locale)}</h2>
<p>${t('deepLink.create.body', {}, locale)}</p>
<p><a class="hvl-link-button" href="${CREATE_PATH}?lang=${locale}&amp;kjelde=canvas" target="_blank" rel="noopener noreferrer" data-create-link>${t('deepLink.create.link', {}, locale)}<span aria-hidden="true"> ↗</span><span class="hvl-visually-hidden"> ${t('page.help.newTab', {}, locale)}</span></a></p>
${firstTime}
<p><button type="button" id="deep-link-refresh">${t('deepLink.create.refresh', {}, locale)}</button></p>
<p id="deep-link-refresh-status" role="status"></p>
</section>`;
}
