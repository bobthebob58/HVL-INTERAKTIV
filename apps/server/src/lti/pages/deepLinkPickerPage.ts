/**
 * deepLinkPickerPage — the HTML of the Deep Linking picker: the author's activities as a list of choices, and, where
 * it can work, the «Lag ny aktivitet» (Create a new activity) box that opens the portal's making route in a
 * new tab (D-201).
 *
 * Why: LTI-005 lets a teacher pick activities in Canvas. The page is a small server-rendered form (D-048);
 *      its script (./client/deepLinkPicker.js) sends the choice with the ltik (the LTI launch token) as a
 *      Bearer token and posts the signed answer to Canvas. Express renders it with the design-token CSS,
 *      not the web app: its form post to Canvas works, and a web-app picker would add nothing for the
 *      teacher (D-067). With the box, a second script (./client/deepLinkRefresh.js) updates the list
 *      region when the teacher comes back.
 * Spec: LTI-005, PROD-005, LTI-003, UD-013, LTI-013, PROD-001
 * Invariants:
 *   - The list region (./deepLinkPickerList.ts) holds the form or the sentence that there are no activities; the
 *     error summary and the `role="status"` region are outside it and always there, so an update keeps them and a
 *     list that was empty can be chosen from after one.
 *   - The graded placement says the points are formative, never exam evidence (D-115).
 *   - The formative-use notice (PROD-011) is shown unless the teacher dismissed its current version; its button
 *     carries that version for ./client/deepLinkPicker.js.
 *   - Errors go into the summary right below the heading (`#deep-link-errors`, hidden until the script fills it),
 *     which links to the field it is about; the choices' fieldset names it with `aria-describedby` (UD-013).
 *   - The page has the Hjelp (Help) header, opening a new tab, when the route passes `help` (the web app
 *     runs, UD-013).
 *   - The box, its stylesheet and its update scripts come only with `create` (../deepLinking/deepLinkCreateOffer.ts);
 *     the scripts load before the picker script, which hands the update script the ltik.
 *   - The scripts load in the head, not deferred, so they run before the page is drawn and every control works
 *     from the moment it shows (D-218).
 *   - Every text comes from the locale files; every value is escaped (`markup`).
 * Collaborators: ../deepLinking/deepLinkRoutes.ts, ./deepLinkPickerList.ts, ./deepLinkCreateBox.ts,
 *   ./client/deepLinkPicker.js, ./client/deepLinkRefresh.js, ./client/deepLinkListMerge.js, ../../http/pages/htmlPage.ts,
 *   ../../http/pages/helpLink.ts, ../../http/pages/assets/deepLinkCreate.css.
 * Tests: apps/server/test/lti/pages/deepLinkPickerPage.test.ts, apps/server/test/lti/pages/deepLinkPicker.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkPickerNoScore.test.ts, apps/server/test/lti/pages/deepLinkRefresh.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkPickerMessages.test.ts,
 *   apps/server/test/lti/pages/deepLinkPickerGone.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkPickerFirstMoment.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkPickerEarlyPress.browser.test.ts,
 *   apps/server/test/lti/deepLinking/deepLinkCreateOffer.int.test.ts
 */
import type { HelpLink } from '../../http/pages/helpLink.js';
import { htmlPage, markup, type SafeHtml } from '../../http/pages/htmlPage.js';
import { DEEP_LINK_CREATE_STYLESHEET } from '../../http/pages/pageAssetRoutes.js';
import { t, type Locale } from '../../i18n/translate.js';
import type { PickerActivity } from '../deepLinking/deepLinkActivities.js';
import type { CreateOffer } from '../deepLinking/deepLinkCreateOffer.js';
import { deepLinkCreateBox } from './deepLinkCreateBox.js';
import { pickerListRegion } from './deepLinkPickerList.js';

/** The picker's script, served by ../play/ltiPlayRoutes.ts. */
export const DEEP_LINK_PICKER_SCRIPT = '/static/lti/deepLinkPicker.js';

/** The script that updates the list region (D-201), served with the picker's script. */
export const DEEP_LINK_REFRESH_SCRIPT = '/static/lti/deepLinkRefresh.js';

/** The script that merges an updated list region into the page (D-201), which the update script calls. */
export const DEEP_LINK_MERGE_SCRIPT = '/static/lti/deepLinkListMerge.js';

/** Where the picker's script sends the choice. */
export const DEEP_LINK_RESPONSE_PATH = '/lti/deeplink/response';

/** Where the update script asks for the list region (../deepLinking/deepLinkListRoute.ts). */
export const DEEP_LINK_LIST_PATH = '/lti/deeplink/list';

/** What the picker shows. */
export interface DeepLinkPickerInput {
  readonly locale: Locale;
  /** Own and co-authored activities (./deepLinkActivities.ts). */
  readonly activities: readonly PickerActivity[];
  /** The platform accepts several items. */
  readonly multiple: boolean;
  /** The placement creates a gradebook column (`assignment_selection`). */
  readonly graded: boolean;
  /** The current version of the formative-use notice, or undefined when the teacher dismissed it. */
  readonly noticeVersion?: number;
  /** The header's Hjelp link, when the web app runs (../../http/pages/helpLink.ts). */
  readonly help?: HelpLink | undefined;
  /** The «Lag ny aktivitet» box, where it can work (D-201). */
  readonly create?: CreateOffer | undefined;
}

