/**
 * editorPage — our HTML template for the H5P editor (authoring one activity), with no inline script.
 *
 * Why: Lumi's editor template writes the integration JSON into an inline script (D-040), and the page
 *      must work under the strict H5P policy (D-070). The integration object travels as an inert JSON block, a second
 *      block carries what our boot script needs (activity ID, token, messages, the texts of the questions about a
 *      save), and the boot script (./client/editorPage.js) starts H5P's editor (./client/editorStart.js), loads the
 *      parameters and saves through the content API; a save that would reset other people's progress (D-093) or replace
 *      a newer stored version (D-248) asks the author first (./client/editorSaveAnswers.js, PROD-013), and the browser
 *      asks before the page is left with unsaved work (./client/editorUnsaved.js and ./client/editorFormValues.js). In
 *      the portal the form goes on saving after the same person has signed in again in another tab
 *      (./client/editorSession.js, ./client/editorTypeRequests.js and ./client/editorTypeChoices.js, D-249).
 * Spec: H5P-002, H5P-006, H5P-007, SEC-008, UD-010, DATA-011, UD-002, PROD-003, PROD-013, AUTH-003
 * Invariants:
 *   - Every value is escaped; both JSON blocks go through `scriptJson`.
 *   - The page has a `lang`, a title, one save button and a polite status region for save results (UD-006),
 *     followed by the error summary whose list names the errors of a refused save of a published activity
 *     (PROD-003, D-074), hidden while it is empty. The save button is rendered disabled; the boot script enables it
 *     once H5P's editor can save, and says meanwhile that the activity is opening (`messages.loading`).
 *   - Between the two stands the notice about files that no longer exist (./client/editorLostFiles.js), hidden while it
 *     is empty. It is no error box, because the save it follows is stored (H5P-006).
 *   - The blocked-save text matches where the page runs: in Canvas (ltik token) it does not send the author to
 *     unpublish, which only the portal's "Sjekk og publiser" (Check and publish) offers.
 *   - The two questions at a save match it too (`inCanvas`, `saveChoice`, `saveOutdated`): only the portal offers «Lagre
 *     som ny versjon» (Save as new version); Canvas has a note in its place (D-098).
 *   - SECURITY: the same-person proof and the link to sign in are on the portal's page only; Canvas's page has neither,
 *     whatever it is given. The link opens a new tab, so the form stays.
 *   - First scripts are only same-origin static files (`/static/…js`), e.g. the LTI landing script.
 *   - The server pages' stylesheet comes after H5P's styles, so the save button and the status use the token
 *     typography, colours and target size like every server page (UD-002, UD-005, D-067); the editor keeps its
 *     full width. The stylesheet of the questions about a save comes after it.
 * SPEC-DEVIATION: D-070 — the page's own <script>/<link> tags carry no integrity or nonce (H5P-009):
 *   same-origin files allowed by 'self'.
 * Collaborators: ./editorIntegration.ts, ./playerPage.ts (shared boot script and first-script check),
 *   ./scriptJson.ts, ../../http/routes/editorRoutes.ts, ../../lti/play/ltiEditRoutes.ts,
 *   ../../http/pages/pageAssetRoutes.ts (the stylesheets), ../../learningDesign/safeEditing/saveChoiceMessages.ts,
 *   ../../learningDesign/safeEditing/saveOutdatedMessages.ts.
 * Tests: apps/server/test/h5p/render/editorPage.test.ts, apps/server/test/h5p/render/editorPageSession.test.ts,
 *   apps/server/test/http/pages/serverPages.browser.test.ts, apps/server/test/h5p/editorBlockedSave.browser.int.test.ts,
 *   apps/server/test/h5p/editorReadiness.browser.int.test.ts, apps/server/test/h5p/editorLostFiles.browser.int.test.ts
 */
import type { IIntegration } from '@lumieducation/h5p-server';
import { EDITOR_SAVE_CHOICE_STYLESHEET, SERVER_PAGES_STYLESHEET } from '../../http/pages/pageAssetRoutes.js';
import { t, type Locale } from '../../i18n/translate.js';
import { saveChoiceMessages } from '../../learningDesign/safeEditing/saveChoiceMessages.js';
import { saveOutdatedMessages } from '../../learningDesign/safeEditing/saveOutdatedMessages.js';
import type { UrlToken } from '../HvlH5pUser.js';
import { firstScriptTags, H5P_INTEGRATION_SCRIPT } from './playerPage.js';
import { escapeHtml, scriptJson } from './scriptJson.js';

/** The page's own scripts from ./client/ in the order they load (each header says why); the H5P router serves them. */
const CLIENT_SCRIPTS = [
  'editorFieldReveal.js',
  'editorFields.js',
  'editorSession.js',
  'editorSaveRequests.js',
  'editorDialog.js',
  'editorSaveChoice.js',
  'editorOutdated.js',
  'editorSaveAnswers.js',
  'editorLostFiles.js',
  'editorErrorList.js',
  'editorStatus.js',
  'editorStart.js',
  'editorTypeChoices.js',
  'editorTypeRequests.js',
  'editorFormValues.js',
  'editorUnsaved.js',
  'editorPage.js',
];

