/**
 * playerTexts — puts HVL's words for H5P core's «activity changed» message into the player page's integration object
 * (`hvlPlayerTexts`), in the learner's language, for packages/hvl-h5p-theme/src/playerTexts.js.
 *
 * Why: D-171 (H5P-008). H5P core writes that message's heading and button in its program code, so no word list
 *      reaches them; the theme's script replaces them in the page, and needs the words in the learner's language.
 *      Wrapping the player's `render` on this instance gives every player page them, in the portal and in Canvas.
 * Spec: H5P-008
 * Invariants:
 *   - Only the player's words (`contentChangedTitle`, `contentChangedOk`) are carried, never the editor's.
 *   - A Nynorsk or Bokmål learner gets the words of their language (`normaliseH5pLanguage`); an English learner none.
 *   - The rest of the model is unchanged; the texts are those the content loader checked (D-166's rule).
 * Collaborators: ./H5pPlayerFactory.ts (wraps the player), ./HvlTranslationCallback.ts,
 *   ../learningDesign/content/programTexts.ts, ../learningDesign/content/editorTextsContent.ts.
 * Tests: apps/server/test/h5p/playerTexts.test.ts,
 *   apps/server/test/learningDesign/safeEditing/learnerStateAfterEdit.browser.int.test.ts
 */
import type { H5PPlayer } from '@lumieducation/h5p-server';
import type { ProgramTexts } from '../learningDesign/content/editorTextsContent.js';
import { EDITOR_PROGRAM_TEXT_KEYS, PROGRAM_TEXT_KEYS } from '../learningDesign/content/programTexts.js';
import { normaliseH5pLanguage } from './HvlTranslationCallback.js';

const PLAYER_KEYS = PROGRAM_TEXT_KEYS.filter((key) => !EDITOR_PROGRAM_TEXT_KEYS.includes(key));

/**
 * Makes a player's pages carry HVL's words for H5P core's «activity changed» message.
 * @param player - The player; its `render` is replaced on this instance.
 * @param texts - HVL's program texts by interface language (`content/h5p-tekstar/editor-texts.*.yaml`).
 * @spec H5P-008
 */
export function carryPlayerTexts(player: Pick<H5PPlayer, 'render'>, texts: ProgramTexts): void {
  const render = player.render.bind(player);
  player.render = async (contentId, actingUser, language, options) => {
    const model = await render(contentId, actingUser, language, options);
    const locale = normaliseH5pLanguage(language);
    const own = locale === 'en' ? undefined : texts[locale];
    const words = Object.fromEntries(PLAYER_KEYS.flatMap((key) => (own?.[key] ? [[key, own[key]]] : [])));
    if (Object.keys(words).length === 0) return model;
    const shown = model as { integration?: object };
    return { ...shown, integration: { ...shown.integration, hvlPlayerTexts: words } } as typeof model;
  };
}
