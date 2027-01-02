/**
 * Tests for HVL's texts for H5P's editor itself (`content/h5p-tekstar/editor-texts.{nn,nb}.yaml`, D-166): the real
 * files load into the texts the editor page carries, and the Nynorsk one keeps a button's visible word in its name
 * (WCAG 2.5.3); no files is no texts and one file alone is a problem; and a text that holds markup, `&`, a quotation
 * mark, a backtick or the wrong placeholders, an `en` with markup and a key that would reach a prototype are refused
 * with their file, line and key, except the link in the English of the upload tab's sentence, which HVL's text replaces
 * without markup; the «add video» dialog names Panopto and invites no YouTube link (D-196). Against
 * the installed editor: ./editorTextsInstalled.test.ts.
 *
 * Spec: H5P-008, H5P-010
 */
import { describe, expect, it } from 'vitest';
import {
  describeEditorTextsContent,
  loadEditorTexts,
  loadEditorTextsContent,
} from '../../../src/learningDesign/content/editorTextsContent.js';
import { problemsOf, rootWith, VALID } from './editorTextsFixture.js';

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

  it('[H5P-008] the real Nynorsk file keeps the important instructions’ visible word in their button’s name', () => {
    // Act
    const { nn } = loadEditorTexts();
    // Assert: WCAG 2.5.3, the button shows `hide` and is named by `hideImportantInstructions` (h5peditor.js).
    expect(nn?.hideImportantInstructions?.startsWith(`${nn?.hide} `)).toBe(true);
  });

  it('[H5P-010] the «add video» dialog names Panopto and says that YouTube is not played, in Nynorsk and Bokmål', () => {
    // Act
    const texts = loadEditorTexts();
    // Assert: H5P's own texts invite a YouTube link («Paste YouTube link or other video source URL»)
    const notPlayed = { nn: 'spelar ikkje av video frå YouTube', nb: 'spiller ikke av video fra YouTube' };
    for (const language of ['nn', 'nb'] as const) {
      const title = texts[language]?.enterVideoTitle ?? '';
      const description = texts[language]?.addVideoDescription ?? '';
      expect(title, language).toContain('Panopto');
      expect(title, language).not.toMatch(/YouTube|Vimeo/i);
      expect(description, language).toMatch(/^HVL bruker Panopto til video\./);
      expect(description, language).toContain(notPlayed[language]);
      expect(description, language).not.toMatch(/støtt|Vimeo/i);
    }
  });

  it('[H5P-008] the upload tab says which files work, and the notice after an upload asks for a look, in Nynorsk and Bokmål', () => {
    const texts = loadEditorTexts();
    const look = { nn: 'Sjå over aktiviteten før du lagrar.', nb: 'Se over aktiviteten før du lagrer.' };
    for (const language of ['nn', 'nb'] as const) {
      expect(texts[language]?.uploadInstructionsTitle, language).toMatch(/\(\.h5p\).*H5P\.com\.$/);
      expect(texts[language]?.uploadSuccess, language).toMatch(/^:title /);
      expect(texts[language]?.uploadSuccess, language).toContain(look[language]);
    }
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
    ['an ampersand', "    nn: ':title vart lasta opp &amp; lagra!'", 'must not hold'],
    ['a lone >', "    nn: ':title vart lasta opp >'", 'must not hold'],
    ['a backtick', "    nn: ':title vart `lasta` opp!'", 'must not hold'],
    ['a missing placeholder', "    nn: 'Fila vart lasta opp!'", 'must hold the placeholders of en'],
    [
      'an extra placeholder',
      "    nn: ':title vart lasta opp av :owner!'",
      'must hold the placeholders of en',
    ],
    ['a placeholder twice', "    nn: ':title vart lasta opp, :title!'", 'must hold the placeholders of en'],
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

  it('[H5P-008] refuses an en that holds markup, at its file, line and key', () => {
    // Arrange
    const nn = VALID.nn.replace("en: ':title was uploaded!'", "en: ':title was <b>uploaded</b>!'");
    // Act
    const problems = problemsOf(rootWith({ nn, nb: VALID.nb }));
    // Assert
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^editor-texts\.nn\.yaml:4: core\.uploadSuccess\.en: must not hold < or >/);
  });

  it('[H5P-008] takes a plain text for the one sentence whose English holds a link, and still refuses markup in it', () => {
    // Arrange: the upload tab's sentence (D-245)
    const entry = (own: string) =>
      `${VALID.nn}  uploadInstructionsContent:\n    en: 'See <a href="https://h5p.org">H5P.org</a>.'\n    nn: '${own}'\n`;
    // Act
    const plain = problemsOf(rootWith({ nn: entry('Sjå hjelpesida.'), nb: VALID.nb }));
    const linked = problemsOf(rootWith({ nn: entry('Sjå <a>hjelpesida</a>.'), nb: VALID.nb }));
    // Assert
    expect(plain).toEqual([]);
    expect(linked).toHaveLength(1);
    expect(linked[0]).toMatch(
      /^editor-texts\.nn\.yaml:8: core\.uploadInstructionsContent\.nn: must not hold/,
    );
  });

  it('[H5P-008] the upload tab’s sentence points to the help page, in Nynorsk and Bokmål', () => {
    const texts = loadEditorTexts();
    expect(texts.nn?.uploadInstructionsContent).toMatch(/^På hjelpesida står det korleis du lastar ned /);
    expect(texts.nb?.uploadInstructionsContent).toMatch(/^På hjelpesiden står det hvordan du laster ned /);
  });

  it('[H5P-008] refuses a key that would reach a prototype, and a key that is not an identifier', () => {
    // Arrange
    const entries = ['__proto__', 'constructor', 'prototype', "'bad-key'"].map(
      (key) => `  ${key}:\n    en: 'x'\n    nn: 'y'\n`,
    );
    // Act
    const problems = problemsOf(rootWith({ nn: VALID.nn + entries.join(''), nb: VALID.nb }));
    // Assert
    expect(problems).toEqual([
      'editor-texts.nn.yaml:6: core.__proto__: is not allowed as a key',
      'editor-texts.nn.yaml:9: core.constructor: is not an editor text key',
      'editor-texts.nn.yaml:12: core.prototype: is not an editor text key',
      'editor-texts.nn.yaml:15: core.bad-key: is not an editor text key (letters and digits)',
    ]);
  });
});
