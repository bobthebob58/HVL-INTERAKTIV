/**
 * Content test for the privacy notice's sentence on the «came from Canvas» marker (D-201): it is shown on /personvern
 * in the staff section, names the picker's box by the server's own text, and says what the DPIA's browser-storage
 * row says: one fixed marker, in that tab only, nothing about the person, deleted by the browser when the tab closes,
 * and kept by a copy of the tab (D-211).
 *
 * Spec: DATA-006, LTI-005
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CANVAS_RETURN_KEY } from '../../src/features/canvasReturn/canvasReturnFlag';
import { PRIVACY_SECTIONS } from '../../src/features/info/privacySections';
import { LOCALES, t, type Locale } from '../../src/i18n/translate';

const repoFile = (path: string) =>
  readFileSync(fileURLToPath(new URL(`../../../../${path}`, import.meta.url)), 'utf8');

/** The DPIA's «Cookies and browser storage» row. */
const storageRow = (): string =>
  repoFile('docs/privacy/DPIA-INPUT.md')
    .split('\n')
    .find((line) => line.startsWith('| Cookies and browser storage |')) ?? '';

/** The picker box's link text, as the server shows it. */
const boxLink = (locale: Locale): string =>
  (
    JSON.parse(repoFile(`apps/server/src/i18n/locales/${locale}.json`)) as {
      deepLink: { create: { link: string } };
    }
  ).deepLink.create.link;

/** A name as the page quotes it: «…» in Norwegian, “…” in English. */
const quoted = (name: string, locale: Locale): string => (locale === 'en' ? `“${name}”` : `«${name}»`);

/** The words each language's sentence must hold: one tab, nothing about the person, the tab's close, a copy of it. */
const SAYS: Readonly<Record<Locale, readonly string[]>> = {
  nn: [
    'Canvas',
    'berre den fana',
    'ikkje noko om deg',
    'lukkar fana',
    'kopierer du fana',
    'hentar ho fram att',
  ],
  nb: [
    'Canvas',
    'bare den fanen',
    'ikke noe om deg',
    'lukker fanen',
    'kopierer du fanen',
    'henter den fram igjen',
  ],
  en: ['Canvas', 'that tab only', 'nothing about you', 'close the tab', 'duplicate the tab', 'reopen it'],
};

describe('[DATA-006] the privacy notice says what the tab remembers after «Lag ny aktivitet»', () => {
  it('[DATA-006] the DPIA’s browser-storage row names the marker, where it is kept and when it goes', () => {
    const row = storageRow();
    expect(row).toContain(`\`${CANVAS_RETURN_KEY}\``);
    expect(row).toContain('`sessionStorage`');
    expect(row).toMatch(/deletes it when the tab closes/);
    expect(row).toMatch(/duplicated or restored tab keeps a copy/);
  });

  it.each(LOCALES)(
    '[DATA-006] in %s, privacy.staff5 is shown to staff and says what the row says',
    (locale) => {
      // Act
      const text = t('privacy.staff5', locale);
      // Assert
      const staff = PRIVACY_SECTIONS.find((section) => section.texts.includes('privacy.staff4'));
      expect(staff?.texts).toContain('privacy.staff5');
      expect(text).toContain(quoted(boxLink(locale), locale));
      for (const word of SAYS[locale]) expect(text).toContain(word);
    },
  );
});
