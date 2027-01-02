# Design note: the Lumi path, how the next release of Lumi's H5P server is read and taken

| | |
|---|---|
| **Status** | The service runs `@lumieducation/h5p-server` 11.0.40 and `@lumieducation/h5p-clamav-scanner` 11.0.40. No date forces the next update; a security repair in a newer release is what would |
| **Decisions to read first** | D-232 (version 11 taken, and what the service adds round it), D-233 (release 11.0.40, and an upload that a save leaves in place), D-235 (a file that a save removes is kept for a day), D-003 (our own file security for CVE-2025-7062), D-022 (the pinned H5P Core and editor), D-215 (the monthly update and the packages it holds). For one part each: D-221 (the Redis client), D-222 (the lock around a library install), D-223 (a piece without a content type, and the virus scanner's client), D-227 and D-228 (files opened late and read in pieces), D-230 (a save that is stored whole or not at all). D-219 holds the study that chose version 11 |
| **Drafts** | [docs/upstream/README.md](../upstream/README.md): the bug reports for Lumi and which of them wait to be filed |
| **Risk register** | R-09 in PROGRESS.md |

## The situation

Lumi's library is the engine under the player, the editor and every upload. Three things follow from how it stands:

- **CVE-2025-7062 is still open.** Version 11 does not remove this flaw (stored cross-site scripting through uploaded
  files). It compares a file's first bytes with its name, but it leaves the serving of files to the service that uses
  it. Our own file security therefore stays with every release until Lumi repairs the flaw and somebody has read the
  repair (D-003, D-155).
- **Lumi publishes new releases of version 11 almost daily.** Most change nothing the service uses. The service stays
  on one release it has read, so a repair in a later one reaches it only when somebody reads and takes that one.
- **No automatic update takes the two packages.** The monthly update holds both (`tools/dependency-update/updateRules.json`):
  the service carries protections written around this exact version, and the scanner package asks for an engine of its
  own version or later, so taken alone it could bring a second copy of the engine. Dependabot, GitHub's update robot,
  opens no pull request for a new version of them (`.github/dependabot.yml`); it may still propose a security update,
  which is read and taken like any other release.

The weekly list of facts (`npm run factory:weekly`, run by GitHub every Monday) names a newer release. The daily
advisory check (`npm run check:audit`) fails when a high or critical advisory is published for a package the server
runs on.

H5P Core and its editor are pinned separately (D-022), Core at its tag `1.28.0`. The weekly list names a newer release
of Core only when its tag is a plain version number. A tag such as `moodle-1.28.2` belongs to H5P's Moodle plug-in and is
no release of Core, so the list leaves it out, and with it any repair that H5P publishes for Moodle alone. Whoever moves
Lumi's server therefore also reads what has changed in H5P Core since the pinned tag, on its default branch and under
the newest `moodle-` tag (<https://github.com/h5p/h5p-php-library>).

## Reading and taking the next release

1. **Choose a release that is at least seven days old,** so that one that is withdrawn or repaired within days is
   not taken. Only the repository owner can decide to take a younger one, for that release alone and with the checks in
   point 4. Read Lumi's change log, and compare the source of the two packages between the tag of the installed
   version and the new tag in <https://github.com/Lumieducation/H5P-Nodejs-library>.
2. **Read the files the service depends on first.** The `UPSTREAM:` comments in `apps/server/src` link to them, with
   the installed version's tag in the address (`git grep "blob/v11"` lists them). The table below says what depends on
   what.
3. **Write the decision and a plan the repository owner approves.** An update of these packages is a step of its own
   and gets the full gate (the whole list of checks, [Evaluator Guide](../EVALUATOR-GUIDE.md) §5.2).
4. **Take both packages together, at the same version.** Write the exact versions in `apps/server/package.json` by
   hand, because `npm run deps:apply` refuses a held package. Refresh the lock file with
   `npm install --package-lock-only --ignore-scripts --min-release-age=7`. npm then takes no version that is younger
   than seven days, and stops with an error when the exact version you wrote is one. This was tried with npm 11.19.1;
   look with `npm --version` first, because an older npm may not know the two age options and take young packages
   without saying so. Read the lock file's difference afterwards. `probe-image-size`, which reads the size of an uploaded
   picture, must not fall below 7.5.0: earlier versions have advisories.

   *For a release younger than seven days,* which only the owner can decide on, keep the age limit and except Lumi's two
   packages alone: add `--min-release-age-exclude=@lumieducation/h5p-server` and
   `--min-release-age-exclude=@lumieducation/h5p-clamav-scanner` to the command. Never leave the limit out, because
   then day-old releases of the small packages under them could come along. Never write the exception into `.npmrc`,
   because it would then hold for every later update too. The seven days give others time to find a release that was
   tampered with, so check where the two packages come from instead: after `npm ci`, `npm audit signatures` verifies the
   registry's signatures and the signed build records of the installed packages. It must be able to reach
   `tuf-repo-cdn.sigstore.dev`, where the public keys for the build records are. Then read the build record of each of
   the two (`npm view <name>@<version> dist.attestations.url` gives its address): it must name Lumi's own GitHub
   workflow, the same checksum as the lock file, and the commit just before the release's tag, whose own commit changes
   only version numbers, lock files and change logs. Write in the decision why the release could not wait and what was checked.
5. **Bring the English texts along.** The `en` values in `content/h5p-tekstar` must be equal to Lumi's English, or the
   server does not start. `npm run content:check` names each one that differs.
6. **Run the checks,** then move the version in the `UPSTREAM:` links and in the documents.
   `git grep -nF "<the version you leave>" -- '*.md'` lists every place that names it. Change the ones that say what the
   service runs, and read again what each says about that version. Dated records stay as they are: PROGRESS.md,
   docs/DECISIONS.md, and what a draft in docs/upstream says it was checked on.

A new major version is read the same way, but planned as several steps, so that one thing changes at a time.

## What the service adds round Lumi, and the test that notices a change

Each row is a place where a new release can break something or make our part unnecessary.

| What the service adds | Why | Test |
|---|---|---|
| **Our own permission system** in every part of Lumi, checked at start (`apps/server/src/h5p/permissionSystemGuard.ts`) | Lumi's default lets every user do everything | `apps/server/test/h5p/permissionSystemGuard.test.ts` |
| **Parts of Lumi that it does not export**, loaded in one file (`apps/server/src/h5p/lumiInternals.ts`) | The service needs Lumi's text cleaning, package reading and first-bytes check as they are | The server does not start when one has moved; `npm run boot-check --workspace apps/server`, and `apps/server/test/h5p/upstream/` for how they behave |
| **One answer of Lumi's first-bytes check, that the type does not match, is set aside for text files only** (`apps/server/src/h5p/libraries/lumiContentCheck.ts`) | It reads a few characters and takes some ordinary `.csv`, `.json`, `.txt` and `.webvtt` files for another type. Our own check follows straight after and reads much more. Lumi's refusal of plain HTML stands for text files too; text that begins with other markup, such as XML or SVG, is refused by our own check, which takes no text file that begins with `<` | `apps/server/test/h5p/upstream/lumiContentCheck.test.ts`, `apps/server/test/http/packageImportFileTypes.int.test.ts`, `apps/server/test/security/` |
| **A strict client for the virus scanner** (`apps/server/src/security/malware/clamdClient.ts`) | Lumi's scanner calls a reply it cannot read clean | `apps/server/test/security/malware/strictClientContract.test.ts`, `apps/server/test/http/malwareScan.int.test.ts` |
| **Our own reading of a package** (`apps/server/src/h5p/libraries/checkedPackageReading.ts`) | A crafted package must not fill the disk or stop the server | `apps/server/test/h5p/upstream/lumiPackageReading.test.ts`, `apps/server/test/http/packageImportOpenFiles.int.test.ts` |
| **An administrator's package must hold every library its own list names** (`apps/server/src/h5p/libraries/packageLibraryCheck.ts`) | Lumi itself refuses a package when a library lacks one it needs, but compares the package's list only after the install. Both refusals name what is missing | `apps/server/test/http/packageImportMissingLibraries.int.test.ts` |
| **The seed command works out the order of its packages** (`apps/server/src/h5p/libraries/seedOrder.ts`) | Lumi refuses a package whose libraries need one that is not installed yet, so a package must come after the ones that bring what it needs | `apps/server/test/h5p/libraries/seedOrder.test.ts`, `apps/server/test/h5p/libraries/seedOrder.int.test.ts` |
| **An install first removes a leftover folder of the same library that holds no `library.json`** (`apps/server/src/h5p/storage/ReinstallableLibraryStorage.ts`) | Lumi refuses to install over such a folder, which an install that was cut off can leave. The same class leaves the folder out of the list of libraries, because Lumi would otherwise open no activity while it is there | `apps/server/test/h5p/storage/unfinishedLibraryFolder.test.ts` |
| **An activity that needs a library that is not installed is refused** (`apps/server/src/h5p/libraries/neededLibraries.ts`) | Lumi passes over a missing library without a word: the page is blank, and a save or a package leaves the library out. Our check stands in the library manager's `getSemantics`, which every reader of an activity's parameters asks | `apps/server/test/h5p/libraries/neededLibraries.test.ts`, `apps/server/test/http/unfinishedLibraryOfBook.int.test.ts` |
| **The lock around a library install** (`apps/server/src/h5p/storage/RedisLeaseLock.ts`) | Two servers must not install one library at the same time. It relies on Lumi's `ILockProvider` and on two messages Lumi compares a refusal with | `apps/server/test/h5p/storage/leaseLockLumiWords.int.test.ts`, `apps/server/test/h5p/storage/leaseLockInstall.int.test.ts` |
| **The cache of installed libraries** (`apps/server/src/h5p/storage/libraryStorageFactory.ts`), built on `cache-manager`, `keyv` and `cacheable`, which the service pins itself | Several servers must see a new library within five minutes, and one author's translated title must not reach the next author | `apps/server/test/h5p/libraryStorageFactory.test.ts` |
| **A save that is stored whole or not at all** (`apps/server/src/h5p/wholeSave.ts`) | Lumi writes the activity first and copies its files afterwards. The wrapper sees only the methods it knows, so a release that calls another one must be read. Lumi asks for a file's size (`getContentFileStats`) also when a file is pasted into its own activity, and the wrapper watches that question too. Lumi asks to delete the uploads a save has copied; the wrapper leaves them, because an open form can name them again at its next save, and the clean-up job deletes them twelve hours after the upload. Lumi also asks to delete the stored files the new version no longer names, which it finds by reading the version before with that version's content type; the wrapper leaves those too, and the write of the parameters marks them (`apps/server/src/h5p/storage/fileMarks.ts`) | `apps/server/test/h5p/upstream/lumiSaveCalls.test.ts` (fails when Lumi's save calls a method more or less often), `apps/server/test/h5p/wholeSave.test.ts`, `apps/server/test/h5p/wholeSaveFileFacts.test.ts`, `apps/server/test/h5p/wholeSaveUploads.test.ts` (no deletion of an upload inside a save), `apps/server/test/http/saveStorageFaults.int.test.ts`, `apps/server/test/http/saveStorageFaultsPaste.int.test.ts`, `apps/server/test/http/saveLastWrite.int.test.ts`, `apps/server/test/http/pasteInSameActivity.int.test.ts`, `apps/server/test/http/uploadSharedByActivities.int.test.ts`, `apps/server/test/http/removedFileKept.int.test.ts`, `apps/server/test/h5p/pasteThenSaveTwice.browser.int.test.ts`, `apps/server/test/h5p/uploadPastedInOtherForm.browser.int.test.ts`, `apps/server/test/http/saveWhileLearnersAnswer.int.test.ts`, `apps/server/test/content/saveLeaseWhileCopying.int.test.ts` |
| **Cleaning of texts and emptying of a piece without a content type** (`apps/server/src/h5p/semantics/`) | Lumi's cleaning does not reach every text, and it refuses a save that holds such a piece in some lists | `apps/server/test/h5p/upstream/semanticsEnforcerListGap.test.ts`, `apps/server/test/h5p/upstream/semanticsEnforcerFittedPieces.test.ts`, `apps/server/test/http/unreadablePieceSave.int.test.ts`, `apps/server/test/http/unreadablePieceShown.int.test.ts` |
| **A typographic quote and a plain ampersand in titles** (`apps/server/src/h5p/semantics/titleQuotes.ts`) | Lumi hands the player `"` as `&quot;`, `&` is stored as `&amp;`, and some content types show those characters to the reader. An `&amp;` right before a letter from a to z, a digit, an underscore or `#` stays, because the two could make another character together | `apps/server/test/http/playerTitles.int.test.ts`, `apps/server/test/h5p/titleQuotes.browser.int.test.ts` |
| **An empty list of submit screens left out of a video in a Kolonne (Column)** (`apps/server/src/h5p/semantics/emptySubmitScreens.ts`) | H5P's Interactive Video counts as a task when it holds a question with points and the list exists, even an empty one. The Kolonne would then wait for a score that cannot come, and send none. The file changes what Lumi's player hands to the page (`contents` in the integration object), never the stored activity | `apps/server/test/h5p/semantics/emptySubmitScreens.int.test.ts`, `apps/server/test/h5p/videoWithoutSubmitScreen.browser.int.test.ts` |
| **Two core scripts and the picture tool's script in the editor's list of files** (`apps/server/src/h5p/h5pAssets.ts`) | Lumi's list leaves the two core scripts out. The H5P editor loads the picture tool's script on demand as inline script, which the page policy refuses (D-153) | `apps/server/test/h5p/H5pFactories.test.ts` (it also fails when a file is listed twice) |
| **Files of a package download opened one by one** (`apps/server/src/h5p/permissionCheckedExporter.ts`) and **stored files read in pieces** (`apps/server/src/h5p/storage/storedFilePieces.ts`) | Lumi opens every file of a package at once, and a slow reader would hold a connection to the file storage | `apps/server/test/http/packageDownload.int.test.ts`, `apps/server/test/h5p/permissionCheckedExporter.int.test.ts`, `apps/server/test/http/largeFileSaves.int.test.ts`, `apps/server/test/http/stoppedReaders.int.test.ts` |
| **Our own answers to Lumi's errors** (`apps/server/src/http/h5pErrorResponse.ts`) | Lumi's messages are not all translated, and some name files | `apps/server/test/http/lumiErrorAnswers.test.ts` |
| **The address of a pasted file read by Lumi's own pattern** (`apps/server/src/h5p/pasteSourcePaths.ts`) | A paste must be checked for the same files Lumi will copy. Lumi also reads a paste of a paste, `../<activity>/../<activity>/<file>`, and copies from the innermost activity. The service therefore shortens such a path to the innermost activity (`innermostPastePath`) before it checks anything, and asks for the right to copy that one. Every other path with `..` in it is refused (400 `hvl:unsafe-file-name`). If Lumi one day reads such a path in another way, the service would ask about the wrong activity; the first test compares the two readings | `apps/server/test/h5p/pasteSourcePaths.test.ts`, `apps/server/test/h5p/pasteOfPaste.int.test.ts`, `apps/server/test/h5p/savedFilePathGuard.int.test.ts` |
| **HVL's language overlay** (`apps/server/src/h5p/storage/LanguageOverlayLibraryStorage.ts`) | Lumi's own hook for language files, `alterLibraryLanguageFile`, drops the texts under `libraryStrings`; the bug report is drafted | `apps/server/test/h5p/languageOverlay/` |
| **Deletion of one person's saved progress** (`apps/server/src/privacy/dsr/subjectErasure.ts`) | Lumi's `deleteAllContentUserDataByUser` deletes the data of the person who asks, not of the one named; the bug report is drafted | `apps/server/test/privacy/dsr/` |

Lumi puts only an activity's main state in the player page; the browser fetches a piece's state when the piece asks for
it. `apps/server/test/h5p/resumedPiece.browser.int.test.ts` and `apps/server/e2e/journeyPhoneResume.e2e.test.ts` show
that a learner still finds an unfinished piece as it was left.

**Run also,** beside the full gate: `npm run check:audit`, `npm run check:pins`, `npm run check:lockfile` and
`npm run check:licences`; `npm run seed:libraries` on an empty library folder, which shows that the offline packages
hold every library they need; and the ten real content types (`apps/server/test/h5p/realTypes.browser.int.test.ts`).

## What stays although version 11 could do without it

- **The local ID for the Hub** (`localIdFor` in `apps/server/src/h5p/H5pConfigFactory.ts`). Lumi cuts an ID of its own
  to the length the Hub allows, but makes it from the machine: in a container without a machine ID it is made from the
  host name, which changes with every new container. Ours follows the site number. Only `npm run hub:check` sends it,
  because the running server never contacts the Hub (`apps/server/src/h5p/offlineContentTypeCache.ts`).
- **The site number set beforehand** (`H5P_SITE_UUID`). Lumi accepts any successful answer to a registration, so the
  number is no longer needed to get past it. It lets `npm run hub:check` ask for the list of content types without
  registering a new site at every run.
- **The method name `isInfected`** on the virus scanner's client (`apps/server/src/security/malware/clamdClient.ts`).
  Lumi's scanner asks by `scanFile`. Both names lead to the same strict check, so a release that asks by the other name
  again still gets every file scanned; with one name only, it would get every upload refused.
- **The main state first in the list of a learner's saved states**
  (`apps/server/src/h5p/storage/PrismaContentUserDataStorage.ts`). Lumi places the states by their own number and no
  longer by their order. Our limits on rows and bytes cut the list from its end, so the main state must be first to be
  sure of its place.
- **Capital letters in a web address inside a package** (`apps/server/src/h5p/libraries/contentFileReferences.ts`). Lumi
  takes one that begins with HTTPS in capital letters for a web address and does not look at it further. Our reading of a
  package takes only small letters for one, and checks anything else as a file name. That is stricter on purpose. The check of a save
  (`apps/server/src/h5p/savedFilePathGuard.ts`) takes both for a web address, as Lumi does.
- **The Hub's addresses and the Core version**, set in `H5pConfigFactory.ts`, are Lumi's defaults too. Requirement
  `H5P-001` says the service sets them itself, so that neither a stored setting nor a changed default moves them.
