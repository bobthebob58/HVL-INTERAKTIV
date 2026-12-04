/**
 * Unit tests for the plain name of a piece (D-204): a refusal names a piece as the editor's list does, in the
 * reader's language, from HVL's text files; English from the same files; the code name only when no file has one.
 *
 * Spec: H5P-002
 */
import { describe, expect, it } from 'vitest';
import { pieceTitleOf } from '../../src/h5p/pieceTitle.js';
import { loadH5pServerTexts } from '../../src/learningDesign/content/h5pServerTextsContent.js';

const REFUSED = ['H5P.Timeline', 'H5P.IFrameEmbed', 'H5P.ImageHotspotQuestion'];

describe('[H5P-002] the plain name of a piece', () => {
  it('[H5P-002] HVL’s name in nn or nb, else the English title, else the code name', () => {
    // Arrange: nb has no name of its own, and one nn name is empty
    const titleOf = pieceTitleOf({
      nn: { titles: { 'H5P.Timeline': 'Tidslinje', 'H5P.Empty': ' ' } },
      nb: { titles: {} },
      englishTitles: { 'H5P.Timeline': 'Timeline', 'H5P.Empty': 'Empty' },
    });
    // Act
    const names = [
      titleOf('H5P.Timeline', 'nn'),
      titleOf('H5P.Timeline', 'nb'),
      titleOf('H5P.Timeline', 'en'),
      titleOf('H5P.Empty', 'nn'),
      titleOf('H5P.Unknown', 'nn'),
      titleOf('H5P.Unknown', 'en'),
    ];
    // Assert
    expect(names).toEqual(['Tidslinje', 'Timeline', 'Timeline', 'Empty', 'H5P.Unknown', 'H5P.Unknown']);
  });

  it('[H5P-002] a name from the files is never read from an object’s own machinery', () => {
    const titleOf = pieceTitleOf({ nn: { titles: {} }, englishTitles: {} });
    expect(['constructor', '__proto__', 'toString'].map((name) => titleOf(name, 'nn'))).toEqual([
      'constructor',
      '__proto__',
      'toString',
    ]);
  });

  it('[H5P-002] HVL’s text files name the three refused pieces in nn, nb and en', () => {
    // Act
    const titleOf = pieceTitleOf(loadH5pServerTexts());
    const names = (['nn', 'nb', 'en'] as const).map((locale) => REFUSED.map((name) => titleOf(name, locale)));
    // Assert
    expect(names).toEqual([
      ['Tidslinje', 'Innbygging med iframe', 'Finn klikkpunktet'],
      ['Tidslinje', 'Innbygging med iframe', 'Finn klikkpunktet'],
      ['Timeline', 'Iframe Embedder', 'Find the Hotspot'],
    ]);
  });
});