/** The marker before each problem in the error summary (✗), as in the web app; the text carries the meaning. */
const ERROR_ICON = '✗';

/**
 * The formative-use notice (PROD-011), dismissible.
 * @param locale - The page language.
 * @param version - The notice version the dismiss button records.
 * @returns The notice markup.
 */
function formativeNotice(locale: Locale, version: number): SafeHtml {
  return markup`<section class="hvl-notice" id="formative-notice" aria-labelledby="formative-notice-title">
<h2 id="formative-notice-title">${t('notice.formativeUse.title', {}, locale)}</h2>
<p>${t('notice.formativeUse.body', {}, locale)}</p>
<button type="button" data-notice-version="${version}">${t('notice.formativeUse.dismiss', {}, locale)}</button>
</section>`;
}

/**
 * The error summary, empty and hidden until ./client/deepLinkPicker.js reports a problem in it.
 * @param locale - The page language.
 * @returns The summary markup.
 */
function errorSummary(locale: Locale): SafeHtml {
  // A11Y: UD-013: a summary at the top that takes focus; the script links its problem to the field.
  return markup`<div id="deep-link-errors" class="hvl-error-summary" role="alert" tabindex="-1" aria-labelledby="deep-link-errors-title" hidden>
<h2 id="deep-link-errors-title">${t('deepLink.errorSummaryTitle', {}, locale)}</h2>
<ul><li><span aria-hidden="true">${ERROR_ICON} </span><span id="deep-link-error"></span></li></ul>
</div>`;
}

/**
 * The two messages for a chosen activity that is no longer offered (D-210), with and without its title, which the
 * picker's script takes from the page's own list. They say to update the list only where the box has the button.
 * WHY: where several can be ticked, ticking another activity does not untick the refused one, and an update keeps
 *      a ticked activity the list no longer holds; so there the advice starts with clearing the choices.
 */
function goneTexts(locale: Locale, refresh: boolean, multiple: boolean): Record<string, string> {
  const advice = multiple ? 'deepLink.gone.refreshMultiple' : 'deepLink.gone.refresh';
  const next = t(refresh ? advice : 'deepLink.gone.reopen', {}, locale);
  return {
    'msg-gone': `${t('deepLink.gone.untitled', {}, locale)} ${next}`,
    'msg-gone-titled': `${t('deepLink.gone.titled', {}, locale)} ${next}`,
  };
}

/** The texts the update script shows, from the locale files (./client/deepLinkRefresh.js). */
const refreshTexts = (locale: Locale): Record<string, string> => ({
  'list-url': DEEP_LINK_LIST_PATH,
  'msg-new': t('deepLink.newTag', {}, locale),
  'msg-chosen': t('deepLink.refresh.chosen', {}, locale),
  'msg-updated-new': t('deepLink.refresh.updatedNew', {}, locale),
  'msg-updated': t('deepLink.refresh.updated', {}, locale),
  'msg-unchanged': t('deepLink.refresh.unchanged', {}, locale),
  'msg-refresh-failed': t('deepLink.refresh.failed', {}, locale),
});

/**
 * Builds the picker page.
 * @param input - Language, activities, whether several may be chosen, whether the placement is graded, and the box.
 * @returns The HTML document.
 */
export function deepLinkPickerPage(input: DeepLinkPickerInput): string {
  const { locale, activities, multiple, graded, create } = input;
  const title = t('deepLink.title', {}, locale);
  // PEDAGOGY: H5P scores are formative; the teacher is told before Canvas makes an assignment of them.
  const gradedNote = graded ? markup`<p>${t('deepLink.graded', {}, locale)}</p>` : undefined;
  const notice = input.noticeVersion === undefined ? undefined : formativeNotice(locale, input.noticeVersion);
  const main = markup`<h1 tabindex="-1">${title}</h1>
${errorSummary(locale)}
${notice}
<p>${t(multiple ? 'deepLink.introMultiple' : 'deepLink.intro', {}, locale)}</p>
${gradedNote}
<noscript><p>${t('page.noscript', {}, locale)}</p></noscript>
${create ? deepLinkCreateBox(locale, create) : undefined}
${pickerListRegion({ locale, activities, multiple, joined: create?.joined })}
<p id="deep-link-status" role="status"></p>`;
  return htmlPage(
    {
      locale,
      title,
      main,
      help: input.help,
      stylesheets: create ? [DEEP_LINK_CREATE_STYLESHEET] : undefined,
      // WHY: a deferred script would run after the page is drawn, and a control pressed before it would not work.
      headScripts: create
        ? [DEEP_LINK_MERGE_SCRIPT, DEEP_LINK_REFRESH_SCRIPT, DEEP_LINK_PICKER_SCRIPT]
        : [DEEP_LINK_PICKER_SCRIPT],
      bodyData: {
        'response-url': DEEP_LINK_RESPONSE_PATH,
        'msg-sending': t('deepLink.sending', {}, locale),
        'msg-none': t('deepLink.noneChosen', {}, locale),
        'msg-failed': t('deepLink.failed', {}, locale),
        // WHY: placing a choice and updating the list can both meet a visit that has ended (401 or 403).
        'msg-ended': t('deepLink.visitEnded', {}, locale),
        ...goneTexts(locale, !!create, multiple),
        ...(create ? refreshTexts(locale) : {}),
      },
    },
    t('page.siteName', {}, locale),
  );
}
