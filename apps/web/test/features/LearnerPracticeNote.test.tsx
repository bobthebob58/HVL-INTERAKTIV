/**
 * Tests the short note a learner gets under the player in Canvas (D-183): the points are for practice and do not count
 * towards the grade, and the learner can carry on where they left off, in nn, nb and en; a teacher's view has no such
 * note.
 *
 * Spec: LTI-012, UD-013, PROD-008
 */
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LtiPlayView } from '../../src/features/lti/LtiPlayView';
import { resetTakenLtikForTests } from '../../src/features/lti/ltikFromAddress';
import { LocaleProvider } from '../../src/i18n/LocaleContext';
import type { Locale } from '../../src/i18n/translate';
import { fakeFetch } from '../support/fakeFetch';

const LAUNCH = {
  contentId: '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f',
  title: 'Celler og vev',
  locale: 'nn',
} as const;
const NOTE: Readonly<Record<Locale, string>> = {
  nn: 'Til øving: poenga er for læring undervegs, ikkje for eksamen. Du kan halde fram der du slapp.',
  nb: 'Til øving: poengene er for læring underveis, ikke for eksamen. Du kan fortsette der du slapp.',
  en: 'For practice: the points are for learning as you go, not for an exam. You can carry on where you left off.',
};

const open = (locale: Locale, mayEdit: boolean) => {
  resetTakenLtikForTests();
  window.history.replaceState(null, '', '/app/play?ltik=abc');
  fakeFetch({
    'GET /api/me': { status: 200, body: { kind: 'lti', locale, roles: [], dismissedNotices: [] } },
  });
  render(
    <LocaleProvider locale={locale}>
      <LtiPlayView launch={{ ...LAUNCH, locale, mayEdit }} />
    </LocaleProvider>,
  );
};

describe('[LTI-012] the learner’s note under the player', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it.each(['nn', 'nb', 'en'] as const)(
    '[LTI-012] a learner reads that the points are for practice, in %s',
    (locale) => {
      // Act
      open(locale, false);
      // Assert
      const note = screen.getByText(
        (_, element) => element?.tagName === 'P' && element.textContent === NOTE[locale],
      );
      expect(
        note.compareDocumentPosition(screen.getByTitle(/Celler og vev/)) & Node.DOCUMENT_POSITION_PRECEDING,
      ).toBe(Node.DOCUMENT_POSITION_PRECEDING);
    },
  );

  it('[LTI-012] a teacher’s view has no learner’s note', () => {
    // Act
    open('nn', true);
    // Assert
    expect(screen.queryByText(/Til øving:/)).toBeNull();
  });
});
