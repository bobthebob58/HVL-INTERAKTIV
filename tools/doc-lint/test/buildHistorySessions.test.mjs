/**
 * Tests of the session form of the buildHistory check (D-206): the third build session's label counts in the
 * phrasings real comments and documents use for it (after «since», «from», «in» or «as in», in a bracket with a
 * decision number or the progress log, beside another session's label or a date, before a verb or noun of the
 * build), while the storage service of the same name passes: a stored thing near it, a verb of storing right before
 * «in» (kept, stored, saved, live) or of reading before «from» (reads, fetches), but not «kept from» or «as in» alone;
 * and a guillemet quote that opens with a session label or a date names an entry of the build's log, so it is read.
 *
 * Spec: DOC-015, DOC-016
 */
import { describe, expect, it } from 'vitest';
import { historyIn } from '../lib/buildHistoryForms.mjs';

const sessions = (text, kind) =>
  historyIn(text, kind)
    .filter((match) => match.form === 'session')
    .map((match) => match.text);

const COMMENTS = [
  ['// WHY: since S3 the player page sends a browser without a session to Feide', ['S3']],
  ['/** What a person may do in H5P. S3 derives it from Feide or the LTI launch. */', ['S3']],
  ['/** Collaborators: ../http/ (sets the actor; S3 maps its Principal to it). */', ['S3']],
  ['/** The player page, on `/app/play`; else on `/lti/play` as in S3. */', ['S3']],
  ['/** Why: In S3 the page is a small server-rendered form (D-048); the web app took it over. */', ['S3']],
  ['/** then the `authenticate` middleware S3 provides, then the editor */', ['S3']],
  ['/** Builds the H5P router (mounted at `/h5p` in S3). */', ['S3']],
  ['/** Why: S2 built the H5P routes behind an authenticator; S3 supplies the real one. */', ['S2', 'S3']],
  ['/** tags (also inside cookie-less LMS iframes in S3), so they cannot */', ['S3']],
  ['/** the job is created but not started (S3 entry point). */', ['S3']],
  ['/** the boot check, createH5pRuntime (and the server from S3) and hub:check */', ['S3']],
  ['/** Only authentication is replaced (S3 brings the real one). */', ['S3']],
  ['/** works against the mock (the drift that S3 fixed twice by hand). */', ['S3']],
  ['/** an account their Feide login never reaches (S3 verification). */', ['S3']],
  ['/** Why: the S3 sharing route (PROD-006) is part of the `/api` surface */', ['S3']],
  ['/** coreRoutes — the registry of the S3 and S4 routes under `/api` */', ['S3', 'S4']],
  ['// the behaviour kept from S3 still holds', ['S3']],
  ['/** the rule stays as in S3 */', ['S3']],
  ['// the wording was kept after S3', ['S3']],
  ['// the wording comes from S3, and the rule was changed in S3', ['S3', 'S3']],
];

const DOCUMENTS = [
  ['**A pattern.** Since S3, every session gate has found something.', ['S3']],
  ['| S3 (2026-10-23) | Two review rounds | Session log, 2026-10-23 · S3 |', ['S3', 'S3']],
  ['Tested against a mock Feide only, never the real one (PROGRESS.md, S3).', ['S3']],
  ['Chromium flows, in CI too: from S3, launch → play → answer → reopen.', ['S3']],
  ['| 4 | `feide-values.md` | pending (Q3) | S3 |', ['S3']],
  ['## What HVL IT registers (matches the S3 code)', ['S3']],
  ['**S3 must test this against Feide test users.**', ['S3']],
  ['and its SHA-256 recorded, before S3 relies on optional fields.', ['S3']],
  ['*Amended in S3 (D-058):* the token is added by our class.', ['S3']],
  ['*In S3 (D-048, D-058):* `apps/web` does not exist yet.', ['S3']],
  ['| ID | Implemented in | Proved by | S3 scope and open items |', ['S3']],
  ['`SPEC-DEVIATION` D-062: both roles get the player in S3; **Rediger** comes later (S4).', ['S3', 'S4']],
  ['| `src/sharing.ts` | `PATCH …/sharing` (`PROD-006`, from S3) |', ['S3']],
  ['`mock-platform` (S3: mock OIDC + LTI platform for tests), `factory`', ['S3']],
  ['H5P-007 (S3, D-053, D-058)', ['S3']],
  ['| Libraries | Shared volume; S3 only if S6 needs it |', ['S6']],
];

