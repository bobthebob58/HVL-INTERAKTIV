/**
 * privacySections — the sections of the privacy notice, as message keys in reading order.
 *
 * Why: the notice's order lives apart from the page file, which Next.js allows to export only page fields (DATA-006).
 * Spec: DATA-006, PROD-015, DATA-007
 * Invariants:
 *   - Every key exists in nn, nb and en (the locale files are checked for the same keys).
 *   - Each sentence about what is kept, and for how long, matches a row of docs/privacy/DATA-INVENTORY.md; the content
 *     test pins the pairs, so a change on either side fails until both agree.
 *   - PRIVACY: `privacy.learners6` tells a person from another Feide organisation that their events are not stored
 *     and that their saved progress is, as the server does (apps/server/src/xapi/learningDataScope.ts, D-138).
 *   - PRIVACY: `privacy.who3` promises nothing that is not built: the administrator role opens no answers and no
 *     aggregates (D-106), and the tool for access and erasure requests logs each use (D-108). `privacy.learners4`
 *     names the choices at a Branching Scenario's decisions, which are stored since D-154.
 *   - PRIVACY: `privacy.problem1` says that a problem report is an e-mail from the person's own mail program, with the
 *     technical facts the page shows, and that the service keeps no copy, as ../problemReport/ does (PROD-015,
 *     D-156); the notice shows it only when a support address is set (`privacySectionsFor`).
 *   - PRIVACY: a sentence states as done only what the server does; what HVL's people do by hand is HVL's duty (D-157):
 *     the 2-year log is deleted by the server's hourly job, `privacy.howLong1` gives the purge's run date and says the
 *     year's key is destroyed by hand (the server reminds at each start), and `privacy.safety1` says the service sends
 *     the data encrypted to its database and storage, and HVL must store it in Norway or the EEA.
 * Collaborators: ../../components/TextSections.tsx, ../../app/(portal)/personvern/page.tsx.
 * Tests: apps/web/test/components/TextSections.test.tsx, apps/web/test/features/privacyNotice.test.ts,
 *   apps/web/test/features/privacyNoticeScope.test.ts, apps/web/test/features/privacyNoticeReaders.test.ts,
 *   apps/web/test/features/problemReport/problemReportPrivacy.test.ts, apps/web/test/features/privacyNoticeDone.test.ts
 */
import type { TextSection } from '../../components/TextSections';

/** The privacy notice, in reading order. */
export const PRIVACY_SECTIONS: readonly TextSection[] = [
  {
    heading: 'privacy.learnersHeading',
    kind: 'paragraphs',
    texts: [
      'privacy.learners1',
      'privacy.learners2',
      'privacy.learners3',
      'privacy.learners4',
      'privacy.learners5',
      'privacy.learners6',
    ],
  },
  {
    heading: 'privacy.loginHeading',
    kind: 'paragraphs',
    texts: ['privacy.login1', 'privacy.login2', 'privacy.login3', 'privacy.login4'],
  },
  {
    heading: 'privacy.whyHeading',
    kind: 'paragraphs',
    texts: ['privacy.why1', 'privacy.why2', 'privacy.why3'],
  },
  {
    heading: 'privacy.howLongHeading',
    kind: 'paragraphs',
    texts: ['privacy.howLong1', 'privacy.howLong2', 'privacy.howLong3'],
  },
  {
    heading: 'privacy.whoHeading',
    kind: 'paragraphs',
    texts: ['privacy.who1', 'privacy.who2', 'privacy.who3'],
  },
  {
    heading: 'privacy.staffHeading',
    kind: 'paragraphs',
    // PRIVACY: staff names are visible to colleagues through co-author search and the bank (D-090, D-091, DATA-006), and
    // to admins on the admin page, who may hand activities over; an archived activity goes after 30 days (D-181, D-182).
    texts: ['privacy.staff1', 'privacy.staff2', 'privacy.staff3', 'privacy.staff4', 'privacy.staff5'],
  },
  { heading: 'privacy.safetyHeading', kind: 'paragraphs', texts: ['privacy.safety1', 'privacy.safety2'] },
  { heading: 'privacy.problemHeading', kind: 'paragraphs', texts: ['privacy.problem1'] },
  { heading: 'privacy.rightsHeading', kind: 'paragraphs', texts: ['privacy.rights1'] },
];

/**
 * The sections the privacy notice shows: the one on problem reports only when HVL has set a support address, so the
 * notice describes no report that cannot be sent (PROD-015).
 * @param reporting - Whether a support address is set.
 * @returns The sections, in reading order.
 */
export const privacySectionsFor = (reporting: boolean): readonly TextSection[] =>
  reporting
    ? PRIVACY_SECTIONS
    : PRIVACY_SECTIONS.filter((section) => section.heading !== 'privacy.problemHeading');
