/**
 * Component tests for the help page's steps for creating an activity from Canvas: a paragraph above the numbered
 * steps says when they apply (the list in Canvas offers «Lag ny aktivitet», Create a new activity). Otherwise it says
 * that an activity made in HVL Interaktiv does not come up in that list, and whom to ask, in nn, nb and en.
 *
 * Spec: PROD-018
 */
// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { HelpSections } from '../../src/features/info/HelpSections';
import { HELP_SECTIONS } from '../../src/features/info/helpSections';
import { t, type Locale } from '../../src/i18n/translate';

const LOCALES: readonly Locale[] = ['nn', 'nb', 'en'];
const OTHERWISE = [
  /Då kjem ikkje aktivitetar du lagar i HVL Interaktiv, opp i lista\. Spør TeCopp/,
  /Da kommer ikke aktiviteter du lager i HVL Interaktiv, opp i listen\. Spør TeCopp/,
  /activities you make in HVL Interaktiv do not come up in the list\. Ask TeCopp/,
];

afterEach(cleanup);

describe('[PROD-018] the help page’s steps from Canvas', () => {
  it.each(LOCALES)(
    '[PROD-018] in %s: a paragraph above the steps from Canvas says when they apply and what holds otherwise',
    (locale) => {
      // WHY: the picker offers «Lag ny aktivitet» only where the platform links Canvas users to Feide, a setting
      //      the web app does not know, so the steps say when they apply.
      // Arrange
      render(<HelpSections sections={HELP_SECTIONS} locale={locale} />);
      const canvas = document.getElementById('canvas')?.closest('section') as HTMLElement;
      // Act
      const heading = within(canvas).getByRole('heading', {
        level: 3,
        name: t('help.canvasCreateHeading', locale),
      });
      const when = heading.nextElementSibling as HTMLElement;
      // Assert
      expect(when.tagName).toBe('P');
      expect(when.textContent).toBe(t('help.canvasCreateWhen', locale));
      expect(when.nextElementSibling?.tagName).toBe('OL');
      expect(t('help.canvasCreateWhen', locale)).toMatch(OTHERWISE[LOCALES.indexOf(locale)] as RegExp);
    },
  );
});
