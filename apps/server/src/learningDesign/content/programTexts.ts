/**
 * programTexts — the four words H5P writes in its own program code, not in a language file, that HVL gives in
 * Nynorsk and Bokmål (D-171): where each is written, its English, and the check that the installed code still
 * writes it.
 *
 * Why: no language file reaches these words, so the editor-texts files name them one by one, and the theme's
 *      scripts put HVL's text in their place (packages/hvl-h5p-theme/src/editorTexts.js and playerTexts.js). A Core
 *      or editor update that changes a word must be noticed, as a changed English text is for the other texts.
 * Spec: H5P-008
 * Invariants:
 *   - Exactly these four keys; an editor-texts file naming another is refused (`programTextsGroup`).
 *   - Each `en` is the code's English, letter for letter; `written` is how the pinned file writes it, so
 *     `npm run content:check` can tell when an update stops writing it.
 * Collaborators: ./editorTextsYaml.ts (the group), ./editorTextsContent.ts (loads and checks it),
 *   packages/hvl-h5p-theme/src/editorTexts.js, packages/hvl-h5p-theme/src/playerTexts.js.
 * Tests: apps/server/test/learningDesign/content/editorProgramTexts.test.ts
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** One word in H5P's program code. */
export interface ProgramText {
  /** The word in English, as the code writes it. */
  readonly en: string;
  /** The file that writes it, below the installed H5P folder (`apps/server/h5p`). */
  readonly file: readonly string[];
  /** The code around the word, as the pinned file writes it. */
  readonly written: (en: string) => string;
}

/** A key of `PROGRAM_TEXTS`. */
export type ProgramTextKey =
  | 'contentTypeSearchCreatePlaceholder'
  | 'metadataAdditionalInformation'
  | 'contentChangedTitle'
  | 'contentChangedOk';

/** The four words, by the key the editor-texts files and the pages use. */
export const PROGRAM_TEXTS: Readonly<Record<ProgramTextKey, ProgramText>> = {
  // WHY: the type list's search field; the hub client's default when the editor's word list lacks the key.
  // UPSTREAM: https://github.com/h5p/h5p-editor-php-library/blob/ab2daa18bd61b19e7f8729e22eec88f3b637a868/scripts/h5p-hub-client.js
  contentTypeSearchCreatePlaceholder: {
    en: 'Search for content type to create',
    file: ['editor', 'scripts', 'h5p-hub-client.js'],
    written: (en) => `contentTypeSearchCreatePlaceholder:"${en}"`,
  },
  // WHY: the metadata form's last group, whose name is written in place, not taken from a word list.
  // UPSTREAM: https://github.com/h5p/h5p-editor-php-library/blob/ab2daa18bd61b19e7f8729e22eec88f3b637a868/scripts/h5peditor-metadata.js
  metadataAdditionalInformation: {
    en: 'Additional information',
    file: ['editor', 'scripts', 'h5peditor-metadata.js'],
    written: (en) => `label: '${en}'`,
  },
  // WHY: the heading and the button of the message a learner gets when an activity has changed.
  // UPSTREAM: https://github.com/h5p/h5p-php-library/blob/1.28.0/js/h5p.js
  contentChangedTitle: {
    en: 'Data Reset',
    file: ['core', 'js', 'h5p.js'],
    written: (en) => `'content-user-data-reset', '${en}'`,
  },
  contentChangedOk: {
    en: 'OK',
    file: ['core', 'js', 'h5p.js'],
    written: (en) => `role="button">${en}</div>', $container)`,
  },
};

/** The keys, in the order above. */
export const PROGRAM_TEXT_KEYS = Object.keys(PROGRAM_TEXTS) as ProgramTextKey[];

/** The words the editor's page carries; the others are the player's. */
export const EDITOR_PROGRAM_TEXT_KEYS: readonly ProgramTextKey[] = [
  'contentTypeSearchCreatePlaceholder',
  'metadataAdditionalInformation',
];

/**
 * Tells why the installed H5P files no longer write a word as HVL's file expects.
 * @param key - The word's key.
 * @param h5pFolder - The installed H5P folder (`core/` and `editor/` below it).
 * @returns A problem message, or undefined when the file writes `en` as the pinned file does.
 * @spec H5P-008
 */
export function programTextProblem(key: ProgramTextKey, h5pFolder: string): string | undefined {
  const text: ProgramText = PROGRAM_TEXTS[key];
  const file = join(h5pFolder, ...text.file);
  const name = text.file.at(-1) ?? '';
  if (!existsSync(file)) return `is not checked: ${name} is missing (run npm run h5p:fetch-core)`;
  return readFileSync(file, 'utf8').includes(text.written(text.en))
    ? undefined
    : `is no longer written by H5P’s program code (${name})`;
}
