/**
 * saveOutdatedMessages — the texts of the dialog that the editor page shows when a save answers 409
 * `hvl:content-outdated`, because somebody has saved the activity since the form was opened; translated for the page, in
 * the portal's or Canvas's variant.
 *
 * Why: the author must know that nothing is lost yet, that it can be their own save (in another tab, or an earlier one
 *      whose answer was lost), and what each choice does before they replace another version (D-248). The portal offers
 *      «Lagre som ny versjon» (Save as new version), which keeps both; Canvas has no such choice (D-098) and says
 *      instead how to see the stored version first.
 * Spec: PROD-013, PROD-012
 * Invariants:
 *   - Every text is a locale key in nn, nb and en. What both save dialogs say or offer is one key, so the
 *     same choice has the same name in both (./saveChoiceMessages.ts).
 *   - The Canvas variant has no copy button, hint, copy progress or copy outcome, and has the pointer; the portal
 *     variant has no pointer.
 * Collaborators: ../../i18n/translate.ts, ../../h5p/render/editorPage.ts (puts them in the page's config),
 *   ../../h5p/render/client/editorOutdated.js (the dialog), ./saveChoiceMessages.ts.
 * Tests: apps/server/test/learningDesign/safeEditing/saveOutdatedMessages.test.ts
 */
import { t, type Locale } from '../../i18n/translate.js';
import type { SaveChoiceMessages } from './saveChoiceMessages.js';

/** The dialog's texts as the editor page passes them to its boot script. */
export interface SaveOutdatedMessages extends Pick<
  SaveChoiceMessages,
  'title' | 'body' | 'cancel' | 'cancelled' | 'saveAsCopy' | 'saveAsCopyHint' | 'copying' | 'savedAsCopy'
> {
  /** «Lagre likevel»: replaces the stored version the author was asked about. */
  readonly saveAnyway: string;
  /** Announced while «Lagre likevel» runs. */
  readonly saving: string;
  /** Announced after «Lagre likevel». */
  readonly savedAnyway: string;
  /** How to see the stored version first (Canvas only). */
  readonly canvasPointer?: string;
}

/**
 * The dialog's texts for one editor page.
 * @param language - The page language.
 * @param inCanvas - True for the editor inside Canvas (`/lti/edit`).
 * @returns The texts of that variant.
 * @spec PROD-013
 */
export function saveOutdatedMessages(language: Locale, inCanvas: boolean): SaveOutdatedMessages {
  const common = {
    title: t('safeEditing.outdated.title', {}, language),
    body: t('safeEditing.outdated.body', {}, language),
    cancel: t('safeEditing.dialog.cancel', {}, language),
    cancelled: t('safeEditing.outcome.cancelled', {}, language),
    saveAnyway: t('safeEditing.outdated.saveAnyway', {}, language),
    saving: t('page.editor.saving', {}, language),
    savedAnyway: t('safeEditing.outdated.savedAnyway', {}, language),
  };
  if (inCanvas) return { ...common, canvasPointer: t('safeEditing.outdated.canvasPointer', {}, language) };
  return {
    ...common,
    saveAsCopy: t('safeEditing.dialog.saveAsCopy', {}, language),
    saveAsCopyHint: t('safeEditing.outdated.saveAsCopyHint', {}, language),
    copying: t('safeEditing.busy.copying', {}, language),
    savedAsCopy: t('safeEditing.outcome.savedAsCopy', {}, language),
  };
}
