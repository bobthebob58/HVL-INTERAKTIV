/**
 * deepLinkPickerList — the picker's list region: the author's activities as radio buttons or checkboxes in a form,
 * or a text that there are none to choose. The page and the list route render it with this one function (D-201).
 *
 * Why: LTI-005 lets a teacher pick activities in Canvas, and since D-201 the list updates after the teacher made one
 *      in another tab. Rendering the region in one place means the update shows a draft, a no-score note and a
 *      choice exactly as the page does; the browser only swaps parts of it in (./client/deepLinkRefresh.js).
 * Spec: LTI-005, PROD-005, LTI-012, UD-013
 * Invariants:
 *   - The region is one `<div id="deep-link-list">`; the update script refuses an answer without it at the root.
 *   - An input's ID follows its activity (`activity-<id>`), not its place, so an update that adds or moves items
 *     never gives an ID to another activity; notes take the input's ID plus `-draft` or `-no-score`.
 *   - Checkboxes only when the platform accepts several items, else radio buttons.
 *   - Drafts are listed but disabled, with the reason in text tied to the input (D-061; not by colour alone).
 *   - An activity that can never send Canvas a score says so and why, tied to its input like a draft's reason (D-115).
 *   - The text for an empty list never says that the author has made nothing: the list holds the launch's account
 *     only, and what the author made in the portal belongs to another account until the two are joined (D-063). It
 *     says that they may not be joined, and who can help, unless the caller knows that they are (D-244).
 *   - Every text comes from the locale files; every value is escaped (`markup`).
 * Collaborators: ./deepLinkPickerPage.ts, ../deepLinking/deepLinkListRoute.ts, ./client/deepLinkRefresh.js.
 * Tests: apps/server/test/lti/pages/deepLinkPickerPage.test.ts, apps/server/test/lti/pages/deepLinkEmptyList.test.ts,
 *   apps/server/test/lti/pages/deepLinkPickerNoScore.test.ts,
 *   apps/server/test/lti/deepLinking/deepLinkList.int.test.ts, apps/server/test/lti/pages/deepLinkRefresh.browser.test.ts
 */
import { markup, type SafeHtml } from '../../http/pages/htmlPage.js';
import { t, type Locale } from '../../i18n/translate.js';
import type { PickerActivity } from '../deepLinking/deepLinkActivities.js';

/** The ID of the list region, which the update script swaps parts of. */
export const DEEP_LINK_LIST_ID = 'deep-link-list';

/** What the list region shows. */
export interface PickerListInput {
  readonly locale: Locale;
  /** Own and co-authored activities, newest first (../deepLinking/deepLinkActivities.ts). */
  readonly activities: readonly PickerActivity[];
  /** The platform accepts several items. */
  readonly multiple: boolean;
  /** The launch's account is known to be joined to a Feide account (../deepLinking/deepLinkCreateOffer.ts). */
  readonly joined?: boolean | undefined;
}

/**
 * The note that Canvas will get no score from an activity (D-115), with its ID for `aria-describedby`.
 * @param activity - The listed activity; only one with `noScore` gets a note.
 * @param id - The activity's input ID.
 * @param locale - The page language.
 * @returns The note's ID and markup, or undefined.
 */
function noScoreNote(
  activity: PickerActivity,
  id: string,
  locale: Locale,
): { readonly id: string; readonly html: SafeHtml } | undefined {
  if (!activity.noScore) return undefined;
  const noteId = `${id}-no-score`;
  // PEDAGOGY: the teacher learns before placing it that the gradebook column will stay empty, and how to change that.
  return {
    id: noteId,
    html: markup` <span id="${noteId}">${t(`deepLinkGrading.noScore.${activity.noScore}`, {}, locale)}</span>`,
  };
}

/** One activity as a list item with its input, label and notes. */
function choice(activity: PickerActivity, type: 'checkbox' | 'radio', locale: Locale): SafeHtml {
  // WHY: the ID follows the activity, so an updated list keeps each input's ID, choice and focus (D-201).
  const id = `activity-${activity.id}`;
  const note = noScoreNote(activity, id, locale);
  if (activity.selectable) {
    const described = note ? markup` aria-describedby="${note.id}"` : undefined;
    return markup`<li><input type="${type}" name="contentId" id="${id}" value="${activity.id}"${described}>
<label for="${id}">${activity.title}</label>${note?.html}</li>`;
  }
  // A11Y: the reason a draft cannot be chosen is read out with the disabled input, not shown by greying alone.
  const describedBy = note ? `${id}-draft ${note.id}` : `${id}-draft`;
  return markup`<li><input type="${type}" name="contentId" id="${id}" value="${activity.id}" disabled aria-describedby="${describedBy}">
<label for="${id}">${activity.title}</label> <span id="${id}-draft">(${t('deepLink.draft', {}, locale)})</span>${note?.html}</li>`;
}

/** The text of an empty list: nothing to choose, and where the activities made in the portal may be. */
function emptyText(locale: Locale, joined: boolean | undefined): SafeHtml {
  const nothing = t('deepLink.empty', {}, locale);
  // WHY: with the accounts joined, the list holds what was made in the portal too, so this advice would be untrue.
  if (joined) return markup`<p>${nothing}</p>`;
  return markup`<p>${nothing} ${t('deepLink.emptyOtherAccount', {}, locale)}</p>`;
}

/**
 * Builds the list region.
 * @param input - Language, activities, whether several may be chosen and whether the accounts are joined.
 * @returns The region: the form with the choices, or the text that there are none to choose.
 */
export function pickerListRegion(input: PickerListInput): SafeHtml {
  const { locale, activities } = input;
  const type = input.multiple ? 'checkbox' : 'radio';
  const content =
    activities.length === 0
      ? emptyText(locale, input.joined)
      : markup`<form id="deep-link-form" method="post" novalidate>
<fieldset>
<legend>${t('deepLink.legend', {}, locale)}</legend>
<ul>
${activities.map((activity) => choice(activity, type, locale))}
</ul>
</fieldset>
<button type="submit">${t('deepLink.submit', {}, locale)}</button>
</form>`;
  return markup`<div id="${DEEP_LINK_LIST_ID}">
${content}
</div>`;
}
