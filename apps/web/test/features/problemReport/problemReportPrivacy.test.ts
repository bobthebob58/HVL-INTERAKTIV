/**
 * Reader tests for what the privacy notice says about a problem report (D-156): it is an e-mail from the person's
 * own mail program, and the service keeps no copy. The code that builds the report is pinned beside the words: it
 * makes no request and uses no storage, so a change on either side fails until both agree again.
 *
 * Spec: PROD-015, DATA-006
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PRIVACY_SECTIONS } from '../../../src/features/info/privacySections';
import { t, type Locale } from '../../../src/i18n/translate';

const FOLDER = fileURLToPath(new URL('../../../src/features/problemReport/', import.meta.url));
const WORDS: Readonly<Record<Locale, { readonly own: string; readonly copy: string }>> = {
  nn: { own: 'frå ditt eige e-postprogram', copy: 'tek ikkje vare på nokon kopi' },
  nb: { own: 'fra ditt eget e-postprogram', copy: 'tar ikke vare på noen kopi' },
  en: { own: 'from your own mail program', copy: 'keeps no copy' },
};

describe('[PROD-015] the privacy notice on problem reports, as the code does it', () => {
  it.each(['nn', 'nb', 'en'] as const)(
    '[DATA-006] in %s says the report is the person’s own e-mail and no copy is kept',
    (locale) => {
      // Act
      const text = t('privacy.problem1', locale);
      // Assert
      expect(PRIVACY_SECTIONS.some((section) => section.texts.includes('privacy.problem1'))).toBe(true);
      expect(text).toContain(WORDS[locale].own);
      expect(text).toContain(WORDS[locale].copy);
    },
  );

  it('[PROD-015] the report’s code makes no request and stores nothing in the browser', () => {
    // Arrange
    const files = readdirSync(FOLDER).filter((name) => /\.tsx?$/.test(name));
    // Act
    const sources = files.map((name) => readFileSync(`${FOLDER}${name}`, 'utf8')).join('\n');
    // Assert
    expect(files.length).toBeGreaterThanOrEqual(5);
    expect(sources).not.toMatch(
      /\bfetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie/,
    );
    expect(sources).not.toMatch(/from '\.\.\/\.\.\/api\//);
  });
});
