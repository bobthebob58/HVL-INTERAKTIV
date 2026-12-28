# Design note: the Lumi path, before 2027-03-27

| | |
|---|---|
| **Status** | Decided and under way. The upgrade to Lumi's version 11 is chosen and is taken step by step (D-219's amendment). Three steps are made: the Redis client is at version 6 (D-221); the lock around a library install is the service's own class, so Lumi's lock package is no longer installed (D-222); and two things are made ready on the version in use (D-223): the virus-scanner client answers under the name version 11 asks by, and a piece that names no content type is emptied before Lumi reads it. The two Lumi packages that remain are not moved: the service runs `@lumieducation/h5p-server@10.0.4`. They are taken when the release to take is at least seven days old. Still open: whether the steps are finished before 2027-03-27; if not, the exceptions must be renewed |
| **Deadline** | **2027-03-27**: the reviewed audit exceptions for `image-size` (D-030, R-08) expire at the end of that day (their renewal is D-148). From the next day `npm run check:audit`, and so CI, fails |
| **Decisions to read first** | D-219 (the study of version 11; its amendment holds the choice to plan the upgrade), D-221 (the Redis client at version 6), D-222 (the service's own lock around a library install, in place of Lumi's lock package), D-223 (Lumi's release 11.0.23 read; the scanner client and the piece without a content type), D-003 (our own file security for CVE-2025-7062), D-022 (the pinned editor commit), D-030, D-112 (the three choices as they stood before the release), D-215 (the hold list of the monthly update) |
| **Drafts** | [docs/upstream/README.md](../upstream/README.md): two bug reports for Lumi ready to file, and a draft of eight smaller gaps that waits for the owner's check. Two older texts there are not to be filed |
| **Risk register** | R-08, R-09 in PROGRESS.md |

## The situation

The service runs `@lumieducation/h5p-server` 10.0.4 (2025-03-08) with `h5p-clamav-scanner` at the same version. Lumi published version 11 in December 2026 and still publishes
new releases of it often. D-219 holds what a study of 11.0.10 found, its amendment what a second read at 11.0.15
added, and D-223 what a third read at 11.0.23 added. In short:

- **It does not remove CVE-2025-7062.** Version 11 adds a check that a file's first bytes fit its name, but a real
  SVG still passes, and files are still served from the application's own address. Our own file security stays
  (D-003, D-155).
- **It ends the `image-size` exceptions.** Version 11 does not depend on `image-size`, so the deadline above goes
  away with the upgrade.
- **It makes four of our workarounds unnecessary:** our own settings for the Core version and the H5P Hub's
  address, the shortened site ID (F1), accepting any successful answer from the Hub (F2), and adding Core 1.28's
  theme styles (F3; spec 01 §1 describes all four). The two core scripts we add to the editor's list are still
  needed.
- **It still has the two bugs our adapters work around** (`deleteAllContentUserDataByUser` deleting the acting
  user's state, `alterLibraryLanguageFile` dropping `libraryStrings`); their drafts are ready to file.
- **It breaks two things in our code:** the cache handed to Lumi must move from `cache-manager` 4 to 7, and 17
  English texts in `content/h5p-tekstar` must be brought up to Lumi's new wording, or the server does not start.
  Two more are in place. The Redis client, which also carries the sign-in sessions, the rate limits and the
  background jobs, is at version 6, the version Lumi 11 asks for (D-221). The virus-scanner client answers under
  both names Lumi's scanner asks by, `isInfected` in 10.0.4 and `scanFile` in version 11 (D-223); without that,
  version 11 would refuse every upload.
- **Its newest release repairs two faults in how an activity's metadata and the data of Lumi's own page templates
  are written into a page** (11.0.23). The service builds its pages itself and stores metadata as plain text on
  every save (D-223 says what was read). After the upgrade a double quote in a title reaches the player as
  `&quot;`; where a content type shows the title as text, the reader would see that. The step that takes the
  packages decides how a quote is shown.
- **It refuses a save that holds a piece with content and no content type in a list.** The service empties such
  a piece before Lumi reads it, on a save and where content is shown, so that refusal is not met (D-223).
- **Lumi's lock package is not used.** The lock Lumi takes around a library install is `RedisLeaseLock`, a class
  of the service (D-222). What it relies on is the same in version 11: the interface `ILockProvider`, and the two
  messages Lumi's `LibraryManager` compares a refusal with (`timeout` and `occupation-time-exceeded`).
- **Two things are untested:** whether our offline install of the 120 libraries passes version 11's new check
  of library dependencies (Lumi warns that Branching Scenario no longer installs from the Hub on a fresh system),
  and whether a learner still resumes a piece inside an activity, because version 11 puts fewer stored states in
  the player page.
- **Ten of its error messages have no Nynorsk or Bokmål text.** None is shown, because the service answers by
  error ID with its own texts (D-223); count them again against the release that is taken.

H5P Core has no newer release than `1.28.0`: the tag `moodle-1.28.2` changes only two PHP files, and Lumi 11.0.10 is
built on the core and editor commits the service already pins (D-219). CLAUDE.md names 10.0.4 as an invariant, and
the monthly update never takes a held package (D-215).

## The chosen way, and the fallback

The `image-size` exceptions can end in two ways. The upgrade is the chosen one (D-219's amendment), and its first three steps are made (D-221, D-222, D-223). Each
step gets its own plan and reads Lumi's newest release when it is planned, because Lumi still publishes new
releases of version 11 often. If the steps cannot be finished before 2027-03-27, renew the exceptions with a short
new expiry rather than rush the upgrade.

| Way | What it takes | Then |
|---|---|---|
| **Upgrade to version 11** (chosen) | A plan the owner approves; five steps, each with the full gate (the whole list of checks, [Evaluator Guide](../EVALUATOR-GUIDE.md) §5.2): the Redis client at version 6, which is made (D-221); the service's own lock around a library install, which is made too and took Lumi's lock package out (D-222); the scanner client under both names and the emptying of a piece without a content type, made too (D-223); then the two Lumi packages (`h5p-server` and `h5p-clamav-scanner`), no release younger than seven days, with the cache, the texts and the list of core files; the new Lumi versions are written in `apps/server/package.json` by hand, because `npm run deps:apply` refuses a new major version and a held package; then the removal of each workaround that is no longer needed, with its `UPSTREAM:` tag | CLAUDE.md §1 and §5, spec 01 §1 and `docs/assurance/compared-with-h5p.md` name the new version; the `image-size` exceptions and R-08 are removed |
| **A renewed exception** (only if the upgrade is not finished in time) | A review of the two `image-size` advisories again (only authenticated uploads reach it; our magic-byte checks run first), a new expiry date at most 120 days ahead (D-145) | The exception's entry and R-08 updated; the next deadline written down |

## Tests it needs

**For a renewed exception:** `npm run check:audit`.

**For the upgrade:** `npm run check:audit`, `check:pins` and `check:licences`; `npm run boot-check --workspace
apps/server`; the ten real content types (`realTypes.browser.int.test.ts`, D-078); the upload suites
(`apps/server/test/security/`); the language overlay's and the data-subject tool's tests, whose adapters exist because
of Lumi's bugs; and the full gate. For what version 11 changes, also:

- the virus-scanner client: `apps/server/test/http/malwareScan.int.test.ts`, and
  `apps/server/test/security/malware/strictClientContract.test.ts`, which fails when Lumi's scanner reads
  anything of the client but the two names it may ask by;
- the lock around a library install, which relies on Lumi's interface and on the two messages its
  `LibraryManager` compares a refusal with: `apps/server/test/h5p/storage/leaseLockLumiWords.int.test.ts`
  (it fails when Lumi no longer makes its own two errors of the lock's refusals) and
  `apps/server/test/h5p/storage/leaseLockInstall.int.test.ts`;
- the 17 texts: `npm run content:check`;
- the lists of core files: `apps/server/test/h5p/H5pFactories.test.ts`, whose first test fails by design once
  Lumi's own list holds the theme styles;
- the tests that pin Lumi's code: `apps/server/test/h5p/upstream/`;
- the new check of library dependencies: `npm run seed:libraries` on an empty library folder, Branching Scenario
  above all;
- the stricter check of a saved form: `apps/server/test/h5p/upstream/semanticsEnforcerFittedPieces.test.ts`
  (Lumi's enforcer accepts what the service leaves of a piece without a content type) and
  `apps/server/test/http/unreadablePieceSave.int.test.ts`; one case of
  `apps/server/test/http/unreadablePieceShown.int.test.ts` pins that Lumi 10.0.4 refuses an administrator's
  package with an empty `library` value, and is rewritten with the upgrade, because version 11 lets it through
  to the service's cleaning;
- a learner's stored state: a test that leaves a piece inside an activity half done, opens the activity again and
  finds the piece as it was left;
- the export of an activity: `apps/server/src/h5p/permissionCheckedExporter.ts` builds Lumi's exporter itself, so
  its tests show whether the constructor and the field it replaces are still there, and
  `apps/server/test/http/packageDownload.int.test.ts` shows whether the exporter still asks the objects it is
  given for its files, which is how each file of a package is opened only when its turn comes. That layer is
  needed with version 11 as well (D-227);
- the reading of stored files: `apps/server/src/h5p/storage/storedFilePieces.ts` sits under the two storage
  interfaces Lumi reads an uploaded file through, and hands Lumi a stream that fetches the file in pieces.
  `apps/server/test/http/largeFileSaves.int.test.ts` shows whether Lumi still copies a file on a save by reading
  that stream to its end, and `apps/server/test/http/stoppedReaders.int.test.ts` whether a reader who waits
  still keeps no connection to the file storage. That layer is needed with version 11 as well (D-228);
- the save that stores an activity whole or not at all: `apps/server/src/h5p/wholeSave.ts` wraps the methods Lumi's
  save calls, so read version 11's `ContentStorer` again and see whether its save still writes, copies, opens, looks for
  and deletes files through these and no others: `createOrUpdateContent`, `addContentFile`, `contentFileExists`, `getContentFileStream` and
  `deleteContentFile` of the editor's `contentManager`, and `fileExists`, `getFileStream` and `deleteFile` of its
  `temporaryFileManager`. It also reads the stored version before it writes, with `getContentParameters` and
  `getContentMetadata`, which need no wrapping. The tests that hold it are `apps/server/test/h5p/wholeSave.test.ts`,
  `apps/server/test/http/saveStorageFaults.int.test.ts`,
  `apps/server/test/http/saveStorageFaultsPaste.int.test.ts`, `apps/server/test/http/saveLastWrite.int.test.ts` and
  `apps/server/test/http/saveWhileLearnersAnswer.int.test.ts`, with
  `apps/server/test/content/saveLeaseWhileCopying.int.test.ts` for the lease (D-230).
