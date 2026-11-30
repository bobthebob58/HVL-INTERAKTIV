/**
 * editorTextsContent — the editor texts' part of the content: loads `content/h5p-tekstar/editor-texts.nn.yaml` and
 * `editor-texts.nb.yaml` (HVL's texts for H5P's editor itself), checks them and builds what the editor page carries.
 *
 * Why: the texts are ALU's to edit without code (D-166, D-082). The server's start-up loads them with the rest of
 *      `content/` and refuses a broken file; `npm run content:check` also compares them with the installed editor;
 *      the editor page hands the author's language's texts to H5P's editor (../../h5p/render/editorIntegration.ts).
 * Spec: H5P-008
 * Invariants:
 *   - The `programTexts` groups (D-171) load beside `core`; against the installed H5P files, `content:check` refuses
 *     a word the program code no longer writes (./programTexts.ts).
 *   - The two files come together: neither is "no texts" (the editor keeps its own); one alone is a problem naming
 *     the missing one.
 *   - Every problem names the file and the line or key; nothing is returned when there is any problem.
 *   - With the installed editor's English (`content:check`), each key must be one of its own texts and each `en` that
 *     text exactly; without it in CI, that is a problem, so CI never passes a text it did not compare, and on a
 *     maintainer's machine the summary says the comparison was skipped.
 * Collaborators: ./loadStudioContent.ts (calls it), ./runContentCheck.ts (the summary), ./editorTextsYaml.ts,
 *   ./installedEditorTexts.ts, ./contentSource.ts, ../../h5p/createH5pRuntime.ts (`loadEditorTexts`).
 * Tests: apps/server/test/learningDesign/content/editorTextsContent.test.ts,
 *   apps/server/test/learningDesign/content/editorTextsInstalled.test.ts
 */
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { contentDisplayPath, REPOSITORY_ROOT, type ContentProblem } from './contentProblem.js';
import { problemAt, readContentSource, type ContentSource } from './contentSource.js';
import { deepFreeze } from './deepFreeze.js';
import {
  EDITOR_TEXT_LANGUAGES,
  editorTextsSchema,
  type EditorTextLanguage,
  type EditorTextsFile,
} from './editorTextsYaml.js';
import type { InstalledEditorEnglish } from './installedEditorTexts.js';
import { PROGRAM_TEXT_KEYS, programTextProblem, type ProgramTextKey } from './programTexts.js';
import { studioContentFile, type StudioContentContext } from './studioContentContext.js';
import { StudioContentError } from './StudioContentError.js';
import { contentLoadFailed, type ContentLoadResult } from './yamlContentFile.js';

/** The two files, relative to the content folder. */
export const EDITOR_TEXTS_FILES = {
  nn: 'h5p-tekstar/editor-texts.nn.yaml',
  nb: 'h5p-tekstar/editor-texts.nb.yaml',
} as const;

/** HVL's texts for the editor, by interface language and editor key; empty while there are no files. */
export type EditorTexts = Readonly<Partial<Record<EditorTextLanguage, Readonly<Record<string, string>>>>>;

/** HVL's texts for words H5P writes in its program code (./programTexts.ts, D-171), by interface language. */
export type ProgramTexts = Readonly<
  Partial<Record<EditorTextLanguage, Readonly<Partial<Record<ProgramTextKey, string>>>>>
>;

/** The loaded editor texts. */
export interface EditorTextsContent {
  readonly texts: EditorTexts;
  /** The `programTexts` groups; empty while the files have none. */
  readonly programTexts?: ProgramTexts;
  /** Entries per language, the files still drafts and whether each `en` was compared with the installed editor's. */
  readonly summary?: {
    readonly nn: number;
    readonly nb: number;
    readonly drafts: number;
    readonly editorCheck: 'checked' | 'editor-missing' | 'not-requested';
  };
}

function installedProblems(
  sources: readonly ContentSource<EditorTextsFile>[],
  english: InstalledEditorEnglish,
): ContentProblem[] {
  if (english.kind === 'missing')
    return english.required
      ? [{ file: contentDisplayPath(english.file), message: 'is missing: run npm run h5p:fetch-core' }]
      : [];
  const problems: ContentProblem[] = [];
  // WHY: the editor's en.js lies in <h5p>/editor/language; the program code in <h5p>/editor and <h5p>/core.
  const h5pFolder = dirname(dirname(dirname(english.file)));
  for (const source of sources)
    for (const key of PROGRAM_TEXT_KEYS) {
      const problem = source.value.programTexts?.[key] && programTextProblem(key, h5pFolder);
      if (problem) problems.push(problemAt(source, ['programTexts', key, 'en'], problem));
    }
  for (const source of sources)
    for (const [key, entry] of Object.entries(source.value.core)) {
      const installed = Object.hasOwn(english.texts, key) ? english.texts[key] : undefined;
      if (installed === undefined)
        problems.push(problemAt(source, ['core', key], 'is not a text of the installed editor'));
      else if (installed !== entry.en)
        problems.push(
          problemAt(source, ['core', key, 'en'], `is not the editor's English text: «${installed}»`),
        );
    }
  return problems;
}

