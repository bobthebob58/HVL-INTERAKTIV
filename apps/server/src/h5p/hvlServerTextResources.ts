/**
 * hvlServerTextResources — lays HVL's Nynorsk and Bokmål texts for the H5P server library (D-168, D-170) over the
 * server library's own translations, before the translation function is built from them.
 *
 * Why: the server library has Nynorsk and Bokmål texts of its own, but some of its Nynorsk words are English, mostly
 *      the names of licences. The translation function answers nn first, then nb, then en
 *      (./HvlTranslationCallback.ts). With HVL's texts in the nn resources they are the answer for a Nynorsk author
 *      wherever the server library asks (its licence and metadata forms, the player's and editor's core words, a
 *      library's name), so the same thing has the same word everywhere. The same holds for Bokmål; English stays the
 *      server library's own.
 * Spec: H5P-008
 * Invariants:
 *   - The input is never changed: the result is a copy with HVL's texts set in its nn and nb namespaces.
 *   - A name (`titles`, keyed `H5P.Column`) is set as `H5P_Column.title` in both `hub` and `library-metadata`, the
 *     two namespaces the server library looks a name up in, in that order (LibraryManager); the entry's other keys
 *     (a summary, keywords) are kept.
 *   - Only own keys are read, and a key that would reach a prototype is skipped (the loader refuses it first).
 * Collaborators: ../learningDesign/content/h5pServerTextsContent.ts (the texts), ./h5pTranslationResources.ts,
 *   ./HvlTranslationCallback.ts, ./createH5pRuntime.ts (builds the callback from the result).
 * Tests: apps/server/test/h5p/hvlServerTextResources.test.ts
 */
import type { Resource } from 'i18next';
import type { H5pServerTextsByLanguage } from '../learningDesign/content/h5pServerTextsContent.js';
import {
  SERVER_TEXT_LANGUAGES,
  SERVER_TEXT_NAMESPACES,
} from '../learningDesign/content/h5pServerTextsYaml.js';

type Json = Record<string, unknown>;

// SECURITY: keys from a content file must never reach an object's prototype.
const UNSAFE_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

/** The namespaces a library's name is looked up in, in the server library's order. */
const TITLE_NAMESPACES = ['hub', 'library-metadata'] as const;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The object under `key` of `owner`, made `{}` when it is missing or not an object. */
function objectAt(owner: Json, key: string): Json {
  const value = owner[key];
  if (isObject(value)) return value;
  const created: Json = {};
  owner[key] = created;
  return created;
}

/**
 * Lays HVL's Nynorsk and Bokmål texts over the server library's translations.
 * @param resources - The server library's translations by language and namespace (./h5pTranslationResources.ts).
 * @param byLanguage - HVL's texts by language, group and key (empty for none).
 * @returns A copy of `resources` whose nn and nb namespaces hold HVL's texts.
 * @spec H5P-008
 */
export function withHvlServerTexts(resources: Resource, byLanguage: H5pServerTextsByLanguage): Resource {
  const copy = structuredClone(resources) as Json;
  const groups = [...SERVER_TEXT_NAMESPACES, 'titles'] as const;
  for (const language of SERVER_TEXT_LANGUAGES) {
    const texts = byLanguage[language] ?? {};
    if (groups.every((group) => Object.keys(texts[group] ?? {}).length === 0)) continue;
    const own = objectAt(copy, language);
    for (const namespace of SERVER_TEXT_NAMESPACES)
      for (const [key, text] of Object.entries(texts[namespace] ?? {}))
        if (!UNSAFE_KEYS.has(key)) objectAt(own, namespace)[key] = text;
    for (const [machineName, text] of Object.entries(texts.titles ?? {})) {
      const key = machineName.replace('.', '_');
      if (UNSAFE_KEYS.has(key)) continue;
      for (const namespace of TITLE_NAMESPACES) objectAt(objectAt(own, namespace), key).title = text;
    }
  }
  return copy as Resource;
}
