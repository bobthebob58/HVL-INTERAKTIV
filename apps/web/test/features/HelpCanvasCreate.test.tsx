/**
 * Component tests for the help page's steps for creating an activity from Canvas: a paragraph above the numbered
 * steps says when they apply (the list in Canvas offers «Lag ny aktivitet», Create a new activity) and what to do
 * otherwise, in nn, nb and en.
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
  /først og legg han inn i Canvas/,
  /først og legger den inn i Canvas/,
  /first and .*Canvas/,
];

afterEach(cleanup);

describe('[PROD-018] the help page’s steps from Canvas', () => {
  it.each(LOCALES)(
    '[PROD-018] in %s: a paragraph above the steps from Canvas says when they apply and what to do otherwise',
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
