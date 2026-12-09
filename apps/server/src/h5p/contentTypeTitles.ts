/**
 * contentTypeTitles — the editor's content-type list shows a Nynorsk or a Bokmål author HVL's name of each type in
 * their language.
 *
 * Why: Lumi builds the list from the installed libraries' own English titles and translates only entries of the
 *      Hub's list, which HVL keeps empty offline (./offlineContentTypeCache.ts). The list would then say
 *      «Multiple Choice» where the rest of the editor, which names a library through the translation
 *      function, says «Fleirval», its Nynorsk name (D-168, and for Bokmål D-170). The names come straight
 *      from HVL's texts, for a Nynorsk or Bokmål author, so English authors keep the list as Lumi builds it
 *      (Lumi does not translate names for English either).
 * Spec: H5P-008
 * Invariants:
 *   - Only an author whose language reduces to nn or nb (./HvlTranslationCallback.ts `normaliseH5pLanguage`) gets
 *     HVL's names of that language, a request without a language counting as nn (HVL's default); for English, or a
 *     language without names, the wrapped method's answer is returned as it is.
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
 * Makes the editor's content-type list carry HVL's names for a Nynorsk and a Bokmål author.
 * @param editor - The editor; its `getContentTypeCache` is wrapped on this instance.
 * @param byLanguage - HVL's names by language and machine name (`titles` of `h5p-server-texts.*.yaml`).
 * @spec H5P-008
 */
export function localizeContentTypeTitles(
  editor: ContentTypeListSource,
  byLanguage: Readonly<Partial<Record<'nn' | 'nb', Readonly<Record<string, string>>>>>,
): void {
  if (Object.values(byLanguage).every((names) => Object.keys(names ?? {}).length === 0)) return;
  const list = editor.getContentTypeCache.bind(editor);
  editor.getContentTypeCache = async (user, language) => {
    const info = await list(user, language);
    const locale = normaliseH5pLanguage(language);
    const names = locale === 'en' ? undefined : byLanguage[locale];
    if (!names || Object.keys(names).length === 0) return info;
    const libraries = info.libraries.map((type) =>
      Object.hasOwn(names, type.machineName)
        ? { ...type, title: names[type.machineName] ?? type.title }
        : type,
    );
    return { ...info, libraries };
  };
}
