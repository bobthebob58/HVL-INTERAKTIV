/**
 * installedEditorTexts — the English texts of the installed H5P editor (`language/en.js` of the pinned editor), which
 * `npm run content:check` compares HVL's editor texts with (D-166).
 *
 * Why: an editor update can rename a key or change its English text; the check names the entry before a merge, as
 *      D-111's check does for the libraries, instead of a stale translation reaching authors.
 * Spec: H5P-008
 * Invariants:
 *   - Only the check command calls it; the server never runs the editor's file.
 *   - SECURITY: `en.js` is one assignment to `H5PEditor.language.core`, with strings joined by `+`, so it is run, not
 *     parsed: in a new context that holds only the `H5PEditor` object it assigns to, with a time limit. The file is
 *     the pinned editor's, checked by SHA-256 when fetched (D-027) and served to every author's browser. A node `vm`
 *     context is no security boundary; it keeps the file away from this process's globals.
 *   - Only string values are returned; a key whose value is an object (`filters`) is left out.
 * Collaborators: ./contentCheckCli.ts (calls it), ./editorTextsContent.ts (compares), ../../config/env.ts
 *   (`H5P_EDITOR_DIR`), tools/h5p-core/fetchCoreClients.sh (fetches the editor).
 * Tests: apps/server/test/learningDesign/content/editorTextsInstalled.test.ts
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { REPOSITORY_ROOT } from './contentProblem.js';

/** Where `npm run h5p:fetch-core` puts the pinned editor. */
export const PINNED_EDITOR_DIR = join(REPOSITORY_ROOT, 'apps', 'server', 'h5p', 'editor');

/** The installed editor's English texts, or why there are none. */
export type InstalledEditorEnglish =
  | { readonly kind: 'installed'; readonly file: string; readonly texts: Readonly<Record<string, string>> }
  | { readonly kind: 'missing'; readonly file: string; readonly required: boolean };

/**
 * Reads the English texts of the installed editor.
 * @param folder - The editor folder; the pinned one by default.
 * @param required - Whether a missing editor is a problem (in CI) rather than a skipped check.
 * @returns The texts by key, or `missing` when the file does not exist.
 * @throws Error when the file does not assign an object to `H5PEditor.language.core` within a second.
 * @spec H5P-008
 */
export function readInstalledEditorEnglish(
  folder: string = PINNED_EDITOR_DIR,
  required = false,
): InstalledEditorEnglish {
  const file = join(folder, 'language', 'en.js');
  if (!existsSync(file)) return { kind: 'missing', file, required };
  const sandbox = { H5PEditor: { language: {} as Record<string, unknown> } };
  runInNewContext(readFileSync(file, 'utf8'), sandbox, { filename: file, timeout: 1000 });
  const core = sandbox.H5PEditor.language.core;
  if (typeof core !== 'object' || core === null) throw new Error(`${file} sets no H5PEditor.language.core`);
  const texts: Record<string, string> = {};
  for (const [key, value] of Object.entries(core)) if (typeof value === 'string') texts[key] = value;
  return { kind: 'installed', file, texts };
}
