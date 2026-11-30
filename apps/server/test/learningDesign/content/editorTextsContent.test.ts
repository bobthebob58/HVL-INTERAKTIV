/**
 * Tests for HVL's texts for H5P's editor itself (`content/h5p-tekstar/editor-texts.{nn,nb}.yaml`, D-166): the real
 * files load into the texts the editor page carries; no files is no texts and one file alone is a problem; a text
 * that holds markup, a quotation mark or the wrong placeholders is refused with its file, line and key; and checked
 * against the installed editor's English, a key the editor lacks or an `en` that is not the editor's is refused.
 *
 * Spec: H5P-008
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  describeEditorTextsContent,
  loadEditorTexts,
  loadEditorTextsContent,
} from '../../../src/learningDesign/content/editorTextsContent.js';
import {
  PINNED_EDITOR_DIR,
  readInstalledEditorEnglish,
  type InstalledEditorEnglish,
} from '../../../src/learningDesign/content/installedEditorTexts.js';

const VALID = {
  nn: "status: draft\ncore:\n  uploadSuccess:\n    en: ':title was uploaded!'\n    nn: ':title vart lasta opp!'\n",
  nb: "status: draft\ncore:\n  openInNewTab:\n    en: 'Open in a new tab'\n    nb: 'Åpne i en ny fane'\n",
};

/** A content folder holding the given editor-texts files (undefined leaves one out). */
function rootWith(files: Partial<Record<'nn' | 'nb', string>>): string {
  const root = mkdtempSync(join(tmpdir(), 'editor-texts-'));
  mkdirSync(join(root, 'h5p-tekstar'));
  for (const [language, text] of Object.entries(files))
    writeFileSync(join(root, 'h5p-tekstar', `editor-texts.${language}.yaml`), text);
  return root;
}

const problemsOf = (root: string, installedEditorEnglish?: InstalledEditorEnglish) => {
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

describe('[H5P-008] HVL’s texts for H5P’s editor itself', () => {
  it('[H5P-008] the real files load: Nynorsk for the editor’s English and Bokmål texts, Bokmål for its English ones', () => {
    // Act
    const texts = loadEditorTexts();
    // Assert
    expect(texts.nn?.collapseAllContent).toBe('Fald saman alt innhald');
    expect(texts.nn?.contentTypeUseButtonLabel).toBe('Bruk');
    expect(texts.nn?.removeImage).toBe('Fjern bilete');
    expect(texts.nb?.collapseAllContent).toBe('Fold sammen alt innhold');
    expect(Object.isFrozen(texts.nn)).toBe(true);
  });

  it('[H5P-008] no files is no texts, and one file alone names the missing one', () => {
    // Act
    const none = loadEditorTextsContent({ root: rootWith({}), phases: undefined, references: undefined });
    const alone = problemsOf(rootWith({ nn: VALID.nn }));
    // Assert
    expect(none.ok && none.value.texts).toEqual({});
    expect(none.ok && describeEditorTextsContent(none.value)).toBeUndefined();
    expect(alone).toEqual([
      'editor-texts.nb.yaml:: : is missing: the editor texts need editor-texts.nn.yaml and editor-texts.nb.yaml',
    ]);
  });

  it.each([
    ['markup', "    nn: ':title <b>vart</b> lasta opp!'", 'must not hold'],
    ['a quotation mark', '    nn: \'«:title» vart "lasta" opp!\'', 'must not hold'],
    ['an apostrophe', "    nn: ':title vart lasta opp, ikkje''sant!'", 'must not hold'],
    ['a missing placeholder', "    nn: 'Fila vart lasta opp!'", 'must hold the placeholders of en'],
    [
      'an extra placeholder',
      "    nn: ':title vart lasta opp av :owner!'",
      'must hold the placeholders of en',
    ],
  ])('[H5P-008] refuses a text with %s at its file, line and key', (_case, line, message) => {
    // Arrange
    const nn = VALID.nn.replace("    nn: ':title vart lasta opp!'", line);
    // Act
    const problems = problemsOf(rootWith({ nn, nb: VALID.nb }));
    // Assert
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^editor-texts\.nn\.yaml:5: core\.uploadSuccess\.nn: /);
    expect(problems[0]).toContain(message);
  });

  it('[H5P-008] refuses a key that would reach a prototype, and a key that is not an identifier', () => {
    // Arrange
    const nn = `${VALID.nn}  __proto__:\n    en: 'x'\n    nn: 'y'\n  'bad-key':\n    en: 'x'\n    nn: 'y'\n`;
    // Act
    const problems = problemsOf(rootWith({ nn, nb: VALID.nb }));
    // Assert
    expect(problems.join('\n')).toContain('is not an editor text key');
    expect(problems).toHaveLength(2);
  });

  it('[H5P-008] against the installed editor, refuses a key it lacks and an en that is not its English text', () => {
    // Arrange
    const english: InstalledEditorEnglish = {
      kind: 'installed',
      file: '/editor/language/en.js',
      texts: { uploadSuccess: ':title was successfully uploaded!' },
    };
    // Act
    const problems = problemsOf(rootWith(VALID), english);
    const missingInCi = problemsOf(rootWith(VALID), {
      kind: 'missing',
      file: '/editor/en.js',
      required: true,
    });
    // Assert
    expect(problems).toEqual([
      'editor-texts.nb.yaml:3: core.openInNewTab: is not a text of the installed editor',
      "editor-texts.nn.yaml:4: core.uploadSuccess.en: is not the editor's English text: «:title was successfully uploaded!»",
    ]);
    expect(missingInCi).toEqual(['en.js:: : is missing: run npm run h5p:fetch-core']);
  });

  it('[H5P-008] the real files match the installed editor’s English, when the editor is fetched', () => {
    // Arrange
    const english = readInstalledEditorEnglish(PINNED_EDITOR_DIR, process.env.CI === 'true');
    // Act
    const problems = problemsOf(join(PINNED_EDITOR_DIR, '..', '..', '..', '..', 'content'), english);
    // Assert
    expect(problems).toEqual([]);
    if (english.kind === 'installed') expect(english.texts.collapseAllContent).toBe('Collapse all content');
  });
});
