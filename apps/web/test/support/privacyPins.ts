/**
 * privacyPins — the privacy notice's sentences that say what is kept and for how long, each pinned to the row of
 * docs/privacy/DATA-INVENTORY.md it summarises, with the words each language's sentence must hold.
 *
 * Why: the notice must stay true to the inventory (DATA-006); the pins are data, kept apart from the test that reads
 *      them so each file keeps one job (DOC-007).
 * Spec: DATA-006, DATA-002, DATA-009
 * Invariants: a pin names a message key the privacy page shows, an inventory section and field that exist, and
 *   patterns for the row's category and retention cells.
 * Tests: read by apps/web/test/features/privacyNotice.test.ts.
 */
import type { Locale, MessageKey } from '../../src/i18n/translate';

/** One pinned sentence: the inventory row, what the row must say, and the words the sentence must hold. */
export interface Pin {
  readonly key: MessageKey;
  readonly row: readonly [section: string, field: string];
  readonly category: RegExp;
  readonly retention: RegExp;
  readonly says: Readonly<Record<Locale, readonly string[]>>;
}

/** The pinned sentences of the privacy notice, each with its inventory row. */
export const PINS: readonly Pin[] = [
  {
    key: 'privacy.login1',
    row: ['Redis keys', 'session `idTokenEncrypted`'],
    category: /learner PII \(encrypted\)/,
    retention: /^Logout, 2 h idle or 12 h absolute$/,
    says: {
      nn: ['kryptert', '2 timar', '12 timar', 'namnet', 'e-postadressa', 'Feide-ID-en', 'loggar ut'],
      nb: ['kryptert', '2 timer', '12 timer', 'navnet', 'e-postadressen', 'Feide-ID-en', 'logger ut'],
      en: ['encrypted', '2 hours', '12 hours', 'name', 'e-mail address', 'Feide ID', 'log out'],
    },
  },
  {
    key: 'privacy.login2',
    row: ['LtiIdToken', '`claims`'],
    category: /^Learner PII$/,
    retention: /^24 h\b/,
    says: {
      nn: ['Canvas-ID-en', '24 timar'],
      nb: ['Canvas-ID-en', '24 timer'],
      en: ['Canvas ID', '24 hours'],
    },
  },
  {
    key: 'privacy.login3',
    row: ['GradeSyncJob', '`ltiSubEncrypted`'],
    category: /^Learner PII \(encrypted\)$/,
    // WHY: D-104 clears it 30 days after the job stopped, whether it succeeded, failed or was orphaned.
    retention:
      /^Set to null 30 days after `terminalAt`, whether the job succeeded, failed or was orphaned \(D-104\)$/,
    says: {
      nn: ['Canvas-ID-en', 'kryptert', '30 dagar'],
      nb: ['Canvas-ID-en', 'kryptert', '30 dager'],
      en: ['Canvas ID', 'encrypted', '30 days'],
    },
  },
  {
    key: 'privacy.login4',
    row: ['AuthAuditEvent', '`ipHash`'],
    category: /^Pseudonymous \(stable key\)$/,
    retention: /^2 years$/,
    says: {
      nn: ['IP-adressa', 'misbruk', 'Mislukka', '2 år'],
      nb: ['IP-adressen', 'misbruk', 'Mislykkede', '2 år'],
      en: ['IP address', 'misuse', 'Failed', '2 years'],
    },
  },
  {
    key: 'privacy.login4',
    row: ['AuthAuditEvent', '`actorUserId`'],
    category: /learner rows: Pseudonymous \(stable key, by reference/,
    retention: /^2 years$/,
    says: { nn: ['nummer for kontoen'], nb: ['nummer for kontoen'], en: ['number for your account'] },
  },
  {
    key: 'privacy.staff2',
    row: ['AuthAuditEvent', '`actorUserId`'],
    category: /^Staff PII \(by reference\)/,
    retention: /^2 years$/,
    says: {
      nn: [
        'Innloggingar og utloggingar',
        'kontrollverdi av IP-adressa',
        'lærar- eller forfattarrolle',
        'nummeret for kontoen',
        'utan IP-adressa',
        '2 år',
      ],
      nb: [
        'Innlogginger og utlogginger',
        'kontrollverdi av IP-adressen',
        'lærer- eller forfatterrolle',
        'nummeret for kontoen',
        'uten IP-adressen',
        '2 år',
      ],
      en: [
        'Logins and logouts',
        'check value of your IP address',
        'teacher or author role',
        'account number',
        'without your IP address',
        '2 years',
      ],
    },
  },
  {
    key: 'privacy.staff4',
    row: ['H5PContent', '`archivedAt`'],
    category: /^None$/,
    retention: /^30 days after it is set/,
    says: {
      nn: ['administrator', 'overlate', 'arkiverer', '30 dagar'],
      nb: ['administrator', 'overlate', 'arkiverer', '30 dager'],
      en: ['administrator', 'hand them over', 'archive', '30 days'],
    },
  },
  {
    key: 'privacy.howLong2',
    row: ['AuthAuditEvent', '`ipHash`'],
    category: /stable key/,
    retention: /^2 years$/,
    says: {
      nn: ['minst 5', 'innloggingsloggen', 'nøkkelen', '2 år'],
      nb: ['minst 5', 'innloggingsloggen', 'nøkkelen', '2 år'],
      en: ['at least 5', 'login log', 'key', '2 years'],
    },
  },
  {
    key: 'privacy.learners5',
    row: ['Identity', '`subjectHash`'],
    category: /^Pseudonymous \(stable key\)$/,
    retention: /learner rows: yearly purge/,
    says: {
      nn: ['Feide-ID-en', 'Canvas-ID-en', 'hemmeleg nøkkel'],
      nb: ['Feide-ID-en', 'Canvas-ID-en', 'hemmelig nøkkel'],
      en: ['Feide ID', 'Canvas ID', 'secret key'],
    },
  },
  {
    key: 'privacy.learners3',
    row: ['H5PUserData', '`data`'],
    category: /^Pseudonymous$/,
    retention: /^Yearly purge$/,
    says: { nn: ['svara', 'poenga'], nb: ['svarene', 'poengene'], en: ['answers', 'points'] },
  },
  {
    key: 'privacy.howLong1',
    row: ['H5PUserData', '`learnerKey`'],
    category: /^Pseudonymous$/,
    retention: /^Yearly purge$/,
    says: {
      nn: ['31.\u00a0august', 'studieåret'],
      nb: ['31.\u00a0august', 'studieåret'],
      en: ['31\u00a0August', 'academic year'],
    },
  },
];