const STORAGE = [
  '/** A file used by an activity. The bytes live in S3 under `s3Key`. */',
  '/** without this the removed images and videos would stay in S3 for ever. */',
  '/** content (metadata in PostgreSQL, files in S3), temporary files (in S3), settings (Redis) */',
  '/** connects PostgreSQL, Redis and S3, builds the H5P engine; the S3 region and endpoint host */',
  '// WHY: if S3 fails first, nobody reads the sink; S3 answers 200 with a per-key Errors list',
  '/** Creates an S3 client. @param env - The S3 part of the validated config. */',
  "/** docker-compose.yml's S3 emulator (moto) keeps everything in memory; S3 gives both. */",
  '/** the database, Redis and S3 connections are encrypted; the S3 settings and their checks */',
  '/** the S3 store refuses unsafe names; An S3 access point is refused; revoke the S3 key */',
  '// the uploads are kept in S3, and the backups are written to S3',
  '// the H5P packages are kept in S3',
  '// reads the package from S3, then fetches its thumbnail from S3',
  '// the exported PDF is saved in S3 and deleted from S3 after a day',
];

const STORAGE_DOCUMENTS = [
  'A media file inside an activity. The bytes are in S3. | Where the bytes are | PG; bytes in S3 |',
  '| F8 | Server ↔ S3 storage | Authored media |; IT: monitor S3 and clamd separately.',
  'Production accepts AWS S3 only in listed EEA regions; create the buckets with the S3 provider.',
  '## S3: object storage\n\nThe bucket is made at start.',
  "An activity's owner, and «S3» as the storage service's name in a heading.",
  'The attachments stored in S3 are scanned; the thumbnails live in S3 too.',
  'The nightly dumps are kept in S3 for a month; the exports are read back from S3.',
];

describe('[DOC-016] the third build session in a comment', () => {
  it.each(COMMENTS)('[DOC-016] counts the session in %j', (text, expected) => {
    expect(sessions(text, 'comment')).toEqual(expected);
  });

  it.each(STORAGE)('[DOC-016] lets the storage service in %j pass', (text) => {
    expect(sessions(text, 'comment')).toEqual([]);
  });
});

describe('[DOC-015] the third build session in a document', () => {
  it.each(DOCUMENTS)('[DOC-015] counts the session in %j', (text, expected) => {
    expect(sessions(text, 'document')).toEqual(expected);
  });

  it.each(STORAGE_DOCUMENTS)('[DOC-015] lets the storage service in %j pass', (text) => {
    expect(sessions(text, 'document')).toEqual([]);
  });
});

describe('[DOC-015] a quote that names an entry of the build log', () => {
  it.each([
    ['| A run | «S6», step 4 |', ['session:S6', 'step:step 4']],
    ['the runs (`PROGRESS.md`, session log «2026-11-06 · S6 gate»)', ['date:2026-11-06', 'session:S6']],
    ['the S4 gate green again (PROGRESS, «S4+»)', ['session:S4', 'session:S4+']],
  ])('[DOC-015] reads %j', (text, expected) => {
    expect(historyIn(text, 'document').map((m) => `${m.form}:${m.text}`)).toEqual(expected);
  });

  it.each(['the button «Send inn rapport» (step one)', 'the label «Steg 2 av 3»', 'the form «Barriere»'])(
    '[DOC-015] still lets the quoted label in %j pass',
    (text) => {
      expect(historyIn(text, 'document')).toEqual([]);
    },
  );
});