/** What the editor page is built from. */
export interface EditorPageInput {
  /** The integration from ./editorIntegration.ts. */
  readonly integration: IIntegration;
  readonly scripts: readonly string[];
  readonly styles: readonly string[];
  /** The activity being edited; undefined for a new one. */
  readonly contentId: string | undefined;
  /** The token the page's own requests carry: the ltik as Bearer, or the CSRF token as a header. */
  readonly token: UrlToken | undefined;
  /** The proof of whose session the page is rendered in (../../auth/session/samePersonProof.ts); the portal's only. */
  readonly personProof?: string;
  /** Same-origin static scripts that run before H5P's. */
  readonly firstScripts?: readonly string[];
}

/** The link to sign in, hidden until a save is refused because nobody is signed in. */
const signInLink = (language: Locale): string =>
  `<p id="hvl-editor-sign-in" hidden><a href="/auth/feide/login" target="_blank" rel="noopener">${escapeHtml(t('page.editor.signIn', {}, language))}</a></p>`;

/**
 * Renders the editor page.
 * @param input - Integration, assets, activity, token and first scripts.
 * @param language - The page language.
 * @returns A complete HTML document.
 * @throws Error when a first script is not a same-origin static file (a programming error).
 */
export function renderEditorPage(input: EditorPageInput, language: Locale): string {
  const first = firstScriptTags(input.firstScripts);
  const inCanvas = input.token?.name === 'ltik';
  const config = {
    contentId: input.contentId ?? null,
    token: input.token ?? null,
    inCanvas,
    // SECURITY: Canvas's page never asks the portal about a session, also where the browser has one.
    ...(input.personProof && !inCanvas ? { personProof: input.personProof } : {}),
    saveChoice: saveChoiceMessages(language, inCanvas),
    saveOutdated: saveOutdatedMessages(language, inCanvas),
    lostFiles: {
      // WHY: `{{count}}` stays literal (no param given); editorLostFiles.js fills in the number of files.
      saved: t('page.lostFiles.saved', {}, language),
      heading: t('page.lostFiles.heading', {}, language),
      body: t('page.lostFiles.body', {}, language),
      label: t('page.lostFiles.label', {}, language),
      goToField: t('page.editor.goToField', {}, language),
      goOn: t('page.lostFiles.goOn', {}, language),
      goOnFirst: t('page.lostFiles.goOnFirst', {}, language),
    },
    messages: {
      // WHY: the status while «Lagre» (Save) waits for H5P's editor to open the activity (./client/editorStart.js).
      loading: t('page.loading', {}, language),
      saving: t('page.editor.saving', {}, language),
      saved: t('page.editor.saved', {}, language),
      failed: t('page.editor.saveFailed', {}, language),
      saveBusy: t('page.editor.saveBusy', {}, language),
      notSaved: inCanvas
        ? { accessEnded: t('page.editor.accessEnded', {}, language) }
        : {
            signedOut: t('page.editor.signedOut', {}, language),
            someoneElse: t('page.editor.someoneElse', {}, language),
          },
      // WHY: `{{count}}` stays literal (no param given); editorPage.js fills in the number of open errors.
      blockedErrors: t('page.editor.blockedErrors', {}, language),
      blocked: t(inCanvas ? 'page.editor.blockedSaveCanvas' : 'page.editor.blockedSave', {}, language),
      errorLabel: t('page.editor.errorLabel', {}, language),
      goToField: t('page.editor.goToField', {}, language),
      fieldNotReached: t('page.editor.fieldNotReached', {}, language),
      titleNotReached: t('page.editor.titleNotReached', {}, language),
      editorFrameTitle: t('page.editor.frameTitle', {}, language),
    },
  };
  return [
    '<!doctype html>',
    `<html lang="${escapeHtml(language)}">`,
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(t('page.editor.title', {}, language))}</title>`,
    ...first,
    `<script type="application/json" id="h5p-integration">${scriptJson(input.integration)}</script>`,
    `<script type="application/json" id="hvl-editor-config">${scriptJson(config)}</script>`,
    `<script src="${H5P_INTEGRATION_SCRIPT}"></script>`,
    ...input.styles.map((href) => `<link rel="stylesheet" href="${escapeHtml(href)}">`),
    `<link rel="stylesheet" href="${SERVER_PAGES_STYLESHEET}">`,
    `<link rel="stylesheet" href="${EDITOR_SAVE_CHOICE_STYLESHEET}">`,
    ...input.scripts.map((src) => `<script src="${escapeHtml(src)}"></script>`),
    '</head>',
    '<body>',
    '<main class="hvl-editor">',
    '<div class="h5p-create"><div class="h5p-editor"></div></div>',
    `<p><button type="button" id="hvl-editor-save" disabled>${escapeHtml(t('page.editor.save', {}, language))}</button></p>`,
    '<p id="hvl-editor-status" role="status" aria-live="polite"></p>',
    ...(inCanvas ? [] : [signInLink(language)]),
    '<div id="hvl-editor-lost" class="hvl-notice" hidden></div>',
    // WHY: the summary's stylesheet rules (no bullets, no indent) are for a list inside it, as on the other pages.
    '<div class="hvl-error-summary" hidden><ul id="hvl-editor-findings"></ul></div>',
    '</main>',
    ...CLIENT_SCRIPTS.map((name) => `<script src="/h5p/boot/${name}"></script>`),
    '</body>',
    '</html>',
  ].join('\n');
}
