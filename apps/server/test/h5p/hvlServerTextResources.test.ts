/**
 * Tests for laying HVL's Nynorsk texts over the H5P server library's translations (D-168): the translation function
 * then answers HVL's text for nn, keeps the server library's Bokmål and English, gives a library's name in both
 * places the library looks it up, and leaves the resources it was given unchanged.
 *
 * Spec: H5P-008
 */
import { describe, expect, it } from 'vitest';
import { createHvlTranslationCallback } from '../../src/h5p/HvlTranslationCallback.js';
import { loadH5pTranslationResources } from '../../src/h5p/h5pTranslationResources.js';
import { withHvlServerTexts } from '../../src/h5p/hvlServerTextResources.js';

const TEXTS = {
  nn: {
    'copyright-semantics': { title: 'Tittel (HVL)' },
    'metadata-semantics': { 'license-extras': 'Tillegg til lisensen' },
    client: { fullscreen: 'Fullskjerm (HVL)' },
    titles: { 'H5P.Column': 'Kolonne', 'H5P.Timeline': 'Tidslinje' },
  },
  nb: { client: { reuse: 'Gjenbruk (HVL)' }, titles: { 'H5P.Column': 'Kolonne (nb)' } },
};

describe('[H5P-008] HVL’s texts laid over the H5P server library’s (D-168)', () => {
  it('[H5P-008] nn and nb answer HVL’s text of their language; en and the keys HVL does not give keep the server library’s (D-170)', () => {
    // Arrange
    const t = createHvlTranslationCallback(withHvlServerTexts(loadH5pTranslationResources(), TEXTS));
    const lumi = createHvlTranslationCallback();
    // Act
    const nn = [
      t('copyright-semantics:title', 'nn'),
      t('metadata-semantics:license-extras', 'nn'),
      t('client:fullscreen', 'nn'),
    ];
    const others = ['nb', 'en'].map((language) => t('client:fullscreen', language));
    // Assert
    expect(nn).toEqual(['Tittel (HVL)', 'Tillegg til lisensen', 'Fullskjerm (HVL)']);
    expect(t('client:reuse', 'nb')).toBe('Gjenbruk (HVL)');
    expect(t('client:reuse', 'en')).toBe(lumi('client:reuse', 'en'));
    expect(others).toEqual(['nb', 'en'].map((language) => lumi('client:fullscreen', language)));
    expect(t('client:download', 'nn')).toBe(lumi('client:download', 'nn'));
  });

  it('[H5P-008] a library’s name is HVL’s in both places the server library looks, also without an entry there', () => {
    // Act
    const t = createHvlTranslationCallback(withHvlServerTexts(loadH5pTranslationResources(), TEXTS));
    // Assert
    expect(t('hub:H5P_Column.title', 'nn')).toBe('Kolonne');
    expect(t('library-metadata:H5P_Column.title', 'nn')).toBe('Kolonne');
    expect(t('hub:H5P_Timeline.title', 'nn')).toBe('Tidslinje');
    expect(t('library-metadata:H5P_Column.title', 'nb')).toBe('Kolonne (nb)');
    expect(t('hub:H5P_Column.summary', 'nn')).toBe(
      createHvlTranslationCallback()('hub:H5P_Column.summary', 'nn'),
    );
    // WHY: the type list asks the name in English too; an English author must get H5P's own, never HVL's Bokmål.
    const lumi = createHvlTranslationCallback();
    for (const key of ['hub:H5P_Column.title', 'library-metadata:H5P_Column.title'])
      expect([key, t(key, 'en')]).toEqual([key, lumi(key, 'en')]);
  });

  it('[H5P-008] leaves the resources it was given unchanged, and no texts is the server library’s own', () => {
    // Arrange
    const resources = loadH5pTranslationResources();
    const before = JSON.stringify(resources);
    // Act
    const laid = withHvlServerTexts(resources, TEXTS);
    const none = withHvlServerTexts(resources, {});
    // Assert
    expect(JSON.stringify(resources)).toBe(before);
    expect(laid).not.toBe(resources);
    expect(JSON.stringify(none)).toBe(before);
  });
});
