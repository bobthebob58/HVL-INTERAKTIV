/**
 * pieceTitle — the name a piece goes by in the editor's list, in the reader's language, for a message that names it
 * (D-204).
 *
 * Why: a refusal names a piece by the name the editor's list shows («Tidslinje», Timeline) rather than
 *      its machine name («H5P.Timeline»), which a teacher never sees; the machine name is only the last
 *      fallback (below). HVL's text files hold that name for every piece in nn and nb (`titles`), and
 *      its English title in the same entries (`en`), which `content:check` holds equal to the library's
 *      own title.
 * Spec: H5P-002
 * Invariants:
 *   - nn and nb: HVL's name, then the English title, then the machine name; en: the English title, then the machine
 *     name. A blank name counts as none.
 *   - Only the files' own entries are read (`Object.hasOwn`), so a machine name such as `constructor` is never
 *     looked up on an object's prototype.
 * Collaborators: ../learningDesign/content/h5pServerTextsContent.ts (the texts), ./createH5pRuntime.ts (builds it),
 *   ../http/h5pErrorHandler.ts and ../http/h5pErrorResponse.ts (name a refused piece with it).
 * Tests: apps/server/test/h5p/pieceTitle.test.ts, apps/server/test/http/contentSave.int.test.ts
 */
import type { Locale } from '../i18n/translate.js';
import type { H5pServerTextsByLanguage } from '../learningDesign/content/h5pServerTextsContent.js';

/** The name of a piece, by its machine name, in a reader's language. */
export type PieceTitle = (machineName: string, locale: Locale) => string;

const entryOf = (texts: Readonly<Record<string, string>> | undefined, key: string): string | undefined => {
  const value = texts && Object.hasOwn(texts, key) ? texts[key]?.trim() : undefined;
  return value || undefined;
};

/**
 * Builds the lookup from HVL's H5P server texts.
 * @param texts - The loaded texts, with the English titles of their pieces.
 * @returns The lookup; it never throws, and answers the machine name when no file names the piece.
 * @example
 * pieceTitleOf(loadH5pServerTexts())('H5P.Timeline', 'nn'); // 'Tidslinje'
 * @spec H5P-002
 */
export function pieceTitleOf(texts: H5pServerTextsByLanguage): PieceTitle {
  return (machineName, locale) => {
    const own = locale === 'nn' || locale === 'nb' ? entryOf(texts[locale]?.titles, machineName) : undefined;
    return own ?? entryOf(texts.englishTitles, machineName) ?? machineName;
  };
}
