/**
 * Tests for HVL's editor texts checked against the installed editor's English (`npm run content:check`, D-166): a
 * key the editor lacks, an inherited name such as `toString` and an `en` that is not the editor's own are refused;
 * without the editor in CI that is a problem, and on a maintainer's machine the summary says the comparison was
 * skipped; the repository's files match the pinned editor when it is fetched.
 *
 * Spec: H5P-008
 */
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  describeEditorTextsContent,
  loadEditorTextsContent,
} from '../../../src/learningDesign/content/editorTextsContent.js';
import {
  PINNED_EDITOR_DIR,
  readInstalledEditorEnglish,
  type InstalledEditorEnglish,
} from '../../../src/learningDesign/content/installedEditorTexts.js';
import { problemsOf, rootWith, VALID } from './editorTextsFixture.js';

describe('[H5P-008] HVL’s editor texts against the installed editor', () => {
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

  it('[H5P-008] against the installed editor, refuses a key that is only an inherited name', () => {
    // Arrange
    const english: InstalledEditorEnglish = {
      kind: 'installed',
      file: '/editor/language/en.js',
      texts: { uploadSuccess: ':title was uploaded!', openInNewTab: 'Open in a new tab' },
    };
    const nn = `${VALID.nn}  toString:\n    en: 'x'\n    nn: 'y'\n`;
    // Act
    const problems = problemsOf(rootWith({ nn, nb: VALID.nb }), english);
    // Assert
    expect(problems).toEqual([
      'editor-texts.nn.yaml:6: core.toString: is not a text of the installed editor',
    ]);
  });

  it('[H5P-008] the summary says when the en texts could not be compared with the installed editor', () => {
    // Arrange
    const load = (installedEditorEnglish: InstalledEditorEnglish) => {
      const loaded = loadEditorTextsContent({
        root: rootWith(VALID),
        phases: undefined,
        references: undefined,
        installedEditorEnglish,
      });
      return loaded.ok ? describeEditorTextsContent(loaded.value) : loaded.problems;
    };
    const texts = { uploadSuccess: ':title was uploaded!', openInNewTab: 'Open in a new tab' };
    // Act
    const skipped = load({ kind: 'missing', file: '/editor/en.js', required: false });
    const compared = load({ kind: 'installed', file: '/editor/en.js', texts });
    // Assert
    expect(skipped).toBe(
      'editor texts: 1 in nn, 1 in nb (draft; en not compared with the editor: run npm run h5p:fetch-core)',
    );
    expect(compared).toBe('editor texts: 1 in nn, 1 in nb (draft)');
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
