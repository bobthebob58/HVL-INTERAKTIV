/**
 * Test that HVL's texts name each «Show solution» button by the word it shows (D-169, D-170; WCAG 2.2 2.5.3 Label in
 * Name): for the seven types with such a button, in Nynorsk and Bokmål, the overlay has both the button's text and
 * the name H5P gives it for screen readers (its `aria-label`), and that name starts with the button's text.
 *
 * Spec: H5P-008
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { STUDIO_CONTENT_ROOT } from '../../../src/learningDesign/content/loadStudioContent.js';

/** Each type: the button's text and the name H5P reads out for it, as `defaults` paths. */
const BUTTONS = {
  'H5P.MultiChoice 1.16': ['UI.showSolutionButton', 'UI.a11yShowSolution'],
  'H5P.TrueFalse 1.8': ['l10n.showSolutionButton', 'l10n.a11yShowSolution'],
  'H5P.MarkTheWords 1.11': ['showSolutionButton', 'a11yShowSolution'],
  'H5P.MultiMediaChoice 0.3': ['l10n.showSolutionButtonText', 'l10n.showSolution'],
  'H5P.Blanks 1.14': ['showSolutions', 'a11yShowSolution'],
  'H5P.DragText 1.10': ['showSolution', 'a11yShowSolution'],
  'H5P.Essay 1.5': ['showSolution', 'ariaShowSolution'],
} as const;

type Entries = Record<string, Record<string, string> | undefined>;

/** The `defaults` of one type in `library-texts.<language>.yaml`. */
function defaultsOf(language: 'nn' | 'nb', library: string): Entries {
  const file = join(STUDIO_CONTENT_ROOT, 'h5p-tekstar', `library-texts.${language}.yaml`);
  const texts = parse(readFileSync(file, 'utf8')) as {
    libraries: Record<string, { defaults?: Entries }>;
  };
  return texts.libraries[library]?.defaults ?? {};
}

describe('[H5P-008] a «Show solution» button is named by the word it shows', () => {
  it.each(['nn', 'nb'] as const)(
    '[H5P-008] in %s, the screen-reader name of each solution button starts with its text',
    (language) => {
      // Act
      const named = Object.entries(BUTTONS).map(([library, [shown, spoken]]) => {
        const entries = defaultsOf(language, library);
        const [text, name] = [entries[shown]?.[language], entries[spoken]?.[language]];
        return { library, text, startsName: text !== undefined && name?.startsWith(`${text}.`) };
      });
      // Assert
      expect(named.filter((n) => n.text === undefined || !n.startsName)).toEqual([]);
    },
  );
});