/**
 * Loads and checks the editor texts.
 * @param context - The content folder and (from `content:check`) the installed editor's English texts.
 * @returns The texts and their summary, or every problem in the two files.
 * @spec H5P-008
 */
export function loadEditorTextsContent(context: StudioContentContext): ContentLoadResult<EditorTextsContent> {
  const paths = EDITOR_TEXT_LANGUAGES.map((language) =>
    studioContentFile(context, EDITOR_TEXTS_FILES[language]),
  );
  const missing = paths.filter((path) => !existsSync(path));
  if (missing.length === paths.length) return { ok: true, value: deepFreeze({ texts: {} }) };
  if (missing.length > 0)
    return contentLoadFailed(
      missing.map((path) => ({
        file: contentDisplayPath(path),
        message: 'is missing: the editor texts need editor-texts.nn.yaml and editor-texts.nb.yaml',
      })),
    );
  const loaded = EDITOR_TEXT_LANGUAGES.map((language, index) =>
    readContentSource(paths[index] as string, editorTextsSchema(language), 'yaml'),
  );
  const problems: ContentProblem[] = loaded.flatMap((result) => (result.ok ? [] : result.problems));
  if (problems.length > 0) return contentLoadFailed(problems);
  const sources = loaded as ContentSource<EditorTextsFile>[];
  if (context.installedEditorEnglish)
    problems.push(...installedProblems(sources, context.installedEditorEnglish));
  if (problems.length > 0) return contentLoadFailed(problems);
  const texts: Partial<Record<EditorTextLanguage, Record<string, string>>> = {};
  const programTexts: Partial<Record<EditorTextLanguage, Partial<Record<ProgramTextKey, string>>>> = {};
  EDITOR_TEXT_LANGUAGES.forEach((language, index) => {
    const own: Record<string, string> = {};
    for (const [key, entry] of Object.entries(sources[index]!.value.core)) own[key] = entry[language] ?? '';
    texts[language] = own;
    const program = sources[index]!.value.programTexts ?? {};
    programTexts[language] = Object.fromEntries(
      PROGRAM_TEXT_KEYS.flatMap((key) => (program[key] ? [[key, program[key][language] ?? '']] : [])),
    );
  });
  const english = context.installedEditorEnglish;
  const summary = {
    nn: Object.keys(texts.nn ?? {}).length,
    nb: Object.keys(texts.nb ?? {}).length,
    drafts: sources.filter((source) => source.value.status === 'draft').length,
    editorCheck:
      english === undefined ? 'not-requested' : english.kind === 'installed' ? 'checked' : 'editor-missing',
  } as const;
  return { ok: true, value: deepFreeze({ texts, programTexts, summary }) };
}

/**
 * This section's part of the one-line `npm run content:check` summary.
 * @param content - The loaded editor texts.
 * @returns e.g. `editor texts: 205 in nn, 4 in nb (draft)`, with a note when the `en` texts could not be compared with
 *   the installed editor's, or undefined while there are none.
 * @spec H5P-008
 */
export function describeEditorTextsContent(content: EditorTextsContent): string | undefined {
  const { summary } = content;
  if (!summary) return undefined;
  const notes = [
    ...(summary.drafts > 0 ? ['draft'] : []),
    ...(summary.editorCheck === 'editor-missing'
      ? ['en not compared with the editor: run npm run h5p:fetch-core']
      : []),
  ];
  return `editor texts: ${summary.nn} in nn, ${summary.nb} in nb${notes.length > 0 ? ` (${notes.join('; ')})` : ''}`;
}

/**
 * Loads only the editor texts, for an engine built without the start-up's content (the seed command, tests).
 * @param root - The content folder; the repository's `content/` by default.
 * @returns The texts (empty while the folder has no editor-texts files).
 * @throws StudioContentError listing every problem in the two files.
 * @spec H5P-008
 */
export function loadEditorTexts(root: string = join(REPOSITORY_ROOT, 'content')): EditorTexts {
  const loaded = loadEditorTextsContent({ root: resolve(root), phases: undefined, references: undefined });
  if (!loaded.ok) throw new StudioContentError(loaded.problems);
  return loaded.value.texts;
}

/**
 * Loads HVL's texts for words in H5P's program code from the content folder; used where no start-up content is
 * passed in (the seed command, tests).
 * @param root - The content folder; the repository's `content/` by default.
 * @returns The texts by interface language; empty without files.
 * @throws StudioContentError when a file breaks its rules.
 * @spec H5P-008
 */
export function loadProgramTexts(root: string = join(REPOSITORY_ROOT, 'content')): ProgramTexts {
  const loaded = loadEditorTextsContent({ root: resolve(root), phases: undefined, references: undefined });
  if (!loaded.ok) throw new StudioContentError(loaded.problems);
  return loaded.value.programTexts ?? {};
}
