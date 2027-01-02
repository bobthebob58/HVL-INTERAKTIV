/**
 * Component tests for the help page's advice on personal data, in nn, nb and en: three points, on tasks that make a
 * student write about people, on scenarios about the students' own private matters, and on pictures, sound and video
 * of people. Three risks in the input to the data protection assessment rest on this advice
 * (docs/privacy/DPIA-INPUT.md, R30, R31 and R43), so a point that disappears must be noticed.
 *
 * Spec: PROD-018
 */
// @vitest-environment jsdom
import { render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HelpSections } from '../../src/features/info/HelpSections';
import { HELP_SECTIONS } from '../../src/features/info/helpSections';
import { contentTypeName } from '../../src/i18n/contentTypeName';
import { t, type Locale } from '../../src/i18n/translate';

const POINTS: readonly (readonly [Locale, readonly RegExp[]])[] = [
  ['nn', [/skrive namn eller opplysningar/, /private forhold hos studentane/, /personar som har sagt ja/]],
  ['nb', [/skrive navn eller opplysninger/, /private forhold hos studentene/, /personer som har sagt ja/]],
  ['en', [/write names or details/, /students’ own private matters/, /people who have agreed/]],
];

describe('[PROD-018] the help page’s advice on personal data', () => {
  it.each(POINTS)('[PROD-018] in %s: three points, one for each risk', (locale, points) => {
    // Act
    render(<HelpSections sections={HELP_SECTIONS} locale={locale} />);
    // Assert
    const section = document.getElementById('personvern')?.closest('section') as HTMLElement;
    expect(within(section).getByRole('heading', { level: 2 }).textContent).toBe(
      t('help.privacyHeading', locale),
    );
    const items = within(section)
      .getAllByRole('listitem')
      .map((item) => item.textContent);
    expect(items).toEqual(points.map((point) => expect.stringMatching(point)));
    // WHY: the choices are stored only for this content type, so the sentence names it by the app's name.
    expect(items[1]).toContain(contentTypeName('H5P.BranchingScenario', locale));
  });
});
