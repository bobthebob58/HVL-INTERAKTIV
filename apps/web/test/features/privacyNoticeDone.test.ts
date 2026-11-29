/**
 * Content tests for what the privacy notice states as done (D-157). A sentence that says something happens is held to
 * the server code that does it, and what HVL's people must do by hand is said as HVL's duty, never as done:
 * - the login log and the other audit rows are deleted after 2 years, by the hourly job the server starts;
 * - learning data goes on the purge's run date, 31 August or a later day before the new year (D-107);
 * - the year's key is destroyed by hand; the server reminds each time it starts (a warning, until it is removed);
 * - the service sends the data encrypted to its database and storage, which production enforces (not the hop from
 *   HVL's reverse proxy to the server, which is HVL's), and HVL must store it in Norway or the EEA.
 *
 * Spec: DATA-006, DATA-007, DATA-003, DATA-004
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PRIVACY_SECTIONS } from '../../src/features/info/privacySections';
import { t, type Locale, type MessageKey } from '../../src/i18n/translate';

const SERVER = new URL('../../../server/', import.meta.url);
const server = (path: string): string => readFileSync(fileURLToPath(new URL(path, SERVER)), 'utf8');
const migration = (suffix: string): string => {
  const folders = readdirSync(fileURLToPath(new URL('prisma/migrations/', SERVER)));
  const folder = folders.find((name) => name.endsWith(suffix));
  return folder ? server(`prisma/migrations/${folder}/migration.sql`) : '';
};
const shown = new Set(PRIVACY_SECTIONS.flatMap((section) => section.texts));
const say = (key: MessageKey) => ({ nn: t(key, 'nn'), nb: t(key, 'nb'), en: t(key, 'en') });

/** Words a sentence must hold, and words it must not, per locale. */
const HOW_LONG: Readonly<Record<Locale, { readonly has: readonly string[]; readonly not: RegExp }>> = {
  nn: {
    has: ['31.\u00a0august', 'før nyttår', 'for hand', 'kvar gong ho startar'],
    not: /30 dagar|blir òg nøkkelen/,
  },
  nb: {
    has: ['31.\u00a0august', 'før nyttår', 'for hånd', 'hver gang den starter'],
    not: /30 dager|blir også nøkkelen/,
  },
  en: {
    has: ['31\u00a0August', 'before the new year', 'by hand', 'each time it starts'],
    not: /30 days|is destroyed too/,
  },
};
const SAFETY: Readonly<Record<Locale, { readonly has: readonly string[]; readonly not: RegExp }>> = {
  nn: {
    has: ['sender opplysningane kryptert til databasen', 'HVL skal lagre', 'EØS', 'reservekopiane'],
    not: /er lagra/,
  },
  nb: {
    has: ['sender opplysningene kryptert til databasen', 'HVL skal lagre', 'EØS', 'sikkerhetskopiene'],
    not: /er lagret/,
  },
  en: {
    has: ['sends the data encrypted to the database', 'HVL must store', 'EEA', 'backups'],
    not: /is stored/,
  },
};

describe('[DATA-006] the privacy notice states as done only what the service does', () => {
  it('[DATA-007] the three sentences on the 2-year log are kept by the hourly deletion the server starts', () => {
    // Act
    const keys = ['privacy.login4', 'privacy.staff2', 'privacy.howLong2'] as const;
    // Assert
    for (const key of keys) {
      expect(shown.has(key)).toBe(true);
      expect(say(key).nn).toContain('2 år');
      expect(say(key).en).toContain('2 years');
    }
    expect(migration('_audit_retention')).toContain("interval '2 years'");
    expect(server('src/server/main.ts')).toContain('new AuditRetentionJob(');
  });

  it.each(['nn', 'nb', 'en'] as const)(
    '[DATA-003] in %s, learning data goes on the run date, and the key is destroyed by hand',
    (locale) => {
      // Act
      const text = say('privacy.howLong1')[locale];
      // Assert
      for (const word of HOW_LONG[locale].has) expect(text).toContain(word);
      expect(text).not.toMatch(HOW_LONG[locale].not);
    },
  );

  it('[DATA-003] the run date and the reminder are the server’s: 31 August to 31 December, and a warning', () => {
    // Act
    const calendar = server('src/privacy/purge/purgeCalendar.ts');
    const job = server('src/privacy/purge/RetentionPurgeJob.ts');
    // Assert
    expect(calendar).toContain('DEFAULT_PURGE_RUN_DATE: PurgeRunDate = Object.freeze({ month: 8, day: 31 })');
    expect(calendar).toContain("'must be a day from 08-31 to 12-31");
    expect(job).toContain('the job does not destroy the year');
    expect(job).toContain('staleSecretYears(');
    expect(job).toContain('at `start()` and after each completed real run');
  });

  it.each(['nn', 'nb', 'en'] as const)(
    '[DATA-004] in %s, the data is sent encrypted, and where it is stored is HVL’s duty',
    (locale) => {
      // Act
      const text = say('privacy.safety1')[locale];
      // Assert
      for (const word of SAFETY[locale].has) expect(text).toContain(word);
      expect(text).not.toMatch(SAFETY[locale].not);
    },
  );

  it('[DATA-004] production refuses a connection that is not encrypted, as the notice says', () => {
    // Act
    const rule = server('src/config/connectionEncryption.ts');
    // Assert
    expect(rule).toContain("searchParams.getAll('sslmode')");
    expect(rule).toContain("!== 'rediss:'");
  });
});
