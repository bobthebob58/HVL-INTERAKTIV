/**
 * Unit tests for the texts of the dialog about a newer stored version: translated in each language, with «Lagre som ny
 * versjon» in the portal only and the way to see the stored version in Canvas only.
 *
 * Spec: PROD-013, PROD-012
 */
import { describe, expect, it } from 'vitest';
import { LOCALES, t } from '../../../src/i18n/translate.js';
import { saveChoiceMessages } from '../../../src/learningDesign/safeEditing/saveChoiceMessages.js';
import { saveOutdatedMessages } from '../../../src/learningDesign/safeEditing/saveOutdatedMessages.js';

describe('[PROD-013] saveOutdatedMessages', () => {
  it.each(LOCALES)('[PROD-012] every text is translated in %s, none falls back to its key', (language) => {
    const texts = [false, true].flatMap((inCanvas) =>
      Object.values(saveOutdatedMessages(language, inCanvas)),
    );
    expect(texts.length).toBeGreaterThan(0);
    expect(texts.filter((text) => /^(safeEditing|page)\./.test(text))).toEqual([]);
  });

  it('[PROD-013] only the portal offers a new version, and only Canvas says how to see the stored one', () => {
    // Act
    const portal = saveOutdatedMessages('nn', false);
    const canvas = saveOutdatedMessages('nn', true);
    // Assert
    const onlyIn = (one: object, other: object) => Object.keys(one).filter((key) => !(key in other));
    expect(onlyIn(portal, canvas).sort()).toEqual(['copying', 'saveAsCopy', 'saveAsCopyHint', 'savedAsCopy']);
    expect(onlyIn(canvas, portal)).toEqual(['canvasPointer']);
  });

  it.each(LOCALES)('[PROD-013] names its choices in %s as the texts and the other dialog do', (language) => {
    // Act
    const portal = saveOutdatedMessages(language, false);
    const canvas = saveOutdatedMessages(language, true);
    // Assert
    expect(portal.body).toContain(portal.saveAnyway);
    expect(portal.saveAsCopyHint).toContain(portal.saveAsCopy);
    expect(canvas.canvasPointer).toContain(canvas.cancel);
    expect(portal.saveAsCopy).toBe(saveChoiceMessages(language, false).saveAsCopy);
    expect(portal.savedAnyway).toContain(t('page.editor.saved', {}, language).replace('.', ''));
  });
});
