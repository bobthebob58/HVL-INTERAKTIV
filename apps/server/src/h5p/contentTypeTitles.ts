/**
 * contentTypeTitles — the editor's content-type list shows a Nynorsk author HVL's Nynorsk name of each type.
 *
 * Why: Lumi builds the list from the installed libraries' own English titles and translates only entries of the
 *      Hub's list, which HVL keeps empty offline (./offlineContentTypeCache.ts), so the list said «Multiple Choice»
 *      where the rest of the editor, which names a library through the translation function, now says «Fleirval»
 *      (D-168). The names come straight from HVL's texts, for a Nynorsk author only, so Bokmål and English authors
 *      keep the list as Lumi builds it (Lumi does not translate names for English either, LibraryManager).
 * Spec: H5P-008
 * Invariants:
 *   - Only an author whose language reduces to nn (./HvlTranslationCallback.ts `normaliseH5pLanguage`) gets HVL's
 *     names, a request without a language included (Nynorsk is HVL's default); for any other language the wrapped
 *     method's answer is returned as it is.
 *   - Only `title` changes, and only for a type HVL names; the list the wrapped method returns is never changed in
 *     place, so the ten types, none installable, stay as ./HvlH5PEditor.ts filters them.
 *   - Without names the editor is not wrapped at all.
 * Collaborators: ./H5pEditorFactory.ts (wraps the editor), ./HvlH5PEditor.ts (`getContentTypeCache`),
 *   ../learningDesign/content/h5pServerTextsContent.ts (the names), ./hvlServerTextResources.ts (the same names for the
 *   rest of the editor).
 * Tests: apps/server/test/h5p/contentTypeTitles.test.ts
 */
import type { IUser } from '@lumieducation/h5p-server';
import type { IHubInfo } from '@lumieducation/h5p-server/build/src/types.js';
import { normaliseH5pLanguage } from './HvlTranslationCallback.js';

/** The part of the editor this module wraps. */
export interface ContentTypeListSource {
  /**
   * Lumi's list of content types for the editor's type list and «add» menus.
   * @param user - The author asking.
   * @param language - The author's language as the editor sends it (`nn`, `nb`, `en` …).
   * @returns The list, with each local library's title.
   */
  getContentTypeCache(user: IUser, language?: string): Promise<IHubInfo>;
}

/**
 * Makes the editor's content-type list carry HVL's Nynorsk names for a Nynorsk author.
 * @param editor - The editor; its `getContentTypeCache` is wrapped on this instance.
 * @param names - HVL's Nynorsk names by machine name (`titles` of `h5p-server-texts.nn.yaml`); empty for none.
 * @spec H5P-008
 */
export function localizeContentTypeTitles(
  editor: ContentTypeListSource,
  names: Readonly<Record<string, string>>,
): void {
  if (Object.keys(names).length === 0) return;
  const list = editor.getContentTypeCache.bind(editor);
  editor.getContentTypeCache = async (user, language) => {
    const info = await list(user, language);
    if (normaliseH5pLanguage(language) !== 'nn') return info;
    const libraries = info.libraries.map((type) =>
      Object.hasOwn(names, type.machineName)
        ? { ...type, title: names[type.machineName] ?? type.title }
        : type,
    );
    return { ...info, libraries };
  };
}
