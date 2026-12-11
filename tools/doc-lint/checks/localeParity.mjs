/**
 * localeParity — Nynorsk, Bokmål and English locale files define the same message keys, none of them empty.
 *
 * Why: user-facing text lives only in locale files (DOC-009). A key missing in one language would
 *      show a raw key or fall back silently, so every locale folder is checked as a whole.
 * Spec: DOC-009
 * Invariants:
 *   - Every folder named `locales` under apps/ and packages/ contains nn.json, nb.json and en.json.
 *   - Nested keys are compared as dotted paths; `nn` is the reference locale (Nynorsk first).
 *   - An empty object `{}` or empty array `[]` is a leaf, so its key is compared and reported as empty.
 *   - In every locale file, each leaf is a string with at least one character that is neither white space nor one
 *     that shows nothing (the soft hyphen U+00AD; the zero-width U+200B, U+200C, U+200D, U+2060 and U+FEFF); any
 *     other leaf is reported by its dotted key as empty.
 * Collaborators: ../lib/repo.mjs, apps/server/src/i18n (runtime lookup).
 * Tests: tools/doc-lint/test/docLint.repo.test.mjs
 */
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { listFiles, read } from '../lib/repo.mjs';

export const id = 'DOC-009';
export const name = 'locale-parity';
/** Required locales, reference first. */
export const LOCALES = ['nn', 'nb', 'en'];

// WHY: a text of only characters that show nothing renders as a blank label, just as an empty one does.
const INVISIBLE = /\s|\u00ad|\u200b|\u200c|\u200d|\u2060|\ufeff/g;
/** A value that holds keys of its own: an object or array with at least one entry. */
const isBranch = (v) => Boolean(v) && typeof v === 'object' && Object.keys(v).length > 0;

/**
 * Flattens a nested message object into dotted keys; an empty object or array is a key of its own.
 * @param {object} obj - Parsed locale JSON.
 * @param {string} [prefix] - Key prefix for recursion.
 * @returns {string[]} Sorted dotted keys.
 */
export function flattenKeys(obj, prefix = '') {
  return Object.entries(obj)
    .flatMap(([k, v]) => (isBranch(v) ? flattenKeys(v, `${prefix}${k}.`) : [`${prefix}${k}`]))
    .sort();
}

/**
 * Flattens a nested message object into dotted keys paired with their leaf values; an empty object or array is
 * a leaf.
 * @param {object} obj - Parsed locale JSON.
 * @param {string} [prefix] - Key prefix for recursion.
 * @returns {[string, unknown][]} Pairs of dotted key and leaf value, sorted by key.
 */
export function flattenEntries(obj, prefix = '') {
  return Object.entries(obj)
    .flatMap(([k, v]) => (isBranch(v) ? flattenEntries(v, `${prefix}${k}.`) : [[`${prefix}${k}`, v]]))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

/**
 * Compares the key sets of each locale folder and reports empty messages.
 * @param {{root: string}} ctx - Repository context.
 * @returns {{file: string, line: number, message: string}[]} Problems found.
 */
export function run({ root }) {
  const problems = [];
  const folders = new Set(
    ['apps', 'packages']
      .flatMap((d) => listFiles(root, d))
      .filter((f) => /\/locales\/[^/]+\.json$/.test(f))
      .map(dirname),
  );
  for (const folder of folders) {
    const keys = {};
    for (const loc of LOCALES) {
      const file = `${folder}/${loc}.json`;
      if (!existsSync(join(root, file))) {
        problems.push({ file, line: 1, message: `missing ${loc} locale file` });
        continue;
      }
      const messages = JSON.parse(read(root, file));
      keys[loc] = new Set(flattenKeys(messages));
      // WHY: an empty message renders as a blank button or label, which is as bad as a missing key.
      for (const [k, v] of flattenEntries(messages))
        if (typeof v !== 'string' || v.replace(INVISIBLE, '') === '')
          problems.push({ file, line: 1, message: `empty value for key ${k}` });
    }
    if (!keys.nn) continue;
    for (const loc of LOCALES.slice(1).filter((l) => keys[l])) {
      for (const k of keys.nn)
        if (!keys[loc].has(k))
          problems.push({ file: `${folder}/${loc}.json`, line: 1, message: `missing key ${k}` });
      for (const k of keys[loc])
        if (!keys.nn.has(k))
          problems.push({
            file: `${folder}/${loc}.json`,
            line: 1,
            message: `extra key ${k} (not in nn.json)`,
          });
    }
  }
  return problems;
}
