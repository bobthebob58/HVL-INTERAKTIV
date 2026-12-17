# Design note: the Lumi path, before 2027-03-27

| | |
|---|---|
| **Status** | Open. Lumi released version 11 in December 2026. The service stays at `@lumieducation/h5p-server@10.0.4`, and the upgrade waits for planned steps (D-219) |
| **Deadline** | **2027-03-27**: the reviewed audit exceptions for `image-size` (D-030, R-08) expire (their renewal is D-148), and `npm run check:audit`, and so CI, fails |
| **Decisions to read first** | D-219 (the study of version 11 and the choice to hold it), D-003 (our own file security for CVE-2025-7062), D-022 (the pinned editor commit), D-030, D-112 (the three choices as they stood before the release), D-215 (the hold list of the monthly update) |
| **Drafts** | [docs/upstream/README.md](../upstream/README.md): two bug reports for Lumi ready to file, and a draft of eight smaller gaps that waits for the owner's check. Two older texts there are not to be filed |
| **Risk register** | R-08, R-09 in PROGRESS.md |

## The situation

The service runs `@lumieducation/h5p-server` 10.0.4 (2025-03-08) with `h5p-redis-lock` and `h5p-clamav-scanner`
at the same version. Lumi published version 11 in December 2026: seven releases on npm in eight days, up to 11.0.10
(2026-12-10). D-219 holds what a study of 11.0.10 found. In short:

- **It does not remove CVE-2025-7062.** Version 11 adds a check that a file's first bytes fit its name, but a real
  SVG still passes, and files are still served from the application's own address. Our own file security stays
  (D-003, D-155).
- **It ends the `image-size` exceptions.** Version 11 does not depend on `image-size`, so the deadline above goes
  away with the upgrade (not the `cross-spawn` exceptions, D-178, D-203, D-207).
- **It makes four of our workarounds unnecessary** (spec 01 §1: the defaults, F1, F2 and F3). The two core scripts
  we add to the editor's list are still needed.
- **It still has the two bugs our adapters work around** (`deleteAllContentUserDataByUser` deleting the acting
  user's state, `alterLibraryLanguageFile` dropping `libraryStrings`); their drafts are ready to file.
- **It breaks four things in our code:** the Redis client must move from version 4 to 6, which also carries the
  sign-in sessions, the rate limits and the background jobs; the virus-scanner client must be rewritten, or every
  upload is refused; the cache handed to Lumi must move from `cache-manager` 4 to 7; and 17 H5P texts in
  `content/h5p-tekstar` must be brought up to date.
- **One thing is untested:** whether our offline install of the 120 libraries passes version 11's new check of
  library dependencies. Lumi warns that Branching Scenario no longer installs from the Hub on a fresh system.

H5P Core has no newer release than `1.28.0`: the tag `moodle-1.28.2` changes only two PHP files, and Lumi 11.0.10 is
built on the core and editor commits the service already pins (D-219). CLAUDE.md names 10.0.4 as an invariant, and
the monthly update never takes a held package (D-215).

## The choices

| Choice | What it takes | Then |
|---|---|---|
| **Upgrade to version 11** | A plan the owner approves; by D-219's estimate two to four steps, each with the full gate: the Redis client from 4 to 6 first, then the three Lumi packages with the scanner client, the cache, the texts and the list of core files, then the removal of each workaround that is no longer needed, with its `UPSTREAM:` tag | CLAUDE.md §1 and §5, spec 01 §1 and `docs/assurance/compared-with-h5p.md` name the new version; the `image-size` exceptions and R-08 are removed |
| **A renewed exception** | A review of the two `image-size` advisories again (only authenticated uploads reach it; our magic-byte checks run first), a new expiry date | The exception's entry and R-08 updated; the next deadline written down |

These are the two ways the `image-size` exceptions can end. Neither is chosen yet: the owner looks again at what
version 11 has become on the date D-219 records, and may also choose to wait until a named date. A sound order is
to upgrade once version 11 has settled, with time left for the steps before 2027-03-27; if that cannot be done,
renew the exception with a short new expiry rather than rush the upgrade.

## Tests it needs

**For a renewed exception:** `npm run check:audit`.

**For the upgrade:** `npm run check:audit`, `check:pins` and `check:licences`; `npm run boot-check --workspace
apps/server`; the ten real content types (`realTypes.browser.int.test.ts`, D-078); the upload suites
(`apps/server/test/security/`); the language overlay's and the data-subject tool's tests, whose adapters exist because
of Lumi's bugs; and the full gate. For what version 11 changes, also:

- the virus-scanner client: `apps/server/test/http/malwareScan.int.test.ts`;
- the Redis client: the tests of sign-in sessions, rate limits and jobs, which the full gate runs;
- the 17 texts: `npm run content:check`;
- the lists of core files: `apps/server/test/h5p/H5pFactories.test.ts`, whose first test fails by design once
  Lumi's own list holds the theme styles;
- the tests that pin Lumi's code: `apps/server/test/h5p/upstream/`;
- the new check of library dependencies: `npm run seed:libraries` on an empty library folder, Branching Scenario
  above all.
