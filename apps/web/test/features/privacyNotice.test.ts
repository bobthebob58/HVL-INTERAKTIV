/**
 * Content tests for the privacy notice against docs/privacy/DATA-INVENTORY.md: every sentence that says what is kept
 * about a learner or an author, and for how long, is pinned to the inventory row it summarises. When a row's category
 * or retention changes, or a sentence loses its period, the test fails until the notice and the inventory agree again.
 * What the notice must not claim is tested in privacyNoticeScope.test.ts; the pins are in ../support/privacyPins.ts.
 *
 * Spec: DATA-006, DATA-002, DATA-009
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PRIVACY_SECTIONS } from '../../src/features/info/privacySections';
import { t, type Locale } from '../../src/i18n/translate';
import { PINS } from '../support/privacyPins';

const INVENTORY = readFileSync(
  fileURLToPath(new URL('../../../../docs/privacy/DATA-INVENTORY.md', import.meta.url)),
  'utf8',
);

/** The cells of one inventory row: purpose, category, legal basis, retention, location. */
function inventoryRow(section: string, field: string): readonly string[] {
  const body = INVENTORY.split(/^## /m).find((part) => part.startsWith(`${section}\n`)) ?? '';
  const row = body.split('\n').find((line) => line.startsWith(`| ${field} |`));
  if (!row) throw new Error(`no inventory row ${section} / ${field}`);
  return row
    .split('|')
    .slice(2, -1)
    .map((cell) => cell.trim());
}

const LOCALES: readonly Locale[] = ['nn', 'nb', 'en'];
const shown = new Set(PRIVACY_SECTIONS.flatMap((section) => section.texts));

describe('[DATA-006] the privacy notice says what the data inventory holds true', () => {
  it.each(PINS.map((pin) => [pin.key, pin.row.join(' / '), pin] as const))(
    '[DATA-006] %s matches the inventory row %s',
    (_key, _row, pin) => {
      // Arrange
      const [, category, , retention] = inventoryRow(...pin.row);
      // Act
      const texts = LOCALES.map((locale) => [locale, t(pin.key, locale)] as const);
      // Assert
      expect(shown.has(pin.key)).toBe(true);
      expect(category).toMatch(pin.category);
      expect(retention).toMatch(pin.retention);
      for (const [locale, text] of texts) for (const word of pin.says[locale]) expect(text).toContain(word);
    },
  );

  it('[DATA-002] says that learner rows hold no name or e-mail, and never a national identity number', () => {
    expect(INVENTORY).toContain('Learner rows have no name or e-mail (database CHECK constraint, DATA-002).');
    expect(t('privacy.learners1', 'nn')).toContain('Fødselsnummeret ditt lagrar vi aldri');
    expect(t('privacy.learners1', 'en')).toContain('We never store your national identity number');
  });

  it('[DATA-009] says the service logs hold no personal data and last 30 days, as the inventory does', () => {
    // WHY: the inventory's sentence goes on after "30 days" since S6 step 5, to point to the request log's fields.
    expect(INVENTORY).toMatch(/They contain no personal data \(`DATA-009`\) and are kept for 30 days[.;]/);
    expect(t('privacy.howLong3', 'nn')).toContain('30 dagar');
    expect(t('privacy.howLong3', 'en')).toContain('30 days');
  });
});
