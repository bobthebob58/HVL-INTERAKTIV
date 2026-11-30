/**
 * Tests for HVL's texts for words H5P writes in its own program code (D-171), in the `programTexts` group of the
 * editor-texts files: the group loads per language; an unknown key, an `en` other than the code's English, markup
 * and a dropped placeholder are refused; against the installed H5P files, an `en` the code no longer writes is
 * refused; and the real files give Nynorsk and Bokmål for each of the four words.
 *
 * Spec: H5P-008
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  loadEditorTextsContent,
  loadProgramTexts,
} from '../../../src/learningDesign/content/editorTextsContent.js';
import { PINNED_EDITOR_DIR } from '../../../src/learningDesign/content/installedEditorTexts.js';
import { PROGRAM_TEXTS } from '../../../src/learningDesign/content/programTexts.js';
import { problemsOf, rootWith, VALID } from './editorTextsFixture.js';

/** The valid files, each with one program text. */
const WITH_PROGRAM = {
  nn: `${VALID.nn}programTexts:\n  metadataAdditionalInformation:\n    en: 'Additional information'\n    nn: 'Tilleggsopplysningar'\n`,
  nb: `${VALID.nb}programTexts:\n  contentChangedOk:\n    en: 'OK'\n    nb: 'OK'\n`,
};

/** An installed H5P folder (core and editor) whose program files write `written`, as in the pinned files. */
function installedH5pWith(written: Partial<Record<keyof typeof PROGRAM_TEXTS, string>>): string {
  const root = mkdtempSync(join(tmpdir(), 'h5p-program-'));
  const files: Record<string, string> = {};
  for (const [key, text] of Object.entries(PROGRAM_TEXTS)) {
    const path = text.file.join('/');
    files[path] =
      `${files[path] ?? ''}\n${text.written(written[key as keyof typeof PROGRAM_TEXTS] ?? text.en)}`;
  }
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  mkdirSync(join(root, 'editor', 'language'), { recursive: true });
  return root;
}

describe('[H5P-008] HVL’s texts for words in H5P’s program code (D-171)', () => {
  it('[H5P-008] the real files give Nynorsk and Bokmål for each of the four words', () => {
    // Act
    const texts = loadProgramTexts();
    // Assert
    expect(Object.keys(texts.nn ?? {}).sort()).toEqual(Object.keys(PROGRAM_TEXTS).sort());
    expect(Object.keys(texts.nb ?? {}).sort()).toEqual(Object.keys(PROGRAM_TEXTS).sort());
    expect(texts.nn?.metadataAdditionalInformation).toBe('Tilleggsopplysningar');
    expect(texts.nb?.metadataAdditionalInformation).toBe('Tilleggsopplysninger');
  });

  it('[H5P-008] the group loads per language beside the editor’s own texts', () => {
    // Act
    const loaded = loadEditorTextsContent({
      root: rootWith(WITH_PROGRAM),
      phases: undefined,
      references: undefined,
    });
    // Assert
    expect(loaded.ok && loaded.value.programTexts).toEqual({
      nn: { metadataAdditionalInformation: 'Tilleggsopplysningar' },
      nb: { contentChangedOk: 'OK' },
    });
    expect(loaded.ok && loaded.value.texts.nn).toEqual({ uploadSuccess: ':title vart lasta opp!' });
  });

  it.each([
    [
      'an unknown key',
      "programTexts:\n  dataReset:\n    en: 'Data Reset'\n    nn: 'Nullstilt'\n",
      'dataReset',
    ],
    [
      'an en that is not the code’s English',
      "programTexts:\n  contentChangedTitle:\n    en: 'Data reset'\n    nn: 'Nullstilt'\n",
      "is not the English H5P's program code writes: «Data Reset»",
    ],
    ['markup', "programTexts:\n  contentChangedOk:\n    en: 'OK'\n    nn: '<b>OK</b>'\n", 'must not hold'],
  ])('[H5P-008] refuses %s, with its file and line', (_what, group, message) => {
    // Act
    const problems = problemsOf(rootWith({ nn: `${VALID.nn}${group}`, nb: VALID.nb }));
    // Assert
    expect(problems.join('\n')).toContain(message);
    expect(problems.join('\n')).toContain('editor-texts.nn.yaml:');
  });

  it('[H5P-008] against the installed H5P files, refuses a word the program code no longer writes', () => {
    // Arrange: the pinned editor, and a copy whose metadata form writes another English word
    const changed = installedH5pWith({ metadataAdditionalInformation: 'More information' });
    const installed = (h5p: string) => ({
      kind: 'installed' as const,
      file: join(h5p, 'editor', 'language', 'en.js'),
      texts: { uploadSuccess: ':title was uploaded!', openInNewTab: 'Open in a new tab' },
    });
    // Act
    const pinned = problemsOf(rootWith(WITH_PROGRAM), installed(join(PINNED_EDITOR_DIR, '..')));
    const after = problemsOf(rootWith(WITH_PROGRAM), installed(changed));
    // Assert
    expect(pinned).toEqual([]);
    expect(after).toEqual([
      'editor-texts.nn.yaml:8: programTexts.metadataAdditionalInformation.en: is no longer written by H5P’s program code (h5peditor-metadata.js)',
    ]);
  });
});
