/**
 * editorTextsFixture — writes a content folder with the editor-texts files (`h5p-tekstar/editor-texts.{nn,nb}.yaml`)
 * for the editor texts tests, and lists the problems the loader finds in it as one line each.
 *
 * Why: the loader and `content:check` must refuse each kind of broken entry by file, line and key (D-166, D-082);
 *      each test changes one entry of an otherwise valid pair of files.
 * Spec: H5P-008
 * Collaborators: ./editorTextsContent.test.ts, ./editorTextsInstalled.test.ts.
 * Tests: this fixture is itself test data.
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadEditorTextsContent } from '../../../src/learningDesign/content/editorTextsContent.js';
import type { InstalledEditorEnglish } from '../../../src/learningDesign/content/installedEditorTexts.js';

/** A valid Nynorsk and Bokmål file with one entry each. */
export const VALID = {
  nn: "status: draft\ncore:\n  uploadSuccess:\n    en: ':title was uploaded!'\n    nn: ':title vart lasta opp!'\n",
  nb: "status: draft\ncore:\n  openInNewTab:\n    en: 'Open in a new tab'\n    nb: 'Åpne i en ny fane'\n",
};

/** A content folder holding the given editor-texts files (undefined leaves one out). */
export function rootWith(files: Partial<Record<'nn' | 'nb', string>>): string {
  const root = mkdtempSync(join(tmpdir(), 'editor-texts-'));
  mkdirSync(join(root, 'h5p-tekstar'));
  for (const [language, text] of Object.entries(files))
    writeFileSync(join(root, 'h5p-tekstar', `editor-texts.${language}.yaml`), text);
  return root;
}

/** The loader's problems for a content folder, as `file:line: key: message`. */
export const problemsOf = (root: string, installedEditorEnglish?: InstalledEditorEnglish) => {
  const loaded = loadEditorTextsContent({
    root,
    phases: undefined,
    references: undefined,
    installedEditorEnglish,
  });
  return loaded.ok
    ? []
    : loaded.problems.map((p) => `${p.file.split('/').pop()}:${p.line ?? ''}: ${p.key ?? ''}: ${p.message}`);
};
