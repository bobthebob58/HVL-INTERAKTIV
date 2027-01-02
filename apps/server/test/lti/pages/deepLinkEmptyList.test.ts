/**
 * Unit tests for what the Deep Linking picker (the list of activities in Canvas) says when it has nothing to list: that
 * activities made in HVL Interaktiv outside Canvas are not lost, that the teacher's Canvas and Feide accounts may not
 * be joined, and who can help. The list holds the launch's account only, and that is another account than the
 * portal's until the two are joined, so the page cannot know whether the teacher has made anything. When the two are
 * joined, the page knows that nothing is missing, and only says that there is nothing to choose.
 *
 * Spec: LTI-005, AUTH-005
 */
import { describe, expect, it } from 'vitest';
import type { Locale } from '../../../src/i18n/translate.js';
import { pickerListRegion } from '../../../src/lti/pages/deepLinkPickerList.js';

const SAYS: readonly (readonly [Locale, RegExp, RegExp])[] = [
  ['nn', /utanfor Canvas, er dei ikkje borte/, /Canvas-kontoen din ikkje er kopla til Feide-kontoen din/],
  ['nb', /utenfor Canvas, er de ikke borte/, /Canvas-kontoen din ikke er koblet til Feide-kontoen din/],
  ['en', /outside Canvas, they are not lost/, /Canvas account may not be joined to your Feide account/],
];

describe('[LTI-005] the picker with an empty list', () => {
  it.each(SAYS)(
    '[LTI-005] in %s: says that nothing is lost, why the list may be empty, and whom to ask',
    (locale, notLost, notJoined) => {
      // Act
      const html = String(pickerListRegion({ locale, activities: [], multiple: false }));
      // Assert
      expect(html).toMatch(notLost);
      expect(html).toMatch(notJoined);
      expect(html).toContain('TeCopp');
      // WHY: «you have no activities yet» would be untrue for a teacher who has made some in the portal.
      expect(html).not.toMatch(/\b(enno|yet)\b|ennå/);
    },
  );

  it.each(['nn', 'nb', 'en'] as const)(
    '[LTI-005][AUTH-005] in %s: a teacher whose accounts are joined is not told that they may not be',
    (locale) => {
      const html = String(pickerListRegion({ locale, activities: [], multiple: false, joined: true }));
      expect(html).toContain('<p>');
      expect(html).not.toMatch(/Feide|TeCopp/);
    },
  );
});
