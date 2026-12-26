# PROGRESS — cross-session state

This file is the single source of truth for build progress. **Every session starts by reading it
and ends by updating it** (see the session protocol in `CLAUDE.md`). It also lets evaluators see
what is done, what is verified, and what is blocked.

## Status overview

| Session | Milestone | Specs to load | Status |
|---|---|---|---|
| S0 | Specification, documentation standard, traceability tool | — | ✅ Done (2026-10-16) |
| S1 | Monorepo scaffold, DB schema, H5P Core 1.28 spike and setup | 00 §6; 01 §1–2, §4–7; 05 §2, §4–5; DOCUMENTATION-STANDARD | ✅ Done (2026-10-21) |
| S2 | Ten-type whitelist, seeding, upload checks (an SVG sanitiser until step 39; SVG is refused since, D-155), permission system, resume | 01 (all); 00 `PROD-002`, `PROD-008` | ✅ Gate passed (2026-10-23); spike step 3 open (Q7), steps 4–5 done in S4 (D-047) |
| S3 | Feide OIDC + LTI 1.3 (ltijs 7) dual authentication, Deep Linking | 02 §1–4, §7 | ✅ Gate passed (2026-10-23); HVL's Feide and Canvas values open (Q3, Q4) |
| S4 | Design tokens, HVL H5P theme, WCAG 2.2 verification, pre-publish validator | 03; 04 §5; 05 `DATA-006`, `DATA-011` | ✅ Gate passed (2026-10-24); HVL's token and logo confirmation (Q2), the DPO's review of the privacy text (Q6) and the first manual AT run open |
| S4+ | Whole-code-base simplification pass (owner decision, 2026-10-24) | — | ✅ Done (2026-10-25): 59 changes, 569 lines shorter, every test kept, S4 gate green again; a second round is the owner's call |
| S5 | Læringsdesign studio, patterns, planner, pedagogisk mappe export | 04; 00 S5 rows | ✅ Gate passed (2026-10-30); the ALU and pilot review (Q17), the bank consent text and the manual PDF check open; the Canvas side in S6 |
| S6 | xAPI → AGS grade bridge, insight, privacy jobs, Docker, conformance report | 02 §4–§8; 05; 00 §3 (journeys J1–J5), §6; 01 `H5P-009`, `H5P-010`, `SEC-004`, `SEC-006`; 03 `UD-003`, §6 (`UD-040`); 04 `MAPPE-003`, `MAPPE-004` (D-101) | ✅ Done (gate passed 2026-11-06; started 2026-10-30; D-101…D-116) |
| SR | Repairs after the S6 gate: steps 1–39, the security audit's repairs (1–31), then updates, code-scanning fixes and follow-ups (32–39), each with a check run and a decision entry, and tests where code changed | The spec a step names | ✅ Done (2026-11-20 to 2026-11-28; D-117…D-155; session log, steps 1–39); open: HVL IT's and the owner's questions Q32, Q33 and Q34, with the earlier ones |
| IM | Improvements after the audit: steps 40–75, problem reporting, the privacy notice made true, Nynorsk and Bokmål in H5P's editor and player, dependency and check updates, the browser's own dialogs, the phone's text size, tables that keep their first column, dark mode, results that reach the server when a phone hides the page, a refused save repeated only for the same person, an activity's write lock that lasts as long as its save, publish or delete, hand-off documents whose figures are tested, archiving instead of deleting, an admin page that hands activities over, a warmer look from the owner's mock-ups; a preview of the pages with sample data for Codespaces (step 66a, a development tool); and the software factory: a weekly check of what needs a decision (step 66), problem tickets checked for personal data before the AI reads them (step 67) and a monthly health report (step 68); then a review of steps 40–68 and its repairs in the weekly check, the server, the web app, the H5P theme and the tools (steps 69–73), corrections to the H5P texts (step 74) and a test that holds the papers' pointers to a file and line (step 75) | The spec a step names | ✅ Done (2026-11-28 to 2026-12-02; D-156…D-194; session log, steps 40–75) |
| CO | Carried over and asked for after the old app (April 2026) was read again, the owner's plan of 2026-12-03, steps 76–82: a teacher's `.h5p` file from H5P.com comes in when its content types have our major and minor versions, content only (step 76); the publish check names a video whose address the pages will not play, YouTube above all (step 77); a fuller help page (step 78); a working rule for changed texts (step 79); more colour and small interaction touches (step 80); the pieces inside a «Kolonne» tested, then kept or removed (step 81); «Ting å sjå på att» (step 82) | The spec a step names | ✅ Done (2026-12-03 to 2026-12-04; D-195 to D-200, D-204 and D-205; on `main` since pull requests #67, #68, #69 and #71) |
| CA | Making an activity from Canvas, the owner's plan of 2026-12-04: «Lag ny aktivitet» in the Deep Linking picker opens the portal's making route in a new tab, and the picker's list shows the new activity when the teacher comes back (step 83); the pattern's guidance beside the editor on «Rediger», in the portal and in Canvas (step 84) | 02 `LTI-005`, `AUTH-005`; 00 J1, `PROD-001`; 04 `PED-012` | ✅ Done (2026-12-04; D-201, D-202, and D-203 for two advisories found on `main` the same day; one pull request with one full gate, before pull request 4; gate passed 2026-12-04, output in the session log) |
| DO | Documents a first-time reader can follow (step 85, D-206): the README and the hand-off pages rewritten to describe the present, the writing rules `DOC-015` and `DOC-016`, a document check that refuses the build's history with an allowance list that may only shrink, and a tool that proves a change touched comments only; then the comment clean-up, folder by folder (steps 86–93), and the renames (step 94) | DOCUMENTATION-STANDARD `DOC-013`, `DOC-015`, `DOC-016`; 00 `NFR-004` | ✅ Done (2026-12-04 to 2026-12-10; D-206 to D-208; on `main` since pull requests #72, #73, #74 and #78) |
| RV | A review of the code written since pull request #67 and of the test suites (step 95), and its repairs: «Ting å sjå på att» judges a Single Choice Set's question by the set's own record (step 96); four texts of the help page and the Canvas picker say what the teacher meets (step 97); the privacy page says what the browser does with the «came from Canvas» marker (step 98); then checks for the fixed rules no test guards, tests that wait for the page instead of the clock, and more recorded when a wait inside the Canvas frame fails | The spec a step names | ✅ Done (2026-12-10 to 2026-12-11; step 95 reported; steps 96–98 (D-209 to D-211) merged as #79; steps 99–101 (D-212 to D-214) merged as #80; step 104 (D-218), seen in steps 99–101, makes the Canvas picker's buttons work from the moment they show and was merged as #86) |
| MU | The monthly update as part of the software factory (step 102, the owner's plan of 2026-12-11): a sorter and an apply command for package and action updates that are at least 7 days old, a section «Updates waiting» in the weekly facts, and a standing recipe by which the AI's scheduled run opens one pull request a month that the owner merges; December's twelve updates taken with the new command, the upload library's security release among them; and a full gate that runs here what the step can break and leaves the whole server suite, the whole end-to-end suite and the Docker smoke to GitHub | 00 `NFR-009`; 01 `SEC-007`; EVALUATOR-GUIDE §5.2 | ✅ Done (2026-12-11; D-215, D-216; the check passed; merged as #81; the scheduled run's first pull request, «Månadleg oppdatering 2026-12» with `prettier` 3.10.2, was opened the same day in a trial the owner started and merged as #83; step 103, D-217, corrects four small faults in what the two tools print and was merged as #85) |
| HV | The versions the monthly update holds, read when a newer one is out (step 105): Lumi's `h5p-server` 11 and the H5P Core tag `moodle-1.28.2` studied by five readers and a checker, with a trial install in a throw-away copy; version 11 does not remove the flaw in uploaded files, breaks our Redis, virus-scanner and cache clients and 17 H5P texts, and repairs four of our workarounds; there is no newer H5P Core release | 01 §1, `SEC-007`; 00 `NFR-009` | ✅ Done (2026-12-16; D-219; documents only, no code that runs changed; the owner's choice: the versions stay, and a new look on 2026-12-23; merged as #87. After that look the owner chose to plan the upgrade, D-219's amendment) |
| AR | Advisories in packages that arrive through other packages, repaired by taking the repaired release (step 106): `axios` and `domutils` refreshed in the lock file, `mysql2` pinned by an override because Prisma names an older version exactly, and `cross-spawn` refreshed so that its three exceptions end; the rule for such a repair written into the dependency check's README | 01 `SEC-007` | ✅ Done (2026-12-23; D-220; the full gate's half that runs here passed; merged as #88) |
| RC | The Redis client moved from version 4 to version 6, the first step of the upgrade to Lumi's `h5p-server` 11 (step 107): `redis` 6.4.0 as one installed copy, by a root override that the pin check holds to the same version as the server's own pin; our repair of version 4 for transactions during an outage deleted, because version 6 refuses them itself; the protocol version and the wait between reconnection tries of version 4 kept; the tests' own clients on the server's settings | 01 `H5P-004`, `SEC-007`; 02 `LTI-011`; 00 `NFR-002` | ✅ Done (2026-12-23; D-221; the full gate's half that runs here passed; the whole server suite ran here too, where one file fails on this machine with and without the change; merged as #89; the root override went with Lumi's lock package in step 108) |
| LL | The lock around a library install is the service's own (step 108), in place of Lumi's lock package: a caller that cannot get the lock is refused and its work never runs, the lock is a ten-second lease renewed while the work runs, a Redis that cannot be reached refuses the caller at once, and a release that fails never replaces the work's outcome; an install may hold its lock for ten minutes, not Lumi's ten seconds; `@lumieducation/h5p-redis-lock`, `simple-redis-mutex` and the root `redis` override removed; the activity write lock shares the two scripts and the renewal timer | 01 `H5P-004`, `SEC-007`; 00 `NFR-002` | ✅ Done (2026-12-24; D-222; merged as #90) |
| NP | A piece of an activity that names no content type is emptied by the cleaning (step 109), on a save and in what the editor and the player are handed, because nothing describes what such a piece may hold: an item of a list stays in its place, empty; a piece under a key is removed; the stored activity is untouched until its next save; a save with a `library` value that is no name, or with a named piece inside a nameless one, is refused as before. The virus-scan client answers under both names Lumi's versions 10 and 11 ask by, equally strictly. Both ready the service for Lumi's `h5p-server` 11, which is not taken yet | 01 `SEC-008`, `H5P-002`, `SEC-006` | ✅ Done (2026-12-24; D-223; the full gate's half that runs here passed; merged as #91) |
| TF | Four tests that failed by chance, each studied until its failure could be produced on demand (step 109a): on the admin page a key pressed right after a list had appeared could leave the keyboard focus on the page's body, repaired in the page; the end-to-end launches of the editor and the player inside the mock Canvas keep a record when they fail and hold the launch's request until the browser driver has let go of the frame's earlier session; the test of an activity's limits counts its own author's activities; the tests of a refused package wait until its file is closed | 03 `UD-006`; 02 `LTI-003`, `LTI-006`; 01 `SEC-005` | ✅ Done (2026-12-25; D-224; the targeted check passed; merged as #92) |
| ZB | A package entry whose file cannot be created no longer leaves its reading abandoned (step 109b): the unpacking ends its reading of every entry, so a refused package is closed and no error of an abandoned reading can end the server; a zero byte in an entry's name is refused before anything is unpacked | 01 `SEC-005` | ✅ Done (2026-12-25; D-225; the full gate passed; merged as #93) |
| ZC | An uploaded file or a content type's file is sent through one function that always closes what it was handed (step 109c): a reader who leaves before or while such a file is sent keeps neither a connection to the file storage nor an open file, a file nobody reads any more cannot end the server, and a reader who left is no longer logged as a fault | 00 `NFR-002`, `NFR-006`; 01 `H5P-004` | ✅ Done (2026-12-26; D-226; the full gate passed; merged as #94) |
| ZD | A download of an activity as a package opens each file when its turn comes and closes every file it opened (step 109d): a person who cancels a download leaves neither a connection to the file storage nor an open file, a file that fails ends that download alone and cannot end the server, and a person who left is not logged as a fault | 00 `NFR-002`, `NFR-006`; 01 `H5P-006` | ✅ Done (2026-12-26; D-227; the full gate's local half passed; in its pull request) |

Legend: ⬜ not started · 🟨 in progress · ✅ done (gate passed, output pasted below) · ⛔ blocked

---

## Planned next

Agreed with the owner on 2026-11-30 and regrouped on 2026-12-01 (D-180), and kept current by every step. Each step
has a plan, tests first, a check and a decision; the owner merges.

- **The preview in a real codespace (step 66a):** the owner opened «HVL Interaktiv – førehandsvising» in the browser
  version of Codespaces on 2026-12-02: it started and showed its pages. Still to try there: the live reload after a
  change to a page's code. On HVL's network the codespace did not open at all (Q37).
- **After steps 67 and 68 (done 2026-12-02):** with the owner's go-ahead the monthly report joined the AI's Monday
  run, on the first Monday of a month (D-187), and the update note for the owner's meeting with the programmer and
  the LMS contact was written. Still waiting: the ticket run, once the owner has made the private ticket place and
  named who may accept tickets (D-186).
- **After steps 69–73 (merged 2026-12-02):** «Weekly facts» was run by hand on GitHub and passed: all 122 pinned
  versions are upstream as pinned, and Scorecard gives 6.5 of 10 (D-188). Still for the owner: who may bypass
  `main`'s rules (Settings → Rules), which the weekly facts cannot read.
- **The plan of 2026-12-03 (steps 76–82, approved by the owner), in five pull requests:**
  - *Done, pull request 1:* step 79 (a changed text is searched for in the browser tests, D-197), step 76 (a
    teacher's file from H5P.com comes in when its types have our major and minor versions, D-195) and step 77 (the
    publish check names a video the pages will not play, D-196).
  - *Done, pull request 2:* step 78, the help page: which type suits which purpose, how to put several tasks
    together, good practice, bringing in a file from H5P.com, and the two ways into Canvas (D-198, `PROD-018`).
    Its advice texts are drafts for ALU (`docs/reference/alu-review-s5.md` §9b).
  - *Regrouped by the owner on 2026-12-03, after pull request 2 was opened:* the three steps left go in two pull
    requests, so the heaviest runs are made once each. Their decisions are numbered from D-199 in the order they
    are written, and the first of each pull request records the grouping.
  - *Done, pull request 3 (the targeted check with the whole accessibility suite, run once; #69, merged on
    2026-12-04):* step 80, more colour and small interaction touches, from mock-up B (the owner's choice, D-199); and
    step 82, «Ting å sjå på att» after an activity of several tasks, after a picture to the owner (D-200, `PROD-019`).
  - *Asked for by the owner on 2026-12-03 and approved on 2026-12-04, before pull request 4 (pull request 5, one
    full gate, row CA):* step 83, «Lag ny aktivitet» in the Canvas picker, which opens the portal in a new tab and
    brings the new activity back to the picker's list (D-201); and step 84, the pattern's guidance beside the editor
    (D-202). The button shows in HVL's Canvas only once `feideLinking` is turned on, after Q4's test launch and the
    acceptance checklist's step C6 (`docs/handoff/canvas-studio.md`). The same pull request handles the two
    advisories that turned `main` red on 2026-12-04 (D-203).
  - *Pull request 5 is done (#70, merged on 2026-12-04).*
  - *Pull request 4 is done (#71, merged on 2026-12-04; D-204 and D-205):* step 81, the pieces inside a «Kolonne»: a
    register of every piece the six types that hold pieces offer, held by a test; by the owner's choice after a test
    round, «Minnespel» offered and Timeline, Iframe Embedder and «Finn klikkpunktet» refused, named as the editor
    names them; and the Canvas picker's warning for a «Kurspresentasjon» that sends no score. HVL's Panopto address
    had not come (Q39), so Panopto waits.
  - *After pull request 4, proposed for a later step:* the pieces the register marks `untested` (offered, never
    tested as a piece: Lydklipp, Dialogkort, Lenke and Tabell among them), tested a batch at a time; Innsikt's rule,
    which counts every «Kurspresentasjon» as able to send a result
    (`apps/server/src/insight/content/activityCapabilities.ts`), made to say «not available» for the two kinds the
    picker now warns about (D-205); Memory Game's counters reported to H5P (a `definition-list` finding, D-204);
    Memory Game 1.3.53, newer than the pinned 1.3.51 (the weekly facts list it).
  - *Waiting on the owner or HVL:* HVL's Panopto address (Q39), without which no Panopto video
    plays and the publish check names each one; the menu names in HVL's Canvas (Q40); more test files from
    H5P.com (a Course Presentation, an Interactive Book, a Question Set, a Column with Memory Game);
    whether the tab's published line («Aktiviteten er publisert. … Der står han øvst i lista …») should read
    otherwise for a teacher's very first time, when the activity appears only after the picker is reopened (D-201).
  - *Seen in step 76 and 77, proposed for a later step:* one English sentence left on the editor's «Last opp» tab
    («You may start with examples from H5P.org.»); the close button of the editor's upload messages has the name
    «Key not found in dictionary: Close» (H5P's hub client asks for a key its language file spells differently);
    two missing sound files of Single Choice Set are asked for when an Interactive Video with one opens in the
    editor (404); a publish-check rule for an audio file at an outside address.
  - *Seen in step 78, proposed for a later step:* the YouTube finding of step 77 writes «undervisinga» where the rest
    of the app writes «undervisning» (for the language advisers with the rest of the Nynorsk). (The picker's warning
    for a «Kurspresentasjon» seen in the same step is built in pull request 4, D-205.)
- **Documents for a first-time reader (approved by the owner on 2026-12-04, D-206, row DO):**
  - *Step 85, in its pull request (the full gate passed here):* the README, the hand-off index, the meeting brief,
    the IT pack's index, the server and web READMEs and the Evaluator Guide's introduction rewritten to describe the
    present; the rules `DOC-015` and `DOC-016` in the documentation standard, CLAUDE.md §7 and the step routine; the
    document check «build-history» with its allowance list; `npm run check:comment-only`; the hand-off figures test
    reduced to what the pages still state.
  - *Done, steps 86–89 (#73, merged):* the comments of `apps/server` give their reasons in words; the allowance list
    fell from 1,943 to 1,651 counts.
  - *Done, steps 90–93 (#74, merged):* the web app, the
    packages, tools and deploy files, the tests and the documents still on the allowance list; the list fell from
    410 files and 1,651 counts to 57 files and 505 counts. What is left on it, for the owner to decide: the specs,
    `docs/reference/` and `docs/upstream/` (records of what HVL supplied and what was reported upstream, with their
    dates), the WCAG report's hand-written blocks, `content/mappe/template.nn.md`, the Evaluator Guide's table of
    session gates, and dates that are evidence of when something was checked (for example CLAUDE.md's «KNOWN TRAPS
    (verified 2026-10-16)»).
  - *Seen in steps 90–93, proposed for a later step:* the comment-only proof names the packages whose unit tests a
    change calls for, but not the web app's tests that read the server's source files; until it does, a clean-up
    step runs the whole web and package suites. (`docs/assurance/test-environment.md` no longer says that no
    commit with the newest controls has passed the whole gate: step 103, D-217.)
  - *Done, step 94 (#78, merged on 2026-12-10):* eight source files have names that say what they do
    (D-208), from a list of 17 proposals of which nine were refuted; the owner chose all eight that were left.
  - *Seen in step 85 and done in step 106:* `cross-spawn` 7.1.2 is taken and its three exceptions are deleted
    (D-220).
- **The review of 2026-12-10 and its repairs (asked for by the owner on 2026-12-03; row RV):**
  - *Done, step 95:* a review of the code written since pull request #67 was merged (`cb11ae1`) and of the test
    suites. It read and measured and changed nothing; the session log has what it found.
  - *Done, steps 96–98 (#79, merged on 2026-12-10):* the six faults a teacher or a learner can meet (D-209,
    D-210, D-211).
  - *Done, steps 99–101 (#80, merged on 2026-12-11; one full gate, the owner's choice on 2026-12-10):*
    - step 99 (D-212): checks for the fixed rules no test guarded: a text that is empty in any of the three
      languages; a raw colour, `uppercase` or `text-justify` written as a class in a web page; both tones of the
      web app's focus ring; the body's line height; every test title with its ID; the root settings files and
      `deploy/` in the header and size checks;
    - step 100 (D-213): tests that wait for the page instead of the clock and prove what their title says, each
      with a mutation proof; the recorder of the xAPI bridge's browser tests no longer counts a batch whose
      connection had closed before the server read it, so «leaving the page right after «Avslutt»» passes with
      every answer 1.5 s late; `editorBlockedSave` and «the formative notice closes» wait for the page;
    - step 101 (D-214): a failed end-to-end run keeps a record (requests, the mock Canvas's refusals, each
      frame's state, a screenshot of each tab, the server's last log lines), and GitHub keeps it for 14 days.
  - *Seen in steps 96–98, proposed for a later step:* with several activities ticked the picker cannot name the
    one that is refused, because the error answer has one fixed shape (D-210); the advice gets the teacher there.
  - *Seen in steps 99–101, proposed for a step of its own:* under load the test's browser driver (Playwright
    1.65.1) once lost track of the mock Canvas's inner frame after the launch's hops between the two sites: the
    page was drawn and every request answered, and the driver still held the frame's earlier address (one busy
    round in 42; the session log of step 101 has the record). This is the likely cause of the two one-off
    failures in GitHub's runs of #73 and #74. The whole end-to-end suite's busy run showed the same symptom once
    in a third test, `e2e/branchingInsight.e2e.test.ts`: its helper waited 45 s for the driver to report the
    player's frame at `/lti/play`. That test keeps no record, so its cause is not shown; alone under load it
    then passed five times of five. A newer Playwright alone does not cure it: on 1.65.2 (step 102) the same
    symptom came in one of eight busy rounds of the two tests. The step would report it to Playwright's makers
    with the record, and give every launch helper of the end-to-end tests the record (`startedPlayer` in
    `e2e/support/gradeBridgeFlow.ts` has none). Until then the record tells such a failure from a real one where
    a test keeps it, and one re-run is the answer.
  - *Done, step 104 (D-218; merged as #86):* the Canvas picker's scripts run before the page is drawn, so
    «Legg inn i Canvas», «Lag ny aktivitet», «Oppdater lista» and the notice's button work from the moment they
    show, also on a slow network.
  - *Seen in step 104, a small candidate for the owner:* a picker script that does not arrive at all (the
    connection drops while the picker loads). The browser then draws the page without it, and a teacher who
    presses «Legg inn i Canvas» gets the browser's broken-page sign where the picker was (the browser posts the
    form itself, and the server answers 404 with a page that may not be framed). The step would answer that
    post with a page that tells the teacher to open the picker again.
  - *Seen in steps 99–101, proposed for a step of its own:* the browser tests that open H5P's editor, or a page
    that frames it or an Interactive Video, cannot finish with every answer 1.5 s late, so that run says nothing
    about them. The editor fetches 170 to 354 files each time it opens, six at a time: under 2 s as written, 42 to
    85 s with the delay, against limits of 30 to 60 s in the tests (measured in the step; the session log has the
    figures). The step would choose between longer limits (a broken editor then takes longer to fail on GitHub)
    and a browser that keeps the editor's files between the tests of one file, as a teacher's browser does.
- **Step 102 (done 2026-12-11, merged as #81; the owner's plan of the same day):** December's twelve
  updates are taken, the upload library's security release among them; the monthly update is a part of the
  software factory (a sorter, an apply command, a rule file with the hold list and the 7 days, the section
  «Updates waiting» in the weekly facts, and the recipe for one pull request a month; D-215); and a full-gate
  step leaves the whole server suite, the whole end-to-end suite and the Docker smoke to GitHub (D-216).
  - *After the merge:* the scheduled task for the monthly update is made, and the owner started one trial run
    by hand on 2026-12-11 (the line below; merged as #83). The weekly report's instructions have their one
    line (say whether the month's pull request exists). The task's environment has a start-up script with the
    packages, the generated database client and the Chromium build the pinned Playwright starts, and the
    task's instructions let a run start Docker itself (`docs/ops/software-factory.md`, «Monthly update», point
    7). The script has not yet run in a fresh session: the weekly report of Monday 2026-12-14 is its first.
    The next monthly run is on the first Monday of January.
  - *Waiting for the next monthly run:* the releases too young on 2026-12-11, among them Next.js 16.5.1 and
    Playwright 1.66.0 (`prettier` 3.10.2 was taken by the scheduled run's trial, «Månadleg oppdatering 2026-12»).
  - *GitHub's first run:* the package-list check (`npm run sbom -- --check`), new in GitHub's «checks» part,
    passed there on #81 and on #83.
- **Step 103 (D-217; merged as #85):** four small faults in what the
  factory's two tools print, and one paper brought up to date. The monthly report names each answerer once
  («Owner» and «The owner» are one, and a pointer to other questions is no answerer); `deps:apply` prints a
  package's own test files in a group of their own, still counted as code that runs, and leaves its own test
  folder out of the repository's files that import a package; `docs/assurance/test-environment.md` and the
  risk table's row ROS-04 name the commit to deploy as one on `main` where GitHub's two checks have passed.
- **Step 104 (D-218; merged as #86):** the Canvas picker loads
  its three scripts in the page's head, so they run before the page is drawn and its four controls work from
  the moment they show. A press made while the rest of the page is still arriving is held and carried out when
  it has arrived. Nothing looks different; on a slow network the picker shows a moment later than before.
- **Step 105 (D-219; merged as #87, documents only):** a study of Lumi's `h5p-server` 11 and of the H5P Core tag
  the weekly facts report. The owner's choice of 2026-12-16: the versions stay, and a new look after one week.
  - *The look of 2026-12-23 (D-219's amendment):* five more releases on npm when it was read, 11.0.15 the
    newest, and 11.0.20 later the same morning; the flaw
    in uploaded files is still not removed, and it still breaks the same four things in our code (the Redis
    client, the virus-scanner client, the cache and 17 H5P texts). **The owner chose to plan the upgrade,** with
    the advisory repair of step 106 first.
  - *The upgrade, in steps:* each step has the full gate and its own plan for the owner's approval. Made: the
    Redis client at version 6 (step 107, D-221); the service's own lock around a library install (step 108,
    D-222); the virus-scan client under both names and the emptying of a piece that names no content type
    (step 109, D-223). Next: step 110, the two Lumi packages, and step 111, the workarounds version 11 makes
    unnecessary. «Step 109» below has what step 110 must do.
  - *Seen in the look, a small candidate for the owner:* compare our checks of an imported package with the
    input checks Lumi added in version 11 (to the tag `v11.0.20`), one by one, and write a test for each case.
  - *Seen in step 105, a small candidate for the owner:* the weekly facts report «H5P Core moodle-1.28.2 is out»,
    because `tools/factory/upstreamPins.mjs` reads a `moodle-` tag as a Core release. The tag changes two PHP
    files and nothing a browser loads. The step would make the line say so, or leave platform tags out.
  - *Seen in step 105, for the next review of the editor pin (D-022):* H5P's editor repository has a commit of
    October 2026, after our pin, that narrows which attributes the editor's text field keeps on a `div`
    (`scripts/h5peditor-html.js`). The server cleans saved text by the field's own rule whatever the editor sends
    (`SEC-008`). The editor's main branch is written for the unreleased Core 1.29, so the commit cannot be taken
    by moving the pin without a review.
  - *Seen in step 104's pull request, a small candidate for the owner:* GitHub's image job refreshes the runner's
    package list before it installs `poppler-utils`, and once failed in its first minute because a package
    source of the runner itself (Microsoft's) answered 403. One re-run passed. The step would refresh the list
    without that source; it changes a workflow, so it takes the full gate.
- **Step 106 (D-220; merged as #88, the full gate):** the four advisories that turned the daily check red
  on 2026-12-22 are repaired by taking repaired releases: `axios` 1.22.0 and `domutils` 4.1.1 in the lock file,
  `mysql2` 3.26.1 by an override, and `cross-spawn` 7.1.2 with its three exceptions deleted. The only exceptions
  left are the two for `image-size`, to 2027-03-27.
  - *To remember:* **remove the `mysql2` override from the root `package.json` when the installed Prisma names
    `mysql2` 3.25.0 or later itself** (D-220). No check asks for it.
  - *Not taken, for a planned step if wanted:* Prisma 8 (a new major version, 8.0.1 of 2026-12-22).
  - *To remember too:* the dependency check's README lists every override and when each is removed.
  - *After the merge:* see that the next daily «Advisories» run on `main` is green.
- **Step 107 (D-221; merged as #89, the full gate):** the Redis client is `redis` 6.4.0, and the service
  behaves as before: a command during an outage is refused at once, the client tries to reconnect at most half a
  second apart, probes an idle connection after five seconds and speaks version 2 of Redis's protocol. Two
  differences stay: a command that cannot be sent within five seconds is refused, where the old client let it
  wait; and a stop of the server while a connection attempt to Redis hangs waits until the process is killed,
  where the old client gave up when the attempt timed out.
  - *The `redis` override is gone:* step 108 removed it together with Lumi's lock package, the only package
    that asked for the old client (D-222). `apps/server` alone pins `redis` now.
  - *Not covered by a permanent test:* an encrypted connection to Redis (`rediss://`), which production
    requires. It was tried by hand on both client versions. A small candidate for the owner: a test with a TLS
    relay in front of the test Redis.
  - *Seen in step 107, small candidates for the owner:*
    - a start while Redis cannot be reached, or with a wrong password, waits and logs `redis connection error`
      instead of stopping, with the old client and the new one alike; a time limit at start would be a choice;
    - a stop of the server that always ends: `quit()` waits for Redis's answer, so a stop while Redis is away
      waits until the process is killed (both client versions; version 6 in one more case). Version 6's
      `close()` was tried here and taken out: it waits without end when a command is on its way as the
      connection breaks. The step would give the stop a time limit, with tests of each case;
    - `quit()` and the `NX`, `XX`, `PX` and `EX` options of `SET` are marked as deprecated in version 6 and still
      work;
    - with `WEB_APP=dev` the server process does not end after «HVL Interaktiv server stopped», with the old
      client and the new one alike (file watchers of the web app's development mode stay open), so
      `main.smoke.test.ts` fails in a container whose `.env` sets it; GitHub runs the test with the web app off;
    - counted again for step 109 (D-223): ten of version 11's messages have no Nynorsk or Bokmål text in the
      two namespaces the service loads, and none of the ten is shown to a user.
- **Step 108 (D-222; merged as #90, the full gate):** the lock Lumi takes around a library install is
  `RedisLeaseLock`, a class of the service, and `@lumieducation/h5p-redis-lock` is no longer installed. Only an
  admin's package import and the seed command reach the lock.
  - *To remember at an update of a server that ran an earlier version:* **no administrator imports a package
    with libraries from before the new image's seed step until every server runs the new image**, because the
    two lock under different keys (the runbook's §2 says so); and the old counter
    `@simple-redis-mutex:fencing-tokens` may be deleted from Redis once (D-222).
  - *Limits that stay* (D-222): a lock in one Redis does not hold across a failover to a replica (HVL's Redis
    is not chosen; the activity write lock has the same limit); a node whose renewals do not reach Redis
    (a little over six seconds without Redis can be enough, about three after a slow first answer, and more
    than ten always is) has lost its lock while
    its install runs on, and a warning line says that the lock was lost or could not be released.
  - *Seen in step 108, small candidates for the owner:*
    - a message of its own for an import that is refused because another node installs the same library; the
      admin gets the general error text today, because Lumi answers status 500;
    - Lumi keeps, on each node, a five-minute memory of which libraries are installed, so a second node can
      answer «already installed» or miss a new library for that long, whatever the lock does. A study first;
    - when one library of a package fails to install, Lumi removes the unpacked package folder while the
      package's other libraries are still being copied, and a copy that fails then deletes that library. A
      study first, and perhaps a report to Lumi;
    - the activity write lock checks its wait limit only when Redis answers a command, and waits for its
      release without a limit; the library lock has a timer of its own for each. The step would give the write
      lock the same two limits, with tests;
    - GitHub's «tests-1» part failed once on #89 because a test of `tools/doc-lint/test/commentOnlyGitErrors.test.mjs`
      that starts `git` took 7.6 seconds against its limit of 5 on a stalled runner (it takes under 3 here). The
      step would give that file's git tests a longer limit.
- **Step 109 (D-223; merged as #91, the full gate):** a piece of an activity that names no content type
  is emptied by the cleaning, and the virus-scan client answers under both names Lumi's two versions ask by.
  The owner's choice of 2026-12-24: the upgrade in two steps, this one on the version in use, and the Lumi
  packages when the release to take is seven days old (11.0.23 on 2026-12-31).
  - *Limits that stay* (D-223): content inside such a piece is discarded, also where H5P's editor would have
    shown it; a stored activity keeps it until its next save, and an export made before that carries it; files
    that only an emptied piece pointed to stay in storage until the activity is deleted; a save sent directly
    with a named piece inside a nameless one is refused until the activity has been opened in the editor;
    the first save of a stored row that held such a piece asks the learner-state question in an Interactive
    Book, a Course Presentation, a Branching Scenario, an Interactive Video and any type the check compares
    on all its parameters, and in any type when the piece held a named piece; and until that save the check
    before publishing and «Innsikt»'s list of questions still read the stored row.
  - *Step 110, the Lumi packages (a plan on or after 2026-12-31, when the owner asks for it; it reads Lumi's
    newest release first).* What the study and the trial copy on 11.0.23 found that the step must do:
    - `@lumieducation/h5p-server` and `h5p-clamav-scanner` together, exactly pinned; `clamscan` stays at 2.4.0;
    - the cache: version 11 wants `cache-manager` 7, whose time to live is in milliseconds and whose `Cache`
      type differs between its two module forms; the pins are the service's own
      (`apps/server/src/h5p/storage/libraryStorageFactory.ts`, two tests of `libraryStorageFactory.test.ts`);
    - the texts: the server does not start until 17 `en` values in `content/h5p-tekstar` match version 11's
      English texts; six `nb` entries are missing (`h5pTextsCoverage.test.ts`), and two new texts of the
      player (`invalidAge`, `offlineDialogRetryMessage`) need `nn` and `nb`;
    - the lists of core styles the service adds because Lumi 10.0.4 leaves them out
      (`PLAYER_MISSING_CORE_STYLES`, `EDITOR_MISSING_CORE_STYLES`): compare with what version 11 lists
      (`H5pFactories.test.ts`);
    - version 11's check of what a library needs (`validateLibraryDependencies`): decide on or off, with the
      offline install of the 120 libraries (Branching Scenario) as the test;
    - the tests that pin Lumi 10.0.4 and fail on 11.0.23 in the trial copy, each to be read and rewritten:
      `upstream/lumiRenderer.test.ts` (version 11 escapes a title in the integration script),
      `upstream/lumiPackageReading.test.ts`, `libraries/packageLibraryCheck.test.ts`,
      `HvlTranslationCallback.test.ts` (three),
      `PrismaContentUserDataStorage.int.test.ts` (the order of a learner's saved states), and one case of
      `http/unreadablePieceShown.int.test.ts` (version 11's importer lets an administrator's package with an
      empty `library` value through to the cleaning). Two files that failed in the first trial run,
      `libraries/checkedPackageReading.test.ts` and `http/contentBudget.int.test.ts`, failed by chance and not
      because of version 11; step 109a repaired them (D-224);
    - a title with a quotation mark: version 11 hands it to the player as `&quot;`. A question for the owner:
      how such a title is shown;
    - files that start with a byte-order mark, which version 11 reads differently; `tmp-promise`, which
      version 11 no longer brings in at the place the service's code finds it;
    - the two `image-size` exceptions (to 2027-03-27): version 11 does not use `image-size`, so they are
      deleted with the upgrade once the lock file no longer holds the package;
    - the papers that name the version: `CLAUDE.md` §1 and §5, the README, the architecture page, the
      threat model's rows that say «Lumi 10.0.4», ROS-22, the comparison's header, `docs/handoff/lumi-path.md`,
      the runbook's sentence about a second server during an update (D-222);
    - a question for the owner: whether the monthly update holds the scanner package together with
      `h5p-server` (`tools/dependency-update/updateRules.json`).
  - *Step 111:* the workarounds version 11 makes unnecessary, among them the `isInfected` name of the
    virus-scan client and the `local_id` and `/v1/sites` workarounds, each only after a test shows it is unused.
  - *Seen in step 109, small candidates for the owner:*
    - H5P's Question Set stops on its result page with a script error when an entry without a type and
      without `metadata`, which is what its editor leaves when an author sets a question's type back to «-»,
      sits near the start of the list (`questionset.js` reads one title for each named question from the
      start of the list, unguarded). The step would give such an entry an empty
      `metadata` on a save, or keep it out of what the player is handed, with a browser test;
    - a stored activity whose piece has a `library` value that is set and cannot be read opens and plays,
      emptied, but cannot be saved or copied, because Lumi's scan of the stored row's files refuses the name
      first (a list that holds one name is the exception, D-223). No save and no upload by an author writes
      such a row. The step would fit the stored row before that
      scan;
- **Step 109c (D-226; merged as #94, the full gate):** a reader who left before a file was
  sent, or a slow reader who left after the whole file had arrived from the storage, left the server holding
  what it had opened: a connection to the file storage, or an open file of a content type. Every uploaded
  file and every file of a content type is now sent through one function that closes what it was handed,
  whatever happened to the reader; a reader who left is no longer logged as a fault.
- **Step 109d (D-227; in its pull request, the full gate):** a download of an activity as a package
  opened every file of the activity and of its content types ahead and left those that still waited open
  when the person left, and an error of a waiting file could end the server. Each file is now opened when its turn comes,
  everything opened is closed whatever happened, and the package is sent like any other file.
- **Step 109b (D-225; merged as #93, the full gate):** a package entry whose file could not be created
  left its reading abandoned: the refused package stayed open until the server restarted, and an error of
  that reading had no handler, which ends the server. The unpacking now always ends its reading of an entry,
  and a zero byte in an entry's name is refused before anything is unpacked.
  - *The smaller repairs of the same study* wait for a later step; its entry describes them when they are
    made.
  - *A small candidate for the owner* (D-225): a package with a name longer than the file system allows is
    answered with 500 `internal`, not 400. It leaves nothing behind and does not end the server. The step
    would answer the disk's «name too long» as the package's fault.
- **Step 109a (D-224; merged as #92, the targeted check):** four tests that failed by chance, each
  studied until a failure with the same message could be produced on demand. One fault was in the admin page
  (the keyboard focus after «Neste side», next page), repaired in the page. One was in the browser driver
  (Playwright loses the frame during a launch inside the mock Canvas), worked around in the two test files
  that launch the editor and the player in the frame (`ltiEditor`, which failed, and `ltiIframe`, which
  fails the same way on demand); that it caused GitHub's one failure is inferred, since that run kept no
  record. Two were in the
  tests (a count of a whole table, a look at the open files a moment too early). The owner's choice of
  2026-12-25: two small steps, this one and step 109b.
  - *Step 109b* is the repair found while step 109a's tests were studied; see above.
  - *Limits that stay, and small candidates for the owner* (D-224):
    - the admin page can still lose the focus in one rarer order: a list from an earlier fetch that arrives
      before the action's own fetch has started uses the request up, and a later list then removes the
      button. The step would carry the request to the list it belongs to, with a test that orders the two
      that way;
    - the 14 other end-to-end tests that launch through the mock Canvas's course page, and the two helpers
      that open it for two of them (`e2e/support/insightFlow.ts`, `e2e/support/pickerCreateFlow.ts`), do not
      hold the launch, so the browser driver can still lose the frame there and one re-run is the answer.
      All 14 open the course page themselves, and seven of them then wait with `startedPlayer`
      (`e2e/support/gradeBridgeFlow.ts`); the hold must be in place before that page is opened. The step
      would give them one shared helper that sets the hold and then opens the course page, and put the hold
      into the two helpers;
    - Playwright's fault itself (1.65.2 deletes a frame's new session with its old one) is not reported
      upstream; whether to report it is the owner's choice. The monthly update's Playwright releases are the
      moment to test whether the hold can go;
    - other test files count more than they own, among them: three that compare exact counts of a whole
      table (`feideLogin.int`, `ltiMalformedInput.int`, `ltiAccount.int`), two that count every account's
      audit rows of one kind (`feideLogout.int`, `feideLoginCeiling.int`), and four that count the upload
      folders in the machine's temporary folder (`packageImportOpenFiles.int`, `packageImport.int`,
      `editorUpload.int`, `uploadLimits.int`). They can fail only beside a second process on the same database
      or machine, which GitHub's jobs do not have. The step would count what each file owns.
- **Seen in step 80, not checked here:** Firefox may draw an activity card's focus ring around the whole card (the
  test container has only Chromium).
- **Later:** each page loads only its own language; linting with type information; a prebuilt server; Insight in the
  load test; a Canvas placement recorded when a teacher picks an activity (Deep Linking), so the archive question
  can count a course where nobody has opened it yet (a schema change, only if the general warning proves too weak,
  D-189); the mock-ups' new numbers (answers this week, new answers since yesterday, activities per phase), which
  need server work and a privacy check (D-183); HVL's answer on the headings in Georgia (Q35); «Gå til feltet» on a
  slow network: H5P's own focus on its first field can win (found in step 65's slowed run), and for a field that
  H5P builds late in a Column, a Question Set or an Interactive Book the editor says that it could not open the
  field and puts focus on the nearest part (the late runs of steps 99–101, in the editor's browser tests and end to
  end in `patternToPublish` and `publishWithReason`).

---

## S0 — Specification ✅

- [x] Read the development plan; verified versions, APIs and CVEs against npm and advisories (2026-10-16)
- [x] `docs/specs/00`–`05`, 126 requirements with IDs, priorities, sessions and acceptance criteria
- [x] `docs/DOCUMENTATION-STANDARD.md`, `docs/EVALUATOR-GUIDE.md`, `docs/GLOSSARY.md`, `docs/DECISIONS.md` (D-001…D-016)
- [x] `tools/spec-trace/specTrace.mjs` and the generated `docs/TRACEABILITY.md`
- [x] `CLAUDE.md` (thin root, < 120 lines) and this file
- [x] Licence confirmed: GPL-3.0-or-later, `LICENSE` added (D-015)
- [x] Spec website: `tools/spec-site/` generates `docs/site/index.html`

Gate output:
```
$ node tools/spec-trace/specTrace.mjs --check
✓ 126 requirements, traceability up to date.
```

## S1 — Scaffold, schema, H5P core ✅

- [x] Spike (spec 01 §7): steps 1–2 done, 3–5 blocked by the network; results below. R-01 stays open
- [x] npm workspaces (`apps/*`, `packages/*`) with `apps/server`. `apps/web` and `packages/*` are created
      with their first features (S3/S4), not as empty scaffolds; the tools live in `tools/*` without a package
- [x] Node 24 (`.nvmrc`, `engines`), TypeScript strict (6.0.3, D-024), ESLint 10 + `eslint-plugin-jsdoc` +
      `eslint-plugin-i18next`, Prettier. Stylelint moves to S4 with the first theme CSS
- [x] Husky: `pre-commit` runs lint-staged (Prettier, ESLint); `commit-msg` runs the DOC-011 checker
- [x] `npm run spec:trace` (root override, tests), `check:filesize`, `tools/doc-lint` with 11 checks and tests
      (`DOC-001`–`003`, `005`–`010`, `013`, `014`, see `tools/doc-lint/README.md`; `NFR-004`)
- [x] Prisma schema, split by domain (20 models: spec 05 §4 plus `AuthAuditEvent` from spec 02 §7), first migration with a CHECK constraint that
      keeps names and e-mail off learner rows; `docs/privacy/DATA-INVENTORY.md` and its check (`DATA-001`, `DATA-002`)
- [x] `deriveLearnerKey` with per-academic-year secrets (`DATA-002`); pino logger with deep redaction (`DATA-009`)
- [x] `H5pConfigFactory` (`H5P-001`), boot check, storage adapters and cleanup job (`H5P-004`, user data in S2
      per D-028), size limits and the zip guard (`SEC-005`)
- [x] i18n `nn`/`nb`/`en` with typed keys and a key-parity test (`PROD-012`)
- [x] `docker-compose.yml`: PostgreSQL 16, Redis 7, S3 emulator (moto instead of MinIO, D-023)
- [x] CI: typecheck, lint, format, doc-lint, file size, pins, licences, audit with reviewed exceptions,
      inventory, tests with service containers, traceability, spec site, H5P boot check (`SEC-007`, `NFR-005`)
- [x] Decisions D-023…D-034 recorded
- [x] Independent review (2026-10-22): three reviewers (correctness and security, privacy and spec
      compliance, documentation) with a skeptic per finding; 16 confirmed findings and the valid
      low-severity ones fixed with regression tests (see the session log)
- [x] Verification of those fixes (2026-10-22): an independent pass re-ran each finding and probed the fixes;
      every residual and new problem it found is fixed, with regression tests (see the session log)
- [x] Gate (output in the session log, 2026-10-22 · S1 review)

Spike results (spec 01 §7, Risk R-01):

| Step | Result |
|---|---|
| 1. h5p-server 10.0.4 and h5p-express 10.0.5 on Node 24, `coreApiVersion` 1.28 | ✅ Both install on Node 24.x (h5p-express with its Express 4 overridden to 4.22.3 for advisories, D-032). `H5pConfigFactory` sets 1.28 and re-applies it after loading stored settings |
| 2. Core tag `1.28.0` and editor commit `ab2daa18` | ✅ `npm run h5p:fetch-core`: core commit `2aeb0b83` matches, all 67 files match the committed SHA-256 list; editor commit verified by git, its 214 file hashes recorded (`h5p-editor-php-library-ab2daa18.files.sha256`) |
| 3. Seed packages and site registration | ⛔ Blocked: this environment cannot reach `hub-api.h5p.org` (Q7; re-checked 2026-10-23, proxy 403). F2 (pre-set `H5P_SITE_UUID`) is applied by `H5pConfigFactory`; F1 is wired in `H5pEditorFactory` (S2). `npm run hub:check` runs the step where the Hub is reachable |
| 4. Render `H5P.MultiChoice` in the player | ✅ with the ten real types (D-078, S4), built from GitHub at pinned commits instead of the Hub. S2: a synthetic content type runs on our player page in Chromium with Core 1.28, no console errors, and resumes after a reload (`player.browser.int.test.ts`) |
| 5. Daylight theme with the F3 CSS | ✅ with the synthetic type (S2): the F3 styles load, `--h5p-theme-*` tokens are active, and a later stylesheet overrides them. Repeated with the real content types in S4 (`hvlTheme.browser.int.test.ts`, D-078) |
| 6. Decide 1.28 or the 1.27 fallback | Stay on 1.28 for now: nothing found so far contradicts it. Decide after steps 3–5 in S2 (decided 2026-10-23: Core 1.28, D-047) |

Gate output: see the session log entry for 2026-10-22 · S1 review (the 2026-10-21 entry is the first run).

## S2 — Content types and security ✅ (gate passed 2026-10-23; spike step 3 open, Q7)

- [ ] Finish the spike (spec 01 §7 steps 3–5) where hub-api.h5p.org is reachable, and decide R-01 (to be recorded as D-047).
      **2026-10-23 (S4):** steps 4–5 and R-01 are done with real content types built from GitHub at pinned commits
      (D-078): Core 1.28 stays (D-047). Only step 3, the Hub registration, still waits for Q7.
      **Still blocked (Q7):** on 2026-10-23 (last checked 07:32 UTC) the egress proxy refused hub-api.h5p.org
      (`CONNECT tunnel failed, response 403`; `npm run hub:check` reports `fetch failed: Request was cancelled.`).
      S2 closed on the plan's fallback: the gate passes on synthetic packages; this item carries forward.
      When the packages arrive, also review each type's `getCopyrights` for values it writes into HTML (D-039).
      Done without the Hub: F3 injected and tested; a Chromium test runs Core 1.28 on our player page with no console errors,
      the Daylight tokens active and overridable, and state resumed after a reload (synthetic content type)
- [x] F1 wired: `getLocalIdOverride: () => localIdFor(config.uuid)` in `H5pEditorFactory`; the Hub
      registration payload is tested to carry 15 characters (D-031)
- [x] Package import over `ajax?action=library-upload`: `inspectZip` before Lumi, the upload in a fresh
      `mkdtemp` folder that is always removed (`SEC-005`, D-031, D-043). Own Express 5 routes replace
      h5p-express (D-035)
- [x] Decisions D-035…D-046 recorded (plan approved 2026-10-22); D-047 (R-01) will be written after the spike
- [x] TypeDoc API pages (`npm run docs:api`, warnings as errors) in CI (`DOC-002`, D-031)
- [x] `HvlTop10ContentTypeFilter` and the DragQuestion semantics filter (`H5P-002`, `PROD-002`)
- [x] Seed command with SHA-256 verification and audit (`npm run seed:libraries`, `H5P-003`, `H5P-011`),
      tested on synthetic packages. **Open:** the real `.h5p` files (run `tools/seed/fetch-seed-packages.sh`
      where the Hub is reachable), the CI seed step and the "< 2 min in CI" measurement (Q7, Q10)
- [x] `PrismaContentUserDataStorage` (`H5P-005`, `PROD-008`); `HvlPermissionSystem` with a test of every
      matrix cell (`H5P-006`); permission guard at start-up
- [x] Own Express 5 routes, player page and sub-content policy (D-035, D-039, D-040; `SEC-008`)
- [x] `HvlTranslationCallback` and the nn → nb → en library fallback (`H5P-008`); library audit (`H5P-011`)
- [x] `SvgSanitizer`, `FileTypeSniffer`, `ContentFileHeaders`, package import rules (`SEC-001`…`SEC-004`, `SEC-008`)
- [x] `npm run hub:check` for spike step 3 (registration status, F1, versions of the ten types)
- [x] Independent review and its fixes: three reviewers (correctness and security, privacy and spec,
      documentation), each finding checked by a skeptic, then three verification passes over the fixes;
      every fix has a test that fails on the old code
- [x] Gate: as in the Evaluator Guide §5, S2, plus each S2 requirement's tests run on their own (`-t`);
      output in the session log (2026-10-23)

## S3 — Dual authentication ✅ (gate passed 2026-10-23; HVL's own Feide and Canvas values open, Q3 and Q4)

Effort: high, because this is security-critical. Public Feide and Canvas values are in `docs/reference/`; **HVL's own client IDs, realm, redirect URIs and TeCopp instance** are still needed (Q3, Q4).
- [x] Decisions D-048…D-066 recorded (plan approved 2026-10-23): server-rendered LTI views until S4 (D-048),
      mock platform (D-049), ltijs on our router with our deployment and ltik checks (D-050, D-051)
- [x] Mock OIDC provider and mock LTI platform in `tools/mock-platform/` for tests (mock Feide on oauth2-mock-server
      with a Groups API; mock Canvas with `form_post`, JWKS, a cross-site course page, LTI Platform Storage and Deep
      Linking verification; `npm run mock:platform`, D-049)
- [x] Feide RP, role mapping, sessions, data minimisation, author linking (`AUTH-001`…`AUTH-005`): PKCE + state +
      nonce bound to a single-use login transaction, signature checks on, Groups API fail-closed, Redis sessions
      (`__Host-hvli_sid`, idle 2 h, absolute 12 h) with a synchronizer CSRF token, logout via Feide end-session;
      AUTH-005 linking at Deep Linking launches (D-063), content never changes owner
- [x] `LtiProviderFactory`, `PrismaLtiDatabaseManager`, ltik transport, role mapping (`LTI-001`…`LTI-004`): ltijs on
      our router, claim allowlist, deployment and active-platform checks on every ltik, ltik in the query only on
      four paths, LTI never grants admin; platform keys re-encrypted at start-up after a key rotation (D-056)
- [x] Deep Linking picker, resource-link launch, course copy (`LTI-005`…`LTI-007`, `PROD-005`); `HvlUrlGenerator` and
      signed content-file grants (`H5P-007`, D-058)
- [x] Draft/published visibility, Feide sharing (`PROD-004`, `PROD-006`): one 404 page for unknown, draft and
      invisible activities; `PATCH /api/content/:id/sharing` changes visibility only (D-066)
- [x] Entry point: `createApp` + `main.ts` (`npm start`), `/healthz` (`NFR-002`), graceful shutdown, cleanup jobs
- [x] `npm run test:e2e`: cookie-less iframe launch → play → resume (stock Chrome and blocked frame storage with LTI
      Platform Storage), Deep Linking round trip, portal sharing with logout (D-065); in CI. Found and fixed: H5P
      Core reads `localStorage` without a `try`, so the LTI player loads a storage guard first (D-050)
- [x] Independent review (Feide, LTI, privacy, app wiring, spec conformance; a skeptic per finding) in two rounds,
      then three adversarial verification passes over the fixes; every fix has a test that fails on the old code
- [x] Gate: as in the Evaluator Guide §5, S3, plus the S1/S2 commands and each S3 requirement's tests on their own
      (`-t`); `npm start` against `npm run mock:platform` answers `/healthz` and `/lti/keys`; output in the session
      log (2026-10-23)

Not done in S3 (recorded 2026-10-23):
- `DOC-012` (SHOULD): the OpenAPI document generated from the zod schemas at `/api/docs` was not built; it moves to
  S4, where the web app becomes the first API client. (Route headers already state their authentication mode.)
- `AUTH-005`'s "Link with Feide" fallback that proves both identities is not built (D-063); a teacher whose Canvas
  account owns content before the first link keeps two libraries (`link.conflict`).
- Known limitation: if a teacher's very first resource-link launch commits while their first Deep Linking launch
  is linking, that Deep Linking launch opens on the new, empty Canvas account; the next one moves the identity
  (`src/auth/identity/accountLinking.ts`).
- Everything HVL must supply: Feide registration and redirect URIs (Q3), the TeCopp test launch and `feideLinking`
  (Q4), owner answers Q12–Q15. GitHub has never run CI on this work (Q16).

## S4 — Universal design ✅ (gate passed 2026-10-24; Q2, Q6 and the first manual AT run open)

Brand tokens follow HVL's manual (D-017); HVL (profil@hvl.no) must still confirm the values and supply logo files.
Plan approved 2026-10-23 (owner: automatic restart, no YouTube, all of S4 in one go); decisions D-067…D-079.
- [x] Decisions D-067…D-080 recorded; D-047 (R-01) follows the real-library probe
- [x] Real H5P content types from GitHub at pinned commits (`npm run h5p:fetch-libraries`, D-078): 120 libraries,
      ten Nynorsk example activities; all ten install through the seed path, import, save and play in Chromium;
      R-01 settled (D-047). Found and fixed: library folders refused icon fonts (SEC-002 list applied to them)
- [x] H5P player pages under a strict script policy (D-070): JSON data block, `script-src 'self'` plus the hash of
      Core's one iframe script (the hash was removed on 2026-11-23, D-140: no page runs that script); all ten
      real types play under it, and an injected inline script never runs
      (tested on the CoursePresentation page and its frames)
- [x] Next.js inside Express (D-067, D-068): built and dev modes, nonce on every script, credentials and the ltik
      removed before Next.js, locale header, no server endpoints in `apps/web`. Found and fixed: `next` ≤ 16.4.0 has
      critical advisories (pinned 16.4.2), telemetry is now off, and the S1 licence check skipped every production
      package a dev tool also uses (now 470 packages checked instead of 240; D-071)
- [x] The editor page and the LTI editor in a cookie-less iframe (D-069): `/h5p/edit/:id`, `/h5p/new`, `/lti/edit`;
      all ten real types open and save under the strict policy; in Canvas with frame storage partitioned or blocked.
      Found and fixed: no Edit check in Lumi's editor render, H5P editor scripts failing under a cross-origin
      parent, Content Hub metadata refused with 403 (page errors), and `base-uri 'none'` refusing jQuery's parser
- [x] `packages/design-tokens` with the contrast test and lint rules (`UD-001`): `tokens.json` → `tokens.css`,
      the Tailwind `@theme` file and the Daylight mapping, checked with `npm run tokens:check`; Stylelint and ESLint
      refuse colour literals, upper case and justified text (D-072)
- [x] Carried in by earlier decisions: launches land on the web app's Canvas chrome `/app/play` (D-048 as amended
      by D-067: the Deep Linking picker and the friendly pages stay server-rendered, token-styled, with the formative
      notice and **Hjelp**); the H5P editor page with the player's script-safe JSON (D-040) and the LTI-006
      **Rediger** tab on `/app/play` (D-062); editor file and upload grants after an Edit check (D-058, D-069);
      `DOC-012` (`/api/docs` from the zod schemas in `packages/api-contract`, D-077). H5P pages opened on their own
      go to their chrome page (D-067)
- [x] Web shell components and `hvl-h5p-theme.css` (`UD-002`…`UD-013`, `H5P-009`): layout with skip link,
      **Hjelp** and **Personvern**, tabs, dialog, error summary, findings with **Gå til feltet**, publish dialog,
      notice, `ExternalLink`/`FileLink`; pages `/`, `/aktivitet/[id]`, `/aktivitet/ny`, `/app/play`, `/hjelp`,
      `/personvern`, 404; the H5P theme with feedback prefixes, two-tone focus, 24 px targets, reduced motion and
      forced colours. Found and fixed: logout refused by `form-action` (D-070 amendment), the editor's go-to-field
      giving up while H5P still loads, a second **Publiser** on published activities
- [x] Validator engine, UD rules and pedagogical hint rules (`UD-020`…`UD-022`, `PED-020`): pure
      `validateContent` with 11 `V-*` and 11 `PED-H*` rules, fixtures per rule, messages in three languages,
      thresholds from `content/laeringsdesign/hint-thresholds.yaml` (D-073). Found and fixed: imported activities
      state `language`, the editor saves `defaultLanguage`; V-LANG and the player's `lang` read both (UD-010)
- [x] Publish flow with acknowledgements (`PROD-003`), which also ends S3's visibility-only sharing (D-066, Q14);
      formative notice (`PROD-011`); privacy notice (`DATA-006`): server re-validation, reasons valid 14 days, a
      Redis write lock so a publish cannot slip between the save gate and the write (D-074 amendment), unpublish,
      notice dismissal per user with bounded versions (D-075), `/personvern` in nn/nb/en (DPO review open, Q6)
- [x] CSP that blocks third-party requests; self-hosted fonts (`DATA-011`); browser and assistive-technology matrix (`NFR-003`).
      The player page's `script-src` must not allow `'unsafe-inline'`: it is the structural defence against
      markup H5P Core writes without escaping (D-039). Done: first-party policies on every page type (portal pages
      too), system font stacks (D-018), a request recorder over every view and type; the one outside script is
      Panopto's embed API file, only when a Panopto site is configured (D-070 amendment). NFR-003 is a documented
      matrix whose results HVL records (D-079); the first manual run is the open item below
- [x] axe suite (`UD-030`); manual protocol document (`UD-031`): `npm run test:a11y` (13 files; the test count is in
      the gate output) on every route and in the player and editor of all ten types, light and forced colours, plus
      reflow, motion, text spacing, zoom, keyboard, target size, `lang` and first-party checks; H5P's own findings are
      repaired at run time or registered (D-080). `docs/accessibility/` holds the protocol and the matrix; results
      are HVL's (the first manual run is the open item below). Found and fixed: the H5P editor scrolled sideways at
      320 px, CoursePresentation's focus ring was cut off, the new-activity editor frame had no title
- [x] H5P's own markup barriers (D-080): two scripts repair nine at run time, `a11yRepairs.js` in the content
      types (CoursePresentation's progress bar, DragText's drop zones, H5P.Question's explanation title) and
      `a11yEditorRepairs.js` in the editor (score ranges, vertical tabs, mode switch, hotspot picker, paste button,
      the content-type list), which also makes the parts BranchingScenario's tour fades inert; 13 of the register's
      15 entries are gone, 2 remain (the hub's nested buttons, BranchingScenario's disabled «Paste»). The answer
      prefixes now cover the question types the containers offer (TrueFalse, MarkTheWords, SingleChoiceSet, Summary,
      MultiMediaChoice, ImageHotspotQuestion), drawn colour pairs are tested, jQuery motion stops with reduced motion.
      Found and fixed: CoursePresentation's 24 px progress-bar parts covered the footer's buttons at 320 and 640 px
      wide, and its 7 % footer cut them off; bar and footer now have room of their own outside full screen, the
      slide buttons' column fits them, and in full screen the footer lies above H5P's smaller bar
      (`hvl-h5p-targets.css`; D-080 amendments NEW-4 and V2T-1, checked pixel by pixel at 320, 390 and 640 px)
- [x] New end-to-end flows: publishing despite an error with a reason (`PROD-003`, `UD-022`) and the teacher's
      **Rediger** inside `/app/play` with frame storage blocked (`LTI-006`); `npm run test:e2e` runs 8 files.
      Found and fixed: a closing test bed deleted every user created since it opened, also other processes' users;
      it now removes only its own (`test/support/appTestbed.ts`), which `e2e/testbedCleanup.e2e.test.ts` checks
- [x] CI (`.github/workflows/ci.yml`) runs the S4 steps (GitHub has not run it yet, Q16): the web app build,
      `h5p:fetch-libraries`, the browser tests, `test:e2e`, `test:a11y` and `--done-through=S4`. Found and fixed:
      the job's 30-minute timeout was shorter than these steps. It is now 75 minutes, sized from the steps' measured
      durations (about 35 minutes in all, so a 2x margin). The H5P library checkouts and builds are cached
      (`actions/cache`, keyed on the manifest and the tool's scripts), and a reused checkout must still have its
      pinned commit as `HEAD` with no tracked file edited (`verifiedHead` in `tools/h5p-libraries/gitSource.mjs`),
      or the fetch fails; its untracked build output is reused without a rebuild and relies on the cache's scope
- [x] Progress screenshots (desktop and mobile, `nn`) sent to the owner as each view is built (CLAUDE.md §4):
      eleven views at 1280 and 390 px on 2026-10-24
- [x] Early independent review of the server work (security, publishing, validator, accessibility, privacy and
      documentation; a skeptic per dimension): 36 confirmed findings, fixed in three groups and verified again
- [x] Final independent review of all of S4 (web security and privacy, web accessibility and language, the author's
      publish flow, test validity, documentation; a skeptic per dimension): 48 confirmed findings, fixed in four
      groups; the groups' 28 requests to each other applied, then checked by a verifier (6 more, fixed). A second
      independent verification (four group verifiers and one security and privacy verifier, a skeptic each) found
      19 more, all confirmed and fixed; the code fixes have tests that fail on the code before them
- [x] Owner decisions recorded (2026-10-24): one Node.js system with Lumi's server half, a PHP server half considered
      and not chosen (D-081); a whole-code-base simplification pass before S5 (section S4+ below); problem reporting
      for the pilot and Q16 required before it (S6 below)
- [ ] First manual run of the protocol and the matrix (`UD-031`, `NFR-003`; D-079), by HVL/ALU before the first
      pilot release: the set-ups AT-1, AT-2, AT-3, KB and Z400 of `docs/accessibility/manual-test-protocol.md`, each
      saved as a dated file in `docs/accessibility/results/`, which holds none yet. `docs/TRACEABILITY.md` lists both
      requirements as "tested" only because `apps/server/a11y/accessibilityDocs.a11y.test.ts`, a check that the
      documents agree, carries their IDs; it passes without any result (Evaluator Guide §2)
- [x] Gate: as in the Evaluator Guide §5, S4 (2026-10-24; output in the session log)

## S4+ — Whole-code-base simplification ✅ (2026-10-25; owner decision 2026-10-24)

Before S5 builds on the code, the owner asked for one pass over the whole code base (server, web app, packages,
tools, tests) that makes it shorter where meaning and behaviour stay the same. The pass changes no behaviour, page,
text or API, removes or weakens no test (the test count does not drop) and keeps every CLAUDE.md rule.
- [x] Measure duplication with a duplicate-code detector run outside the repository (no new dependency; `jscpd`
      4.0.5 through `npx`): 43 exact clones of 6+ lines (406 lines, 0.53 % of 76 838) and 228 of 4+ lines (1 571
      lines, 2.04 %), most of them in test setup
- [x] Finders per area propose changes; two independent skeptics per proposal, and a proposal is applied only when
      neither refutes it: 12 areas, 84 proposals, 62 survived both skeptics (one judged equivalence, the other worth
      and the CLAUDE.md rules); the planner merged them into 60 and dropped 2 that clashed
- [x] Apply area by area with that area's tests; one commit per area: 59 of 60 applied (one undone because a test
      failed), in 23 commits after `03ba0de`. A script error first handed each area only its first batch (20 of 60);
      a follow-up checked the count and applied the other 39
- [x] The full S4 gate again (commit `0cda63a`), every step green with the same test counts as the S4 gate; report:

      | | Before (`03ba0de`) | After (`0cda63a`) |
      |---|---|---|
      | Lines changed (outside `docs/`) | — | 114 files: 732 added, 1 301 removed, **−569 net** |
      | of which server code / server tests / web / packages / tools / config | — | −44 / −389 / −21 / −21 / −90 / −4 |
      | Lines the detector scans | 76 838 in 858 files | 76 258 in 863 files |
      | Exact clones of 6+ lines | 43 (406 lines, 0.53 %) | 31 (286 lines, 0.38 %) |
      | Clones of 4+ lines | 228 (1 571 lines, 2.04 %) | 202 (1 370 lines, 1.80 %) |
      | Test definitions (`vitest list`): default / a11y / e2e | 1 676 / 48 / 15 | 1 676 / 48 / 15, every name kept |
      | Tests run: `npx vitest run` / `test:a11y` / `test:e2e` | 21 423 / 332 / 16 | 21 423 / 332 / 16 |

      What changed: shared test helpers instead of repeated set-up (`requestAs`, `listenOnLoopback`,
      `capturedLogger`, `playerIntegration`, `appWith`, matrix dimensions, the colour modes of the axe suites), one
      UUID check and one first-script check where the code had two, dead exports and duplicated types removed, one
      `ExternalLink` for **Hjelp** and **Personvern**, the colour-literal rule written once. Nothing a user, Canvas,
      Feide or H5P sees changed. The finder proposals, verdicts and plan were kept in
      `docs/simplification/round-1-findings.json` while the pass ran (removed with this report; in the history at
      `acd24b4`). The round-1 commits carry no `Refs:` line; this report's commit names the requirements they touched
- [ ] Second round with smaller slices (about 2 000–3 000 lines per finder), the same two skeptics, until a round
      finds nothing new: the owner decides from these numbers

## S5 — Læringsdesign studio ✅ (gate passed 2026-10-30; Q17 and the open items below)

Start from `docs/reference/proposals/phases.yaml` and `proposals/mappe-template.nn.md`; ALU must confirm labels, criteria and limits.

**Asked at the start of S5 (owner's answers, 2026-10-28):**
1. Per-session explainer and quiz: not wanted; sessions keep their summaries in chat and here.
2. A second simplification round (S4+): skipped, as recommended; the light check before the pilot stays in S6.
3. GitHub CI (Q16): `main` exists, protected by a ruleset; pull request #8 ran the whole gate green on GitHub
   (2026-10-26, about 25 minutes). The owner merges it. The actions moved to versions on Node 24 (checkout v7,
   setup-node v7, cache v6, upload-artifact v7). Dependabot's 14 pull requests are closed; it now opens one grouped
   monthly pull request per ecosystem for minor and patch updates and never a major version (`.github/dependabot.yml`).
4. The pre-commit hook checks the spec site whenever `PROGRESS.md`, `README.md` or a Markdown file under `docs/` is
   staged (lint-staged in `package.json`).

ALU has not yet confirmed the drafts in `docs/reference/proposals/`; S5 builds on them marked as drafts, and their
texts stay editable without code (`PED-011`).

**Decided while planning S5 (owner, 2026-10-28; recorded as D-082…D-100):**
1. **Running the session:** work restarts by itself after a usage limit (an hourly scheduled task, switched off when
   S5 is done), and all of S5 is done in this session.
2. **Copies:** «Lagre som ny versjon» saves a copy linked to the original (D-093).
3. **The PDF:** the portfolio PDF is rendered by Chromium on the server (D-096).
4. **Placeholders:** guidance placeholders are an error that can be acknowledged with a reason; D-074 is unchanged
   (D-086).
5. **The guide:** the guide and the pattern catalogue are public, with no sign-in (D-089).
6. **The Canvas side moves to S6:** the bank in the Deep Linking picker, "new from a pattern" in Canvas and the
   `LTI-007` duplicate in `/app/play` (D-098).
7. **The review:** S5 may close with the ALU and pilot review requested and open (Q17, D-100).

Steps (plan: probes first, then shared contracts, then parallel workstreams):
- [x] 0. Start: restart task, decisions D-082…D-100, spec 02 and 04 amendments, CLAUDE.md §2–§3, Q17
- [x] 1. Probes P1–P7, kept as tests (amendments to D-080, D-083…D-086, D-092…D-094, D-096): skeleton creation on the server, duplicate by paste-source, learner state
      after edits, tagged PDF, Markdown tree and Mustache, the `⟦…⟧` marker, the editor's `<dialog>`
- [x] 2. Contracts: migration `s5_learning_design`, API contract split and schemas, server wiring and env, content
      loader and `content:check`, `ContentDuplicator`, web scaffolding (tab registry, pages, navigation) (309fc19;
      amendments to D-087, D-090…D-092, D-096, D-099); the probes hardened for slow CI runners (e4621d5)
- [x] 3. Guide, phase matrix and catalogue (`PED-001`…`PED-003`); patterns and V-PLACEHOLDER (`PED-010`, `PED-011`,
      `PROD-001`, `PROD-009`)
      — stage 1 done: pattern format, loader and checks, creation API, V-PLACEHOLDER incl. missing media, the
        BranchingScenario picture repair (W2a); stage 2 done: the nine patterns in nn, nb and en, created on the
        real types in every type and phase (W2b; drafts for ALU, Q17); stage 3 done: the guide loader and its
        closed node tree, the public studio routes, the guide page with the phase matrix and the catalogue with
        filters in the address, the pattern page with «Lag frå dette mønsteret» (W1a); stage 5 done: the guide text in
        nn, nb and en, in PED-002's order with every research claim cited (W1b; draft for ALU, Q17)
- [x] 3. Metadata, planner, learner time and purpose (`PED-030`…`PED-032`)
      — stage 3 done: the Læringsdesign tab and its routes, the publish prompt, course codes from Canvas labels
        (privacy filter), the planner with gaps, time and purpose before the activity in the portal and Canvas (W3);
        screenshots in `nn` sent to the owner (2026-10-29)
- [x] 3. Co-authors, content bank and duplicate (`PROD-007`); safe editing (`PROD-013`)
      — stage 1 done: structure signature, the 409 save gate, stale state writes dropped, the copy route (W5a);
        stage 2 done: the save choice dialog in the editor, portal and Canvas, inert page while open (W5b);
        stage 4 done: staff eligibility written at Feide login, people search (rate-limited, never logged),
        co-authors, the content bank for HVL staff authors (listing cleared on unpublish or private), duplicate with
        attribution for editors, the copy's library version, the Deling tab, the bank page, /personvern (W4)
- [x] 3. Mappe export in Markdown and tagged PDF (`MAPPE-001`…`MAPPE-004`)
      — stage 4 done: template and criteria loader (optional until written), Mustache rendering with the Markdown
        escaper and refused value places, the reader's guide from the criteria, the Del 1 word count, minimum group
        size, the PDF from Chromium with bounded slots and time limits, the routes and the /mappe page (W6a);
        stage 5 done: the template and the 2025 criteria set in nn, nb and en (W6b; drafts for ALU, Q17), and the
        PDF outline keeps spaces where a heading wraps (D-096)
- [x] 4. Integration: axe suite for the new pages and the dialog, e2e flows, screenshots in `nn` to the owner
      — every studio page and view in the a11y suite (axe signed out and in, forced colours, keyboard journeys,
        reflow, spacing, language; the dialog leaves the page inert); four new e2e flows (pattern → publish, bank
        copy, mappe downloads, safe-edit reset) and every pattern played once; fixes found on the way (planner and
        /mappe reflow, one bank live region, the dialog's tab stops, references with `lang`, busy texts);
        screenshots of every new view sent to the owner (2026-10-29)
- [x] 5. Docs: `content/` READMEs for ALU, GLOSSARY, Evaluator Guide, `/personvern`, ALU review packet
      — numbered how-tos for ALU, glossary terms, the S5 gate row and limitations, the PDF check in the manual
        protocol, `docs/reference/alu-review-s5.md` (Q17)
- [x] 6. Review with skeptics, two verification passes
      — seven reviewers (security, privacy, accessibility, pedagogy and content, correctness, tests, documentation)
        reported 49 findings, each checked by its own skeptic: 13 rejected (recorded or intended), one overturned
        against the player's code (the fa-video timing; now an ALU review point), two duplicates; 33 fixed in five
        groups (mappe and PDF, server, web, content and docs, workstream labels), each fix with a test that fails
        without it, then two independent verification passes and a last round for cross-group items. Notable fixes:
        the PDF time limit now covers a stalled browser; staff e-mail is no longer stored; a hidden bank listing can
        no longer be copied; a per-person copy limit; numeric blanks never accept typos; focus after every studio
        action; the D-083/D-084 deviations marked in code. Decisions D-083…D-096 amended (2026-10-29, S5 review)
- [ ] Pilot evaluators from ALU and Pedagogisk akademi review the studio content (Q17; may stay open, record the outcome here)
      — outcome at the end of S5 (2026-10-30): requested, not yet done; the packet is `docs/reference/alu-review-s5.md`
- [x] Gate: as in the Evaluator Guide §5, S5 (D-100) (2026-10-30, commit `b8ab740`; output in the session log)
      — the first gate runs under full CPU load found three faults, each reproduced and fixed before the passing run:
        on the **Deling** tab a focus request could be used up by an earlier commit's late effect, so focus fell to
        the page after «Fjern meg» (`useFocusAfterChange`; the bank section's re-reads also no longer overtake a
        change, 72fbcb2); React's late metadata `<title>` put the server's title back over a pattern's or an
        activity's loaded name on a slow device (`useLoadedPageTitle`); and the title test and the accessibility
        suites now wait until a view has loaded before they check it (b8ab740)

**Open items at the end of S5** (listed with the gate output, D-100; limitations 16–21 in the Evaluator Guide §6):
1. **The ALU and pilot review (Q17):** the phase labels and texts, the guide in three languages and its sixteen
   references (all `verify: true`), the nine patterns with their skeletons' guidance, the mappe template, criteria and
   limits (7 500 words, 11 attachments, *(verify)*); pilot teachers try the patterns. Packet with a checklist for the
   outcome: `docs/reference/alu-review-s5.md`. Required before the pilot.
2. **The content bank's consent text** (`sharing.bankConsent`, version 1): ALU and HVL's lawyers (D-091); a new text
   raises `BANK_CONSENT_VERSION` and `SHOWN_CONSENT_VERSION` together. The privacy page's sentences about colleagues
   seeing staff names (`privacy.staff1`–`staff3`) go to the DPO with the rest of the page (Q6).
3. **The manual checks:** the portfolio PDF with PAC and NVDA, recording the D-096 residuals (`MAPPE-004`; protocol
   J4.5–J4.10), and the studio's steps J1.10–J1.13 and J4.1–J4.4 with the screen readers; both are listed as to do
   under «Runs due» in `docs/accessibility/results/README.md`.
4. **The Canvas side of the studio (S6, D-098):** the content bank and "new from a pattern" in the Deep Linking
   picker, and the `LTI-007` duplicate in `/app/play`.
5. **Results in the mappe (S6, D-095):** the real `ActivityResultsSource`; S5's export says there are no results yet.
6. **Chromium in the S6 image (D-096):** Chromium and fonts with æ, ø and å, a non-root user with unprivileged user
   namespaces for the sandbox, and Chromium kept patched.
7. **Known limits, accepted for now (D-091, D-092, D-093):** the bank shows the 200 newest listings without paging,
   and a listing only while its owner is findable staff; people search allows a fixed 30 searches a minute per
   person; a copy whose source and source author are both deleted shows
   no «Kopi av …» sign; on the **Deling** tab a student-author owner still sees people search and gets the server's
   refusal; the first save after HVL installs a newer minor version of a content type counts as structural; two
   changes to the co-authors or the bank that overlap (a second press before the first answer) show their answers
   in the order they arrive.
8. **Notes from the gate:** `check:licences` passed while a stray `node_modules/node_modules` link hid the
   workspaces from npm and it counted 1 production package instead of 482 (the link was removed before the gate;
   a guard that fails when a workspace or a declared runtime dependency is missing from the production set was
   added at the start of S6). The per-ID runs for `NFR-003` and
   `UD-031` select no tests in the root Vitest project: their tests are in the accessibility suite, which the gate
   runs as `npm run test:a11y`.
   **Licence half closed in S6 (2026-10-30, D-113):** before it checks licences, `check:licences` now fails when the
   production set it checked lacks a workspace that the root `workspaces` names or a runtime dependency that the
   root or a workspace manifest declares, naming each one and the likely cause; the manifests are the expectation,
   not a minimum count (`tools/dependency-check/productionSetGuard.mjs`). The per-ID half: from S6
   the gate runs such IDs as `npm run test:a11y -- -t "\[<ID>\]"` (D-113).

## S6 — Grade bridge, insight, privacy, deployment ✅ (gate passed 2026-11-06; started 2026-10-30; open items below)

S6 is the last planned session: the xAPI → Canvas grade bridge, teacher insight with *k*-suppression, the privacy
jobs, deployment and operations, and the carry-overs from S4 and S5. It is too large for the days before 1 November,
when the project proposal for HVL's bachelor students in programming (spring 2027) goes to HVL; their project is to
review this AI-written code with their own tools and to finish the Canvas integration against ALU's test instance.
Plan approved 2026-10-30; decisions D-101…D-114.

**Decided while planning S6 (owner, 2026-10-30; recorded as D-101, D-106 and D-113):**
1. **Learning data first:** the grade bridge, then insight, then the privacy operations; then operations and
   security, then the carry-overs. Before 1 November the realistic target is steps 0–4 with parts of step 5 (D-101).
2. **Insight in tabs only:** an **Innsikt** tab on the activity page `/aktivitet/[id]` and in the Canvas view
   `/app/play`, one context at a time; no `/innsikt` page. CLAUDE.md §2, spec 05's code location and the Evaluator
   Guide §4.1 are amended (D-101, D-106).
3. **Running the session:** the hourly restart task is on until S6's gate passes (D-101).
4. **The gate keeps its full form** (every S1–S6 per-ID run), run in parts of under 2 hours as tracked background
   tasks (D-113).
5. **What passes to the students:** what needs HVL's real Canvas, Feide or servers, and whatever S6 does not reach,
   as designs, seams and checklists, indexed in `docs/handoff/README.md` (D-101).

**Found while mapping S6 (six agents, 2026-10-30):** `main` was red after PR #8's merge (CI run 41075981429:
`appPlayEditor.e2e`'s click on «Lagre» landed in H5P's editor iframe while H5P was still growing it, so no save was
sent; reproducing it also found a real fault: «Lagre» was enabled before H5P's editor could save); the xAPI
bridge does not exist yet, while `XapiStatement`, `GradeSyncJob` and `LtiPlacement.lineItemUrl`/`attemptPolicy` do;
ltijs's `context.grading.submitScore` needs a live ltik, so it cannot run in a background worker (D-104); Lumi's
`alterLibraryLanguageFile` drops the editor libraries' `libraryStrings` (D-111); a files origin would trip the
`DATA-011` third-party tests unless they know it (D-110); the Docker images have no source for the real content
types (Q10, D-110); and the S6 spec-load row was narrower than this checklist (D-101).

Steps (one conventional commit per step, `Refs:` with requirement IDs, pushed as we go; each earlier S6 item is kept
under the step that does it):
- [x] 0. Start (housekeeping)
  - [x] Decisions D-101…D-114 recorded in `docs/DECISIONS.md`
  - [x] PROGRESS: S6 🟨, the spec-load row widened (D-101), these steps, the owner decisions above, Q16 closed and S5
        open item 8's licence half closed
  - [x] CLAUDE.md §2 (the xAPI bridge in the top player document, D-102; no `/innsikt`, D-101, D-106) and §5 (the
        grade worker's own AGS client, D-104; the Deep Linking call corrected to D-061's); spec amendments: 01 `H5P-008`, `H5P-009`, `H5P-010` (D-102, D-111);
        02 §1, `LTI-008`, `LTI-009`, `LTI-010`, `LTI-011`, `LTI-012`, `LTI-013`, §7 (D-101…D-105); 03 `UD-003`
        (D-102); 05 code location, §1, `INS-006`, `INS-007`, `DATA-002`, `DATA-003`, `DATA-012`, §4 (D-101…D-104,
        D-106, D-107); the S6 load rows of specs 01–04 (D-101); the Evaluator Guide §4.1 and §5 (D-101, D-113)
  - [x] CI `--done-through=S5`, with `ciWorkflow.test.mjs` (D-113)
  - [x] Licence guard: `check:licences` fails when a workspace or a declared runtime dependency is missing from the
        production set (`productionSetGuard.mjs`; D-113, S5 open item 8)
  - [x] The hourly restart task is on until S6's gate passes (D-101)
  - [x] The red `main` fixed: «Lagre» stays disabled until H5P's editor can save (`editorStart.js`), and the e2e
        tests wait for it and repeat a click that sent nothing, since H5P can still grow its iframe under the button
        after that (CI run 41075981429, D-113)
- [x] 1. Probes, kept as tests: P1 xAPI on the ten real types (verbs, root vs sub-content, scores, response format,
      size, iframe duplicates, attempt boundaries; D-102); P2 the mock AGS token round trip (D-104); P3 Docker
      (dockerd, image pull, Chromium in an image; D-110)
  - [x] P1: `xapiQuestionTypes.browser.int.test.ts` and `xapiContainerTypes.browser.int.test.ts` play the ten real
        types as a learner in full Chromium and pin P1's findings per type; ten curated statement fixtures in
        `apps/server/test/fixtures/xapi/` for step 3 (`readXapiFixture`)
  - [x] P2: `agsClientCredentialsProbe.int.test.ts`: D-104's client credentials, signed with the stored tool key,
        get a token from the mock Canvas, post a score it records and confirm a deleted line item; no ltik
  - [x] P3: recorded in D-110's amendment (and D-114's, k6); the Docker build and compose smoke test are step 6's
  - Probe findings (2026-10-30; kept by the tests above). **P1** played the ten real types
    (332 statements), and a second run replayed seven of them and the `uv-module` pattern (188): every statement
    arrives once, in the player document, with no ID, no timestamp and an anonymous actor; `interacted` and
    `progressed` are 38–76 % of them and serve no `INS` requirement; H5P marks no attempts and re-sends some results
    on resume; no single root test works; InteractiveBook, InteractiveVideo and ImageHotspots send no root score as
    configured today, `uv-case` gives 10 of 10 on every path, and `uv-module`'s chapter «Prøv igjen» fails upstream.
    Step 3's rules, with defaults for Q18–Q20, are [D-115](docs/DECISIONS.md#d-115--xapi-capture-statement-identity-attempts-and-gradable-results-probe-p1).
    **P3**: Docker, compose and Chromium's sandbox work here, behind a registry mirror and a `dockerd` started by
    hand: an Ubuntu 24.04 image with Node 24 copied in, full Chromium as a non-root user under Playwright's seccomp
    profile, a separate compose file for the smoke, no GitHub content fetched in a build (Q21), and k6 for the load
    test, in
    [D-110's amendment](docs/DECISIONS.md#d-110--deployment-and-operations-design-runtime-image-compose-content-types-files-origin-clamav)
    (and D-114's).
- [x] 2. Shared infrastructure: migration `s6_grade_bridge_insight` (`orphaned`, `nextAttemptAt`, `attemptId`,
      `terminalAt`, `academicYear`); api-contract schemas (xAPI batch, grade sync, insight); mock Canvas token, AGS
      and NRPS endpoints with fault injection; an injectable clock and `runOnce` seams. The 30-learner insight
      fixture with hand-calculated values moved to step 4, with the aggregators it checks
  - [x] Migration `s6_grade_bridge_insight`: also `resultAt` (D-115), `InsightSnapshot.contentVersion` (D-107) and
        the platform-scoped context checks (D-103), proved by `s6Schema.int.test.ts`; DATA-INVENTORY rows
  - [x] api-contract schemas: the xAPI batch with D-115's response caps, grade sync, insight cells, and the grade
        bridge's routes (described now; they join `API_ROUTES` when step 3 mounts them)
  - [x] Mock Canvas: token endpoint, AGS line items and scores, NRPS memberships, fault injection, ltijs interop
  - [x] Injectable clock (`jobClock.ts`) and `runOnce(now)` in `LeasedIntervalJob`
- [ ] 3. A — Grade bridge (`LTI-010`, `LTI-011`, `DATA-012`, `LTI-012`, `LTI-013`, `LTI-008`, `H5P-009`): the
      `DATA-012` mapper → `POST /api/h5p/xapi` (auth, View and launch checks, zod, rate limit, 202) → `xapiBridge.js`
      and its wiring → attempt policy → enqueuer → AGS client → worker → status and retry API and UI (portal tab and
      `/app/play`) → label mode → NRPS counter → the `ltiSub` 30-day cleanup
  - **Paused 2026-10-30, work in progress (owner's decision, near the weekly usage limit); resumed 2026-11-04** with a
    verify-and-finish run of six workstreams (ingest, bridge, grades, status UI, Canvas extras, and the integration),
    each built part reviewed by a skeptic who mutated its code to prove the tests catch it. Fixed in review: a racing
    request could make a real result a "replay" (stored IDs are now read before the replay history); a Canvas launch
    without a course made every batch fail with 500 (now 202, nothing stored, D-103 amendment); the bridge's
    same-origin check let `'/\t/host'` through (now path segments only); and the gaps the mutations showed.
  - **Integration (2026-11-04):** the ingestion hands stored rows to the grade enqueuer and the NRPS counter runs
    after each launch (main.ts; `createApp`'s `onXapiStored` and `nrps`; test beds as main.ts, the NRPS counter on
    request); `AGS_LABEL_MODE` reaches the Deep Linking routes; the grade worker and the `sub` cleanup run with the
    cleanup jobs; the three grade-bridge routes joined `API_ROUTES`; an LTI principal carries the year of its key
    (D-107 amendment); ESLint's `LTI-003` storage ban covers the bridge's scripts; the privacy notice says the Canvas
    ID goes 30 days after the sending stops, as the inventory says (D-104); the S5 pattern tests and `PED-H07` treat
    a QuestionSet whose questions keep their own «Prøv igjen» as retry on (D-115 amendment; the book's own retry in
    `uv-module` stays the owner's call, Q20). New end-to-end test `e2e/xapiToCanvas.e2e.test.ts`: a Canvas student's
    right answer in `/app/play` → bridge (Bearer ltik) → stored under the learnerKey → one job → the worker's
    `runOnce(now)` → 100 of 100 for the student's `sub` in the mock Canvas → the teacher's «Poeng til Canvas» shows
    1 sent; a portal author's preview loads no bridge and stores nothing. READMEs (server, web, theme) and the data
    inventory's Redis keys updated.
  - **Security and privacy review (2026-11-04):** no leak of personal data or tokens and no way to read or change
    another person's data was found (forged and replayed batches, prototype keys, size and depth limits, the rate
    limit, grade tampering, the formative labels, the AGS client, the status API's scope, NRPS, logs, the player
    page). Fixed: `AgsAccessTokens` now cancels the unread body of a refused token answer, as `AgsScoreClient` does
    (`[LTI-012]` regression test). Four findings need a decision before any code changes (listed below).
  - **Finish (2026-11-04):** a new advisory, GHSA-mrwp-f3q8-3g9p (`follow-redirects` ≤ 1.16.1, via `axios` in
    h5p-server; published after the S5 gate), failed `check:audit`; the lock file now takes the patch release 1.16.2
    (no override, no exception). Every check then passed (session log, «2026-11-04 · S6 step 3»).
  - **Found in step 4's checks (2026-11-04):** the worker's claim (`gradeJobClaims.ts`) could take every due job
    whatever its limit. As `WHERE "id" IN (… LIMIT n FOR UPDATE SKIP LOCKED)`, PostgreSQL may rescan the subquery
    once per row of a nested-loop semi join (its plan while the table looks empty), and each rescan skips the rows
    the statement has just updated. `gradeSyncFlood.int.test.ts` caught it in the full server run (3 claimed with a
    limit of 1; a prepared generic plan on a copy of the table updated 3 rows for `LIMIT 1`). The claim is now a
    materialized CTE that runs once: with the old query the test failed again in one of two runs after `ANALYZE` of
    the empty table, and with the new one it passed all five. No decision changes (D-104's "claims due jobs
    (`FOR UPDATE SKIP LOCKED`)" still holds).
  - Still open for step 3, so the step stays unticked: the owner's Q20 call (D-115). The step's commit is done
    (abb60a5; the review's hardening came with step 4's commit, 9fb0c02). Not step 3's: `H5PUserData.academicYear` for portal sessions that cross 1 August
    is done in step 5 (D-107's amendment, `learnerStateYear.ts`); CLAUDE.md §2 names `xapiBridge.js` alone (the
    bridge is three scripts, D-102 amendment; the owner's file).
  - [x] xAPI bridge, ingestion, minimal storage (`LTI-010`, `LTI-011`, `DATA-012`): plain JavaScript in the top player
        document, learners only (D-102); contexts as `<platformId>:<contextId>` (D-103)
  - [x] AGS queue and worker, sync status, honest labelling (`LTI-012`, `LTI-013`); NRPS counts (`LTI-008`): our own
        AGS client in a durable worker (D-104), `AGS_LABEL_MODE` `suffix` or `preserve` with Q8 open (D-105)
  - [x] Status and retry API and the «Poeng til Canvas» panel in the portal tab and `/app/play`, always with the
        formative notice (D-106); the `ltiSub` 30-day cleanup runs with the cleanup jobs (D-104)
  - [x] Wiring in `main.ts` and `createApp`, and the end-to-end tests `e2e/xapiToCanvas.e2e.test.ts` and
        `e2e/xapiPortal.e2e.test.ts` in full Chromium (D-065)
  - [x] The grade-sync panel in the accessibility suite (axe, light and forced colours); screenshots in `nn` at 1280
        and 390 px
  - [x] Review: a skeptic with mutation checks per workstream, then the security and privacy review above
  - [x] `uv-module`: the regression test that pins the book's failing «Prøv igjen»
        (`uvModuleBookRetry.browser.int.test.ts`, an upstream pin; D-115's 2026-11-04 amendments); the owner's Q20 call
        on turning the book's retry off (a `PROD-009` `SPEC-DEVIATION` or not) stays open
  - [x] Decisions on the review's findings (each changes D-104, D-106 or D-115 first, CLAUDE.md §1), taken
        2026-11-04: findings 1 and 4 by D-104's queue amendment (one job per placement and learner, the score from the
        stored results at send time, fair claims, a reconcile pass), finding 2 by D-104's line-item URL amendment
        (wired in `main.ts` and `ltiRoutes.ts` with `CANVAS_ORIGINS` and https in production), finding 3 recorded for
        the DPO (`docs/privacy/DPIA-INPUT.md` R1, Q22); D-115's two amendments of the same day. The findings were: **(1, medium)**
        one learner can delay everyone's grades: 120 made-up scored results a minute per activity (`LTI-011`'s
        limit) each become a new job, while the worker sends about 200 a minute; remedies to weigh: cap new jobs per
        placement and learner, settle a group's pending jobs after a send, or claim fairly per group. **(2, low)** the
        worker never checks the launch's line-item URL (https, an origin in `CANVAS_ORIGINS`). **(3, low)** a portal
        owner or co-author sees exact grade-sync counts for a colleague's course (D-106 residual for the DPO).
        **(4, info)** a grade job is lost when its write fails after the statements are stored (already answered
        202); an outbox, or jobs re-derived from stored root results, if passback must be exact
  - [x] The step's commit, with `Refs:` `LTI-010`, `LTI-011`, `DATA-012`, `LTI-012`, `LTI-013`, `LTI-008`,
        `H5P-009` (abb60a5)
- [x] 4. B — Insight (`INS-001`…`INS-010`, `PROD-010`, the `LTI-006` **Innsikt** tab, `PROD-013` by version,
      `MAPPE-003` real source): the suppression core with property tests → a 30-learner insight fixture with
      hand-calculated values (moved from step 2) → aggregators `INS-001`, `INS-002`,
      `INS-003` (`INS-004`, `INS-005` if time) → access and audit → insight API → the web **Innsikt** tabs (charts,
      suppressed cells, shortlist, CSV, findings) → the mappe's real results source; `PROD-014` (COULD) if time
  - **Built 2026-11-04** by four workstreams, each reviewed by a skeptic with mutation checks (insight core, insight
    API, the web **Innsikt** tabs, the mappe's results), then integrated: `createApp` passes the insight services
    (content store, NRPS counts, `MIN_GROUP_SIZE`) to `/api`, and the test beds do the same; `fast-check` 4.10.2 is
    pinned as D-114 says. The core's review found that "the next-smallest cell" let hidden counts be worked out, and
    that `INS-002`'s share gave away `INS-003` cells; the stronger rule is D-106's amendment of 2026-11-04 (a 0 shown,
    `SPEC-DEVIATION`; complements; parts; `INS-003` for the current version only, `SPEC-DEVIATION`), with residuals
    R6–R9 in the DPIA input. The mappe counts only groups of at least *k* per course, version and semester (D-095's
    amendment). New end-to-end test `e2e/insightInCanvas.e2e.test.ts`: six learners of one course (two through the
    real bridge, four through the ingestion route) on the teacher's **Innsikt** tab in `/app/play`, two of another
    course as «< 5», a learner refused, another course's teacher kept to their own course. Not built: `INS-004`
    (deferred by D-115) and `PROD-014` (COULD).
  - [x] Insight views with *k*-suppression (`INS-001`…`INS-003`, `INS-005`…`INS-010`, `PROD-010`): as tabs, per
        context, fixed periods, `INS-006` as D-106 and its amendment of 2026-11-04 apply it; the spaced-retrieval
        suggestion (`PROD-014`, COULD) is not built
  - [x] Results in the portfolio: the real `ActivityResultsSource` with *k*-suppression (D-095 and its amendment)
  - [x] Integration: the insight services in `createApp` and the test beds; `e2e/insightInCanvas.e2e.test.ts` in full
        Chromium (D-065); the **Innsikt** tab in the accessibility suite (`axeInsight.a11y.test.ts`, on routed data so
        every kind of section shows; the real API path is the e2e test's); the Canvas tab lists in
        `appPlayEditor.e2e`, `webPages` and `webChrome` include **Innsikt**; screenshots in `nn` at 1280 and 390 px
        sent to the owner
  - [x] Review: a skeptic with mutation checks per workstream, then a privacy and security review of step 4 and step
        3's hardening (2026-11-04). Fixed: a listed wrong gap answer, which `INS-003`'s public rule says has at least
        *k* learners, could be hidden as a complement and then pin the other hidden counts (*k* = 5, 17 learners:
        right = 1, other = 1). Listed answers are now always shown; per gap, right, «other wrong» and «empty» form one
        additive group (`gapMisconceptions.ts`; a new `[INS-006]` exhaustive test that fails on the old code). Found
        sound: access (404 before 403), audit before the answer, the rate limit, CSV formula guards, sort order, no
        differencing path across versions, contexts, the CSV or the mappe, and the grade hardening
  - [x] Checks, with `docs/TRACEABILITY.md` and the spec site regenerated (session log, «2026-11-04 · S6 step 4»)
  - [x] Decisions on the privacy review's findings (each changes a decision first, CLAUDE.md §1): **(high)** every
        period ends at the request (`insightPeriod.ts`, `end: now`), so two views minutes apart show the cells one
        known learner moved; remedy: end periods at the last Oslo midnight, or publish a new snapshot only after *k*
        new learners (D-106; DPIA R3 and R8 understate it). **(medium)** Canvas Student View makes fake learners (the
        test user maps to learner, and each «Reset Student» is a new `learnerKey`), so *k* − 1 of them expose a real
        learner's answers; remedy: a test-user flag in the launch facts, left out of storage or of insight, the mappe
        and the counts (D-102). **(low–medium)** 7-, 14- and 30-day views opened from 1 to 30 August span the yearly
        key change, so one learner can count twice; remedy: no period before 1 August, or a DPIA residual (D-106,
        D-107). Lower residuals for the DPIA input: unsuppressed differences in `INS-001` and `INS-005`, the minimum
        a multi-gap or multi-answer share sets, chart summaries that say "most common" among shown cells only, and
        the NRPS URL's origin, which is not checked. **Decided and built 2026-11-04/05** (D-106's and D-102's
        amendments, before the code): every period ends at the latest Oslo midnight (a view holds the data up to and
        including yesterday; freshness is Q24) and never crosses 1 August, and the query reads only the view's
        `academicYear`; Canvas's test student is stored flagged (`XapiStatement.testUser`) and left out of insight, the
        mappe and every *k*, while its score still reaches Canvas; the chart summaries say «av dei som kan visast»; the
        roster URL passes D-104's origin rule, and main.ts passes `CANVAS_ORIGINS` to it; the mappe's semester groups
        read each semester's own academic year. Residuals R3, R6, R8 corrected and R10–R14 added in the DPIA input
  - [x] Docs for the review's gap fix: D-106's amendment of 2026-11-04 still puts a gap's listed wrong answers in its
        additive group (spec 05's `INS-006` note may name the gap rule too); `additiveGroupExhaustive.test.ts`'s new
        test joins D-106's *Verified by*. Done in D-106's amendment (the gap rule as built; spec 05's `INS-006` note)
  - [x] The commit (with step 3's), `Refs:` `INS-001`…`INS-003`, `INS-005`…`INS-010`, `PROD-010`, `PROD-013`,
        `LTI-006`, `MAPPE-003` (9fb0c02); the review's decisions and their code come with step 5's commit
- [x] 5. C — Privacy operations (`DATA-003`, `DATA-004`, `DATA-005`, `DATA-007`, `DATA-008`, `DATA-010`, `NFR-006`):
      purge with a dry run → the data-subject CLI → the database roles script → production checks → the request log
      → DPIA input → DATA-INVENTORY rows (with the Redis keys) → the research export, design only (Q6)
  - **Built 2026-11-04/05** by four workstreams (the purge, the data-subject CLI, the roles with the production
    checks and the request log, the privacy documents), each reviewed by one or two skeptics with mutation checks,
    then integrated (2026-11-05). Each decision's amendment came before its code: D-107 (the purge, and the login
    that races it), D-108 (the CLI, signals held until the audit, export only to a file or pipe), D-109 (the roles,
    the views-down step, the TLS and EEA checks, the AWS SDK's own endpoints, the request log). Runbooks in
    `docs/ops/`: [yearly-purge.md](docs/ops/yearly-purge.md), [data-subject-requests.md](docs/ops/data-subject-requests.md)
    and [database-roles.md](docs/ops/database-roles.md).
  - [x] Purge, audit, data-subject requests, DPIA input (`DATA-003`…`DATA-008`, `DATA-010`); log redaction review
        (`NFR-006`). The data-subject tool must delete learner state through the storage directly: Lumi 10.0.4's
        `deleteAllContentUserDataByUser` checks permission for one user and deletes the acting user's data
        (`ContentUserDataManager.js:39-43`). Designs: D-107 (purge on 31 August by a stored academic year), D-108
        (a server CLI for HVL operations), D-109 (database roles, production TLS checks, the request log). Built:
        `src/privacy/purge/` (leased job and `npm run privacy:purge`), `src/privacy/dsr/` (`npm run privacy:dsr`,
        learner state through our storage), `prisma/roles/` with `npm run db:roles`, `src/config/connectionEncryption.ts`
        and `storageResidency.ts`, `src/http/requestLog.ts`; DPIA input complete with residuals R1–R37
        (`docs/privacy/DPIA-INPUT.md`, checked against the developer key by `npm run privacy:dpia-check`); the
        inventory's Redis keys, audit details and analytics view
  - [x] Research export (owner's idea, 2026-10-26; to consider when insight is built): analysis and research scripts
        run beside the system, in Python or R (pandas, Jupyter notebooks), which ALU and Pedagogisk akademi
        researchers use, while everything inside the product stays TypeScript. They never touch the live database:
        the system produces an anonymised export (pseudonyms only, groups under *k* = 5 suppressed, only the fields a
        question needs), built and tested in TypeScript under the privacy rules, with a documented format and an
        example notebook. Research use of student data needs its own legal basis and the DPO's approval (Q6) and
        belongs in the DPIA input (`DATA-005`). In S6: the design only (plan step 5). Done as a design:
        `docs/privacy/research-export.md` (tiers A–C); nothing is built until the DPO and the owner decide (Q25)
  - [x] Integration (2026-11-05): main.ts passes `CANVAS_ORIGINS` to the NRPS roster check (and the test beds do)
        and logs `deployment locations` at start; `PURGE_RUN_DATE` in `env.ts` and `.env.example`; the S3 client
        ignores the AWS SDK's own endpoint settings (D-109's amendment); `AccountResolver` closes the purge race
        (D-107's amendment); `privacy:purge` and `db:roles` scripts; the CSV's period end «Til (ikkje med)»;
        `privacy:dpia-check` (`DATA-005`'s document check, D-113). Proven together: the insight e2e with a play of
        today left out and Canvas's test student not counted; the test student's score sent to the mock Canvas by
        the worker; the operations CLIs through their npm scripts on a database they deploy
        (`operationsClis.int.test.ts`: roles, migrate step, export, the purge's dry and real run as `hvli_app`,
        erasure, the audit); production refusing a clear-text database, Redis or S3 URL at start-up. The **Innsikt**
        tab passes `axeInsight.a11y.test.ts`; screenshots in `nn` at 1280 and 390 px retaken and sent to the owner
  - [x] Privacy and security review of step 5 (2026-11-05, after the integration). Two fixes, each decision's
        amendment first, each with regression tests that fail without it: **(medium)** the mappe read every row up to
        the export, so the mappe less insight's semester view, or two exports on one day, gave today's learners; it now
        reads only rows stored before the latest Oslo midnight, as insight does (D-106's amendment,
        `storedActivityResults.ts`, `storedResultsBeforeToday.int.test.ts`). **(medium–low)** a bucket variable
        holding an access point or Outposts ARN sent files to the ARN's own region, past the EEA check; production
        now takes plain bucket names only and names the variable, never the value (D-109's amendment,
        `bucketNameProblems` in `storageResidency.ts`, nine `[DATA-004]` tests). Found holding: the period rule, the
        test student left out of every count of learners, the purge's year boundaries and re-runs, the data-subject
        CLI's keys, deletes and output, the database roles' grants, the TLS and EEA checks, and the request log
        (route patterns only, also for 404s and bad JSON)
  - [x] `docs/TRACEABILITY.md` and the spec site regenerated; every check, test set, the e2e set and the insight and
        grade-sync accessibility files pass (session log, «2026-11-05 · S6 step 5»)
  - [x] The step-5 review's follow-ups, done in step 6 (the follow-ups workstream, 2026-11-05, each with a test):
        the LTI error handler logs a route label, never `req.path` or serve-static's `err.path` (`ltiErrorLog.ts`);
        `db:roles` refuses a migration URL to another host without an encrypting `sslmode`; `purgeCli.ts` prints
        `purgeFailureLine`, not a raw error message; the documents for the review's two fixes (DPIA R3, R8 and R24,
        the `DATA-004` items of the deployment checklist in `docs/ops/runbook.md` §9, the server README's mappe row,
        the Evaluator Guide's `DATA-004` row, and D-106's *Verified by* naming `storedResultsBeforeToday.int.test.ts`).
        Verified again in the step-6 finish run (session log, «2026-11-05 · S6 step 6»)
  - [x] The commit, `Refs:` `DATA-003`, `DATA-004`, `DATA-005`, `DATA-007`, `DATA-008`, `DATA-010`, `NFR-006`,
        `INS-006`, `INS-008`, `LTI-008`, `DATA-012`, `MAPPE-003` (5064a49)
  - Still open, not blocking the step: the mappe does not read the purge snapshots (a D-095/D-107 amendment for the
    mappe's owner); no job deletes audit rows after 2 years (Q26); the dormant admin branch of
    `UserDataAccessAuditor` that would audit a learner key (the H5P permissions owner); the web privacy notice's
    texts after the DPO's review (DPIA R32). A residual for the DPO: the grade-sync counts are live (no midnight cut),
    not *k*-suppressed and include the test student (DPIA R1, R13; Q22). The step-5 review's three low findings and
    its document gaps were closed in step 6 (the follow-ups workstream: `ltiErrorLog.ts`, the `db:roles` TLS rule,
    `purgeFailureLine`, DPIA R3, R8 and R24, the `DATA-004` checklist, the README and Evaluator Guide rows, D-106's
    file name), and the deployment checklist is section 9 of `docs/ops/runbook.md`
- [ ] 6. D — Operations and security (`NFR-007`, `SEC-004`, `SEC-006`, `NFR-002`, `NFR-001`, `UD-040`, the
      `MAPPE-004` image), designed in D-110: the Dockerfile and compose profile with a smoke test (or written only if
      dockerd will not run here; then CI runs it) → the files origin → ClamAV → runbook, backup and restore scripts
      with a round-trip test → the load harness with a reduced-scale smoke (tool chosen by amendment to D-114) →
      `npm run a11y:report` for the conformance report → the PDF availability probe
  - **Built 2026-11-05** by six workstreams (the image and app stack, the files origin, ClamAV, backups with the
    runbook and the load harness, the conformance report, and the step-5 follow-ups with the library-build fix),
    each verified by a skeptic with mutation checks, then integrated (2026-11-05). Each decision's amendment came
    before its code: D-110 (the files origin; the image, the app stack and its smoke; ClamAV; backups and the runbook;
    the integration), D-114 (the load harness), D-079 (the conformance report and its review), D-045 (pointer),
    D-056 (the old data key stays 31 days). Runbooks: [docker.md](docs/ops/docker.md), [clamav.md](docs/ops/clamav.md),
    [runbook.md](docs/ops/runbook.md) with the deployment checklist (§9)
  - [x] Separate files origin for user files with signed URLs (`SEC-004`, D-045; URLs from S3's `HvlUrlGenerator`):
        the player's files on `files.<host>` (or `FILES_BASE_URL`), served only there by `filesOriginRouter.ts` with
        the sandbox policy and CORS for the app; the editor's files stay on the app origin under grants of their own
        (`SPEC-DEVIATION: D-110`). The `DATA-011` tests count the files origin as first-party
  - [x] ClamAV scanning (`SEC-006`): Lumi's scanner 10.0.4 wrapped to fail closed on both upload paths, its client
        built from our checked settings only; required in production unless explicitly turned off; real-clamd tests in
        CI against a clamav service (D-110)
  - [x] Docker images, load test, runbook (`NFR-001`, `NFR-002`, `NFR-007`); conformance report (`UD-040`):
        `deploy/` (Ubuntu 24.04 and Node 24 by digest, uid 10001, the app stack with its own clamd, the smoke test
        here and in `.github/workflows/docker.yml`); `tools/ops` (backup and restore with a round-trip test);
        `tools/load` (k6 2.3.0, `npm run load:smoke`; the 200-learner run is HVL's); `npm run a11y:report` writes
        `docs/accessibility/WCAG-CONFORMANCE-REPORT.md` (56 criteria, every verdict *Not yet determined* until HVL
        tests); `tsx` is a runtime dependency of `apps/server`
  - [x] Chromium and fonts with æ, ø and å in the production image for the PDF (D-096): full Chromium 141 with
        Playwright's seccomp profile and `CAP_SYS_CHROOT`, the sandbox seen in `/proc`; the server logs at start
        whether the export works (`pdfAvailability.ts`)
  - [x] SECURITY (found while building the bundle): the build of two third-party H5P libraries put values from the
        build machine's environment into JavaScript served to learners. `tools/h5p-libraries` now builds every
        library with a minimal environment (`buildEnv` 3), the bundle refuses secret-named variables, and the leaky
        builds were rebuilt, re-seeded and removed from this machine (DPIA R39). Closed on 2026-11-06 (D-110's
        amendment of that day): no old build was ever committed, pushed in an image, uploaded as a CI artefact or
        sent; the last two old copies were deleted, and no other was found on the machine; the old builds' GitHub, AWS
        and gcloud variables held the cloud session's proxy placeholders, not credentials; the owner deleted the
        codespaces that could have built with the old recipe and had no Codespaces secrets
  - [x] Integration (2026-11-05): `main.ts` runs the PDF probe after listening and waits for it on stop; `tsx` moved
        to `apps/server`'s dependencies; scripts `deploy:check`, `docker:smoke`, `pdf:check`; the app stack has its
        own clamd, and the smoke proves an upload scanned (EICAR refused) and served from the files origin; CI runs
        the real-clamd tests and `a11y:report -- --check`; `.env.example`'s production rules and key rotation; the
        documents (session log, «2026-11-05 · S6 step 6 (integration)»)
  - [x] Security review of step 6 (2026-11-05, after the integration): files origin, grants, SVG and other uploads
        (CVE-2025-7062), the scanner, the image, the app stack, backups and the load harness attacked or read against
        their decisions; no high or medium defect in the code. One low fix with a regression test that fails without
        it: a NUL byte in a granted file path reached PostgreSQL and gave 500 with an error-level log line on demand;
        `signedFileRoutes.ts` now answers 404 before storage for any name `assertSafeObjectName` refuses
        (`[SEC-004]` in `filesOrigin.int.test.ts`). Its other findings: fixed in step 7 (the next item), or under
        «Still open» below
  - [x] The review's other findings, fixed in step 7 (the hardening workstream, D-110's amendment of 2026-11-05, each
        with its test or document; verified again in the step-7 finish run, session log «2026-11-05 · S6 step 7»):
        clamd's `AlertExceedsMax` and `AlertEncrypted` are required in [clamav.md](docs/ops/clamav.md) and runbook §9
        and set in `deploy/compose.app.yml`'s and `ci.yml`'s clamd; the root `docker-compose.yml` publishes on
        127.0.0.1 only, with runbook §8's warning; a name the storage refuses (a NUL byte) is 404 on the cookie route,
        not 500 (`storableFileName.ts`, `[SEC-004]` in `contentFiles.int.test.ts`); `frame-ancestors 'none'` in the
        user-file policy (`ContentFileHeaders.test.ts`, `signedFiles.int.test.ts`); `persist-credentials: false` in
        `ci.yml` and `docker.yml`; runbook §6's encrypted backup volume; the clamscan SNI note in `clamav.md`.
        `upload.file.scanUnavailable` stays 400 by that amendment (a 503 would change the shared error mapping). The
        upstream reports that follow from this step are drafted (step 7, D-112; the two security
        reports are held outside the repository)
  - [x] `docs/TRACEABILITY.md` and the spec site regenerated; every check, every test set, the e2e set, the
        accessibility files for the player, editor, insight and grade sync, and the Docker smoke on the final working
        tree pass (session log, «2026-11-05 · S6 step 6»)
  - [x] The commit, `Refs:` `NFR-001`, `NFR-002`, `NFR-007`, `SEC-004`, `SEC-006`, `UD-040`, `MAPPE-004`, `NFR-006`,
        `DATA-004`, `DATA-003`, `H5P-003` (f361f16)
  - [x] The conformance report's run summary regenerated from the gate's full accessibility run (step 11, part B;
        7189e97)
  - Still open: `docker.yml`'s first run on GitHub (Chromium from Playwright's CDN and its SHA-256, AppArmor, the
    `/proc` check on the runner); HVL's runtime, DNS and clamd (Q5); the 200-learner load test and the restore drill
    on HVL's hardware; the manual accessibility run and the 56 verdicts (`UD-031`); the SHA-256 list of the content
    types kept in the repository (D-110, waits for reproducible builds); narrowing or retiring the
    cookie-authenticated `/h5p/content/…` fallback route on the app origin (a D-110 amendment; passed to the students
    through the [hand-off index](docs/handoff/README.md)); optional: refuse a request whose `Host` and
    `X-Forwarded-Host` disagree about the files host; a security finding about what clamd's two settings do not
    cover, which went to the owner outside the repository with a proposed check of our own in the
    upload path (D-110's hardening amendment, D-112's rule for security reports; the owner confirms it arrived, since
    no written copy was kept with the private drafts)
- [x] 7. E — Carry-overs: the language overlay and `H5P-010`'s texts (drafts for ALU) → problem reporting (the
      Nynorsk tester guide, GitHub issue forms) → upstream drafts → the **students' hand-off index**
      (`docs/handoff/README.md`: what is done, what needs HVL, the live-contract seam `apps/server/live/` and the
      Canvas acceptance checklist)
  - **Built 2026-11-05** by five workstreams (the language overlay, problem reporting, the upstream drafts, the
    hand-off index with the live-contract seam, and the hardening after step 6's security review), each reviewed by
    a skeptic with mutation checks, then integrated (2026-11-05). Each decision's amendment came before its work:
    D-111 (the overlay as built; its review), D-101 (problem reporting and its review; the hand-off index, the seam
    and the checklist, and their review; the integration), D-112 (the drafts as written), D-110 (hardening after
    step 6's review). The students' index: [docs/handoff/README.md](docs/handoff/README.md)
  - [x] Library texts that are English in `nn` and `nb` (S5 probe P1: MultiChoice, QuestionSet, InteractiveBook and
        BranchingScenario buttons and messages; patterns set their own texts, D-084): an HVL language overlay, so
        activities made in the editor are Norwegian too. Decided in D-111: not through Lumi's
        `alterLibraryLanguageFile` hook, which in 10.0.4 drops the editor libraries' `libraryStrings`, but through a
        library-storage wrapper after D-046's, with the texts in `content/` for ALU. **Built:**
        `LanguageOverlayLibraryStorage` over D-046's wrapper in the editor and the player; 91 texts in `nn` and 93 in
        `nb` in [content/h5p-tekstar/](content/h5p-tekstar/README.md) (drafts, `status: draft`), with labels and
        H5P.DragNBar's editor strings («Lim inn»); `content:check` checks them against the installed libraries (a
        changed English text is reported, an unknown field or string refused, no `<`, `>` or straight `"`); the
        start-up hands its texts to the engine (`main.ts`). Tests `[H5P-008]`: unit, integration, every real entry on
        the pinned libraries (`overlayKeepsShippedTexts.test.ts`), a real `nn` player (QuestionSet's «Neste»,
        «Resultat», «Poeng»; MultiChoice's Nynorsk button names) and `nb` editor, English unchanged; probe P1's
        `ENGLISH_IN_NYNORSK` keeps only «Pause»
  - [x] Panopto guidance (`H5P-010`), through the same overlay for `nn` and `nb` (D-111). **Built:** English through
        `alterLibrarySemantics` after D-006's DragQuestion filter (`semantics/videoGuidance.ts`), `nn` and `nb`
        through the overlay (`video-guidance.yaml`, a draft); `content:check` refuses guidance on a field that is not
        a video field (`[H5P-010]` tests)
  - [x] The Canvas side of the studio (D-098): the content bank and "new from a pattern" in the Deep Linking picker,
        and the `LTI-007` duplicate in `/app/play`; passes to the students when S6 does not reach it (D-101).
        **Not reached; passed on** with a design note, [docs/handoff/canvas-studio.md](docs/handoff/canvas-studio.md)
  - [x] LTI Dynamic Registration (`LTI-009`, COULD): the design only; the build passes to the students (D-101).
        **Design note:** [docs/handoff/dynamic-registration.md](docs/handoff/dynamic-registration.md)
  - [x] Lumi's server half (D-081): ask Lumi's maintainers for a release with their unreleased file-security work, or
        review and pin a Lumi commit built from source as D-022 pins the editor (its own decision: CLAUDE.md names
        10.0.4; the full gate), then remove the adapters it makes unnecessary; report our fixes and the D-080 barriers
        upstream to Lumi and H5P. Decided in D-112: Lumi stays at 10.0.4 in S6; the release request, the Lumi issues
        and the H5P barrier reports are drafted in `docs/upstream/` for the owner to file; before 2027-03-27 (D-148) HVL or
        the students choose how the `image-size` exceptions end. **Drafted:** [docs/upstream/](docs/upstream/README.md)
        holds the Lumi release request, two Lumi bugs (`deleteAllContentUserDataByUser`, `alterLibraryLanguageFile`),
        a conditional Core 1.28 and new-Hub backport, eight small Lumi gaps, 15 H5P reports (14 accessibility
        reports, one per library, including InteractiveVideo's untranslatable end-screen summary added at the
        integration, and QuestionSet's retry, Q20), and drafts for clamscan and ltijs; the two security reports
        (one to H5P Group, one to Lumi) are held outside the public repository for the
        owner to send privately (D-112's amendment). Nothing is filed; [lumi-path.md](docs/handoff/lumi-path.md) has
        the three choices before 2027-03-27 (since D-219 two: Lumi released version 11, so the release request
        and the backport draft are not to be filed; since D-219's amendment of 2026-12-23 the upgrade is being
        planned)
  - [x] Problem reporting for the pilot (owner decision 2026-10-24): a short tester guide in Nynorsk in `docs/` and
        GitHub issue templates in `.github/ISSUE_TEMPLATE/` (a fault; an accessibility barrier) asking for the steps,
        what was expected and what happened, device, browser, assistive technology and zoom, the activity type or
        page, a screenshot, and the severity (cannot use, or privacy or security; accessibility barrier; cosmetic),
        with matching labels. Rule: no personal data in an issue (no student names, e-mails or Feide IDs; log lines
        are safe by design, `DATA-009`). The guide describes how a problem is fixed: reproduced in the test set-up, a
        test that fails first, the cause fixed, the area's tests and the gate, a branch and pull request that HVL
        reviews and merges. A problem seen only in HVL's Canvas or Feide needs the error and the server's log lines;
        one seen only on a device or with a screen reader needs a precise description and an HVL re-test; H5P's own
        barriers are repaired at run time or registered and reported (D-080). Manual results stay dated in
        `docs/accessibility/results/`. **Built:** [docs/testing/rapportere-problem.md](docs/testing/rapportere-problem.md)
        (Nynorsk, for testers), `.github/ISSUE_TEMPLATE/feil.yml` and `uu-barriere.yml` with `config.yml` (blank
        issues off), `.github/labels.yml`, [docs/testing/labels-and-triage.md](docs/testing/labels-and-triage.md)
        (maintainers), [SECURITY.md](SECURITY.md); a required no-personal-data confirmation in each form, and the
        reason for using assistive technology never asked for (health data); checks in `tools/issue-forms` (13 tests)
  - [x] The students' hand-off index `docs/handoff/README.md` (D-101). **Built:** the index with a Nynorsk summary,
        eight design notes, the Canvas acceptance checklist and the live-contract seam `apps/server/live/`
        (`npm run test:live`; skipped unless asked, 36 passing against the mocks, and run so in CI)
  - [x] Integration (2026-11-05): `main.ts` hands the start-up's H5P texts to the engine
        (`startupLanguageOverlay.test.ts`); `test:live` and the seam's type check; CI runs the seam against the
        mocks; InteractiveVideo's scored end-screen summary in the English-text register, its upstream draft and the
        conformance report; the hand-off index, root README, Evaluator Guide (commands, limitations 2, 5, 20, 22),
        GLOSSARY, spec 01 (module map, `H5P-008` and `H5P-010` built), the server README and the ALU review packet
        (§9a) updated (session log, «2026-11-05 · S6 step 7 (integration)»)
  - [x] `docs/TRACEABILITY.md` and the spec site regenerated (new `[H5P-008]`, `[H5P-010]` and `tools/issue-forms`
        tests, new source files, the DECISIONS amendments); every check, every test set (the server's in full, the
        overlay's real `nn` player and `nb` editor tests included), the e2e set, the seam (skipped, and against the
        mocks), the accessibility files for the player, editor, insight, grade sync and the register, the real-clamd
        tests against a clamd with both alerts on, and the Docker smoke on the final working tree pass (session log,
        «2026-11-05 · S6 step 7»)
  - [x] The commit, `Refs:` `H5P-008`, `H5P-010`, `SEC-004`, `SEC-006`, `NFR-004`, `NFR-003`, `DATA-010`,
        `DATA-009`, `UD-031`, `UD-040`, `PROD-002`, `LTI-012`, `LTI-008` (5b438a8)
  - Passes to the students through the [hand-off index](docs/handoff/README.md) §3, each item with its design note:
    the seam's first run against ALU's test Canvas and real Feide with the Canvas acceptance checklist
    ([canvas-acceptance.md](docs/handoff/canvas-acceptance.md)); the Canvas side of the studio; `LTI-009`;
    `INS-004`; insight's freshness (Q24); the research export (Q25, after the DPO); the simplification check if S6
    does not reach it; the Lumi path before 2027-03-27; triage and fixes of the pilot's issues; the overlay's
    remaining English in `nn` and `nb` (editor labels, `H5PEditor.*` strings, less common sub-content) and keeping
    its entries current; the upstream links once the owner has filed the drafts; and, among the smaller items,
    narrowing or retiring the cookie-authenticated `/h5p/content/…` route (D-110)
  - Still open, not blocking the step: the owner's tasks before the pilot (create the labels with the `gh` loop in
    `labels-and-triage.md`; HVL's security contact in `SECURITY.md`; private vulnerability reporting; the pilot's
    contact person for testers; the two GitHub claims marked *(verify)* in `labels-and-triage.md`; filing the
    drafts in `docs/upstream/` and sending the two security reports privately); the language advisers' and ALU's
    review of `content/h5p-tekstar/` (Q2, Q17; ALU review packet §9a); the CI step that runs the seam against the
    mocks has not yet run on GitHub; a library with neither `nn.json` nor `nb.json` gets no `nn` in the editor's
    language list even with overlay entries (none today); H5P.Question shows «Send inn» only when the content's data
    sets `isScoringEnabled` or `isReportingEnabled`, which Core 1.28 never sets from `reportingIsEnabled`, so learners
    see «Sjekk» (for D-115's owner, information only)
- [x] 8. Integration: the accessibility suite for every new view; e2e journeys (J1 split if the Canvas studio is not
      reached, xAPI → AGS, insight, purge and data-subject requests); screenshots in `nn` at 1280 and 390 px sent to
      the owner as the views appear (CLAUDE.md §4)
  - [x] **The accessibility suite covers every S6 view** (`UD-030`, `UD-031`, `UD-040`, `INS-008`). «Poeng til
        Canvas» and «Innsikt», on the portal and on `/app/play`, are catalogue views (`a11y/support/dataTabViews.ts`),
        so every suite that walks the views covers them: reflow at 320 × 640 and 640 × 320, reduced motion, the focus
        walk, target size, text spacing and 200 % zoom, page language and first-party requests. Innsikt's scans assert
        the «< 5» cells with their hidden reason and both period notes, and its printed shortlist is scanned. J3 runs
        by keyboard alone (`keyboardJourneys`). The Deep Linking picker's no-score note is scanned in both colour modes
        and tied to its input by `aria-describedby`. A MultiChoice and a QuestionSet made in Nynorsk with the language
        overlay are scanned in the player and the editor. One violation was found and fixed: with the 1.4.12
        text-spacing styles, the chart's row label «Ingen av alternativa» was cut off (`truncate` in `BarChart.tsx`,
        `UD-002`); labels now wrap. Full suite before: 18 files, 509 tests. After: 18 files, 558 tests, 0 failed,
        173 axe scans, and the only blocking findings are the 26 upstream ones recorded under D-080. That run is
        recorded in `docs/accessibility/automated-run.json` and the report regenerated from it (a run on 5b438a8 with
        uncommitted changes, as the report says; the gate's run replaces it in step 11). Screenshots of Innsikt in
        `nn` at 1280 and 390 px went to the owner; none are committed
  - [x] **The journeys of spec 00 §3, end to end** in full Chromium with third-party cookies blocked (D-065). Six new
        files: `journeyPlaceInCanvas` (J1's Canvas half: `assignment_selection` with `custom.feide_login`, a graded
        link labelled formative, a student's 100/100 in the gradebook, the teacher's four tabs), `journeyPhoneResume`
        (J2 on a 320 px phone: «Feil:» with the teacher's explanation, then resuming the next evening in a new
        browser), `journeySeminarInsight` (J3 in the portal: a class of 13, «< 5», the shortlist on the big screen),
        `journeyPortfolio` (J4: tagging, then the Markdown export with k-suppressed counts), `journeyGovernance` (J5
        step 1: ALU's content edit through `content:check`) and `learnerDataRights` (the data-subject export and
        erase, and the purge, through their CLIs on a fresh database). J1's «Create new» from a pattern in Canvas
        passes to the students (D-101's amendment of 2026-11-05, `SPEC-DEVIATION` in the test); J5 step 2 is covered
        by the HTTP tests and the runbook's new procedure «A new content-type version». `npm run test:e2e`: 22 files,
        33 tests, passed three times (before: 16 files, 27 tests)
  - Still open, not blocking the step: J1's Interactive Video skeleton in the editor, a pasted Panopto link and the
    V-VID-CAPTIONS error in Sjekk og publiser are in no e2e test (browser integration and unit tests only);
    `NFR-001`'s "under 3 s" is not timed in e2e and there is no Lighthouse CI (the load smoke only); J3's printout is
    covered by a component test only; QuestionSet's tab panels point `aria-labelledby` at progress dots it does not
    render (axe "needs review", upstream; for the manual protocol or the register, D-080, D-112); the web app has no
    favicon (a 404 in the browser console)
- [x] 9. Docs: READMEs, GLOSSARY, the Evaluator Guide (S6 row, limitations), PROGRESS
  - [x] The Evaluator Guide's S6 gate row, in S5's manner (D-113): every S1–S5 command and per-ID run; S6's filters
        and each S6 ID alone; `NFR-003` and `UD-031` in the accessibility suite; the live seam, real clamd and the load
        smoke; `--done-through=S6`; the Docker smoke and docker.yml; the recorded accessibility run and the DPIA check;
        the document checks as *verified by document review, not by HVL until HVL acts*; the running server. Its §3
        `test:e2e` and `test:a11y` rows name every e2e file and the S6 views. Limitations 7, 9 and 19 are corrected,
        and 23 (what cannot be verified here) and 24 (gaps in insight and grade passback) are new. Also updated: the
        root README's status; the server, web and api-contract READMEs' module maps (every S6 source file named);
        12 GLOSSARY rows for S6 UI terms; and, in the finish run, the web README's stale «the Canvas side of the
        studio is S6» line, its S6 status, the e2e config's header and the conformance report's view descriptions
        (the two S6 tabs, J3 by keyboard)
  - Still open: the server README's purpose and status sections stop at S4 (its module map is current); D-113 names
    Q2–Q8, Q13, Q15, Q17 and Q18–Q21 while the S6 row also lists Q22–Q30 and per-ID runs for `SEC-004` and
    `H5P-008` (an amendment if the owner wants D-113 to match exactly)
- [x] 10. Review and verification: an independent review with a skeptic per finding, two verification passes
  - [x] Five independent reviewers, one lens each (correctness, security, privacy, accessibility and UI, docs
        against code), read `git diff 47e235e`; a skeptic tried to refute each finding; one fixer per lens wrote a
        regression test that fails without its fix; then an adversarial re-check per lens re-ran each test with the
        fix reverted, restored the file byte for byte, and fixed what was still wrong; this finish run's checks are
        the last pass. **20 findings: 18 confirmed, 2 refuted, 18 fixed.** Per lens (found / confirmed / refuted /
        fixed): correctness 1/1/0/1, security 1/1/0/1, privacy 2/1/1/1, accessibility and UI 7/7/0/7, docs 9/8/1/8.
        - Correctness, `GRADES-RETRY-STALE-NOW`: a retry's delay and the 24-hour limit counted from the worker tick's
          start, not from Canvas's answer; now from the answer, as D-104 already says (`gradeSyncRun.ts`)
        - Security, `SEC-S6-01`: the insight GETs that write `insight.view` and `insight.export` to the audit could
          be forged by a cross-site navigation; the re-check found a second path (an author's absolute image URL to
          our own origin, fetched as a same-origin subresource) and the rule became a fetch-metadata allow-list
          (D-106's amendment, `insightRoutes.ts`)
        - Privacy, `PRIV-2`: DPIA O4 said staff are never captured, but an employee enrolled as a Canvas student is a
          learner; new residual R40 for the DPO, and the re-check corrected two wording errors in it. `PRIV-1`
          refuted (a FreeTextQuestion answer never reaches `response`)
        - Accessibility and UI, `A11Y-S6-1`…`7`: focus after «Opne Sjekk og publiser»; questions without top-level
          text named by their place, and SingleChoiceSet's and ImageHotspotQuestion's text read where the library
          keeps it; `lang` on the activity's own texts; a repeated refusal announced again; «portalen» in running
          text; the English singular of the shortlist count; each retry button named by its placement
        - Docs, `DOC-S6-01`…`06`, `08`, `09`: D-101's amendment for J1's split and J5's coverage; spec 02 §8 and the
          picker's `SPEC-DEVIATION`; R1–R40 everywhere, with a check in `privacy:dpia-check`; the Evaluator Guide's
          e2e and accessibility rows; the conformance report links e2e files under `npm run test:e2e`; J3's «62 %»
          claim; PROGRESS's commit ticks; limitation 19. `DOC-S6-07` refuted
  - Still open, not blocking the step: a browser that sends no fetch metadata (Safari before 16.4) is still served
    by the insight GETs (only a CSRF token on them would close it, which changes D-057) *(closed 2026-11-26 by the
    own-page header, D-146)*; authors can put an absolute
    URL to our own origin in an H5P media path, so refusing such paths at save time deserves its own look (other
    GETs with side effects); R40's option «only ungraded activities in staff courses» is partial, and `/personvern`
    waits for the DPO (R32, R40); sentences the Innsikt tab builds around an authored text (chart summaries,
    captions, shortlist lines, announcements) carry no `lang` on the quoted part; `axeInsight.a11y` and
    `journeySeminarInsight.e2e` build their one-question texts from `insight.shortlist.added` and `count`, not the
    new `addedOne` and `countOne` (the same in `nn` today); H5P.SingleChoiceSet's `answered` statements carry no
    `subContentId`, so its items may get no data (for the insight owner); the grade regression test pins
    `nextAttemptAt`, not `terminalAt`; the runbook's «A new content-type version» has not run on a real staging host;
    J3 in spec 00 says «62 %» while the tab writes the count (a D-106 amendment if HVL wants the share)
  - [ ] Light simplification check before the pilot (owner decisions 2026-10-24 and 2026-10-25), as in S4+ (two
        independent skeptics per proposal, no behaviour change, every test kept, the full gate after), with one more
        lens: does the code read as if a careful human wrote it? Signs of machine-written code to look for: comments
        that restate the code, checks repeated where one layer already guarantees them, generic or overlong names,
        boilerplate copied across files, abstractions with one user, and idioms that differ from file to file because
        different agents wrote them. The reviewers must tell "unfamiliar but correct" from "needlessly odd": code that
        is unusual because it is right (a security check, an H5P workaround, a timing guard) stays, and gets a short
        WHY comment a human maintainer can follow, rather than being made ordinary and wrong. An HVL developer reads a
        sample afterwards and has the last word. If time allows; otherwise carried to the pilot list. **Not run in
        steps 8–10**, so carried to the pilot list: the hand-off index §3 already names it
- [x] 11. Gate (the full form, in parts of under 2 hours; D-113), its output in the session log, push, the restart
      task off. A pull request only when the owner asks
  - [x] Gate: as in the Evaluator Guide §5, S6, in ten parts (A–J), 144 steps; three failed on their first run and
        were fixed (f5fa12b, 92ca2c5, 5a5b8c3), then part A ran again in full on the final commit 5a5b8c3 (session
        log, «2026-11-06 · S6 gate»)
  - [x] The hourly restart task switched off (2026-11-06)
  - [x] GitHub CI on the S6 commits, `docker.yml` included: in pull request #18, on `8d4eaf0`, the Session gate passed
        (run 42170423046, 2026-11-06 06:45:23 UTC) and `docker.yml` passed (run 42170423045)
  - CI's traceability step raised to S6 (3eeea8d), and the CLI test helper fixed for CI's missing `apps/server/.env`
    (8d4eaf0, after CI run 42166052880 failed on it); session log «2026-11-06 · PR #18 and the assurance pack's method»

---

## Open questions and blockers

| # | Question | Owner | Blocks |
|---|---|---|---|
| Q1 | ~~Confirm the licence GPL-3.0-or-later (D-015)~~ Resolved 2026-10-16: `LICENSE` added | — | — |
| Q2 | Confirm or replace the derived reference inputs 1–6, and supply the originals (logo files, ALU model document, mappe guidance) (`docs/reference/README.md`). From S6 also HVL's language advisers' review of the Nynorsk and Bokmål texts for the H5P content types and the Panopto guidance in `content/h5p-tekstar/` (D-111; ALU review packet §9a) | HVL / ALU / TeCopp | S2–S5 as listed |
| Q7 | Allow `hub-api.h5p.org` (and ideally `www.hvl.no`, `auth.dataporten.no`, `docs.feide.no`, `*.instructure.com`) in the environment's network settings, or run `tools/seed/fetch-seed-packages.sh` elsewhere | Repository owner | S2 |
| Q8 | Decide whether "(formativ)" may appear in Canvas assignment names (`LTI-013`) | HVL / ALU | S6 |
| Q9 | ~~`SEC-003` refuses a package whose library has a different patch version. Most `.h5p` files exported elsewhere differ in patch version. May an *older* patch be accepted for a content-only import? S2 follows the spec strictly~~ Resolved 2026-12-03 by the owner, who leads ALU (D-195): yes, and a newer patch too. A package is taken in when its libraries have our major and minor version; only the content is installed, as before, and it is fitted to the installed version | — | — |
| Q10 | Confirm that the ten seed packages may be committed to the repository (D-042 size rule; H5P libraries are mostly MIT) | Repository owner | S2 |
| Q12 | Student authors (`AUTHOR_COURSE_GROUPS`) may share only `private` until a course visibility exists, and Feide users without a Feide ID cannot log in (D-059, D-054) | HVL / ALU | Pilot |
| Q13 | Confirm `"hvl_placement": "<placement>"` in each placement's `custom_fields` (now in `docs/reference/canvas-lti13-developer-key.json`), so the graded placement is recognised (D-061) | TeCopp | S3 pilot |
| Q14 | Confirm S4's publish flow (D-074), which replaced "no publishing before S4": an author publishes from **Sjekk og publiser**, an error needs a reason, which is asked for again after 14 days; the status changes only through publish and unpublish, and the sharing API changes only who can find an activity (D-066) | HVL / ALU | Pilot |
| Q15 | Learner LTI launches are not written to the authentication audit (D-064) | HVL DPO | S6 |
| Q3 | Feide Customer Portal registration and redirect URIs | HVL IT | S3 |
| Q4 | Paste `docs/reference/canvas-lti13-developer-key.json` into HVL's test Canvas; report client ID, deployment ID, which instance TeCopp uses (test/beta/production), and whether `feide_login` arrives under `privacy_level` anonymous and equals the Feide ID; only then set `"feideLinking": true` for that platform in `LTI_PLATFORMS` (AUTH-005, D-063) | TeCopp | S3 |
| Q16 | ~~The repository has no `main` branch, and CI (`.github/workflows/ci.yml`) runs only on pushes to `main` and on pull requests, so GitHub has never run the gate: every session's gate ran locally only. Create `main` from `ccr-07f63266-6cere5` or open a pull request, and decide what to do with the open Dependabot update branches (pins stay exact). **Required before the pilot (owner, 2026-10-24).**~~ Resolved 2026-10-30 (D-101): GitHub CI runs on `main` and on pull requests. `main` is protected by a ruleset that requires a pull request and CI's «Session gate» check; that check passed on pull request #8 (run 41066236672, on `72e5516`), which was then merged (`47e235e`); Dependabot opens one grouped monthly pull request per ecosystem (S5 start). The push run on the merge (run 41075981429) was red: its end-to-end step failed in `appPlayEditor.e2e`, which pressed «Lagre» before the editor could save, a real slow-device fault. It is fixed in S6 step 0; GitHub's confirmation comes with that step's push | — | — |
| Q5 | Hosting: HVL on-premises or Sikt, both in the EEA (`DATA-004`). The container runtime must allow Playwright's seccomp profile and `CAP_SYS_CHROOT` for the PDF export's sandbox (OpenShift's `restricted-v2` allows neither), a DNS name and certificate for the files host (`files.<host>`, or a separate registrable domain), and a clamd with daily signatures (D-110's step-6 amendments) | HVL IT | S6 |
| Q6 | Data protection officer confirms the legal basis and reviews DPIA input (`DATA-005`). **Input complete 2026-11-05:** `docs/privacy/DPIA-INPUT.md` (purposes, operations, data flows with a diagram, the Canvas key's `privacy_level` and custom fields, recipients, retention, rights, security measures, residuals R1–R46, and the DPO's questions in its §13). A short way in for a first meeting: `docs/privacy/dpo-first-meeting.md` | HVL DPO | S6, pilot |
| Q17 | Review the studio's drafts: phase labels and texts, the guide and its references, the nine patterns, the mappe template, criteria and limits, and the content bank's consent text (with HVL's lawyers); pilot teachers try the patterns; from S6 also the H5P texts and the video guidance in `content/h5p-tekstar/` (§9a, D-111); from step 78 the advice on the help page (§9b, D-198). Packet: `docs/reference/alu-review-s5.md` (D-100). **Required before the pilot.** | ALU, Pedagogisk akademi, HVL legal | The pilot |
| Q18 | Should InteractiveBook and InteractiveVideo send a score to Canvas? H5P sends none unless asked. Default until answered (D-115): InteractiveBook does, through H5P's own «Send inn rapport» on the summary page (`reportingIsEnabled`, set for learners only, so an author's preview never offers it; the library then says «Svara dine er sende inn til vurdering», which the language overlay can reword, D-111); an InteractiveVideo only when its author adds a submit screen, so the `fa-video` pattern sends none | ALU / owner | The pilot |
| Q19 | Every ending of the `uv-case` pattern scores 10 of 10, as the pattern intends, so Canvas gets 100 for any completed case. Keep that as a completion mark (the default, D-115), score the choices (a pattern change ALU reviews), or give `uv-case` no Canvas score? | ALU | The pilot |
| Q20 | In `uv-module`, a chapter check's «Prøv igjen» fails (QuestionSet 1.21, upstream, when a page holds several sets). Default (D-115): the pattern hides that button and keeps each question's own «Prøv igjen». Is retrying a whole chapter check needed? Then a run-time repair of QuestionSet needs its own decision. **Default applied (2026-10-30, S6 step 3):** the three chapter checks in `uv-module`'s skeleton store `endGame.showRetryButton: false`, and each question keeps its own «Prøv igjen» until its check is finished; pending ALU's review of the patterns (Q17). **Found 2026-11-04:** the book's own «Prøv igjen» fails the same way (its reset throws in the first chapter check), so a finished chapter check cannot be retried at all; D-115 then turns the book's retry off too, once the regression test pins it, which `PED-H07` and `PROD-009` must allow (D-115's 2026-11-04 amendment). **Pinned 2026-11-04:** `uvModuleBookRetry.browser.int.test.ts` (an upstream pin) finishes the first chapter check and presses the book's «Prøv igjen» on its summary page: one `TypeError` (reading `classList`, from QuestionSet's reset), the book stays on its summary page, and the check keeps its results (D-115's amendment of the same day). **2026-12-02:** the book's button is named «Start på nytt» since D-193 (H5P's «Restart»; «Prøv igjen» was the draft's wrong word for it), and the pin presses that name; the fault is as before. **Open for the owner:** turn the book's retry off in the pattern (`behaviour.enableRetry: false`, a `PROD-009` `SPEC-DEVIATION`), or keep it on with the fault for the pilot; until then it stays on | ALU, owner | The pilot |
| Q21 | Confirm that container builds here may use the bridge network's direct egress, outside the agent proxy, for apt, npm and Prisma's engines only, and never for GitHub repository content (D-110, probe P3); S6 proceeds on that rule | Repository owner | — |
| Q22 | For the DPIA (`DATA-005`, D-106 residual): the grade-sync status counts (sent, pending, failed, orphaned; since D-104's amendment of 2026-11-04 one per learner and placement) are not *k*-suppressed (spec 05 §3). In `/app/play` a Canvas author sees only the launch's course; on the activity page the activity's owner and co-authors see the counts of every course it is placed in, also a colleague's course that placed it from the bank or copied it, where they are not teachers and Canvas's gradebook would not show them anything. A count there can be about one learner. Keep (the counts carry no learner, score or name), suppress below *k* for courses the viewer does not teach, or show a portal owner only the courses they launched as a teacher (`docs/privacy/DPIA-INPUT.md`) | HVL DPO, owner | The pilot |
| Q23 | A statement names no Canvas link (`DATA-012`), so since D-104's amendment of 2026-11-04 a learner's score in a graded link counts their plays of the same activity in the same course through any other link too, an ungraded practice link included, whose newer results also reopen the graded job. Keep it, or store the resource link with each statement (a `DATA-012` change) so that each link counts its own plays? | Owner | The pilot |
| Q24 | Insight's freshness (D-106's amendment of 2026-11-04, the step-4 privacy review): every period now ends at the latest midnight in Oslo, so the **Innsikt** tab shows the data up to and including yesterday («Tal til og med i går») and two views on the same day are always the same; a teacher who wants to see what students did before a seminar the same morning sees it the next day. Views on two consecutive days still differ by one day's learners. Keep the daily view (the default), or show a new view only once *k* or more new learners have played since the last one, which closes the day-by-day difference too but can leave a small course without new numbers for days? | Owner, ALU | The pilot |
| Q25 | Research export (the owner's idea of 2026-10-26, S6 step 5): researchers at ALU and Pedagogisk akademi would get *k*-suppressed packages (tiers A and B), or re-keyed event rows for one approved question (tier C), built and tested in TypeScript and analysed in Python or R (`docs/privacy/research-export.md`, design only). Research is a purpose of its own: the DPO decides the legal basis and whether tiers A and B are anonymous, and each export order needs the DPO's approval. Until then nothing is built, and giving a researcher the `hvli_analytics` role counts as research use too. Then the owner decides whether to build it (a decision and a requirement first) | HVL DPO, owner, ALU / Pedagogisk akademi | Any research use of learning data |
| Q26 | ~~Audit records are kept 2 years (`DATA-007`), but nothing deletes them yet, and the app's database role may not (D-109's amendment of 2026-11-04). Decide how: a deletion job with its own role and grant (an amendment to D-109), or an operations step in a runbook (DPIA input R27)~~ Resolved 2026-11-29 by the owner (D-157): one database function with the 2-year limit fixed, which the app may run, called by an hourly job; nothing new for HVL IT | — | — |
| Q27 | Staff who leave HVL keep their account, display name, activities and co-authorships; nothing deletes a staff account, and staff members' own data-subject requests are handled by hand (D-108). Decide a routine, for example from HVL's leaver list, and who handles the activities they own (DPIA input R22, R28). Since steps 63 and 64 an admin can hand a leaver's activities to a colleague on `/admin`, or archive them (D-181, D-182, R45); the routine decides who does it and when | HVL DPO, HVL IT | The pilot |
| Q28 | A learner may object to the processing (GDPR Art. 21, since the basis is Art. 6(1)(e)), but there is no way to stop capturing one person's statements while they use activities. Accept a manual routine (an erasure after the objection, repeated as needed), or ask for an opt-out feature (its own decision; it would store who objected) (DPIA input R34) | HVL DPO, owner | The pilot |
| Q29 | Who may log in to the portal? The recommended Feide registration leaves «Restrict login to selected organizations» off (`docs/reference/feide-values.md`), so anyone with Feide, also from schools (pupils, possibly children), can log in as a learner and play activities shared with «anyone with Feide» (spec 02's role table, D-059), and their play is stored and counted. Restrict Feide's «Restrict login to selected organizations» to HVL (and named partners), or keep it open with the DPO's basis for those users and a line in `/personvern` (DPIA input R37) | Owner, HVL IT, HVL DPO | The pilot |
| Q30 | Students as insight readers: insight and the grade-sync counts go to anyone with the author role in a context, so a Canvas TA, who at HVL can be a student assistant, sees a course's *k*-suppressed aggregates, and a student author (D-059) sees them for every course their activity is placed in. Accept with HVL's confidentiality terms for student assistants, or show insight only to staff by Feide affiliation and to Canvas instructors but not TAs (an `INS-007` change; DPIA input R36) | HVL DPO, owner | The pilot |
| Q31 | Name a system owner (*systemeigar*) and a maintainer (*forvaltar*) at HVL for HVL Interaktiv. Neither is named anywhere, and the IT assurance pack asks for them (D-116; `docs/assurance/README.md`, «Who is accountable»; ROS-19 in `docs/assurance/ros-analyse.md`): the system owner, and who owns the test install and its tester list, before stage 1; the maintainer, who rebuilds and redeploys the image with fixes and runs the key rotations, the yearly purge and the backups (`docs/ops/runbook.md` §2, §4–§7), before stage 2 at the latest. Until then the repository owner makes the product decisions; the bachelor students' project (D-101) does not replace either role | Owner, HVL IT / ALU | Stage 1 of the IT assurance pack (`docs/assurance/test-environment.md`) |
| Q32 | May a Feide ID (`eduPersonPrincipalName`) hold letters outside a–z, digits and `.`, `-`, `_` before the `@`, for example æ, ø or å? The server keeps such a letter as written and folds only `A`–`Z` (D-142); if Feide never issues one, the Feide ID pattern can refuse it | HVL IT, Sikt | Nothing; a stricter Feide ID pattern |
| Q33 | Where is the production image built, and is it signed there? No workflow publishes, signs or attests an image: `docker.yml` builds it only to test it. Decide the place (HVL's own pipeline or registry), whether the image is signed and carries a statement of the commit it was built from, and who checks both at deployment (threat model T-92, ROS-21; D-145) | HVL IT | Nothing in the code; the production deployment |
| Q34 | A secret scan of the repository. The owner switched on GitHub's secret scanning and push protection on 2026-11-27, with private vulnerability reporting, Dependabot alerts and code scanning (CodeQL, default setup; D-150) (the repository's Advanced Security settings; no check holds them); CI runs no scanner of its own (D-145). Open: name the scan HVL IT uses once the code lives with HVL | HVL IT | Nothing |
| Q35 | HVL's profile (profil@hvl.no): may the large page headings be set in Georgia, as step 65 does (D-183, a deviation from D-018)? May the dark mode use the derived shades of D-176, the light rose `#F5B5C0` for wrong answers among them? May Sjøgrønn, Blågrå lys and Oransje decorate the Mørk blå 2 welcome band? Does HVL hold web licences for NB Akademie Std and Lyon Text (D-018)? The owner sends the questions; a no to Georgia is one token back to Arial | HVL (profil), ALU | Nothing; the pilot's look |
| Q36 | The software factory (D-185, `docs/ops/software-factory.md`): a short risk review with HVL IT of the threats and answers in its §4; who at HVL receives the weekly report; the dates of the operations calendar (runbook §4.1: certificates, the Feide client secret, the Canvas key) once HVL deploys; and, when a second person maintains the code, one approving review and review from code owners in `main`'s ruleset | HVL IT, owner | Nothing; the factory's weekly run |
| Q37 | HVL's network cuts the connection to GitHub Codespaces: on 2026-12-02 a codespace's editor (`*.github.dev`) answered «ERR_CONNECTION_RESET» there and opened on mobile data. Allow `github.dev`, `*.github.dev` and `*.app.github.dev`, or say which network staff and the bachelor students should use for the preview (`.devcontainer/README.md`) | HVL IT | Nothing in the code; trying the preview from HVL's network |
| Q38 | One word for one thing in the H5P texts (`content/h5p-tekstar`, D-193). The drafts use two or three for these; which should it be? A slide: «side», «lysbilete» or «skjermbilete»; the last page of a set: «innsendingsside» or «innsendingsbilete»; «assisterande teknologi», «hjelpemiddel» or «hjelpemiddelteknologi»; «utgjevar» or «utgivar»; «Riktig», «Rett» or «korrekt»; a field's «etikett», «namn» or «merkelapp»; «Skriv inn mål» or «Konkretiser»; «Erstatt» or «Byt ut»; «Avslutt fullskjerm» or «Gå ut av fullskjerm»; «haka av» or «kryssa av»; «Kolonne» for both Column and a row's column, beside «Side» in Interactive Book; how to say «screen reader» and «mute»; and whether the half-English help text of Question Set's text editor should be translated (its `:tip` and `:feedback` marks must stay) | ALU and HVL's language advisers, with Q2 and Q17 | Nothing in the code; the drafts stay drafts until they are read |
| Q39 | HVL's Panopto address (for example `hvl.cloud.panopto.eu`; the owner, 2026-12-02: HVL uses Panopto, and YouTube may not be used in teaching). Until it is set on the server (`EXTERNAL_MEDIA_ORIGINS`, and `CAPTIONED_MEDIA_ORIGINS` if every video there is captioned), no Panopto video plays, and the publish check names each one (`V-VID-SOURCE`, D-196). Also needed: one real Panopto link to try an Interactive Video with, and whether a Panopto video can be shared so that it plays without the student signing in to Panopto inside the frame | The owner, HVL IT | Panopto in Interactive Video |
| Q40 | The names of the menus in HVL's Canvas for the help page's click-by-click steps (step 78): two screenshots are enough, of «add an item to a module» with the external tool, and of an assignment with «external tool» as its submission type. Until then the help page describes the path in general words | The owner | Nothing in the code; the help page's wording |

## Risk register

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-01 | Lumi h5p-server 10.0.4 does not work with Core 1.28 libraries. **Settled 2026-10-23 (D-047):** with the F1–F3 workarounds (spec 01 §1) the ten real content types install, save and play under Core 1.28; only spike step 3, the Hub registration, waits for Q7 (see R-04) | Low | Medium | No fallback to 1.27; `realTypes.browser.int.test.ts` runs the ten types again after every library update (D-078); `npm run hub:check` once the Hub is reachable; `patch-package` only with a decision |
| R-07 | No H5P editor 1.28 release tag exists | Certain | Medium | Pinned, reviewed commit (D-022); revisit when a tag appears |
| R-02 | ltijs 7 is a recent rewrite with possible early bugs | Medium | Medium | Keep it behind `LtiProviderFactory`; contract tests; pin the exact version |
| R-03 | Canvas or Feide endpoint values differ from the spec | Medium | Medium | *(verify)* markers; reference items 4 and 5; integration tests against mocks first |
| R-04 | Hub registration at `hub-api.h5p.org/v1/sites` fails (HTTP 405 reports in 2026) | Medium | Low | Runtime does not depend on the Hub; offline seeding (`H5P-003`) |
| R-05 | A session runs out of usage quota mid-milestone | Medium | Low | One milestone per session; commit early; update this file before stopping |
| R-06 | Upstream H5P accessibility barriers | High | Medium | Theme fixes where possible; report upstream; document in `UD-040` |
| R-08 | `image-size` (via h5p-server) has two unfixed DoS advisories; accepted until 2027-03-27 (D-030, renewed by D-148) | Low | Medium | Only reachable through authenticated uploads; `SEC-002` sniffing in S2; `check:audit` fails at expiry |
| R-09 | The service runs Lumi's `h5p-server` 10.0.4 (2025-03-08) while Lumi has released version 11 (December 2026, with new releases since). Version 11 does not remove CVE-2025-7062, and it needs changes in our cache and H5P texts before it can be taken (D-219); the Redis client it asks for is in place (D-221) | High | Medium | Our own file security (D-003) and adapters in our code; the owner chose the upgrade on 2026-12-23, and it is taken as steps with the full gate (D-219's amendment), of which three are made (the Redis client, D-221; the service's own lock around a library install, D-222; and the virus-scanner client and the emptying of a piece that names no content type, D-223); what must be done before 2027-03-27 is in `docs/handoff/lumi-path.md` |
| R-10 | The image is built on Ubuntu 24.04, whose security support ends in 2029; Dependabot proposes no other Ubuntu version; the pinned Playwright lists Ubuntu up to 26.04 since D-149 (D-148) | Low | Medium | Fresh digests of 24.04 come monthly; the move to Ubuntu 26.04 is a step of its own (the image's packages and the smoke test go with it); look at it again by 2028-04-30 at the latest |
| R-11 | **Settled 2026-12-23 (D-220):** `cross-spawn` 7.1.2 is taken and the three exceptions are deleted. Before that: `cross-spawn` 7.0.6 (via eslint and prisma) had a critical advisory that needs a batch file spawned on Windows, a high one for arguments on Windows (2026-12-04) and a high one for a command that is not a plain program name (2026-12-05); all three were accepted until 2027-01-31 (D-178, D-203, D-207) | Low | Low | No code here handed it an outside argument, and everything runs on Linux; the repaired release was taken in step 106 |

## Session log

Append one entry per session: date, session, what was done, gate output, and any decisions added.

- **2026-10-16 · S0** — Specification written. Plan corrections recorded as D-001…D-007. Gate output above.
- **2026-10-21 · S0** — Licence confirmed (D-015). Reference inputs 1–6 assembled from public sources with citations and checked again (`docs/reference/`). Specs aligned: HVL brand palette and fonts (D-017, D-018), phase labels and model (D-019), merit portfolio (D-020), Feide logout (D-021), H5P editor pin (D-022), Canvas platform values. Spec website generator added (`tools/spec-site/`).
- **2026-10-21 · S1** — Monorepo scaffold (npm workspaces, Node 24, TypeScript 6.0.3, ESLint, Prettier,
  Husky, Vitest projects), documentation linter with 11 checks, traceability tests, dependency checks
  (pins, licences, audit with reviewed exceptions), CI and docker compose. Server foundations: config schema,
  log redaction, learner pseudonyms, `nn`/`nb`/`en` messages, the 20-model Prisma schema with its migration
  and data inventory. H5P: verified core 1.28.0 and editor files, config factory, boot check, storage
  adapters, cleanup job, zip guard. Spike steps 1–2 passed; 3–5 blocked by the network (R-01 open).
  Decisions D-023…D-030. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint                                       exit 0
  $ npm run format:check                               exit 0
  $ npm run doc:lint                                   ✓ doc-lint: 11 checks passed.
  $ npm run check:filesize                             ✓ doc-lint: file-size passed.
  $ npm run check:pins                                 ✓ check:pins: 2 manifests, every version is pinned exactly.
  $ npm run check:licences                             ✓ check:licences: 157 production packages, all GPL-3.0-compatible.
  $ npm run check:audit                                ✓ check:audit: 2 high/critical advisories, all covered by reviewed exceptions.
  $ npm run privacy:inventory-check                    ✓ privacy:inventory-check: 20 models, 154 fields, all in docs/privacy/DATA-INVENTORY.md.
  $ npx vitest run                                     Test Files 22 passed (22) · Tests 147 passed (147)
  $ npm run spec:trace -- --check --done-through=S1    ✓ 126 requirements, traceability up to date.
  $ npm run spec:site -- --check                       ✓ docs/site/index.html is up to date.
  $ npm run h5p:fetch-core                             ✓ core and editor files match their committed hash lists
  $ npm run boot-check --workspace apps/server
  {"level":"info","service":"hvl-interaktiv-server","h5pCoreApi":"1.28","hubHost":"hub-api.h5p.org","siteRegistered":false,"msg":"H5P engine configured"}
  ```
- **2026-10-22 · S1 review** — Independent review of Session 1 (three reviewers, a skeptic per finding),
  then a verification pass that re-ran every finding against the fixes. Fixed: log redaction (message
  strings, printf arguments, Prisma and driver-adapter errors by code only, sensitive key endings and Feide
  attributes, credentials and e-mails in free text in linear time, valid JSON lines); production secret
  checks (text with newlines, too few distinct bytes, secrets that give the same HMAC key); H5P settings
  from storage (only an allowlist survives, so no stored URL or script setting); S3 uploads report the S3
  error; temporary-file listing skips foreign keys; doc-lint follows every `Tests:` path form; spec-trace
  and doc-lint share one rule for test titles (D-033); `nin` matched as a word in the learner-table guard;
  SPDX `WITH` validation; data inventory and `DATA-003` purge of learner `User` rows (D-034); h5p-express
  Express override (D-032) and S1 items finished in S2 (D-031). Decisions D-031…D-034. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint                                       exit 0
  $ npm run format:check                               All matched files use Prettier code style!
  $ npm run doc:lint                                   ✓ doc-lint: 11 checks passed.
  $ npm run check:filesize                             ✓ doc-lint: file-size passed.
  $ npm run check:pins                                 ✓ check:pins: 2 manifests, every version is pinned exactly.
  $ npm run check:licences                             ✓ check:licences: 214 production packages, all GPL-3.0-compatible.
  $ npm run check:audit                                ✓ check:audit: 2 high/critical advisories, all covered by reviewed exceptions.
  $ npm run privacy:inventory-check                    ✓ privacy:inventory-check: 20 models, 154 fields, all in docs/privacy/DATA-INVENTORY.md.
  $ npx vitest run                                     Test Files 31 passed (31) · Tests 203 passed (203)
  $ npm run spec:trace -- --check --done-through=S1    ✓ 126 requirements, traceability up to date.
  $ npm run spec:site -- --check                       ✓ docs/site/index.html is up to date.
  $ npm run h5p:fetch-core                             ✓ H5P core 1.28.0 and editor ab2daa18 are in apps/server/h5p
  $ npm run boot-check --workspace apps/server         (no .env, no DATABASE_URL/REDIS_URL/S3_*/PSEUDONYM_SECRETS)
  {"level":"info","service":"hvl-interaktiv-server","h5pCoreApi":"1.28","hubHost":"hub-api.h5p.org","siteRegistered":false,"msg":"H5P engine configured"}
  ```

- **2026-10-23 · S2** — Session 2 delivered on our own Express 5 routes over Lumi's `H5PAjaxEndpoint`
  (D-035): the actor's account and state views (D-036), `HvlPermissionSystem` with a test per matrix cell and
  a start-up guard (`H5P-006`), learner state under the pseudonym (`H5P-005`, `PROD-008`), the ten-type
  filter, DragQuestion removal and the sub-content policy (`H5P-002`, `PROD-002`, `SEC-008`, D-039), our own
  player page with script-safe JSON (D-040), Nynorsk-first translation (`H5P-008`, D-046), upload security
  (`SEC-001`…`SEC-005`, D-043…D-045), offline audited seeding and package import rules (`H5P-003`,
  `H5P-011`, `SEC-003`, D-041, D-042), `hub:check`, TypeDoc and a Chromium test of Core 1.28 on our player
  page. Independent review, then fixes, each with a test that fails on the old code: author metadata ran as
  script in H5P's "Rights of use" dialog; a truncated multipart upload could end the process; `.h5p`
  downloads were cut short; content.json paths could leave the package; the editor still called the Hub;
  a library hidden under an unknown key was loaded; audit rows are written before an install; client errors
  keep their 4xx and request bodies are never logged; documentation (removal conditions on `UPSTREAM`,
  `DATA-*` IDs on `PRIVACY`, upstream pins no longer count as proof, the D-045 deviation tagged).
  Three verification passes followed, each finding challenged by a skeptic before it was fixed. The first
  found a content.json path that `HTTPS://` (upper case) let out of the package, a `content/./content.json`
  entry that replaced the checked one on extraction, and metadata, copyright, image paths and alt texts that
  H5P Core's "Rights of use" dialog renders from anywhere in the parameters (fixed in
  `semantics/rightsOfUse.ts`, metadata as true plain text). The second found a quote in a source link's host,
  values inside metadata objects and arrays joined into the dialog's HTML. The third (an h5p.js sink audit and
  Chromium fuzzing with more than 60 variants) found no further script, but five inputs that ended a save with
  500; they are now 4xx. Each fix has a test that fails on the code before it. Arrange/Act/Assert comments were
  added to 113 long tests of S1 and S2 and doc-lint now checks them (`DOC-006`). Follow-ups: the real types'
  `getCopyrights` when the Hub packages arrive, and a player-page script CSP without `'unsafe-inline'` in S4
  (D-039). hub-api.h5p.org is still refused by the egress proxy (403 at 07:32 UTC, Q7), so spike steps 3–5,
  the real seed packages, the CI seed step and R-01 (D-047) stay open. Decisions D-035…D-046. Gate output
  (after the last fix, commit b06511e):

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint                                       exit 0
  $ npm run format:check                               All matched files use Prettier code style!
  $ npm run doc:lint                                   ✓ doc-lint: 11 checks passed.
  $ npm run check:filesize                             ✓ doc-lint: file-size passed.
  $ npm run check:pins                                 ✓ check:pins: 2 manifests, every version is pinned exactly.
  $ npm run check:licences                             ✓ check:licences: 182 production packages, all GPL-3.0-compatible.
  $ npm run check:audit                                ✓ check:audit: 2 high/critical advisories, all covered by reviewed exceptions.
  $ npm run privacy:inventory-check                    ✓ privacy:inventory-check: 20 models, 155 fields, all in docs/privacy/DATA-INVENTORY.md.
  $ npx vitest run                                     Test Files 82 passed (82) · Tests 19290 passed (19290) · no Errors or Unhandled
  $ npx vitest run -t "H5P-002|PROD-002"               Test Files 11 passed | 71 skipped · Tests 24 passed      (ten types only)
  $ npx vitest run -t "SEC-003|H5P-011|H5P-006"        Test Files 24 passed | 58 skipped · Tests 18702 passed   (no installs by non-admins)
  $ npx vitest run -t "SEC-001"                        Test Files 8 passed | 74 skipped · Tests 111 passed      (SVG corpus)
  $ npx vitest run -t "\[<ID>\]", one run per ID       all 17 pass on their own:
      H5P-001 26 · H5P-002 24 · H5P-003 8 · H5P-004 32 · H5P-005 27 · H5P-006 18669 · H5P-008 58 · H5P-011 17
      SEC-001 111 · SEC-002 70 · SEC-003 19 · SEC-004 10 · SEC-005 31 · SEC-008 37
      PROD-002 3 · PROD-008 4 · PROD-012 24
  $ npm run spec:trace -- --check --done-through=S2    ✓ 126 requirements, traceability up to date.
  $ npm run spec:site -- --check                       ✓ docs/site/index.html is up to date.
  $ npm run h5p:fetch-core                             ✓ H5P core 1.28.0 and editor ab2daa18 are in apps/server/h5p
  $ npm run docs:api                                   html generated at docs/api (warnings as errors; none)
  $ npm run boot-check --workspace apps/server
  {"level":"info","service":"hvl-interaktiv-server","h5pCoreApi":"1.28","hubHost":"hub-api.h5p.org","siteRegistered":false,"msg":"H5P engine configured"}
  $ NODE_USE_ENV_PROXY=1 npm run hub:check             "ok": false, "error": "fetch failed: Request was cancelled." (proxy 403, Q7)
  ```

- **2026-10-23 · S3** — Session 3 delivered dual authentication on our own Express router (D-048…D-066). Feide
  login (openid-client 6) with PKCE, state and nonce in a single-use login transaction, ID-token signature checks,
  roles from the Groups API failing closed, Redis portal sessions (`__Host-hvli_sid`, idle 2 h, absolute 12 h), a
  synchronizer CSRF token and logout through Feide (`AUTH-001`…`AUTH-004`). ltijs 7 on our router with PostgreSQL
  storage, a claim allowlist, our deployment and active-platform checks, the ltik as a Bearer header or on four
  paths only, and no admin from LTI (`LTI-001`…`LTI-004`). The Deep Linking picker with a JWT the mock Canvas
  verifies, resource-link launches and course copy (`LTI-005`…`LTI-007`, `PROD-005`); H5P URLs with the request's
  token and signed content-file grants (`H5P-007`, D-058); one 404 page and visibility-only sharing (`PROD-004`,
  `PROD-006`); Canvas–Feide linking for platforms with `feideLinking` (`AUTH-005`, D-063); `npm start` with
  `/healthz`, start-up re-encryption of platform keys and graceful shutdown; a mock Feide and a mock Canvas
  (D-049); three Chromium e2e flows, among them the Canvas iframe with third-party cookies blocked (D-065).
  An independent review in two rounds (Feide, LTI, privacy, app wiring, spec conformance; a skeptic per finding)
  and three adversarial verification passes followed; each fix has a test that fails on the code before it. The
  review found that AUTH-005 trusted any `feide_login` from any platform (now only platforms with `feideLinking`,
  Feide IDs of `ALLOWED_FEIDE_ORGS` and existing non-learner Feide accounts, so nobody can pre-claim a Feide ID),
  course-group authorship that ignored membership dates, a failed listen that still logged "listening", portal
  4xx pages that became 500, and a sharing race. Pass 1 found that a one-step `DATA_ENCRYPTION_KEYS` rotation
  would break LTI on servers not yet restarted (now three steps, D-056) and that login and linking could choose
  different identity rows while key rings are mixed. Pass 2 found a double-clicked first Deep Linking launch
  refused as its own rival, the same rotation problem for `IDENTITY_HASH_KEYS` and `URL_SIGNING_KEYS` (D-055,
  D-058), and launch refusals shown in Nynorsk to an English launch. Pass 3 found a test that failed about 1 run
  in 128 and an understated leaked-key risk (D-055: it lasts while rows hashed with the key exist). The gate then
  found 33 TypeDoc warnings in S3 code (`docs:api` failed) and two tests that relied on the test before them under
  `-t`; both fixed. Open: HVL's Feide registration and redirect URIs (Q3) and the TeCopp test launch that confirms
  client and deployment IDs and `feide_login` before `feideLinking` is set (Q4); owner questions Q12–Q15; the
  LTI pages stay unstyled until S4 (D-048). Decisions D-048…D-066, with D-050, D-055, D-056, D-058 and D-063
  amended. Gate output (after the last fix, commit e31237e):

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint                                       exit 0
  $ npm run format:check                               All matched files use Prettier code style!
  $ npm run doc:lint                                   ✓ doc-lint: 11 checks passed.
  $ npm run check:filesize                             ✓ doc-lint: file-size passed.
  $ npm run check:pins                                 ✓ check:pins: 2 manifests, every version is pinned exactly.
  $ npm run check:licences                             ✓ check:licences: 229 production packages, all GPL-3.0-compatible.
  $ npm run check:audit                                ✓ check:audit: 2 high/critical advisories, all covered by reviewed exceptions.
  $ npm run privacy:inventory-check                    ✓ privacy:inventory-check: 21 models, 162 fields, all in docs/privacy/DATA-INVENTORY.md.
  $ npx vitest run                                     Test Files 174 passed (174) · Tests 20126 passed (20126) · no Errors or Unhandled
  $ npm run test:e2e                                   Test Files 3 passed (3) · Tests 6 passed (6)   (iframe, Deep Linking, portal)
  $ npx vitest run -t "AUTH-00"                        Test Files 38 passed | 136 skipped · Tests 351 passed
  $ npx vitest run -t "LTI-00"                         Test Files 58 passed | 116 skipped · Tests 348 passed
  $ npx vitest run -t "LTI-005"                        Test Files 10 passed | 164 skipped · Tests 85 passed
  $ npx vitest run -t "H5P-002|PROD-002"               Test Files 11 passed | 163 skipped · Tests 24 passed      (S2)
  $ npx vitest run -t "SEC-003|H5P-011|H5P-006"        Test Files 25 passed | 149 skipped · Tests 18707 passed   (S2)
  $ npx vitest run -t "SEC-001"                        Test Files 8 passed | 166 skipped · Tests 111 passed      (S2)
  $ npx vitest run -t "\[<ID>\]", one run per ID       all 16 S3 IDs pass on their own:
      AUTH-001 63 · AUTH-002 81 · AUTH-003 152 · AUTH-004 21 · AUTH-005 48
      LTI-001 96 · LTI-002 61 · LTI-003 64 · LTI-004 40 · LTI-005 85 · LTI-006 13 · LTI-007 6
      PROD-004 13 · PROD-005 8 · PROD-006 19 · H5P-007 57
  $ npm run spec:trace -- --check --done-through=S3    ✓ 126 requirements, traceability up to date.
  $ npm run spec:site -- --check                       ✓ docs/site/index.html is up to date.
  $ npm run h5p:fetch-core                             ✓ H5P core 1.28.0 and editor ab2daa18 are in apps/server/h5p
  $ npm run docs:api                                   html generated at docs/api (warnings as errors; none)
  $ npm run boot-check --workspace apps/server
  {"level":"info","service":"hvl-interaktiv-server","h5pCoreApi":"1.28","hubHost":"hub-api.h5p.org","siteRegistered":false,"msg":"H5P engine configured"}
  $ npm run mock:platform & npm start                  "LTI platforms synchronised" → "LTI platform keys on the current encryption key" → "HVL Interaktiv server listening"
  $ curl http://localhost:3000/healthz                 {"status":"ok"} (200)
  $ curl http://localhost:3000/lti/keys                {"keys":[{"kty":"RSA",…}]} (200)
  $ kill -TERM <server>                                "HVL Interaktiv server stopped"
  ```

- **2026-10-24 · S4** — Session 4 delivered universal design over 47 commits (D-047, D-067…D-081). Real H5P content
  types built from GitHub at pinned commits: 120 libraries, the ten types, ten Nynorsk examples (D-078), which settled
  R-01 (D-047). A strict script policy on every page type: H5P pages read their data from a JSON block and allow only
  `'self'` and Core's one hashed script; Next.js pages use a nonce; no third-party request (D-070, `DATA-011`). The web
  app (`apps/web`, Next.js inside Express, D-067, D-068) with the portal, the activity page (Spel, Rediger, Sjekk og
  publiser), `/app/play` for Canvas, `/hjelp`, `/personvern` in three languages, the formative notice and the publish
  flow with reasons that hold 14 days (`PROD-003`, `PROD-011`, `UD-020`…`UD-022`, D-073…D-075). Design tokens with
  contrast tests and lint rules, the HVL theme inside every H5P document, answer prefixes, run-time repairs of H5P's
  own markup (`UD-001`…`UD-013`, D-072, D-080). An accessibility suite of 13 files and 332 tests over every route and
  the player and editor of all ten types (`UD-030`); the manual protocol and the browser matrix for HVL (`UD-031`,
  `NFR-003`, D-079). Reviews: an early review of the server work (36 findings), a theme round (11), the final review
  of all of S4 (48), a verifier of the groups' requests (6) and a second independent verification (19), each finding
  checked by a skeptic and fixed. The gate then found two undocumented names in the API documentation (`docs:api`
  failed); fixed in 510cef7. Owner decisions: D-081 (one system; PHP server half not chosen; Lumi checked); a
  simplification pass before S5 (S4+); problem reporting for the pilot and Q16 before it (S6). Open: HVL's token
  confirmation and logo files (Q2), the DPO's review of `/personvern` (Q6), the first manual run of the protocol and
  matrix (`UD-031`, `NFR-003`), Hub registration (Q7), CI on GitHub (Q16). Residuals: «Gå til feltet» waits at most 20 s for
  BranchingScenario's tour request (D-069); CoursePresentation's footer column is sized for slide counts up to about
  «10 / 12» at 320 px, and at phone width the bottom 2–3 px of a footer button's focus ring are clipped by the
  player while the ring stays visible (D-080, gate amendment). Gate output (commit ed21808; `docs:api` after
  510cef7):

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint                                       exit 0
  $ npm run format:check                               exit 0 (All matched files use Prettier code style!)
  $ npm run doc:lint                                   ✓ doc-lint: 11 checks passed.
  $ npm run check:filesize                             ✓ doc-lint: file-size passed.
  $ npm run check:pins                                 ✓ check:pins: 6 manifests, every version is pinned exactly.
  $ npm run check:licences                             ✓ check:licences: 473 production packages, all GPL-3.0-compatible.
  $ npm run check:audit                                ✓ check:audit: 2 high/critical advisories, all covered by reviewed exceptions.
  $ npm run privacy:inventory-check                    ✓ privacy:inventory-check: 22 models, 167 fields, all in docs/privacy/DATA-INVENTORY.md.
  $ npm run h5p:fetch-core                             ✓ core and editor: every file matches the committed SHA-256 lists
  $ npm run h5p:fetch-libraries                        ✓ 120 libraries and 10 packages in apps/server/var/h5p-real
  $ npm run build                                      exit 0: 7 web routes; design tokens and feedback prefixes rewritten, no file changed
  $ npm run tokens:check                               ✓ design tokens: 3 files up to date. ✓ feedback prefixes: up to date.
  $ npm run lint:css                                   exit 0
  $ npm run spec:trace -- --check --done-through=S4    ✓ 126 requirements, traceability up to date.
  $ npm run spec:site -- --check                       ✓ docs/site/index.html is up to date.
  $ npm run docs:api                                   exit 4 on ed21808 (2 warnings); after 510cef7: html generated at docs/api (none)
  $ npm run boot-check --workspace apps/server
  {"level":"info","service":"hvl-interaktiv-server","h5pCoreApi":"1.28","hubHost":"hub-api.h5p.org","siteRegistered":false,"msg":"H5P engine configured"}
  $ npx vitest run                                     Test Files 315 passed (315) · Tests 21423 passed (21423) · 633 s
  $ npm run test:e2e                                   Test Files 8 passed (8) · Tests 16 passed (16)
  $ npm run test:a11y                                  Test Files 13 passed (13) · Tests 332 passed (332) · 950 s
  $ npx vitest run -t "AUTH-00"                        Test Files 44 passed | 271 skipped · Tests 378 passed           (S3)
  $ npx vitest run -t "LTI-00"                         Test Files 75 passed | 240 skipped · Tests 416 passed           (S3)
  $ npx vitest run -t "H5P-002|PROD-002"               Test Files 17 passed | 298 skipped · Tests 42 passed            (S2)
  $ npx vitest run -t "SEC-003|H5P-011|H5P-006"        Test Files 30 passed | 285 skipped · Tests 18717 passed         (S2)
  $ npx vitest run -t "SEC-001"                        Test Files 8 passed | 307 skipped · Tests 111 passed            (S2)
  $ npx vitest run -t "PROD-004|PROD-005|PROD-006|H5P-007"  Test Files 33 passed | 282 skipped · Tests 117 passed     (S3)
  $ npx vitest run -t "UD-0"                           Test Files 96 passed | 219 skipped · Tests 900 passed
  $ npx vitest run -t "PED-020"                        Test Files 16 passed | 299 skipped · Tests 129 passed
  $ npx vitest run -t "PROD-003|UD-022"                Test Files 26 passed | 289 skipped · Tests 141 passed
  $ npx vitest run -t "PROD-011|DATA-006|DATA-011"     Test Files 31 passed | 284 skipped · Tests 134 passed
  $ npx vitest run -t "\[<ID>\]", one run per ID       every S4 ID (and DOC-012) passes on its own; tests per ID:
      PROD-003 138 · PROD-011 27 · H5P-009 6 · UD-001 126 · UD-002 6 · UD-003 65 · UD-004 5 · UD-005 3
      UD-006 73 · UD-007 13 · UD-008 9 · UD-009 8 · UD-010 25 · UD-011 62 · UD-012 7 · UD-013 83 · UD-020 261
      UD-021 211 · UD-022 20 · UD-030 19 · PED-020 118 · DATA-006 60 · DATA-011 51 · DOC-012 14
      NFR-003 and UD-031 have no test in the default projects; in the accessibility suite
      (npx vitest run --root apps/server --config vitest.a11y.config.ts -t "\[<ID>\]"): NFR-003 1 · UD-031 3, both
      the document-consistency check, which passes without a manual result (see the open item above)
  $ npm run mock:platform & WEB_APP=dev npm start      "H5P engine configured" → "LTI platforms synchronised" → "LTI platform keys on the current encryption key" → "HVL Interaktiv server listening"
  $ curl http://localhost:3000/healthz                 {"status":"ok"} (200)
  $ curl http://localhost:3000/lti/keys                {"keys":[{"kty":"RSA",…}]} (200)
  $ curl http://localhost:3000/                        200 · <title>HVL Interaktiv</title>
  $ curl http://localhost:3000/hjelp                   200 · <title>Hjelp – HVL Interaktiv</title>
  $ curl http://localhost:3000/personvern              200 · <title>Personvern – HVL Interaktiv</title>
  $ curl http://localhost:3000/api/docs                200 · {"openapi":"3.1.0",…}
  $ kill -TERM <server>                                "HVL Interaktiv server stopped"
  ```

- **2026-10-25 · S4+** — Whole-code-base simplification (owner decision 2026-10-24): duplication measured, 12 finders,
  two independent skeptics per proposal (equivalence; worth and rules), a planner, appliers one area at a time with
  that area's tests, and a final skeptic over the whole diff. 59 of 60 approved changes applied; 114 files, 569 lines
  shorter outside `docs/`; exact clones of 6+ lines from 43 to 31; every test name and count kept. The final checks
  found only header lines to correct (551f958, 0cda63a). Report in section S4+. Gate output (commit 0cda63a), each
  step as in the S4 entry and with the same test counts:

  ```
  $ npm run typecheck · lint · format:check · lint:css           exit 0
  $ npm run doc:lint · check:filesize                            ✓ 11 checks passed · ✓ file-size passed
  $ npm run check:pins · check:licences · check:audit            ✓ 6 manifests · ✓ 473 packages · ✓ 2 advisories, all reviewed
  $ npm run privacy:inventory-check                              ✓ 22 models, 167 fields
  $ npm run h5p:fetch-core · h5p:fetch-libraries                 ✓ hashes match · ✓ 120 libraries and 10 packages
  $ npm run build · tokens:check                                 exit 0 · ✓ 3 files up to date, feedback prefixes up to date
  $ npm run spec:trace -- --check --done-through=S4              ✓ 126 requirements, traceability up to date.
  $ npm run spec:site -- --check · docs:api · boot-check         ✓ up to date · html generated (no warnings) · Core 1.28, hub-api.h5p.org
  $ npx vitest run                                               Test Files 315 passed (315) · Tests 21423 passed (21423)
  $ npm run test:e2e                                             Test Files 8 passed (8) · Tests 16 passed (16)
  $ npm run test:a11y                                            Test Files 13 passed (13) · Tests 332 passed (332)
  $ npx vitest run -t <the S2, S3 and S4 filters of the S4 entry> every run passes with the same test counts
  $ npx vitest run -t "\[<ID>\]", one run per S4 ID and DOC-012  every run passes with the same test counts
  $ npm run mock:platform & WEB_APP=dev npm start                /healthz, /lti/keys, /, /hjelp, /personvern, /api/docs: 200
  ```

- **2026-10-28 · S5 start** — The owner answered the start questions (no per-session explainer, no second
  simplification round, Dependabot tamed, a pre-commit spec-site check) and approved the S5 plan with seven decisions
  (section S5). Recorded D-082…D-100; amended spec 04 (code locations, Markdown instead of MDX, skeletons in
  `content/`, public guide), spec 02 (`LTI-005`, `LTI-007`: the Canvas side in S6) and CLAUDE.md §2–§3; added Q17.
  The hourly restart task is on until S5 is done.
- **2026-10-30 · S5 gate** — The review fixes (49219ce) went green on GitHub; the local gate under full load then
  found three faults, each reproduced deterministically and fixed with tests that fail without the fix: the
  **Deling** tab's focus after a change (72fbcb2, three verification rounds), the loaded page title on slow devices
  and the checks that ran before a view had loaded (b8ab740). GitHub CI green on both. Gate output (commit b8ab740,
  run in parts of under 2 hours; every step exit 0):

  ```
  $ npm run typecheck · lint · format:check · lint:css           exit 0
  $ npm run doc:lint · check:filesize                            ✓ 11 checks passed · ✓ file-size passed
  $ npm run check:pins · check:licences · check:audit            ✓ 6 manifests · ✓ 482 packages · ✓ 2 advisories, all reviewed
  $ npm run privacy:inventory-check                              ✓ 22 models, 173 fields
  $ npm run h5p:fetch-core · h5p:fetch-libraries                 ✓ hashes match · ✓ 120 libraries and 10 packages
  $ npm run build · tokens:check                                 exit 0 · ✓ 3 files up to date, feedback prefixes up to date
  $ npm run content:check                                        ✓ 3 phases (proposed), 16 references, guide in nn/nb/en (5 sections,
                                                                   25 citations), 9 patterns, mappe template and 1 criteria set
  $ npm run spec:trace -- --check --done-through=S4 · S5         ✓ 126 requirements, traceability up to date (both)
  $ npm run spec:site -- --check · docs:api · boot-check         ✓ up to date · html generated · exit 0
  $ npx vitest run                                               Test Files 504 passed (504) · Tests 26316 passed (26316)
  $ npm run test:e2e                                             Test Files 12 passed (12) · Tests 20 passed (20)
  $ npm run test:a11y                                            Test Files 16 passed (16) · Tests 497 passed (497)
  $ npx vitest run -t <filter>, files/tests passed               AUTH-00 58/429 · LTI-00 79/438 · H5P-002|PROD-002 18/43 ·
                                                                   SEC-003|H5P-011|H5P-006 31/18720 · SEC-001 8/111 ·
                                                                   PROD-004|PROD-005|PROD-006|H5P-007 36/122 · UD-0 134/1050 ·
                                                                   PED-020 16/129 · PROD-003|UD-022 29/159 ·
                                                                   PROD-011|DATA-006|DATA-011 32/144 · PED-0 86/601 ·
                                                                   PROD-001|PROD-009 24/103 · PROD-007|PROD-013 74/3904 · MAPPE- 30/262
  $ npx vitest run -t "\[<ID>\]", tests passed                  PROD-003 156 · PROD-011 27 · NFR-003 0* · H5P-009 6 · UD-001 126 ·
                                                                   UD-002 7 · UD-003 67 · UD-004 5 · UD-005 3 · UD-006 151 · UD-007 13 ·
                                                                   UD-008 14 · UD-009 8 · UD-010 31 · UD-011 62 · UD-012 7 · UD-013 131 ·
                                                                   UD-020 272 · UD-021 216 · UD-022 20 · UD-030 23 · UD-031 0* ·
                                                                   PED-020 118 · DATA-006 63 · DATA-011 58 · DOC-012 53 · PED-001 88 ·
                                                                   PED-002 132 · PED-003 34 · PED-010 72 · PED-011 12 · PED-030 105 ·
                                                                   PED-031 32 · PED-032 21 · PROD-001 86 · PROD-007 3706 · PROD-009 18 ·
                                                                   PROD-013 201 · MAPPE-001 68 · MAPPE-002 145 · MAPPE-003 18 · MAPPE-004 39
                                                                   (* tested in the accessibility suite above)
  $ npm run mock:platform & WEB_APP=dev npm start                /healthz, /lti/keys, /, /hjelp, /personvern, /api/docs: 200;
                                                                   /laeringsdesign signed out; Feide sign-in (mock); pattern ea-diagnose →
                                                                   a new activity's Rediger tab; /laeringsdesign/planlegg,
                                                                   /laeringsdesign/innhaldsbank, /mappe: 200; downloads
                                                                   pedagogisk-mappe-2026-10-30.md (44 021 bytes) and .pdf (491 186 bytes,
                                                                   %PDF-1.4); 0 page errors
  ```

  Open at the end of S5: the items listed in section S5 (Q17 first). The hourly restart task is switched off.
- **2026-10-30 · S6 start** — The owner approved the S6 plan with five decisions (section S6): learning data first,
  insight as tabs only (no `/innsikt` page), the hourly restart task on until S6's gate passes, the full gate run in
  parts of under 2 hours, and what S6 does not reach passing to HVL's bachelor students through a hand-off index. Mapping S6 (six agents) found `main` red after PR #8's merge (run 41075981429, the editor
  save race), no xAPI bridge yet, ltijs's `submitScore` tied to a live ltik, Lumi's `alterLibraryLanguageFile`
  dropping the editor's texts, and a spec-load row narrower than the checklist. Recorded D-101…D-114; fixed `main`
  («Lagre» waits until H5P's editor can save); raised CI to `--done-through=S5`; added the licence check's
  production-set guard (S5 open item 8); amended CLAUDE.md §2 and §5, specs 01 (`H5P-008`…`H5P-010`), 02 (§1, §5–§7),
  03 (`UD-003`) and 05 (code location, §1, `INS-006`, `INS-007`, `DATA-002`, `DATA-003`, `DATA-012`, §4), the S6
  load rows of specs 01–04 and the Evaluator Guide (§4.1, §5); closed Q16. The hourly restart task is on until S6's
  gate passes.
- **2026-11-04 · S6 step 3** — Resumed after the paused work in progress (4bf4634): six workstreams verified and
  finished the grade bridge (ingest, bridge, grades, status UI, Canvas extras, integration), each reviewed by a skeptic
  with mutation checks, then a security and privacy review (one fix; four findings for decisions, listed under step 3).
  `follow-redirects` 1.16.1 → 1.16.2 in the lock file for the new advisory GHSA-mrwp-f3q8-3g9p. Not yet committed;
  step 3 stays open for the `uv-module` book-retry test (Q20) and the review's decisions. Check output (every step
  exit 0; tests with `CI=true`, so nothing skips):

  ```
  $ npm run typecheck · lint · lint:css · format:check           exit 0
  $ npm run doc:lint · check:filesize                            ✓ 11 checks passed · ✓ file-size passed
  $ npm run check:pins · check:licences · check:audit            ✓ 6 manifests · ✓ 482 packages · ✓ 2 advisories, all reviewed
  $ npm run privacy:inventory-check                              ✓ 22 models, 181 fields
  $ npm run content:check                                        ✓ 3 phases (proposed), 16 references, guide in nn/nb/en (5 sections,
                                                                   25 citations), 9 patterns, mappe template and 1 criteria set
  $ npm run build · tokens:check · theme check · docs:api        exit 0 · ✓ 3 files · ✓ feedback prefixes · html generated
  $ node tools/spec-trace/specTrace.mjs · spec-site (+ --check)  ✓ 126 requirements, traceability up to date · ✓ up to date
  $ npm run spec:trace -- --check --done-through=S5              ✓ 126 requirements, traceability up to date.
  $ npx vitest run --project tools|api-contract|hvl-h5p-theme|design-tokens|web
                                                                 Test Files 151 passed (151) · Tests 1305 passed (1305)
  $ npx vitest run test/xapi test/grades test/lti test/h5p       Test Files 164 passed (164) · Tests 19727 passed (19727)
    (apps/server)
  $ npx vitest run <the other 15 server test folders>            Test Files 263 passed (263) · Tests 5911 passed (5911)
  $ npm run test:e2e                                             Test Files 14 passed (14) · Tests 23 passed (23)
  $ npx vitest run … a11y/axeGradeSync.a11y.test.ts              Test Files 1 passed (1) · Tests 5 passed (5)
  ```
- **2026-11-04 · S6 step 4** — Five workstreams (step 3's hardening, the insight core, the insight API, the web
  **Innsikt** tabs, the mappe's results), each verified by a skeptic with mutation checks, then integrated:
  `createApp` passes the insight services to `/api` (the test beds too); the grade worker and the placement recorder
  get D-104's line item rules (`CANVAS_ORIGINS`, https in production); the `GradeSyncJob` schema comments, the
  grade-sync contract header and spec 02 `LTI-012` follow D-104's amendments; `fast-check` 4.10.2 is pinned (D-114;
  two date generators now say `noInvalidDate`); D-095's and D-106's amendments and the `SPEC-DEVIATION` marks for a
  shown 0 and `INS-003` on older versions; DPIA input R6–R9; Q23; the web says when answer distributions are for the
  current version only. New end-to-end test `e2e/insightInCanvas.e2e.test.ts`; `appPlayEditor.e2e.test.ts` now
  expects **Innsikt** among an author's Canvas tabs. Screenshots in `nn` at 1280 and 390 px with nine real learners
  (portal, `/app/play`, and a course below *k*) sent to the owner. A privacy and security review of step 4 and step
  3's hardening then fixed one leak (a listed wrong gap answer, hidden as a complement, pinned the other hidden
  counts; listed answers are now always shown, with a new exhaustive `[INS-006]` test) and left three design
  findings for decisions (section S6, step 4). The finish run regenerated `docs/TRACEABILITY.md` and the spec site and
  fixed what the full server run found: the grade worker's claim took every due job under a nested-loop plan (now a
  materialized CTE; section S6, step 3), and `webPages` and `webChrome` still listed the Canvas tabs without
  **Innsikt**. Not committed. Check output (every step exit 0 after the fixes; tests with `CI=true`, so nothing
  skips):

  ```
  $ npm run typecheck · lint · lint:css · format:check           exit 0
  $ npm run doc:lint · check:filesize                            ✓ 11 checks passed · ✓ file-size passed
  $ npm run content:check                                        ✓ 3 phases (proposed), 16 references, guide in nn/nb/en (5 sections,
                                                                   25 citations), 9 patterns, mappe template and 1 criteria set
  $ npm run check:pins · check:licences · check:audit            ✓ 6 manifests · ✓ 482 packages · ✓ 2 advisories, all reviewed
  $ npm run privacy:inventory-check · tokens:check               ✓ 22 models, 181 fields · ✓ 3 files up to date
  $ npm run build                                                exit 0
  $ node tools/spec-trace/specTrace.mjs · spec-site (+ --check)  ✓ 126 requirements, traceability up to date · ✓ up to date
  $ npm run spec:trace -- --check --done-through=S5              ✓ 126 requirements, traceability up to date.
  $ npx vitest run --project tools|api-contract|hvl-h5p-theme|design-tokens|web
                                                                 Test Files 165 passed (165) · Tests 1380 passed (1380)
  $ npx vitest run test/xapi test/grades test/lti test/h5p       Test Files 168 passed, 1 failed (169) · Tests 19766 passed, 1 failed
    (apps/server)                                                  (gradeSyncFlood: 3 jobs claimed with a limit of 1; fixed)
  $ npx vitest run <the other 16 server test folders>            Test Files 285 passed, 2 failed (287) · Tests 6088 passed, 2 failed
                                                                   (webPages, webChrome: Canvas tabs without «Innsikt»; fixed)
  $ npx vitest run test/grades test/web (after the fixes)        Test Files 29 passed (29) · Tests 241 passed (241)
  $ npm run test:e2e                                             Test Files 15 passed (15) · Tests 24 passed (24)
  $ npx vitest run … a11y/axeInsight.a11y.test.ts axeGradeSync   Test Files 2 passed (2) · Tests 11 passed (11)
  ```
- **2026-11-05 · S6 step 5 (integration)** — Five workstreams (the step-4 privacy review's fixes, the yearly purge,
  the data-subject CLI, the roles with the production checks and the request log, the privacy documents), each
  verified by one or two skeptics with mutation checks, then integrated. Wiring: main.ts passes `CANVAS_ORIGINS` to
  the NRPS roster check (so does `gradeBridgeInputs`) and logs `deployment locations` (hosts and region only);
  `PURGE_RUN_DATE` in `env.ts` (a bad day stops the start, `purgeEnv.test.ts`) and `.env.example`, which also states
  the production TLS and EEA rules; the S3 client ignores the AWS SDK's own endpoint settings (D-109's amendment,
  `s3Client.test.ts`, which fails without it); `AccountResolver` makes an account staff only while its identity still
  exists, so a login that races the purge starts over (D-107's amendment, `accountPurgeRace.int.test.ts`); the
  `privacy:purge` and `db:roles` scripts, with the runbooks using them; the CSV's period end «Til (ikkje med)»; the
  contract's `periodEnd` TSDoc; D-108's citation of student authors (D-059, not D-089); `privacy:dpia-check`, the
  `[DATA-005]` document check of D-113. Proven together: the insight e2e with a seventh learner's play of today and
  Canvas's test student left out; the test student's score sent by the worker to the mock Canvas; the operations CLIs
  through their npm scripts on a database they deploy themselves (`operationsClis.int.test.ts`); production refusing a
  clear-text database, Redis or S3 URL and the SDK's endpoint variable at start-up, by name only. Docs: the server
  and web READMEs, `docs/ops/README.md`, the GLOSSARY, the Evaluator Guide (commands, §4.4, how each S6 privacy
  requirement is verified), DPIA R11, R19 and R23. Screenshots of the **Innsikt** tab in `nn` at 1280 and 390 px
  retaken and sent to the owner. Not regenerated, by the run's instruction: `docs/TRACEABILITY.md` and the spec site
  (so `spec:trace --check` and `specSite.test.mjs` report them out of date). Not committed. Check output:

  ```
  $ npm run typecheck · lint · lint:css · format:check           exit 0
  $ npm run doc:lint · check:filesize                            ✓ 11 checks passed · ✓ file-size passed
  $ npm run privacy:inventory-check · privacy:dpia-check         22 models, 182 fields · 13 sections, key and residuals agree
  $ CI=true npx vitest run test/config test/infra test/auth test/xapi test/privacy test/insight test/lti
      test/server test/db test/http test/grades test/learningDesign/mappe test/jobs (no browser files)
                                                                 Test Files 240 passed (240) · Tests 1994 passed (1994)
  $ CI=true npx vitest run tools packages/api-contract            Test Files 55 passed, 1 failed: specSite (site not regenerated)
  $ CI=true npx vitest run (apps/web)                             Test Files 94 passed (94) · Tests 592 passed (592)
  $ CI=true npm run test:e2e                                      Test Files 15 passed (15) · Tests 24 passed (24)
  $ npm run build (apps/web) · a11y/axeInsight.a11y.test.ts       built · Test Files 1 passed · Tests 6 passed (6)
  ```
- **2026-11-05 · S6 step 5** — A privacy and security review of the integrated step 5, then the finish run. The review
  fixed two leaks, each with its decision's amendment first and tests that fail without the fix: the mappe now ends
  at the latest Oslo midnight, as insight does, so it can no longer be differenced against insight's semester view or
  against itself on the same day (D-106, `storedResultsBeforeToday.int.test.ts`); production refuses a bucket
  variable that is not a plain bucket name, since the AWS SDK sends an access point or Outposts ARN to the ARN's own
  region, past the EEA check (D-109, nine `[DATA-004]` tests). It left three low findings and the documents for its
  two fixes to their owners (section S6, step 5). The finish run regenerated `docs/TRACEABILITY.md` and the spec site
  and ran every check; nothing needed fixing. PROGRESS: step 3's commit is abb60a5 (not 9fb0c02). No view changed
  since the integration's screenshots, so none were retaken. Not committed. Check output (every step exit 0; tests
  with `CI=true`, so nothing skips; the spec site was built again after this entry, and its `--check`,
  `specSite.test.mjs`, `doc:lint` and `format:check` passed again):

  ```
  $ node tools/spec-trace/specTrace.mjs · spec-site (+ --check)  ✓ 126 requirements · ✓ docs/site/index.html is up to date
  $ npm run spec:trace -- --check --done-through=S5              ✓ 126 requirements, traceability up to date.
  $ npm run typecheck · lint · lint:css · format:check           exit 0
  $ npm run doc:lint · check:filesize                            ✓ 11 checks passed · ✓ file-size passed
  $ npm run content:check                                        ✓ 3 phases (proposed), 16 references, guide in nn/nb/en (5 sections,
                                                                   25 citations), 9 patterns, mappe template and 1 criteria set
  $ npm run check:pins · check:licences · check:audit            ✓ 6 manifests · ✓ 482 packages · ✓ 2 advisories, all reviewed
  $ npm run privacy:inventory-check · privacy:dpia-check         ✓ 22 models, 182 fields · 13 sections, key and residuals agree
  $ npm run tokens:check · build                                 ✓ 3 files up to date · exit 0
  $ npx vitest run --project tools|api-contract|hvl-h5p-theme|design-tokens|web
                                                                 Test Files 167 passed (167) · Tests 1397 passed (1397)
  $ npx vitest run test/xapi test/grades test/lti test/h5p       Test Files 170 passed (170) · Tests 19783 passed (19783)
    (apps/server)
  $ npx vitest run <the other 17 server test folders>            Test Files 320 passed (320) · Tests 6360 passed (6360)
  $ npm run test:e2e                                             Test Files 15 passed (15) · Tests 24 passed (24)
  $ npx vitest run … a11y/axeInsight.a11y.test.ts axeGradeSync   Test Files 2 passed (2) · Tests 11 passed (11)
  ```
- **2026-11-05 · S6 step 6 (integration)** — Six workstreams (the image and app stack, the files origin, ClamAV,
  backups with the runbook and the load harness, the conformance report, the step-5 follow-ups with the library-build
  fix), each verified by a skeptic with mutation checks, then integrated. Decisions first: D-110's integration
  amendment and D-056's (the old data key stays at least 31 days, for the grade jobs' `sub`). Wiring: `main.ts` runs
  the PDF probe after listening and `stop` waits for it (`main.smoke.test.ts` checks the line); `tsx` moved from the
  root's development dependencies to `apps/server`'s (the image's copy is now a guard); scripts `deploy:check`,
  `docker:smoke`, `pdf:check`; the app stack has its own clamd (`clamav/clamav:1.4` by digest) and `CLAMAV_HOST` on
  every service from the image; the smoke test proves an upload in the image (`deploy/smoke/uploadProof.mjs`); CI
  runs the real-clamd tests against a clamav service and `a11y:report -- --check`; Dependabot proposes the image's
  digests; Lumi's own `upload-malware-found` gets the scanner's message (a safety net); `.env.example`'s production
  rules and key rotation; the unknown test ID in `reportGuards.test.mjs` built at run time so `spec:trace` does not
  read it. Old library builds that carried build-machine values (this session's among them) deleted from 20 test
  temp folders and the scratchpad; the 26 build-cache records (2.8 GB) a skeptic's test left on the default builder
  removed by ID. Docs: `docs/ops/README.md`, `docker.md`, `clamav.md`, the runbook's checklist, the server README (module map, diagram,
  trace rows), the Evaluator Guide (commands, the six S6 rows, limitations 10, 13 and 17), the GLOSSARY, DPIA F13,
  F14, §9 and R38–R39, the inventory's log rows, specs 01 (code map, `SEC-004` and `SEC-006` amendments) and 02 (§2),
  the protocol's §9 and the results README. No view changed, so no screenshots. Not regenerated, by the run's
  instruction: `docs/TRACEABILITY.md` and the spec site (so `spec:trace --check` and `specSite.test.mjs` report them
  out of date). Not committed. Check output:

  ```
  $ HVLI_DOCKER_SANDBOX=1 HVLI_APP_PORT=18093 bash deploy/smoke/dockerSmoke.sh   (the working tree, all six workstreams)
      ✓ deploy files · ✓ bundle (10 packages) · image 2777 MB · ✓ proxy CA in no file of the image
      ✓ /healthz {"status":"ok"} · ✓ 7 of 7 migrations · ✓ 77 libraries, 77 seed audit rows
      ✓ pages: /hjelp (nn), a script and /h5p/core/js/h5p.js from the image
      ✓ upload: the stack's clamd refused EICAR (Eicar-Test-Signature) and passed a clean PNG;
        files.localhost:18093 serves it (200, CSP sandbox, nosniff, no cookie); the app origin answers 404
      ✓ PDF with the sandbox: 25 179 bytes, æ ø å, LiberationSans-Bold and LiberationSerif embedded, Tagged, A4
      ✓ sandbox in /proc: 2 renderers, NSpid [3,3], filters [2,2] · ✓ start-up probe: pdfSandbox true, reason ok
      Chromium 141.0.7390.37 (dd794b4e…144a) · disk 17 GB → 9.3 GB → 17 GB · ✓ docker smoke passed in 155 s
  $ npm run test:e2e                                             Test Files 16 passed (16) · Tests 27 passed (27)
  $ vitest a11y: axeContentTypes, axeEditor, firstParty          Test Files 3 passed (3) · Tests 91 passed (91)
  $ CI=true npx vitest run tools/ops                             Test Files 4 passed (4) · Tests 34 passed (34)
  $ npm run load:smoke                                           exit 0 · player ready p95 1267 ms · API p95 26 ms ·
                                                                   0.00 % failed · 60 visits · 6180 requests
  $ CLAMAV_TEST_HOST=127.0.0.1 … realClamd.test.ts (clamd 1.4.6) Tests 2 passed (2)
  $ CI=true npx vitest run test/config test/security test/http test/server test/logging test/lti test/db
      test/privacy test/learningDesign/mappe test/infra (apps/server)
                                                                 Test Files 193 passed, 1 skipped (realClamd) · Tests 1494 passed
  $ CI=true npx vitest run --project tools                       Test Files 60 passed, 1 failed: specSite (site not regenerated)
  $ npm run typecheck · lint · lint:css · format:check           exit 0
  $ npm run doc:lint · check:filesize                            ✓ 11 checks passed · ✓ file-size passed
  $ npm run check:pins · check:licences · check:audit            ✓ 6 manifests · ✓ 488 packages · ✓ 2 advisories, all reviewed
  $ npm run privacy:inventory-check · privacy:dpia-check         ✓ 22 models, 182 fields · 13 sections, key and residuals agree
  $ npm run a11y:report -- --check · content:check               exit 0 · ✓
  $ node tools/spec-trace/specTrace.mjs --check --done-through=S6   only: TRACEABILITY.md is out of date
  ```
- **2026-11-05 · S6 step 6** — A security review of the integrated step 6, then the finish run. The review attacked
  the files origin (traversal, host variants, methods, cookies), the grants, the SVG and upload paths, the scanner,
  the image, the app stack, backups and the load harness, and found no high or medium defect in the code. One low fix,
  with a regression test that fails without it: a NUL byte in a granted file path reached PostgreSQL and answered 500
  with an error-level log line; `signedFileRoutes.ts` now answers 404 before storage for any name the storage refuses
  (`[SEC-004]` in `filesOrigin.int.test.ts`). Its other findings (clamd's `AlertExceedsMax` and `AlertEncrypted`,
  the root compose file's published ports, the cookie route's NUL 500 and smaller hardening) are under step 6's
  «Still open». The finish run regenerated `docs/TRACEABILITY.md` and the spec site, reworded the step-6 integration
  entry so it no longer names an unknown requirement ID (`spec:trace --check` refused it), and ran every check and
  test set, and the Docker smoke again, because the image copies the source tree and the review's fix came after the
  integration's smoke. Nothing else needed fixing. No view changed, so no screenshots. Not committed. Check output
  (every step exit 0; tests with `CI=true`; the spec site was built again after this entry and its `--check` passed):

  ```
  $ node tools/spec-trace/specTrace.mjs · spec-site (+ --check)  ✓ 126 requirements · ✓ docs/site/index.html is up to date
  $ npm run spec:trace -- --check --done-through=S5              ✓ 126 requirements, traceability up to date.
  $ npm run typecheck · lint · lint:css · format:check           exit 0
  $ npm run doc:lint · check:filesize                            ✓ 11 checks passed · ✓ file-size passed
  $ npm run content:check                                        ✓ 3 phases (proposed), 16 references, guide in nn/nb/en (5 sections,
                                                                   25 citations), 9 patterns, mappe template and 1 criteria set
  $ npm run check:pins · check:licences · check:audit            ✓ 6 manifests · ✓ 488 packages · ✓ 2 advisories, all reviewed
  $ npm run privacy:inventory-check · privacy:dpia-check         ✓ 22 models, 182 fields · 13 sections, key and residuals agree
  $ npm run tokens:check · deploy:check · a11y:report -- --check ✓ 3 files up to date · ✓ deploy files as D-110 sets them · exit 0
  $ npm run build                                                exit 0
  $ npx vitest run --project tools|api-contract|hvl-h5p-theme|design-tokens|web
                                                                 Test Files 186 passed (186) · Tests 1524 passed (1524)
  $ npx vitest run test/xapi test/grades test/lti test/h5p       Test Files 171 passed (171) · Tests 19789 passed (19789)
    (apps/server)
  $ npx vitest run <the other 18 server test folders>            Test Files 334 passed, 1 skipped (realClamd: no clamd host)
                                                                   · Tests 6449 passed, 2 skipped
  $ npm run test:e2e                                             Test Files 16 passed (16) · Tests 27 passed (27)
  $ npx vitest run … a11y/axeContentTypes axeEditor axeInsight axeGradeSync firstParty
                                                                 Test Files 5 passed (5) · Tests 102 passed (102)
                                                                   (one policy refusal: BranchingScenario's documentation frame)
  $ HVLI_DOCKER_SANDBOX=1 HVLI_APP_PORT=18094 bash deploy/smoke/dockerSmoke.sh   (the final working tree)
      ✓ deploy files · ✓ bundle (10 packages) · ✓ core and editor match their hash lists · image 2777 MB
      ✓ proxy CA in no file of the image · ✓ /healthz {"status":"ok"} · ✓ 7 of 7 migrations
      ✓ 77 libraries, 77 seed audit rows · ✓ pages: /hjelp (nn), a script and /h5p/core/js/h5p.js from the image
      ✓ upload: the stack's clamd refused EICAR (Eicar-Test-Signature) and passed a clean PNG;
        files.localhost:18094 serves it (200, CSP sandbox, nosniff, no cookie); the app origin answers 404
      ✓ PDF with the sandbox: 25 179 bytes, æ ø å, LiberationSans-Bold and LiberationSerif embedded, Tagged, A4
      ✓ sandbox in /proc: 2 renderers, NSpid [3,3], filters [2,2] · ✓ start-up probe: pdfSandbox true, reason ok
      Chromium 141.0.7390.37 · disk 17 GB → 10 GB → 17 GB · no image, container, volume, builder or cache left
      ✓ docker smoke passed in 154 s
  ```
- **2026-11-05 · S6 step 7 (integration)** — Five workstreams (the language overlay, problem reporting for the pilot,
  the upstream drafts, the students' hand-off index with the live-contract seam, and the hardening after step 6's
  security review), each verified by a skeptic with mutation checks, then integrated. A D-101 amendment («the
  integration») came first. The integration: `main.ts` hands the start-up's H5P texts to the engine, so
  `content/h5p-tekstar/` is read once and a test's content folder reaches it (`startupLanguageOverlay.test.ts`, which
  fails without the change); a root `test:live` script, the seam's type check in `npm run typecheck`, and a CI step
  that runs the seam against the mocks (`LIVE_TARGET=mock`); the theme's stale «Paste» comment and the upstream
  README's stale `UPSTREAM:` remark corrected; InteractiveVideo 1.28's scored end-screen summary, which no language
  file reaches (checked at the pinned commit and on the default branch, 114f513), added to the English-text register
  with an upstream draft, and the conformance report regenerated from its sources (only that entry changed); the
  manual protocol §9 now says what goes into the register and what into a D-080 amendment. Documents: the hand-off
  index (every workstream's hand-off item, every link checked), the root README (status, documentation map), the
  server README (module rows, the `H5P-008` and `H5P-010` trace rows, the mermaid storage chain), spec 01 (module
  map; `H5P-008` and `H5P-010` built), the Evaluator Guide (three commands; limitations 2, 5, 20 and the new 22), the
  GLOSSARY (language overlay, live-contract seam, hand-off index, upstream draft, *sak* and *etikett*), the ALU review
  packet (§9a, the H5P texts) and this checklist (step 6's «Still open» after the hardening; step 7 ticked). The
  step-7 screenshots (nn, 1280 and 390 px, eight files) are the overlay workstream's, sent to the owner; the
  integration changed no view. `docs/TRACEABILITY.md` and the spec site are not regenerated in this step, so their two
  checks report «out of date» and nothing else. Not committed. Check output (every step exit 0 unless noted; tests
  with `CI=true`):

  ```
  $ npm run build · typecheck (now with live/tsconfig.json) · lint · lint:css · format:check   exit 0
  $ npm run doc:lint · check:filesize                            ✓ 11 checks passed · ✓ file-size passed
  $ npm run content:check (and with CI=true)                     ✓ … H5P texts: 91 in nn, 93 in nb, video guidance on 2 fields (draft)
  $ npm run tokens:check · check --workspace packages/hvl-h5p-theme · a11y:report -- --check   ✓ · ✓ · exit 0
  $ node tools/spec-trace/specTrace.mjs --check --done-through=S6   only: TRACEABILITY.md is out of date
  $ node tools/spec-site/buildSpecSite.mjs --check               only: docs/site/index.html is out of date
  $ npm run test:live · LIVE_TARGET=mock npm run test:live       17 passed, 19 skipped · 36 passed (6 files)
  $ npx vitest run tools/a11y-report tools/issue-forms tools/doc-lint tools/spec-trace tools/spec-site
                                                                 143 passed, 1 failed: [DOC-004] the committed page is up to
                                                                   date (the spec site, not regenerated in this step)
  $ npx vitest run --project hvl-h5p-theme                       Test Files 13 passed · Tests 202 passed
  $ npx vitest run (apps/server) test/server test/h5p/languageOverlay test/h5p/semantics H5pFactories
      storableFileName contentStorage.int LanguageFallbackLibraryStorage test/learningDesign/content
      skeletonCreation.browser.int (probe P1) http/contentFiles.int http/signedFiles.int ContentFileHeaders
                                                                 Test Files 49 passed · Tests 440 passed (the overlay's real
                                                                   nn player and nb editor tests included)
  $ npm run test:e2e                                             Test Files 16 passed (16) · Tests 27 passed (27)
  $ npm run test:a11y -- a11y/axeContentTypes a11y/axeEditor a11y/upstreamRegister
                                                                 Test Files 3 passed · Tests 48 passed (the three English
                                                                   texts, InteractiveVideo's included, still written)
  ```
- **2026-11-05 · S6 step 7** — The finish run of step 7 on the integrated working tree. `docs/TRACEABILITY.md` and
  the spec site regenerated (the new `[H5P-008]`, `[H5P-010]` and `tools/issue-forms` tests, the new source files and
  the DECISIONS amendments), then every check and test set run once more with `CI=true`: the full server set (both
  halves), the e2e set, the seam (skipped, and against the mocks), the accessibility files for the player, editor,
  insight, grade sync and the English-text register; beyond the brief, the real-clamd tests against a local clamd
  1.4 with `AlertExceedsMax` and `AlertEncrypted` on (the one file the server set skips without a clamd host), and the
  Docker smoke, because the image copies `content/` and `src/` and step 7 changed `main.ts` and added
  `content/h5p-tekstar/`. Nothing needed fixing. This checklist: step 6's review findings that the hardening fixed are
  now a ticked item of their own (moved out of «Still open», which now names the cookie route as passed to the
  students), and step 7 has its verified item, a list of what passes to the students through the hand-off index §3,
  and the CI seam step's first GitHub run under «Still open». No view changed, so no screenshots (step 7's eight are
  the overlay workstream's). Not committed. Check output (every step exit 0; tests with `CI=true`; the spec site was
  built again after this entry and its `--check` passed):

  ```
  $ node tools/spec-trace/specTrace.mjs · spec-site (+ --check)  ✓ 126 requirements · ✓ docs/site/index.html is up to date
  $ npm run spec:trace -- --check --done-through=S5 (and S6)     ✓ 126 requirements, traceability up to date.
  $ npm run build · typecheck · lint · lint:css · format:check   exit 0 (typecheck includes live/tsconfig.json)
  $ npm run doc:lint · check:filesize                            ✓ 11 checks passed · ✓ file-size passed
  $ npm run content:check (and with CI=true)                     ✓ 3 phases (proposed), 16 references, guide in nn/nb/en (5 sections,
                                                                   25 citations), 9 patterns, mappe template and 1 criteria set,
                                                                   H5P texts: 91 in nn, 93 in nb, video guidance on 2 fields (draft)
  $ npm run check:pins · check:licences · check:audit            ✓ 6 manifests · ✓ 488 packages · ✓ 2 advisories, all reviewed
  $ npm run privacy:inventory-check · privacy:dpia-check         ✓ 22 models, 182 fields · 13 sections, key and residuals agree
  $ npm run tokens:check · deploy:check · a11y:report -- --check ✓ 3 files up to date · ✓ deploy files as D-110 sets them · exit 0
  $ npx vitest run --project tools|api-contract|hvl-h5p-theme|design-tokens|web
                                                                 Test Files 188 passed (188) · Tests 1537 passed (1537)
  $ npx vitest run test/xapi test/grades test/lti test/h5p       Test Files 179 passed (179) · Tests 19860 passed (19860)
    (apps/server)                                                  (the overlay's real nn player and nb editor tests included)
  $ npx vitest run <the other 20 server test folders>            Test Files 337 passed, 1 skipped (realClamd: no clamd host)
                                                                   · Tests 6473 passed, 2 skipped
  $ CLAMAV_TEST_HOST=127.0.0.1 … npx vitest run test/security/malware/realClamd.test.ts
      (clamav/clamav:1.4 by digest, AlertExceedsMax and AlertEncrypted yes)   Test Files 1 passed · Tests 2 passed
  $ npm run test:e2e                                             Test Files 16 passed (16) · Tests 27 passed (27)
  $ npm run test:live · LIVE_TARGET=mock npm run test:live       17 passed, 19 skipped · Test Files 6 passed · Tests 36 passed
  $ npx vitest run … a11y/axeContentTypes axeEditor axeInsight axeGradeSync firstParty upstreamRegister
                                                                 Test Files 6 passed (6) · Tests 107 passed (107)
                                                                   (one policy refusal: BranchingScenario's documentation frame)
  $ HVLI_DOCKER_SANDBOX=1 HVLI_APP_PORT=18094 bash deploy/smoke/dockerSmoke.sh   (the final working tree)
      ✓ deploy files · ✓ bundle (10 packages, SHA256SUMS match) · image 2777 MB · ✓ proxy CA in no file of the image
      ✓ /healthz {"status":"ok"} · ✓ 7 of 7 migrations · ✓ 77 libraries, 77 seed audit rows
      ✓ pages: /hjelp (nn), a script and /h5p/core/js/h5p.js from the image
      ✓ upload: the stack's clamd refused EICAR (Eicar-Test-Signature) and passed a clean PNG;
        files.localhost:18094 serves it (200, CSP sandbox, nosniff, no cookie); the app origin answers 404
      ✓ PDF with the sandbox: 25 179 bytes, æ ø å, LiberationSans-Bold and LiberationSerif embedded, Tagged, A4
      ✓ sandbox in /proc: 2 renderers, NSpid [3,3], filters [2,2] · ✓ start-up probe: pdfSandbox true, reason ok
      Chromium 141.0.7390.37 · disk 16 GB → 8 GB → 16 GB · no image, container, volume, builder or cache left
      ✓ docker smoke passed in 163 s
  ```
- **2026-11-05 · S6 steps 8–10** — Integration, docs, and an independent review with fixes, then this finish run
  (resumed after the usage limit). Step 8: the accessibility suite now covers every S6 view (18 files, 558 tests,
  one text-spacing fault in the Innsikt chart fixed, the run recorded in the conformance report), and six new e2e
  files cover the journeys of spec 00 §3 with J1's «new from a pattern» in Canvas passed to the students (22 files,
  33 tests, three passing runs). Step 9: the Evaluator Guide's S6 gate row and limitations, the READMEs and the
  GLOSSARY. Step 10: five lenses, a skeptic per finding, a fixer and an adversarial re-check per lens: 20 findings,
  18 confirmed, 2 refuted, 18 fixed (section S6, step 10). The finish run regenerated `docs/TRACEABILITY.md` and the
  spec site, corrected four stale texts (the web README's Canvas-studio line and S6 status, the e2e config's header,
  the conformance report's view descriptions) and wrote the S6 gate as ten runnable parts for step 11
  (`gate-s6.sh`, kept in the scratchpad, `PART=A…J`; each part under 2 hours, estimated from this session's runs:
  A 38 min checks, builds and the root run; B 50 min e2e, the recorded accessibility run, real clamd, load and
  Docker smokes, the running server; C 60 and D 82 min the filters; E 88 min S3's IDs; F 75 and G 69 min S4's;
  H 85 min S5's; I 89 and J 94 min PROD-013 and S6's; about 12 hours in all, 144 steps). The gate has not run. Not
  committed. Check output (every step exit 0):

  ```
  $ node tools/spec-trace/specTrace.mjs · spec-site (+ --check)  ✓ 126 requirements · ✓ docs/site/index.html is up to date
  $ npm run spec:trace -- --check --done-through=S6             ✓ 126 requirements, traceability up to date.
  $ npm run typecheck · lint · lint:css · format:check          exit 0 · All matched files use Prettier code style!
  $ npm run doc:lint · check:filesize                           ✓ 11 checks passed · ✓ file-size passed
  $ npm run content:check                                       ✓ 3 phases (proposed), 16 references, guide in nn/nb/en, 9 patterns,
                                                                  mappe template and 1 criteria set
  $ npm run check:pins · check:licences · check:audit           ✓ 6 manifests · ✓ 488 packages (all 37 workspaces) · ✓ 2 advisories,
                                                                  all reviewed
  $ npm run privacy:inventory-check · privacy:dpia-check        ✓ 22 models, 182 fields · 13 sections, key and residuals agree
  $ npm run tokens:check · deploy:check · a11y:report -- --check
                                                                ✓ 3 files up to date · ✓ deploy files as D-110 sets them · exit 0
  $ npm run build                                               exit 0 (no tracked file changed by the build)
  $ npx vitest run --project tools|api-contract|design-tokens|hvl-h5p-theme|web
                                                                Test Files 190 passed (190) · Tests 1565 passed (1565)
  $ npx vitest run --project server test/insight test/grades test/privacy test/lti/deepLinking test/xapi
                                                                Test Files 88 passed (88) · Tests 708 passed (708)
  $ npx vitest run tools/a11y-report                            Test Files 5 passed (5) · Tests 45 passed (45)
  $ npx vitest run -t "\[INS-009\]"   (timing a per-ID run)     Test Files 8 passed | 701 skipped (709) · Tests 23 passed |
                                                                  27888 skipped (27911) · 284 s
  $ gate6-start.sh (the gate's running-server step, tried once)
      /healthz, /lti/keys, /, /hjelp, /personvern, /api/docs: 200 · the S5 studio walk and both mappe downloads
      (Markdown 42 404 bytes, PDF 489 586 bytes) · an activity from ea-diagnose: «Innsikt» (h: Innsikt før samlinga)
      and «Poeng til Canvas» (h: Poeng til karakterboka i Canvas) on the activity page · mock Canvas: the picker as
      the teacher, then the resource link: /app/play tabs Spel, Rediger, Innsikt, Poeng til Canvas · 0 page errors
  ```
- **2026-11-05 · IT assurance pack** — At the owner's request, a pack for HVL IT (operations and security), who will
  want assurances from people before they host the service even for testing (D-116): `docs/assurance/` with a start
  page and a Nynorsk *samandrag* (`README.md`), the architecture with trust boundaries, network flows, data stores and
  secrets by name (`architecture.md`), a STRIDE threat model (`threat-model.md`), a draft ROS-analyse
  (`ros-analyse.md`), what has and has not been reviewed and where people should start (`human-review.md`), and the
  stage-1 request for an isolated test install with made-up data only (`test-environment.md`); and a CycloneDX SBOM,
  `docs/assurance/sbom.cdx.json`, written by the new `npm run sbom` (`tools/sbom/`, 22 tests titled `[SEC-007]`). The
  pack asks in three stages (0: own machines or Codespaces with the mocks; 1: an isolated test server; 2: a pilot
  after the DPO, a human security review, the ROS-analyse and an operations agreement) and adds Q31 (a named system
  owner and maintainer at HVL). Every document is a **draft for HVL IT to correct**, written by the AI that wrote the
  code and fact-checked by further AI passes; no person has reviewed it. No app code, spec or test outside
  `tools/sbom` changed, and the S6 checklist and gate are untouched (e87c1a9).
- **2026-11-06 · S6 gate** — The full S6 gate (D-113, Evaluator Guide §5) in ten parts, each a tracked background
  task of under 2 hours, 144 steps in about 11 hours of running time, on this container (not GitHub CI), from
  2026-11-05 16:28 to 2026-11-06 04:17 UTC. Three steps failed on their first run and each was fixed, pushed and run
  again: `docs:api` (10 TypeDoc warnings on S6 types; f5fa12b), the `AUTH-00` filter (a grade-sync test that read a
  placement made by the test before it; 92ca2c5) and the `DATA-007` run of one ID (two scenario files whose audit test
  read runs that the ID's run skipped; 5a5b8c3). Part B's accessibility run is recorded in the conformance report
  (7189e97). The IT assurance pack (e87c1a9) was committed between parts E and F; it changes no app code. The
  container restarted twice (before part E and during part I's second step); the services were started again and
  part I re-ran from that step. Part A then ran again in full on the final commit, so every check and the whole root
  run stand on 5a5b8c3 (working tree clean). Gate output (every step exit 0 in its latest run):

  ```
  $ npm run typecheck · lint · format:check · lint:css           exit 0                                   (A, 5a5b8c3)
  $ npm run doc:lint · check:filesize                            ✓ 11 checks passed · ✓ file-size passed
  $ npm run check:pins · check:licences · check:audit            ✓ 6 manifests · ✓ 488 packages (all 37 workspaces) ·
                                                                   ✓ 2 advisories, all reviewed
  $ npm run privacy:inventory-check · privacy:dpia-check         ✓ 22 models, 182 fields · exit 0
  $ npm run h5p:fetch-core · h5p:fetch-libraries                 ✓ hashes match · ✓ 120 libraries and 10 packages
  $ npm run build · tokens:check (+ theme check) · content:check exit 0 · ✓ 3 files up to date · ✓ 3 phases, 16 references,
                                                                   guide in nn/nb/en, 9 patterns, mappe template, 1 criteria set
  $ npm run spec:trace -- --check --done-through=S1 … S6         ✓ 126 requirements, traceability up to date (all six)
  $ npm run spec:site -- --check · docs:api · boot-check         ✓ up to date · html generated · exit 0
  $ npm run deploy:check                                         ✓ pins, user, ports, hardening and the seccomp profile
  $ npx vitest run                                               Test Files 711 passed | 1 skipped (712) ·
                                                                   Tests 27931 passed | 2 skipped (27933)
                                                                   (the skipped file is the real-clamd test, run below)
  $ npm run test:live · LIVE_TARGET=mock npm run test:live       17 passed, 19 skipped (no LIVE_*) · 36 passed (36)
  $ npm run test:e2e                                             Test Files 22 passed (22) · Tests 33 passed (33)  (B, f5fa12b)
  $ npm run test:a11y (recorded) · a11y:report --from-run, --check
                                                                 Test Files 18 passed (18) · Tests 558 passed (558) · exit 0
  $ npm run test:a11y -t "\[NFR-003\]" · "\[UD-031\]"           1 · 3 tests passed
  $ real clamd 1.4 (AlertExceedsMax, AlertEncrypted)             Test Files 6 passed (6) · Tests 30 passed (30)
  $ npm run load:smoke                                           thresholds passed: 0.00 % failed of 6180 requests (60 visits),
                                                                   player ready p95 1259 ms, API p95 30 ms
  $ npm run docker:smoke (HVLI_DOCKER_SANDBOX=1)                 image 2777 MB, no proxy CA in it; 7 of 7 migrations; 77 library
                                                                   folders seeded; /healthz ok; clamd refused EICAR; the PDF in
                                                                   the app container with Chromium's sandbox (seen in /proc)
  $ npm run mock:platform & WEB_APP=dev npm start                /healthz, /lti/keys, /, /hjelp, /personvern, /api/docs: 200;
                                                                   studio walk; mappe downloads .md (42 734 bytes) and .pdf
                                                                   (490 447 bytes); «Innsikt» and «Poeng til Canvas» on the
                                                                   activity page; mock Canvas picker (141 activities) and
                                                                   /app/play tabs Spel, Rediger, Innsikt, Poeng til Canvas;
                                                                   0 page errors
  $ npx vitest run -t <filter>, files/tests passed               AUTH-00 60/433 · LTI-00 111/547 · H5P-002|PROD-002 20/45 ·
                                                                   SEC-003|H5P-011|H5P-006 31/18721 · SEC-001 8/111 ·
                                                                   PROD-004|PROD-005|PROD-006|H5P-007 39/129 · UD-0 152/1125 ·
                                                                   PED-020 16/131 · PROD-003|UD-022 29/159 ·
                                                                   PROD-011|DATA-006|DATA-011 32/144 · PED-0 86/603 ·
                                                                   PROD-001|PROD-009 25/105 · PROD-007|PROD-013 83/3919 ·
                                                                   MAPPE- 37/296 · LTI-01 66/506 · INS-0 45/310 · DATA-0 125/625 ·
                                                                   NFR-00 29/136 · H5P-008|H5P-010 16/150            (C, D)
  $ npx vitest run -t "\[<ID>\]", tests passed                  S3: AUTH-001 77 · AUTH-002 81 · AUTH-003 229 · AUTH-004 17 ·
                                                                   AUTH-005 48 · LTI-001 101 · LTI-002 61 · LTI-003 117 ·
                                                                   LTI-004 47 · LTI-005 95 · LTI-006 90 · LTI-007 16 · PROD-004 18 ·
                                                                   PROD-005 8 · PROD-006 23 · H5P-007 80                (E)
                                                                 S4: PROD-003 156 · PROD-011 27 · NFR-003 1 · H5P-009 26 ·
                                                                   UD-001 126 · UD-002 7 · UD-003 72 · UD-004 5 · UD-005 3 ·
                                                                   UD-006 164 · UD-007 13 · UD-008 14 · UD-009 8 · UD-010 37 ·
                                                                   UD-011 62 · UD-012 7 · UD-013 134 · UD-020 274 · UD-021 218 ·
                                                                   UD-022 20 · UD-030 23 · UD-031 1 · PED-020 120 · DATA-006 63 ·
                                                                   DATA-011 58 · DOC-012 63                          (F, G)
                                                                 S5: PED-001 88 · PED-002 132 · PED-003 34 · PED-010 72 ·
                                                                   PED-011 12 · PED-030 105 · PED-031 32 · PED-032 21 ·
                                                                   PROD-001 86 · PROD-007 3706 · PROD-009 20 · MAPPE-001 68 ·
                                                                   MAPPE-002 145 · MAPPE-003 40 · MAPPE-004 51        (H)
                                                                 S6: PROD-013 216 · LTI-008 64 · LTI-010 127 · LTI-011 54 ·
                                                                   LTI-012 308 · LTI-013 19 · INS-001 34 · INS-002 24 ·
                                                                   INS-003 39 · INS-005 12 · INS-006 131 · INS-007 69 ·
                                                                   INS-008 21 · INS-009 23 · INS-010 10 · PROD-010 18 ·
                                                                   DATA-003 81 · DATA-004 85 · DATA-005 10 · DATA-007 27 ·
                                                                   DATA-008 67 · DATA-010 30 · DATA-012 89 · NFR-001 18 ·
                                                                   NFR-002 27 · NFR-006 30 · NFR-007 21 · H5P-010 10 ·
                                                                   SEC-006 39 · UD-040 45 · SEC-004 44 · H5P-008 145  (I, J)
                                                                 Not built, so no run: INS-004 (D-115), LTI-009 (a design
                                                                   note, D-101), PROD-014 (COULD)
  ```

  Open at the end of S6 (listed in section S6, the hand-off index and the IT assurance pack): the S6 commits have not
  run in GitHub CI, which runs only on `main` and on pull requests, and `docker.yml` has never run on GitHub (a pull
  request when the owner asks); the open questions above, Q31 new (a named system owner and maintainer at HVL); real
  Canvas and Feide (the live seam and `docs/handoff/canvas-acceptance.md`); the 200-learner load test and the restore
  drill on HVL's hardware; the manual assistive-technology run and the 56 verdicts (`UD-031`, `UD-040`); the DPO's
  review of the DPIA input; the light simplification check (carried to the pilot list); the upstream reports for the
  owner to file, the two security reports privately. The hourly restart task is switched off.
- **2026-11-06 · PR #18 and the assurance pack's method** — Pull request #18 (`ccr-07f63266-6cere5` → `main`) took
  the S6 commits to GitHub CI. Two faults showed; each was reproduced before its fix, and the same test then passed.
  (1) Before CI reached its tests, a local run of `tools/doc-lint/test/ciWorkflow.test.mjs` failed (`[5]` instead of
  `[6]`): after `cbfd859` marked S6 done, CI still checked traceability through S5. 3eeea8d raised the step to
  `--done-through=S6`, and its push cancelled CI run 75 (42165369085) and the first `docker.yml` run (42165369079).
  (2) CI run 76 (42166052880, job 127722909215, on `3eeea8d`) failed 1 of 27,933 tests in «Tests (unit and
  integration)»: GitHub's fresh runner has no `apps/server/.env`, so Node's `--env-file-if-exists` printed ".env not
  found. Continuing without it." twice before the purge CLI's one failure line
  (`apps/server/test/privacy/purge/purgeCliFailure.test.ts`, line 70). The local gate could not see it, because a
  developer `.env` exists here. Reproduced by moving `.env` aside (settings in the environment, no file), fixed in the
  test helper (`apps/server/test/support/serverCli.ts` drops that exact Node notice; the test's assertions unchanged),
  and passed with and without `.env` (8d4eaf0). On `8d4eaf0` the Session gate passed in CI run 77 (42170423046, job
  127736690226), 05:46:51–06:45:23 UTC, every step: 712 test files, 27,932 tests passed and 1 skipped of 27,933 (CI
  ran the 2 real-clamd tests and skipped the 1 test that runs only as root); e2e 22 files, 33 tests; the live seam
  against the mocks 36 tests; accessibility 18 files, 558 tests; `docs:api`, `spec:trace --done-through=S6` (126
  requirements), the spec site, the conformance report check and the boot check. `docker.yml` passed on GitHub for
  the first time in run 42166052745 (on `3eeea8d`) and again in run 42170423045 (on `8d4eaf0`, 05:46:51–05:51:07
  UTC). Pull request #18 has no review (GitHub's API, 2026-11-06) and is not merged. Then, at the owner's request of
  2026-11-06, the IT assurance pack gained `docs/assurance/how-it-was-built.md`: the plan, build, test, verify cycle;
  fixes as experiments (reproduce, fix, the same test passing; mutation and revert-run-restore checks); adversarial AI
  review with skeptics and fact-checkers; the session gates; and the local gate and GitHub CI compared, with their
  shared limit, that the same AI wrote the tests both run, and what people still need to review and test. The other
  documents of the pack were refreshed to `8d4eaf0` and this CI result (commit counts, the commits after `main`, the
  review state, the image size on GitHub's runner), and D-116's amendment of 2026-11-06 records the change. All of it
  was written and fact-checked by AI agents against the repository and GitHub's read-only API; no person has
  reviewed it. No app code, spec, test or CI file changed after `8d4eaf0`.
- **2026-11-06 · After the merge: the upstream reports and the old library builds** — The owner merged pull
  request #18 (`38b1743`), and CI (run 42205391766) and `docker.yml` (run 42205391749) passed on `main`. At the
  owner's question "what if Lumi and H5P do not answer?", a workflow of ten AI agents (two code checks, three web
  researchers, and a skeptic or fact-checker for each) checked that HVL Interaktiv's own workarounds cover the
  findings of the two security reports without any upstream fix (they do, on every path
  checked), and the routes when a vendor is silent. The private drafts, held outside the repository, were
  corrected and given a dated plan for a vendor that does not answer (a second private channel, then a coordinator),
  which is kept with the drafts and needs a D-112 amendment before anything is published. The old library builds
  were closed out (S6 step 6; D-110's amendment of 2026-11-06). Found and left for the owner to decide: two ways
  in, `seed:libraries` and an admin's package import, skip the bundle's secret scan; re-seeding keeps an installed
  library of the same patch version; the scan misses some forms; no code checks clamd's `AlertExceedsMax`.
  Documentation only; no code changed.
- **2026-11-06 · The build-secret scan on every way in, and a clamd settings probe** — The owner asked for the gaps
  above to be fixed and a pull request opened. A workflow of eight AI agents built two workstreams in parallel, each
  reviewed by two adversarial reviewers (bypass and correctness; tests by mutation and revert-run-restore) and then
  fixed (D-110's two follow-up amendments of 2026-11-06, decided before the code). **The build-secret scan:** one
  rules file (`apps/server/src/h5p/libraries/libraryBuildSecrets.ts`, no imports, loaded by the bundle tool with
  Node 24's type stripping and by the server) now runs on the bundle, `seed:libraries` (every package before the
  first install, then the installed folder), an administrator's package import (400,
  `upload.package.librarySecrets` in nn, nb and en) and `npm run libraries:check`; it widens the old guard
  (lower- and mixed-case names, npm auth forms, URLs with a password under any name, credential shapes, escaped
  JSON) and allows in an environment dump only the 28 keys our minimal build produces. Review found and fixed a
  regression against the old guard (secret words inside upper-case names), a parser that swallowed the next name,
  a quadratic dump search, and the image's `inputs` stage missing the rules file (a test now reads that stage). The
  ten real packages and this machine's 77 library folders pass. **The clamd settings probe:** before the first scan,
  then at most once a minute and after a scan without a verdict, the server sends three streams built in code with
  a fresh nonce (a ZIP and a PDF that need a password, ZIPs nested 64 deep) and refuses every upload unless clamd
  answers each with its heuristic; `npm run clamd:check` runs it at deployment. Measured against a strict and a lax
  ClamAV 1.4.6: the lax one answers "OK" to all three; a fixed probe could be defeated by clamd's clean-file cache
  (hence the nonce); `MaxRecursion` must stay at most 65; an archive-only alert setting is caught by the PDF. CI gains
  a lax clamd service. Tests: the h5p, tools and malware suites, the upload integration tests against the services,
  and the real-clamd tests against both clamd containers; the full Docker smoke (`deploy/smoke`, image build, the
  seed step with the new checks, an upload scanned by the stack's clamd) passed on the final tree. Documentation: runbook §2 and §9, `clamav.md`, `docker.md`, READMEs, the Evaluator Guide, the glossary,
  the data inventory and the assurance pack's threat model and risk analysis.
- **2026-11-06 · The IT assurance pack after the merges** — At the owner's request, the pack (`docs/assurance/`) is
  refreshed to `43c6673`, `main` after pull requests #18 and #21 (D-116's amendment of 2026-11-06, after the merges):
  the merged facts and the runs on `main` replace "not merged"; pull request #21 is added where the pack lists evidence,
  with its 22 confirmed and fixed review findings (13 on the scan, 9 on the probe), which pull request #21's description
  on GitHub records; `npm run clamd:check`, `npm run libraries:check` and the build-secret scan are named in
  `architecture.md`, `test-environment.md` and `human-review.md`; the review estimates become about 37.5–41.5
  person-days; and line references into files that pull request #21 changed are corrected. Read through GitHub's API at
  18:44 UTC: CI run 42266303529 on `main` (`43c6673`) had passed, every step (17:57–18:44 UTC), and `docker.yml` run
  42266303382 had passed; the CI job logs' download host was refused by this container's proxy, so CI test counts were
  not read. Written and fact-checked by AI against the repository and GitHub's read-only API; no person has reviewed it.
  Documentation only; no app code, test, spec or CI file changed.
- **2026-11-13 · Third-party security detail moved out of the public documents** — At the owner's request, after a
  review of the public documents found that the substance of the two privately held security reports (one to H5P
  Group, one to Lumi) could be rebuilt from the decision log and from documents that repeated it. D-112's amendment of
  2026-11-13 sets the rule: for a weakness in someone else's software with no released fix, a public document names
  the component, the class of weakness and our own control, and nothing that helps to find, trigger, reproduce or
  fix it. Reworded to that rule: D-039, D-040, D-044, D-110 and D-112; `docs/upstream/` (README, release request);
  `docs/handoff/lumi-path.md`; the runbook, `clamav.md` and `docker.md`; DPIA input R39; the assurance pack
  (threat model, risk analysis, architecture, how-it-was-built, human-review); two tool READMEs; and this file. The
  assurance pack's line references into the decision log are corrected and the specification site is regenerated.
  The removed text is the owner's private record. Not changed: code, comments, tests and CI files; Git history keeps
  the earlier text, so the two reports go to the vendors without waiting. Written and checked by AI; no person has
  reviewed it. Documentation only.
- **2026-11-13 · mongoose updated for four new advisories** — `npm run check:audit` began to fail on every branch,
  `main` included, when four advisories for mongoose 9.0.0–9.11.3 were published, two of them high
  (GHSA-8332-j7wj-wjw4, GHSA-gg4r-jv3p-qx3c). mongoose comes with ltijs 7.0.7 (`^9.11.0`), which loads it but never
  connects (D-050); our code does not import it. With the owner's approval the lockfile is updated inside ltijs's
  range (`npm update mongoose`): mongoose 9.11.3 to 9.12.1, mongodb 7.7.0 to 7.8.0, bson 7.3.3 to 7.3.4, mquery
  6.0.0 to 6.0.1, sift 17.1.3 to 17.1.4 and @mongodb-js/saslprep 1.6.1 to 1.6.3. No manifest changed, and
  `docs/assurance/sbom.cdx.json` is regenerated. Checked locally: `check:audit`, `check:pins`, `check:licences`,
  `npm run sbom -- --check`, the `tools/sbom` and `tools/dependency-check` tests (51), and the LTI test folder
  against the local services (58 files, 393 tests). No app code or test changed.
- **Between S6's gate (2026-11-06) and the first repair (2026-11-20) · A security audit of the finished service
  (D-117)** — After the last planned session's gate, a security audit ran in three sittings: the first read the code,
  the second tested a running local copy, and the third, from 2026-11-20, repairs the findings as the steps below.
  Its register of findings is private and stays so: public text, this log included, names a finding only once it is
  repaired, as the rule the code then enforces and its requirement ID (D-117). This entry was added on 2026-11-30 at
  the owner's request, so the gap in this log is explained.
- **2026-11-20 · Security repairs, step 1 (D-117)** — First small step of the audit repairs, two fixes, each with a
  regression test that fails before the change and passes after:
  - Ownership and delete ordering (H5P-006, PROD-007, DATA-007): `PrismaContentStorage.addContent` is update-only
    when given an ID (404 when the row is gone, never a new row under the saver); a new `ContentDeleter`
    (`contentRouteGuards.ts`) runs the delete under the activity's write lock and writes a `content.delete` audit
    event. New files `h5p/storage/contentUpdate.ts`, `content/ContentDeleter.ts`, `content/contentRouteGuards.ts`,
    `test/content/deleteRace.int.test.ts`, `test/support/pausePoints.ts`; tests added to `contentStorage.int.test.ts`.
  - Cookie-name matching (AUTH-003): `parseCookieHeader` trims only SP and HTAB, so a name with a stray leading
    Unicode space is not read as the session cookie; tests in `sessionCookies.test.ts`.
  - D-117 added; the audit log's `content.delete` action recorded in `docs/privacy/DATA-INVENTORY.md`;
    `TRACEABILITY.md` and the spec site regenerated. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   11 checks passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (after regenerating TRACEABILITY.md)
  $ npx vitest run --project server                    26385 passed, 31 skipped; 2 failed in 5 files that need a
      privileged database (CREATEROLE), the seccomp PDF sandbox, or a free port — environment limits of this audit
      container, unrelated to the change (DATA-010, MAPPE-004, NFR-002); they pass in CI's provisioned environment
  ```
- **2026-11-20 · Security repairs, re-check of step 1 (D-117 amendment)** — Step 1's two commits were read again
  line by line and their tests re-run (`deleteRace.int.test.ts`, `saveRace.int.test.ts`,
  `contentStorage.int.test.ts`, `sessionCookies.test.ts`: 31 tests pass). The ownership and delete change stands as
  it is. Changed:
  - Cookie parser (AUTH-003): the trim of SP and HTAB around a pair is one pass over the pair (two index walks, no
    regular expression), so reading a Cookie header takes time in step with its length. New test `[AUTH-003] reads a
    pair in linear time, however long its run of spaces`; it fails on the earlier code and passes now. Which
    cookies are read and written is unchanged.
  - Wording: the cookie parser's comments, D-117 and the step-1 entry above now state the rule and its requirement
    ID only, as D-117 prescribes; D-117's sentence on which callers pass an ID is corrected (Lumi's second write of
    one save also passes the ID of the row that save has just written); `docs/privacy/DATA-INVENTORY.md` names
    `content.delete` beside the co-author events as holding a staff `User.id`. Spec site regenerated;
    `TRACEABILITY.md` is unchanged. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   11 checks passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npx vitest run --project server                    26386 passed, 31 skipped; 2 failed in 5 files, the same
      five as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this container,
      unrelated to the change; DATA-010, MAPPE-004, NFR-002)
  ```
- **2026-11-20 · Security repairs, step 2 (D-118)** — How uploaded packages and files are read. Five repairs, one
  commit each (and one small follow-up), each with a test that fails on the code before it and passes after (the
  time test of the style scan was checked against the earlier code on smaller inputs):
  - One reader for a package (SEC-005, SEC-003): `h5p/libraries/checkedPackageReading.ts` replaces the two Lumi
    functions that open an .h5p file, so a package is unpacked by the reader of the archive check
    (`security/zipEntryGuard.ts`): the checked entries under the checked names, each at its declared size, the
    total limit counted while writing, the file always closed. An entry that cannot be read, and a name that is at
    once a file and a folder, are answered 400 `upload.archive.unreadable`; a disk failure stays a server error.
    Installed for every editor in `H5pEditorFactory.ts`.
    Tests: `checkedPackageReading.test.ts`, `upstream/lumiPackageReading.test.ts` (pins where Lumi opens a
    package), `packageImportOpenFiles.int.test.ts`.
  - Readers let go of the package (SEC-005): `readEntryBytes` and `openEntryStream` in `zipEntryGuard.ts` are the
    only ways an entry is read; the manifest reader and the library secret scan use them. A refused or failed
    import leaves no open file and no upload folder (test helpers `support/openFiles.ts`, `support/damagedPackage.ts`).
  - File references follow the storage's name rule (SEC-005): `contentFileReferences.ts` refuses a reference to a
    carried file that `assertSafeObjectName` would refuse, before anything is unpacked; both S3 stores close the
    data they were handed when they refuse a name (`keyForUpload`). Tests in `packageManifest.test.ts`,
    `s3Objects.test.ts`.
  - A broken upload is cleaned up at once (SEC-005): `multipartUpload.ts` stops the file being written before it
    waits; `http/staleUploadFolders.ts` removes the server's own old upload folders at start (`main.ts`). Tests in
    `multipartUpload.test.ts`, `staleUploadFolders.test.ts`.
  - `url()` in SVG style text is found in one pass (SEC-001): `security/svg/cssUrlScan.ts` replaces the pattern in
    `svgRules.ts`, with the same answers (compared on 177 156 short texts) and time in step with the text's
    length. Tests: `cssUrlScan.test.ts`, `svgFinalCheck.test.ts`.
  - D-118 added; `TRACEABILITY.md` and the spec site regenerated. No spec change. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   11 checks passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins                                 6 manifests, every version pinned exactly
  $ npx vitest run --project server                    26411 passed, 31 skipped; 2 failed in 5 files, the same
      five as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this container,
      unrelated to the change; DATA-010, MAPPE-004, NFR-002)
  ```
- **2026-11-20 · Security repairs, step 3 (D-119)** — The SVG cleaning runs in a worker thread, within limits
  (SEC-001). One commit:
  - New in `security/svg/`: `svgPipeline.ts` (D-044's four steps, unchanged), `svgCleaningWorker.ts` (the worker's
    entry), `svgCleaningThread.ts` (starts it with the server's TypeScript loader and a heap limit) and
    `SvgCleaner.ts` (one file at a time; 5 seconds and 512 MB for one file, then `upload.file.svgTooComplex`;
    20 seconds of waiting, then `upload.file.svgCheckBusy`; the folder of the temporary copy is made and removed by
    the main thread). `SvgSanitizer.ts` hands every SVG to it, and `main.ts` starts the worker when the server
    starts. The two messages are in nn, nb and en.
  - Tests: `SvgCleaner.test.ts` (the rules, with a scripted worker) and `SvgCleaner.worker.test.ts` (the real
    thread: the time limit, the memory limit, the main thread goes on meanwhile, the output equals the steps' in
    the calling thread, and the worker starts in a process started as the server is and lets it end). The existing
    SVG, upload and import tests run unchanged, now through the worker; one test in `SvgSanitizer.test.ts` checks
    the steps directly, because it watches Lumi's sanitiser. A temporary test of the time limit was also run on
    the code before the change, where it fails.
  - Checked by hand as well, outside the gate: in the server image built on 2026-11-19, run with the hardening of
    `deploy/compose.app.yml` (read-only, uid 10001, no capabilities, the seccomp profile) and this source mounted,
    an ordinary file is cleaned, a slow one is refused after 5 seconds, the next file is cleaned, nothing is left
    in `/tmp`, and the process ends by itself. The full Docker smoke was not run for this step.
  - D-119 added and D-044 amended; `docs/ops/docker.md` names the worker's memory; `TRACEABILITY.md` and the spec
    site regenerated. No spec change. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   11 checks passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins                                 6 manifests, every version pinned exactly
  $ npx vitest run --project server                    26422 passed, 31 skipped; 2 failed in 5 files, the same
      five as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this container,
      unrelated to the change; DATA-010, MAPPE-004, NFR-002)
  ```
- **2026-11-20 · Security repairs, step 4 (D-120)** — Limits on a learner's saved state and on what an author
  sends. Two repairs, one commit each, one small follow-up and one fix to step 3; every new test fails on the code before
  and passes after:
  - Saved state (H5P-005): `userDataRoutes.ts` accepts only data type `state` and sub-content `0` or a UUID (400
    otherwise) and counts saves per learner and activity, 60 a minute (429 with `Retry-After`), before the body is
    read. `h5p/storage/learnerStateLimits.ts` holds the limits (20 states, 512 KB each, 1 MB together per learner,
    activity and course); `learnerStateWrites.ts` counts and stores in one transaction under a lock for that
    learner, activity and course, and refuses past a limit (413). The player's preload
    (`PrismaContentUserDataStorage.ts`) reads only states marked for it, at most 20 rows and 1 MB. Tests:
    `userDataLimits.int.test.ts`, `learnerStatePreload.int.test.ts`.
  - Uploads and imports (SEC-005, SEC-001): `ajaxRoutes.ts` counts an author's file uploads (120 in ten minutes) and
    package imports (20 in ten minutes) before the body is read, and makes further SVG files wait after three were
    refused as too complex in ten minutes; `http/h5pRouteLimits.ts` builds the counters on Redis, wired in
    `createH5pRuntime.ts`. Test: `uploadLimits.int.test.ts`.
  - Step 3's memory limit, held twice (SEC-001, D-119 amended): Node's limit for a worker thread is not in force in
    a process started with `--max-old-space-size`, so the main thread now also watches the worker's heap while a
    file is cleaned and stops it past the limit (`security/svg/svgCleaningLimits.ts`). Found when the memory test
    of step 3 ran in an environment with that flag; the test's input is now several times its limit, and a new
    test starts a process with the flag.
  - D-120 added; four Redis counters in `docs/privacy/DATA-INVENTORY.md`; `TRACEABILITY.md` and the spec site
    regenerated. No spec change. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   11 checks passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins                                 6 manifests, every version pinned exactly
  $ npx vitest run --project server                    26433 passed, 31 skipped; 2 failed in 5 files, the same
      five as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this container,
      unrelated to the change; DATA-010, MAPPE-004, NFR-002)
  ```

- **2026-11-20 · Security repairs, step 5 (D-121)** — Limits on stored xAPI statements and on what insight lists
  from them. Four repairs, one commit each; every new test fails on the code before and passes after:
  - A part's answer is stored only under a UUID (LTI-011, DATA-012): `xapi/xapiStatementRow.ts` discards a part's
    `answered` whose sub-content ID is not a UUID, the shape of H5P's sub-content IDs, and counts it as `invalid`
    in the batch's log line. Test: `xapiStatementRow.test.ts`.
  - A limit per day beside the one per minute (LTI-011): `xapi/XapiRateLimit.ts` counts 3 000 statements per
    learner and activity in 24 hours in a second Redis window, raised only by batches the minute's limit allowed;
    past it the batch is refused whole with 429 and `Retry-After`. Test: `xapiDayLimit.int.test.ts`.
  - The replay rule reads a window (DATA-012): `XapiStatementStore.replayHistory` reads the learner's latest 500
    rows for the activity in one indexed query and takes the rule's facts from them; the rule is unchanged. Test:
    `xapiReplayWindow.int.test.ts`.
  - Insight lists a question outside the current content only for *k* learners (INS-002, INS-006):
    `insight/aggregate/itemDifficulty.ts` lists such a question only when at least *k* learners answered it, most
    learners first and at most 50, in the view and in the CSV. Test: `unlistedItems.test.ts`.
  - D-121 added; one Redis counter in `docs/privacy/DATA-INVENTORY.md`; `TRACEABILITY.md` and the spec site
    regenerated. No spec change. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   11 checks passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins                                 6 manifests, every version pinned exactly
  $ npx vitest run --project server                    26440 passed, 31 skipped; 2 failed in 5 files, the same
      five as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this container,
      unrelated to the change; DATA-010, MAPPE-004, NFR-002)
  ```

- **2026-11-20 · Security repairs, step 6 (D-122)** — One insight view reads at most 200 000 stored statements,
  and the Innsikt tab says so when a period holds more. Two repairs, one commit each, and one test commit; every
  new test fails on the code before and passes after:
  - The read (INS-001, INS-009): `insight/data/readInsightStatements.ts` (new; the query moved out of
    `insightStatements.ts`) first asks the database whether the scope holds more than the limit, without a row
    leaving it, and refuses such a scope (`viewTooLarge`); below it the rows are read 10 000 at a time and made
    into the aggregators' statements as they arrive. `insight/http/insightView.ts` answers the refusal 422
    `insight.viewTooLarge` for the view and the CSV; the contract documents it. Tests:
    `insight/http/insightReadLimit.int.test.ts`, `api-contract/test/insightRoutes.test.ts`.
  - The tab (INS-001, UD-013, UD-030): `useInsightView.ts` has a state for the 422 answer and `InsightPanel.tsx`
    shows `insight.tooLarge` as an alert, keeping the period, version and course choices, also on the first view.
    Tests: `InsightTooLarge.test.tsx`, and one more scan in `a11y/axeInsight.a11y.test.ts`. Screenshots in `nn` at
    1280 px and 390 px were sent to the owner.
  - Measured here: a view of exactly 200 000 statements takes about 1 second and about 100 MB of heap; refusing a
    scope of 2 000 000 statements takes about 50 ms.
  - D-122 added; `TRACEABILITY.md` and the spec site regenerated. No spec change. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   11 checks passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins                                 6 manifests, every version pinned exactly
  $ npm run build                                      exit 0 (second run; the first stopped at a notice from the
      Next.js CLI)
  $ npx vitest run --project web                       616 passed
  $ npx vitest run --project api-contract              97 passed
  $ npx vitest run … a11y/axeInsight, keyboardJourneys 15 passed
  $ npx vitest run … e2e/insightInCanvas, journeySeminarInsight   2 passed
  $ npx vitest run --project server                    26443 passed, 31 skipped; 2 failed in 5 files, the same
      five as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this container,
      unrelated to the change; DATA-010, MAPPE-004, NFR-002)
  ```

- **2026-11-21 · Security repairs, step 7 (D-123)** — What a saved activity may contain, and two decisions of the
  owner. Three repairs, one commit each; every new test fails on the code before and passes after:
  - A save stores only what the semantics describe (SEC-008, H5P-002): `h5p/semantics/semanticsConformance.ts`
    and `fileValueConformance.ts` (new) fit the parameters to their semantics at the end of
    `SubContentPolicy.enforce`, as H5P's own validator does: keys no field list names are removed at every level,
    and numbers, booleans, selects and file values get their field's type. `paramsWalker.ts` reads a single-field
    group in its one stored form. The refusals run first and are unchanged. Tests:
    `semanticsConformance.test.ts`, `semanticsConformance.property.test.ts`, `fileValueConformance.test.ts`,
    `realTypesConformance.int.test.ts` (the ten real types: new, edited and copied saves),
    `realPatternConformance.test.ts` (every pattern skeleton passes unchanged).
  - Three more types are not accepted as sub-content (H5P-002): `H5P.AudioRecorder`, `H5P.TwitterUserFeed` and
    `H5P.Questionnaire` join `H5P.DragQuestion` in `removeDragQuestion.ts`; six other sub-content types stay.
    Test: `excludedSubContent.test.ts`.
  - Production runs with the web app (LTI-006): `config/productionChecks.ts` refuses `WEB_APP=off` under
    `NODE_ENV=production`. Test: `productionChecks.test.ts`.
  - Two existing tests updated to the rule: unstorable text under a key no field defines goes with the key
    (`http/contentInput.int.test.ts`), and the "Rights of use" dialog shows only what a field defines
    (`http/player.browser.int.test.ts`).
  - D-123 added, with the owner's two decisions of 2026-11-21; spec 01 §3 names the three types;
    `TRACEABILITY.md` and the spec site regenerated. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   11 checks passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins                                 6 manifests, every version pinned exactly
  $ npx vitest run --project web                       616 passed
  $ npx vitest run --project api-contract              97 passed
  $ npm run test:e2e                                   31 passed, 1 skipped; 2 files failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests) and journeyGovernance (passed when run again alone)
  $ npx vitest run --project server                    26477 passed, 31 skipped; 4 failed in 7 files: the same
      five files as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this
      container; DATA-010, MAPPE-004, NFR-002), and two tests that expected values under keys no field defines to
      be kept (`http/contentInput`, `http/player.browser`), updated to the rule and passing (11 tests)
  ```

- **2026-11-21 · Security repairs, step 8 (D-124)** — The player and the editor are handed fitted content,
  whatever the stored row or an uploaded package holds. Two repairs, one commit each; every new test fails on the
  code before and passes after:
  - The player (SEC-008, H5P-004): `h5p/semantics/playedParams.ts` (new) wraps the player's `render`, so every
    page carries its activity's parameters after D-123's fitting; the row is not rewritten, and what could be
    stored still plays. Tests: `playedParams.test.ts`, `playedParams.int.test.ts` (real types).
  - The editor (SEC-008, SEC-005, H5P-006, PROD-012): `h5p/semantics/editorFormParams.ts` and
    `h5p/editorFormReads.ts` (new) clean what the editor's form is handed when an activity is opened and when a
    package is uploaded: fitted, text as on save, and a quote in plain text and title data in the form the editor
    writes into `value="…"`. `h5p/libraries/packageContentCheck.ts` (new) refuses a package whose content cannot
    be read with 400 before the importer reads it. Tests: `editorFormParams.test.ts`,
    `editorFormParams.int.test.ts`, `editorQuotedText.browser.int.test.ts` (a label with a double quote, cut off
    at the quote before, is shown whole).
  - Two pattern test files (`placeholderMarker.browser`, `skeletonCreation.browser`) asserted what is stored
    through the editor's `getContent`, which now answers with the editor's form; they read the row through
    `test/support/storedContent.ts` (new).
  - BranchingScenario's editor was checked in a browser with and without the `contentId` D-123 removes: the same
    five nodes, no error, and it saves.
  - D-124 added; `TRACEABILITY.md` and the spec site regenerated. No spec change. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   11 checks passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins                                 6 manifests, every version pinned exactly
  $ npx vitest run --project web                       616 passed
  $ npx vitest run --project api-contract              97 passed
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26496 passed, 31 skipped; 5 failed in 7 files: the same
      five files as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this
      container; DATA-010, MAPPE-004, NFR-002), and three tests in two pattern files that read stored content
      through the editor's `getContent`, updated to read the row itself and passing (23 tests in the two files)
  ```
- **2026-11-21 · Security repairs, step 9 (D-125)** — A web-app page is framed by nothing, a player page frames
  only outside media, and three controls ask before they act. Two repairs, one commit each; every new test fails
  on the code before and passes after:
  - Framing (DATA-011, LTI-003): `web/webRoutes.ts` sends a web-app page without a Canvas launch with
    `frame-ancestors 'none'` and `X-Frame-Options: DENY`; a page with a launch keeps our origin and
    `CANVAS_ORIGINS`. `http/h5pPageCsp.ts`: a player page's `frame-src` lists `EXTERNAL_MEDIA_ORIGINS` only
    (`'none'` without any); the editor page keeps `'self'`. Tests: `webRoutes.int.test.ts`, `h5pPageCsp.test.ts`,
    `portalPageFraming.browser.int.test.ts` (new: a browser refuses a web-app page in a frame of a page with the
    player's policy and of one with the editor's, and opens it directly).
  - The question (PROD-007, UD-006): `components/ConfirmDialog.tsx` (new, on the existing `Dialog`) asks before
    «Gjer om til utkast» (`CheckPanel.tsx`, with `useUnpublish.ts`), «Fjern» and «Fjern meg»
    (`CoAuthorSection.tsx`) and «Ta ut av innhaldsbanken» (`BankUnlistButton.tsx`, new). The first press sends
    nothing; «Avbryt» and Escape send nothing and return focus to the control. Texts in nn, nb and en. Tests:
    `AskBeforeActing.test.tsx` (new, 8 tests), the six test files that press these controls now answer the
    question (`test/support/confirmQuestion.ts`), and the «Fjern meg» keyboard journey answers it by keyboard
    with an axe scan of the open question (`keyboardStudioJourneys.a11y.test.ts`).
  - Screenshots of the three questions in nn at 1280 px and 390 px were sent to the owner (none committed).
  - D-125 added; `TRACEABILITY.md` and the spec site regenerated. No spec change. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   11 checks passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins                                 6 manifests, every version pinned exactly
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run build                                      exit 0
  $ npx vitest run --project web                       624 passed
  $ npx vitest run --project api-contract              97 passed
  $ npm run test:a11y                                  559 passed (18 files)
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26504 passed, 31 skipped; 2 failed in 5 files: the same
      five files as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this
      container; DATA-010, MAPPE-004, NFR-002)
  ```
- **2026-11-21 · Security repairs, step 10 (D-126)** — One activity's parameters have a size limit, checked
  before anything reads them, and three steps of a save read long input in time that follows its length. Three
  repairs, one commit each; every new test fails on the code before and passes after, except the bound tests that
  hold on both:
  - The limits (SEC-005, PROD-012): `h5p/semantics/contentBudget.ts` and `markupDepth.ts` (new). Parameters and
    metadata: 4 000 000 characters and 200 000 values in all, one text 200 000 characters with at most 100 tags
    open at once (counted by htmlparser2 itself, fed in pieces), a key 256 characters, a library name 255. Past a
    limit: 400 `hvl:content-too-large` with a message in nn, nb and en. Checked first on a save, a copy and a paste
    (`http/routes/contentSaveBodies.ts`, new), on every save in `SubContentPolicy`, on import
    (`packageManifest.ts`) and on opening (`editorFormParams.ts`). A save request is at most 6 MB. Tests:
    `markupDepth.test.ts`, `contentBudget.test.ts`, `http/contentBudget.int.test.ts` (eight doors and bounds).
  - Lists (SEC-008): the fitting step cuts a list to its field's `max`, and writes a long list back item by item.
    Tests: `semanticsConformanceLists.test.ts`, and an Interactive Book with 51 chapters stored with 50
    (`realTypesConformance.int.test.ts`).
  - Three steps (PROD-013, H5P-002): the test for a library and its version, the comparison of two text lists,
    and the trim of a drag word. A stored version past the limits counts as a structural change. Tests:
    `libraryReferences.test.ts`, `structuralChange.test.ts`, `answerMarkup.test.ts`, `LearnerStateGate.test.ts`.
  - D-126 added; SEC-005 in spec 01 has an "Amended" line; `TRACEABILITY.md` and the spec site regenerated.
    Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   11 checks passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins                                 6 manifests, every version pinned exactly
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npx vitest run --project web                       624 passed
  $ npx vitest run --project api-contract              97 passed
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26556 passed, 31 skipped; 2 failed in 5 files: the same
      five files as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this
      container; DATA-010, MAPPE-004, NFR-002)
  ```
- **2026-11-21 · Security repairs, step 11 (D-127)** — The validator reads only content within the limits for
  one activity, in time that follows its size, and a slow pattern is a lint error. Four repairs, one commit each;
  every new test fails on the code before and passes after, except the tables of unchanged verdicts, which hold
  on both:
  - The guard (UD-020, SEC-005, PROD-003): `content/boundedValidator.ts` (new), built into the publish flow's
    dependencies (`content/publishingDeps.ts`): content past a limit of D-126 gets the one error finding `V-SIZE`
    and is not read; the findings list, publishing and the mappe share it. `CONTENT_LIMITS.pathCharacters`: the
    paths of all values together are at most 50 000 000 characters. Tests: `boundedValidator.test.ts`,
    `boundedValidator.int.test.ts`, `contentBudget.test.ts`.
  - Two rules (UD-021, PED-020): V-LINK-TEXT trims a link text by stepping in from each end; PED-H10 tallies a
    book's chapters in one pass. Tests: `linkTextRule.test.ts`, `chapterInteractionHint.test.ts`.
  - One parse per text (UD-020): a reader kept for one validation run (`richText.ts`, `rule.ts` `ruleScope`); the
    walk and every rule read through it. Tests: `richTextReader.test.ts` (every fixture, no text parsed twice).
  - The lint rule (NFR-004, NFR-002): `eslint-plugin-regexp` 3.3.3 (development only) with its two rules for
    patterns that cost more than the text they read, as errors for `apps/server/src`, `apps/web/src` and
    `packages/*/src`; the five places it found are rewritten and give what they gave. Tests:
    `lint/slowPatterns.test.ts` and the tests of the five.
  - Also: the API documentation builds without warnings again (`npm run docs:api`: two listener signatures
    described, one Prisma type listed), and the accessibility conformance report is regenerated from its sources
    (`npm run a11y:report`). Both are CI steps; the gate below now runs them.
  - D-127 added; UD-020 in spec 03 and SEC-005 in spec 01 have an "Amended" line; `TRACEABILITY.md` and the spec
    site regenerated. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       624 passed
  $ npx vitest run --project api-contract              97 passed
  $ npx vitest run --project tools                     529 passed
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             202 passed
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26679 passed, 31 skipped; 2 failed in 5 files: the same
      five files as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this
      container; DATA-010, MAPPE-004, NFR-002)
  ```
- **2026-11-21 · Security repairs, step 12 (D-128)** — New activities, the planner and the mappe have a limit per
  person, and the planner and the mappe do their work in bounded portions. Three repairs, one commit each; every
  new test fails on the code before and passes after:
  - Limits (PROD-007, PED-031, MAPPE-001): per person per ten minutes, 60 new activities (the editor's and the
    patterns' together), 120 planner requests, 120 mappe previews and exports together; past a limit 429
    `hvl:rate-limited` with `Retry-After`. `http/h5pRouteLimits.ts`, `learningDesign/http/studioRouteLimits.ts`
    (new); the counters are in `docs/privacy/DATA-INVENTORY.md` and the 429s in the contract's route lists. Tests:
    `http/creationLimit.int.test.ts`, `learningDesign/http/studioRouteLimits.int.test.ts`.
  - Planner (PED-031): `plannerGrid.ts` builds the grid in one pass; `plannerSource.ts` reads the 300 most
    recently changed activities of the course, and the answer's new `moreActivities` says when there are more; the
    page then says how many it shows (nn, nb, en). Tests: `plannerGrid.test.ts`, `plannerRoutes.int.test.ts`,
    `PlannerView.test.tsx`, and an axe scan of the planner with its note (`axeStudioViews.a11y.test.ts`).
  - Mappe (MAPPE-001, MAPPE-002): the selected activities are listed without their parameters, and each
    activity's parameters are read, checked and let go before the next one's; the universal design status lists
    the first 50 findings of an activity and says so when there are more. Tests: `mappeOneAtATime.test.ts`,
    `mappeView.test.ts`.
  - Screenshots of the planner with its note in nn at 1280 px and 390 px were sent to the owner (none committed).
  - D-128 added; PED-031, MAPPE-001 and MAPPE-002 in spec 04 have an "Amended" line; `content/mappe/README.md`
    names the 50; `TRACEABILITY.md` and the spec site regenerated. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       625 passed
  $ npx vitest run --project api-contract              97 passed
  $ npx vitest run --project tools                     529 passed
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             202 passed
  $ npm run test:a11y                                  561 passed (18 files)
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26691 passed, 31 skipped; 2 failed in 5 files: the same
      five files as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this
      container; DATA-010, MAPPE-004, NFR-002)
  ```

- **2026-11-21 · Security repairs, step 13 (D-129)** — A person from Canvas is known per platform registration,
  and launch input no platform sends is refused with 400. Two repairs, one commit each; every new test fails on
  the code before and passes after:
  - Identity (DATA-002, LTI-001, DATA-008, AUTH-005): the text the account hash and the learner pseudonym are
    derived from is `lti|<iss>|<client-id>|<sub>`, with the client ID of the registration the launch was
    validated against, in the launch, in a resumed request, in account linking and in the data-subject tool,
    whose input for a Canvas identity is now `{"issuer", "clientId", "sub"}`. `LTI_PLATFORMS` refuses an issuer or
    a client ID with `|` or a control character. Only test data existed (owner, 2026-11-21), so nothing is
    converted: the migration `20261121190000_lti_identity_per_registration` removes the Canvas identity rows made
    from the earlier text. Tests: `privacy/deriveLearnerKey.test.ts`, `auth/identity/subjectSources.test.ts`,
    `lti/launch/ltiAccount.int.test.ts` (two registrations of one issuer), `lti/launch/ltiIdentityTexts.test.ts`
    (the launch, linking and the tool derive one text), `lti/launch/onDeepLinking.test.ts`,
    `privacy/dsr/dataSubject.test.ts`, `config/envParsers.test.ts`.
  - Launch input (LTI-001, PROD-012, NFR-006): `lti/ltiInputText.ts` (new). A query or form field of the login
    and launch routes with a control character, a `sub` with one, or a stored claim the database cannot hold is
    400 `hvl:launch-malformed` with the «could not be opened from Canvas» page and a warning in the log, where
    it was a 500 and an error line; an issuer, client ID or nonce that no row could hold is "not found". A
    description on several lines still launches. Tests: `lti/ltiInputText.test.ts`,
    `lti/ltiMalformedInput.int.test.ts`, `lti/http/ExpressRouterHttpHandler.test.ts`,
    `lti/storage/ltiStorageRows.test.ts`.
  - D-129 added; LTI-001 in spec 02 and DATA-002 and DATA-008 in spec 05 have an "Amended" line; the data
    inventory, the DPIA input and `docs/ops/data-subject-requests.md` name the client ID; `TRACEABILITY.md` and
    the spec site regenerated. No page of the web app changed. Gate output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       625 passed
  $ npx vitest run --project api-contract              97 passed
  $ npx vitest run --project tools                     529 passed
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             202 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests). The first of two full runs also failed one
      assertion of journeyGovernance (PED-011: which requests a visitor's page makes), which passed alone
      and in the second run
  $ npx vitest run --project server                    26741 passed, 31 skipped; 2 failed in 5 files: the same
      five files as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this
      container; DATA-010, MAPPE-004, NFR-002)
  ```

- **2026-11-21 · Security repairs, step 14 (D-130)** — A request with an ltik reaches only what its launch's pages
  ask for, and a landing address with an ltik counts only from our own pages. Two repairs, one commit each;
  every new test fails on the code before and passes after:
  - What an ltik reaches (LTI-003, LTI-004, LTI-006, PROD-007, PROD-006): `lti/ltikScope.ts` (new) lists the
    methods and paths per kind of launch, default deny; `auth/requestPrincipal.ts` asks it for every request
    with an ltik and answers anything else with 403 `hvl:not-from-canvas` (nn, nb, en). A resource-link launch
    reaches the launched activity (state, xAPI, the Canvas editor's read and save, insight, score status); a
    Deep Linking launch no activity; listing, creating, deleting, downloading, copying, publishing and sharing
    need the portal session. The list was drawn from what the pages were recorded to ask. Tests:
    `lti/ltikScope.test.ts` (also pins which contract routes an ltik reaches), `lti/ltikScope.int.test.ts`,
    `auth/requestPrincipal.test.ts`; eleven existing files follow the new answer.
  - The landing address (LTI-003): `lti/landingLtik.ts` (new), used by `/app/play`, `/lti/play`, `/lti/edit` and
    `/lti/deeplink`: refused when `Sec-Fetch-Site` is present and not `same-origin`; without fetch metadata
    accepted only within ten minutes of the launch. Measured in Chromium: a launch's landing is `same-origin`.
    Tests: `lti/landingLtik.test.ts`, `lti/landingLtik.int.test.ts`; browser tests that hold an ltik arrive
    through `test/support/openLanding.ts`.
  - D-130 added; LTI-003, LTI-004 and LTI-006 in spec 02 and PROD-006 in spec 00 have an "Amended" line; the
    threat model (T-13, new T-17, risk 8), the glossary and the evaluator guide follow; `TRACEABILITY.md` and
    the spec site regenerated. No page of the web app changed its look. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       625 passed
  $ npx vitest run --project api-contract              97 passed
  $ npx vitest run --project tools                     529 passed
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             202 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  561 passed (18 files)
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26805 passed, 31 skipped; 2 failed in 5 files: the same
      five files as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this
      container; DATA-010, MAPPE-004, NFR-002)
  ```

- **2026-11-22 · Security repairs, step 15 (D-131)** — The portal's login, its answers and the save gate are
  closed to other sites' requests and to a second spelling of an ID. Four repairs, one commit each; every new
  test fails on the code before and passes after:
  - The save gate (PROD-003, H5P-006): the content routes read the activity ID in lower case
    (`contentIdParam`), `PublishedSaveGate` uses that spelling for its lock and lookup and refuses with 404 when
    it finds no activity. Tests: `content/publishedSaveIdentity.int.test.ts`.
  - Headers (AUTH-003, H5P-007, LTI-003): `ownAnswerHeaders` puts `no-store`,
    `Cross-Origin-Resource-Policy: same-origin` and the portal framing rule on `/api`, `/auth/session` and the
    H5P routes behind authentication; portal pages send `Cross-Origin-Opener-Policy: same-origin`, LTI pages do
    not. Tests: `http/securityHeaders.test.ts`, `http/ownAnswerHeaders.int.test.ts`, `web/webRoutes.int.test.ts`.
  - Feide login (AUTH-001, AUTH-003): `auth/feide/loginNavigation.ts` (new) lets only a page the person opened
    start a login; a page another site opened without a click, or a frame, gets a sign-in page with a button
    (nn, nb, en; axe-scanned in `a11y/axeServerPages.a11y.test.ts`); the callback is taken only as a page
    navigation and uses the pending login up only when its `state` is that login's (`LoginTransactions.peek`).
    Tests: `auth/feide/loginNavigation.test.ts`, `auth/feide/feideLoginStart.int.test.ts`,
    `auth/feide/loginTransactions.int.test.ts`. Screenshots of the sign-in page in nn at 1280 px and 390 px
    were sent to the owner (none committed).
  - Web app (AUTH-003): a portal request refused with `hvl:csrf-invalid` asks `/auth/session` once for the
    current token and is sent again (`apps/web/src/api/csrfRetry.ts`, new). Tests: `api/csrfRetry.test.ts`.
  - `e2e/journeyGovernance.e2e.test.ts` now waits for the page's requests before it counts the refused ones
    (PED-011); it had read the list too early in two earlier runs.
  - D-131 added; AUTH-001 and AUTH-003 in spec 02 and PROD-003 in spec 00 have an "Amended" line; the threat
    model (T-20, new T-43), the risk analysis (ROS-07) and the runbook's checklist record what hosting under
    `hvl.no` means for cookies; `TRACEABILITY.md` and the spec site regenerated. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       630 passed
  $ npx vitest run --project api-contract              97 passed
  $ npx vitest run --project tools                     529 passed
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             202 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26844 passed, 31 skipped; 2 failed in 5 files: the same
      five files as in step 1 (a privileged database, the seccomp PDF sandbox, a free port: limits of this
      container; DATA-010, MAPPE-004, NFR-002)
  ```

- **2026-11-22 · Security repairs, step 16 (D-132)** — The backup tool's own checks hold for any text. Two
  repairs in `tools/ops/`, in one commit; every new test fails on the code before and passes after:
  - Row counts (NFR-002): the dump's output is cut at the newline byte only (`newlineSplitter` in
    `toolProcess.mjs`), where `node:readline` also ended a line at U+2028 and U+2029 and so counted a row with
    such a character twice. The restore's summary names the tables whose counts differ (`differingTables`).
  - Content-file keys (NFR-002): `missingContentFiles` reads the keys as hex, so a key with a bar or a line
    break is compared as it is.
  - Tests: `tools/ops/test/newlineSplitter.test.mjs`, `backupUnusualText.test.mjs` (a round trip of rows with
    U+2028, U+2029 and U+0085 and of keys with a bar and those characters; a key with a line break against the
    database alone, as the storage emulator accepts none), `backupRestoreChecks.test.mjs` (the named table).
  - D-132 added; NFR-002 in spec 00 has an "Amended" line; the runbook's restore step and `tools/ops/README.md`
    follow; `TRACEABILITY.md` and the spec site regenerated. Only `tools/ops/` and documents changed, so the
    server, web, browser and accessibility suites were not run again (their last full run is step 15's). Gate
    output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project tools                     536 passed (70 files)
  ```

- **2026-11-22 · Security repairs, step 17 (D-133)** — The server starts strictly and fails loudly. Three
  repairs, one commit each; every new test fails on the code before and passes after:
  - Start-up rules (DOC-008, DATA-002, AUTH-001, LTI-001, DATA-009): `NODE_ENV` has no default, so a missing or
    empty mode stops the start; off a local address (`localhost`, `.localhost`, 127.0.0.0/8, `[::1]`) the key
    rules and the https rules hold in every mode (`config/publicAddressRules.ts`, new; the rules themselves
    moved to `config/keyStrengthRules.ts` and `config/httpsRules.ts`); production refuses `DEBUG` and
    `NODE_DEBUG` (`config/debugOutput.ts`, new). Tests: `config/env.test.ts`,
    `config/publicAddressRules.test.ts`, `config/debugOutput.test.ts`.
  - Faults (NFR-006, DATA-009, NFR-002): the app's chain ends in `http/lastResortError.ts` (new), which logs a
    fault after an answer has begun and closes the connection; `server/processFaults.ts` (new) turns an
    uncaught exception and an unhandled rejection into one `fatal` line and exit code 1;
    `server/serverProcess.ts` (new, the former `main()`) writes any failed start that is not a configuration
    problem as one `fatal` line and ends the process. The first start line names the mode, and a warning
    follows outside production. Tests: `http/lastResortError.test.ts`, `server/processFaults.test.ts` (also in
    a real process), `server/serverProcess.test.ts`, `server/main.smoke.test.ts`. The smoke test's «port
    already taken» case, which hung in this container because connected clients kept the process alive, now
    passes: the process ends itself.
  - Headers (SEC-004, LTI-003, AUTH-003, DATA-011): every response starts with
    `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, which each page replaces; answers
    about the signed-in person keep `frame-ancestors 'self'` with `default-src 'none'`; the server's own start
    page has `form-action 'self'` plus Feide's origin; `HSTS_INCLUDE_SUBDOMAINS` (new, off by default) adds
    `includeSubDomains`. Tests: `http/securityHeaders.test.ts`, `http/pages/portalPages.test.ts`; the stand-in
    frame pages of `test/web/webTestServer.ts` now say who may frame them, as the real pages do.
  - D-133 added; NFR-006 (spec 00), DATA-009 and DATA-002 (spec 05), AUTH-001 and LTI-003 (spec 02) and SEC-004
    (spec 01) have an "Amended" line; the threat model (A2, T-06, T-42, T-130), the runbook's start, monitoring
    and checklist sections, `docs/ops/clamav.md`, the architecture pack and `.env.example` follow;
    `TRACEABILITY.md` and the spec site regenerated. No page of the web app looks different, so no screenshots.
    The suites below ran on the three repair commits; a later commit only gave one type its own TSDoc
    (`ProblemOutput`), after which typecheck, the API docs and that file's tests ran again. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       630 passed
  $ npx vitest run --project api-contract              97 passed
  $ npx vitest run --project tools                     536 passed (70 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             202 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26867 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004). The free-port case of earlier steps passes now.
  ```

- **2026-11-22 · Security repairs, step 18 (D-134)** — Limits for the deployment: the sum of what the earlier
  steps limited one by one, and what happens when the server stops. Four repairs, one commit each; every new test
  fails on the code before and passes after:
  - Memory line (NFR-002, NFR-006, NFR-007): `server/memoryBudget.ts` (new) writes one start line,
    `memory limits`, with the container's limit, the heap limit and what the server may use beside its heap, and
    warns when production has no limit or the limit is below the need. Tests: `server/memoryBudget.test.ts`,
    `server/main.smoke.test.ts`.
  - The app stack (NFR-007, NFR-002): `deploy/compose.app.yml` gives the app `restart: unless-stopped` and a
    memory limit of 5 GiB with no swap beyond it; `tools/deploy-check/resourceRules.mjs` (new) holds the file to
    it. Tests: `tools/deploy-check/test/resourceRules.test.mjs`. The smoke test (`deploy/smoke/`) now reads the
    server's memory line inside the container, stops the server process once and waits until the app answers
    again; it ran here and passed (194 s: limit 5 120 MiB, need 3 904 MiB, no warning; restart count 1).
  - Insight (INS-001, INS-009): a view is read and counted inside a gate (`infra/BoundedGate.ts`,
    `insight/InsightViewGate.ts`, new): two at once, twenty waiting, and past that 503 `insight.busy` with
    `Retry-After`, in nn, nb and en; the contract documents it for the view and the CSV. Tests:
    `infra/boundedGate.test.ts`, `insight/http/insightBusy.int.test.ts`, the contract's `insightRoutes.test.ts`.
  - Saved state (H5P-005): the save route takes a turn before its body is read
    (`http/routes/stateSaveGate.ts`, new): eight at once, two hundred waiting, and past that 429
    `hvl:rate-limited` with `Retry-After`. Tests: `http/stateSaveGate.test.ts`. Measured before the change: a
    saved state at the size limit is kept nowhere after its request, but needs several megabytes while its form
    body is read, and 150 of them at the same moment ran a process with a 256 MB heap limit out of memory; with
    the gate all 150 were stored.
  - D-134 added, with the measured figures; NFR-002 and NFR-007 in spec 00 have an "Amended" line;
    `docs/ops/docker.md` has the memory budget, the runbook asks for a limit and a restart rule where the
    container runs and names the new alerts; the threat model (T-114) and the risk analysis (ROS-07) follow;
    `TRACEABILITY.md` and the spec site regenerated. No page of the web app looks different, so no screenshots.
    Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       630 passed
  $ npx vitest run --project api-contract              98 passed
  $ npx vitest run --project tools                     541 passed (71 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             202 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26881 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 194 s
  ```

- **2026-11-22 · Security repairs, step 19 (D-135)** — Next.js is pinned at 16.4.6 (the owner's decision of
  2026-11-22 to make the update now). One change, in one commit:
  - Pins (SEC-007): `next` 16.4.2 → 16.4.6 in `apps/web` and `apps/server`, `@next/eslint-plugin-next` with it,
    all exact; the lock file changed in Next.js's own packages only. `npm audit` listed seven moderate advisories
    for `next` before and lists none after. The first run of `npm run build` passes, where the framework's own
    notice about its version stopped it before.
  - Re-checked (LTI-003): the router files `apps/web/src/features/lti/ltikFromAddress.ts` depends on are byte for
    byte the same in both versions; its `UPSTREAM:` pointer names the new tag.
  - No new test: the step adds no behaviour. Screenshots of five public pages in nn at 1280 px and 390 px are
    pixel for pixel the same before and after, so none was sent.
  - D-135 added, with a pointer under D-068; the architecture pack names the new version;
    `docs/assurance/sbom.cdx.json` and the spec site regenerated. Gate output:

  ```
  $ npm run build                                      exit 0 (first run)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run sbom -- --check                            current (477 npm packages)
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       630 passed
  $ npx vitest run --project api-contract              98 passed
  $ npx vitest run --project tools                     541 passed (71 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             202 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26881 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 283 s (image built with 16.4.6)
  ```

- **2026-11-22 · Security repairs, step 20 (D-136)** — The insight CSV a teacher downloads follows its language,
  quotes and guards every field, and carries no ID that learners chose. One code commit:
  - The file's form (INS-009, PROD-012): in nn and nb `;` between the fields and a decimal comma, in en `,` and a
    point, as the spreadsheet programs of each language read a file (`insight/http/insightCsvFields.ts`, new;
    `insight/http/insightCsvText.ts`). Every field is quoted. A formula character (`=`, `+`, `-`, `@`) gets a
    `'` wherever a cell could start: at the start of a field and after every `;`, `,`, tab and line break inside
    it, so a program that splits at another character than the writer's finds no cell that begins a formula.
    Tests: `insight/http/insightCsvFields.test.ts`, `insightCsvFields.property.test.ts` (generated texts),
    `insightCsvText.test.ts`; the routes' tests read each file with its own separator.
  - No learner-chosen ID (INS-009, INS-006): a question that is not in the activity's current content is written
    with an empty `item` and a neutral name («Spørsmål 3 (ikkje i aktiviteten no)», in nn, nb and en); a question
    of the activity keeps its ID (`insight/export/insightCsvRows.ts`). Test: `insight/unlistedItems.test.ts`.
  - The contract describes the file's form per language. D-136 added; INS-009 in spec 05 has an "Amended" line;
    the threat model has a row for it (T-104); `TRACEABILITY.md` and the spec site regenerated. No page of the
    web app looks different, so no screenshots. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       630 passed
  $ npx vitest run --project api-contract              98 passed
  $ npx vitest run --project tools                     541 passed (71 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             202 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26888 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```

- **2026-11-22 · Security repairs, step 21 (D-137)** — A save that changes an answer key starts a new content
  version, so insight never shows answers that were judged against one key under another key's marks. Two code
  commits:
  - The save step (PROD-013, INS-003, INS-006): a save of an existing activity with the same structure and
    another answer key raises `H5PContent.version` in the statement that writes the new parameters and keeps
    every learner's saved state; the author is asked nothing (`learningDesign/safeEditing/LearnerStateGate.ts`,
    `h5p/storage/contentVersionRaiseWrite.ts`, new, `h5p/storage/contentUpdate.ts`). The key is read with
    insight's own readers (`insight/content/answerKeys.ts`, new): a choice question's `correct` marks, and per gap
    of a Blanks or DragText task the accepted answers and whether case counts; texts, tips, feedback and the
    order of a gap's alternatives are no part of it. Tests: `insight/answerKeys.test.ts`,
    `h5p/contentVersionRaiseWrite.test.ts`, `learningDesign/safeEditing/LearnerStateGate.test.ts`, and through the
    save route on the real MultiChoice and Blanks, with insight after the save,
    `learningDesign/safeEditing/answerKeyVersions.int.test.ts`.
  - The Innsikt tab (INS-003): the note for an older version says that the options or the answer key may have
    changed (nn, nb, en). Screenshots in nn at 1280 px and 390 px were sent to the owner; none is committed.
  - D-137 added; PROD-013 in spec 00 and INS-003 in spec 05 have an "Amended" line; the threat model (T-100) and
    R3 in `docs/privacy/DPIA-INPUT.md` follow; `TRACEABILITY.md` and the spec site regenerated. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       630 passed
  $ npx vitest run --project api-contract              98 passed
  $ npx vitest run --project tools                     541 passed (71 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             202 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26909 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```

- **2026-11-22 · Security repairs, step 22 (D-138)** — Who can be one of the *k* learners behind a number in
  insight is narrowed where statements arrive (the owner's decisions of 2026-11-22). Two code commits:
  - Whose play is recorded (LTI-011, DATA-012, INS-006, LTI-004): one rule (`xapi/learningDataScope.ts`, new) for
    the ingestion (`xapi/XapiIngest.ts`) and, through the actor, the player page's xAPI bridge
    (`h5p/render/xapiBridgeConfig.ts`): in the portal a learner who is an HVL member, in Canvas a launch with the
    context role `Learner` (`lti/LtiRoleMapper.ts` `isLtiLearner`, `lti/launchFacts.ts`), and Canvas's test
    student, flagged as before. A learner from another Feide organisation, an observer and a launch without roles
    play as before and store no statement; their saved state is kept. Tests: `xapi/learningDataScope.test.ts`,
    `xapi/xapiRecordedLearners.int.test.ts`, `lti/LtiRoleMapper.test.ts`, `lti/launchFacts.test.ts`,
    `auth/principalToH5pActor.test.ts`, `h5p/render/xapiBridgeConfig.test.ts`.
  - A version that is no longer current takes no new learner (INS-006, PROD-013): a batch naming an older version
    is stored only for a learner who already has a statement under that version in that context
    (`xapi/XapiStatementStore.ts` `hasRowsIn`); any other is answered 202 and stores nothing, counted in the log.
    Tests: `xapi/xapiRecordedLearners.int.test.ts`, `xapi/xapiIngest.int.test.ts`.
  - The privacy notice (DATA-006) tells a person from another institution what is and is not stored (nn, nb, en;
    `apps/web/test/features/privacyNoticeGuests.test.ts`). Screenshots in nn at 1280 px and 390 px were sent to
    the owner; none is committed.
  - D-138 added; LTI-004 and LTI-011 in spec 02 and INS-006 and DATA-012 in spec 05 have an "Amended" line; in
    `docs/privacy/DPIA-INPUT.md` R37, R40 and R4 are updated and R41 (learners who cooperate with the reader of
    insight) is new, held to the code by `privacy/dpiaRecordedLearners.test.ts`; the threat model follows;
    `TRACEABILITY.md` and the spec site regenerated. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       635 passed (99 files)
  $ npx vitest run --project api-contract              98 passed
  $ npx vitest run --project tools                     541 passed (71 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             202 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26931 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004); the three content tests added with the documents ran on their own and passed
  ```

- **2026-11-22 · Security repairs, step 23 (D-139)** — One activity's files have a limit, are kept under the
  stored ID, and a clean-up cannot fail a stored save. One code commit:
  - The limit (SEC-005, PROD-007): at most 200 MB and 1 000 files in one activity, what one imported package may
    bring. A save is checked before Lumi writes (`h5p/activityFileBudget.ts`, new, called from
    `h5p/editorSaveSteps.ts`): uploads, pasted files and kept files, each once; past the limit 413
    `hvl:activity-files-over-limit` with a message in nn, nb and en, and nothing is written. A duplicate saves
    through the editor and meets the same check. The storage holds the limit for every file it is given
    (`h5p/storage/activityFileRoom.ts`, new, in `PrismaContentStorage.addFile`) and removes a file that took an
    activity past its bytes. Tests: `h5p/activityFileBudget.test.ts`, `h5p/HvlH5PEditorFiles.test.ts`,
    `h5p/activityFileLimits.int.test.ts`.
  - Files under the stored ID (H5P-004): `h5p/storage/S3ContentFileStore.ts` writes the ID in lower case into
    every key, a second guard beside D-131's at the routes. Test: `h5p/activityFileLimits.int.test.ts`.
  - The clean-up after a stored save (H5P-006): a failure is logged by its kind and the save is answered as
    stored. Test: `h5p/HvlH5PEditorFiles.test.ts`.
  - D-139 added; SEC-005 in spec 01 and PROD-007 in spec 00 have an "Amended" line; the threat model (T-33)
    follows; `TRACEABILITY.md` and the spec site regenerated. No page of the web app looks different, so no
    screenshots. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       635 passed (99 files)
  $ npx vitest run --project api-contract              98 passed
  $ npx vitest run --project tools                     541 passed (71 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             202 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26949 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```

- **2026-11-23 · Security repairs, step 24 (D-140)** — A text field without a tag list is plain text, a link
  address cannot leave its attribute, and the H5P pages allow no inline script. One code commit:
  - Plain text (SEC-008): `h5p/semantics/lumiTextSanitizer.ts` is the one rule for a text value, Lumi's for a
    field with `tags` and no markup for any other. `SubContentPolicy` cleans every text field on a save, the
    player page makes such a value plain when it holds a `<` (`playedParams.ts`), and the editor's form goes
    through the same rule. A text past its field's `maxLength` is cut as plain text and ends whole
    (`textLengthCut.ts`, new). Tests: `h5p/semantics/lumiTextSanitizer.test.ts`, `textLengthCut.test.ts`,
    `plainTextFields.test.ts`, `realTypesPlainText.int.test.ts` (the ten real types: 544 plain fields in their
    examples, none changed by the rule).
  - Link address (SEC-008): `linkAddressConformance.ts` (new), called by `semanticsConformance.ts`, on a save,
    on the player page and in the editor's form. Test: `h5p/semantics/linkAddressConformance.test.ts`.
  - The pages (H5P-009, DATA-011): `h5pIntegration.js`, `editorPage.js` and the xAPI bridge read their data
    block only from the JSON script in the page's head; `script-src` is `'self'` without the hash of Core's
    inline script, and `h5p/render/coreInlineScripts.ts` is removed. Tests: `h5p/render/dataBlockScripts.test.ts`,
    the theme's `xapiBridgeConfigBlock.test.ts`, `http/h5pPageCsp.test.ts`; the browser tests of the ten types
    on the player and editor pages report no refused script.
  - One existing test expected the earlier stored form of a plain field
    (`content/publishedSaveRealTypes.int.test.ts`); it now expects plain text (a second commit).
  - D-140 added, with amendment lines under D-070 and D-115; SEC-008 and H5P-009 in spec 01 have an "Amended"
    line; the threat model (T-03), the architecture description, the human-review list, the evaluator guide and
    the server README follow; `TRACEABILITY.md` and the spec site regenerated. No page of the web app looks
    different, so no screenshots. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       635 passed (99 files)
  $ npx vitest run --project api-contract              98 passed
  $ npx vitest run --project tools                     541 passed (71 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             206 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   32 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    26988 passed, 31 skipped; 2 failed in 5 files: a
      privileged database (three files) and the seccomp PDF sandbox, limits of this container (DATA-010,
      MAPPE-004), and the expectation named above, corrected afterwards (its file re-run: 5 passed)
  ```

- **2026-11-25 · Security repairs, step 25 (D-141)** — A launch is finished by the browser that began it,
  requests before sign-in have a bound, and ltijs asks a platform only through our request handler. One code
  commit:
  - The last step of a launch (LTI-001, LTI-003): `lti/http/launchPostOrigin.ts` (new), called by
    `ExpressRouterHttpHandler` before ltijs reads the request, takes the post that carries ltijs's recovery token
    only with `Sec-Fetch-Site: same-origin` or, without that header, with an `Origin` that is exactly ours;
    ltijs's launch page is sent with `Referrer-Policy: same-origin` so a browser names our origin there
    (`ltiPageHeaders.ts`). Tests: `lti/http/launchPostOrigin.test.ts`, `lti/launchBrowserBinding.int.test.ts`,
    `e2e/ltiLaunchOwnPage.e2e.test.ts` (a launch in full Chromium without fetch metadata).
  - Error pages (LTI-003): every LTI error page loads the landing script, so an ltik leaves the address there too
    (`http/pages/messagePage.ts`, `lti/http/ltiErrorPages.ts`, `lti/pages/ltiStaticScripts.ts`, new).
  - Bounds before sign-in (LTI-001, DATA-007, NFR-006): `lti/http/launchRequestCeiling.ts` (new; 6 000 requests a
    minute per address fingerprint on ltijs's routes), `LtiCacheManager` keeps a platform's key set for a minute
    after a fetch, and `auth/audit/failureAuditBudget.ts` (new) bounds the audit rows of failed logins and
    launches (10 a minute per address, 300 in all; the rest counted in one log line). Tests:
    `lti/http/launchRequestCeiling.int.test.ts`, `auth/audit/failureAuditBudget.int.test.ts`,
    `lti/unknownKeyFetch.int.test.ts`, `lti/storage/LtiCacheManager.int.test.ts`.
  - What ltijs asks a platform (LTI-001, LTI-008): `lti/http/LtiOutboundRequests.ts` (new) replaces ltijs's
    request handler: the platforms' own origins only, no redirect, 10 seconds, 4 MB. Test:
    `lti/http/LtiOutboundRequests.test.ts`.
  - The test launch driver and the load scripts send `Sec-Fetch-Site: same-origin` on the last step, as a
    browser does. A second commit adds the TSDoc the API docs asked for in two of the new files.
  - D-141 added, with amendment lines under D-051, D-065 and D-131; LTI-001, LTI-003, LTI-007 and LTI-008 in
    spec 02 have an "Amended" line; the threat model (T-13, T-18, T-60, T-63, T-111), the architecture
    description, the data inventory (three Redis keys), the human-review list, the runbook, the evaluator guide
    and the server README follow; `TRACEABILITY.md` and the spec site regenerated. No page of the web app looks
    different, so no screenshots. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       635 passed (99 files)
  $ npx vitest run --project api-contract              98 passed
  $ npx vitest run --project tools                     541 passed (71 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             206 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   34 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27035 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```

- **2026-11-25 · Security repairs, step 26 (D-142)** — A logout and a cookie order follow the session, a Feide
  ID is read by one rule, typed text holds no hidden characters, and the editor endpoint takes known actions only.
  One code commit:
  - Logout (AUTH-003): `endPortalSession` clears the session cookie only for a live session it ended; a logout
    request without one gets the same redirect and changes nothing. Tests:
    `auth/session/portalSessionMiddleware.int.test.ts`, `auth/feide/feideLogout.int.test.ts`.
  - A dead session cookie (AUTH-003): `auth/session/staleCookieClearing.ts` (new) adds the order to delete it when
    the answer's headers are written, and only to an answer marked `no-store` or `private`; an answer a cache may
    keep (H5P core and library files, the web app's files under `/_next/static/`) never carries it. Tests:
    `auth/session/staleCookieClearing.test.ts`, `http/ownAnswerHeaders.int.test.ts`,
    `web/webAppStaleCookie.int.test.ts` (the built web app's real answers).
  - One Feide ID rule (AUTH-002, AUTH-005, DATA-008): `auth/identity/feideId.ts` and `auth/identity/asciiText.ts`
    (new): SP and HTAB trimmed, `A`–`Z` lower-cased, every other character as written, then the pattern. Used by
    the login's claims, `custom.feide_login`, the configured lists, the people search, the data-subject tool and
    the two guards; Feide group IDs are compared the same way. Tests: `auth/identity/asciiText.test.ts`,
    `auth/identity/feideId.test.ts`, `learningDesign/collaboration/peopleSearch.int.test.ts`.
  - Typed text (PED-030, PED-032, UD-022, PROD-007): `packages/api-contract/src/textRules.ts` (new) refuses
    control characters, the line and paragraph separators and the bidirectional controls in the learner purpose,
    the outcomes, the rationale, a reason for publishing (with its rule ID and path) and the people search; such a
    request is a 400. The web forms clean pasted text first (`apps/web/src/config/typedText.ts`, new). Tests:
    `packages/api-contract/test/textRules.test.ts`, `learningDesign/metadata/typedTextFields.int.test.ts`,
    `apps/web/test/config/typedText.test.tsx`.
  - Editor requests (H5P-002): `http/routes/ajaxRoutes.ts` answers a missing, repeated or unknown action with 400
    before any body is read. Test: `http/ajaxActions.int.test.ts`.
  - D-142 added, with amendment lines under D-054, D-057 and D-087; AUTH-002, AUTH-003 and AUTH-005 in spec 02,
    PED-030 and PED-032 in spec 04, UD-022 in spec 03, PROD-007 in spec 00 and H5P-002 in spec 01 have an
    "Amended" line; the threat model (T-02, T-05, T-21, new T-25), the glossary, the human-review list, the
    test-environment notes and the server README follow; open question Q32 added (which characters a Feide ID
    may hold, for HVL IT); `TRACEABILITY.md` and the spec site regenerated. No page of the web app looks
    different, so no screenshots. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       642 passed (100 files)
  $ npx vitest run --project api-contract              122 passed (15 files)
  $ npx vitest run --project tools                     541 passed (71 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             206 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   34 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27104 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```

- **2026-11-25 · Security repairs, step 27 (D-143)** — An uploaded `.json` file is checked in portions, an upload
  request carries few and small text fields, the library tool holds names and addresses to fixed forms, and
  authors take turns in the malware-scan queue. One code commit:
  - The `.json` check (SEC-002): `security/sniff/jsonSyntax.ts` and `security/sniff/jsonFileCheck.ts` (new) read
    the file 64 KB at a time and answer exactly as decoding and parsing the whole file did, without building it in
    memory; `security/sniff/textFormats.ts` uses them. Tests: `security/sniff/jsonSyntax.test.ts` (compared with
    `JSON.parse` on generated texts), `security/sniff/jsonFileCheck.test.ts` (portion boundaries; a 30 MB file in
    a process with a 64 MB heap).
  - Upload text fields (SEC-005): `http/multipartUpload.ts` takes at most 4 text fields of at most 64 KB each, a
    field name of at most 100 characters and 8 parts in all; a request past a limit is a 400 and leaves no folder,
    and no value is cut short and passed on. Tests: `http/multipartUploadFields.test.ts`,
    `http/uploadLimits.int.test.ts`.
  - Library sources (H5P-003): `tools/h5p-libraries/sourceRules.mjs` (new) holds a repository to
    `https://github.com/<owner>/<name>` and a machine name, a version, a ref and a commit to their forms before
    git runs or a folder is named; git gets them after `--`. Used by `resolveManifest.mjs`, `gitSource.mjs` and
    `fetchLibraries.mjs` (every line of the pin list); the image build copies the new file. Tests:
    `tools/h5p-libraries/test/sourceRules.test.mjs`, `resolveManifest.test.mjs`, `gitSource.test.mjs`,
    `manifest.test.mjs`, `tools/h5p-bundle/test/imageInputsStage.test.mjs`.
  - Scan turns (SEC-006): `security/malware/ScanTurns.ts` hands the free turns to the waiting authors in rotation;
    `security/malware/scanOwner.ts` (new) carries the author of an upload request, set in
    `http/routes/ajaxRoutes.ts`. Four scans at once and the time limit stay as they are. Tests:
    `security/malware/ScanTurns.test.ts`, `security/malware/scanOwner.test.ts`,
    `http/malwareScanTurns.int.test.ts` (a fake clamd, two authors).
  - An imported package in the editor (SEC-005, SEC-008): no change; a test states that its title data, its
    pieces' title data and its file settings arrive as plain text (`h5p/semantics/editorFormParams.int.test.ts`).
  - D-143 added, with amendment lines under D-043, D-078 and D-110; H5P-003, SEC-002, SEC-005 and SEC-006 in spec
    01 have an "Amended" line; the threat model (T-33, T-80, T-112), ROS-07, the architecture description, the
    ClamAV runbook, the tool's README and the server README follow; `TRACEABILITY.md` and the spec site
    regenerated. The tool was run for real: the tags of a repository read from GitHub, and a fetch from the cached
    checkouts packed the same ten packages (the same SHA-256 list). No page of the web app looks different, so no
    screenshots. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       642 passed (100 files)
  $ npx vitest run --project api-contract              122 passed (15 files)
  $ npx vitest run --project tools                     549 passed (72 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             206 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   34 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27124 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```

- **2026-11-26 · Security repairs, step 28 (D-144)** — A server that stands still is marked unhealthy within half a
  minute and says so afterwards, a Redis command fails at once while Redis cannot be reached, the image runs no
  code from a writable folder, the seccomp profile is Docker's default plus one rule, and a real purge run records
  its start. One code commit:
  - Health check and standstill (NFR-002): `deploy/compose.app.yml` gives a try 3 seconds, tries come every 5
    seconds, the third failed one counts, and failed tries in the first 120 seconds do not;
    `tools/deploy-check/resourceRules.mjs` holds the check short. `server/eventLoopWatch.ts` (new) writes one
    warning with two numbers when the event loop stood still for a second or more; `server/main.ts` starts and
    stops it with the jobs. Tests: `tools/deploy-check/test/resourceRules.test.mjs`,
    `server/eventLoopWatch.test.ts`.
  - Redis (H5P-004, LTI-011): `infra/redisClient.ts` creates the client without its offline queue and puts the same
    rule on transactions, which node-redis 4.7.1 leaves out; a command, a transaction or a script sent while the
    connection is down rejects at once and none is sent later. Test: `infra/redisOutage.int.test.ts` (a relay in
    front of the real Redis that is cut and restored).
  - Loader cache (NFR-007): `deploy/Dockerfile` sets `TSX_DISABLE_CACHE=1` in the runtime stage;
    `tools/deploy-check/deployRules.mjs` requires it and refuses a service that changes it. Tests:
    `tools/deploy-check/test/deployFiles.test.mjs`, `server/loaderCache.test.ts` (the pinned tsx writes nothing to
    the temporary area with the setting, and its folder without it).
  - Seccomp profile (MAPPE-004, NFR-007): `deploy/seccomp/chromium-sandbox.seccomp` (new) is the default profile of
    Docker Engine 29.9.2 with one rule added (`clone`, `setns`, `unshare`); Playwright's file is removed.
    `tools/deploy-check/seccompRules.mjs` (new) holds its hash and proves that without the rule it is Docker's
    file byte for byte. Test: `tools/deploy-check/test/seccompRules.test.mjs`.
  - Purge audit (DATA-007, DATA-003): `privacy/purge/retentionPurge.ts` writes `purge.run` with
    `outcome: "started"` and the plan's counts before a real run's first change. Tests:
    `privacy/purge/retentionPurgeCutShort.int.test.ts` (new), `retentionPurge.int.test.ts`,
    `retentionPurgeJobRetry.int.test.ts`; the two tests that list every audit row of a deployed database
    (`privacy/operationsClis.int.test.ts`, `e2e/learnerDataRights.e2e.test.ts`) expect the extra row and cannot
    run in this container (privileged database).
  - The Docker smoke test has two new checks (`deploy/smoke/smokeRuntimeChecks.sh`): no folder of translated code
    in the app's `/tmp`, and a server process stopped in place is marked unhealthy and logs the standstill when it
    runs on.
  - D-144 added, with amendment lines under D-107, D-110 and D-134; NFR-002 and NFR-007 in spec 00, H5P-004 in spec
    01, MAPPE-004 in spec 04, DATA-003 and DATA-007 in spec 05 have an "Amended" line; the threat model (T-54, T-70,
    T-103, T-110, T-114), ROS-20, the architecture description (also its line references into the stack file, the
    Dockerfile and `main.ts`), the test-environment notes, the evaluator guide, the hand-off README, the Docker and
    yearly-purge operations notes, the runbook, the data inventory and the READMEs of `deploy/`, `deploy/seccomp/`,
    `tools/deploy-check/` and the server follow; `TRACEABILITY.md` and the spec site regenerated. No page of the
    web app looks different, so no screenshots. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 686 s (PDF with the sandbox on under the
      new profile; no tsx folder in /tmp; a stopped server process unhealthy after 18 s, healthy 5 s after it
      ran on, standstill line 18 707 ms; restart count 1)
  $ npx vitest run --project web                       642 passed (100 files)
  $ npx vitest run --project api-contract              122 passed (15 files)
  $ npx vitest run --project tools                     555 passed (73 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             206 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   34 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27134 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```

- **2026-11-26 · Security repairs, step 29 (D-145)** — The advisory check passes again, an audit exception is dated
  and bound to its package, the lock file is held to one source and one checksum, an install script outside the
  reviewed list stops the install, the workflows name commits and digests, and the advisories are checked every
  day. One code commit:
  - The advisory (SEC-007): the root `overrides` pins `effect` at 3.22.4 (Prisma's CLI named 3.20.0); the lock file
    and `docs/assurance/sbom.cdx.json` follow. `prisma validate`, `generate` and `migrate deploy` ran with it.
  - Exceptions (SEC-007): `tools/dependency-check/auditExceptionRules.mjs` (new) asks every field, a real calendar
    date at most 120 days ahead and one entry per advisory and package; `checkAudit.mjs` matches by ID and package.
    Tests: `test/auditExceptionRules.test.mjs`, `test/checkAudit.test.mjs`.
  - Lock file (SEC-007): `checkLockfile.mjs` (new, `npm run check:lockfile`) holds each package to the npm
    registry's address for its name and version and to SHA-512; `installScriptRules.mjs` (new) holds the install
    scripts to `allowScripts`, both ways, and `.npmrc` (new) to `strict-allow-scripts=true`; `fsevents` is listed
    as skipped. `deploy/Dockerfile` copies `.npmrc`, and `tools/deploy-check/deployRules.mjs` requires it. Tests:
    `test/checkLockfile.test.mjs`, `test/installScriptRules.test.mjs`, `tools/deploy-check/test/deployFiles.test.mjs`.
    A real `npm ci` in a copy passed with the list and ended with `ESTRICTALLOWSCRIPTS` with one entry removed.
  - Workflows (SEC-007): `ci.yml` and `docker.yml` name their actions by commit with the version as a comment, run
    the lock-file check before `npm ci`, and the gate's `postgres`, `redis` and `moto` services carry the app
    stack's digests; `audit.yml` (new) runs the lock-file check and the audit check once a day.
    `checkWorkflows.mjs` (new, `npm run check:workflows`) holds the three files. Tests:
    `test/checkWorkflows.test.mjs`, `tools/doc-lint/test/ciDependencyGates.test.mjs` (new; the dependency tests of
    `ciWorkflow.test.mjs` moved there). The workflow files have not run on GitHub yet: they run for `main` and
    for pull requests.
  - D-145 added, with amendment lines under D-029, D-030 and D-110; `SEC-007` in spec 01 has an "Amended" line
    (Dependabot monthly by the owner's choice, the daily run, the new rules); the threat model (T-90, T-92,
    residual 7), ROS-21 and ROS-24, the architecture description (also its line references into the Dockerfile),
    the evaluator guide, the hand-off README, the Docker operations notes, the tool's README and `CLAUDE.md` §3
    follow; open questions Q33 (where the image is built and whether it is signed) and Q34 (a secret scan of the
    repository) added; `TRACEABILITY.md` and the spec site regenerated. No page of the web app looks different,
    so no screenshots. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run check:lockfile                             954 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 477 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 278 s (a fresh builder: the image's
      npm ci with the strict setting; 8 of 8 migrations by the migrate step; PDF with the sandbox on; a stopped
      server process unhealthy after 19 s; restart count 1)
  $ npx vitest run --project web                       642 passed (100 files)
  $ npx vitest run --project api-contract              122 passed (15 files)
  $ npx vitest run --project tools                     586 passed (78 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             206 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   34 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27134 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```

- **2026-11-26 · Security repairs, step 30 (D-146)** — The last step: the insight routes answer only a request
  with the own-page header, the Hjelp header shows on every page of Canvas's frame, the shortlist's texts say what
  it holds, and the documents' line references are re-pointed. One code commit:
  - Insight (DATA-007, INS-007): the web client adds `x-hvli-request: fetch` to every request
    (`apps/web/src/api/apiRequest.ts`; the name and value in `packages/api-contract/src/openApi.ts`), and every
    insight route refuses a request without it, for a session and for an ltik, before View, the limit and the
    audit (`insightRoutes.ts`). It holds in a browser that sends no fetch metadata, which closes the residual of
    D-106's amendment of 2026-11-05. Tests: `insightForeignRequest.test.ts` (one new test, which the old code
    fails), `apiRequest.test.ts`, the contract's `insightRoutes.test.ts`; the tests that read a view send the
    header (`test/support/ownPageFetch.ts`).
  - Hjelp (UD-013): `http/pages/helpLink.ts` leaves the header out only for the pages our chrome frames, asked for
    as a frame from our own origin; the Deep Linking picker and a launch's error page in Canvas's frame show it.
    Tests: `e2e/pickerHelpLink.e2e.test.ts` (full Chromium; its first test fails on the old rule),
    `ltiErrorPages.test.ts`, `portalPages.test.ts`, `chromeRedirect.test.ts`. Screenshots of the picker in nn at
    1280 and 390 px were sent to the owner.
  - Shortlist (INS-003, INS-006): the comments of the four shortlist files and DPIA input R30 say that a gap line
    names a wrong answer learners typed, listed when *k* or more gave it, and that the list can be printed or
    projected. `insightSummaries.test.ts` pins that a hidden answer never reaches the list (the rule held before).
  - D-146 added, with amendment lines under D-067 and D-106; `INS-007` has an "Amended" line; threat model T-02
    and the list of known open items in `human-review.md` follow; the line references of the assurance documents
    are re-pointed (89 by following each document line through the repository's history, 15 read by hand), and each document's
    "Written" row says so; the status overview has a row for the security repairs; the conformance report,
    `TRACEABILITY.md` and the spec site regenerated. With this step the repairs of steps 1 to 30 are done. Gate
    output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run check:lockfile                             954 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 477 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       644 passed (100 files)
  $ npx vitest run --project api-contract              123 passed (15 files)
  $ npx vitest run --project tools                     586 passed (78 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             206 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   36 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27136 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```


- **2026-11-26 · Security repairs, step 31 (D-147)** — A check of the newest versions of Lumi's H5P server,
  htmlparser2, sanitize-html, H5P core and the pinned content types, and the one update it called for. One code
  commit:
  - sanitize-html 2.18.1 → 2.18.2 (SEC-008, SEC-007): an exact pin in `apps/server/package.json`, one entry of the
    lock file, and `docs/assurance/sbom.cdx.json`. 2.18.2 reads text after a CDATA marker as a browser reads it.
    Test: `lumiTextSanitizer.test.ts` (one new test; it fails on 2.18.1 and passes on 2.18.2).
  - Nothing else changes: Lumi 10.0.4, htmlparser2 12.0.0 and H5P core 1.28.0 are the newest releases; 13 of the
    100 pinned H5P libraries have a newer tag and stay as pinned (D-078).
  - D-147 added, with an amendment line under D-140 that corrects one sentence of its context; the status overview
    counts 31 steps. No page of the web app looks different, so no screenshots. No Docker smoke test: how the image
    is built does not change. Pull request #25 (steps 1 to 30) was merged on 2026-11-26 after GitHub's two jobs
    had passed, the first run of the workflows as D-145 changed them. Gate output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 488 production packages compatible
  $ npm run check:lockfile                             954 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 477 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       644 passed (100 files)
  $ npx vitest run --project api-contract              123 passed (15 files)
  $ npx vitest run --project tools                     586 passed (78 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             206 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   36 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27137 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```

- **2026-11-26 · A meeting brief for an HVL developer and TeCopp (documents only)** — At the owner's request, a
  short way into the hand-over documents before a first meeting about a test Canvas and a test server:
  `docs/handoff/meeting-brief.md`. It says what the tool is, where it stands today, what the developer and TeCopp
  are each asked for, what a test server needs, what the meeting should decide and what is not asked now. It asks
  for nothing new: every statement links to the document it comes from.
  - Pointers to it: the root README's documentation map and its status paragraph (now 2026-11-26), and the «For»
    row of the hand-off index.
  - One line reference in the threat model (T-113, to the hand-off index) pointed two rows too high and is
    corrected.
  - The brief says how to read the server suite's count: `vitest list` gives about 3,000 written test cases
    (3,061) in 625 files, and three tables that try every combination (`userDataMatrix.test.ts`,
    `contentMatrix.test.ts`, `duplicateRules.test.ts`) hold 21,990 of the tests a run counts.
  - No code changes, so no decision entry and no screenshots. The spec site is regenerated. Checks (the documents'
    own; the whole gate runs in GitHub CI on the pull request):

  ```
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npx vitest run --project tools                     586 passed (78 files)
  ```

- **2026-11-27 · Security repairs, step 32 (D-148)** — Dependabot's first proposals after D-145 failed CI and were
  closed by the owner; their updates were read and taken by hand, without the two that need a step of their own.
  - 22 minor and patch updates (SEC-007): exact pins in the three manifests, the lock file from Dependabot's own
    resolution with playwright-core kept at 1.56.1 (949 registry packages, 954 before; 108 with a new version, 37
    of them in the running server), and the SBOM. Held back: playwright-core (its Chromium, the image and the
    cookie tests go together) and `@axe-core/playwright` (axe-core 4.14.1 turns on a rule for WCAG 2.5.3 that
    fails 14 of 563 accessibility tests on two of H5P's controls).
  - A body that ends inside a part nobody reads is an ordinary 400 (SEC-005): `readMultipart` listens for the
    error of a file it discards, and `@fastify/busboy` 3.2.6 does so for the parts it skips itself. Test:
    `multipartUploadCutOff.test.ts` (four bodies, each sent in two pieces; two of them reached the process's fault
    handler before this step).
  - Two tests pin what the new versions must not change: `svgLinkAddresses.test.ts` (a link in an uploaded SVG
    points only inside the drawing) and one more in `FeideClient.test.ts` (an answer without an ID token is
    refused, for that reason).
  - Dependabot (`.github/dependabot.yml`): playwright-core in a group of its own; no other `ubuntu` version is
    proposed. `ciDependencyGates.test.mjs` holds both. Risk R-10 has the review date for the base image.
  - The two `image-size` exceptions were read again and run until 2027-03-27 (amends D-030; risk R-08). The
    documents that named 2027-01-31 follow.
  - The gate found a fault of this step: the regenerated SBOM had lost `tslib` 2.8.1, which the server loads
    (the SBOM's own test of the real tree failed), and it had 476 npm packages where 477 were listed before, which
    went unnoticed when the file was written. The cause is in how npm describes the installed tree, in two ways
    (D-148): one component per name and version, by the first copy npm meets, and a copy that no installed package
    needs is called extraneous although a production install keeps it. Now the SBOM and `check:licences` go by
    what a production install keeps (SEC-007, NFR-005): `tools/sbom/lockFileCorrections.mjs` and
    `tools/dependency-check/lockFileProduction.mjs`, with tests of both rules and of the real tree. The SBOM lists
    478 npm packages: `tslib` again, and `@emnapi/runtime` 1.11.3, which npm now leaves in the image and nothing
    loads. A production install made in a scratch folder, as the image build makes it, holds the same 473 registry
    packages. The tools suite was run again after the repair; the other suites do not read these files.
  - No page looks different: the built stylesheet changes in two rules, and the five public pages are pixel for
    pixel the same in `nn` at 1280 and 390 px, compared from a build without Next.js's build cache. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 440 s (image built from this lock file)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 489 production packages compatible
  $ npm run check:lockfile                             949 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 478 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       644 passed (100 files)
  $ npx vitest run --project api-contract              123 passed (15 files)
  $ npx vitest run --project tools                     599 passed (80 files); in the gate's own run, before
      the repair above, 586 passed and 1 failed: the SBOM's test of the real tree
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             206 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files)
  $ npm run test:e2e                                   36 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27154 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```

- **2026-11-27 · Security repairs, step 33 (D-149)** — playwright-core 1.65.1, with Chromium 159 in the browser
  tests and in the image, and the tests brought to what the new browser does.
  - The update (SEC-007): the exact pin and the one package in the lock file (949 registry packages, as before);
    the image copies `chromium-1255`, and the smoke test's checks name its folder. The SBOM lists 478 npm
    packages, as before.
  - Run on Chromium 159, 41 of the server's 234 real-browser tests failed, and in the gate one journey test and
    one accessibility test. Each was read; none is a fault in the product (D-149 lists the causes). What changed
    in the tests:
    - the cookie tests start the full build on a profile with «Block third-party cookies» on
      (`test/support/thirdPartyCookies.ts`; LTI-003, amends D-065); the canary has its own file;
    - one place reads the browser's console (`test/support/browserConsole.ts`; H5P-001, DATA-011): Chromium's
      notice about H5P Core's `unload` listener is not an error of the page, and the new wording of a refused
      frame or script is read there;
    - the bridge's own test names its learner by a cookie, since a request sent while the page is hidden carries
      no test header (LTI-010);
    - the phone journey emulates the phone at pixel ratio 1 (UD-008); `emulatedPixelRatio.browser.test.ts`
      holds what it relies on, and pins that the full build lays a frame from another site out at half its
      width under an emulated ratio of 2;
    - the pins follow the browser: the PDF's tags, the focus option, the dialog form's role and the wording of
      a computed outline (MAPPE-004, UD-004).
  - The portfolio PDF is the same for a reader: one PDF printed before and after has the same text, the same
    fonts and the same picture, pixel for pixel. Its tags are better (a list item's number, a table's caption);
    the residual list in the manual protocol (J4) and in the evaluator guide follows.
  - `CLAUDE.md`'s trap about the cookie tests names the helper and the new version, and the documents that
    describe the browser follow. Of the 16 upstream drafts that name a browser, one names the new one; the
    others keep theirs, because no test observed their faults again (D-149). Risk R-10: the pinned Playwright
    now lists Ubuntu 26.04.
  - GitHub, on the owner's side (2026-11-27): private vulnerability reporting, secret scanning with push
    protection, Dependabot alerts and code scanning are on; Dependabot's security updates stay off (D-145).
    Dependabot's alerts list four advisories. Two are the `image-size` ones, accepted until 2027-03-27 (R-08).
    Two are of moderate severity, below what `check:audit` holds, and the running server does not reach them:
    `minimatch` 10.2.6 (GHSA-g3hv-75wg-m249) sits only under typedoc, a documentation tool outside the image, and
    `ts-deepmerge` 7.0.3 (GHSA-87mf-gv2c-c62c) only under `@lumieducation/h5p-clamav-scanner`, in a start-up
    function that our clamd client does not call; its repaired version is a new major, outside the range Lumi
    asks for. Dependabot's monthly run opened three pull requests: playwright-core, which this step takes; a new
    digest of `ubuntu:24.04`; and four npm updates, one of them the accessibility scanner that D-148 held back.
    The last two are read after this step. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 236 s (image built with chromium-1255:
      Chrome for Testing 159.0.8154.6, the PDF printed as uid 10001 with the sandbox seen in /proc)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 489 production packages compatible
  $ npm run check:lockfile                             949 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 478 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       644 passed (100 files)
  $ npx vitest run --project api-contract              123 passed (15 files)
  $ npx vitest run --project tools                     599 passed (80 files)
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             206 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files); in the gate's own run, before the pin
      of the outline's wording followed the browser, 562 passed and 1 failed
  $ npm run test:e2e                                   36 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests); in the gate's own run, before the phone journey
      emulated ratio 1, 35 passed and 1 failed
  $ npx vitest run --project server                    27157 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004). The pin file added after this run, `emulatedPixelRatio.browser.test.ts`, passes on its own (2)
  ```

- **2026-11-27 · Security repairs, step 34 (D-150)** — the first results of GitHub's code scanning, a ceiling on
  the Feide login, and the Ubuntu base image of November.
  - The scanner (CodeQL in its default setup, on since 2026-11-27) lists 36 findings on `main`, all with the
    severity "High" that their queries carry: 12 in the running server, 3 in the build tools, 17 in tests and
    their support files, and 4 in the copied Markdown library. Each was read against the code it names. None is
    a weakness that can be used; one names a limit the risk list already had.
  - The repair (AUTH-001, NFR-006): one network address may send 4 000 requests a minute to
    `/auth/feide/login` and `/auth/feide/callback` together. Past that the answer is the portal's page with 429
    and `Retry-After`, before a login is stored or a callback is looked at. The counting is the launch
    ceiling's (D-141), now in one module for both (`src/http/addressRequestCeiling.ts`): a fixed minute in
    Redis, the address only as its keyed fingerprint, and a request that goes ahead when Redis cannot be
    reached. `feideLoginCeiling.int.test.ts` (5) failed before the routes ran the ceiling and passes after.
  - What a ceiling per address costs is written down (D-150's residual, ROS-07, T-111): everyone behind one
    address shares its count, so one sender on a campus network can use up that address's minute for the others
    there; with `TRUST_PROXY` left at 0 behind a proxy, every visitor shares one count.
  - Three lines in the tools (UD-040, DOC-004, NFR-001): the accessibility report and the traceability matrix
    escape `\` as well as `|` in a table cell, and the load tool reads a tag and its attributes in any letter
    case. Five new tests; each fails on the old line.
  - No change, with the reason in D-150: eight routes without a limit of their own (small requests of a
    signed-in author, or files behind a signed grant and the pages' own files); two readers of blanks that
    follow how H5P.Blanks reads a blank and are no cleaners of markup (each place now says so); the 17 findings
    in tests; the 4 in the copied library. The owner closes these on GitHub by dismissal, each with its reason;
    the scanner stays in its default setup.
  - The base image (SEC-007, amends D-148): the digest of `ubuntu:24.04` of 2026-11, taken by hand in the
    Dockerfile, the SBOM and the architecture paper together; the Docker smoke test ran on the image built from
    it. The SBOM lists 478 npm packages, as before.
  - A second read of the change against the project's rules found a header sentence that said too much, two
    members without TSDoc, and attribute names read in one letter case only. The three were corrected after the
    long suites; the checks and the tests they touch ran again (below).
  - One accessibility test failed once in the gate's run and not again: the footer controls of
    H5P.CoursePresentation at 640 × 320 in full screen. Its message (points inside the frame's height that hit
    nothing) says the footer was measured while the frame was taking its full-screen size; the test waits for
    the full-screen class and for animations, not for the size. It passed five times on its own afterwards,
    twice of them with every processor kept busy, and nothing in this step touches the player. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 330 s (image built from
      ubuntu:24.04@sha256:562111b8…; the PDF printed as uid 10001 with the sandbox seen in /proc)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 489 production packages compatible
  $ npm run check:lockfile                             949 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 478 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       644 passed (100 files)
  $ npx vitest run --project api-contract              123 passed (15 files)
  $ npx vitest run --project tools                     604 passed (81 files); 603 in the gate's own run, before
      the test of attribute names
  $ npx vitest run --project design-tokens             156 passed
  $ npx vitest run --project hvl-h5p-theme             206 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  562 passed, 1 failed (18 files): the footer test above,
      which passed five times on its own afterwards
  $ npm run test:e2e                                   36 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27164 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004). After the second read's corrections, the Feide and launch-ceiling tests ran again: 159 passed
      (14 files)
  ```

- **2026-11-27 · Security repairs, step 35 (D-151)** — the small things S6's log left open, the newer
  accessibility scanner with two repairs, and four package updates.
  - A Single Choice Set in insight (INS-002, INS-003, INS-005, LTI-010): the library sends one answer per
    question of a set, under the question's own ID, and none for the set, so the view listed the set with no
    learner and the answers as rows without a name. Each question of a set is now a question of its own, with
    its text and its alternatives; in a video the set is one interaction, answered through its questions. The
    browser test found more: the library writes the chosen alternative's place on screen as the answer and
    judges by it, and it shuffles the alternatives, so five learners who all answered one question right and
    another wrong gave 60 % right for both in one run. The xAPI bridge now sends the stored index the set itself recorded,
    read from the instance that raised the event, or no answer when it cannot read it; a fourth player-only
    script, `xapiSingleChoiceSet.js`. A report for H5P is drafted.
  - The newer scanner (UD-030, SEC-007): `@axe-core/playwright` 4.14.0 runs the rule for WCAG 2.5.3 Label in
    Name. Two of H5P's controls had a name without the words they show: CoursePresentation's slide-menu button
    and a question button whose label is in another language than its word. Both are repaired in
    `a11yRepairs.js`, attributes only; the conformance report is rewritten from a run recorded with the newer
    scanner. With it: `@aws-sdk/client-s3` and `@aws-sdk/lib-storage` 3.1176.0 and `typescript-eslint` 8.74.0,
    by exact pin, the lock file's changed entries equal to Dependabot's proposal. The SBOM lists 478 npm
    packages, as before.
  - A site icon (UD-001): a plain mark in HVL's colours, generated from the tokens as `icon.svg` and
    `favicon.ico` and held by `tokens:check`; a visitor's first page no longer logs a 404.
  - The language of quoted texts (UD-010): a text of the activity quoted inside a sentence of the Innsikt tab
    (a chart summary, a caption, a shortlist line, an announcement, the list's title, a chart label) carries the
    activity's language, as the texts in elements of their own already did.
  - Three details of the journeys have an end-to-end test (PROD-001, PROD-003, UD-021, NFR-001, INS-003): the
    video pattern with a pasted Panopto link and the captions error; the open on a phone, timed under 3 s; the
    printed shortlist. The server's README describes the server as it is today.
  - Noted and not changed: in H5P's video dialog the texts are partly Bokmål (the editor's own texts fall back
    from Nynorsk), and its heading invites a YouTube link while HVL's field text says such links cannot be played
    here; a wording question for the language advisers.
  - The gate's run found two things this step's own changes had left behind; both were corrected after it. A
    browser test of the answer prefixes pressed a question button by the old start of its name, where the word
    the button shows now stands first; it passes on its own since. And the Evaluator Guide's row for
    `npm run test:e2e` did not name the two new browser tests, which DOC-004's test holds it to. The
    accessibility run is recorded in the conformance report as it ran, on commit `dd77f6512636` with axe-core
    4.14.1: 563 tests and 179 scans, none of them with a finding of the rule for 2.5.3. The elements axe leaves
    for a contrast review by hand are 1 450 in 125 scans (791 in 120 at the run of 2026-11-05, with 4.13.0 and
    fewer views); the suite fails on none of them, now as then. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 250 s (the PDF printed as uid 10001 with
      the sandbox seen in /proc)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 489 production packages compatible
  $ npm run check:lockfile                             949 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 478 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0 (the site icon included)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       655 passed (102 files)
  $ npx vitest run --project api-contract              123 passed (15 files)
  $ npx vitest run --project tools                     604 passed (81 files); 603 and 1 failed in the gate's own
      run, before the guide's row named the two new browser tests
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             217 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  563 passed (18 files), with axe-core 4.14.1
  $ npm run test:e2e                                   38 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27171 passed, 31 skipped; 2 failed in 5 files: a
      privileged database (three files) and the seccomp PDF sandbox, limits of this container (DATA-010,
      MAPPE-004), and the answer-prefix test above, which passed on its own after its correction (3 of 3 in
      its file)
  ```
  - GitHub's run on the pull request failed in one accessibility test, the one that failed once in step 34's
    gate: the footer controls of H5P.CoursePresentation at 640 × 320 in full screen. The cause is found and can
    be shown at will. H5P sets its full-screen class before the frame has the screen's size and before the footer
    is laid out for it; a measurement taken in that moment finds the controls cut off, in the words of GitHub's
    log («Vis sidemeny» pressed in 13 rows only), and a second later nothing is cut off. A person never meets
    that state; the test did, when the machine was slow at the wrong moment. The test now waits until the frame
    has the screen's size and the footer's boxes have stood still for a second
    (`a11y/support/pointerReach.ts` `waitForSteadyBoxes`). After the change the six footer cases passed four
    times, twice of them with every processor kept busy twice over, and the whole file passed (124 tests).
  - GitHub's next run failed in another place, with every test passed (851 files, 28 963 tests): the helper that
    starts Chromium for the cookie tests removed its temporary profile folder when the browser disconnected, and
    Chromium, still closing, wrote a file into the folder while it was being emptied («ENOTEMPTY»). The error was
    thrown in the close handler, which fails a whole run. The helper (from step 33) now lets Node try such a
    removal again, a little later each time, and reports a removal that still fails instead of throwing
    (`test/support/thirdPartyCookies.ts` `removeBrowserProfile`, with a test). Its test file passed four times
    after the change and left no folder behind; the Canvas iframe flow that uses the helper passed.

- **2026-11-27 · Security repairs, step 36 (D-152)** — the repetition suggestion after publishing an
  *Etterarbeid* activity (`PROD-014`), the one product requirement that was not built.
  - What the author sees (PROD-014, UD-006): on **Sjekk og publiser**, for as long as the activity is published
    and its phase is *Etterarbeid*, a block «Forslag til repetisjon» with the calendar days 7 and 21 days after
    the day of publishing (Oslo time, written with their weekday), a sentence that says to count from the day the
    students first do the activity when that is later, and the studio's «Lag ein kopi», which makes the author's
    draft copy in one press and opens it. After a first publish one status message says that the activity is
    published and where the suggestion is. Texts in nn, nb and en.
  - A copy, not the same activity placed again: a learner's saved answers belong to the activity and the course,
    so the same activity in a later module would open with the answers of the first round; a copy starts empty
    and has an insight view of its own. One copy for each repetition, the block says. The phase text for
    Etterarbeid in `content/` follows; the sentence and the two distances are questions in ALU's review packet.
  - In the web app only: no change of server, database or contract; nothing is stored, no reminder is set,
    nothing is shown to learners, and the Canvas views are as they were.
  - A weekday's name is the web app's own text: Chromium has no Nynorsk names and would write Bokmål's «lørdag»
    and «søndag» on a Nynorsk page. The end-to-end test reads «laurdag» in the real browser.
  - The accessibility suites walk the tab in its published state as one more seeded view (12 tests). The seeded
    examples are marked published without a time of publishing, and such a row shows no suggestion (there is no
    day to count from); the seed now gives its Etterarbeid example one, and a test holds the rule.
  - A second read of the change (read-only) found no fault in the dates. It found that the tab could show one
    activity the phase read for another for a moment after a change of activity, that three tests of «shows
    nothing» could pass before the phase had been read, that one case of summer time and the browser's time zone
    in the end-to-end test proved less than they said, and four sentences in documents that were not true as
    written. All are corrected; the first has tests that fail on the earlier code
    (`useActivityPhase.test.tsx`).
  - With it: the third report draft for H5P (a question button's name) is ready as an issue, the owner's choice.
  - The gate ran on the change as it stands, on top of step 35's two test corrections; nothing in it failed that
    does not fail in this container for every step. The accessibility run is recorded in the conformance
    report (575 tests, 181 scans) on commit `17d19832c720`, which holds the files the run was made on: the
    branch was restarted from `main` after pull request #36 was merged, and that gave the commits new names.
    Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 231 s (the PDF printed as uid 10001 with
      the sandbox seen in /proc)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 489 production packages compatible
  $ npm run check:lockfile                             949 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 478 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       688 passed (106 files)
  $ npx vitest run --project api-contract              123 passed (15 files)
  $ npx vitest run --project tools                     604 passed (81 files)
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             217 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  575 passed (18 files)
  $ npm run test:e2e                                   39 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27173 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```
  - GitHub's run on the pull request failed in one older web test that this step does not touch
    (`studioPages.test.tsx`, a pattern's page signed out): it counted the page's requests as soon as the «Lag frå
    dette mønsteret» section was drawn, and the section asks who is signed in only after it has drawn itself, so
    on a slow machine the count came one request short. Every test of this step passed in that run (854 of 855
    files). The test now waits for the section's sign-in link, which shows once the question is answered, and
    counts then; it passed five times after the change, twice of them with every processor kept busy.

- **2026-11-28 · Security repairs, step 37 (D-153)** — every file an author uploads now comes from the separate
  files origin, for the editor as for the player (`SEC-004`); H5P's picture tool works; two start-up items.
  - A browser test came first. It pressed «Rediger bilete», turned a picture and saved it in the real editor in
    four set-ups: as the code was, the tool did not open at all; with its script added, it worked; with the
    pictures from the files origin and H5P's `crossorigin` setting, it worked; without that setting the browser
    refused to export the picture, which is what the old exception had expected. So the whole move was possible,
    and the tool had a fault of its own.
  - The picture tool (`H5P-001`, `H5P-009`): H5P's editor fetches the tool's script when the tool is first
    opened and runs it as inline script, which no H5P page of ours allows (D-070). So «Rediger bilete» did
    nothing, wherever the picture came from. The policy stays; the script is now one of the editor frame's own
    files, and a browser test turns, crops and saves a picture with real presses. No test had pressed that
    button before. A report for H5P's editor is drafted (`docs/upstream/h5p-editor-cropper-loader.md`).
  - The editor's files (`SEC-004`, `H5P-007`): saved files and fresh uploads come from
    `<files origin>/h5p/editor-files/…` and `<files origin>/h5p/uploads/…`, each behind its own kind of signed
    grant, in the portal and in Canvas. The app origin answers 404 on those paths and on the player's, whatever
    the grant. The editor loads the files without credentials, as the player does, and its page policy names the
    files origin for pictures and media only.
  - The two routes that served files to a session cookie on the app origin are removed. A browser test opens
    the editor of each of the ten content types, copies a piece with a picture and pastes it over a draft and
    into a new activity: every request for an uploaded file went to the files origin, none to the app's own.
  - A limit that was there before and is now written down: a picture in a piece pasted from another activity
    shows after «Lagre», not before. The pasting activity's grant does not open the other activity's file;
    saving copies it. The same test ran on the earlier code with the same result.
  - Start-up (`NFR-006`): every start says how many reverse proxies the server trusts, and a production start
    that trusts none writes one warning, because behind a proxy every visitor then shares one request ceiling.
  - The standstill watch (`NFR-002`): it reads the clock itself, so the first check after a standstill reports
    it whichever timer runs first. One run of the image's smoke test on GitHub had failed on the old order.
  - The Docker smoke test now asks for the player's file, the editor's file and a fresh upload on the files
    origin, and expects 404 for each on the app origin.
  - Two other readers read the change, neither of them the writer. The second read found that the cause first
    recorded for the picture tool was wrong: the file was put down as missing from the server library's list,
    and it is H5P's own on-demand load that the page policy refuses. The repair was right and its explanation
    was not; the constant, its test, the decision and the report draft now say what happens. It also found
    eleven headers that still described the editor's files on the app origin, a race in the picture tool's
    browser test, a way the ten-editors test could fail on a video still loading when the next page opened,
    and an error path of the smoke script that could print a signed address. All are corrected.
  - The other read looked at the security rules alone. It found no way left for the app origin to send an
    uploaded file as a file, no way to cross the three kinds of grant or their subjects, and nothing wider in
    the page policy or in CORS than the change intends. Its three low points are acted on: two sentences said
    the 404 on the file paths comes before any credential is read, and a request that carries an ltik is in
    fact refused earlier (the sentences are corrected); the proxy warning now says that the proxy must set
    `X-Forwarded-Host` itself, because behind a trusted proxy that header chooses the files origin's routes;
    and the runbook asks the proxy's access log to mask the grant in a file address. From its notes: a files
    host written with a final dot now gets the files router too (it reached the app's pages, without cookies),
    and a grant is masked in a log line in any letter case. New tests hold these, and four more that the read
    asked for: a scan of the source that only the two grant-checked route modules can send a user file,
    another site's `Origin` never echoed, other methods and unsafe upload names refused.
  - Still as it was: the app origin sends an activity's `.h5p` export, a zip download to a signed-in person who
    may see the activity; and at phone width H5P's picture tool lays its own buttons out untidily.
  - The gate ran on the change as it stands; nothing in it failed that does not fail in this container for every
    step. The accessibility run is recorded in the conformance report (575 tests, 181 scans) on commit
    `106e98dbe2a4`, which holds the files the run was made on: the branch was restarted from `main` after pull
    request #37 (step 36) was merged, and that gave the commits new names. #37 passed on GitHub in its second
    run, with the corrected web test. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 226 s (the player's file, the editor's
      file and a fresh upload served by the files origin, 404 on the app origin; the PDF printed as uid 10001
      with the sandbox seen in /proc)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key and the residuals agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 489 production packages compatible
  $ npm run check:lockfile                             949 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 478 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       688 passed (106 files)
  $ npx vitest run --project api-contract              123 passed (15 files)
  $ npx vitest run --project tools                     604 passed (81 files)
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             217 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  575 passed (18 files)
  $ npm run test:e2e                                   42 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27184 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox: limits of this container (DATA-010,
      MAPPE-004)
  ```
  - GitHub's code scanning marked two lines of this step's new tests as incomplete escaping: a pattern built
    from the files origin with only its dots escaped, and a replacement of the first slash in a file name.
    Neither line handles outside input. Both are written plainly now: a signed address is split into origin,
    kind of path, grant and subject and compared part by part, and every slash of the name is replaced
    (`editorFiles.int.test.ts`, `signedUploads.int.test.ts`); both test files pass as before.
  - GitHub's next run failed in this step's own browser test of the picture tool. The test read its list of file
    requests as soon as the form showed the new picture's address, before the files origin had answered for it,
    so on a slower machine the list was one entry short; nothing went to the wrong origin. Answering every
    uploaded file 1.5 s late reproduced it here. The test now waits until the saved picture is drawn before it
    opens the tool, and for the upload's answer before it reads the list; the test of the ten editors opens each
    editor in a page of its own and waits for a file's answer where one is due. Both pass with the late answers,
    twice as they are, and once with every processor busy. One thing the slowed run showed about H5P's tool:
    pressed before the form's picture is drawn, its controls lay outside the part of the editor frame that shows.

- **2026-11-28 · Security repairs, step 38 (D-154)** — for a Branching Scenario the **Innsikt** tab now shows the
  learners' choices at each decision (`INS-004`). The owner chose to build it and approved the design after the
  probe.
  - A browser test came first, as D-115 asked. It played the real example in four ways: through its loop back to
    a decision, with the back button, with a reload after the first choice, and with «Start på nytt». H5P sends
    no statement that says which option was chosen, but for every choice it makes the question's own `answered`
    statement and keeps it in the page; a decision made again is kept again; a reload and the back button add
    no choice. So nothing had to be invented.
  - The player (`LTI-010`): a fifth small script hands the bridge what H5P kept about each choice, and the
    bridge cuts and sends it like any answer: the decision's ID and the option's number, never a text, and not
    the time spent at the decision, which H5P's record also holds. If the script cannot read the record it sends
    nothing. The server stores it with the rules and the table it had: no
    migration and no new field. This is a `SPEC-DEVIATION` from `LTI-010` only.
  - The real-browser test of the script found a fault in it before anything was pushed: the last choice before an
    end screen was sent with the next attempt's number, because H5P raises the scenario's result inside the same
    move, before the script is handed the choice. A choice now carries the attempt it was made in.
  - The view (`INS-004`, `INS-006`): per decision, how many learners chose there, how many chose each option the
    first time they met the decision, and how many chose there again. A decision's options are hidden below *k*
    as one group, with a complement; a decision with fewer than *k* learners is hidden whole. The current
    content's decisions are not in the list of questions. The CSV file has the same figures. Never shown: one learner's choices or path,
    a figure that joins two decisions, the time of a choice.
  - Editing (`PROD-013`): a decision's options are part of the answer key, so a save that rewords an option, or
    swaps two that lead to the same place, starts a new version and keeps the learners' progress. A count
    cannot land under another text. Adding, removing or re-pointing an option was a structural save already: it
    asks first and resets progress, as before.
  - The page: the new part «Val ved kvar avgjerd» in Nynorsk, Bokmål and English, each decision with a summary
    sentence, a chart and a table. The table has two columns and fits a phone without sideways scrolling.
  - Privacy: each choice is now a stored row under the learner's pseudonym, deleted in the yearly purge and
    covered by a data subject's export and erasure like every answer. The DPIA input says what is stored, why,
    for how long and what a teacher can and cannot see, and gives the data protection officer two new residuals
    and a question: the figures of a part that can be reached only through one option bound that option's
    hidden cell for a reader who knows how the scenario is built (R42), and the stored rows give one pseudonym's
    path, where a choice in a dilemma can show an attitude (R43). The threat model, the ROS analysis and the human-review checklist point there.
  - As promised after step 37, the three new browser tests ran with every answer 1.5 s late and with every
    processor busy before the first push. The slow run found a wait of one second in the end-to-end test (the
    list of courses is fetched after the page); it is 30 s now. All three then passed both ways.
  - A report for H5P is drafted (`docs/upstream/h5p-branching-scenario-choice-statement.md`): dispatch the
    statement the libraries already build.
  - Plays from before this step have no stored choices, so their decisions show no learners.
  - The owner asked that the two machines be written down (2026-11-28): the Evaluator Guide has a new §5.1 on
    what this container and GitHub's runner each check and why the slower one matters, and the project rules
    (`CLAUDE.md`) now ask every later session to run a new or changed browser test delayed and under load
    before its first push.
  - The owner asked for a record of where the service is safer than the H5P software it builds on, and where
    it is not (2026-11-28; "honesty is key"). `docs/assurance/compared-with-h5p.md` is its first version:
    fourteen rows, each with what the H5P software does as it comes, what this service does, the file or test
    that shows it, and what limits the claim; a section on where the service is not better or is more limited
    (it stores learning events the bare library does not, it carries the library's unpatched flaw, it accepts
    SVG and larger files than the library's defaults); and a section on what was not verified, H5P.com above
    all. The comparison is with the software only: H5P Core, the server library and ltijs as installed here,
    read in their own files. A project rule asks later steps to keep it true.
  - The owner asked for a short paper for the data protection officer's first meeting (2026-11-28).
    `docs/privacy/dpo-first-meeting.md` says what the service does with personal data, lists the nine questions,
    sorts the 43 residuals of the DPIA input into seven themes, suggests which to look at first and what the
    meeting should decide. It adds nothing to the DPIA input, which stays the authority.
    `npm run privacy:dpia-check` now also fails when the brief's table does not name every residual of §12
    exactly once, when a theme's count is wrong, or when the brief cites a residual §12 does not list
    (`tools/privacy/dpoBriefProblems.mjs`, with tests).
  - The privacy notice (`DATA-006`), corrected on the owner's decision of 2026-11-28, so that it is true when
    choices begin to be stored. `/personvern` now says that in a «forgreina scenario» the option chosen at each
    decision is stored, and that no teacher sees one student's answers or choices. Its sentence that
    administrators see data "only through a support action that is logged" is replaced: that action
    (`INS-007`) is not built, so the notice says what is true: the administrator role gives no access to answers
    or aggregates, the people who run the service at HVL have the database, where answers stand under the
    learner's code, and the tool for access and erasure requests logs each use. A content test holds the three
    sentences in nn, nb and en to the server's rules (`privacyNoticeReaders.test.ts`; it failed on the earlier
    text). The DPIA input's R32 lists what is still open in the notice; the new sentences are the builder's
    wording and wait for the DPO and HVL's language advisers like the rest. Screenshots in nn at 1280 and 390 px
    went to the owner.
  - One thing seen and not explained: while the privacy tests ran, an unrelated web test failed once
    (`PatternCatalogue.test.tsx`, focus after «Vis alle mønstera», `PED-003`). It passed in nine further runs of
    its folder, four of them with every processor more than busy, and no cause was found. It is written here so
    that a repeat is recognised.
  - The gate found two things that GitHub would have refused. A document test in the server suite still
    expected the DPO to be asked about «R1–R41» (`dpiaRecordedLearners.test.ts`): it had not been run again
    after the DPIA input gained R42 and R43, and it now reads the table's last residual instead of a number
    typed by hand. And `npm run docs:api` stopped on a warning: the type of the text reader that the second
    read's correction gave `branchingDecisions` was not exported, so the API documentation named a type it did
    not hold. It is exported and described now (`DecisionTextReader`).
  - The browser test that changed after the second read (a reload while a feedback screen shows) then ran with
    every answer 1.5 s late and with every processor busy, and passed both ways.
  - The gate: the build, the Docker smoke test, the server suite, the end-to-end tests, the accessibility
    suites and the live seam ran on commit `da19b855c649`. The five smaller suites and the static checks ran
    after the corrections and the two papers, on the files of this commit: the session's own run script had
    passed those five suites a wrong name the first time, so they had not run. Apart from the two things above,
    nothing failed that does not fail in this container for every step. The accessibility run is recorded in
    the conformance report (578 tests, 183 scans) on commit `da19b855c649`. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 232 s (the PDF printed in the app
      container with the sandbox seen in /proc; the standstill and restart checks passed)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 489 production packages compatible
  $ npm run check:lockfile                             949 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 478 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0 (after the correction; the first run stopped on the warning)
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       693 passed (107 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     609 passed (82 files)
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             226 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  578 passed (19 files)
  $ npm run test:e2e                                   43 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27203 passed, 31 skipped; 2 failed in 5 files: a
      privileged database (three files) and the seccomp PDF sandbox, limits of this container (DATA-010,
      MAPPE-004), and the document test named above
  $ npx vitest run --project server apps/server/test/insight apps/server/test/privacy \
      apps/server/test/learningDesign/safeEditing/answerKeyVersions.int.test.ts
                                                       after both corrections: 404 passed, 5 skipped; 1 file
      failed: operationsClis (the privileged database)
  ```
  - One existing figure changes for a scenario: «median tid» is measured from a page load's first to its last
    stored statement, so a learner who chose at least once without finishing now has a measured time.
  - A second reader, not the writer, read the whole change and ran nothing. No fault in what is sent, stored,
    counted or hidden; fourteen points, all acted on or answered. The ones that changed something: the DPIA
    input's R42 stated the bound wrongly (a cell holds first choices, so the bound runs through «Valde på nytt»),
    and is restated with the other figures that bound the same way; each choice also carried H5P's time spent
    at the decision and `completion`, which no document named and insight does not read, so the script now
    hands on the index alone; the answer key compared an option's text only up to the 300 characters the view
    shows, and compares it whole now; two options chosen first by equally many were named as one «most
    chosen», and are named as a tie; four documents said decisions are never rows of the question list, and a
    removed decision is one in a view of an older version; "the back button and a reload add nothing to the
    list" was true of choices only. New tests from the read: a reload while a feedback screen shows, where H5P
    presses the option again itself (the choice is sent once), a check for a late duplicate after the bridge's
    next batch, and a reworded option through the real save route.
- **2026-11-28 · Security repairs, step 39 (D-155)** — SVG files are no longer accepted, and the code that
  cleaned them is removed (`SEC-001`, `SEC-002`). The owner, who also leads ALU, decided it and approved the plan.
  - Checked first, in today's code: none of the ten content types needs an SVG content file; none of the ten
    example packages holds one; H5P's own picture dialog offers JPEG, PNG and GIF only; no guide or help text
    names SVG; and H5P's libraries keep their own `.svg` icons on a separate list, which only admins install.
  - What an author meets: an SVG uploaded in the editor is refused with «SVG-filer kan ikkje lastast opp. Lagre
    biletet som PNG, og last det opp på nytt.» A package that holds an SVG picture is refused whole, with a
    message that names the file, so an activity is never imported without one of its pictures. A package with
    any other file type outside the list, or with a file that has no type, now gets a message that names the
    file too; before, it got only «Førespurnaden kunne ikkje handsamast.» The four messages are in nn, nb and
    en. Files that H5P never unpacks (a name that starts with a dot or an underscore, such as the `.DS_Store`
    of a hand-made zip) do not stop an import and are not stored, as before.
  - What is removed: the SVG cleaning (11 source files, about 1 000 lines: the pipeline, its rules, the style
    scanner, the worker thread and its limits), the limit per author for SVG files refused as too complex with
    its Redis counter, three messages, nine test files and 23 test drawings. Two packages leave the production
    install and `jsdom` is a test dependency only: 453 production packages where there were 489, and 443 in
    the SBOM where there were 478. The memory need falls from 3 904 to 3 392 MiB; the container's limit stays
    5 GiB.
  - What stays as the defence against the upstream flaw (CVE-2025-7062, still unpatched): a file's type is read
    from its content, so SVG text named `.png`, `.txt` or `.json` is refused as before; the allowlist; the
    separate files origin with signed addresses; and the response headers. A scripted SVG put straight into
    storage is not drawn and runs no script in a real browser, also when it is served as an SVG document
    without its download header.
  - **One thing differs from the plan the owner approved.** The plan said that a piece of an older activity
    that holds an SVG could no longer be copied into another activity. A test shows that it can: Lumi copies a
    stored file from one activity to another without the upload checks, so the copy carries the SVG along as
    it is stored. Nothing new comes in that way, and neither file is served as a picture. Only test data
    exists; no conversion is built.
  - A file named only `.svg` is refused as well, with the general message for a type outside the list: the
    upload reader gives such a name no usable type.
  - The licence allowlist is unchanged; no production package carries MIT-0 or MPL-2.0 any more.
  - The changed browser test ran with every answer 1.5 s late and with every processor busy before the first
    push, and passed both ways. Screenshots of the new message in the editor, in nn at 1280 and 390 px, went
    to the owner.
  - **A second, independent read of the whole change (read-only).** It found no way for an SVG to be stored
    from an upload and none for a stored one to be served as a picture. What it changed: the first form of
    the package check also refused the hidden files that H5P passes over, so a package zipped by hand on a
    Mac would have been refused where it imported before; the check now reads exactly the entries the
    unpacker writes out as content files, through one shared rule (`isUnpackedContentFile`). A file without
    a type got a message that read «Filtypen «.»»; it has its own message now. The tests of both refusals now
    also look in the author's temporary files, so "nothing is stored" is shown and not only said. The browser
    test reads a mark that the SVG's script would set on the document, with a control, where it had leaned on
    the time a console message takes; it ran slowed and loaded again. D-155 said that the editor refuses a
    file named only `.svg` with the SVG message (it is the general one), named one way a stored SVG is copied
    where there are two, and described the tests loosely; all three are corrected. Nine line references
    that the removals had moved are re-pointed, three test titles say what the tests check, and the deploy
    check no longer calls 4 096 MiB "the server's budget". The reader also reported that H5P refuses a type
    written in capitals (`Foto.JPG`); a test through the real route shows that it does not, and that is
    pinned.
  - The gate, on commit `cf69c042ec94`, after the corrections from the second read. The build, the Docker
    smoke test (the image is rebuilt without the removed packages) and every suite ran one after another.
    What failed is what cannot run in this container and runs on GitHub: four server files and one
    end-to-end file that need a privileged database or the seccomp PDF sandbox. The accessibility suites
    are unchanged (no page of ours looks different), so the conformance report keeps its recorded run. Gate
    output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 242 s (the PDF printed in the app
      container with the sandbox seen in /proc; the standstill and restart checks passed; memory limit 5120 MiB)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (126 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             946 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       700 passed (108 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     609 passed (82 files)
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             226 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  578 passed (19 files)
  $ npm run test:e2e                                   43 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27095 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox, limits of this container (DATA-010,
      MAPPE-004)
  ```
  - The changed browser test (`e2e/filesOrigin.e2e.test.ts`) ran three ways after its last change: as it is
    (30 s), with every answer 1.5 s late (117 s) and with all four processors busy (53 s). It passed each
    time.
- **2026-11-28 · Step 40 (D-156): «Har du problem med HVL Interaktiv?», stage 1** — a person can report a problem
  in four short questions and send it as an e-mail from their own mail program (`PROD-015`). The owner asked for it
  and approved the design with the recommended answers: everyone sees the link, and the address is given later.
  - What a person sees: «Har du problem med HVL Interaktiv?» in the footer of every page of the web app, next to
    «Personvern», and at the end of «Meir hjelp» on the help page; in Canvas it opens a new tab, as «Hjelp» does.
    `/hjelp/problem` asks what they were trying to do, what happened, what they expected and whether it happens
    every time, asks them not to write names, national identity numbers or others' answers, and says how to add a
    screenshot. «Lag e-posten» shows the whole text with the technical facts (the path of the page they came from,
    never its query; the language, the time, the browser, the window size, whether it was a Canvas page), then
    «Opne e-post» opens their own mail program with the address, the subject and that text, and «Kopier teksten»
    copies it, confirmed with ✓ and words. A missing answer is listed in the error summary, linked to its field.
    Everything is in nn, nb and en.
  - What the service does: nothing is sent to the server and nothing is stored. The address is one setting,
    `SUPPORT_EMAIL`: one plain address, checked at start-up; Express passes it to every page in `x-hvli-support`,
    which a client cannot set, and the web app checks it again by the same rule. Without it no page shows the link,
    and the report page says reporting is not set up. A text too long for a mail link opens the mail with a line
    asking to paste the copied text.
  - Privacy: the report is personal data in HVL's mailbox, not in the service. The privacy page has a paragraph
    on it; the DPIA input has the flow (F15) and a new residual for the DPO (R44: who reads the mailbox and how
    long reports are kept), and the DPO's brief has R44 in its table. The runbook asks for a shared HVL mailbox.
  - The server's own pages (the Canvas picker, an H5P page opened on its own, the message pages) have no footer of
    the web app; their «Hjelp» leads to the help page, which leads to the report.
  - Tests that failed first: the setting and its header (17 of 17), the text, the mail link and the facts (both
    files failed to load), the form (failed to load). New browser tests: without an address, four pages show no
    link and the report page says it is not set up and has no link either; with an address, the report from a
    portal page (answered with the keyboard from the first option on; the mail link carries exactly the text shown;
    the copy button copies it) and from an English Canvas launch (a new tab in English without the launch; the
    report names the Canvas page). `/hjelp/problem` is in every accessibility suite, and a new suite scans its error
    summary and its preview in both colour modes. The slowed run found that the end-to-end test pressed «Lag
    e-posten» before the page's script had started, so the browser reloaded the page.
  - **A second, independent read of the whole change (read-only).** It found no way to add a recipient or a header
    to the mail link, and no way for anyone but Express to set the address. What it changed:
    - Half an emoji in pasted text (a lone surrogate) made `encodeURIComponent` throw while the page rendered, and the
      whole page failed. Typed text is now made well-formed; a test reproduced the crash first.
    - «Lag e-posten» was a submit button: pressed before the page's script ran, the browser reloaded the page, lost
      what was written and put the chosen answers in the address. It is now a plain button, marked `aria-disabled`
      until React runs, and the browser tests wait for exactly that, not for the network to go quiet.
    - The privacy page did not name the technical facts, and spoke of reports when none could be sent. It names
      them now (nn, nb, en), and the paragraph shows only when an address is set. The DPIA input, D-156 and the
      runbook said things the code does not do (an HVL-only address, facts with no identifier); now exact: the check
      is for one plain address, and the path can hold an activity's ID.
    - The copy confirmation stayed after an edit; it is withdrawn when the text changes. A preview that left came
      back by itself with old facts; it now comes back only when asked. The two optional questions say «valfritt»,
      and the two needed ones are `required` for assistive technology. The report page has no link to itself, the
      help page's line names its page, and the Canvas fact is called «Canvas-side».
    - The address rule accepted `a..b@hvl.no` and `x@hvl.1`; it is stricter now, the same on both sides. The test
      settings used `??=`, which a local `.env` with an empty value defeated; now `||=`. Nine documents still
      counted R1–R43.
    - After these changes the three browser tests of the report (the end-to-end test, the test without an address,
      and the new accessibility scan) ran again with every answer 1.5 s late and with all four processors busy, and
      passed.
  - Screenshots of the page in nn at 1280 and 390 px went to the owner during the work.
  - The gate ran on commit `f3402bc3593b`, after the second read's corrections. One thing failed that was this
    step's: the Evaluator Guide's `npm run test:e2e` row must name every end-to-end test file, and did not name
    `problemReport.e2e.test.ts`. The row names it now, with what it shows, and the tools suite passes again. Nothing
    else failed that does not fail in this container for every step. The accessibility run is recorded in the
    conformance report (599 tests in 20 files) on commit `f3402bc3593b`. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 292 s (the PDF printed in the app
      container with the sandbox seen in /proc; the standstill and restart checks passed)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             946 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after the guide's row and the report)
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0 after the run was recorded (before: not current,
      as expected for a step with a new page and a new suite)
  $ npx vitest run --project web                       750 passed (113 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     608 passed, 1 failed: the guide's e2e row (above);
      after the correction 609 passed (82 files)
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             226 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  599 passed (20 files)
  $ npm run test:e2e                                   46 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27126 passed, 31 skipped; 1 failed in 4 files: a
      privileged database (three files) and the seccomp PDF sandbox, limits of this container (DATA-010,
      MAPPE-004)
  ```
- **2026-11-29 · Step 41 (D-157): what the privacy notice promises is true** — the owner, who also leads ALU, chose
  to make the privacy notice `/personvern` true before anything else. They approved the design with the recommended
  option. The DPIA input's R32 had found three sentences that stated as done what was not.
  - **Audit rows are deleted after 2 years (`DATA-007`).** One database function, created by a migration, deletes the
    `AuditEvent`, `AuthAuditEvent` and `LibraryAuditEvent` rows more than 2 years old by the database's own clock in
    UTC, oldest first, at most 5 000 per table per call. It runs as its owner, the migration role, on a fixed
    search path, and takes no input. The grants script lets the app role run it and nothing else changes for the
    app: it still may not change or delete an audit row. A leased job runs it five minutes after the server starts
    and then every hour, calls again while a table comes back full (at most 20 calls), logs the counts and, when it
    deleted rows, writes one `audit.retention` event with the counts only. Not daily, because a timer starts again
    at every restart.
  - **The notice says what is true (nn, nb, en).** The three sentences on the 2-year log stay, since they are now
    true. Learning data goes on 31 August or a later day before the new year that HVL has chosen, not «30 days
    after». The people who run the service destroy the year's key by hand, and the service reminds them each time it
    starts until it is done. The service sends the data encrypted to the database and the storage it uses, and HVL
    must store it encrypted in Norway or the EEA, backups included. «31. august» is joined by a non-breaking space,
    so it never breaks across lines.
  - Q26 is resolved. DPIA R27 is narrowed: backups keep deleted rows 30 days. R32 keeps only what the notice leaves
    out. The runbook asks for a log store that keeps 30 days, as the notice says.
  - **Tests that failed first:**
    - the deletion's unit and integration tests (their module was missing);
    - the source scan's new test (no file named the function);
    - six of the nine new privacy-notice tests (the old wording).

    The source scan now also catches a schema-qualified audit table, which it missed before.
  - **What the tests show:** a real PostgreSQL deletes rows just over 2 years old in all three tables and keeps rows
    just under. One call takes at most 5 000 rows per table, and the job goes on until none is left. The log line
    and the audit event carry the same counts and nothing else. Each changed sentence of the notice is held to the
    server code that does what it says.
  - **The role test runs on GitHub only** (`test/db/auditRetentionGrant.int.test.ts`): this container cannot create
    database roles. It checks that the app role runs the function, which takes only rows past 2 years, and still
    cannot delete an audit row. The function runs as the migration role on a fixed path and takes no input. Neither
    PUBLIC nor the analytics role may run it, and the app role can neither replace nor drop it.
  - Screenshots of `/personvern` in nn at 1280 and 390 px went to the owner during the work.
  - **A second, independent read of the whole change (read-only).** It found no way for the app, or anyone, to use,
    replace or steer the function to delete an audit row younger than 2 years, and no High or Medium point. What
    its seven Low points changed:
    - `02-grants.sql` takes `EXECUTE` from `PUBLIC` again, since a restore without privileges gives it back.
    - The job's first run comes five minutes after the start, so servers that restart often still run it.
    - A run whose `audit.retention` row cannot be written now fails with the counts of the rows already deleted.
    - The privacy notice says the service reminds the operators each time it starts, which is what it does. It says
      the service sends the data encrypted to its database and storage, which production enforces, instead of
      «between the parts of the service», which would include the hop from HVL's proxy.
    - A new test runs the function under session time zones from +14 to −11 hours, with rows a minute on each side
      of the limit. A query showed that a function without the UTC step would delete the row a minute short.
    - The job test first clears rows an interrupted earlier run left.
    - The data inventory lists the job's Redis lease, and says «about an hour», not «within an hour».
  - No browser test was added or changed in this step, so the slowed and loaded runs were not needed.
  - The gate ran on commit `0ba64a0fc1f6`, after the second read's corrections. Nothing failed that does not fail in
    this container for every step; the new role test joins the database-role tests that need GitHub's privileged
    database. The accessibility run recorded on commit `f3402bc3593b` (599 tests in 20 files) is still current.
    Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 208 s (the PDF printed in the app
      container with the sandbox seen in /proc; the standstill and restart checks passed)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             946 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       759 passed (114 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     609 passed (82 files)
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             226 passed
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  599 passed (20 files)
  $ npm run test:e2e                                   46 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27141 passed, 35 skipped; 1 failed in 5 files: a
      privileged database (four files, the new auditRetentionGrant among them) and the seccomp PDF sandbox,
      limits of this container (DATA-010, MAPPE-004)
  ```
- **2026-11-29 · Step 42 (D-158): the H5P editor's messages show ✗ and «Feil:», not only red** — the owner, who
  also leads ALU, approved the design with the recommended option: a message is also said. H5P's editor showed what
  is wrong with a field (an empty required field, a refused SVG upload) as red text only, against HVL's rule that
  something wrong never relies on colour alone, and no screen reader said it.
  - **The prefix (`UD-013`, amended).** The theme's generated CSS draws «✗ Feil:» (`nn`, `nb`) or «✗ Error:» (`en`),
    the words of our own editor page's error label, in front of each message H5P writes about a field: in its
    `.h5p-errors` box, in `.libwrap.errors` and in InteractiveVideo's time conflict, with one rule each. Its CSS
    alternative text is the label without the icon, so a screen reader reads «Feil:» and the message. The texts are
    the theme's i18n key `editor.errorPrefix`.
  - **Said once (`UD-013`, `UD-010`).** A new theme script, `editorErrors.js`, gives each message box the interface
    language: the `lang` of the editor page that holds H5P's frame, whose own `lang` is the activity's. It keeps one
    visually hidden status region of its own at the end of the frame, made before any message, and says there each
    new message once, «Feil: …». H5P checks every field again on «Lagre» and «Kopier», emptying and refilling each
    box, and the region says nothing then. It adds nothing inside H5P's boxes: H5P judges a field valid when its box
    has no children. H5P's own red stays.
  - **Tests that failed first:**
    - the generated CSS's prefix in the three languages, its rule, and the build's refusal of a prefix without ✗
      (8 tests);
    - the script's tests (its file was missing);
    - the theme's file list;
    - the new browser test in the real editor (no prefix drawn).
  - **What the tests show:** in the real editor with a real ImageHotspots activity in nynorsk, an empty title and a
    refused SVG upload show «✗ Feil:» in front of the message. Chromium's own accessibility tree holds «Feil:» and the
    message, without the ✗. The box has `lang="nn"`, and the status region says «Feil: …» once. When H5P checks the
    title again with the same message, the region says nothing; the refusal that follows is the one thing it says.
    For an author with an English interface, the prefix is «✗ Error:» and the box is marked `en`, while H5P's frame
    keeps the activity's `nn`. Filled in again, the title counts as valid: its box is empty. axe finds nothing new on
    the ImageHotspots editor with a message showing, in the light theme and with forced colours.
  - **A second, independent read (read-only)** found no High point. Its Medium point was true: the first design
    made every box a live region, so each «Lagre» and «Kopier» would have read every open message again. The status
    region replaced it. Its Low points changed:
    - one CSS rule per selector, so a browser without `:has()` still draws the others;
    - the unknown-library message and InteractiveVideo's time conflict are covered;
    - a box that arrives with its message already in it is said too;
    - the browser test reads Chromium's accessibility tree, not Playwright's model of it;
    - D-158 states the reason against a hidden text node exactly, and drops a sentence no test showed;
    - the link from an error to its field (`aria-describedby`, `UD-013`) is recorded as applying to our own forms,
      not to H5P's editor, and the manual protocol asks testers what that means.
  - The browser test and the new accessibility case ran three ways before the first push, and passed each time:
    - as written: 19 s and 34 s;
    - with every answer 1.5 s late: 57 s and 77 s;
    - with all four processors busy: 43 s and 59 s.
  - Screenshots of the editor with both messages, in nn at 1280 and 390 px, went to the owner during the work.
  - The manual protocol §8 asks testers to confirm with each screen reader that a message is read once, as «Feil:»
    and the message, and not again on «Lagre» or «Kopier». The conformance report's evidence for 1.4.1 and 4.1.3
    names the new tests.
  - The gate ran on commit `3b459fa38f23`, after the second read's corrections. Nothing failed that does not fail in
    this container for every step. The accessibility run on that commit (601 tests in 20 files) is recorded in the
    conformance report. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 229 s (the PDF printed in the app
      container with the sandbox seen in /proc; the standstill and restart checks passed)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             946 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --from-run=<the gate's run>   recorded commit 3b459fa38f23 (clean)
  $ npx vitest run --project web                       759 passed (114 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     609 passed (82 files)
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             244 passed (20 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  601 passed (20 files)
  $ npm run test:e2e                                   46 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27145 passed, 35 skipped; 1 failed in 5 files: a
      privileged database (four files) and the seccomp PDF sandbox, limits of this container (DATA-010, MAPPE-004)
  ```
- **2026-11-29 · Step 43 (D-159): Dependabot's five minor and patch updates of November, taken by hand** — the owner
  asked for Dependabot's pull request #38 to be taken. Its checks had passed, on a `main` before steps 36–42, and its
  lock file wrote one version with a `^` where the manifest pins it exactly.
  - **The updates (`SEC-007`).** By exact pin: `@aws-sdk/client-s3` and `@aws-sdk/lib-storage` 3.1177.0 (the file
    storage), `@axe-core/playwright` 4.14.1 (the accessibility scanner in the tests), `eslint-plugin-jsdoc` 65.5.4
    (the comment checker) and `@types/react` 19.3.1 (type files of the web app). The lock file's 20 changed package
    entries are the versions and checksums of Dependabot's proposal; one of them, `@es-joy/jsdoccomment` 1.2.1, is
    Dependabot's where npm would have taken 1.2.3, published on the day of Dependabot's run. Newer releases wait for
    the next monthly run.
  - **Read before they were taken.** The old and new published files side by side. The storage packages change version
    strings, the models of credential services the server does not call, and, in `@smithy/core`, what an aborted
    request reports; the server never aborts a request to S3. The scanner adapter now checks that a frame can run
    scripts before it scans it, and drops one that cannot without a word, as it drops a slow one; our scans already
    fail when they miss a shown H5P frame, and the `[UD-030] control` test in
    `apps/server/a11y/axeContentTypes.a11y.test.ts` still shows that.
  - **`@types/react`** stays 19.3.0 at the root, which still fits `@types/react-dom` and the packages of Prisma's
    database tool (development only), and 19.3.1 is nested for `apps/web`, as in Dependabot's proposal. Nothing runs
    from type files; the typecheck passes with both.
  - **The architecture paper** named `@aws-sdk/client-s3` 3.1155.0 and `openid-client` 6.8.8, both already behind; it
    now names the pinned versions, and its other npm versions were checked against the manifests.
  - **What the checks show:** every version is pinned and every licence fits; the advisory check finds nothing new;
    the SBOM lists 443 npm packages, as before, 16 with a new version. Typecheck, lint over every file with the new
    comment checker, and formatting pass with nothing new. The 30 storage tests pass against the S3 emulator
    (`apps/server/test/h5p/S3TemporaryFileStorage.test.ts`, `S3ContentFileStore.test.ts`, `s3Objects.test.ts`,
    `contentStorage.int.test.ts`, `activityFileLimits.int.test.ts`, `sharedState.int.test.ts` and
    `apps/server/test/infra/s3Client.test.ts`).
  - **The scans inside H5P's frames, run three ways:** the two accessibility files that scan inside the player's and
    the editor's frames (`apps/server/a11y/axeContentTypes.a11y.test.ts`, `axeEditor.a11y.test.ts`) pass as written
    (53 of 53, 245 s) and with all four processors busy (53 of 53, 324 s). With every answer 1.5 s late (1 093 s), 51
    pass and 2 fail: the Column editor's «Collapse all content» button has no name a screen reader can read, in both
    colour modes. H5P's list editor hides the button's text when it measures too little room, and gives it no other
    name; at 390 px width that happens every time, at normal speed. The update does not cause it: the old scanner
    4.14.0 shows the same in two of three slowed runs, the new one in three of three. Repairing it is a step of its
    own, for the owner to decide (D-159).
  - The gate ran on commit `b9e71ed66c45`. Nothing failed that does not fail in this container for every step. The
    accessibility run on that commit is recorded in the conformance report: 601 tests in 20 files, as before. One item
    left to review by hand is gone, the MultiChoice score bar caught mid-animation, which earlier runs with the old
    scanner showed in some runs (steps 40 and 42) and not in others (step 41). Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 230 s (the PDF printed in the app
      container with the sandbox seen in /proc; the standstill and restart checks passed)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --from-run=<the gate's run>   recorded commit b9e71ed66c45 (clean)
  $ npx vitest run --project web                       759 passed (114 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     609 passed (82 files)
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             244 passed (20 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  601 passed (20 files)
  $ npm run test:e2e                                   46 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27145 passed, 35 skipped; 1 failed in 5 files: a
      privileged database (four files) and the seccomp PDF sandbox, limits of this container (DATA-010, MAPPE-004)
  ```
- **2026-11-29 · Step 44 (D-160): the check a step runs before its push follows its risk, and low-risk steps share a
  pull request** — the owner asked whether the full local check is needed every time and whether changes could share a
  pull request, and chose both: «tiered checks», then «batch 43 and 44». Documents only; nothing the service does
  changes.
  - **Which check (Evaluator Guide §5.2).** A milestone session still runs its row of §5. A security repair step runs
    its full gate here before the first push when it changes security or privacy behaviour, the database, sign-in, the
    LTI launch or grade sync, the image, the deploy files, a workflow or a check, or takes a major version or an
    update that changes code we run; when in doubt, the full gate. Any other step, documents-only steps among them,
    gets the targeted check: the quick checks every time, the tests that import what it changes, the `tools` tests
    when a document changes, its new or changed browser tests three ways, the accessibility suite when a page, the
    theme or that suite changes, and the build when the web app or a package changes. GitHub's «Session gate» still
    runs on every pull request.
  - **Which steps share a pull request.** Related steps that get the targeted check go in one pull request, two to
    four at a time, as the approved plan names them; a step that needs the full gate shares one only with
    documents-only steps. The pull request is opened when its last step is done. Steps 43 and 44 are the first pair.
  - **Where results go.** A step's entry names its check and holds what ran here; GitHub's result for a pull request
    goes into the first entry written after its run has finished. GitHub's result for step 42 (pull request #44, head
    `b8d2014`): «Session gate» passed (run 46266957357, 61 of the 75 minutes `ci.yml` allows), the image build and app
    stack smoke test passed (run 46266957321), and code scanning passed. At 61 minutes, splitting GitHub's run into
    parallel parts is the next thing to propose (D-160, alternative (c)).
  - **A second, independent read (read-only)** found no High point. Its Medium points changed the text: GitHub's
    result now goes into the first entry after its run, which also works when steps share a pull request; the step's
    full gate is named command by command; the rule applies to security repair steps, and a milestone session keeps
    its row of §5; documents-only steps get the targeted check by name; GitHub's run is called its own full check, not
    the same gate; the quick checks gained `content:check`, `tokens:check`, the privacy inventory check and
    `docs:api`, the `tools` tests run when a document changes, the build runs when a package changes; and what the
    targeted check leaves to GitHub is stated. Its Low points sharpened the batching rule (who names a batch, a step
    alone, a repair after a red run) and this table's status row.
  - **Changed:** `CLAUDE.md` §4 step 4 and an operational rule; the Evaluator Guide's §5 introduction, its §5.1 table
    and a new §5.2; `docs/DECISIONS.md` D-160; one sentence each in `docs/assurance/how-it-was-built.md` §5.1 and
    `docs/assurance/human-review.md` §2.4; `docs/site/index.html` regenerated.
  - **Check: the targeted check** (documents only), the first use of the rule. Output:

  ```
  $ npm run typecheck
  exit 0
  $ npm run lint && npm run format:check
  lint exit 0
  All matched files use Prettier code style!
  $ npm run lint:css
  exit 0
  $ npm run doc:lint && npm run check:filesize
  ✓ doc-lint: 11 checks passed.
  ✓ doc-lint: file-size passed.
  $ npm run spec:trace -- --check --done-through=S6
  ✓ 127 requirements, traceability up to date.
  $ node tools/spec-site/buildSpecSite.mjs --check
  ✓ docs/site/index.html is up to date.
  $ npm run content:check
  exit 0
  $ npm run tokens:check
  exit 0
  $ npm run privacy:inventory-check
  ✓ privacy:inventory-check: 22 models, 182 fields, all in docs/privacy/DATA-INVENTORY.md.
  $ npm run docs:api
  exit 0
  $ npx vitest run --project tools
   Test Files  82 passed (82)
        Tests  609 passed (609)
  ```
- **2026-11-29 · Step 45 (D-161): GitHub's check runs in five parallel parts** — the owner chose «split the check».
  GitHub's «Session gate» ran every command one after another in one job and took 61 of its 75 minutes on pull request
  #44: setup and the quick checks 3 minutes, the unit and integration tests 28, the end-to-end tests 9, the
  accessibility suite 20.
  - **GitHub's result for steps 43–44** (pull request #45, head `dd3f322`): «Session gate» passed in 74 min 37 s, 23 s
    inside its limit (run 46289949497: the tests 35.7 min, the end-to-end tests 11.3, the accessibility suite 23.2);
    the image build and app stack smoke test passed (run 46289949499); code scanning passed. The same commands took 13
    minutes longer than on #44 a few hours before.
  - **The parts (`.github/workflows/ci.yml`).** One job with a matrix of five parts on separate runners, each with the
    same services, settings and setup: the quick checks and documents, the unit and integration tests in two halves
    (`npm test -- --shard=1/2` and `--shard=2/2`, 439 of the 878 test files each), the end-to-end tests with the live
    seam, and the accessibility suite with its report. A failing part lets the others finish. Each part has a
    60-minute limit.
  - **«Session gate» decides as one.** A last job with that name waits for the parts and fails unless all of them
    passed, so `main`'s ruleset, which requires that check, is unchanged. It runs whatever happened to the parts, a
    cancelled run included (`if: always()`): GitHub counts a skipped job as passed, even as a required check. It
    checks nothing out and runs no action.
  - **Tests written first** (`tools/doc-lint/test/ciGateParts.test.mjs`): the five parts side by side and to the end,
    the halves covering every test, each long suite in its own part, a time limit on every job, and «Session gate»
    waiting for every part, running whatever happened and passing only when all of them passed. All five failed on the
    old workflow and pass on the new one. A sixth, from the second read, refuses a condition that names no part or
    leaves a step running in none; with one condition misspelt (`'check'`) it fails, and passes again once the file is
    restored. The workflow check's test of a job permission now edits the «Session gate» job, since `runs-on:
    ubuntu-24.04` now occurs twice (`tools/dependency-check/test/checkWorkflows.test.mjs`). actionlint 1.7.12
    (shellcheck off) finds nothing in the three workflows.
  - **A second, independent read (read-only)** found no High point. Its two Medium points changed the step: «Session
    gate» first ran only when the run was not cancelled, which would have left a cancelled run's required check
    skipped and so passed, and the tests did not catch a part named wrong in a condition. Its Low points corrected the
    shard counts, two comments in `ci.yml`, the assurance paper's description of GitHub's run, and this entry.
  - **Documents.** D-161; the Evaluator Guide's §5.1 and two sentences of §5.2; the line references into `ci.yml` in
    `docs/assurance/how-it-was-built.md`, `architecture.md`, `threat-model.md`, `human-review.md` and `README.md`
    point at the new lines, each checked by its text, and the cells and sentences that describe GitHub's run say what
    changed; `docs/site/index.html` and `docs/TRACEABILITY.md` regenerated.
  - **Check: the full gate**, as D-160 names for a change to a workflow. It ran on commit `8e3e32d0584c`. Nothing
    failed that does not fail in this container for every step. No test title changed, so the conformance report stays
    as recorded. Each half of the unit and integration tests also ran alone, as a part runs it on GitHub. Together they
    ran the 878 files and 29 085 tests that the projects run one by one, with the same five files failing, all in the
    first half; so no test relies on another half's tests. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 195 s (the PDF printed in the app
      container with the sandbox seen in /proc; the standstill and restart checks passed)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest, tokens that read
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       759 passed (114 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     615 passed (83 files)
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             244 passed (20 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  601 passed (20 files)
  $ npm run test:e2e                                   46 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27145 passed, 35 skipped; 1 failed in 5 files: a
      privileged database (four files) and the seccomp PDF sandbox, limits of this container (DATA-010, MAPPE-004)
  $ npm test -- --shard=1/2                            6904 passed, 29 skipped (439 files); the same 5 files failed
  $ npm test -- --shard=2/2                            22145 passed, 6 skipped (439 files)
  ```
- **2026-11-29 · Step 46 (D-162, D-163): Dependabot's six updates of late November, taken by hand, and a 7-day
  cooldown** — the owner asked for #46 to be taken as #38 was (D-159), not merged as it is, and closed #46.
  - **GitHub's result for step 45** (pull request #47, head `91f8f5e`), the first run in five parts (D-161): «Session
    gate» passed 22 min 36 s after the run started (run 46308334016), set by its longest part. The parts: the quick
    checks 3 min 28 s, the first test half 14 min 41 s, the second 19 min 8 s, the end-to-end tests 13 min 28 s, the
    accessibility suite 22 min 28 s; «Session gate» itself 5 s. Together they used about 73 runner minutes: about 12
    more than the single job on #44, which D-161 measured and expected about 8 more than, and one less than the
    single job on #45, which ran 13 minutes slower than #44. GitHub counts each job in whole minutes, 77 in all. The
    image build and app stack smoke test passed in 4 min 26 s (run 46308334021); code scanning passed.
  - **The updates (`SEC-007`).** By exact pin: `@aws-sdk/client-s3` and `@aws-sdk/lib-storage` 3.1178.0 (the file
    storage), `vitest` 5.1.2 (the test runner; Dependabot's resolution also takes `vite` 8.4.0 and `rolldown` 1.3.4),
    `eslint-plugin-jsdoc` 65.5.6 (the comment checker), `@types/node` 24.19.4 and `@types/react` 19.3.3 (type files).
    The lock file is Dependabot's, with `apps/web`'s entry at the exact pin instead of `^19.3.3`: npm's own
    resolution listed six copies bundled inside Tailwind's WebAssembly package, which `check:lockfile` refuses because
    they have no checksum of their own. Against the lock file before, 30 entries change, one is added (a Windows-only
    helper of `vite`) and one is removed; 947 registry packages, as before.
  - **Read before taking them.** The storage packages change version strings and, in `client-s3`, one development
    dependency of its own (`npm diff`), so nothing the server does changes. The test runner and its build tools run
    only in tests; each test half still holds 439 files (`npx vitest list --shard=1/2 --filesOnly`, and `2/2`). Lint
    over every file reports nothing before and after; a
    probe file shows the DOC-002 rule still refuses an exported function without TSDoc.
  - **What the checks show:** every version is pinned (`check:pins`), the lock file holds 947 packages from the
    registry with sha512 checksums (`check:lockfile`), 453 production packages fit the licence (`check:licences`), the
    advisory check finds nothing new (`check:audit`), and the SBOM lists 443 npm packages, as before, three with a new
    version. Typecheck and lint pass. The 30 storage tests pass against the S3 emulator (the seven files step 43 names).
  - **A 7-day cooldown (D-163).** The owner asked why Dependabot could not give a break, and chose a 7-day cooldown:
    Dependabot proposes a version of an npm package or an action only once it is 7 days old
    (`.github/dependabot.yml`), so a release made with a stolen publishing key and withdrawn within those 7 days is
    not proposed by it. It holds neither a package that an update brings with it into the lock file nor a hand
    update. It does not stop the rebuild either: a package that publishes almost daily also has a version that turns
    7 days old almost daily, so a merge that changes `main`'s package files can still renew the pull request. The
    images keep none: a new base image digest carries the operating system's security fixes. GitHub's own check of
    the settings file passed on pull request #48. Test first: `ciDependencyGates.test.mjs` failed on the file before
    and passes after, and fails when the wait is narrowed or put on the images; the threat model (T-90) and the risk
    analysis (ROS-24) say so, and now count the lock file's 947 registry packages and the SBOM's 443.
  - **Documents.** D-162 and D-163; the architecture paper's package row names 3.1178.0
    (`docs/assurance/architecture.md`); the SBOM; `docs/site/index.html` and `docs/TRACEABILITY.md` regenerated. No
    page changes, so no screenshots; no browser test changes, so no slowed runs.
  - **Check: the full gate**, as D-160 names for an update whose published files change code the server runs
    (§5.2), here only in the storage packages' version strings. It started on commit `59fbc4eee20b`; the two commits
    after it change documents, the Dependabot settings and one tools test, and the checks that read them (the tools
    tests, doc-lint, traceability, the spec website) ran after them; lint and formatting checked them at commit. Nothing
    failed that does not fail in this container for every step. No accessibility test title changed, so the
    conformance report stays as recorded. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 216 s (the PDF printed in the app
      container with the sandbox seen in /proc; the standstill and restart checks passed)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest, tokens that read
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       759 passed (114 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     616 passed (83 files), the cooldown test among them
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             244 passed (20 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  601 passed (20 files)
  $ npm run test:e2e                                   46 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27145 passed, 35 skipped; 1 failed in 5 files: a
      privileged database (four files) and the seccomp PDF sandbox, limits of this container (DATA-010, MAPPE-004)
  ```
  - **Second read** (independent, read-only), twice. Of the updates: no High point; its points on the wording and on
    the timing baseline were acted on. Of the cooldown: no High point; its two Medium points corrected what the
    texts claimed (the cooldown does not stop the rebuild, and holds only what Dependabot itself proposes), and its
    Low points were acted on: the test reads the file as YAML and holds every entry, the advisory sentence names
    high and critical advisories, D-145 points to D-163, and T-90 names the test. The targeted check ran on the
    correction: the tools tests, lint, formatting, doc-lint, traceability and the spec website.
- **2026-11-30 · Steps 47 and 48 (D-164, D-165): the editor's collapse button has a name, and each field of H5P's
  editor points at its message** — the owner approved a plan of three editor steps; these two share a pull request,
  with the targeted check (D-160), and the third has its own.
  - **GitHub's result for step 46** (pull request #48, head `e0523ee`): «Session gate» passed 21 min 25 s after the
    run started (run 46325375123). The parts: the quick checks 2 min 42 s, the first test half 15 min 49 s, the
    second 19 min 28 s, the end-to-end tests 10 min 23 s, the accessibility suite 21 min 16 s; «Session gate» itself
    5 s. The image build and app stack smoke test passed in 5 min 11 s (run 46325375205); code scanning passed. The
    run on the head before it (`9ae0d1a`) was cancelled when the correction was pushed, and «Session gate» reported
    that as a failure, as D-161 makes it do.
  - **Step 47: the collapse button (`UD-030`, D-164).** H5P's list editor hides the text of the button that collapses
    or expands every item when it measures too little room (always at 390 px), and gives it no other name.
    `a11yEditorRepairs.js` (repair (n)) points the button's `aria-labelledby` at its own label, which names it while
    hidden and follows the text H5P writes after a press. A name H5P gives the button itself (`aria-label`, or an
    `aria-labelledby` the repair did not write) wins. The name is H5P's text, which its Nynorsk and Bokmål files
    leave in English. Tests first: `collapseButtonName.browser.int.test.ts` opens the real Column editor at 390 px
    and reads Chromium's accessibility tree; it found no name before the repair.
  - **Step 48: each field points at its message (`UD-013`, D-165).** A new theme script, `editorErrorLinks.js`, gives
    a field's control the message box's `id` at the end of `aria-describedby` (after H5P's link to the description)
    and `aria-invalid="true"` while the box holds a message, and takes both away when the box empties or goes. The
    control is the one the field's label names, a tick box inside its label, or, for rich text, CKEditor's editable
    area while it runs. Nothing goes inside a box. A list's message, the content-type picker's and InteractiveVideo's
    time conflict belong to no field's control and keep D-158's status region only. Tests first:
    `editorErrorLinks.test.ts` (11 cases) and `editorErrorLinks.browser.int.test.ts`, which reads Chromium's tree in
    the real editor for an emptied title and an emptied rich-text question.
  - **A second, independent read (read-only)** found one High point, which was true: CKEditor's view removes every
    attribute it does not hold from its editable area on each focus and blur, so the link went when an author left a
    wrong rich-text field and came back. The browser test now leaves the running CKEditor and comes back; it failed,
    and passes since the script also watches the two attributes and writes them again. Its Medium points: a list's
    message is named as left, the collapse test leaves out H5P's hidden measuring copies, and D-165's test bullet
    says only what the tests show. Its Low points were acted on: the repair keeps a name H5P gives by
    `aria-labelledby`, a removed box unlinks its control, the script no longer watches text changes, and the draft
    for H5P suggests CKEditor's view writer.
  - **The browser tests, three ways** (both files, three tests): as written 47 s, with every answer 1.5 s late 80 s,
    with every processor busy 89 s. The first slowed run found a test that assumed one collapse button while the
    lists inside the Column's items had loaded theirs; the test now reads the Column's own.
  - **The editor scans:** `axeEditor.a11y.test.ts` passes, 28 of 28, and the items to review by hand are the same as
    in step 43's run for each of the 24 editor scans.
  - **Not here:** the conformance report's generated evidence for 3.3.1 still lists our own forms' tests only, since
    naming the editor's tests there changes the report's generator, a check (D-160).
  - **Documents.** D-164 and D-165, with pointers from D-159 and D-158; `UD-013`'s amendment in spec 03; the manual
    test protocol §8 (testers come back to a wrong field, rich text too); the conformance report's note on barriers;
    two drafts for H5P (`docs/upstream/h5p-accessibility/editor-list-collapse-button.md`, `editor-error-links.md`) and
    their table; `docs/site/index.html` and `docs/TRACEABILITY.md` regenerated. No page of ours changes, so no
    screenshots.
  - **Check: the targeted check** (D-160): the theme scripts change what runs in H5P's documents in the browser, and
    nothing about security, privacy, data, sign-in, the image or a check. It ran on commit `cfaf574a66d7`, after the
    second read's corrections; the commits after it change `PROGRESS.md` and the spec website only. The server tests
    are the ones of what changed: `test/h5p` (every theme and H5P browser test), the theme routes, the answer headers,
    the server pages, the statement rows and the editor's save dialog. Output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    127 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run content:check && npm run tokens:check      exit 0
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run docs:api && npm run a11y:report -- --check exit 0
  $ npx vitest run --project hvl-h5p-theme             256 passed (21 files)
  $ npx vitest run --project tools                     616 passed (83 files)
  $ npx vitest run --project server test/h5p …         19646 passed (158 files)
  $ npm run build                                      exit 0
  $ npm run test:a11y                                  601 passed (20 files)
  ```
- **2026-11-30 · Step 49 (D-166): H5P's editor itself speaks Nynorsk, from HVL's texts in `content/`** — the third
  of the three editor steps the owner approved. It has its own pull request and the full gate (D-160), since it puts
  a new kind of text into the editor's page.
  - **GitHub's result for steps 47 and 48** (pull request #50, head `82705ee`): «Session gate» passed 21 min 2 s after
    the run started (run 46371876582). The parts: the quick checks 3 min 57 s, the first test half 14 min 51 s, the
    second 14 min 57 s, the end-to-end tests 11 min 18 s, the accessibility suite 20 min 56 s; «Session gate» itself
    4 s. The image build and app stack smoke test passed in 4 min 46 s (run 46371876426); code scanning passed.
  - **What changes (`H5P-008`, D-166).** The pinned editor's `language/nn.js` has 255 texts; 155 were English («Use»,
    «Add title», «Collapse all content») and others Bokmål or a mix («Fjern bilde», «Innstillinger og tekstar»).
    `content/h5p-tekstar/editor-texts.nn.yaml` now gives 205 of them in Nynorsk, and `editor-texts.nb.yaml` the 4
    that `nb.js` leaves English; both are drafts until HVL's language advisers and ALU read them (Q2, Q17). The
    server loads them at start with the rest of `content/` and refuses a broken file. The editor page's integration
    object carries the author's language's texts (`hvlEditorTexts`, none for English), and a theme script,
    `editorTexts.js`, loaded after the editor's language file, replaces those keys of `H5PEditor.language.core`. The
    46 texts `nn.js` already has in Nynorsk, and three whose English holds markup, stay the editor's own.
  - **SECURITY.** H5P's editor joins its texts into markup and into double-quoted attributes, so a text is one line
    and holds no `<`, `>`, `&`, `"`, `'` or `` ` ``, and exactly the placeholders of its English; a key is a plain
    identifier that never reaches a prototype. `npm run content:check` also compares each `en` with the installed
    editor's `language/en.js`; in CI a missing editor is a problem, on a maintainer's machine the summary says the
    comparison was skipped. The theme script writes only a key the loaded editor has as a text of its own.
  - **Tests first:** `editorTextsContent.test.ts` and `editorTextsInstalled.test.ts` (the files and every refusal, with
    a shared fixture), `editorTexts.test.ts` in the theme (texts parsed inside the frame, so `__proto__` arrives as a
    key), `editorIntegration.test.ts`, and `editorTexts.browser.int.test.ts` in the real editor for a Nynorsk, a
    Bokmål and an English author. The browser test ran three ways before the first push: as written 25 s, with every
    answer 1.5 s late 55 s, with every processor busy 41 s; after the correction once more, 22 s.
  - **The full gate found one real point.** Its first run, on `444b191`, failed the editor scans of Blanks and
    DragText (4 tests, light and forced colours): H5P's important-instructions button shows `hide` and is named by
    `hideImportantInstructions`, and HVL's «Gøym» sat on a button `nn.js` names «Skjul viktige instruksjonar», a name
    without its visible word (`UD-030`, WCAG 2.5.3). The Nynorsk file now gives «Gøym viktige instruksjonar», a
    content test keeps the two together, and the README tells editors. No other text of the editor or its
    content-type picker names a button by another text than it shows. The scans pass again, 28 of 28.
  - **A second, independent read (read-only)** found no High point. Its Medium point was true: about 20 texts of
    `nn.js` were still Bokmål or a mix and neither translated nor named as left; the Nynorsk file now has them. Its
    Low points were acted on: `&` is refused, so a text reads the same where H5P shows it as plain text; the
    comparison reads only the editor's own keys (`toString` is refused); the summary names a skipped comparison;
    D-166 says the language file is loaded instead of the English one and why the single quotation mark is refused;
    the README says which parts of the licence and metadata dialogs are covered; and six of its wording suggestions
    were taken («Vil du byte innhaldstype?», «Lista kan ha høgst :max element.»).
  - **The conformance report** now names D-165's editor tests under 3.3.1 (tests: 2), which steps 47 and 48 left for a
    step with the full gate.
  - **Screenshots** of the editor in `nn` at 1280 and 390 px, before and after, went to the owner during the step.
  - **Documents.** D-166 (amends D-111); `H5P-008`'s amendment in spec 01; `content/h5p-tekstar/README.md`; the
    Evaluator Guide's item 22; the conformance evidence; `docs/TRACEABILITY.md` and `docs/site/index.html`
    regenerated. The branch was brought level with `main` after #50's merge.
  - **Check: the full gate** (D-160: a text that reaches the editor's page is a security matter). It ran again on
    `10e1238`, after the correction and the merge of `main`; the commit after it changes `PROGRESS.md` and the spec
    website only. Nothing failed that does not fail in this container for every step. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 544 s (the PDF printed in the app
      container with the sandbox seen in /proc; the standstill and restart checks passed)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest, tokens that read
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0 (… editor texts: 205 in nn, 4 in nb (draft))
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       759 passed (114 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     616 passed (83 files)
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             262 passed (22 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  601 passed (20 files)
  $ npm run test:e2e                                   46 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27172 passed, 35 skipped; 1 failed in 5 files: a
      privileged database (four files) and the seccomp PDF sandbox, limits of this container (DATA-010, MAPPE-004)
  ```
- **2026-11-30 · Steps 50 and 51 (D-167, D-168): Node 24.22.3 in the image, and the rest of H5P's editor in
  Nynorsk** — the owner asked for both «in one go» and chose «everything» for the second. They share one pull request
  and one full gate, which D-168 records against D-160; each needs the full gate on its own.
  - **GitHub's result for step 49** (pull request #51, head `17cdded`): «Session gate» passed 26 min 5 s after the run
    started (run 46403601431). The parts: the quick checks 2 min 44 s, the first test half 15 min 34 s, the second
    13 min 50 s, the end-to-end tests 10 min 2 s, the accessibility suite 25 min 59 s; «Session gate» itself 3 s. The
    image build and app stack smoke test passed in 4 min 50 s (run 46403601387); code scanning passed.
  - **Step 50 (D-167, `SEC-007`).** Dependabot's #49 proposed a new digest of `node:24-bookworm-slim`: Node 24.22.3,
    a security release of 2026-11-11 with fifteen fixes, seven rated High (HTTP/2 streams and buffers, a TLS server
    crash reachable from the network, SNI through session resumption). As D-150 says, the digest is taken by hand with
    the parts list and the architecture paper's Node row; the Docker smoke test ran on the image built from it, and
    #49 closes once `main` holds the digest.
  - **Step 51 (`H5P-008`, D-168).** Counted from the installed files, an author in Nynorsk met about 1,550 texts that
    H5P leaves English or Bokmål. Now:
    - **The content types' fields** (`library-texts.nn.yaml`): 1,259 new entries for the ten types and the 41 pieces
      inside them, in four new groups beside `defaults` and `labels`: help texts (`descriptions`), list item names
      (`entities`), placeholders and dropdown choices (`options`, written `path=value`). The overlay sets them in the
      `nn` language file; `content:check` compares each `en` with the installed library; every text keeps the
      placeholders of its English (`textPlaceholders.ts`, shared with D-166's files). The same file now also has 217
      words of the editor widgets those types load (`H5PEditor.*`: Branching Scenario's editor, the range list, the
      textual editors), under `libraryStrings`; the screenshots showed «Distribute Evenly», and the count had missed
      them.
    - **The H5P server library** (`h5p-server-texts.nn.yaml`, new): 291 texts of its licence and metadata forms, its
      core words and the names of the types and pieces, laid over its own «nn» (copies of its Bokmål) before the
      translation function is built; each key and `en` is checked against the server library's English at every
      start. The content-type list, which showed the libraries' English titles, now shows HVL's names for a Nynorsk
      author («Fleirval», «Kolonne»).
    - Both files are drafts for HVL's language advisers and ALU (Q2, Q17). Bokmål and English authors see what they
      saw before.
  - **SECURITY.** D-111's rule holds for the field texts (one line, no `<`, `>` or `"`), D-166's for the server
    library's (also no `&`, `'` or `` ` ``); a text whose English holds markup is left as H5P ships it; a key never
    reaches a prototype; a broken file stops the start with its line.
  - **Tests first:** `h5pTextsGroups.test.ts` (the four groups and the placeholder rule; its 4 tests failed before),
    `h5pServerTextsContent.test.ts`, `hvlServerTextResources.test.ts` and `contentTypeTitles.test.ts` (failed before:
    the modules did not exist), `applyLanguageOverlay.test.ts` (two new cases), and the coverage test
    `h5pTextsCoverage.test.ts`, which walks the installed libraries as the editor offers them and fails on any text an
    author meets without a Nynorsk entry, widget words included. `editorFieldTexts.browser.int.test.ts` opens the
    real editor for a Nynorsk, a Bokmål and an English author: before the change the Nynorsk case failed and the other
    two passed; now all pass. It ran three ways before the first push: as written 28.6 s, with every answer 1.5 s late
    80.3 s, with every processor busy 50.5 s.
  - **Found on the way, and left (D-168):** the folder `H5P.RowColumn-1.3` names itself H5P.Column 1.3 in its
    `library.json`, so the editor finds H5P.RowColumn at 1.0, which the file covers; the type list's search field is
    a default of H5P's hub client; «Additional information» in the metadata form is written by the editor's program
    code, and «Data Reset» and «OK» in the player's changed-activity dialog by H5P core's; 3 widget texts span several
    lines, which the overlay cannot carry. Each is a later step, with Bokmål's own English leftovers and the learners'
    texts beyond D-111's.
  - **A second, independent read (read-only)** found no High point. Its Medium point was true: «Public Domain» was
    «Offentleg eigedom», which means property the public owns; the licence names now say «allemannseige». Of its Low
    points: the claim that an English author sees Bokmål names in the «add» menus was wrong (the server library does
    not translate names for English) and is gone; D-168's leftovers now name the «important» boxes, the Content Hub's
    «discipline» texts, a field name used twice in one group and the syntax example the placeholder rule keeps; the
    README's editor-texts row and D-168's count (1,277 texts, 18 of them D-111's) are current; the coverage test reads
    a numeric choice value; and its wording points were taken («Gøym» for Hide throughout, as in D-166's files;
    «Poststad», «Bilete i biletglidaren», «Tillat å gå tilbake», «Høgste tal på alternativ per rad»). Left for HVL's
    language advisers: CoursePresentation's learner text «Sider» against the editor's «lysbilete» (D-111's draft).
  - **Screenshots** of the editor in `nn` at 1280 and 390 px, before and after (a form, the licence and metadata dialog,
    the type list), went to the owner during the step.
  - **Documents.** D-167 and D-168; `H5P-008`'s amendment in spec 01; `content/h5p-tekstar/README.md` and
    `content/README.md`; the Evaluator Guide's item 22; `docs/assurance/architecture.md` and the parts list;
    `docs/TRACEABILITY.md` and `docs/site/index.html` regenerated. `docs/assurance/compared-with-h5p.md` has no row on
    texts, and this step adds none: the files are HVL's own and are checked as D-166's are.
  - **What the first full gate found** (on `64851cb`), all from step 51 and corrected in `95075d9`: two existing
    browser tests still expected the server library's Bokmål for a Nynorsk learner («Full skjerm»; «Dette innholdet
    har endret seg …» in the changed-activity dialog) and now expect HVL's Nynorsk («Fullskjerm»; «Dette innhaldet er
    endra sidan du brukte det sist.»); and `npm run docs:api` found the new `ContentTypeListSource` method without its
    doc comment. The two tests ran three ways before the first push (14 tests): as written 79.3 s, with every answer
    1.5 s late 218.1 s, with every processor busy 123.7 s. D-046 gained a line saying HVL's Nynorsk lies over the
    server library's.
  - **Check: the full gate** (D-160: an image update, and texts that reach the editor's page). It ran first on
    `64851cb` and found the three points above; it ran again on `95075d9`, after their correction; the commit after it
    changes `PROGRESS.md` and the spec website only. Nothing failed that does not fail in this container for every
    step. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 240 s (the build printed Node v24.22.3; the
      PDF printed in the app container with the sandbox seen in /proc; the standstill and restart checks passed)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest, tokens that read
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0 (… H5P texts: 1567 in nn, 93 in nb …, editor texts: 205
      in nn, 4 in nb (draft), H5P server texts: 291 in nn (draft))
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       759 passed (114 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     616 passed (83 files)
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             262 passed (22 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  601 passed (20 files)
  $ npm run test:e2e                                   46 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27245 passed, 35 skipped; 1 failed in 5 files: a
      privileged database (four files) and the seccomp PDF sandbox, limits of this container (DATA-010, MAPPE-004)
  ```
- **2026-11-30 · Steps 52 to 55 (D-169 to D-172): H5P's texts for learners and Bokmål authors, the words in H5P's
  program code, and a named package refusal** — the owner asked for the four «in one go». They share one pull request
  and one full gate, which D-169 records against D-160; each needs the full gate on its own (texts and scripts that
  reach the page, and an import check).
  - **GitHub's result for steps 50 and 51** (pull request #52): «Session gate» passed 25 min 20 s after the run
    started (run 46455019556). The parts: the quick checks 2 min 56 s, the first test half 16 min 30 s, the second
    16 min 12 s, the end-to-end tests 10 min 27 s, the accessibility suite 25 min 12 s. The image build and app stack
    smoke test passed in 4 min 8 s (run 46455019325); code scanning passed.
  - **Step 52 (D-169, `H5P-008`).** 230 new learners' default texts in `library-texts.nn.yaml` for the ten types and
    the pieces inside them: 173 keep the library's own Nynorsk text, so a library update that changes it is noticed,
    and 57 change what a Nynorsk learner sees («Retry the task. …», «Previous», «Bekreft», «Videospilleren
    laster...»). A `defaults` entry on a setting (a choice, a colour, a language code, a lone placeholder) is refused
    (`textDefaults.ts`), since translated it would change the activity. A11Y: each «Show solution» button's name for
    screen readers now starts with the word it shows (WCAG 2.2 2.5.3), in Nynorsk and Bokmål.
  - **Step 53 (D-170, `H5P-008`).** The same groups in Bokmål: 910 new entries in `library-texts.nb.yaml` (field
    names, help texts, list item names, placeholders, dropdown choices, widget words and 49 learners' texts), and a
    new `h5p-server-texts.nb.yaml` with 172 texts of the server library's forms, core words and type names. Step 51's
    code now takes a language. English authors see what they saw before.
  - **Step 54 (D-171, `H5P-008`).** The four words H5P writes in its program code (the type list's search field,
    «Additional information», «Data Reset» and «OK» in the changed-activity message) come from a `programTexts` group
    in `editor-texts.{nn,nb}.yaml`, each `en` checked against the pinned code; `editorTexts.js` and the new
    `playerTexts.js` put them in through H5P's own widget and dialog, for that one group and that one message. The
    text editors' multi-line help and examples come through the overlay, with as many line breaks as their English.
  - **Step 55 (D-172, `SEC-002`).** A package whose content file the file check refuses (text in a `.png`) is refused
    with a message that names the file and its type, in nn, nb and en; the same files are refused, in Lumi's order,
    malware scan first. A first version checked while unpacking, before the virus scan; it was dropped, since a
    picture holding a virus would then have been reported as a wrong type. `docs/assurance/compared-with-h5p.md`
    row 1 says so.
  - **SECURITY.** D-111's rule holds for the library texts (no `<`, `>` or `"`), D-166's for the server, editor and
    program texts (also no `&`, `'` or `` ` ``); a line break only where the English has one, with the same
    placeholders; the player script puts its word in as written.
  - **Tests first:** the coverage test for both languages (`h5pTextsCoverage.test.ts`), `h5pTextsGroups.test.ts`,
    `h5pTextsLibraryChecks.test.ts`, `solutionButtonNames.test.ts`, `editorProgramTexts.test.ts`,
    `packageFileRefusals.test.ts`, `playerTexts.test.ts` (server and theme), `editorTexts.test.ts`,
    `contentTypeTitles.test.ts`, `hvlServerTextResources.test.ts`, `h5pServerTextsContent.test.ts`,
    `HvlTranslationCallback.test.ts`, `libraryStorageFactory.test.ts` and `packageImportFileTypes.int.test.ts`; each
    new one failed before its change. Two rules that had no test (a setting refused; two imports at once) were shown
    to fail when the rule was switched off.
  - **Found on the way, by the browser test for an English author:** Lumi's LibraryManager writes the name it
    translates for one author into the library record it got from the cache, which hands the same record to the next
    author, so after a Bokmål author opened Multiple Choice an English author's type list said «Flervalg» (since
    D-168 a Nynorsk name could travel the same way, for up to five minutes). Each read of the cache is now its own
    copy (`libraryStorageFactory.ts`), and English no longer falls back to Bokmål (`HvlTranslationCallback.ts`).
  - **A second, independent read (read-only)** found no High point. Its three Medium points were true and are
    corrected: the «Show solution» buttons above; the setting rule had no test; and D-169's count («80 of 228 keep
    the library's word») was wrong. Of its Low points: D-169 no longer claims the pattern list got shorter (it keeps
    only «Pause», also the Nynorsk word); spec 01 and the Evaluator Guide name the overlay, not the theme's scripts,
    as the multi-line help's way in; a multi-line text keeps its placeholder check; the two-imports test now fails if
    the record were shared; the player script's replacement is a function; and the wording points («Prøv igjen?»,
    «Riktig svar», «Alle svarene», Essay's «Vis løysingsforslag»-knapp). Left for HVL's language advisers: the
    Nynorsk forms in some libraries' own Bokmål files (CoursePresentation's «Denne sida»), noted in D-170.
  - **Browser tests run three ways before the first push:** `editorFieldTexts.browser.int.test.ts` (now also a
    Bokmål author, the search field and «Additional information»), `learnerStateAfterEdit.browser.int.test.ts` (the
    changed-activity message in Nynorsk) and `skeletonCreation.browser.int.test.ts` (its fixture's comment), 17 tests:
    as written 113.9 s, with every answer 1.5 s late 290.0 s, with every processor busy 171.9 s.
  - **Screenshots** in `nn` at 1280 and 390 px, before and after (a learner's activity, the metadata form, the type
    list), and one Bokmål editor view, went to the owner during the step.
  - **Documents.** D-169 to D-172; `H5P-008`'s amendment in spec 01; `content/h5p-tekstar/README.md`; the Evaluator
    Guide's item 22; row 1 of `docs/assurance/compared-with-h5p.md`; the status table (55 steps, D-117…D-172);
    `docs/TRACEABILITY.md` and `docs/site/index.html` regenerated.
  - **Check: the full gate** (D-160). It ran on `d45ee0d`; the commit after it changes `PROGRESS.md`
    only. Nothing failed that does not fail in this container for every step. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 265 s (core and editor files match their
      hashes; the PDF printed in the app container with the sandbox seen in /proc; the standstill and restart checks passed)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest, tokens that read
  $ npm run check:audit                                2 high/critical advisories, both covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0 (… H5P texts: 1800 in nn, 1003 in nb …, editor texts:
      205 in nn, 4 in nb (draft), H5P server texts: 291 in nn, 172 in nb (draft))
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       759 passed (114 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     616 passed (83 files)
  $ npx vitest run --project design-tokens             162 passed
  $ npx vitest run --project hvl-h5p-theme             271 passed (23 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run test:a11y                                  601 passed (20 files)
  $ npm run test:e2e                                   46 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27303 passed, 35 skipped; 1 failed in 5 files: a
      privileged database (four files) and the seccomp PDF sandbox, limits of this container (DATA-010, MAPPE-004)
  ```
- **2026-11-30 · Steps 56 to 58 (D-173 to D-175): the browser's own dialogs, the phone's text size, and table columns
  that stay in view** — from a review of `apps/web` against the Modern Web Guidance (version 1.0.3, run outside the
  repository), which the owner asked for and approved as a plan; dark mode follows as step 59 in a pull request of
  its own. With them, at the owner's request, two short papers: Nynorsk, and user interface and accessibility, each
  compared with H5P as it comes (`docs/assurance/compared-with-h5p-nynorsk.md`,
  `compared-with-h5p-accessibility.md`).
  - **GitHub's result for steps 52 to 55** (pull request #53, head `d47d0f4`): «Session gate» passed 22 min 51 s after
    the run started (run 46499824733). The parts: the quick checks 3 min 16 s, the first test half 22 min 47 s, the
    second 14 min 33 s, the end-to-end tests 13 min 21 s, the accessibility suite 21 min 13 s. The image build and app
    stack smoke test passed in 4 min 49 s (run 46499824683); code scanning passed.
  - **Step 56 (D-173, `UD-006`).** `Dialog.tsx` renders a `<dialog>` shown with `showModal()`: the browser makes the
    page behind inert and hides it from assistive technology, and Escape and Android's back gesture close it (the
    back gesture used to leave the page). On a long page the old dialog let the page behind scroll 2,025 px; the new
    one keeps it still with the guide's two `overscroll-behavior` rules, and without them it scrolled too. Focus goes
    to the dialog itself (`autofocus`) and back to its opener; Tab past the last control goes to the browser's own
    controls, never to the page. jsdom has no `showModal`, so the web tests import a stand-in (`dialogShim.ts`).
  - **Step 57 (D-174, `UD-008`).** Every page writes `<meta name="text-scale" content="scale">` in its head, so Chrome
    and Edge on Android follow the phone's text size; a test keeps the root font size the browser's.
  - **Step 58 (D-175, `UD-008`).** In a table that scrolls sideways (the planner, the insight tables, the studio's
    phase table) the caption, the row headers and the header above them stay at the region's left edge; in a narrow
    region the fixed column is 40 % of it, and focus scrolls clear of it (WCAG 2.4.11).
  - **Tests first:** `dialogNative.a11y.test.ts`, `Dialog.test.tsx`, `stickyTableColumn.a11y.test.ts`,
    `webPageHead.int.test.ts` and `rootFontSize.test.ts` failed on the code before their change; the scroll test first
    passed on a page too short to scroll, and was made to fail on the old dialog with a long page behind it.
  - **A second, independent read (read-only)** found one High point, true in development only: in React's strict
    mode a dialog mounted open closed itself at once (today's callers mount it closed). A `close` event for a dialog
    that is open again is now ignored, and `Dialog.test.tsx` mounts one open in strict mode, which fails without that.
    Its Medium points were true and are corrected: the fixed column could take most of a narrow region; the text-size
    line came through Next.js's streamed metadata; the dialog was short at 400 % zoom; and some tests could not fail
    (a dead guard was removed; the scroll test has a control; the insight test names the table it measured). Its Low
    points too: the planner's two backgrounds, the phase table, focus that went first to «Lukk», and wording that
    promised more than Safari does. Not changed: J1's title, which the conformance report's generator matches.
  - **Browser tests run three ways before the first push:** `dialogNative`, `stickyTableColumn` and
    `keyboardJourneys` (14 tests): as written 99 s, with every answer 1.5 s late 323 s, with every processor busy 173 s.
    The first slowed run failed two of J1's waits, which allowed Vitest's 1 s after a request; they now allow 15 s.
  - **Screenshots** in `nn` at 1280 and 390 px, before and after (the two dialogs, the planner and an insight table
    scrolled sideways), went to the owner during the step.
  - **Documents.** D-173 to D-175; the manual test protocol (J1.8, J2.1, J3.2, J4.2) and the browser matrix; the two
    papers and the assurance pack's index; the status table (58 steps, D-117…D-175); `docs/TRACEABILITY.md` and
    `docs/site/index.html` regenerated; the conformance report from the recorded run.
  - **Check: the targeted check** (D-160): the steps change pages, not security, privacy, data, sign-in or a check. It
    ran on commit `44c185b`. The commit after it records the run in the conformance report, changes `PROGRESS.md`
    and the spec website, and renames one test of `Dialog.test.tsx` back to «labelled modal», which the report's
    generator matches for 4.1.2 (it had dropped the link). The two new suite files are in the report's appendix A;
    they become evidence under their criteria with step 59, whose dark-mode scan needs the same. Output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run content:check && npm run tokens:check      exit 0
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run docs:api                                   exit 0
  $ npm run build                                      exit 0
  $ npx vitest related --run <the 30 changed files>    262 passed (the 42 test files they affect, of 898)
  $ npx vitest run --project web                       764 passed (115 files)
  $ npx vitest run --project tools                     616 passed (83 files)
  $ npm run a11y:report -- --run                       609 passed (22 files); recorded on 44c185b (clean)
  $ npm run a11y:report -- --check                     exit 0
  ```
- **2026-11-30 · Step 59 (D-176): the web app follows the device's dark mode, from dark design tokens** — the fourth
  improvement from the Modern Web Guidance review, in a pull request of its own as the approved plan said; the owner
  asked for dark mode and chose dark colours over inverted ones.
  - **GitHub's result for steps 56 to 58** (pull request #54, head `7a03a51`): «Session gate» passed 26 min 49 s after
    the run started (run 46525435049). The parts: the quick checks 2 min 43 s, the first test half 16 min 47 s, the
    second 17 min 21 s, the end-to-end tests 10 min 22 s, the accessibility suite 26 min 36 s. The image build and app
    stack smoke test passed in 3 min 52 s (run 46525435180); code scanning passed.
  - **What changed.** Each colour token in `tokens.json` has a dark form (`dark`, with its source), and the generator
    writes `dist/tokens-dark.css`: the same `--hvl-*` names for the screen only, never under forced colours, with
    `color-scheme: light dark` (light for print). Only the web app loads it, and every page's head says
    `<meta name="color-scheme" content="light dark">`. Blågrå lys for headings, links and primary buttons; Mørk blå 2
    for bands and table headers; Mørk blå 1 unchanged; neutral dark surfaces and light text; a light rose for
    wrong-answer text, which HVL must confirm. The site header stays Mørk blå 2 with white text, and the focus ring
    keeps its two colours with white outside (four new tokens: `header-bg`, `header-text`, `backdrop`, `dialog-edge`).
    44 dark pairings are declared with their ratios. H5P's player and editor, the server's own pages, printing and the
    mappe PDF stay light; HVL's H5P theme now declares the light scheme and paints each H5P document's own ground.
  - **Tests first:** `darkTokens.test.ts`, `darkMode.test.ts` (web), `webPageHead.int.test.ts` (the `color-scheme`
    line) and `darkMode.a11y.test.ts` failed on the code before the change (the page stayed light, the ring and print
    unchanged). The forced-colours test passed before too, as it should: it guards that the dark forms never override
    the system colours.
  - **A second, independent read (read-only)** recomputed all 43 dark ratios and found no High point. Its Medium
    points were true and are corrected: an H5P frame's own ground was transparent, so a browser that does not paint a
    frame of another scheme light itself (only Chromium is tested) could show the dark page behind H5P's dark text,
    now fixed in HVL's H5P theme, and the frame test checks the painted ground in the player and the editor (it fails
    without the fix); D-176's sentence on Canvas frames was stated as tested, and is now an expectation the manual
    protocol checks; and the web test only checked that each token appeared in some pairing, so a test now checks each
    pair of colours drawn together in one class list (shown to fail when a pairing is removed). Its Low points too: a
    missing pairing (the word count's green border on the page background), the backdrop comment, the report's ring
    and views wording, the comparison paper's «HVL's palette», a guard that the server never serves the dark file to
    H5P, and notes on native controls and a projected shortlist in D-176.
  - **Browser tests run three ways before the first push:** `darkMode.a11y.test.ts` (31 tests, after the second read's
    fixes): as written 81.7 s, with every answer 1.5 s late 393.2 s, with every processor busy 121.5 s. The first
    round (30 tests) passed too: 74.4 s, 367.0 s, 103.3 s.
  - **Screenshots** in `nn` at 1280 and 390 px, before (a dark device, the site light) and after (the start page, an
    activity, the publish dialog, the planner and the Innsikt tab), went to the owner during the step; the light pages
    match the earlier ones pixel for pixel (a retake ruled out a one-off rendering difference).
  - **Documents.** D-176; spec 03 §2's amendment; the token README; the manual test protocol (dark mode in every
    browser) and the browser matrix; `docs/assurance/compared-with-h5p-accessibility.md`; the conformance report's
    map now places the dark-mode suite, and steps 56–58's two suites, under their criteria; the status table, now in
    two rows (repairs, steps 1–39; improvements, steps 40–59), and the README's status; `docs/TRACEABILITY.md` and
    `docs/site/index.html` regenerated; the conformance report from the recorded run.
  - **At the owner's request, documents only:** a «Planned next» section under the status table, kept current by
    every step (agreed with the owner on 2026-11-30, from an outside review of the code that was checked against it
    first); a neutral entry on the security audit that ran between S6's gate and the first repair (its register stays
    private, D-117); and `docs/ops/software-factory.md`, the plan for maintaining the service with AI help and human
    approval alongside the pilot, with its guardrails and its cyber security (planned, not yet in effect).
  - **Check: the targeted check** (D-160): the step changes pages and the design tokens, not security, privacy, data,
    sign-in or a check. It ran on commit `dddf092`; the commit after it records the accessibility run and changes
    `PROGRESS.md`, the README, the operations index, the new plan `docs/ops/software-factory.md` and the spec website.
    The server's full suite runs in GitHub's check before the merge (the owner's choice; here, the related run grew to
    most of the server's tests and was replaced by the server tests that touch what changed). Output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run content:check && npm run tokens:check      exit 0
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run docs:api                                   exit 0
  $ npm run build                                      exit 0
  $ npx vitest run --project design-tokens             265 passed (6 files)
  $ npx vitest run --project web                       769 passed (116 files)
  $ npx vitest run --project tools                     616 passed (83 files)
  $ npx vitest run --project hvl-h5p-theme             272 passed (23 files)
  $ npx vitest run --root apps/server <the tests that touch the tokens, the H5P theme and the web pages>
                                                       186 passed (24 files)
  $ npm run a11y:report -- --run                       640 passed (23 files); recorded on dddf092 (clean)
  $ npm run a11y:report -- --check                     exit 0
  ```
- **2026-12-01 · Step 60 (D-177, D-178): a learner's results are sent when a page is hidden; a refused save is
  repeated only for the same person** — the first step of «Planned next», in a pull request of its own as the
  approved plan said.
  - **GitHub's result for step 59** (pull request #55, head `b1734eb`): «Session gate» passed 22 min 42 s after the
    run started (run 46549366395). The parts: the quick checks 2 min 44 s, the first test half 16 min 43 s, the second
    14 min 29 s, the end-to-end tests 10 min 27 s, the accessibility suite 22 min 37 s (640 passed in 23 files). The
    image build and app stack smoke test passed in 4 min 4 s (run 46549366777). The first run, on `6f7af06` (run
    46544633721), had failed one accessibility test of the publish dialog, which it checked while the dialog's notice
    could still be loading; `b1734eb` waits for the notice's link first. On `main` after the merge (run 46576209125),
    the first test half failed one web test of the pattern catalogue (PED-003): after «Vis alle mønstera», focus was on
    the catalogue's heading, not on the phase filter. The page can still be running its first-load focus when the
    test presses the button, and the test's router has then put `#monsterkatalog` in the address. It is not this
    step's; a fix that reads the address only when the page opens is proposed to the owner.
  - **Results when a page is hidden (LTI-010, H5P-009).** A phone hides a page when its owner switches app or locks
    the screen, and may throw it away later without the `pagehide` signal the bridge waited for; what the page still
    held, the score for Canvas included, was then lost. The sender, now `packages/hvl-h5p-theme/src/xapiSending.js`,
    also sends everything not yet acknowledged in one `keepalive` request when the page is hidden. That request is
    the batch in flight, so newer results wait for it and the server keeps their order; one that fails goes back with
    the server's pause or the backoff. A hide during the server's own pause sends nothing; `pagehide` is never held
    back by a pause. A browser lets all such requests on their way carry 64 KiB together, so a flush is sent again
    only with newer results that fit beside the one on its way, and never twice; a hidden page also sends on the tick
    with `keepalive`. The bridge itself still picks and cuts the statements; the split keeps both files within 200
    lines, and the page now loads six bridge scripts.
  - **A refused save is repeated only for the same person (AUTH-003).** A page whose save is refused for its out-of-date
    CSRF token asked for the session's current one and tried again (D-131), without checking whose session it was: on
    a shared computer, a page left open by one teacher saved as the next one who signed in. Every answer of
    `GET /auth/session` now carries a new same-person proof, which names no one
    (`apps/server/src/auth/session/samePersonProof.ts`); the page sends it back, and repeats the request only when
    the server says the session is still that person's. Otherwise nothing is saved, and the page says «Ein annan
    brukar er no logga inn i denne nettlesaren. Det du gjorde sist, vart ikkje lagra.» with a button that reloads it
    (nn, nb, en; icon and text, read out at once). The message goes away on the next page, and when a later save works
    for the same person again.
  - **Tests first:** the theme test of the hidden page (`xapiBridgeHidden.test.ts`), the server tests of the proof,
    the web tests of the retry and of the message, and the end-to-end test `sessionChanged.e2e.test.ts` failed on the
    code before the change; the end-to-end test showed the old fault itself (the open page's change was stored under
    the second teacher). The tests of the 64 KiB budget (`xapiBridgeKeepalive.test.ts`) failed on the sender before
    that correction. The new browser test `xapiBridgeHidden.browser.int.test.ts` plays a real activity, hides the page
    and crashes it without `pagehide`, and the server holds the answer.
  - **The advisory check** first failed on 2026-12-01 during this step's gate: a critical advisory in `cross-spawn`,
    on Windows only, came in through eslint and prisma. D-178 records a reviewed exception until 2027-01-31 rather
    than a three-day-old update, and why nothing here can reach it; the owner can choose the update instead (R-11).
  - **Reviews.** The security review (no finding), the code review and a second, independent read (read-only),
    then the same read again after each round of changes, found over four rounds: the first version's flush beside
    the timer (results out of order), a fixed identifier of the person that any script on our pages could read
    (replaced by the proof that is new in every answer), two refusals together, the message's life across pages, a
    flush sent twice, a hide held back by the backoff, a resend beyond the browser's 64 KiB, plain requests from a
    hidden page, the comparison paper's count of accepted advisories, D-178's words on eslint, and tests that could
    pass without the change. Each is corrected; D-177 lists them. The last read found no fault in the code.
  - **Browser tests run three ways before the first push** (as written; every answer 1.5 s late; every processor
    busy): the end-to-end test `sessionChanged.e2e.test.ts` 29.1 s, 44.6 s, 49.9 s; the axe test
    `axeSessionChanged.a11y.test.ts` (2 tests) 32.1 s, 46.8 s, 51.5 s. After the last change to the sender,
    `xapiBridgeHidden.browser.int.test.ts` 23.2 s, 43.0 s, 47.4 s, and `xapiBridge.browser.int.test.ts` (4 tests, whose
    page now loads the new script) 33.5 s, 116.6 s, 57.3 s. For these two, the late answers came from the browser's
    own network emulation: a test that holds requests back loses the `keepalive` requests of a page that crashes or
    unloads.
  - **Screenshots** of the message in `nn` at 1280 and 390 px went to the owner during the step; nothing else on the
    pages changes.
  - **Documents.** D-177 and D-178; spec 02's notes on AUTH-003 and LTI-010; `docs/assurance/compared-with-h5p.md`
    rows 14 and 15; the manual test protocol (J1.14 on a shared computer, J2.7 on a phone); the Evaluator Guide's
    end-to-end row; the theme README, CLAUDE.md's map and two review papers name the new script; R-11; the status
    table's improvements row, «Planned next» and the README's status; `docs/TRACEABILITY.md` and
    `docs/site/index.html` regenerated; the conformance report from the recorded run.
  - **Check: the full gate** (D-160): the step changes sign-in and what reaches the server. It ran on `df28e6d`.
    `2817454` came after it, with one theme test and D-177's wording; the theme tests (288), the tools' tests,
    doc-lint, the traceability and site checks, ESLint, Prettier, the CSS lint and the API docs passed on it. The
    accessibility suite's first run met three activities that runs stopped earlier had left in this container's test
    database, and its language test counted their cards in the content bank; it passed in full on `2817454` once they
    were taken off the bank's list. Nothing else failed that does not fail in this container for every step. The
    commit after it records the accessibility run and changes `PROGRESS.md`, the README and the spec website. Gate
    output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 213 s (core and editor files match their
      hashes; the PDF printed in the app container with the sandbox seen in /proc; the standstill and restart checks passed)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0 (on 2817454)
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest, tokens that read
  $ npm run check:audit                                3 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0 (… H5P texts: 1800 in nn, 1003 in nb …, editor texts:
      205 in nn, 4 in nb (draft), H5P server texts: 291 in nn, 172 in nb (draft))
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0 (on 2817454)
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       782 passed (117 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     616 passed (83 files)
  $ npx vitest run --project design-tokens             265 passed (6 files)
  $ npx vitest run --project hvl-h5p-theme             287 passed (25 files); 288 on 2817454
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run a11y:report -- --run                       642 passed (24 files); recorded on 2817454 (clean)
  $ npm run test:e2e                                   47 passed, 1 skipped; 1 file failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27313 passed, 35 skipped; 1 failed in 5 files: a
      privileged database (four files) and the seccomp PDF sandbox, limits of this container (DATA-010, MAPPE-004)
  ```
- **2026-12-01 · Step 61 (D-179): an activity's write lock lasts as long as the save, publish or delete that holds
  it** — the hardening step for saving in «Planned next», in a pull request of its own as the approved plan said.
  - **GitHub's result for step 60** (pull request #56, head `15d67f4`): «Session gate» passed 23 min 26 s after the
    run started (run 46610707612). The parts: the quick checks 3 min 40 s, the first test half 16 min 53 s, the second
    16 min 33 s, the end-to-end tests 10 min 32 s, the accessibility suite 23 min 18 s (642 passed in 24 files). The
    image build and app stack smoke test passed in 6 min 24 s (run 46610707666); code scanning passed. On `main` after
    the merge (`6be958f`, run 46619924754) every part passed.
  - **The lock (PROD-003).** One save, one publish or one delete of an activity runs at a time on every server, under
    a 60-second lease in Redis (D-074, D-131). The lease was never renewed. The editor library's save writes the
    parameters, copies the editing session's new files, may write the parameters again and then deletes the files
    the new version no longer names, with no lock of its own; a delete removes files too. Work that took longer than
    a minute (many large files, slow storage) then ran alongside a second holder: a second save's parameters could be
    overwritten, its files deleted as unused, or a publish could commit between a save's check and its write.
  - **What changed.** The lease is renewed 20 seconds after the previous renewal has answered, for as long as the work
    runs and at most ten minutes, and only while the key still holds the holder's own random token
    (`apps/server/src/content/RenewedLease.ts`). The save gate, a publish and a delete confirm the lease just before
    they change the activity; a lease that is no longer theirs, or one held past the ten minutes, is 409
    `hvl:content-changed`, and nothing is written. A Redis error at that check refuses; one during a renewal is
    ignored, and the next renewal tries again. A server that stops still frees the activity within a minute. A
    timing whose renewal interval is not shorter than the lease is refused when the lock is built.
  - **Tests first:** the nine new tests (`writeLockRenewal.int.test.ts`, `lostWriteLease.int.test.ts`, the latter with
    the real Redis lock and another holder taking the key as each work starts) failed on the code before the change:
    a save answered 200 and a delete 204 on a lost lease, a publish was not refused, nothing renewed. The tests added
    after the reviews (a confirmation past the ceiling, the timing check) were each shown to fail with their fix
    removed. The old test «a lease ends by itself» became «a lease left by a stopped server ends by itself».
  - **Reviews.** The security review found no vulnerability. The code review and an independent read (read-only)
    found that a confirmation after the ceiling still passed, so a write could start on a lease nothing renews; that
    renewals could pile up while Redis was slow; that nothing kept the renewal interval below the lease; tight test
    margins; and that D-179 and the comparison paper put the remaining risk too narrowly, error notes that named only
    the wait, the lock's header still naming the offline queue D-144 removed, and the new file's name (DOC-007).
    Each is corrected; D-179 lists them. A follow-up read of those corrections found
    that the Redis-error test counted the confirmation as a renewal, so it passed even if renewal stopped at the first
    error; that the remaining windows were given as a minute where 40 seconds can be enough; and that the ceiling
    itself was not checked. Each is corrected in `0fe346c`; the Redis-error test now fails when renewal stops at the
    first error.
  - **Browser tests:** none changed, so the three-way rule does not apply.
  - **Documents.** D-179 (it narrows D-074's residual risk); spec 00's note under PROD-003;
    `docs/assurance/compared-with-h5p.md` row 16, on two changes to one activity at once; the headers of the lock,
    the save gate, the publish, the delete and the content route; the status table, «Planned next» and the README's
    status; `docs/TRACEABILITY.md` and `docs/site/index.html` regenerated; the conformance report from the recorded
    run.
  - **Check: the full gate** (D-160): the step changes saving. It ran on `018f675`.
    `0fe346c` came after it, with the follow-up read's corrections; the content tests (56 in 12 files), the type
    check, ESLint, Prettier, doc-lint, the traceability, site and DPIA checks passed on it. One end-to-end test that
    does not touch the lock, `insightInCanvas.e2e.test.ts`, failed in the gate because its player did not start within
    45 s while the server project ran beside it; run alone afterwards it passed in 39 s. Nothing else failed that does
    not fail in this container for every step. The commit after it records the accessibility run and changes
    `PROGRESS.md`, the README and the spec website. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 248 s (core and editor files match their
      hashes; the PDF printed in the app container with the sandbox seen in /proc; the standstill and restart checks passed)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest, tokens that read
  $ npm run check:audit                                3 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0 (… H5P texts: 1800 in nn, 1003 in nb …, editor texts:
      205 in nn, 4 in nb (draft), H5P server texts: 291 in nn, 172 in nb (draft))
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       782 passed (117 files)
  $ npx vitest run --project api-contract              124 passed (15 files)
  $ npx vitest run --project tools                     616 passed (83 files)
  $ npx vitest run --project design-tokens             265 passed (6 files)
  $ npx vitest run --project hvl-h5p-theme             288 passed (25 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run a11y:report -- --run                       642 passed (24 files); recorded on 018f675
  $ npm run test:e2e                                   46 passed, 1 skipped; 2 files failed: learnerDataRights
      (needs the privileged database, like DATA-010's tests) and insightInCanvas (passed alone, 39 s)
  $ npx vitest run --project server                    27323 passed, 35 skipped; 1 failed in 5 files: a
      privileged database (four files) and the seccomp PDF sandbox, limits of this container (DATA-010, MAPPE-004)
  ```
- **2026-12-01 · After step 61: the guide decides when it opens whether it was opened at the catalogue (PED-003,
  UD-006)** — the fix for the web test of the pattern catalogue that failed on `main` after #55 and on #57, in a pull
  request of its own as step 61's approved plan said (D-160: it needs only the targeted check).
  - **GitHub's result for step 61** (pull request #57, head `87c910e`, run 46645327138): the first attempt failed one
    part, the first test half, on that same web test; the other parts passed: the quick checks 2 min 44 s, the second
    test half 17 min 23 s, the end-to-end tests 10 min 48 s (`insightInCanvas` among them), the accessibility suite
    26 min 51 s. One comment on the pull request said why it was not step 61's, and the failed part, run once more,
    passed in 17 min 7 s; «Session gate» then passed. The image build and app stack smoke test passed in 5 min 10 s
    (run 46645326708); code scanning passed. On `main` after the merge (`10fd03c`, run 46657103192)
    every part of «Session gate» passed, the pattern catalogue test among them; the image smoke test (run
    46657103553) was still running when this entry was written, and the next entry records it.
  - **The fault.** The guide page moves focus to the catalogue's heading when it was opened at `#monsterkatalog` (the
    planner's «Lag frå mønster», a pattern page's way back), once its content has loaded. It read the address at that
    later moment. The catalogue's filters write the same fragment into the address, so a filter used before that
    first-load focus had run, such as «Vis alle mønstera», sent focus to the heading instead of keeping it on the
    control. In the test, the first-load focus can run after the click on a busy runner; in a browser the window is
    short, but the page did the wrong thing in it.
  - **What changed.** `apps/web/src/features/studio/GuideView.tsx` reads the address once, when the page mounts, and
    the first showing uses that answer. Next.js has written a new page's address by then (its router does it in the
    commit, before the page's effects), so the planner's «Lag frå mønster» still lands on the heading: the keyboard
    journey `keyboardStudioJourneys.a11y.test.ts` (6 tests) passed in a real browser.
  - **Test first:** a new test in `CatalogueArrival.test.tsx` holds the content back, writes the fragment into the
    address as the catalogue's filters do, and then lets the content load. It failed on the code before the change
    (focus on the heading) and passes after.
  - **Review.** The code review found no fault: one point to keep in mind (the read relies on Next.js writing the
    address before the page's effects, which the keyboard journey guards) and one hard-to-read test line, now plain.
    No security review: the change moves focus only.
  - **Browser tests:** none changed, so the three-way rule does not apply.
  - **Documents.** The page's header; the README's status (steps 1–61 on `main`). The conformance report keeps step
    61's recorded run, since the whole suite did not run here; it is regenerated from its sources, which count the
    new test under UD-006. That was missed at first: GitHub's quick checks failed on the report
    (`npm run a11y:report -- --check`), and the next commit regenerated it. A narrowed run must still regenerate the
    report.
  - **Check: the targeted check** (D-160): a page changes, and nothing in security, privacy, the database, sign-in or
    the build. The accessibility suite ran here only in the three files that open the guide page, at the owner's
    choice (2026-12-01): the change moves focus on that page only, and GitHub runs the whole suite on the pull
    request. A first full run was stopped part-way for that; it left one test activity listed in the content bank of
    this container's test database, which was taken off the list. Output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run content:check && npm run tokens:check      exit 0
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run docs:api                                   exit 0
  $ npm run build                                      exit 0
  $ npx vitest related --run GuideView.tsx CatalogueArrival.test.tsx   40 passed (5 files)
  $ npx vitest run --project tools                     616 passed (83 files)
  $ npx vitest run … axeStudioViews keyboardStudioJourneys language (a11y)   68 passed (3 files)
  $ npm run a11y:report && npm run a11y:report -- --check   exit 0 (after GitHub's quick checks failed on it)
  ```
- **2026-12-01 · Step 62 (D-180): the hand-off documents made true again, with a test that keeps their figures true;
  the step routine as a skill; the accessibility run follows the change** — the documents step of «Planned next», in
  a pull request of its own, as the approved plan said.
  - **GitHub's result for the catalogue fix** (pull request #58): the first run, on `047df79` (run 46662005653), failed
    only on the conformance report's check, which the narrowed accessibility run had not regenerated. `fab0eae`
    regenerated it, and «Session gate» then passed in run 46662950857: the quick checks 2 min 46 s, the first test half
    16 min 53 s, the second 20 min 42 s, the end-to-end tests 12 min 45 s, the accessibility suite 23 min 37 s. The image
    smoke test passed in 6 min 46 s (run 46662951027), and code scanning passed. On `main` after #57 the image smoke test
    passed in 26 min 10 s (run 46657103553). On `main` after #58 (`29ba818`), the image build (run 46668232178) failed
    twice, and the end-to-end part of run 46668232166 once: GitHub's runner could not reach Ubuntu's package servers
    (`archive.ubuntu.com`, `security.ubuntu.com`: connection timed out) while installing Chromium's system packages,
    before any test ran. #58 changed one web page and documents, no image file. Every other part passed; the
    end-to-end part was run once more.
  - **The fault.** A read of the README's status, the hand-off index and the meeting brief against the repository
    found 14 statements no longer true and 7 vague ones. Examples: 126 requirements where there are 127; decisions to
    D-116 where they run to D-179; a brief that described 26 November (31 steps, 27,137 server tests); one audit date
    where an earlier one has come (2027-01-31, D-178); GitHub said not to have checked S6; work described as still to
    do (the editor's English labels, the journey split); paths into the wrong folder. Nothing checked them.
  - **What changed.** Each statement is corrected, and figures that change with every step are reworded where a
    pointer does as well. `tools/doc-lint/test/handoffFacts.test.mjs` (rules in `handoffFacts.mjs`, `NFR-004`)
    compares the figures with their sources: the requirement count, the step counts, dates and steps on `main`, the
    decision, question and residual ranges, the verdict count, each audit exception's end date beside its package,
    and every path the hand-off documents name. D-180 records it, and the owner's rule for the accessibility run here
    (Evaluator Guide §5.2, CLAUDE.md): a change inside one page runs that page's accessibility files and still
    regenerates the report; a shared change, a full-gate step or a change to the suite runs the whole suite. The step
    routine is written as the project skill `.claude/skills/hvl-step/SKILL.md`, drafted with the skill-creator skill
    (no benchmark runs), and CLAUDE.md names it and the review skills. «Planned next» groups steps 63 and 64 into one
    pull request with one full gate, as the owner decided; their decision will record the deviation from D-160.
  - **Test first:** the new test failed on the documents before the corrections, on 11 figures and 8 paths, and
    passes after them; each rule fails on a changed copy of a real document. The test also caught its own step: when
    D-180 was written, the index still said D-179. The tests added after the reviews each failed on the earlier rules.
  - **Reviews.** The code review and an independent read-only second read (repository files only) found gaps in the
    test (a cut-short name passing by its prefix, folders and bare file names unchecked, a later stale range, a summary
    status left out, a crash on reworded rows, a removed exception bullet passing, the steps-on-`main` rule failing a
    pull request of two steps), untrue sentences in the documents and D-180 (every step has tests, the translations'
    decision range, a Lumi release ending every exception, both test halves), the index's new rows standing outside
    its table, and in the skill a wrong test-length limit and two contradicting rules. Each is corrected; D-180 lists them. No security review: nothing that runs changes.
  - **Browser tests:** none changed, so the three-way rule does not apply. No accessibility run: no page changes.
  - **Documents.** D-180, and D-160's note that D-180 amends it; the Evaluator Guide §5.2; CLAUDE.md §4; the hand-off
    index, the meeting brief and seven design notes in `docs/handoff/`; the README's status and requirement count;
    `tools/doc-lint/README.md`; the status table's improvements row, «Planned next»; `docs/TRACEABILITY.md` and
    `docs/site/index.html` regenerated.
  - **Check: the targeted check** (D-160): documents, a new test file and a skill; no check script, npm script, test
    configuration or workflow changes. Output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (127 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run content:check && npm run tokens:check      exit 0
  $ npm run privacy:inventory-check                    22 models, 182 fields, all documented
  $ npm run docs:api                                   exit 0
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project tools                     639 passed (84 files), 23 of them the new test's
  ```
- **2026-12-01 · Steps 63 and 64 (D-181, D-182): an activity is archived, not deleted; an admin page lists every
  activity and hands one over** — the first group of «Planned next», in one pull request with one full gate, as the
  owner decided (D-181 records the deviation from D-160).
  - **GitHub's result for step 62** (pull request #59, head `5dc3d10`): «Session gate» passed in run 46678195037: the
    quick checks 2 min 53 s, the first test half 23 min 17 s, the second 20 min 19 s, the end-to-end tests 13 min 28 s,
    the accessibility suite 24 min 8 s. The image smoke test passed in 4 min 7 s (run 46678195146), and code scanning
    passed. On `main` after #59 (`662cd41`), «Session gate» (run 46683927628) and the image smoke test (run
    46683927128) passed. On `main` after #58, the end-to-end part passed when run once more (run 46668232166); the
    image build there was not run again, and the one after #59 passed with the same image files.
  - **The need.** A delete removed an activity at once, with its files, the learners' saved progress and results, its
    insight figures and its Canvas placements, and nothing could undo it; a co-author could do it as well as the
    owner. Nobody could see every activity in one place, and an activity could never change owner, so a teacher who
    leaves HVL left their activities with nobody (Q27).
  - **What changed: archiving (step 63, PROD-016, D-181).**
    - A delete now archives: a new field, `H5PContent.archivedAt`, with its migration. The activity is hidden at once
      from every list and every way in: the start page, the content bank, the Canvas picker, the planner, the mappe,
      insight, the Canvas launch and the portal link («Ikkje tilgjengeleg»), the player, saved progress and results.
      Pending scores for Canvas wait.
    - Nothing is removed for 30 days, so a restore brings it back exactly as it was: a published activity is
      published again, with its files, saved progress, results, co-authors and Canvas placements.
    - Only the owner or an admin may archive or restore; co-authors may no longer delete (H5P-006). Archiving and
      restoring take the activity's write lock (D-179) and keep its «last changed» date; they write `content.archive`
      and `content.restore` with IDs and fixed words only (DATA-007).
    - The **Deling** tab has «Arkiver» for the owner. Its question says the activity is hidden for everyone at once
      and kept 30 days, and, when it is placed in Canvas, in how many courses, where students will see «Ikkje
      tilgjengeleg» until it is restored. The start page lists the author's archived activities with the day each will
      be removed and «Hent fram att».
    - An hourly job, on one server at a time, removes activities archived 30 days or more ago, at most 100 a run, as
      a delete did, and writes `content.delete` with no person as actor; it logs counts only.
  - **What changed: the admin page (step 64, PROD-017, D-182).**
    - `/admin`, for admins only (a Feide login in `ADMIN_FEIDE_IDS`; a Canvas launch never makes one), with a menu
      item that only admins see. It lists every activity: title, owner's name, state with the removal day of an
      archived one, last change; 50 a page, newest change first, searchable by title or owner's name.
    - An admin archives, restores and hands an activity over. The new owner is picked with the colleague search from
      «Deling» and must be findable HVL staff. The previous owner loses access, the new owner's co-authorship ends,
      other co-authors stay, the bank listing ends (the new owner may list it again), and `content.owner.change`
      records both user IDs. It runs under the write lock in one transaction.
    - The privacy page's staff section says that an administrator can see which activities you own and hand them to a
      colleague (nn, nb, en). Admins still see no learner's answers or results.
  - **Tests first:** the new tests failed on the code before the change. Server: archiving, restoring and hiding (8 of
    the first 9), the removal job (its file did not load), the grade claim (1), the admin list and hand-over (9 of
    9), and 53 updated tests in the permission matrix, the delete race and the save tests, which
    expected a co-author's delete and an immediate removal. Web: 5 failed in 4 files (the «Arkiver» section, the
    «Arkivert» section, the admin view and the admin menu item). The contract's new schemas each have tests.
  - **Reviews.** The security review found no vulnerability; it rated low that a file link given before an archive
    opens the activity's files until it expires, which D-181 now says. The code review and an independent read-only
    second read (repository files only) found:
    - a refused restore on the start page was said only to screen readers;
    - an owner's ID in upper case passed the hand-over's «already the owner» check;
    - a removal that failed halfway left an activity that could be restored without its files, and removals that
      kept failing could hold back every other one;
    - the privacy-notice test was over 200 lines;
    - on the admin page an old refusal stayed after a later success, an empty later page had no way back, and a
      second press sent a second request; on the start page the «arkivert» notice came back on every reload and
      focus was lost after a restore;
    - a hand-over moved the activity's last-change date;
    - weak tests: a restore checked two fields, the no-Canvas archive never archived, a title promised a learner,
      the removal test reached other files' archived rows, audit actors were read without an order;
    - documents: D-181 said a file link opens one file (it opens the activity's files); comparison row 16 did not
      name the hand-over's files; row 17 understated the removal's delay; the inventory lacked the new lease and
      gave the lock's old lifetime; the privacy sentence said «hidden from everyone» though admins see it.

    Each is corrected in `3571310`: a restore past the 30 days is refused and leaves the owner's list; a removal run
    tries an activity once, at most 100 removed and 1,000 tried; the hand-over uses the stored ID and keeps the date;
    the pages guard against a second press, show refusals in words with ✗ and move focus. Each new test was shown to
    fail without its fix. Two points are recorded instead of changed, in D-181: a score held through an archive
    longer than D-104's 24-hour window gets one send after the restore, and a refusal fails it, so the teacher sends
    it again from the grade status; and a sharing, co-author or bank-listing change whose check passed just before an
    archive still lands. A follow-up read of those corrections found that `/admin` still offered «Hent fram att»
    past the removal day, which the server now refuses; that a second press after the restore was answered, but
    before the list came again, still went through; that the removal test left an archived row behind; and three
    residuals the documents did not name (a «last changed» date set back by a sharing change that lands around an
    archive, restore or hand-over; removal runs that overlap when one outlasts its hour; row 17's sharing race).
    `c1470c1` corrects the first three, with tests shown to fail without each fix, and names the residuals in D-181,
    the removal job's header and row 17.
  - **Browser tests three ways** (Evaluator Guide §5.1), the new end-to-end test `archiveInCanvas.e2e.test.ts` (1 test) and the
    new accessibility file `axeArchiveAdmin.a11y.test.ts` (13 tests): each passed as written (39 s and 57 s), with
    every answer 1.5 s late (122 s and 195 s), and with every processor busy (69 s and 89 s).
  - **Screenshots** of the «Arkiver» question, the «Arkivert» section, the admin page and the hand-over dialog in
    `nn` at 1280 and 390 px were sent to the owner during the step.
  - **Documents.** D-181 and D-182 (D-063's and D-117's notes point to them); spec 00 gains PROD-016 and PROD-017
    and its admin role row names them; spec 01's H5P-006, spec 02's LTI-006 and spec 05's DATA-007 are amended;
    `docs/privacy/DATA-INVENTORY.md` (`archivedAt`, the hand-over, the three audit actions, retention «until removed,
    30 days after it is archived»); the DPIA input's new residual R45 (the admin page shows staff names and every
    title in one place), R28's mitigation and the retention row; the DPO brief's theme table; Q27's note;
    `docs/assurance/compared-with-h5p.md` row 16 and a new row 17 (H5P deletes at once; we archive and restore);
    the runbook's leaver bullet; the status table, «Planned next», the README's status, the meeting brief and the
    hand-off index; the API docs; `docs/TRACEABILITY.md`, `docs/site/index.html` and the conformance report
    regenerated.
  - **Check: the full gate** (D-160): the steps change the database, permissions and privacy, and the whole
    accessibility suite ran (D-180). It ran on `3571310`, with the code review's and the second read's corrections.
    It found three faults of the step's own, each corrected after it: two tests that call every route of the API
    description did not know the admin routes yet (a sample `page`; the hand-over called as an author, which an
    admin route refuses before it reads the ID), corrected in `31e4130`; and the Evaluator Guide's end-to-end row
    did not name the new test, corrected in `9abfe59`. The follow-up read's corrections (`c1470c1`) came while it
    ran; the checks after the gate output ran on the final tree. Nothing else failed that does not fail in this
    container for every step. The commit after it records the accessibility run and changes `PROGRESS.md`, the
    README and the meeting brief. Gate output:

  ```
  $ npm run build                                      exit 0
  $ HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh   passed in 294 s
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 183 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (129 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            3 workflows: actions by commit, images by digest, tokens that read
  $ npm run check:audit                                3 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npx vitest run --project web                       808 passed (121 files)
  $ npx vitest run --project api-contract              131 passed (17 files)
  $ npx vitest run --project tools                     638 passed, 1 failed (84 files): the Evaluator Guide's e2e row
      did not name archiveInCanvas.e2e.test.ts (corrected in 9abfe59)
  $ npx vitest run --project design-tokens             265 passed (6 files)
  $ npx vitest run --project hvl-h5p-theme             288 passed (25 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run a11y:report -- --run                       655 passed (25 files); recorded on 3571310
  $ npm run a11y:report -- --check                     exit 0
  $ npm run test:e2e                                   48 passed, 1 skipped; 1 file failed: learnerDataRights (needs the
      privileged database, like DATA-010's tests)
  $ npx vitest run --project server                    27350 passed, 35 skipped; 3 failed in 7 files: apiDocs and
      publishGuards (the admin routes, corrected in 31e4130), a privileged database (four files) and the seccomp PDF
      sandbox, limits of this container (DATA-010, MAPPE-004)
  ```

  After the gate, on the final tree (`9abfe59`), the checks of what changed after its build:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (129 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run build                                      exit 0
  $ npx vitest run --project web                       808 passed (121 files)
  $ npx vitest run --project tools                     639 passed (84 files)
  $ npx vitest run … archivedContentRemoval archiveRoutes adminRoutes adminHandOver apiDocs publishGuards   32 passed (6 files)
  $ npx vitest run … a11y/axeArchiveAdmin.a11y.test.ts      13 passed
  $ npx vitest run … e2e/archiveInCanvas.e2e.test.ts         1 passed
  ```
- **2026-12-01 · Step 65 (D-183): a warmer look from the owner's four mock-ups** — the step of «Planned next» on its
  own, in one pull request, as the owner chose (look only; the new numbers wait for a step of their own).
  - **GitHub's result for steps 63 and 64** (pull request #60, head `779bd85`): «Session gate» passed in run
    46714470896: the quick checks 2 min 55 s, the first test half 23 min 36 s, the second 16 min 54 s, the end-to-end
    tests 17 min 25 s, the accessibility suite 26 min 6 s. The image smoke test passed in 4 min 49 s (run
    46714471345), and code scanning passed. On `main` after #60 (`070bfc3`), «Session gate» (run 46721266264: the
    quick checks 3 min 54 s, the test halves 22 min 6 s and 24 min 13 s, the end-to-end tests 15 min 24 s, the
    accessibility suite 25 min 34 s), the image smoke test (run 46721266388, 4 min 37 s) and code scanning passed.
  - **The need.** The pages worked and passed every accessibility check, but looked like a form. The owner drew four
    mock-ups on 2026-11-30 (the start page, an activity page, the **Innsikt** tab and a student on a phone in Canvas)
    and chose all four ideas on 2026-12-01, with the large headings in Georgia (D-183, a deviation from D-018 until
    HVL's profile office and ALU answer, Q35).
  - **What changed.**
    - **Tokens:** `font.display` (Georgia) for every web-app page's `h1`; corner radii for cards and pill buttons; a
      soft card shadow; `brand-blue-grey` (Blågrå lys); the welcome band's decoration recorded as non-text pairings
      on Mørk blå 2 in both modes (Sjøgrønn 4.04, Blågrå lys 7.22, Oransje 3.42 : 1; Mørk blå 1, at 2.71 : 1, is left
      out); Sjøgrønn and Oransje gain dark forms equal to their light ones.
    - **Start page:** a Mørk blå 2 welcome band with «Velkomen tilbake» and, for authors, the pill links «Lag ny
      aktivitet» and «Finn eit mønster»; decorative circles, hidden from screen readers and drawn only where they
      cannot lie behind text. Activities are rounded cards in a grid: the title link in the heading first in the
      reading order, then the type written beside its icon and the status, then role and last change. «Planlegg etter
      fasane» gives authors four tiles from `content/` (Forarbeid, Samling, Mellomarbeid, Etterarbeid), each phase
      opening the pattern catalogue filtered to it and Samling the guide; no counts.
    - **Activity page:** a breadcrumb «Aktivitetane dine › title» (`nav` «Her er du» with an ordered list, the page
      marked `aria-current`); the title in Georgia; a list «Om aktiviteten» with the status, the type beside its icon
      and, for editors, the phase; tabs 3 rem high.
    - **Innsikt:** the participation values as rounded tiles with a large number; bars 20 px thick (at most 24) with
      4 px rounded ends on a rounded track, lengths in percent, first attempt solid and latest striped; the tables
      stay.
    - **Canvas, for those who may not edit:** «Før du startar» as a rounded card, and a note under the player in nn,
      nb and en: «Til øving: poenga er for læring undervegs, ikkje for eksamen. Du kan halde fram der du slapp.» The
      mock-up's «poenga tel ikkje på karakteren» is not used, since a graded Canvas assignment does put the points in
      the gradebook (LTI-012, D-183).
    - **H5P's player (theme CSS only):** MultiChoice answer rows at least 3 rem high with a rounded ink-muted border;
      buttons at least 3 rem high and pill-shaped; Question Set's progress dots 1 rem, centres 24 px apart, the
      current one with a 3 px ring. Course Presentation's scaled slides and every navigation button keep H5P's sizes.
  - **Tests first:** 19 web tests failed on the code before the change and 2 guards passed (a learner gets no band
    actions; a teacher no note), 5 theme tests and 1 heading test failed, and the 8 new token tests fail on `main`'s
    `tokens.json`. Changed on purpose: the start page's «Ny aktivitet» is «Lag ny aktivitet» and the card writes the type
    without «Type:»; bar widths are percentages; the end-to-end publish test reads the status from the badge list.
  - **Reviews.** The security review found no vulnerability. The code review and an independent read-only second read
    (repository files only) found, each corrected:
    - the learner note promised that the points never count, which a graded assignment contradicts;
    - without a viewBox each Innsikt bar took SVG's default 300 px width, so the tab scrolled sideways by 62 px on a
      390 px phone; the bars now fill their column and stay at most 24 px thick with larger text;
    - the card grids' fixed minimum column overflowed a phone at a larger text size;
    - the band's circles could lie behind its text between 640 and 1,280 px;
    - the band's pills had almost no visible focus ring, since the ring's outer tone is the band's colour; the two
      tones now swap on the band (white outside, Mørk blå 2 inside);
    - the card put the status before the title in the reading order, and the type was not beside its icon;
    - the 48 px button rule reached Course Presentation's and Interactive Book's footers, which are sized for 24 px
      controls, and the answer-row rule reached Course Presentation's scaled slides; and the button rule lost to the
      theme's 24 px rule (0,3,1) until it named the element;
    - the progress dots could overlap at a large text size;
    - the end-to-end publish test still looked for the removed «Status:» line;
    - weak tests: the learner guard passed before the tiles could load, no test covered a non-editor's header, and
      the browser test did not check a page's width or the pills' focus ring;
    - found by the whole accessibility suite's text-spacing test (WCAG 1.4.12) on the start page: the band clipped
      its circles by hiding everything that overflowed it, so it could also have cut its own text; now only the
      circles' own box clips them, and the band grows with its text;
    - documents: D-183 said the shadow came from Mørk blå 2 and that the brand colours were drawn only on the band
      (the phase tiles' stripes use them too), and that every page's `h1` is Georgia (the server's own pages keep
      Arial); the meeting brief's «On main» row lagged;
    - found after the pull request opened, by the code review of the next step's diff: the answer-row rule outranked
      H5P's own chosen-row and hover rules (0,5,0 against 0,4,0), so a chosen answer looked like the others until
      checked. The row's colours now sit in a weaker rule (0,3,0), which every state rule outranks; the phone test now
      chooses an answer and expects its row to differ from an open one (before the change both were white). The file
      passed as written (69 s), with every answer 1.5 s late (338 s) and with every processor busy (109 s); H5P's
      feedback browser tests (25) and the theme's tests (293) pass.

    The new browser checks (page width and focus ring) failed on the build from before the corrections, on the
    Innsikt tab at 390 px in all three colour modes and on the start page's ring in light mode, and pass after. The
    card-order, learner and non-editor tests each failed with their fix removed.
  - **Browser tests three ways** (Evaluator Guide §5.1), the new accessibility file `axeWarmLook.a11y.test.ts` (25
    tests: the four screens in light, dark and forced colours at 1280 and 390 px, and the player's sizes on a phone)
    and the changed end-to-end test `publishWithReason.e2e.test.ts`. The accessibility file passed as written (72 s),
    with every answer 1.5 s late (344 s) and with every processor busy (117 s); an earlier version of it passed the
    same three ways before the review's corrections (80, 354 and 121 s). The end-to-end test passed as written (31 s)
    and with every processor busy (58 s). With every answer 1.5 s late it failed at «Gå til feltet», before the line
    this step changed: focus landed on the editor's title field, not on the image's alternative text. The same run
    on the code before this step (`c342efc`, rebuilt) fails at the same place in the same way, so it is not this
    step's: the page asks the editor to focus the field when the editor's frame has loaded, and on a slow network H5P
    builds its form and focuses its first field after that. It is listed in «Planned next» for a step of its own.
  - **Screenshots** of the four screens in `nn` at 1280 and 390 px, before and after, light and dark, were sent to the
    owner during the step, with a draft e-mail to HVL's profile office for Q35 (not committed).
  - **Documents.** D-183 (D-018's amendment note), spec 03's UD-002 note, Q35, the hand-off index (D-001…D-183,
    Q1–Q35, the ALU row), the status table's improvements row, «Planned next», the README's status and the meeting
    brief, the design-tokens README; `docs/TRACEABILITY.md`, `docs/site/index.html` and the conformance report
    regenerated.
  - **Check: the targeted check** (D-160): the step changes pages, the design tokens and the H5P theme, not security,
    privacy, the database, sign-in, the launch or grades. Since tokens and the theme are shared, the whole
    accessibility suite ran (D-180), with the report, and so did the theme's browser tests. Output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (129 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run content:check && npm run tokens:check      exit 0
  $ npm run privacy:inventory-check                    22 models, 183 fields, all documented
  $ npm run docs:api                                   exit 0
  $ npm run build                                      exit 0
  $ npx vitest run --project web                       824 passed (126 files)
  $ npx vitest run --project design-tokens             287 passed (7 files)
  $ npx vitest run --project hvl-h5p-theme             293 passed (26 files)
  $ npx vitest run --project tools                     639 passed (84 files)
  $ npx vitest run … hvlTheme hvlThemeIndicators (browser)   7 passed (2 files)
  $ npm run a11y:report -- --run                       680 passed (26 files); the run before the band's last
      correction: 678 passed, 2 failed (the start page with the 1.4.12 text-spacing styles, corrected above)
  $ npm run a11y:report -- --check                     exit 0
  ```

- **2026-12-01 · Step 66a (D-184, NFR-008): a frontend preview for Codespaces, with sample data** — the owner's
  request of 2026-12-01: test only the pages in Codespaces, without the mock Feide and the mock Canvas. A step of its
  own, in its own pull request after #61.
  - **GitHub's result for step 65** (pull request #61): on head `99d0422`, «CI» (run 166), «Docker» (run 92) and code
    scanning passed. A fix found by this step's code review went into #61 as `050cb51` (below); on it, «Session gate»
    passed in run 46765931276 (the quick checks 3 min 22 s, the test halves 17 min 15 s and 13 min 19 s, the
    end-to-end tests 14 min 25 s, the accessibility suite 24 min 36 s), the image smoke test in 4 min 28 s (run
    46765931434), and code scanning passed. The owner merged #61 on 2026-12-02 (`d030f7e`); the run on `main` after
    it had not finished when this entry was written, so the next entry records it.
  - **The need.** The full Codespaces setup takes 20–30 minutes on 4 cores and signs in only from the VS Code app,
    because the mocks send the browser to `localhost`; in the browser version of Codespaces only the public pages
    work.
  - **What changed.**
    - `tools/web-preview` (`npm run preview:web`) runs the real web app through Next.js's custom-server API, with the
      server's own loader, and answers every request the pages make from fixed samples. A table classifies all 45
      routes of `API_ROUTES` (sample, file, read-only, refused, not served); a save answers 409
      `hvl:preview-read-only` with «Dette er ei førehandsvising: ingenting blir lagra.» in the page's language.
    - Where the server's answer is fixed by its own code, the preview uses that code: the request contract and page
      policy (`webRequestContract.ts`, `webPageCsp.ts`), the launch header (`appLaunch.ts`), the token scope
      (`ltikScope.ts`), the return-address check (`returnTo.ts`), the studio's loaders (`content/`), the error texts
      (`translate.ts`) and the Innsikt CSV builder (`insightCsvText.ts`). The Innsikt routes need the own-page
      header, `HEAD` reads as `GET`, one trailing slash is ignored, and an unknown activity is
      `hvl:activity-unavailable`, as on the server.
    - A chooser, `/__preview`, in nn, nb and en: persona (teacher, administrator, student in the portal, signed out,
      student or teacher in Canvas), language and page; it lists what the preview cannot show and any error in
      `content/`. H5P's player and editor are a placeholder that only this address may frame.
    - Next.js reads its settings from `apps/web/next.config.mjs` even when handed others, so `allowedDevOrigins`
      cannot reach it from a custom server. The preview instead tells Next.js that a live-reload request from the
      codespace's own forwarded address comes from `localhost`; any other address still meets Next.js's own check.
    - `.devcontainer/preview/` (Node 24, no Docker, 2 cores): installs the packages and starts the preview on attach,
      with a lock against a second start; `.devcontainer/README.md` offers «Berre sjå på sidene» and «Heile
      systemet», with a direct link.
    - It listens on `127.0.0.1`, reads no request bodies, logs nothing itself and refuses `NODE_ENV=production`.
      Nothing in `apps` or `packages` changes; the image's ignore list leaves `tools/` and `.devcontainer/` out.
  - **Tests first.** The five first test files failed with «Cannot find module» before the tool existed. Corrected
    in them since: the people search sends three letters (the contract's minimum); the import scan skips
    `import type`, which TypeScript erases (the chain studio answers → `PatternCreator` → the database client is
    type-only), and fails when a value import of the database client is added; the browser test waits for the list
    and has 60 s per test. Every later test failed before its fix: 15 from the second read, 2 from the code review,
    2 from the security review.
  - **Mutation checks:** each of 12 safeguards removed in turn made a test fail (the production refusal, the local
    address, the database reach, forged headers, the student's 403, a missing route, the live-reload address and its
    rewrite, a cookie beside a token, the return-address check, the own-page header, one owner per activity). Two
    that first survived led to the cookie-and-token test and to the return-address check.
  - **Reviews.**
    - The code review found, in step 65 (fixed in #61 as `050cb51`, its PROGRESS entry): the answer-row rule hid
      MultiChoice's chosen state. In the preview: the token scope (fixed, server's own), a reload of a Canvas page
      (kept: the server answers «open it again from Canvas»; the preview, its chooser), the start script's port
      (fixed). Not changed: a learning-design request made twice on the «Sjekk og publiser» tab (step 65; small, and a
      wider change than its cost), and the bare mode titles of the accessibility groups (the repository's convention,
      inside a group that carries the requirement).
    - The security review (repository files only) found one: an address such as `/.//host` passed the chooser's
      check and led to another site. This step's own simplification had caused it; the chooser now uses the server's
      return-address check, and two such addresses are tested.
    - The independent second read found: the live-reload setting never reached Next.js (the browser version of
      Codespaces would have reloaded every 40 seconds; fixed as above, checked against Next.js's own code and against a
      real development server); a chooser loop after a Canvas reload; a false «shortened period» note on Innsikt;
      owners that changed from page to page; a hidden 0 where the server shows 0; a CSV unlike the server's; Nynorsk
      left in other languages; the server's `HEAD`, slash, token, 404 and own-page answers; tests too weak to fail
      (a «< 5» the privacy note also matched, schemas checked for one activity only, the command's own refusal and the
      PDF refusal untested); a race in the start script; «Ein aktivitet», «valsida»/«valgsiden», file names and
      language marks; and D-184 statements the code did not make true. Each is corrected; the real portal is always in
      Nynorsk, which the chooser now says.
  - **Browser test three ways** (`webPreview.browser.int.test.mjs`): the first slowed run failed (the test counted
    the activity links before the list arrived) and the test now waits; then as written (2.7 s), with every answer
    1.5 s late (26.1 s) and with every processor busy (4.2 s). The accessibility file changed in #61 passed the same
    three ways (69, 338 and 109 s).
  - **Screenshots** of the chooser, the teacher's start page, the Innsikt tab and a student in Canvas (nn, 1280 and
    390 px) were sent to the owner during the step. No page of the app changed, so no accessibility run here (D-180).
  - **Open:** the owner opens the preview once in the browser version of Codespaces, to confirm the start, the
    chooser and the live reload there.
  - **Documents.** D-184, NFR-008 in spec 00, `tools/web-preview/README.md`, `.devcontainer/README.md`, the README's
    «Try it» row and requirement count (130), the hand-off index (D-001…D-184), the status row, «Planned next», the
    README's status and the meeting brief; `docs/TRACEABILITY.md` and `docs/site/index.html` regenerated.
  - **Check: the targeted check** (D-160): a development tool and documents; no app, server, dependency, check or
    workflow change. Output:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (130 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run check:pins && npm run check:lockfile       6 manifests pinned; 947 packages, 4 reviewed install scripts
  $ npm run content:check                              exit 0
  $ npm run build                                      exit 0
  $ npx vitest run --project tools                     755 passed (91 files)
  $ npx vitest run --project tools tools/web-preview   116 passed (7 files, the browser test included)
  ```

- **2026-12-02 · Step 66 (D-185, NFR-009): the software factory's weekly check** — the first part of steps 66–68 of
  «Planned next», in the plan the owner approved on 2026-12-02 ([docs/ops/software-factory.md](docs/ops/software-factory.md)),
  in a pull request of its own: it changes workflows and checks, so the full gate (D-160). Steps 67 and 68 (problem
  tickets, the monthly report) follow in one pull request.
  - **GitHub's results since the last entry:** pull request #62 (step 66a): «CI» 46823342981 and «Docker» 46823342959
    passed; merged as `2dc8d1b` on 2026-12-02. On `main` after #61 (`d030f7e`): «CI» 46822400992 and «Docker»
    46822401203 passed; after #62 (`2dc8d1b`): «CI» 46827511038 and «Docker» 46827510952 passed.
  - **The need.** GitHub's checks ran only when something was pushed or a pull request opened (the advisory check once
    a day). A build broken from outside showed only at the next change, and nothing listed newer releases of what the
    code pins, or the dates that run out. Found on 2026-12-02: `main`'s ruleset requires a pull request and «Session
    gate» but no approving review; the AI's pull requests are opened under the owner's GitHub account, so GitHub cannot
    tell them apart and the owner cannot approve them; private vulnerability reporting has been on since 2026-11-27.
  - **What changed.**
    - `ci.yml` and `docker.yml` also run on `main` every Monday (03:47 and 04:07 UTC) and by hand; their concurrency
      group names the event, so a weekly run and the run of a merge never cancel each other.
    - A new workflow, «Weekly facts» (`factory.yml`, Mondays 05:17 UTC and by hand), with a token that only reads and
      nothing installed: `tools/factory` lists in «Needs a decision», «Watch» and «All fine» newer releases than the
      pins (h5p-server, ltijs, H5P Core with its `moodle-` tags, the editor's default branch, the 100 H5P libraries by
      their newest pin within their major version, the Scorecard image), the advisory exceptions and the runbook's new
      operations calendar (§4.1) by how soon they fall due, `main`'s rules («Session gate» from GitHub Actions), and the
      upstream drafts not yet filed. What cannot be read is never «fine». The run fails when a decision is due.
    - OpenSSF Scorecard in a second job, from its image by digest (v2.5.0); the result is a run file.
    - `.github/CODEOWNERS` names the owner for the checks themselves; a test keeps every tool folder a workflow runs
      covered, through `deploy/` too.
    - NFR-009 in spec 00; D-185; Q36 for HVL IT; the step skill's line on code owners.
  - **Tests first.** The eight first test files failed with «Cannot find module» or a missing `.github/CODEOWNERS`; with
    the tool and CODEOWNERS in place, the three schedule tests failed until `ci.yml` and `docker.yml` had their weekly
    runs. A library pinned at two versions was compared by its older pin until a test said otherwise. After the
    reviews, 19 new or changed tests failed before their fixes (kept in the step's notes).
  - **Reviews.**
    - The code review found 7 points and the independent second read 13, several the same: CODEOWNERS missed
      `tools/h5p-bundle/` (run by the image's build) and `tools/mock-platform/`; a merge on Monday morning and the
      weekly run cancelled each other; a renamed calendar heading, an empty draft table, an unreadable pin or an
      unreadable exception date read as «fine»; a yearly step dropped out of «Needs a decision» the day after it was
      due; a stray H5P.Collage tag (`1.3.17` beside 0.3) showed as a release every week while Core's `moodle-1.28.2`
      was missed; «Session gate» was accepted from any source; git ran with the token in its environment; up to 11 git
      processes ran at once; two tests would have broken when the exception list changed; the command was untested;
      the «Filed» status was undocumented; and documents disagreed (120 versus 100 libraries, the brief's dates, the
      count of workflows). Each is corrected (`99dd8ae`), with D-185 recording them. The second read of the
      corrections found three more, corrected in `ae9c91e`: a yearly step not done turned «fine» at New Year, two
      tests still needed an exception in the committed list, and one message named the old date format. Two are
      documented only: GitHub
      switches off a public repository's scheduled runs after 60 quiet days, so the AI's weekly run checks the date
      of the last «Weekly facts» run; and the Scorecard image, like every step of a job, receives the runner's own
      token for caches, held by its pin.
    - The security review (repository files only) found no vulnerability.
  - **No page changed:** no screenshots, no browser test added or changed (the three-way rule does not apply); the whole
    accessibility suite ran because this is a full-gate step (D-180).
  - **The first weekly facts**, run here against the real sources on 2026-12-02 (4.7 s):

  ```
  # Weekly facts, 2026-12-02

  ## Needs a decision

  Nothing.

  ## Watch

  - **Advisory exceptions:** The audit exception GHSA-ghv9-86vm-4v8m (cross-spawn, D-178) ends on 2027-01-31, in 60 days.
  - **Newer releases:** H5P Core moodle-1.28.2 is out (we pin 1.28.0): recheck the local fixes of D-022.
  - **Newer releases:** OpenSSF Scorecard v2.6.0 is out (we pin v2.5.0): recheck the local fixes of D-185.
  - **Newer releases:** The H5P editor’s default branch has moved past the pinned commit ab2daa18: recheck the local fixes of D-022.
  - **Newer releases:** 14 of 100 H5P libraries have a newer release (D-078): H5P.Agamotto 1.6.13 → 1.7.0, H5P.Audio 1.5.29 → 1.5.30, H5P.BranchingScenario 1.10.1 → 1.11.2, H5P.CKEditor 1.0.23 → 1.0.25, H5P.Column 1.22.0 → newer commits, H5P.Components 1.0.99 → 1.0.102, H5P.Essay 1.5.20 → 1.6.2, H5P.InteractiveVideo 1.28.37 → 1.28.38, H5P.MemoryGame 1.3.51 → 1.3.53, H5P.Question 1.5.47 → 1.5.57, and 4 more.
  - **Upstream drafts:** 29 upstream drafts are not filed yet: 23 ready, 6 waiting for your check (docs/upstream/README.md).

  ## All fine

  - **Advisory exceptions:** 2 more end later; the next on 2027-03-27.
  - **Operations calendar:** 1 more date; the next on 2027-08-01.
  - **Rules on main:** main still requires a pull request and the check «Session gate», and blocks force-pushes and deletion.
  - **Newer releases:** No newer release of @lumieducation/h5p-server (10.0.4) or ltijs (7.0.7).
  ```
  - **The preview in a real codespace (step 66a):** the owner opened it in the browser version of Codespaces: it
    started and showed its pages. On HVL's network the codespace's own editor answered «ERR_CONNECTION_RESET» and it
    opened on mobile data; `.devcontainer/README.md` says so and Q37 asks HVL IT. The live reload is still to be tried.
  - **Documents.** D-185; NFR-009 in spec 00; `docs/ops/software-factory.md` (in effect in part), the runbook's
    operations calendar (§4.1), the operations index, `tools/factory/README.md`, `docs/upstream/README.md` (the
    «Filed» status), `.devcontainer/README.md`; the supply-chain row of `docs/assurance/compared-with-h5p.md`; the
    Evaluator Guide's table of the two machines; CLAUDE.md (the tools and the command) and the step skill (code
    owners); Q36 and Q37; the status row, «Planned next», the README's status and requirement count (131), the
    meeting brief and the hand-off index (D-001…D-185, Q1–Q37); `docs/TRACEABILITY.md` and `docs/site/index.html`
    regenerated; the conformance report from the recorded accessibility run.
  - **Check: the full gate** (D-160): the step changes workflows and checks. The first run stopped at once: the
    container's database, file storage and Docker had stopped when the session's worker restarted; they were started
    again and the gate ran on `99dd8ae`. The Docker smoke failed twice for this container, not the code: the gate's
    script did not name the browser folder that `/opt/pw-browsers/chromium-1255` links to (`docs/ops/docker.md`),
    then the disk allowance ran out while the stack started; with `HVLI_PW_BROWSERS` set and npm's cache and two old
    scratch folders removed it passed. Failures this container always has: four server files that need a privileged
    database and the seccomp PDF sandbox (`DATA-010`, `MAPPE-004`), and the end-to-end file `learnerDataRights` (the
    same database); they pass on GitHub. Output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 183 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (131 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            4 workflows: actions by commit, images by digest, tokens that read
  $ npm run check:audit                                3 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npx vitest run --project web                       824 passed (126 files)
  $ npx vitest run --project api-contract              131 passed (17 files)
  $ npx vitest run --project tools                     803 passed (100 files)
  $ npx vitest run --project design-tokens             287 passed (7 files)
  $ npx vitest run --project hvl-h5p-theme             293 passed (26 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run factory:weekly                             the report above; exit 0 (nothing needs a decision)
  $ npm run a11y:report -- --run                       680 passed (26 files); recorded on 99dd8ae
  $ npm run a11y:report -- --check                     exit 0
  $ npm run test:e2e                                   48 passed, 1 skipped; 1 file failed: learnerDataRights (needs the
                                                       privileged database; passes on GitHub)
  $ npx vitest run --project server                    27352 passed, 35 skipped; 1 failed in 5 files: a privileged
                                                       database (four files) and the seccomp PDF sandbox, limits of
                                                       this container (DATA-010, MAPPE-004)
  $ HVLI_DOCKER_SANDBOX=1 HVLI_PW_BROWSERS=… bash deploy/smoke/dockerSmoke.sh   passed in 253 s
  ```

  After the gate, on the final tree (`080b172`), the checks of what changed after it (`ae9c91e`: `tools/factory` and
  documents; `080b172`: documents):

  ```
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (131 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run check:workflows                            4 workflows: actions by commit, images by digest, tokens that read
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project tools                     803 passed (100 files)
  ```

- **2026-12-02 · Steps 67 and 68 (D-186, D-187; NFR-010, NFR-009): problem tickets without personal data, and a
  monthly health report** — the second pull request of steps 66–68 (the plan approved again on 2026-12-02).
  - **GitHub's results since the last entry:** pull request #63 (step 66): «CI» 46853835143 and «Docker» 46853834907
    passed, and it was merged as `5085bf5`. On `main` after the merge «CI» 46858737046 and «Docker» 46858736872
    passed; started by hand, «Weekly facts» 46858873418 passed (its report matched the one made here: nothing needs a
    decision) and «CI» 46858878412 passed.
  - **The need.** From the pilot's first day, problem reports reach HVL's support mailbox (D-156). The factory turns
    them into tickets the AI reproduces and fixes, so a person's e-mail address, Feide ID or national identity number
    typed into a report must never reach the AI. The owner and HVL also asked for one page a month on the service's
    health.
  - **Step 67 (D-186, NFR-010).** `tools/ticket-check` (`npm run ticket:check`) reads a ticket, GitHub's record of
    its events and its comments, and a list of who may accept tickets given at run time. It refuses a ticket that is
    too long, closed, marked as a security problem, not accepted, accepted by someone not on the list, changed after
    it was accepted, handed over without all its comments, or that holds an e-mail address, a Feide ID or digits that
    can be a national identity number, D-number or H-number, also when written to hide them. It prints «godteke» or
    «avvist» and the kinds only. The number rule refuses any 11 digits that can start with a date of birth, whatever
    the control digits: stricter than the plan, because the control-digit rule changes for numbers issued from 2032
    and Skatteetaten's description could not be read from here. The ticket form and its chooser (Nynorsk, no personal
    fields, blank tickets off) are checked with `tools/issue-forms`' rules. The step skill has «When a step starts
    from a ticket», and CLAUDE.md §4 names it. DPIA: data flow F16 and residual R46 (a name in a ticket's free text);
    the DPO brief's theme table (46) and a line on the AI and tickets; the triage paper: public issues never go to the
    AI. D-185 gained one sentence: the Scorecard step, like every container step, is handed the runner's Docker
    connection.
  - **Step 68 (D-187, NFR-009 amended).** `npm run factory:monthly -- --month YYYY-MM` writes one page: the fixes
    merged (a title that may hold personal data is left out), the tickets still open (a count), the automated and
    manual accessibility results, how far each part's direct dependencies are behind on npm, the DPIA residuals and
    those added in the month, the open questions under each one who answers, and the fixed security line. It runs in
    the AI's run on the first Monday of a month once the owner says so; its folder and `weekly-facts/` are in
    `.gitignore`.
  - **Tests first.** Each new test file failed before its code existed (the ticket check's four files and the monthly
    report's three could not load their modules; the npm source's test failed). After the reviews, 20 more tests
    failed first and pass now, and the two written with their fixes (the two-second rule, the text and HTML fields)
    were shown to fail with the fix removed. The slow-pattern lint rules, run on the check's own files by a test,
    found one slow pattern in its command line, since replaced. 93 tests in `tools/ticket-check` and `tools/factory`.
  - **Reviews.** The code review (8 points), the security review (one medium point, two lower) and the second read
    (20 points, then 6 more when it read the corrections) are listed in D-186 and D-187; each is fixed, apart from two
    answered here. The full npm records the
    monthly report reads are large, but took about six seconds for every pin here, and a package that cannot be read
    is named, so nothing was built for it. «Planned next» lists the meeting note before step 69, since the owner asked
    for the note once steps 66–68 are done. The second read also found «R1–R44» and «R1–R43» in older papers and in Q6;
    they now say R1–R46.
  - **Browser tests:** none added or changed, and no page changes, so no screenshots and no accessibility run (D-180).
  - **Documents.** D-186 and D-187, and the D-185 sentence; NFR-010 and NFR-009's amendment in spec 00;
    `docs/ops/software-factory.md` (status, §2 as built, §3.1, §4, §5: the ticket check's rules are now public),
    `tools/ticket-check/README.md`, `tools/factory/README.md`, the operations index; the DPIA (F16, R46), the DPO
    brief, the triage paper; CLAUDE.md (the tools, the two commands, the ticket rule in §4), the step skill,
    `.github/CODEOWNERS`; «Planned next», the status row, the README's status and requirement count (132), the meeting
    brief, the hand-off index (D-001…D-187, R1–R46), five older papers' residual range and Q6; `docs/TRACEABILITY.md` and
    `docs/site/index.html` regenerated. This pull request touches paths that name the owner as code owner
    (`package.json`, `CLAUDE.md`, `.claude/`, `.github/CODEOWNERS`, `tools/factory/`, `tools/ticket-check/`).
  - **Check: the targeted check** (D-160): tools and documents only, with no workflow, no service code and no new
    package; GitHub runs the full check. The container's database had stopped again and was started before the
    `tools` tests. Output, on the final tree:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 183 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (132 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run check:pins && npm run check:licences       6 manifests pinned exactly; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            4 workflows: actions by commit, images by digest, tokens that read
  $ npm run check:audit                                3 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npx vitest run --project tools                     848 passed
  $ npm run factory:monthly -- --month 2026-11 …       the report below; exit 0
  ```

  The first monthly report, for November 2026 (26 pull requests merged; their list left out here):

  ```
  ## Tickets         Not given: the private ticket place is not set up yet.
  ## Accessibility   The automated suite last ran on 2026-12-02: 680 checks passed and 0 failed, in 26 files.
                     No manual result file yet: the manual run with screen readers is still to do.
  ## Dependencies    The server: 12 of 44 direct dependencies have a newer release; cache-manager (4.1.0) has been
                     behind for 50 months. The web app: 1 of 10; jsdom (26.1.0), 14 months. Tools and packages: 8 of
                     21; typescript (6.0.3), 4 months.
  ## Privacy risks   46 residual risks; added in 2026-11: R36 to R44.
  ## Waiting on HVL  33 open questions, under each one who answers (Owner 14, ALU 13, HVL IT 10, HVL DPO 8, …).
  ## Security        Security: see the private channel.
  ```
- **2026-12-02 · Steps 69 to 73 (D-188 to D-192): a review of steps 40–68 and its repairs** — the first of two pull
  requests (the plan approved on 2026-12-02); steps 74 and 75 (H5P's texts, the papers' figures and pointers) follow.
  - **GitHub's results since the last entry:** pull request #64 (steps 67 and 68): «CI» 46867586717 and «Docker»
    46867586935 passed, and it was merged as `97ebace`. On `main` after the merge «CI» 46874751308 and «Docker»
    46874751240 passed.
  - **The review.** The owner asked for everything built in steps 40–68 (192 commits, about 500 files, pull requests
    #42 to #64) to be gone through. Five independent read-only reviewers each read one area (the server, the web
    app, the H5P theme, the tools and workflows, the 3,483 Nynorsk and Bokmål texts); the privacy and operations
    papers were read against the code, and each main finding was confirmed by reading or running the code. Nothing
    serious: sign-in, the Canvas token, who may archive or hand over, hidden archived activities, the audit-row
    deletion, the write lock and the result sender hold. Six medium points and about 25 small ones are repaired here;
    the texts and the papers are steps 74 and 75.
  - **Step 69, the weekly check (D-188, NFR-009).** GitHub's Monday runs restore saved copies of the 120 H5P library
    pins, so they could not show a tag H5P deleted or moved. The weekly facts now ask each repository for its tags
    with the commit each points at and compare every pin (and H5P Core's tag); the editor and the three libraries
    pinned by commit alone are asked for through GitHub's API. A pin gone or moved is a decision, one not read is to
    watch. Run here against the real repositories: all 118 pinned tags are upstream as pinned; the four commit
    lookups could not be made from this container (it reaches GitHub's API for this repository only, 403) and first
    run on GitHub. An unreadable calendar date is now a decision, as an exception's is. The «fine» line for `main`'s
    rules says that who may bypass them is not read. The Scorecard job prints the overall score and each check's
    score to the log, the summary and one notice. The workflow comments say what the Monday runs do and do not show.
  - **Step 70, the server (D-189, PROD-016, DATA-007).** The archive question's count is of courses where the
    activity has been opened from Canvas, so it is a lower bound: the contract says so, and the question now always
    names Canvas (step 71). A restore is refused before the activity's write lock is taken and decided again under
    it. A failed removal of an archived activity is logged with the activity's ID and the error; a removal whose
    audit row cannot be written is logged and counts as removed. A leased job may name a first run whose lease ends
    before the first regular tick: the audit rows' deletion skipped its first hourly tick after every start (its first
    run took the hour's lease), and runs at every tick now; the removal of archived activities gets a first run
    after ten minutes. A test runs the removal job with the server's own wiring: the files, then the row, holding
    the Redis lock.
  - **Step 71, the web app (D-190, PROD-016, PROD-017, AUTH-003, UD-006).** The archive question opens at once for
    the activity that was pressed, says Canvas is being checked, and fills the count in only if it still asks about
    that activity; before, a press on a second activity replaced an open question, and «Arkiver» archived the second.
    On `/admin` the focus goes to the row's first button, or the table's caption, after an action removes the pressed
    button, and a refusal takes the focus into view. The «someone else signed in» notice shows inside an open dialog
    too. The hand-over dialog says that it is working and never shows a refusal from before it was closed. A restore
    is sent once also when another list arrives meanwhile, and a failed list of archived activities says so. The
    help page names «Lag ny aktivitet». `AdminWorkspace` reached the file-size limit, so the search, the pages, the
    focus rule and the restore guard are files of their own.
  - **Step 72, the H5P theme (D-191, UD-013, UD-005, LTI-010).** In an editor field with several inputs and one
    message (the «From – To» of every Interactive Video interaction), each input points at the message and none is
    called invalid; before, the first input was, whichever was wrong. A button H5P shows as its icon alone beside
    the score bar on a phone is a 48 px circle (measured in Chromium: 36 × 48 px before). An answer that settles a
    batch (taken, or refused for good) ends the backoff after failures; a pause the server asked for runs out. The editor's announcement region is no longer made in a learner's player page.
    The README lists all eight scripts, and a test holds its list to the server's.
  - **Step 73, the tools (D-192, NFR-010, NFR-008, NFR-009).** The ticket check's rule from the same day that a place
    starts with a letter let real addresses through (`ola@3t.no`), and numbers written `010190/12345` or
    `0101 90 12345` passed; both are refused now, and `bilete@2x.png` and `ltijs@7.0.7` still pass. The preview's
    `--built` mode never started and exited 0; it starts, and a failed start exits 1. Both dev containers name their
    image by digest, and `npm run check:workflows` holds them. `.github/CODEOWNERS` names each workspace's test
    settings.
  - **Tests first.** Each repair began with a test that failed on the code as it was; the failures are kept. Among
    them: two presses on «Arkiver» with a slow count; the focus after each admin action; a two-input field; a pinned
    tag gone, moved, and an annotated tag read by its commit; `ola@3t.no` and `010190/12345`; the audit job at +5,
    +60, +120 and +180 minutes with a Redis that keeps its lease (three runs before, four after); a restore by a
    stranger with the lock watched (held three times before, never after). One test that passed at once is a new
    safeguard, not a repair: the removal job with the server's wiring.
  - **Browser tests, three ways (as written, every answer 1.5 s late, every processor busy):** the changed
    `a11y/axeArchiveAdmin.a11y.test.ts` (14 tests, with the new focus test after a restore), the new icon-only
    button measurement in `a11y/targetSize.a11y.test.ts`, and the changed `e2e/archiveInCanvas.e2e.test.ts`, which
    now waits for the count in the open question. All passed each way (65 s, 207 s and 90 s; 29 s, 51 s and 59 s;
    36 s, 117 s and 72 s).
  - **Screenshots** (nn, 1280 and 390 px) were sent to the owner during the work: the archive question while it
    checks Canvas and with its count, the admin page with a refusal in focus, and the round buttons in the player.
  - **Reviews.**
    - The code review found 7 points, each corrected with a test that failed first: a hand-over answered after its
      dialog was closed closed whichever dialog was open by then; the «working» line stayed after a success and was
      missing when the dialog was opened again; the ticket check refused a sentence after a version
      (`ltijs@7.0.7. den kom`) and the image naming `@1.5x.png`; a pause the server asked for (429) was ended by any
      answer that was not a retry; H5P Core was left out of the pin proof when its commit line could not be read.
      One is recorded as a limit in D-190: a notice raised before a dialog opened stays on the page.
    - The security review (repository files only) found no vulnerability.
    - The independent second read found 10 points. The largest: this entry, D-189 and the job's header said the
      audit rows' deletion had run every two hours, which was untrue (the first hourly tick after each start was
      skipped); the Docker smoke script printed «passed» for a run that a TERM stopped; a dev container could name a
      file to build from beside its pinned image; the ticket check missed a date with its year in full before the five
      digits; and when the list could not be fetched after an action on `/admin`, the focus fell to the top of the
      page. The others were statements that said more than the code does (the session notice in a dialog, «placed
      in» for the Canvas count, «all 120 library pins» by tag, what the log keeps, the sender's pause). Each is
      corrected (`505c2c7`, `f2b17a6`, `abb3785`), with tests that failed first for the five faults.
    - The second read of the corrections found 7 more, corrected in `0acb615` and `a16e0ee`: the note said the
      interrupted smoke run had exited 0 (its status was the signal's; the printed verdict was what was wrong); a
      hang-up still printed «passed»; a second signal during the clean-up lost the verdict; the test did not cover a
      signal that arrives while a command runs; the audit job's header still said «at most one run per hour»; and two
      small comments. A dev container's comment now ends at U+2028 and U+2029 too. Three of the new tests failed on
      the script as it was, and one on the rule as it was.
  - **The smoke script, stopped by hand:** a real run was sent TERM during its builder step: «✗ docker smoke failed»,
    exit status 143, and the clean-up ran.
  - **Documents.** D-188 to D-192, with what each review found; the amendments of PROD-016, NFR-009 and NFR-010 in
    spec 00; the runbook's operations calendar (§4.1), `docs/ops/software-factory.md`, the READMEs of
    `tools/factory`, `tools/ticket-check`, `tools/dependency-check`, `tools/web-preview`, `.devcontainer`, the server,
    the web app and the H5P theme; row 17 of `docs/assurance/compared-with-h5p.md`; the status row, «Planned next»,
    the README's status, the meeting brief and the hand-off index (D-001…D-192); `docs/TRACEABILITY.md` and
    `docs/site/index.html` regenerated; the conformance report from the recorded accessibility run.
  - **Check: the full gate** (D-160): step 69 changes a workflow, and steps 70 and 72 change archiving, the jobs and
    the result sender. The gate began on `abb3785`. While its accessibility run was going, the corrections after the
    second read of the corrections were committed (`0acb615`: the smoke script, two tools files and their tests;
    `a16e0ee`: two comments and documents), so the accessibility run is recorded on `a16e0ee`, and the end-to-end
    and server runs were on it. What those two commits touch was run again afterwards (the second block).
    Failures this container always has: four server files that need a privileged database and the seccomp PDF
    sandbox (`DATA-010`, `MAPPE-004`), and the end-to-end file `learnerDataRights` (the same database); they pass on
    GitHub. Output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run privacy:inventory-check                    22 models, 183 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (132 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            4 workflows: actions by commit, images by digest, tokens that read;
                                                       2 dev containers by digest
  $ npm run check:audit                                3 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npx vitest run --project web                       847 passed (130 files)
  $ npx vitest run --project api-contract              131 passed (17 files)
  $ npx vitest run --project tools                     873 passed (113 files)
  $ npx vitest run --project design-tokens             287 passed (7 files)
  $ npx vitest run --project hvl-h5p-theme             302 passed (27 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run factory:weekly                             exit 0: nothing needs a decision; 118 pinned tags and commits are
                                                       upstream as pinned; 4 pins not proven from this container (it
                                                       reaches GitHub's API for this repository only), to watch
  $ HVLI_DOCKER_SANDBOX=1 HVLI_PW_BROWSERS=… bash deploy/smoke/dockerSmoke.sh   passed in 286 s
  $ npm run a11y:report -- --run                       682 passed (26 files); recorded on a16e0ee
  $ npm run a11y:report -- --check                     exit 0
  $ npm run test:e2e                                   48 passed, 1 skipped; 1 file failed: learnerDataRights (needs the
                                                       privileged database; passes on GitHub)
  $ npx vitest run --project server                    27361 passed, 35 skipped; 1 failed in 5 files: a privileged
                                                       database (four files) and the seccomp PDF sandbox, limits of
                                                       this container (DATA-010, MAPPE-004)
  ```

  After the gate, on the final code (`a16e0ee`), the checks of what `0acb615` and `a16e0ee` changed, and of this
  entry:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (132 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run check:workflows                            4 workflows: actions by commit, images by digest, tokens that read;
                                                       2 dev containers by digest
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run a11y:report -- --check                     exit 0
  $ npx vitest run --project web                       847 passed (130 files)
  $ npx vitest run --project tools                     878 passed (113 files)
  $ HVLI_DOCKER_SANDBOX=1 HVLI_PW_BROWSERS=… bash deploy/smoke/dockerSmoke.sh   passed in 242 s
  ```
- **2026-12-02 · Steps 74 and 75 (D-193, D-194; H5P-008, NFR-004): H5P's texts corrected, and every pointer in the
  papers read and held by a test** — the second of the two pull requests of the plan approved on 2026-12-02.
  - **GitHub's results since the last entry:** pull request #65 (steps 69 to 73): «CI» 46932248725 and «Docker»
    46932248846 passed, and it was merged as `f2080a9`. On `main` after the merge «CI» 46935910769 and «Docker»
    46935911014 passed. «Weekly facts», started by hand on `main` (run 46935803035), passed: all 122 pinned tags
    and commits are upstream as pinned, nothing needs a decision, and the job printed the Scorecard score, 6.5 of
    10 (Maintained 0, Code-Review 0, CII-Best-Practices 0, Branch-Protection 3, Vulnerabilities 3, Contributors 3,
    Security-Policy 4; ten checks at 10).
  - **Step 74, the H5P texts (D-193, H5P-008).** The review read all 3,483 Nynorsk and Bokmål texts in
    `content/h5p-tekstar`. Eight said something else than their button or setting does and are corrected («Opasitet»
    for opacity, which said the opposite; «Rett» and «Feil» where True/False's own buttons say so; «Hake» and
    «Kryss» for Image Hotspots' icons; the years beside Edvard Munch in the Bokmål licence form; a video's current
    time and length; Interactive Book's restart; «Neste side» in a list whose two other choices say «side»; the
    colour of one hotspot). Five entries are added where H5P's own Norwegian is wrong or half English, and three
    slips in the Nynorsk file are corrected. H5P's own Bokmål has four of the same faults and gets the same four
    entries. The editor's names of the changed fields follow in both languages: Interactive Book's two in Bokmål,
    the video's two time fields, and the three words for hours, minutes and seconds beside them, which H5P named
    «Tidsbruk oppgitt i …». One added entry does not reach a learner: Interactive Video's end screen reads another
    key for a scored row, which stays English (registered in `apps/server/a11y/support/upstreamRegister.ts`).
    **No word is chosen** for about fifteen things that have two words in the files (a slide is «side»,
    «lysbilete» and «skjermbilete»): they are open question Q38 for ALU and HVL's language advisers. The files
    stay `status: draft`.
  - **Step 75, the papers (D-194, NFR-004).**
    - *Figures.* «R1 to R44» is R1 to R46 in three papers; the accessibility comparison says 682 tests and «12
      rules, and 11 hints that only advise», and is brought up to step 72; the Nynorsk comparison says 747 texts.
    - *Pointers.* A first pass looked up, in each paper's history, the text every `file:line` pointer was written
      for, and moved 140. The independent second read then showed that this pass had put some on the wrong lines
      and that the new check did not see about 65 pointers at all. So eight independent read-only passes read all
      471 pointers of the seven assurance papers against the sentence each stands in: **106 were wrong** (74 on
      other lines than the sentence means, 32 cutting it short by a line or two), and about 60 further places
      named lines in words, about 40 of them stale. All are corrected and written as pointers; the papers hold
      539 pointers now. Sentences are corrected where the pointed-at code had changed what they say: a
      launch's token in an address (`docs/assurance/architecture.md`, TB2), when GitHub's checks run and that the
      daily run has run (`docs/assurance/threat-model.md`, T-90 and T-92; `docs/assurance/how-it-was-built.md`
      §5.1; `docs/assurance/README.md`).
    - *The tool.* `tools/doc-lint/pointerRecord.json` holds the text each pointer was read against (a range: its
      first and last line, with their indentation) and how many times the paper names those lines, and a test
      fails when the pointed-at lines no longer hold it. It holds pointers written with or without backticks, from
      the root, from `apps/server` or `apps/web` (and their `src`), or by a file's name that only one file has;
      the files are the ones git tracks, on every machine. It also fails on a path that ends like a file and names
      none, a path that fits two files, a pointer on an empty line or on lines the file lacks, a text that is in
      several places of its file, lines named more or fewer times than recorded, the word «line» with a number,
      and lines that follow a pointer unheld. `npm run pointers:fix` follows text that is in exactly one place and
      never moves a pointer onto lines that a pointer it leaves behind is recorded on with another text;
      `pointers:list` shows the text at each pointer; `pointers:record` records after reading, and refuses while
      the text of any pointer has moved. **The test holds a pointer to the text it was read against; it cannot
      tell whether that reading was right.**
  - **Tests first.** The texts' test (52 rows now) failed on the files as they were, and each later group of rows
    failed before its entries were written. The pointer test failed on the papers as they were. After each review
    the new unit tests were written before the code they hold, and every rule and repair was then shown to have a
    test that fails with it removed (54 mutation checks on the final tool; three first passed, and their tests
    were strengthened).
  - **Browser tests, three ways:** none was new or changed when the pull request was opened, so the rule did not
    apply then; the one corrected afterwards ran three ways (below). **Screenshots:** no page of `apps/web` looks
    different.
  - **Reviews.**
    - *The code-review skill* on the first version of the tool: six points, all fixed with a failing test first
      (a move onto lines a stale pointer names; a line the file does not have; a short path that names two files;
      a number before a word read as a line; `pointers:fix` rewrote unchanged files; the header overstated what
      is held).
    - *The independent second read*, ten points, all acted on: the reader of pointers missed several forms; four
      runbook rows, nine `PROGRESS.md` lines and one checklist item were pointed at wrongly; `pointers:fix` could
      still bless a stale pointer at one remove (the safe moves are sifted until none is left out now); the guess
      from neighbouring pointers chose the wrong one of two lines (removed); a look-ahead let «1, 25 times» read
      as lines 1 and 2; lines added inside a range and a renamed file passed; four Bokmål editor labels named the
      old words; three statements of D-193 were inexact.
    - *The security review* (tools and texts; no code of the service changes): a paper's path with `..` could
      name a file outside the repository, whose first line `pointers:list` would print and `pointers:record` would
      write into the record. A path is now only looked up in the list of the repository's own files.
    - *The second read once more,* on the corrected papers and the rebuilt tool. **The papers:** all 174 changed
      pointers and about 45 unchanged ones were read, and none is on wrong lines; one is widened (`PROGRESS.md`
      192–195), and five leftover statements are corrected (T-90's «has not yet run», the «When» row of
      how-it-was-built §5.1, its «Requirements» row, TB2's «just after the launch», and two cites of the
      accessibility run's file). **The tool,** nine points, all acted on with tests first:
      - a moved file whose corrected pointer kept its name and line left a record entry that no command cleared:
        the entry of a gone file is no longer kept, and a path that names no file is a problem by itself;
      - a new pointer that shared a stale pointer's lines was moved with it: the record holds how many times the
        paper names a pointer, and `pointers:fix` leaves lines whose count differs;
      - a text that is in two places could pass on the wrong one: a pointer's text must be in one place, and five
        pointers are widened;
      - a mistyped path was silently no pointer;
      - lines in words were found in one form only (more forms now, and the limits stated);
      - a path into a git-ignored file was held on one machine and «gone» on another;
      - a pointer past a file's end was recorded as empty, and a record with merge marks made every command throw;
      - ten tests passed with their code removed (the git lookup among them);
      - one test wrote beside its own folder.
      On the way, one more fault of the command was seen and fixed: it ended before a long list was written when
      its output went to a slowly read pipe (429 of 539 lines once, through `npm run`).
    - *A third read, of the rebuilt tool alone,* nine points, all acted on with tests first except one stated as
      a limit:
      - **a silent pass:** lines were compared without their indentation, so a function's pointer passed after a
        line was added inside it (the closing line of the block inside had the same text). The indentation is
        part of the text now; all 499 recorded texts were shown to be the same lines as before;
      - following «gone … then run `pointers:record`» in the wrong order recorded a moved pointer where it
        stood: `pointers:record` refuses while any text has moved;
      - the same lines named once by a clear path and once by a name that fits two files made the count message
        loop: such a mention is named by itself and counted for neither file;
      - `pointers:record` dropped the entry of a pointer whose lines the file had lost, and with it the text
        `pointers:fix` would have followed: it keeps what it cannot judge;
      - «line 28 sets the limit» was not found as lines in words, and `a.ts:1, 3-4 and 2` held only its first
        number: every «line N» fails, every number after a comma is a line, and lines after «and», a line break
        or a long dash are named;
      - the README's table lacked one message, and three of its statements were stricter than the code;
      - thirteen rules had no test that failed without them: each has one now;
      - stated as a limit: a pointer at a line of a paper that itself holds a pointer has to be read again when
        that pointer is re-pointed (none is today).
      The same read found three more editor labels that say «Tidsbruk», and two Nynorsk labels that did not
      follow the corrected words; they are in step 74 above.
  - **After the pull request was opened (#66):** GitHub's code scanning failed its first run with three alerts of
    one kind in the new tool: `.replace('\n', …)` changes only the first line break of a text. The texts it is
    used on hold one line break at most (a range's first and last line), so nothing was shown wrongly; the three
    calls are `replaceAll` now, which says what is meant.
    Then «Gate part (tests-2)» failed in one test of 22,502: the upstream pin of the book's restart in
    `uv-module` (`uvModuleBookRetry.browser.int.test.ts`; D-115, Q20) waited for a button named «Prøv igjen»,
    which step 74 renamed «Start på nytt». The fault was this step's own: the targeted check runs the tests
    «related» to each changed file, a text file has none, and so no browser test had run. The test presses the
    new name, and what it pins is unchanged (the reset throws, and nothing is reset). Every browser, end-to-end
    and accessibility test was then searched for each text the step changed; no other test names one. The
    upstream draft for H5P says "Restart" where it said "Retry", and the Q20 row says what the button is
    called now (D-193). The corrected test ran three ways before the push, 1 test, passed each time: as written
    27.4 s, with every answer 1.5 s late 31.1 s, with every processor busy 46.4 s.
  - **Accessibility run (D-180):** the register's sentence is inside one test's reach, so
    `a11y/upstreamRegister.a11y.test.ts` ran, and the report was regenerated.
  - **Documents.** D-193 and D-194 (D-194 rewritten after each reading); Q38; the hand-off index, the README's
    status and the meeting brief; `tools/doc-lint/README.md` (what is held, what to do for each message, what the
    test does not find); `content/h5p-tekstar/README.md` (counts); each of the seven assurance papers says that
    its line references were read on 2026-12-02 and are held by a test.
  - **Check: the targeted check** (D-160): the steps change texts, documents and a tool, none of the things that
    call for the full gate. Output, on the final files:

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (132 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run content:check                              exit 0: H5P texts 1807 in nn, 1019 in nb; H5P server texts 291
                                                       in nn, 174 in nb
  $ npm run pointers:check                             every pointer to a file and line points at its recorded text
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile && npm run check:audit      947 packages from the registry with sha512; 3 high/critical
                                                       advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npx vitest run --project tools                     918 passed (118 files)
  $ npx vitest run apps/server/test/learningDesign/content apps/server/test/h5p/contentTypeTitles.test.ts \
      apps/server/test/h5p/hvlServerTextResources.test.ts                  345 passed (34 files)
  $ npx vitest related --run <the changed texts, the register and the tool's files>   40 passed (5 files)
  $ npx vitest run --root apps/server --config vitest.a11y.config.ts a11y/upstreamRegister.a11y.test.ts   5 passed
  $ npm run a11y:report && npm run a11y:report -- --check   exit 0
  ```

- **2026-12-03 · Steps 79, 76 and 77 (D-197, D-195, D-196; SEC-003, DATA-011, H5P-010): a teacher's file from
  H5P.com comes in, and the publish check names a video the pages will not play** — the first of the five pull
  requests of the plan the owner approved on 2026-12-03 (steps 76–82).
  - **GitHub's results since the last entry:** pull request #66 (steps 74 and 75): on its last commit `e173ede`
    «CI» 46969594511 (the «Session gate» and its five parts), «Docker» 46969594891 and code scanning 46969585310
    passed, and it was merged as `aadc9f3`. On `main` after the merge «CI» 46975426345, «Docker» 46975426214 and
    code scanning 46975424204 passed, and the daily advisory run of 2026-12-03 (47032261618) passed.
  - **The plan and its numbers.** The decisions are numbered in the order they were written: D-195 (step 76),
    D-196 (step 77), D-197 (step 79); the plan's text has 197 and 198 the other way round. Steps 76 and 77 both
    need the full gate and share this pull request and one gate with the documents-only step 79, which the owner
    approved with the plan (recorded in D-195).
  - **Step 79 (D-197), documents only:** a step that changes a text people see searches the browser tests for the
    old text and runs those that name it (`docs/EVALUATOR-GUIDE.md` §5.2 and the step routine). **Applied to this
    pull request:** all 51 `*.browser.int.test.ts` files, `apps/server/e2e/` and `apps/server/a11y/` were searched
    for each text that steps 76 and 77 changed or removed, in nn, nb and en and by key: the two import refusals,
    the upload tab's heading, the notice after an upload, and the two texts of the «add video» dialog with H5P's
    English originals. No existing browser test names one. The three browser tests this pull request adds or
    changes ran three ways (below).
  - **Step 76 (D-195, SEC-003; answers Q9): import from H5P.com.**
    - *The need.* The owner asked for an easy way to bring in activities teachers have made on H5P.com (import
      only). Two real files from H5P.com were both refused, because the copies of some libraries inside them had
      another last digit (patch version) than ours: 5 of 11 libraries in the first file, 27 of 54 in the second,
      some newer and some older. The files stay out of the repository.
    - *The change.* An author's package comes in when its main library, every library its `h5p.json` lists, every
      library folder it brings and every piece in its content is installed in the same major and minor version;
      the patch may differ either way. Only the content comes in, as before: for anyone but an administrator the
      package's library folders are never unpacked, and the library store is the same afterwards. A library or
      piece that is not installed in that version is refused by name (ten names at most, each cut at 80
      characters), where a piece used to end in «not found». The «other version» message is retired, and the
      refusal says that nothing was imported and what to do (nn, nb, en). Version numbers written as text are
      read; text with a leading zero, a listed library that cannot be read, and an `h5p.json` that does not list
      its main library are refused as «not an H5P package», which also ends two server faults.
    - *An old fault, found when the files were tried in the browser.* The tests of import called the routes and
      passed, but in the browser an uploaded file never opened: H5P's editor sends the uploaded content back to
      be fitted (`ajax?action=filter`, as form data) and builds its form from that answer, and our route read
      only another body format and answered 400. So «Last opp» showed its notice and nothing more, on `main`
      too. The request is now read (one text field of at most 20 MB, nothing on disk, the whole body capped) and
      answered by our own code with the checks and the cleaning of an upload; Lumi's own answer is not used
      (D-195 says why). A browser test walks the whole way from the file to the saved draft.
    - *What the teacher sees.* The «Last opp» tab says which files work, and the notice after an upload asks the
      teacher to look the activity over before saving (Nynorsk and Bokmål; in English the editor keeps H5P's own
      texts, D-166).
    - *The owner's two real files,* through the routes on the final code (a temporary test, not kept): both are
      imported, the editor's second request answers with content equal to the upload's answer, both are saved
      and open in the player, and the library store is unchanged. In the browser, tried before the reviews'
      corrections, both open in the form and are saved as drafts.
  - **Step 77 (D-196, DATA-011, H5P-010): the publish check names a video the pages will not play.**
    - *The need.* HVL uses Panopto, and YouTube may not be used in teaching. The pages already play outside
      media only from the addresses HVL lists, so a YouTube link shows the learner an empty player; nothing told
      the teacher, and H5P's own dialog invites a YouTube link.
    - *The change.* A new rule of the validator, `V-VID-SOURCE` (error, under `DATA-011`; 24 rules now), reads
      the first file of every video field (Interactive Video, Video at any depth, the two end videos of a
      Question Set when it shows them) and names an address the page does not list, with three messages in nn,
      nb and en: YouTube; a Panopto site that is not set up; any other place. Each says that students will not
      see the video. It reads the list the page policy itself is built from. H5P's «add video» dialog names
      Panopto in Nynorsk and Bokmål.
    - *Three messages where the plan had two:* «put the video in Panopto» is no advice to a teacher whose video
      is in Panopto already, on a site that is not set up.
    - *Until HVL's Panopto address is set on the server (Q39), a Panopto link gets the finding too,* which is
      what the page would do.
    - *The owner's second real file* (Interactive Video with a YouTube source) gets the YouTube finding:
      «Videoen ligg på YouTube. HVL bruker ikkje YouTube i undervisinga, og HVL Interaktiv spelar ikkje av video
      derifrå. Studentane får ikkje sjå videoen. Legg videoen i Panopto og lim inn lenkja.»
  - **Tests first,** each run on the code as it was and kept as evidence:
    - import, unit: 6 of 14 tests of `HvlH5PEditor.upload.test.ts` failed (a newer and an older patch, another
      minor version named, a missing library named, a missing piece named once, text-form versions, a main
      library not listed);
    - import, through the routes: 4 of 13 in `packageImport.int.test.ts` failed (among them a server fault for a
      main library that is not listed);
    - the editor's second request: 3 of 5 in `uploadedContentFilter.int.test.ts` failed (400 for the form data),
      and the browser test failed at «accepted upload» with that 400;
    - the video rule: the rule list, the context, the fixture folders and the message files failed in four test
      files, and the video journey in the browser failed, before the rule existed.
  - **Reviews.**
    - *The code-review skill:* eight points. Seven are fixed with a failing test first: a finding for a video
      that plays (an uploaded first file with a YouTube link after it); no finding for a YouTube address written
      with `//` alone or on `y2u.be`; a server fault or «not found» from `action=filter` for content of the wrong
      shape or with a piece that is not installed; a server fault for a library name Lumi cannot write; a text
      version with a leading zero; the whole request body read whatever its size; a library that only
      `h5p.json` lists refused without being named. One is not changed and is written down under «Not covered»
      in D-196: an `http://` link to a listed Panopto site gets the «not set up» message (Panopto's own script
      lies outside what this environment may fetch, so what its player does with such a link could not be read).
    - *The independent second read:* eight groups of points, all acted on. Beyond the ones above: Lumi's answer
      to the editor's second request silently deleted a piece its field does not offer, so a piece HVL does not
      offer would have been gone before the author saw it and the save would have passed (the opposite of
      D-124; the request is answered with the upload's own cleaning now, and a test keeps the piece); a
      5,000-character library name came back whole in the refusal; an address with another scheme (`ftp://`) or
      one that cannot be read got no finding; the rule counted the apex `panopto.com` as a Panopto site where
      the page policy does not; five tests passed with their fix or text removed (strengthened or replaced);
      D-195, `SEC-003`, the comparison's row 3 and threat T-31 said that every refusal names the library, which
      two cases did not (both are named now; a piece whose name cannot be read is still refused without a name,
      and the papers say so); D-196 said «the message says so» of something the messages do not say.
    - *The re-read of the corrections* (the same independent reader, on the corrected files): ten points, all
      acted on, tests first (9 of 56 tests in five files failed on the code as it was).
      - Two faults. A piece whose `library` value cannot be read passed the editor's second request, though the
        papers said an upload's refusals hold there; our own check refuses it now on both ways in, with 400 and
        without repeating the value. And two packages still ended in a server fault: an `editorDependencies`
        in `h5p.json` that is no list, and a `content.json` that holds `null`. Both are «not an H5P package» now,
        and a `content.json` that holds a list no longer skips the content check.
      - One gap in the video rule. A YouTube link that does not stand at the host's place
        (`https//www.youtube.com/…` with the colon left out, or a link inside another address) got no finding,
        though H5P plays it as YouTube. The rule reads H5P's own pattern anywhere in the path now, and never
        more narrowly than H5P does (H5P's pattern takes any character where the names have a dot).
      - Smaller. The editor's second request did not ask whether the type is one of the ten (it does now, 403).
        The check of the listed libraries had no early end (it stops after eleven missing). A long host was
        handed on uncut (80 characters now). The end videos of a question set got the finding also when the set
        does not show them (they are read only when shown now).
      - Three behaviours had no test and have one now: the content walk's early end, the upload tab's texts in
        nn and nb, and that the rule and the page policy take the same hosts for Panopto's.
      - Five sentences in code comments and papers said more than the code did, «the check and the page cannot
        disagree» among them: they read one list, but a listed site whose player comes as a script from that
        site (Vimeo) would still not play. That is under «Not covered» in D-196.
      - Not changed, and written down under «Not covered» in D-195: a piece that names an installed library
        without a form ends in Lumi's 404.
      - The commit message of step 76 was unqualified in two sentences («no library code is unpacked» holds for
        anyone but an administrator; «a version that cannot be read» is about `h5p.json`). It was reworded
        before anything was pushed.
    - *A last read of those corrections* (an independent reader, on the files as they stood after the
      re-read): nine points, all looked into, tests first. 4 of 27 tests in four files failed on the code as it
      was; a fifth, the guard that holds the rule to H5P's pattern, passes on that code, as a guard should.
      - One fault. A piece whose `library` value is a list of one name passed the new check, because Lumi's
        reader turns a list into text first. No walk of ours goes into such a piece, so its content would have
        come in unread and uncleaned. The check asks for text now.
      - `editorDependencies: null` was newly refused, though Lumi reads it as none and such a file came in
        before. It reads as none again.
      - The video rule, three points. A long scheme was handed on uncut where a long host was cut (the whole
        name is cut at 80 characters now). The rule was wider than H5P: an address on a listed origin that
        holds `youtube.com/` and, anywhere after it, an ID behind `v/` got the YouTube finding though H5P plays
        it as a file; the rule follows H5P's pattern at `youtube.com/` now, still in linear time. And «never
        narrower than H5P» was held by tests for some forms only: a new test holds the rule against a copy of
        H5P's own pattern over 6,400 built addresses (2,168 of them YouTube to H5P, none missed), with five
        addresses H5P plays as files that get no YouTube finding. Tried besides, not kept: 400,000 random
        addresses built from the pattern's parts (H5P's pattern took 28,055; the rule missed none and took 904
        more, all in the longer forms, which D-196 names under «Not covered»), and seven addresses of about
        200,000 characters, each read in 3 ms or less.
      - Two sentences in D-195 said more than was so. Only an `editorDependencies` that is no list ended in a
        server fault (Lumi's schema refuses the other two lists with a 400 of its own), and an `h5p.json` that
        is no object was refused already. Both are corrected, with two file headers.
      - Not changed: the library check counts every missing name towards its early end, also names that read
        the same once they are cut for the message, so eleven such names are named once and without «…».
        Counting distinct names would let a file with thousands of look-alike names keep the check going,
        which the early end is there to stop. D-195 says so now.
      - The links to H5P's code at fixed versions were checked: both tags exist.
      - These last corrections were not read once more by a helper. The test against H5P's own pattern, the
        random comparison and the mutation checks below stand in that reading's place.
    - *The security-review skill* (code that runs changes in both steps): no finding. Ten candidates were traced
      through the code and dropped: a library installed by someone who is not an administrator; Lumi's version
      comparison made to go by major and minor version; the manifest and Lumi disagreeing about the main
      library; a library name coming back as markup; a `library` value that cannot be read; the editor's second
      request trusting the `library` the browser sends; folder climbing through a name; the form-data reader
      and its route; a video address coming back in a message; and a second cleaning pass. One hardening note
      was taken up with the re-read's first point: Lumi's own refusal of a piece whose `library` value cannot be
      read quotes the value, so our check refuses it first and names only its place.
    - *Mutation checks.* Each repair made after the reviews was taken out in turn and its tests run: 65 checks
      (16 of them for the re-read's repairs and its three untested behaviours, 26 for the last read's, of which
      22 make the video rule narrower or wider than H5P's pattern in one place each), and each makes a test
      fail. Three first passed: «only the first `youtube.com/` of an address is read» (no built address had
      two; one has now), the guard for a library name Lumi cannot write (the unit
      tests ran on Lumi's plain file storage, which answers «not installed» by itself; the server's own storage
      has a cache that writes the name first and throws, so the test runs on the server's storage now), and the
      closed connection after a 413 (the test's client closed the connection anyway; it asks to keep it now, as
      a browser does). Before the reviews, four checks of the form-data reader; one first passed («a second part
      is allowed») and its test was strengthened.
  - **Browser tests, three ways** before the push, on the final code (`43f8492`), 1 test each, passed each time:
    - `e2e/importPackage.e2e.test.ts` (new): as written 30.3 s, with every answer 1.5 s late 64.6 s, with every
      processor busy 54.6 s;
    - `e2e/journeyVideoPattern.e2e.test.ts` (changed): 32.5 s, 77.6 s, 62.3 s;
    - `test/h5p/editorBlockedSave.browser.int.test.ts` (its set-up changed): 26.0 s, 51.8 s, 41.1 s.

    They had run three ways before the reviews' corrections too, and passed then as well; the tests themselves
    have not changed since.
  - **Screenshots** sent to the owner during the work, in Nynorsk at 1280 and 390 px (ten pictures; none
    committed): the «Last opp» tab, a refused file, an uploaded file open in the form, the publish check with the
    YouTube finding, and the «Legg til video» dialog. No page of `apps/web` is changed; the pictures show H5P's
    editor and the existing «Sjekk og publiser» tab with the new texts.
  - **Seen on the way, not changed here** (in «Planned next»): one English sentence on the upload tab; the close
    button of the editor's upload messages is named «Key not found in dictionary: Close»; two sound files of
    Single Choice Set are asked for and missing (404) when an Interactive Video with one opens in the editor.
  - **Accessibility run (D-180):** a full-gate step, so the whole suite ran here (below), and the report was
    regenerated.
  - **Documents.** D-195, D-196 and D-197; the amendments of `SEC-003` (spec 01), `H5P-010` (spec 01), `DATA-011`
    (spec 05) and the note under `UD-021` (spec 03); Q9 answered, Q39 and Q40 opened; a new status row «CO» for
    steps 76–82, with the README's status, the hand-off index and the meeting brief;
    `docs/assurance/compared-with-h5p.md` rows 3 and 5 (the two papers kept true: no DPIA residual is new),
    `docs/assurance/threat-model.md` T-31 and T-33, `architecture.md`, `human-review.md`, the rule count in
    `compared-with-h5p-accessibility.md`; `apps/server/README.md`; the fixtures' README;
    `content/h5p-tekstar/README.md`; the end-to-end row of `docs/EVALUATOR-GUIDE.md` §3, which names the new
    browser test (a document test failed until it did).
  - **Check: the full gate** (D-160): both steps change what the service does about security (rows 3 and 5 of
    the comparison). It ran on the final code (`f0cadb2`). Two things in it did not go as planned:
    - *The accessibility suite ran twice.* The first run had one failure, in `a11y/language.a11y.test.ts`: the
      content bank showed two cards where the test expects one. The second card was left in this container's
      test database by a gate run of this step that was stopped midway earlier in the day, so its clean-up
      never ran. It is not this step's code, and GitHub starts from an empty database. That run's rows were
      removed as the suite's own clean-up removes them, the file passed alone (41 passed), and the whole suite
      was run again: that is the run below, and the one the report records.
    - *The server run found one failure of this step's own.* `test/http/ajaxActions.int.test.ts` (D-142's test
      of the editor's actions) still expected Lumi's own refusal of an empty `filter` request, which D-195 made
      our own code answer. The related tests run before the gate did not hold that file. The code does what
      D-195 decides, so the test was corrected (`43f8492`, that test file alone): `filter` is still a known
      action, answered by our own code, and a request with nothing to fit is a 400 of our own that logs no
      fault. Both tests fail when the behaviour is broken on purpose (`filter` left out of the known actions; a
      plain error thrown instead of the 400): two mutation checks besides the 65 above. The whole server
      project was then run again on `43f8492`: that is the run below.

    Failures this container always has: four server files that need a privileged database and the seccomp PDF
    sandbox (`DATA-010`, `MAPPE-004`), and the end-to-end file `learnerDataRights` (the same database); they pass
    on GitHub. Output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run pointers:check                             every pointer points at its recorded text
  $ npm run privacy:inventory-check                    22 models, 183 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (132 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            4 workflows: actions by commit, images by digest, tokens that read;
                                                       2 dev containers by digest
  $ npm run check:audit                                3 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npx vitest run --project web                       847 passed (130 files)
  $ npx vitest run --project api-contract              131 passed (17 files)
  $ npx vitest run --project tools                     918 passed (118 files)
  $ npx vitest run --project design-tokens             287 passed (7 files)
  $ npx vitest run --project hvl-h5p-theme             302 passed (27 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run factory:weekly                             exit 0: nothing needs a decision; 118 pinned tags and commits are
                                                       upstream as pinned; 4 pins not proven from this container (it
                                                       reaches GitHub's API for this repository only), to watch
  $ HVLI_DOCKER_SANDBOX=1 HVLI_PW_BROWSERS=… bash deploy/smoke/dockerSmoke.sh   passed in 240 s
  $ npm run a11y:report -- --run                       682 passed (26 files); recorded on f0cadb2
  $ npm run a11y:report -- --check                     exit 0
  $ npm run test:e2e                                   49 passed, 1 skipped; 1 file failed: learnerDataRights (needs the
                                                       privileged database; passes on GitHub)
  $ npx vitest run --project server                    27496 passed, 35 skipped; 1 failed in 5 files: a privileged
                                                       database (four files) and the seccomp PDF sandbox, limits of
                                                       this container (DATA-010, MAPPE-004); on 43f8492
  ```

  The checks that read the documents ran last, on `43f8492` with the documents of this entry. After the output
  was pasted here, the traceability file and the spec site were regenerated, and `npm run doc:lint`,
  `npm run pointers:check`, `npm run spec:trace -- --check --done-through=S6`,
  `node tools/spec-site/buildSpecSite.mjs --check`, `npm run format:check` and `npx vitest run --project tools`
  (918 passed) were run once more and passed.

- **2026-12-03 · Step 78 (D-198; PROD-018): a fuller help page** — the second of the five pull requests of the
  plan the owner approved on 2026-12-03 (steps 76–82).
  - **GitHub's results since the last entry:** pull request #67 (steps 79, 76 and 77): on its last commit
    `3f29003` «CI» 47109023862 (the «Session gate» and its five parts), «Docker» 47109023696 and code scanning
    47109019624 passed, and the owner merged it as `cb11ae1`. After the merge, the run on `main` (`cb11ae1`) passed: «CI» 47115403445,
    «Docker» 47115403172 and code scanning 47115400885.
  - **The need.** The help page had five short sections. It said nothing on which of the ten types suits what, on
    putting several tasks into one activity (the old app's «Fleire saman», which the owner asked to be easy to
    find), or on bringing in a file from H5P.com, which step 76 made possible. Its Canvas paragraph named two tabs
    where an author sees four.
  - **The change.** The page has ten sections in a teacher's order, in nn, nb and en (59 new texts in each
    language; one old text goes), with a list of the sections at the top that links to each:
    - creating an activity; «Kva type passar til kva?» (the ten types, each with what it is for); «Vil du setje
      saman fleire oppgåver?» (Interaktiv bok, Kolonne, Spørsmålssett and Kurspresentasjon, and when to pick
      which); «Har du laga H5P før?» (bringing in an `.h5p` file, and which files work); good practice («Feil er
      læring», small tasks); checking and publishing; Canvas (as a module item without points, as an assignment
      with points, and what students see); two terms (asynkron undervisning, formativ vurdering); universal
      design; more help.
    - A type, a tab and a button are named by the text the app itself shows for them, and tests hold each, so a
      renamed button cannot leave the help page behind.
    - The Canvas steps describe the path in general words until Canvas's menu names at HVL are known (Q40).
    - «Ny aktivitet» links to «Kva type passar til kva?», in a new tab so an unsaved form is not lost.
    - The help page has its own component (`features/info/HelpSections.tsx`); the privacy page keeps the shared
      text component, and what it shows is unchanged.
  - **Tests first,** each run on the code as it was and kept as evidence: the component tests could not run (the
    component did not exist) and the link on «Ny aktivitet» was not found; the three tests that hold the help
    page's names to the server's own texts failed; the browser test's two cases timed out at 20 s (no list of
    sections to press).
  - **Reviews.**
    - *The code review* (nine points), each fixed: the Canvas note named one of the three kinds of activity that
      never send a score, not all three; the YouTube advice sent teachers to Panopto without saying that a Panopto
      link plays only once HVL has set it up (Q39); a type added to the combining list without its text compiled;
      a file's invariant said more than the code did; the test for a key left on the page could fail on ordinary
      English; ALU's list said that no test holds the advice; the upload tab's label was read with a pattern over a
      file that joins its strings with `+` (it is now run in a closed context, as the server reads it); «undervising»
      stood beside the app's «undervisning»; and this entry was missing.
    - *The security review:* no finding. Ten candidates were traced and dropped: the `lang` query reaching markup or
      a link; the builder of in-page links; the locale texts as a way in for markup; the new link on «Ny aktivitet»
      (a new tab, `noopener noreferrer`); a token in the address; the unsaved form or the session; focusable
      headings; clobbering from the new IDs; the test that runs the editor's language file in a closed context (the
      same trust as before; the files are in the checksum list); the comment-only change to `TextSections.tsx`.
    - *An independent second read* (read-only, repository files only), three rounds:
      - Ten points, each acted on with tests first (7 of 38 web tests and 4 of 15 server tests failed on the texts
        as they were): the import rule (the type and every part in the same major and minor version); the YouTube
        advice's two ways out (50 MB per file, now a point of its own held to the server's constant; Panopto not
        yet set up); a test body without `// Act` and `// Assert`; a module step that promised «one or more»
        (acceptance check C4 is not run); the Canvas note's list; D-198 and ALU's list said more than the tests
        hold; English «Column» where the editor's list says «Page» (a sentence, and a test over the ten types in
        three languages); weak tests (a purpose under its own type, the sentences per key and language, the Canvas
        view's tabs against the page, the sticky header's premise in the browser test); two wrong requirement tags;
        one Nynorsk pronoun. One more of my own: the download step quoted HVL's Nynorsk name for H5P's button; it
        now names «Reuse» or «Gjenbruk», the pinned server library's text (2 tests failed first).
      - Five points on those corrections: the import text said «only the last number may differ», but a refusal
        names a version with two numbers, so it now says the first two must be the same, with «1.16»; D-198 still
        said more than the tests held, so a new test holds every text of the help block to the page; ALU's list
        still said «one name everywhere»; «Gjenbruk» is the server library's translation, not shown to be H5P.com's;
        the web README's row lacked a test. Its «not checked» question found a real gap: a «Kurspresentasjon» sends
        its score only from its summary slide (H5P calls `triggerXAPICompleted` there alone), so one whose summary
        slide is turned off sends none; the Canvas note now says so. Tests first: 6 failed on the texts as they were.
      - Seven points from a fresh reader (the first reader's model had reached its usage limit), each acted on:
        D-198 and ALU's list said tests hold the sentences on what the service does not do, but a test held five of
        them, so a table now holds seven more in nn, nb and en; a «Kurspresentasjon» without its summary slide sends
        no score only as a rule (a piece that exports answers keeps the slide, and in the active-surface mode it
        cannot be reached), so the page says «som regel» and «Planned next» says that a picker warning must not read
        that setting alone (1 test failed first); D-198 pointed at this entry before it was written; the four texts
        outside the sections were a list kept by hand, so the test now reads the page's two files for them; a
        comment cited D-166 where HVL's Nynorsk name for the button is D-168; the web README's row lacked the
        accessibility files; and three language points (a doubled «frå», «the same as what?», and an example that
        could be read as the version required: the page now gives versions that match and versions that do not).
        The same reader then read the corrections once more and found three small points, each acted on: ALU's list
        said that no other wording is held by a test, but the purpose of «Bilete med klikkpunkt» now is; «Planned
        next» named one of the two exceptions for a presentation without its summary slide; and «Passar ho ikkje»
        after the version example could be read as a version, so it says «fila».
    - *Mutation checks* (each repair or name taken out again makes a test fail): the scenario's name taken out of
      the Canvas note; the video advice naming the tab otherwise; the create step naming a type otherwise
      («Fleirsvar»); the import step naming the upload tab otherwise; the download step with HVL's own name for H5P's
      button; a purpose under the next type's name (3 failed); a fifth tab in the Canvas view (2 failed); a help text
      taken out of the page's list (3 failed); the page's introduction taken out of its file (1 failed); the
      SVG sentence without its «ikkje» (1 failed). One first attempt («create step names a type by another name» with a
      name that is also a word of the sentence) failed nothing and was replaced by the «Fleirsvar» mutant.
  - **Browser tests, three ways** before the push, on the final texts and a fresh build:
    `test/web/helpPage.browser.int.test.ts` (new, 2 tests): as written 2 passed (4.1 s), with every answer 1.5 s late 2 passed
    (16.1 s), with every processor busy 2 passed (5.2 s).
  - **Texts people see (D-197).** One text was removed (`help.canvas1`, the old Canvas paragraph); no other text
    that existed was changed. The browser tests (`*.browser.int.test.ts`, `apps/server/e2e/`,
    `apps/server/a11y/`) were searched for it and for the help page's headings in nn, nb and en. Three files open
    the help page or name a help text, and ran as written: `test/web/webPages.browser.int.test.ts` 16 passed,
    `test/web/webApp.browser.int.test.ts` 4 passed and `e2e/problemReport.e2e.test.ts` 3 passed.
  - **Screenshots** sent to the owner during the work, in Nynorsk at 1280 and 390 px (none committed): the help
    page from top to bottom, the page after a press on a link in the list, and «Ny aktivitet» with its new link.
    The page was photographed again on the final texts, after the reviews had changed some of them.
  - **Accessibility run (D-180):** the change is inside two pages (`/hjelp` and `/aktivitet/ny`), so the
    accessibility files that open them ran here, eight files: `axeWebRoutes`, `darkMode`, `firstParty`,
    `keyboardFocus`, `language`, `reflowAndMotion`, `targetSize` and `textSpacingZoom` (all `*.a11y.test.ts` in
    `apps/server/a11y/`). The report was regenerated (`npm run a11y:report`); GitHub runs the whole suite.
  - **Documents.** D-198 and the new requirement `PROD-018` (spec 00; 133 requirements now), both written first;
    the advice on the page listed for ALU in `docs/reference/alu-review-s5.md` §9b (Q17); the README's status and
    count, `apps/web/README.md`, the hand-off index, the status row «CO» and «Planned next». The two papers kept
    true: the step changes nothing the service does about security or privacy, so no row of
    `docs/assurance/compared-with-h5p.md` and no DPIA residual changes.
  - **Seen on the way, not changed here** (in «Planned next»): the Canvas picker does not warn about a
    «Kurspresentasjon» whose summary slide is turned off (H5P sends its score only from that slide, so as a rule
    none is sent; found when the second reader asked whether a presentation without a summary sends one; a piece
    that exports answers keeps the slide, so a warning must not read that setting alone); the server's YouTube
    finding of step 77 writes «undervisinga», where the rest of the app writes «undervisning» (the owner approved that sentence, so it goes
    to the language advisers with the rest of the Nynorsk); H5P.com cannot be read from here, so the download step
    named its button by H5P's own texts («Reuse» and, in Norwegian, «Gjenbruk») and said «som regel»; the owner
    was asked what the button reads on H5P.com today. *Answered after the pull request was opened:* H5P.com
    always shows it in English, «Reuse»; the step now names «Reuse» in every language, without «som regel» (the
    test changed first and failed 3 times on the texts as they were).
  - **Check: the targeted check** (D-160): the step changes pages of `apps/web`, their texts and documents;
    nothing about security, privacy, the database, sign-in, the launch, grades, the image or a workflow. It ran
    on the final state. Output:

  ```
  $ npm run build                                      exit 0 (the web app with the final texts)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0; all matched files use Prettier code style
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    133 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run pointers:check                             every pointer points at its recorded text
  $ npm run content:check                              exit 0
  $ npx vitest run --project tools                     918 passed (118 files)
  $ npx vitest run --project web                       889 passed (132 files)
  $ npx vitest related --run <the nine changed files of apps/web>   807 passed (114 files)
  $ npx vitest run --root apps/server test/web/helpPageNames.test.ts test/web/helpPage.browser.int.test.ts
      test/web/webPages.browser.int.test.ts test/web/webApp.browser.int.test.ts      40 passed (4 files)
  $ npx vitest run --root apps/server --config vitest.a11y.config.ts <the eight files above>   498 passed (8 files)
  $ npm run a11y:report && npm run a11y:report -- --check                             exit 0
  ```

  The check ran from 14:23 to 14:44 UTC on the final texts and tests. An earlier run (13:59) came before the last
  reviews; in it the tools tests and the accessibility files could not reach the test services, because the
  container had restarted. Once the services were back, one accessibility test failed on the content bank, which
  showed one English activity twice: a test run cut off at 13:22 had left its rows in the shared test database.
  Those rows were removed from the local test database, and the run above passed. After the output was pasted
  here, the traceability file and the spec site were regenerated, and `npm run doc:lint`, `npm run pointers:check`,
  `npm run spec:trace -- --check --done-through=S6`, `node tools/spec-site/buildSpecSite.mjs --check` and
  `npx vitest run --project tools` were run once more.

  After the owner's answer on the button, the same check ran again on the changed texts and test, from 15:09 to
  15:29 UTC: every command passed, with the same counts as above (tools 918, web 889, related 807, the four
  server files 40, the eight accessibility files 498, the report up to date). A start at 15:05 was stopped when
  the local test database went down, and was run again from the start once it was back. No browser test names
  the download step's old text (D-197).

- **2026-12-03 · Steps 80 and 82 (D-199, D-200; UD-001, UD-003, UD-005, UD-009, PROD-019): more colour with small
  touches, and «Ting å sjå på att»** — the third of the pull requests of the plan the owner approved on 2026-12-03,
  regrouped by the owner so that steps 80 and 82 share one pull request and one run of the whole accessibility suite
  (D-199).
  - **GitHub's results since the last entry:** pull request #68 (step 78): on its last commit `f325c3c` «CI»
    47139496086 failed once, in the part `tests-2`: the browser test `editorBlockedSave.browser.int.test.ts`, which
    the step did not touch, timed out pressing «Gå til feltet». The one re-run passed. «Docker» 47139496065 and code
    scanning 47139476001 passed, and the owner merged it as `1536f97`. On `main` (`1536f97`) «CI» 47157583976,
    «Docker» 47157583929 and code scanning 47157579889 passed. The failure is in «Planned next».
  - **The need, step 80.** The owner chose mock-up B for more colour. Three of HVL's five signal colours were in no
    token; a card was white with its type as plain text; a phase tile's stripe followed its place in the row, not its
    phase; and of the controls only links, the dark buttons and the pills answered a pointer.
  - **The change, step 80** (D-199):
    - three new colour tokens (Lys blå, Gul, Grønn) and a near-black text colour for them, `ink-on-signal`, the
      same in both modes; each text pair is declared and tested, the lowest Oransje at 5.96 : 1;
    - an activity card has a band and its type in a tag, in its type's family colour; a phase tile has a head in its
      phase's colour, by the phase's key; the activity page shows the type and the phase as tags; «Før du startar»
      has a Sjøgrønn edge; the section headings have a short Sjøgrønn line;
    - a grey button gets a dark edge under a pointer that can hover; a pressed button moves down a pixel; a card or a
      tile rises 2 px with a deeper shadow; nothing moves where the device asks for less motion; the focus ring is
      never animated;
    - the whole card opens the activity: the title link's press area is stretched over it, the band included, and
      it is still one link.
  - **The need, step 82.** H5P's types end differently, and nothing gathered which tasks went wrong; our result
    sender runs only for recorded learners and adds nothing to the page.
  - **The change, step 82** (D-200, `PROD-019`): two theme scripts of their own, `taskReviewTasks.js` (the rules) and
    `taskReview.js` (the list and its sentence), loaded in every player page. When a Kolonne, a Spørsmålssett, a
    Kurspresentasjon, an Interaktiv bok or an Interaktiv video reports that it is finished, a short list under it
    names the tasks that were not quite right, by their question as plain text, or says «Alt var rett denne gongen.»;
    a status region says one sentence. Texts in nn, nb and en through the generated stylesheet. Nothing is sent or
    stored.
  - **Tests first,** each run on the code as it was and kept as evidence:
    - step 80: the token tests (14 of 14 failed), the web tests (8 of 9 failed), the browser test of the touches (3
      of 3 failed); after the second read, three more browser cases (a press on the band, a slow pointer at a
      card's lower edge, a focused tile's rings) failed on the build as it was; after the code review, two more (a
      press below a raised card, a focused tile's shadow under the pointer) failed; after the pull request's second
      read, a press below a raised phase tile failed on the build as it was (`page.waitForURL` gave up after 30 s;
      the file's other five tests passed);
    - step 82: the theme's tests of the rules, the names, the texts and the sources could not run (no script, no
      texts); the server's list of theme files failed; after the code review, a comment taken as a task's name,
      words joined across a line break and across paragraphs, and a text with a line break let into the stylesheet
      each failed first.
  - **Reviews.**
    - *Step 80, an independent second read* (read-only, repository files only), 17 points, each acted on: the band
      did not open the activity (the press area now reaches over it); a card at its lower edge could bob (the rise
      now follows the still list item); a grey button's edge stayed after a tap (only where a pointer can hover); a
      focused phase tile lost the inner ring of its focus indicator (it draws both); seven guards that no test held
      (each now has a test, and each test fails with its guard removed); a control run that could not see an
      animated focus ring (the movement's control came then, the ring's only after the pull request's second read,
      below); a dead assertion; and six untrue or stale sentences in the token file, its README, spec
      03, D-199, a file header and a path. One point was not reproduced: a press on the top pixel row of a button
      still submits in Chromium.
    - *Step 80, the code review* (five points, all minor): a press on the strip a raised card leaves below opened
      nothing (fixed, test first); a focused tile under the pointer kept the flat shadow (fixed, test first); a
      disabled pill would move when pressed (guard added; no disabled pill exists); the signal colours' use text
      forbade the band it allows (corrected); Firefox may draw a card's focus ring around the whole card (not
      checked: the test container has only Chromium; in «Planned next»).
    - *Step 82, the code review* (five points): words joined across a line break or paragraphs (fixed, tests
      first); a line break in a locale text would break the stylesheet (the build refuses it, test first); after
      «Prøv igjen» the earlier list stays until the next finish (kept: clearing it would empty a Kolonne's list when
      one task is tried again; in D-200); in full screen the list is outside the part H5P shows (a limit, in D-200);
      the shown state is set before drawing (no change: the stylesheet in the head is loaded before the scripts).
      Before it, my own read found that a comment in a question could become the task's name (fixed, test first).
    - *The security review:* step 80 changes styles and class names only, and adds no request, data or markup: no
      finding. Step 82: no finding. The question is parsed in a document that runs and loads nothing, only text
      reaches the page, attributes take only a language, nothing is sent or stored, and the patterns run in linear
      time.
    - *The pull request's independent second read* (read-only, repository files only), 11 points, each acted on:
      - a press on the strip a raised phase tile leaves below opened nothing (the tile's link now reaches over it,
        as a card's does; test first);
      - the control run drew no focus ring, so it could not show that the ring is drawn at once (it now moves the
        focus with the keyboard and reads the ring);
      - a test title said more than its test held (renamed: a focused tile under the pointer gets the deeper shadow);
      - the line under «Arkivert» and «Resultat av sjekken» had no test (one each, each failing with the class
        removed);
      - the heading stands over «Alt var rett denne gongen.», though the plan named one line (kept: the picture the
        owner approved shows both; D-200 and `PROD-019` now say so);
      - guards in the list's scripts that no test held: the scripts loaded twice, two activities on one page, an
        answer worth no points, an answer of the activity itself or of another, the words of a `noscript` (each now
        has a test that fails with its guard removed); a `template` guard could never act, since a template's words
        are never part of a text (removed);
      - no test of a wrong task in a Kurspresentasjon, an Interaktiv bok or an Interaktiv video (one each, from P1's
        recordings; the video's end is built from another type's recorded end, since its recording stops first);
      - nothing checked that the frame grows to show the list (the 320 px test now checks that the frame shows all
        of it; that is the outcome, which H5P's own resize after a finish also gives, so the list's request to
        resize stays held by a unit test, see the mutation checks);
      - the request watch's header said it would catch more than it does (corrected: a request of a kind H5P's own
        play makes would pass unseen; the source test holds that the scripts make none);
      - the 320 px test was not traced to `PROD-019` (it now names it);
      - this entry's list of documents was incomplete (completed).
    - *Its read of the corrections:* all 11 points fixed, and five small slips, each acted on:
      - the browser test's header still said the page asks for nothing besides H5P's own requests (corrected as the
        request watch's header was);
      - the header of the test of a wrong task in three types named the wrong score for the video's end (it is the
        recorded end with its score set to 0 of its own maximum);
      - the guards test still held a `template`, whose guard had been removed, so that half passed either way
        (removed);
      - the 320 px test read the list's lower edge in the frame's view, so a scrolled frame could have passed without
        growing (it now reads the edge from the top of the frame's document);
      - two web components did not name the new test of their heading lines (named).
  - **Mutation checks** (each guard taken out again makes a test fail): step 80: the heading line on the activities
    heading, the Sjøgrønn edge, the icon on a signal fill, the tile head's underline and the band's class (one test
    failed each); step 82: a request from the list script (the browser test's request watch fails, after it was
    rebuilt around an allow-list of H5P's own requests, since Chromium records a picture's address set from a timer
    as started by «other»), and five network, store and markup calls put into the scripts (the source test fails).
    After the pull request's second read: the line under «Arkivert» and under «Resultat av sjekken» (one test failed
    each); the five guards of the list's scripts (a second load, two activities, an answer worth no points, an answer
    of another activity, a `noscript`; one test failed each); a 300 ms transition put on the focus ring (the control
    run failed, naming `transition outline-color` on a card's link); the list's request to resize (the unit test
    failed; the 320 px browser check still passed, since H5P resizes the frame after a finish itself, so that test's
    header now says it holds the outcome and names the unit test that holds the request).
  - **Browser tests, three ways** before the push, on the final code:
    - `test/h5p/taskReview.browser.int.test.ts` (new, 4 tests): as written 4 passed (25.4 s), with every answer
      1.5 s late 4 passed (40.0 s), with every processor busy 4 passed (47.0 s);
    - `a11y/taskReview.a11y.test.ts` (new, 5 tests): 5 passed (34.3 s), 5 passed (83.5 s), 5 passed (58.4 s);
    - `a11y/pointerTouches.a11y.test.ts` (new, 6 tests): 6 passed (32.0 s), 6 passed (118.6 s), 6 passed (59.7 s);
      after a typing fix in one test (the type check asked for it; what the test does is unchanged), once more: 6
      passed (30.9 s), 6 passed (117.3 s), 6 passed (57.0 s).
    - `a11y/taskReview.a11y.test.ts` once more after the 320 px test's correction (the second read's re-read): 5
      passed (32.8 s), 5 passed (80.3 s), 5 passed (56.3 s).
  - **Texts people see (D-197).** No text that existed was changed. Step 82 adds four texts in each language (the
    heading, two lines and the sentence); step 80 adds none.
  - **Screenshots** sent to the owner during the work, in Nynorsk at 1280 and 390 px (none committed): step 82's
    picture over a real Kolonne before it was built; step 80 before and after, light and dark (start page, activity
    page, Canvas view); and step 82 as built, under the example «Kolonne» opened from Canvas, with one task wrong
    and with all right.
  - **Accessibility run (D-180):** tokens and the H5P theme are shared by every page, so the whole suite ran here
    on the final code: 28 files, 693 tests passed (1,776 s). The only change after it is the 320 px test's reading of
    the list's lower edge (the second read's re-read, above), and that file ran again three ways (below). After the
    commits, the whole suite ran once more on the clean tree and the report records that run (`npm run a11y:report --
    --run`: 28 files, 693 tests passed, 1,799 s, on 6118c0c).
  - **Documents.** D-199 and D-200, and the new requirement `PROD-019` (spec 00; 134 requirements now), each written
    first and corrected after the reviews; spec 03 (§2 table, `UD-001`, `UD-003`, `UD-005`, `UD-009`, `UD-010`
    notes); the glossary (*Signalfarge*, *Ting å sjå på att*); `docs/reference/hvl-visual-identity.md`; the token,
    theme and web READMEs; the README's status and count, the meeting brief, the hand-off index, the status row «CO»
    and «Planned next»; line pointers in four papers of `docs/assurance/` re-pointed by `npm run pointers:fix`. The
    two papers kept true: nothing the service does about security or privacy changes (the list sends and stores
    nothing), so no row of `docs/assurance/compared-with-h5p.md` and no DPIA residual changes.
  - **Check: the targeted check** (D-160), with the whole accessibility suite: the steps change pages, the design
    tokens and the H5P theme, and nothing in security, privacy, the database, sign-in, the LTI launch or a check.
    Tokens and the theme are shared by every page, so the whole accessibility suite ran (above). Output:

  ```
  $ npm run build                                      exit 0
  $ npm run tokens:check                               exit 0 (4 token files, 2 site-icon files up to date)
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (134 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date
  $ npm run pointers:check                             every pointer points at its recorded text
  $ npm run content:check                              exit 0
  $ npx vitest run --project tools                     918 passed (118 files)
  $ npx vitest run --project web                       902 passed (134 files)
  $ npx vitest run --root packages/design-tokens       331 passed (8 files)
  $ npx vitest run --root packages/hvl-h5p-theme       356 passed (34 files)
  $ npx vitest related --run <the 21 changed source files>   1446 passed (240 files)
  $ npx vitest run … hvlThemeAssets taskReview.browser.int (server)   11 passed (2 files)
  $ npm run a11y:report && npm run a11y:report -- --check   exit 0
  $ npm run a11y:report -- --run                       693 passed (28 files); recorded on 6118c0c (clean)
  $ npm run a11y:report -- --check                     exit 0
  ```

- **2026-12-04 · Steps 83 and 84 (D-201, D-202, D-203; LTI-005, PROD-001, AUTH-005, PED-012): «Lag ny aktivitet»
  from the Canvas picker, and the pattern's guidance beside the editor** — pull request 5 of the plan the owner
  approved on 2026-12-04, built before pull request 4 and as one pull request with one full gate, by the owner's
  choice (D-201).
  - **GitHub's results since the last entry:** pull request #69 (steps 80 and 82): on its last commit `fa2fac7`
    «CI» 47210440286 and «Docker» 47210440035 passed, and the owner merged it as `3de2c57`. On `main` (`3de2c57`)
    «Docker» 47278231923 and code scanning 47278231031 passed; «CI» 47278231780 failed in the part «checks» (and so
    «Session gate»), and the daily «Advisories» run 47273592125 on `1536f97` failed too: two advisories rated high,
    published after pull request #69's own run had passed (mongoose and cross-spawn). They are handled in this pull
    request (D-203), since no pull request can pass the gate until they are.
  - **The need, step 83.** A teacher in Canvas could only choose an activity that already existed; D-101 had left
    «Lag ny» to a later project, with an in-frame design that cannot work (the Feide login's cookie is blocked in
    Canvas's frame, and the editor needs the room). The owner chose, from mock-ups, the route where every step
    happens in a new tab.
  - **The change, step 83** (D-201, `LTI-005` amended, J1 and `PROD-001` in spec 00):
    - in the picker, a box above the list, also when it is empty: «Vil du lage ein ny aktivitet?» and a link styled
      as a button, «Lag ny aktivitet», which opens the pattern catalogue in a new tab and says so to a screen
      reader; the address carries no Canvas token. It shows only where the platform joins Feide accounts and the
      web app runs. Before the accounts are joined, a line says to close the window and open it again after
      publishing, the first time;
    - a new route, `GET /lti/deeplink/list`, answers the list region as JSON: the Canvas token only in a header,
      the page's own checks (a «place an activity» launch by an author), never kept by a cache. The page and the
      route render the list with one function;
    - two small scripts in the picker ask for the list again when the teacher comes back after using the link, or
      presses «Oppdater lista». The answer is parsed so that nothing in it runs and merged by activity, so choices
      and focus stay; new activities say «Ny»; if nothing was chosen, the newest new one is chosen; a status line
      says once what changed;
    - in the new tab, every portal page shows a line that the teacher came from Canvas, kept in the tab's own
      short-lived memory (a fixed marker, nothing personal); after publishing it says to go back to Canvas, where the
      activity is at the top of the list. A lint rule allows browser memory in that one file only; the DPIA's
      browser-storage row and the privacy page (`privacy.staff5`, nn, nb, en) say what it keeps;
    - the help page's Canvas section has the four steps and the first-time note, naming the box by the server's own
      texts.
  - **The need, step 84.** On «Rediger», only the grey ⟦…⟧ placeholders guided the teacher; the pattern's own advice
    was on the pattern page alone.
  - **The change, step 84** (D-202, `PED-012`, spec 04, 135 requirements now): a panel «Rettleiing for mønsteret»
    on «Rediger», in the portal and in Canvas, with the pattern's name, «Når passar mønsteret?», «Døme» and «Kvifor
    det verkar» with its sources. Open beside the editor from 1280 px, folded above it on narrower screens; folding it
    never reloads the editor. A link in its text opens a new tab and says so. In Canvas the launch names the pattern
    for an editor only; a learner's launch never reads it.
  - **The advisories** (D-203, `SEC-007`): mongoose (through ltijs, never connected) goes from 9.12.1 to 9.12.3, a
    patch inside ltijs's range and past the 7-day wait; three lines of the lock file change and no manifest. The
    second Windows-only cross-spawn advisory gets D-178's exception, to the same date, 2027-01-31; R-11 names both.
  - **Tests first,** each run on the code as it was and kept as evidence:
    - step 83, server: 11 of 18 tests in 9 files failed (the box, the list route's refusals, its answer and an
      activity published after the picker opened, the error summary, the first-time line and the joined accounts);
      the list route's cache test failed on its own first; `journeyDeviations.test.mjs` failed 2 of 6; the help
      page's names test failed 3 of 3, the help sections 7;
    - step 83, web: the Canvas line's test could not run (no module); the publish signal failed 1 of 2; the privacy
      notice's tab-memory test failed 4 of 4; the lint rule's test failed 4 of 4;
    - step 84: the launch's pattern failed (server, 1 of 6); the launch header, the panel's heading level and the
      wiring in the portal and in Canvas failed (web, 4), and the panel's test could not run (no module);
    - after the code review: a link in the guidance opening a new tab (1 failed), a title with a dollar sign in the
      status (1 failed), a chosen activity the list no longer holds, and the summary's link after an update (2 of 2
      failed).
  - **Mutation checks** (each guard taken out makes a test fail): the scripts' come-back listeners and the launch's
    pattern (the end-to-end journey failed each time; the Canvas «Rediger» axe case failed in both colour modes for
    the second); the web launch reader's refusal of a pattern without the right to edit (1 failed); the server's
    refusal to read the pattern for a learner (1 failed); the «only after the link was used» flag, against the
    rewritten test that counts the requests (1 failed).
  - **Reviews.**
    - *The code review* (five points), each fixed with a test first: a link in the guidance would unload the editor,
      or Canvas's frame, when followed in place (it opens a new tab and says so); a title with `$&` or `$'` was
      changed in the status line (a function writes it as it is); the error summary's link kept an input that an
      update can rebuild (it finds the input when pressed); a chosen activity pushed out of the server's newest 200
      was removed with its choice (it stays, last and chosen; the server checks every choice when it is placed); and
      waits that relied on timing (every poll waits up to 15 s, and a fixed 300 ms wait became a request count).
    - *The security review:* no finding. The list route takes the token only in a header, makes the page's checks and
      is never cached; the answer is parsed in a document that runs nothing and taken only when it is the one region;
      the token never leaves the picker's scripts; the new tab's address has no token; the tab's memory holds a fixed
      marker; a learner's launch never carries the pattern.
    - *The independent second read* (read-only, repository files only): twelve points, each acted on:
      - fixed in code, each with a test that failed first: the update status was emptied when the teacher came back
        to an unchanged list, so the message naming the chosen activity was gone (an automatic update that finds
        nothing now leaves it; a press is still answered; the same message twice is emptied first, so it is read out
        again); an answer with no activities at all dropped a chosen one with the form (it stays, with its form); the
        error summary's link could fall back to a draft that cannot be chosen (it takes the first that can); and a
        browser that refuses the tab's memory lost the Canvas line at the first navigation (it stays while the page
        frame does, until the next full page load);
      - tests tightened: the focus test now focuses the item that moves and records every focus change; a test title
        that claimed more than it checked was renamed; two tests for the guidance's untested branches (a learning
        design that cannot be read; someone who may not edit); the end-to-end check of the Canvas line after the Feide
        login now waits for it;
      - documents corrected: D-201 and `apps/web/README.md` (the refusing browser), the reviewer's guide (where the box
        shows), the meeting brief («Not built»), the server README's module map (the new files and the list route),
        the glossary (the second use of *kjelde*, and the new texts);
      - kept, with the reason in D-201: the published wording for a first-time teacher (the picker's first-time line
        says to reopen; whether it should read otherwise waits on the owner), and two messages a screen reader can hear after
        a publish, one network answer apart (no person has tried them with a screen reader yet);
      - one half of a point did not reproduce: a press while an automatic update runs was already answered by that
        update, with one request; a test now holds it.
      First failures: the status test 1 of 3, the choice tests 2 of 4, the Canvas line's test 1 of 13. Mutation
      checks: the equal-message emptying, the moved item's focus kept by `moveBefore`, and the guidance hook's
      refusal without the right to edit (1 failed each time).
      Its reread of the corrections found six more points, each acted on: D-201 still described the old status line
      (rewritten); the repeat written a moment later could overwrite a newer message, or show again after a press (it
      is cancelled at each new message and at a press: two tests, which failed first, 2 of 12, and each failed again
      with its cancel taken out); two tests relied on a fixed delay (the stub now holds the answer until the test lets
      it go); the question about the first-time wording was not recorded (it is under «Planned next»); the server
      README's requirement map and a test header lacked the new files and test.
  - **Browser tests, three ways** before the push (as written, every answer about 1.5 s late, every processor busy),
    on the final code: the five picker files (`deepLinkRefresh`, `…Triggers`, `…Choice`, `…Status`,
    `deepLinkPicker`), 27 tests; `axePickerCreate` and `keyboardPickerCreate`, 8; the end-to-end files
    `pickerCreateNew` and `journeyPlaceInCanvas`, 3. All passed each time (the slowest: 238 s for the end-to-end
    files with every answer late). An earlier round on the code before the second read passed the same way.
  - **Texts people see (D-197).** No text that existed was changed; the steps add texts in nn, nb and en.
  - **Screenshots** sent to the owner during the work, in Nynorsk at 1280 and 390 px (none committed): the picker
    and «Rediger» before; after, the picker with the box, with the first-time line, with the link focused and after
    an update found a new activity; the tab's catalogue with the Canvas line; the activity page after publishing with
    its wording; «Rediger» with the guidance open and folded.
  - **Accessibility run (D-180):** the tab's line is in the layout every portal page shares, so the whole suite ran,
    with the two new files (`axePickerCreate`, `keyboardPickerCreate`): 721 passed in 30 files, recorded in the
    report on `fe64a59` with a clean tree.
  - **Documents.** D-201, D-202 and D-203, each written first; spec 02 (`LTI-005`), spec 00 (J1, `PROD-001`, a
    `PROD-018` note), spec 04 (`PED-012`); the DPIA's browser-storage row; `docs/assurance/compared-with-h5p.md` rows
    12 and 14; `docs/handoff/canvas-studio.md` (its in-frame plan replaced), `canvas-acceptance.md` (check step C6),
    the hand-off index, the meeting brief and `lumi-path.md`; `docs/EVALUATOR-GUIDE.md`; `docs/GLOSSARY.md`; the
    README's status and count, the server README's module and requirement maps, `apps/web/README.md`, the status row
    «CA», «Planned next» (with the owner's question on the first-time wording) and R-11; the advisory exceptions and
    the SBOM; the count in `docs/assurance/how-it-was-built.md`; line pointers in five papers of `docs/assurance/`
    re-pointed by `npm run pointers:fix`.
  - **Check: the full gate** (D-160): the new list route belongs to the Canvas launch, and the privacy papers change.
    The long runs ran on the committed code (`fe64a59`) in two parts, since one run of every part would come close to
    this container's two-hour limit for a command. Two things in it did not go as planned:
    - *`npm run docs:api` stopped on one warning:* a type in `deepLinkCreateOffer.ts` that describes the one database
      read the box needs had no comment on its two members. Two comment lines were added (no code changed); then
      `npm run docs:api`, `npm run typecheck`, `npm run lint && npm run format:check`, `npm run doc:lint`,
      `npm run check:filesize`, `npm run pointers:check` and the tests related to that file (317 passed in 68
      files) passed.
    - *One server test this pull request does not touch timed out:* in
      `test/lti/storage/PrismaLtiDatabaseManager.int.test.ts`, one test waited more than 20 s on the database during
      the whole server run, and the file's clean-up then waited more than 10 s. The file passed alone (13 passed in
      2 s), and again with every file of `test/lti` and `test/db` run together (627 passed in 84 files; the three
      files of the privileged database failed as always). Neither the file, its test bed nor the storage code
      changed in this pull request. The cause of the wait was not found; GitHub runs the file again.

    Failures this container always has: four server files that need a privileged database and the seccomp PDF
    sandbox (`DATA-010`, `DATA-007`, `MAPPE-004`), and the end-to-end file `learnerDataRights` (the same database);
    they pass on GitHub. Output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run pointers:check                             every pointer points at its recorded text
  $ npm run privacy:inventory-check                    22 models, 183 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (135 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            4 workflows: actions by commit, images by digest, tokens that read;
                                                       2 dev containers by digest
  $ npm run check:audit                                4 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry, see below)
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0 (after the two comment lines above)
  $ npx vitest run --project web                       941 passed (140 files)
  $ npx vitest run --project api-contract              131 passed (17 files)
  $ npx vitest run --project tools                     919 passed (118 files) (after this entry, see below)
  $ npx vitest run --project design-tokens             331 passed (8 files)
  $ npx vitest run --project hvl-h5p-theme             356 passed (34 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run factory:weekly                             exit 0: nothing needs a decision; 118 pinned tags and commits are
                                                       upstream as pinned; 4 pins not proven from this container (it
                                                       reaches GitHub's API for this repository only), to watch
  $ HVLI_DOCKER_SANDBOX=1 HVLI_PW_BROWSERS=… bash deploy/smoke/dockerSmoke.sh   passed in 276 s
  $ npm run a11y:report -- --run                       721 passed (30 files); recorded on fe64a59 (clean)
  $ npm run a11y:report -- --check                     exit 0
  $ npm run test:e2e                                   51 passed, 1 skipped; 1 file failed: learnerDataRights (needs the
                                                       privileged database; passes on GitHub)
  $ npx vitest run --project server                    27591 passed, 35 skipped; 2 failed in 6 files: a privileged
                                                       database (four files) and the seccomp PDF sandbox, limits of
                                                       this container (DATA-010, DATA-007, MAPPE-004), and the timed-out
                                                       LTI storage test above (LTI-002), which passed when run again
  ```

  The checks that read the documents ran last, with the documents of this entry. After the output was pasted here,
  the traceability file and the spec site were regenerated, and `npm run doc:lint`, `npm run pointers:check`,
  `npm run spec:trace -- --check --done-through=S6`, `node tools/spec-site/buildSpecSite.mjs --check`,
  `npm run format:check` and `npx vitest run --project tools` were run once more and passed.
  - **After the pull request was opened (#70):** GitHub's code scanning failed its first run with four alerts of
    one kind, «Missing rate limiting», all in the test server the picker's browser tests start
    (`apps/server/test/support/pickerRefreshStub.ts`): four routes read a script or the tokens stylesheet from disk
    at each request. The server listens on this machine only, for one test file. The routes now send each file as
    read once when the test server starts, so no route reads a file. The four browser files that use it ran three
    ways, 25 tests, passed each time: as written 6.5 s, with every answer 1.5 s late 132.1 s, with every processor
    busy 10.4 s. `npm run typecheck`, `npm run lint && npm run format:check`, `npm run doc:lint`,
    `npm run check:filesize` and `npm run pointers:check` passed.

- **2026-12-04 · Step 81 and the picker's warning (D-204, D-205; H5P-002, LTI-012, PROD-018, UD-030): the pieces
  inside a «Kolonne» listed and tested, Memory Game offered, three pieces refused by name, and a note for a
  «Kurspresentasjon» that sends no score** — pull request 4 of the plan of 2026-12-03.
  - **GitHub's result for the last pull request (#70, steps 83 and 84):** on its last commit `211e7f9`, «Session
    gate» (CI), the Docker check and the pull request's own run all passed; the owner merged it as `11dad85`.
  - **The need.** The plan of 2026-12-03 said that Memory Game and Timeline could already be put inside a «Kolonne».
    Read again in the code, they could not: the editor offers only installed pieces, and none of the ten seed
    packages holds them. No list said which piece each container offers, and a refused save named the piece by its
    code name («H5P.DragQuestion»). The Canvas picker warned about three kinds of activity that send no score, but
    not about a «Kurspresentasjon» whose summary slide is hidden, or one in active-surface mode, which never sends
    a score.
  - **What changed.**
    - *A test round first.* Memory Game, Timeline, Iframe Embedder and «Finn klikkpunktet» were each played inside
      a «Kolonne» with six checks (keyboard, names and axe, 320 px, reduced motion, other origins, what it reports).
      The owner saw the table and pictures and chose: Memory Game offered; the other three refused (D-204's
      amendment holds the table).
    - *Memory Game is offered.* The «Kolonne» seed package installs it with Timer and the sound recorder's editor
      part, read from a new register, `tools/h5p-libraries/piece-register.json`, which lists every piece the six
      containers name with one status (tested, untested, not installed, refused). A server test holds the register
      equal to the seed packages and the refusal list.
    - *No sound recording in the editor.* The editor's semantics hook removes H5P's «record audio» tab from every
      field; a teacher can upload a sound, not record one.
    - *Three more pieces refused,* also after an administrator installs them: Timeline, Iframe Embedder and «Finn
      klikkpunktet» join `EXCLUDED_SUB_CONTENT`. A refused save or copy now names the piece as the editor's list
      does («Tidslinje», «Timeline»), in nn, nb and en, on every route that can refuse it.
    - *The picker's note.* A «Kurspresentasjon» placed with points gets a note when «Skjul samandrag» is on and no
      slide holds a «Tekstfelt som kan eksporterast», or when it is in active-surface mode. The picker fetches only
      the settings that decide a reason, not the whole activity. The help page's Canvas note says the same.
  - **Tests first** (each run on the code before the change, then passing after):
    - the refusals, the named message and the recorder: 9 failed, 21 passed, in 5 files;
    - the register and the package builder: the register's module did not exist, and 2 of the builder's 4 tests
      failed;
    - the picker's note: 6 failed, 18 passed (the rule, the notice in three languages, the five texts);
    - a browser probe played four presentations in full Chromium: «Skjul samandrag» sends no root score; with a
      «Tekstfelt som kan eksporterast» the summary slide comes back and sends it; in active-surface mode the
      summary slide is not reached, and with a «Gå til lysbilete» link it is reached and still sends nothing;
    - Memory Game's permanent tests (`memoryGame.browser.int.test.ts`, `a11y/memoryGame.a11y.test.ts`) and the
      editor's list in the real editor (`columnPieceList.browser.int.test.ts`).
  - **Reviews.**
    - *Code review* (4 findings, all fixed): a refused piece was named only on the H5P router, not on the app's
      `/api` and `/h5p` handlers (a copy of an older activity named «H5P.Timeline»); the picker read every
      presentation's whole content to decide its note; the probe waited a fixed second between slides; two comments
      read like a diary.
    - *Security review:* nothing found. The piece name is only looked up in HVL's own texts and leaves the server in
      a JSON body; the picker's query binds its values and reads only the requesting teacher's own activities.
    - *Independent second read* (10 points, all acted on, then 5 more on its re-read): the notes' wording now names
      «oppsummeringslysbiletet» as the editor does and says active-surface mode «aldri» sends a score; the help
      page's note gained that sentence; D-204's licence paragraph and a «not by colour alone» paragraph; D-205's
      reason for active surface, with the upstream code lines; spec 01's refused list, `H5P-002` and `H5P-003`; spec
      02's `LTI-012`; a test that an older installed version offers no piece the newest does not; the builder's test
      of an added piece's own dependencies; and one test that relied on the order rows come back.
  - **Browser tests, three ways** before the push (as written, every answer about 1.5 s late, every processor
    busy), on the final code: `memoryGame.browser.int.test.ts` (2 tests), `columnPieceList.browser.int.test.ts` (2),
    `hvlFeedbackHotspot.browser.int.test.ts` (2), `coursePresentationSummary.browser.int.test.ts` (4) and
    `a11y/memoryGame.a11y.test.ts` (5). All passed each time; the slowest was the accessibility file with every
    answer late, 92 s. One run found a fault first: with every answer late, the editor's piece list was read while
    H5P still showed its one «Loading...» option. The test now waits until the list holds a piece with a version,
    and then passed all three ways (24 s, 51 s and 45 s).
  - **Texts people see (D-197).** The refusal message names the piece by its title; no browser, end-to-end or
    accessibility test reads that text. The picker's two new notes and the help sentence are new texts.
  - **Screenshots** sent to the owner during the work, in Nynorsk at 1280 and 390 px (none committed): each of the
    four pieces in the test round; the editor's piece list before and after; the picker with the new note.
  - **Accessibility run (D-180):** the «Kolonne» seed package changes what every «Kolonne» loads, so the whole suite
    ran, with the new file `memoryGame.a11y.test.ts`: 726 passed in 31 files, recorded in the report on `c1739f0`
    with a clean tree. The report now lists the game's status bar (a list of two values without their names, 6 scans)
    under the known H5P problems, as the register records it.
  - **Documents.** D-204 and D-205, each written first, with their amendments; spec 01 (`H5P-002`, `H5P-003`, the
    refused list) and spec 02 (`LTI-012`); `docs/assurance/compared-with-h5p.md` row 4; the runbook's review of a
    library before it is installed; the glossary; the README's status, the meeting brief and the hand-off index;
    the status row «CO» and «Planned next»; line pointers in two papers re-pointed.
  - **Check: the full gate** (D-160): the picker belongs to the grade path, the seed packages change what the player
    runs, and the refused-pieces row in the security paper changes. The long runs ran on the committed code
    (`c1739f0`) in two parts, since one run of every part would come close to this container's two-hour limit for a
    command. `npm run a11y:report -- --check` failed in the short checks, as it should: the new accessibility file
    changes what the report lists, and the report is written by the whole suite's run, which came later. After that
    run it passed. Then `npm run pointers:check` failed on the rebuilt report: the register's new entry linked to
    the game's code with a line anchor (`#L574-L577`), which the check reads as lines named in words. The link now
    names the file at the pinned commit and the place by the code's own comment («Add status bar»), as the other
    entries do. The report was rebuilt from the recorded run (`npm run a11y:report`); `npm run pointers:check`,
    `npm run a11y:report -- --check`, `npm run doc:lint`, ESLint and Prettier on the register file, and the two
    accessibility files that read the register and the documents (8 passed) passed.

    One server test this pull request does not touch timed out: in
    `test/auth/identity/accountLinking.int.test.ts`, the test that `feide_login` is never stored with the launch
    waited more than 20 s during the whole server run. The file passed alone (7 passed in 4 s), and again with every
    file of `test/auth`, `test/lti` and `test/db` run together (1086 passed in 125 files; the three files of the
    privileged database failed as always). Neither the file, its test bed nor the sign-in code changed in this pull
    request. As with the LTI storage test in the entry before, the cause of the wait was not found; GitHub runs the
    file again.

    Failures this container always has: four server files that need a privileged database and the seccomp PDF
    sandbox (`DATA-010`, `DATA-007`, `MAPPE-004`), and the end-to-end file `learnerDataRights` (the same database);
    they pass on GitHub. Output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         11 checks passed; file-size passed
  $ npm run pointers:check                             every pointer points at its recorded text (after the fix above)
  $ npm run privacy:inventory-check                    22 models, 183 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (135 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            4 workflows: actions by commit, images by digest, tokens that read;
                                                       2 dev containers by digest
  $ npm run check:audit                                4 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry, see below)
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npx vitest run --project web                       942 passed (140 files)
  $ npx vitest run --project api-contract              131 passed (17 files)
  $ npx vitest run --project tools                     924 passed (119 files) (after this entry, see below)
  $ npx vitest run --project design-tokens             331 passed (8 files)
  $ npx vitest run --project hvl-h5p-theme             356 passed (34 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run factory:weekly                             exit 0: nothing needs a decision; 118 pinned tags and commits are
                                                       upstream as pinned; 4 pins not proven from this container; new
                                                       to watch: @lumieducation/h5p-server 11.0.4 is out (we pin 10.0.4)
  $ HVLI_DOCKER_SANDBOX=1 HVLI_PW_BROWSERS=… bash deploy/smoke/dockerSmoke.sh   passed in 265 s
  $ npm run a11y:report -- --run                       726 passed (31 files); recorded on c1739f0 (clean)
  $ npm run a11y:report -- --check                     exit 0 (after the run above)
  $ npm run test:e2e                                   51 passed, 1 skipped; 1 file failed: learnerDataRights (needs the
                                                       privileged database; passes on GitHub)
  $ npx vitest run --project server                    27634 passed, 35 skipped; 2 failed in 6 files: a privileged
                                                       database (four files) and the seccomp PDF sandbox, limits of
                                                       this container (DATA-010, DATA-007, MAPPE-004), and the timed-out
                                                       account-linking test above (AUTH-005), which passed when run again
  ```

  The checks that read the documents ran last, with the documents of this entry. After the output was pasted here,
  the traceability file and the spec site were regenerated, and `npm run doc:lint`, `npm run pointers:check`,
  `npm run spec:trace -- --check --done-through=S6`, `node tools/spec-site/buildSpecSite.mjs --check`,
  `npm run format:check` and `npx vitest run --project tools` were run once more and passed.

- **2026-12-05 · Step 85 (D-206, D-207; DOC-015, DOC-016, DOC-013, NFR-004, SEC-007): documents a first-time reader
  can follow, a check that keeps the build's history out of them, and a proof tool for comment-only changes** — the
  first step of row DO, approved by the owner on 2026-12-04 together with the clean-up steps 86–94.
  - **GitHub's result for the last pull request (#71, step 81):** on its last commit `e8ef0cd`, «Session gate» (CI,
    run 47386444498), the Docker check (47386444576) and CodeQL (47386437427) passed; the owner merged it as
    `9391ab4`, where CI (47393386930), the Docker check (47393386987) and CodeQL (47393386165) passed again.
  - **The need.** The README's status had grown into a 40-line build diary of step numbers, pull request numbers,
    session labels and dates, because the step routine told every step to add to it and a test held the README to
    step counts. It linked to a private page nobody outside the project can open. The hand-off index and the meeting
    brief carried the same diary text. Code comments carried the build's history too (about 24 «the owner's decision»
    phrases, 210 session labels, 110 step numbers and 360 dates when the plan was written), and many gave a decision
    number where the reason should be. The readers in mind are an HVL developer, an IT security reviewer, a Canvas
    administrator and the students who take the project on.
  - **What changed.**
    - *The six entry pages, rewritten for a first-time reader* (the README, the hand-off index, the meeting brief,
      the IT pack's index, and the server's and the web app's READMEs), and the reviewers' guide's opening and
      orientation. The README has a quick start with the exact commands, a short current status without build
      numbers, terms and abbreviations explained on first use, and a documentation map grouped by reader. The private
      link is gone. Every factual claim on the new pages was checked against the code first (see «How the work was
      done»).
    - *The writing rules:* a CLAUDE.md section «Writing for a first-time reader» (§7); `DOC-015` (documents for a
      first-time reader) and `DOC-016` (a comment gives its reason in words and carries no build history) in
      `docs/DOCUMENTATION-STANDARD.md`, so the specification has 137 requirements; `DOC-013`'s TODO example no longer
      names a session, and the leftovers check no longer accepts a session label as a TODO's reference. The step
      routine (`.claude/skills/hvl-step/SKILL.md`) no longer appends to the README: a step's history goes only to
      this file and the decision log.
    - *A twelfth document check, `build-history`* (`npm run doc:lint`): it counts the repository owner's decisions,
      requests and choices, build session labels, build step numbers, pull request numbers, dates that say when
      something was decided, written or checked, comments that hold only a decision number, and private `claude.ai`
      links, in code comments and in documents. The six entry pages must hold none. Every other file is held to its
      count on `tools/doc-lint/build-history-allowance.json` (587 files; 1,943 counts: 935 dates, 629 session labels,
      223 step numbers, 92 phrases crediting the owner and 64 pull request numbers), which may only shrink: the check
      fails on a count above it and on a count below it, and `npm run doc:history-allowance` lowers it. The
      history documents (this file, the decision log, `docs/assurance/how-it-was-built.md`, the specs' column of
      delivery sessions and the generated files) are outside it. Where words cannot tell the storage service S3 from
      the third session, an activity's owner from the repository's, or a step of the build from a step of a
      procedure, the tool's README names the limit.
    - *D-180's test reduced* (`tools/doc-lint/test/handoffFacts.test.mjs`): the README's and the brief's step counts,
      dates and decision ranges are no longer written, so their rules went; a new test refuses a step or pull request
      number on an entry page.
    - *A proof tool for the clean-up steps*, `npm run check:comment-only -- --base <commit>`: it compares each
      changed file at the base and at the last commit, from git's own objects, after removing its comments (those
      that steer a tool count as code), and fails on any other difference. It reads TypeScript and JavaScript, CSS,
      shell, Dockerfiles, YAML, Prisma schemas, SQL and `.env.example`; it fails on a changed migration, a raised
      allowance list, an added, deleted or renamed code file and a file it cannot read; it lists each changed
      document with the code that names it.
  - **How the work was done (ultracode, the owner's approval of 2026-12-04).** Each file-changing helper worked in
    its own git worktree on its own files; I merged their branches and checked the whole. The runs: a fact check of
    every claim the new pages would make, each with a skeptic (16 agents); the build of the check and the proof tool,
    tests first (8); the entry pages (8); a review panel of three newcomer readers, claim skeptics and a verified code
    review (27); the page fixes, each checked by an independent reader (28); four rounds of fixes to the two tools
    (4, 8, 4 and 4, then 4 and 4); a code and security review of the final tools diff from seven angles, each
    finding verified by a second agent (45); its fixes in two rounds, each group checked by an independent agent
    (16, then 10); and a last check of every sentence of the tool's README, D-206 and the reviewers' guide's §5.2
    line against the code (3).
  - **Tests first** (each run on the code before its change, then passing after):
    - the check's first build: its form tests 67 failed and 48 passed, and the proof's reader tests 23 failed and 2
      passed (their modules did not yet exist or did not yet read the form);
    - the panel's check fixes: 67 failed, 213 passed; the proof's fixes: its git tests 21 failed and 13 passed, its
      readers' tests 27 failed and 8 passed;
    - round D (allowance findings and the check's remaining forms): 47 of 469 failed; the SQL and `.env.example`
      readers: 29 failed, 36 passed; the owner verbs, S3 and upstream reading: 28 of 121 failed, and on its re-fix 26
      of 68; the last dates and version lines: 9 of 136;
    - the review's fixes, first round: the readers of scripts, CSS, Prisma and YAML 7 of 21 failed; the readers of
      shell, Dockerfiles, SQL and `.env.example` 9 failed; the proof's git and verdict code 11 failed; the check's new
      tests failed at the base; after each group's checker asked for more, 8 of 32, 3 of 4 and 2 (the shell and
      Dockerfile readers' fixer first reproduced each finding with a sample run); the final round: 7 failed and 24
      passed, all 5 failed, 8 failed and 2 failed;
    - `handoffFacts.test.mjs` failed on the README before the rewrite, and the check failed on the README, the
      hand-off index and the brief.
  - **Reviews.**
    - *The review panel* (27 agents): three readers new to the project (an HVL developer, an IT security reviewer, a
      bachelor student) read the new pages cold and named what they could not follow; skeptics tried to refute each
      factual claim against the code; the code review of the two tools, each finding verified. Every point was fixed
      in the pages or the tools, and the fixed pages were read again by an independent checker.
    - *Code review and security review of the final tools diff* (45 agents, seven angles): 38 findings, 36 confirmed
      by their verifiers, merged into 32. Security found one, the same as a code finding: a Dockerfile's `# syntax`
      line behind a `#!` line was read as a comment. All 32 are fixed: 27 in the code, each with a test that failed
      first, and five by stating in the tool's README and in D-206 a limit that the words of a comment cannot settle.
      Each group's fix was read by an independent checker, which also ran mutation checks on the new tests.
    - The security review also says no code that runs in the service changed: the step changes documents, tools
      under `tools/doc-lint` and their tests.
  - **Browser tests:** none new or changed, so the three-way rule does not apply. **Screenshots:** none; no page
    changes.
  - **Accessibility run (D-180):** the step is a full-gate step, so the whole suite ran: 726 passed in 31 files,
    recorded in the report on `40a69d0` with a clean tree.
  - **Documents.** D-206, written first (amends D-180 and D-160 §5.2); `DOC-015`, `DOC-016` and `DOC-013`'s example;
    CLAUDE.md §7 and its check line; the step routine; the reviewers' guide's §5.2 line for a change of comments
    only; `tools/doc-lint/README.md`; the six entry pages; the status row DO and «Planned next». D-207 with its
    exception in `tools/dependency-check/audit-exceptions.json`, the hand-off index, the meeting brief, the Lumi path
    page, row 14 of `docs/assurance/compared-with-h5p.md` and risk R-11.
  - **Check: the full gate** (D-160): a new check and a new check script are «a check itself». The long runs ran on
    the committed code in two parts (`40a69d0` and `6f7fce8`, which changed only the accessibility report), as in
    the entry before; the quick checks ran on the final commit (`b323e81`). The Docker check failed on its first run
    for lack of disk space in this container («no space left on device» while the image was built); after build
    caches were freed it passed in 202 s. The quick checks first failed twice on the final commits: ESLint read the
    helpers' leftover git worktrees under `.claude/worktrees/` as more TypeScript projects and reported parse errors
    in them (they were removed once their branches were merged; nothing in the repository changed), and
    `npm run check:audit` found a new advisory (below).

    One end-to-end test this step does not touch failed once: in `e2e/deepLinking.e2e.test.ts`, «the formative
    notice closes» found the notice still showing a second after the click. It passed twice when its file was run
    alone (2 passed each time). The cause is in the test: the picker's scripts load with `defer` at the end of the
    page (`apps/server/src/http/pages/htmlPage.ts`), while the notice is in the server's HTML, so the test can click
    the button before `deepLinkPicker.js` has attached its handler; under load the click lands first and does
    nothing. No file the test runs changed in this step. A fix (wait until the frame's document is complete before
    the click, with the three-way runs) is proposed for a later step.

    **A new advisory during the quick checks (D-207).** `npm run check:audit` failed on GHSA-w3gc-668g-rf8f, a third
    Windows-only advisory in `cross-spawn` (command injection on Windows when the command is not a plain program
    name, or when PATHEXT is passed). D-207 accepts it until 2027-01-31 on the grounds of D-178 and D-203: the
    service runs on Linux, and every caller gives a plain program name with no outside value. The fix is in 7.1.1 and
    7.1.2, which both parents already allow, so it comes with the D-163 wait. The hand-off index, the meeting brief,
    the Lumi path page, row 14 of `docs/assurance/compared-with-h5p.md` and risk R-11 now count three advisories.

    **A last check of the tool's description.** Three agents read every sentence of `tools/doc-lint/README.md`,
    D-206, the reviewers' guide's §5.2 line and the CSS reader's header against the code, with harmless sample runs
    (69 statements). They found 22 untrue or unclear, each shown by a sample: for example, the README said every
    doc-lint check skips the generated folders (two do not), that a blank line is layout everywhere outside strings
    (not after a line a backslash continues, among the lines a directive reaches, or in a Dockerfile's parser
    directives), and D-206 said «stored in S3» passes whatever is stored. Each was corrected to what the code does.
    Running the proof on that correction showed one more thing: a comment clean-up regenerates the spec site, an
    HTML file the proof has no reader for, so the run instructions now give `--allow docs/site/`.

    Failures this container always has: five server files, four that need a privileged database and one the seccomp
    PDF sandbox (`DATA-010`, `DATA-007`, `MAPPE-004`), and the end-to-end file `learnerDataRights` (the same
    database); they pass on GitHub. Output:

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0 (after the worktrees were removed, see above)
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         12 checks passed; file-size passed
  $ npm run pointers:check                             every pointer to a file and line points at its recorded text
  $ npm run privacy:inventory-check                    22 models, 183 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (137 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            4 workflows: actions by commit, images by digest, tokens that read;
                                                       2 dev containers by digest
  $ npm run check:audit                                5 high/critical advisories, all covered by reviewed exceptions
                                                       (after D-207, see above)
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry, see below)
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npx vitest run --project web                       942 passed (140 files)
  $ npx vitest run --project api-contract              131 passed (17 files)
  $ npx vitest run --project tools                     1798 passed (177 files) (after this entry, see below)
  $ npx vitest run --project design-tokens             331 passed (8 files)
  $ npx vitest run --project hvl-h5p-theme             356 passed (34 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed
  $ npm run factory:weekly                             exit 0: nothing needs a decision; 118 pinned tags and commits are
                                                       upstream as pinned; 4 pins not proven from this container; to
                                                       watch: @lumieducation/h5p-server 11.0.4 (we pin 10.0.4), H5P
                                                       Core moodle-1.28.2 (we pin 1.28.0), Scorecard v2.6.0 (we pin
                                                       v2.5.0), the three cross-spawn exceptions end in 57 days
  $ HVLI_DOCKER_SANDBOX=1 HVLI_PW_BROWSERS=… bash deploy/smoke/dockerSmoke.sh   passed in 202 s (after build caches
                                                       were freed; the first run stopped for lack of disk space)
  $ npm run a11y:report -- --run                       726 passed (31 files); recorded on 40a69d0 (clean)
  $ npm run a11y:report -- --check                     exit 0 (after the run above)
  $ npm run test:e2e                                   50 passed, 1 skipped; 1 failed in 2 files: learnerDataRights
                                                       (needs the privileged database; passes on GitHub) and the
                                                       deepLinking race above, which passed twice when run alone
  $ npx vitest run --project server                    27635 passed, 35 skipped; 1 failed in 5 files: a privileged
                                                       database (four files) and the seccomp PDF sandbox (taggedPdf),
                                                       limits of this container (DATA-010, DATA-007, MAPPE-004)
  ```

  The checks that read the documents ran last, with the documents of this entry. After the output was pasted here,
  the traceability file and the spec site were regenerated. The new lines in «Planned next» moved 71 of the papers'
  pointers into this file by eight lines, and `npm run pointers:fix` re-pointed them. Then `npm run doc:lint`,
  `npm run pointers:check`, `npm run spec:trace -- --check --done-through=S6`,
  `node tools/spec-site/buildSpecSite.mjs --check`, `npm run format:check` and `npx vitest run --project tools` were
  run once more and passed.

- **2026-12-09 · Steps 86–89 (D-206; DOC-016): the server's comments give their reasons in words** — the first
  clean-up steps of row DO, approved by the owner on 2026-12-04 with step 85; comments and wording only.
  - **GitHub's result for the last pull request (#72, step 85):** on its last commit `cb2045a`, «Session gate» (CI,
    run 47839328730) and the image check (47849341335) passed; the owner merged it as `dbbc66d`, where CodeQL
    (47892173651), the advisory check (48097085757) and the weekly facts and Scorecard (47875148279) passed.
  - **The need.** Comments in the server's code still carried the build's history (sessions, step numbers, dates of
    decisions and amendments, the owner's requests and review labels), and many gave a decision number where the
    reason should be. A first-time reader cannot follow either.
  - **What changed.** 240 files of `apps/server` in four commits, one per step: step 86 (`src/server`, `config`,
    `infra`, `h5p`), step 87 (`lti`, `auth`, `grades`, `xapi`), step 88 (`security`, `privacy`, `http`, `content`,
    `admin`, `insight`) and step 89 (`learningDesign`, `validation`, `i18n`, `jobs`, `logging`, `web`, `.env.example`,
    the database roles and schema files and the test configuration). History wording became the reason in words; a
    decision number that stood alone got its reason before it; Norwegian screen labels got an English gloss
    («Lag ny aktivitet» (Create a new activity) the same everywhere). No requirement ID was lost. The allowance list
    `tools/doc-lint/build-history-allowance.json` fell from 587 files and 1,943 counts to 410 files and 1,651 counts.
    The papers' line references into the rewrapped comments (`docs/assurance/architecture.md`, `ros-analyse.md`,
    `test-environment.md`, `threat-model.md`) point at the same text again, and the pointer record follows.
  - **How the work was done.** Helpers rewrote the comments in 15 groups of files, each in its own copy of the
    repository; an independent checker read each group's change, ran the comment-only proof on it, checked that each
    rewritten comment is still true of the code, and sent its points back for one round of repair. The last points
    were fixed by hand, and the whole was checked together here. The checkers' reads stand in for the second read;
    the security review has nothing to read, because the proof shows that no code that runs changed.
  - **The check** (D-206, the reviewers' guide §5.2 for a change proven comment-only):

  ```
  $ npm run check:comment-only -- --base dbbc66d --allow docs/site/ --allow tools/doc-lint/pointerRecord.json
                                                       ✓ comment-only: 240 source files compared, 4 documents changed
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   ✓ doc-lint: 12 checks passed.
  $ npm run check:filesize                             ✓ doc-lint: file-size passed.
  $ npm run spec:trace -- --check --done-through=S6    ✓ 137 requirements, traceability up to date.
  $ npm run pointers:check                             ✓ every pointer to a file and line points at its recorded text.
  $ npm run build                                      exit 0
  $ npx vitest run --project tools                     1784 passed, 14 skipped (177 files); the 4 files that need
                                                       the database failed while it was stopped, then passed
                                                       (14 passed) with the local services started
  $ npx vitest run --project server --exclude '**/*.int.test.ts' --exclude '**/*.browser*.test.ts'
                                                       25994 passed (395 files); main.smoke failed while the
                                                       database was stopped, then passed (4 passed) with it started
  ```

  GitHub runs everything else on the pull request.

- **2026-12-09 · Steps 90–93 (D-206; DOC-015, DOC-016): the rest of the comments and the documents give their reasons
  in words** — the last clean-up steps of row DO before the renames, approved by the owner on 2026-12-04 with step 85;
  comments and wording only.
  - **GitHub's result for the last pull request (#73, steps 86–89):** «Session gate» passed on its last commit (CI,
    run 48366442818); the owner merged it as `daaf6f3`. On `main` the end-to-end part failed once: the test
    `e2e/archiveInCanvas.e2e.test.ts` waited 45 s for «Ikkje tilgjengeleg» (not available) and timed out. The same
    code had passed on the pull request, the diff changed comments only, and the one re-run of that job passed (run
    48424724078), so it is recorded as a timing failure to watch, not fixed here.
  - **What changed.** Step 90: the web app's comments (`apps/web/src`). Step 91: the packages, `tools/`, `deploy/`,
    `.devcontainer/`, `.github/`, `content/` and `docker-compose.yml`. Step 92: the tests' comments (`apps/server/test`,
    `e2e`, `a11y`, `apps/web/test` and the packages' and tools' tests). Step 93: the documents still on the allowance
    list, among them the Evaluator Guide (but not its table of session gates), the IT pack's papers, the privacy
    papers, operations, testing, accessibility, `SECURITY.md`, `CLAUDE.md`, the glossary, the documentation standard and
    the folders' READMEs. History wording became the present and its reason; a decision number that stood alone got
    its reason in words; Norwegian screen labels got an English gloss. In `docs/assurance/human-review.md` the
    sentences on the owner's own part were removed; the paper says what the repository shows: no person has written or
    reviewed the code, and a ruleset protects `main`. The two Norwegian lines with history that the check does not
    read (`SECURITY.md` and `docs/testing/rapportere-problem.md`) say the present now. The allowance list fell from 410
    files and 1,651 counts to 57 files and 505 counts. The papers' line pointers into rewritten text were re-pointed
    (12 citations; the cited text was read each time), and the pointer record follows.
  - **What stays on the list, for the owner to decide:** the specs, `docs/reference/` and `docs/upstream/` (what HVL
    supplied and what was reported upstream, with their dates), the WCAG report's hand-written blocks,
    `content/mappe/template.nn.md`, the Evaluator Guide's table of session gates, and dates that are evidence of when
    something was checked (CLAUDE.md's «KNOWN TRAPS (verified 2026-10-16)», ROS-17, T-92 and the runbook among them).
  - **How the work was done.** Helpers rewrote the comments in ten code groups and six document groups, each in its
    own copy of the repository; an independent checker read each group's change, ran the comment-only proof on it,
    checked that each rewritten comment or sentence is still true of the code, and sent its points back for repair.
    One repair round left every code group at the proof with no history line; the 15 points the document checkers
    left were fixed by hand. The checkers' reads stand in for the second read; the security review has nothing to
    read, because the proof shows that no code that runs changed.
  - **One change beyond comments, with the owner's approval.** The test
    `apps/server/test/privacy/dpiaRecordedLearners.test.ts` pinned two sentences of the DPIA input. One (R37, «no
    statement of theirs is stored») is kept by rewording the row. The other pinned build history in R4 («kept by the
    owner on 2026-11-22»); the row now says the share rule is kept by D-138, and the test checks «kept by D-138». So
    the comment-only proof names that one test file, and the test was run here.
  - **The check** (D-206, the reviewers' guide §5.2 for a change proven comment-only):

  ```
  $ npm run check:comment-only -- --base daaf6f3 --allow docs/site/ --allow tools/doc-lint/pointerRecord.json
                                                       ✗ only apps/server/test/privacy/dpiaRecordedLearners.test.ts
                                                       line 53 (the approved test change above); every other
                                                       source file is proven comments only
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run doc:lint                                   ✓ doc-lint: 12 checks passed.
  $ npm run check:filesize                             ✓ doc-lint: file-size passed.
  $ npm run spec:trace -- --check --done-through=S6    ✓ 137 requirements, traceability up to date.
  $ npm run pointers:check                             ✓ every pointer to a file and line points at its recorded text.
  $ npm run privacy:dpia-check                         DPIA input: 13 sections, the developer key, the residuals and
                                                       the DPO's brief agree
  $ npm run build                                      exit 0
  $ npx vitest run --project tools                     1797 passed, 1 failed (177 files): the spec site's test,
                                                       because the site had not been rebuilt after the last
                                                       document edits; rebuilt, it passed (4 passed)
  $ npx vitest run --project api-contract              131 passed (17 files)
  $ npx vitest run --project design-tokens             331 passed (8 files)
  $ npx vitest run --project hvl-h5p-theme             356 passed (34 files)
  $ npx vitest run --project web                       942 passed (140 files)
  $ npx vitest run --project server --exclude '**/*.int.test.ts' --exclude '**/*.browser*.test.ts'
                                                       25996 passed, 6 skipped; 2 failed in
                                                       test/privacy/dpiaRecordedLearners.test.ts, which pins two
                                                       sentences of the DPIA input (see below); after the repair
                                                       the privacy tests passed (163 passed, 5 skipped), with
                                                       operationsClis.int failing only for the privileged
                                                       database this container lacks
  ```

  GitHub runs everything else on the pull request.
- **2026-12-10 · Step 94 (D-208; DOC-015, NFR-004): eight source files get names that say what they do** — the last
  step of row DO, in a pull request of its own with the full gate, as the plan the owner approved on 2026-12-04
  said.
  - **GitHub's result for the last pull request (#74, steps 90–93):** on its first run the end-to-end part failed
    once: `e2e/pickerCreateNew.e2e.test.ts` waited 30 s for the picker's list inside the mock Canvas's frame and
    timed out (run 48434418894). The comment-only proof had shown that no code changed, so the failure was named in
    one comment on the pull request and the job was run again once; it passed, and «Session gate», code scanning and
    the image build with its smoke test were green. The owner merged it as `5804259`. On `main` after the merge
    everything passed at the first attempt (CI, run 48484833693; Docker, run 48484833575). Two different waits
    inside the Canvas frame have now timed out once each on GitHub; finding the cause is in «Planned next».
  - **The need.** Some files had grown past their names, so a developer who searches by file name was sent to the
    wrong place: `removeDragQuestion.ts` takes seven kinds of piece and the sound recorder out of the editor's
    choices, `xapiRootTests.ts` holds production rules and reads as a test file, `Notice.tsx` shows one notice only.
  - **The list.** Ten helpers read the header and the exports of 1,143 source files against their names and
    proposed 17 renames; a second helper tried to refute each one and counted the files a rename touches. Nine were
    refuted (the name still says the file's main job, or the rename costs more than it clarifies). The owner was
    shown the eight that were left and chose all of them on 2026-12-10.
  - **What changed** (D-208 has the table): `removeDragQuestion.ts` is `excludedEditorChoices.ts`, `videoGuidance.ts`
    is `editorSemanticsHook.ts`, `pasteSourceGuard.ts` is `savedFilePathGuard.ts`, `MappeRenderer.ts` is
    `MappeService.ts`, `xapiRootTests.ts` is `xapiRootRules.ts`, `Notice.tsx` is `FormativeUseNotice.tsx` (the
    information icon other components took from it is in `infoIcon.ts`), `tools/factory/cli.mjs` is `weeklyCli.mjs`
    and `tools/doc-lint/lib/buildHistoryStorage.mjs` is `buildHistoryS3Label.mjs`. The test file named after each
    follows, with every import, the exported names that repeated the old name (`removeExcludedChoices`,
    `SavedFilePathGuard`, `MappeService`, `MappeServiceDeps`, `FormativeUseNotice`), two fields that held the
    renamed classes (`mappeService`, `savedFilePaths`), the headers and the documents that name the files. The
    workflow «Weekly facts» and `npm run factory:weekly` call the new file. No route, message, setting or stored
    value has a new name, and no test title changed.
  - **Tests first.** A rename has no new behaviour to test. The one test that pins a renamed path,
    `tools/factory/test/factoryWorkflows.test.mjs` (the workflow must call the weekly command's file), was changed
    with the rename and fails if the workflow names the old file.
  - **Reviews.** One helper made the headers and documents true of the renamed files (comments and documents only);
    two others read the result without changing anything. The first looked for leftover names and checked each
    renamed file's header against its code: five points, all acted on (two Collaborators lines that named the wrong
    caller, an ambiguous test header, one comment that still said «the web Notice», and the two fields above). The
    second read every changed line of code and found only import paths, the listed names and the moved icon, whose
    character is the same byte for byte; it found no file read by name that still holds an old path. That read
    stands in for the code review and the security review: nothing that runs changed but names. No browser test
    changed, so the three-way runs do not apply.
  - **Documents:** D-208; `apps/server/README.md`, `apps/web/README.md`, `tools/factory/README.md`,
    `tools/doc-lint/README.md`, spec 01's module list, `docs/assurance/compared-with-h5p.md` (a file name in row 4;
    what the row states is unchanged); the hand-off index (D-001…D-208); the status row and «Planned next»;
    `docs/TRACEABILITY.md`, the spec site and the WCAG report regenerated. The owner's scheduled weekly report names
    the new file as its fallback command.
  - **Check: the full gate** (D-160: the step changes a workflow and a file of a check). The long runs were made on
    `3bfcf96`; the commit after it changes `PROGRESS.md`, the recorded accessibility run and the regenerated
    documents only.

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         12 checks passed; file-size passed
  $ npm run pointers:check                             every pointer to a file and line points at its recorded text
  $ npm run privacy:inventory-check                    exit 0
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (137 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       exit 0
  $ npm run check:lockfile                             exit 0
  $ npm run check:workflows                            exit 0
  $ npm run check:audit                                exit 0
  $ npm run sbom -- --check                            exit 0
  $ npm run content:check && npm run tokens:check      exit 0
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npx vitest run --project web                       942 passed (140 files)
  $ npx vitest run --project api-contract              131 passed (17 files)
  $ npx vitest run --project tools                     1798 passed (177 files); the first run failed one test: the
                                                       hand-off index still said D-001…D-207 (corrected)
  $ npx vitest run --project design-tokens             331 passed (8 files)
  $ npx vitest run --project hvl-h5p-theme             356 passed (34 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed (6 files)
  $ npm run factory:weekly                             exit 0 (through tools/factory/weeklyCli.mjs)
  $ HVLI_DOCKER_SANDBOX=1 HVLI_PW_BROWSERS=… bash deploy/smoke/dockerSmoke.sh   passed in 262 s
  $ npm run a11y:report -- --run                       726 passed (31 files); recorded on 3bfcf96 (clean)
  $ npm run a11y:report -- --check                     exit 0 (after the run above)
  $ npm run test:e2e                                   51 passed, 1 skipped; 1 file of 35 failed: learnerDataRights
                                                       (needs the privileged database; passes on GitHub)
  $ npx vitest run --project server                    27635 passed, 35 skipped; 1 failed in 5 files: a privileged
                                                       database (four files) and the seccomp PDF sandbox (taggedPdf),
                                                       limits of this container (DATA-010, DATA-007, MAPPE-004)
  ```

- **2026-12-10 · Step 95: a review of the code written since pull request #67 and of the test suites** — asked for
  by the owner on 2026-12-03 and planned on 2026-12-10. The step read and measured; it changed nothing in the
  repository. Its findings are repaired in steps of their own (96–98 below, and a second pull request).
  - **GitHub's result for the last pull request (#78, step 94):** all ten check runs passed at the first attempt
    (CI, run 48505713310; Docker, run 48505713365), and the owner merged it as `4d142f6`. On `main` after the merge
    everything passed at the first attempt (CI, run 48516994552; Docker, run 48516994516).
  - **How.** Three runs of helpers, each finding given to a second helper whose job was to refute it, and the
    results that the repairs rest on run again by the main session.
    1. *The code of steps 78 and 80–85* (130 code files of `cb11ae1..dbbc66d`), read in four areas: the server,
       the web app, the H5P theme with the other packages, and the tools.
    2. *Do the tests notice a broken fixed rule?* For each rule of CLAUDE.md §1 the code that enforces it was
       broken in a throw-away copy of the repository, one way at a time, and the rule's tests were run: 59 breaks.
    3. *The test suites:* a script listed every fixed wait (115 in 67 files), every test skipped under a condition
       (28 files) and tests with little in them; helpers read the browser tests behind the list, a sample of 56
       files for tests that prove little, and GitHub's logs of the two Canvas-frame timeouts.
  - **Faults in the code (six, none of security or privacy):**
    1. «Ting å sjå på att» took the score of a Single Choice Set's question as H5P reports it, which follows the
       place on screen, so the list could name a question answered right and leave out one answered wrong (step 96).
    2. The help page told every teacher to use «Lag ny aktivitet», which the picker shows only where Canvas users
       are linked to Feide (step 97).
    3. The picker's note for a scenario without scoring named the editor's English labels (step 97).
    4. An activity archived or handed over in the other tab stayed chosen in the picker, and placing it was refused
       without saying why (step 97).
    5. A list update refused because the visit from Canvas had ended said «try again» (step 97).
    6. The privacy page and four other places said the «came from Canvas» marker is gone when the tab closes; a
       duplicated or restored tab keeps a copy (step 98).
  - **The fixed rules.** Guarded by a test, for every break tried: SVG refused on both ways in and the file type
    read from the content; the files address's sandbox headers; library installation for an admin only, and H5P's
    allow-all permission system refused; `H5P.DragQuestion` never offered; the H5P settings; an LTI launch never
    gives admin, with the deployment and the inactive platform checked; the ltik kept in memory and taken out of the
    address; pseudonyms, groups under five hidden and the log's redaction; the formative label (unit tests); the
    feedback prefix in H5P, the tokens' contrast and exact pins; file size and header inside `apps`, `packages` and
    `tools`; the write lock behind a save, a publish and an archive (the race tests fail without it, also with
    every processor busy). **Not guarded:**
    - an empty text passes every check, in any language in the web app and in nb and en on the server (run);
    - a raw colour, `uppercase` or `text-justify` written as a class in a web page passes the lint (read from the
      lint rules, not run);
    - the white tone of the web app's focus ring has no test (the H5P theme's has one), and no test holds the body
      line height to 1.5 (both read from the tests, not run);
    - one titled test in a file is enough for the title rule (run), and the root settings files and `deploy/*.sh`
      are outside the header and size checks.
  - **The test suites.** Three browser helpers sleep a fixed time instead of waiting for the page (the editor's
    frame, the Branching Scenario tour, a count of roster requests); the plain accessibility scans do not check
    that the page showed its content; the secret scan of installed H5P libraries and the PDF sandbox test «as root»
    run nowhere automatically; six tests assert too little or wait a short fixed time for «nothing happened».
  - **The two Canvas-frame timeouts: the cause was not found.** Both waits are for the first page inside the mock
    Canvas's frame in a fresh browser context, just after another closed; GitHub's logs show no refused request and
    no console error, so they cannot say where the launch stopped. The next move is to make those tests record more
    when the wait fails (unanswered requests, each frame's state, the server's last log lines) and run them under
    load until one fails.
  - **Not read:** 19 files of the document checker and 10 server files were read as changes only; about 20 of the
    35 end-to-end files and most accessibility scan files were not read in full; the weak-test read was a sample;
    no browser test ran in the broken-rule runs, and «teachers see aggregates only» and the web app's own feedback
    notices were not broken.
  - **One thing outside the repository:** a helper's run stopped a test before its clean-up and left one test row
    (a platform with a `https://test-dsr-…` address) in this container's test database, which made other tests
    fail; the main session looked at the row and deleted that one row.
  - **Check:** none; nothing in the repository changed. This entry is committed with steps 96–98.

- **2026-12-10 · Step 96 (D-209; PROD-019, H5P-009): «Ting å sjå på att» judges a Single Choice Set's question by
  the set's own record** — the first of three steps that repair the six faults of step 95, in one pull request
  (the plan the owner approved on 2026-12-10).
  - **The fault.** H5P's Single Choice Set shuffles a question's alternatives on screen and reports the score of
    the place on screen. What the bridge sends to the server was already corrected (D-151); the learner's own list
    under the activity read the same statements uncorrected, so it could name a question answered right and leave
    out one answered wrong.
  - **What changed.** The list's rules (`taskReviewTasks.js`, `judgedScore`) ask the correction
    (`xapiSingleChoiceSet.js`, `result`) before they read a question's score, with the instance that raised the
    statement, which the listener in `taskReview.js` now passes on. Without the set's record the statement's own
    score stands. `h5pAssets.ts` loads the correction's script with the theme's scripts in every player page,
    before the list's rules, and no longer with the bridge only, so a teacher who tries an activity sees the same
    list as a learner. The script reads and returns a value; it sends and stores nothing.
  - **Tests first.** `packages/hvl-h5p-theme/test/taskReviewSingleChoiceSet.test.ts` (a set whose right alternative
    is shown in another place than first) and `apps/server/test/h5p/taskReviewSingleChoiceSet.browser.int.test.ts`
    (a real «Kolonne» with a Single Choice Set and a pinned shuffle, one question answered wrong and one right, as
    a learner and as an author) failed on the old code: the list named the wrong question. `hvlThemeAssets.test.ts`
    (the load order) failed 7 tests before the file moved. A second helper then broke the repair eight ways, one at
    a time; a test failed for each. The learner case of the browser test passes with the file moved back, because
    the bridge loads it for learners; the author case fails.
  - **Pictures** of the list before and after (nn, 1280 and 390 px) went to the owner.

- **2026-12-10 · Step 97 (D-210; PROD-018, LTI-005, LTI-012): four texts of the help page and the Canvas picker say
  what the teacher meets** — the second step of the same pull request.
  - **The faults and what changed** (each text in nn, nb and en):
    1. *The help page* told every teacher to choose «Lag ny aktivitet» in Canvas, which the picker offers only
       where Canvas users are linked to Feide. A sentence above the four steps (`help.canvasCreateWhen`) says when
       they apply and what to do otherwise.
    2. *The picker's note for a «Forgreina scenario» without scoring* named the editor's English labels. It names
       «Ingen poeng» under «Poengval» (nb «Poengvalg»), and `noScoringEditorLabels.test.ts` reads those labels from
       the editor's own text files in `content/h5p-tekstar/`.
    3. *«Oppdater lista» after the visit from Canvas has ended* (the server answers 401 or 403) said «Prøv igjen».
       It says that the visit has ended and that the window is to be closed and opened again from Canvas, and the
       page stops asking on its own (`deepLinkRefresh.js`). «Legg inn i Canvas» said the same «Prøv igjen» after
       an ended visit; it gives the same message (`deepLink.visitEnded`, on every picker page; `deepLinkPicker.js`).
    4. *A ticked activity that was archived or handed over in the other tab* was refused with «Valet kunne ikkje
       sendast til Canvas. Prøv igjen.». The server refuses it with an error code of its own
       (`hvl:deep-link-choice-gone`), still 404 and the same answer whether the activity exists or not, with no
       title in it. The page (`deepLinkPicker.js`) names the activity by the label of its own ticked choice when
       exactly one is ticked, and gives the advice that works on that page: where one activity is chosen, «Vel
       «Oppdater lista» og vel på nytt»; where several can be ticked, «Fjern vala dine, vel «Oppdater lista» og
       vel på nytt», because an update keeps a ticked activity; where the picker has no update button, to close
       the window and open it again from Canvas.
  - **Not done, as planned:** the tick is not removed (D-201 keeps a chosen activity the list no longer holds).
    With several ticked the page cannot say which one was refused: the answer names no activity, so that it is the
    same for an archived activity, someone else's and one that does not exist.
  - **Tests first.** One per text, each failing on the old code: `apps/web/test/features/HelpCanvasCreate.test.tsx`;
    `noScoringEditorLabels.test.ts`; `deepLinkRefreshEnded.browser.test.ts`; `deepLinkChoiceGone.int.test.ts`,
    `deepLinkPickerGone.browser.test.ts` and `deepLinkPickerMessages.test.ts`. A second helper broke the repair
    fourteen ways; a test failed for each but one: the error page's own row for the new code
    (`ltiErrorPages.ts`), whose removal changes nothing a test can see because the general row gives the same
    answer. The row stays, so the page's table names every code.
  - **A correction by the main session.** The builder had changed the refusal's status from 404 to 400; D-210 says
    no status code changes, so 404 was restored in the code, three comments and the tests.
  - **Pictures** of the help section and the two picker messages (nn, 1280 and 390 px) went to the owner.

- **2026-12-10 · Step 98 (D-211; DATA-006): the privacy page and the papers say what the browser does with the
  «came from Canvas» marker** — the third step of the same pull request; texts, one comment and documents.
  - **The fault.** The privacy page (`privacy.staff5`), the header of `canvasReturnFlag.ts`, the browser-storage row
    of `docs/privacy/DPIA-INPUT.md`, the hand-off page on Canvas and D-201 said the marker is gone when the tab
    closes. A tab the browser duplicates or restores starts with a copy. The marker is one fixed value and says
    nothing about the person.
  - **What changed.** The five places say that the browser deletes the marker when the tab closes and that a
    duplicated or restored tab keeps a copy. No code changed. The plan's draft sentence also said the marker «is
    not sent to HVL Interaktiv»; that was left out, because the address the teacher arrives on carries
    `?kjelde=canvas` to the server once.
  - **Tests first.** `apps/web/test/features/privacyNoticeTabMemory.test.ts` was changed first to require the new
    wording in the three languages and in the DPIA row; 4 tests failed on the old texts.

- **2026-12-10 · Steps 96–98: the reviews, the browser tests' three runs, the documents and the check** — shared
  by the three steps above, which go in one pull request.
  - **Reviews before the push.** Six helpers: a code review of step 96, a code review of steps 97 and 98, a
    security review of everything that runs, an independent second read that got the plan and the repository and
    not the builders' conclusions, and two helpers that tried to refute each finding.
    - *Security review:* no finding. The new refusal gives the same status and the same body for an archived
      activity, someone else's and one that does not exist, and carries no title; the page writes the activity's
      name from its own label as text.
    - *Code review of step 96:* no finding.
    - *Code review of steps 97 and 98:* two findings, both confirmed. (1) Where the picker lets several be ticked,
      the advice «Vel «Oppdater lista» og vel på nytt» could not work: an update keeps a ticked activity, and
      ticking another does not untick the refused one. (2) «Legg inn i Canvas» after an ended visit still said
      «Prøv igjen»; that was so before the step, and the step had corrected only the update button.
    - *Second read:* seven points, six confirmed and one refuted (the theme's script list in its README is held by
      a test). Confirmed: the two above; the LTI-005 amendment gave the advice without its condition; D-210 said
      the answer «carries the code only»; five headers and the server README's row did not name the new tests; two
      wordings told the build's history.
    - *Corrected, tests first where code changed:* the advice follows the page (`deepLink.gone.refreshMultiple`
      where several can be ticked), with a browser test of the whole loop: refused, choices cleared, list updated,
      chosen again, placed. A placing refused with 401 or 403 says that the visit has ended; the text is
      `deepLink.visitEnded` on every picker page, read by both scripts. On the unchanged code 15 of the new and
      changed tests failed. D-210, the LTI-005 amendment, the headers and the README row were made true.
    - *Read once more* by one helper: six points, all acted on (two sentences of D-210 that were untrue of a page
      where several can be ticked or of the status the script reads, one comma splice, one test title, stale
      generated files, and the loop test now shows that an update keeps a ticked activity). It found the code
      paths, the three languages, the amendment and the fixed rules sound.
    - *A fault of the main session, caught before the push:* a formatter run from the wrong folder had padded the
      index table of `docs/DECISIONS.md` (about 1,100 lines); the file was restored to its hand formatting with
      only the step's lines changed.
  - **Browser tests three ways** (as written, every answer 1.5 s late, every processor busy; §5.1):
    - the picker's five browser files (`deepLinkPickerGone`, `deepLinkRefreshEnded`, `deepLinkRefreshTriggers`,
      `deepLinkPicker`, `deepLinkRefreshChoice`; two new, the others run the changed scripts): 25 tests passed
      each way;
    - `taskReviewSingleChoiceSet.browser.int.test.ts` (new): 2 tests passed each way;
    - five H5P browser files whose shared support changed (`taskReview`, `xapiBridge`, `xapiBridgeHidden`,
      `xapiBranchingChoices`, `coursePresentationSummary`): 16 tests passed as written and with every processor
      busy. With every answer late 15 passed and one failed: «leaving the page right after «Avslutt»» in
      `xapiBridge.browser.int.test.ts`. The test file is not changed by these steps, and the same test fails the
      same way on `main` (`4d142f6`, run twice): the delay lets a request the browser cancelled on leaving reach
      the test's recorder without a body, and the recorder reads it as a batch. Nothing in the product is wrong;
      the recorder's repair is in «Planned next» with the other timing repairs.
  - **Documents:** D-209, D-210 and D-211, with amendments under PROD-018 and PROD-019 (spec 00) and under
    LTI-005, LTI-010 and LTI-012 (spec 02), and notes at the decisions they amend; CLAUDE.md §2 (the correction is
    one of the theme's scripts, which the bridge and the list read); `packages/hvl-h5p-theme/README.md`;
    `apps/server/README.md` (the LTI-005 row); `docs/privacy/DPIA-INPUT.md` (the browser-storage row) and
    `docs/handoff/canvas-studio.md`; the hand-off index (D-001…D-211); the status table (row DO done, row RV) and
    «Planned next»; `docs/TRACEABILITY.md`, the spec site and the WCAG report regenerated. No row of
    `docs/assurance/compared-with-h5p.md` changes: what the service does about security and privacy is the same.
  - **After the first push: GitHub's code scanning** marked four lines of the new
    `deepLinkPickerGone.browser.test.ts`: its stub server sent the tokens' stylesheet and the picker's three
    scripts from disk in each request, without a rate limit. The shared picker stub
    (`test/support/pickerRefreshStub.ts`) already reads those files once and sends them from memory; the test now
    takes its routes from there (`addPickerAssets`). The six browser files that use the stub passed three ways
    (37 tests each).
  - **Check: the targeted check** (D-160: none of the three steps changes security, privacy, sign-in, the launch,
    grades, the database or a check), with the whole accessibility suite because the H5P theme is shared by every
    activity (D-180). The suite's files that open the changed views are `taskReview.a11y`, `axePickerCreate`,
    `keyboardPickerCreate`, `axeServerPages` and `keyboardJourneys`. GitHub runs the rest of the server project.

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run build                                      exit 0
  $ npm run doc:lint && npm run check:filesize         12 checks passed; file-size passed
  $ npm run pointers:check                             every pointer to a file and line points at its recorded text
  $ npm run privacy:inventory-check                    exit 0
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run content:check                              exit 0
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (137 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npx vitest run --project web                       945 passed (141 files)
  $ npx vitest run --project hvl-h5p-theme --project design-tokens --project api-contract
                                                       822 passed (60 files)
  $ npx vitest run --project tools                     1798 passed (177 files)
  In apps/server:
  $ npx vitest run test/h5p                            19580 passed (144 files); run before the review's
                                                       corrections, which change no file these tests read
  $ npx vitest run test/lti test/web test/i18n test/http/authErrors.test.ts \
      test/http/playerXapiBridge.int.test.ts test/http/signedFiles.int.test.ts
                                                       770 passed (103 files)
  $ npx vitest run --config vitest.e2e.config.ts e2e/pickerCreateNew… e2e/deepLinking… e2e/archiveInCanvas… \
      e2e/singleChoiceSetInsight… e2e/journeyPlaceInCanvas… e2e/pickerHelpLink…
                                                       9 passed (6 files)
  $ npm run a11y:report -- --run                       726 passed (31 files); recorded on 21a298f (clean)
  $ npm run a11y:report -- --check                     exit 0 (after the run above)
  ```
- **2026-12-10 · Step 99 (D-212; DOC-001, DOC-004, DOC-007, DOC-009, UD-001, UD-002, UD-004): six fixed rules get
  a check of their own, and the checker reads the settings files and `deploy/`** — the first of three steps in one
  pull request, the review's remaining repairs (row RV).
  - **GitHub's result for pull request #79** (steps 96–98): the first head `fc9ca2c` (CI run 48576247719) was
    cancelled by the next push, after code scanning had marked four lines of a test stub that read a file in each
    request. On the head `dea78d8` all ten checks passed at the first attempt (CI run 48578273896, Docker run
    48578273903, CodeQL run 48578262479). The owner merged it on 2026-12-10 as `b913057`.
  - **The need.** Step 95 broke each fixed rule of CLAUDE.md §1 in a throw-away copy and ran the rule's tests. Six
    breaks passed every check. Today's code keeps all six rules, so this step adds checks and changes nothing a
    user meets.
  - **What changed, each with a test that failed first:**
    - *An empty text in one language.* The locale check (`tools/doc-lint/checks/localeParity.mjs`) refuses a text
      that is empty or holds only characters that show nothing (white space, soft hyphens, zero-width characters),
      and an empty list or group, in every `locales` folder and in nn, nb and en. The server's own test
      (`test/i18n/translate.test.ts`) reads all three languages too; with one English text blanked it failed.
    - *A raw colour inside a Tailwind class.* The lint's colour ban also reads a colour after `[` and one beside
      `_`, on either side (`text-[#ff9e1b]`, `shadow-[0_0_#ff9e1b]`, `outline-[#004357_solid_2px]`). The cost: a
      text that looks like one, such as the anchor `#add_item`, is refused too; none exists today.
    - *Capitals and justified text as classes.* A new ban refuses `uppercase` and `text-justify` wherever the
      colour ban applies: alone, behind a variant (`md:uppercase`), marked important, and written as a property
      in any letter case and whatever follows the value (`[text-transform:UPPERCASE]`,
      `[text-align:justify!important]`); `justify-between` still passes. The sample rows are in
      `packages/design-tokens/test/styleRules.test.ts` and `tailwindClassForms.test.ts`; they failed on the old
      settings.
    - *The focus ring's white tone.* `apps/web/test/styles/focusRing.test.ts` holds every `:focus-visible` rule of
      the web app's style sheet to the three focus tokens, and the forced-colours block to the wider outline. With
      the box-shadow line removed from `globals.css` it failed. It also reads the style sheets `globals.css`
      imports from the app (`apps/web/test/styles/appStylesheets.ts` lists them) and refuses a `:focus-visible`
      rule there that takes the ring away (no shadow, no outline, an outline of no width or no colour). With
      `outline-width: 0` added to the pill button's rule in `warmLook.css` it failed and named the rule.
    - *Line height.* A test in `buildTokens.test.ts` holds the body and H5P tokens to 1.5 or more (with the body
      token set to 1.2 it failed), and `apps/web/test/styles/bodyLineHeight.test.ts` holds the web app's `body`
      rule to that token and refuses a `body`, `html`, `p` or `:root` rule under 1.5 or set to `normal`, in
      `globals.css` and in the style sheets it imports. A tighter line height set on one element by a class or an
      inline style is not read by these tests; that stays with review.
    - *Every test title.* `tools/doc-lint/checks/testReadability.mjs` reads every running title: one that starts
      with neither a requirement ID in brackets nor `upstream pin: ` is named at its own line. The title reader
      that the traceability table shares (`tools/spec-trace/testTitles.mjs`) skips a call whose modifier is not one
      of vitest's (it knows `shuffle`, `test.describe` and `test.suite` too), so a request built on a variable
      named `test` is not taken for a test (17 lines in two upload tests were). Only titles written as a string or
      a template are read; a title held in a variable is not. All titles in the repository pass.
    - *The checker's reach.* `tools/doc-lint/lib/repo.mjs` also yields the source files under `deploy/` and the
      settings files at the top named `<name>.config.<ext>`: ten more files, all with a header already.
      `eslint.config.mjs` was 267 lines; its bans moved to `tools/lint-config/restrictedSyntax.mjs` (with a
      README), and it is 191. The code owners file covers the new folder, and the test of that file requires it.
      The threat model's pointer to the ltijs ban follows the move.
- **2026-12-10 · Step 100 (D-213; NFR-004, UD-030): tests wait for the page instead of the clock, and prove what
  their title says** — no product code changes. For each repaired test the one product line it guards was broken
  on disk, the test was shown to fail, and the file was restored (`git diff` on `apps/*/src` and `packages/*/src`
  is empty).
  - **Three helpers that slept a fixed time:**
    - *The editor's frame* (`a11y/support/pages.ts`, used by ten accessibility and end-to-end files) waits until
      H5P's editor reports nothing left to load; the new-activity view, which has no form, waits until its list
      has entries, shows no placeholder and stops changing. This is a wait, not a rule: with the request counter
      ignored the scans gave the same result.
    - *The Branching Scenario tour* waits for the server's answer to the page's read of the tour flag (a GET; the
      tour's own write of the flag does not count), and the second test counts its fields only in the built
      editor. Mutations: `userDataRoutes.ts:100` (tour flags answered like the others) and `:102`
      (`data: 'false'`).
    - *«No roster is counted».* The mock Canvas keeps a list of roster requests (`canvas.nrps.requests`: the time
      it arrived, and the status once answered, so a request still open shows too), and the test asserts that none
      arrived and that no roster token was asked for. Mutation:
      `createApp.ts:144` given a counter.
  - **The plain accessibility scans** (`axeWebRoutes.a11y.test.ts`) first wait for the page's own heading and
    assert that no «could not load» alert shows and, signed in, no «for authors only» alert. Mutations: the start
    page's heading key, changed in the built app; the session answered without the author role
    (`feideLoginRoutes.ts:167`), two scans failed with «refused as not an author».
  - **Tests that asserted too little or gave «nothing happened» a short fixed time:**
    - *Lock races* (`saveRace`, `deleteRace`, `handOverRace`) wait until the second operation has been refused the
      lock (`test/support/lockWaits.ts`). Mutations: the lock removed in `PublishedSaveGate.ts:85`,
      `ContentPublisher.ts:84`, `ContentArchiver.ts:85` and `ContentHandOver.ts:54`.
    - *«Rights of use»* checks the page's content: no handler attribute, no image, the text shown as text.
      Mutation: `SubContentPolicy.ts:74`.
    - *A message from the editor page itself* (`editorGoToField`, `editorGoToFieldEarly`): a valid message sent
      afterwards moves the focus, and only that one did. Mutations: `editorPage.js:173` and `:161`.
    - *«No errors on the page»* (`realTypes`, `editorPage`, `realPatternPlay`) share one collector
      (`test/support/pageProblems.ts`) and wait until the page has had no request open for half a second, then a
      named window for late errors; `editorQuotedText` waits for the built editor. Mutation: a
      Core style file renamed in `h5pAssets.ts:49`; the test named the 404 and the failed request.
      The longer window showed one more thing in `realTypes`: a learner's page sends its results every two
      seconds, and that test's server had no route for them, so the test passed only while each page closed
      before the send. With every answer late seven of the ten types reported the unanswered send. The test now
      mounts the recording endpoint of the xAPI bridge's tests, and passes all three ways.
    - *Silent waits.* `malwareScanTurns` and `multipartUpload` fail when their wait runs out. The scan test also
      asserts how many scans ran at once: the poll alone passed with one scan at a time. Mutation:
      `FailClosedMalwareScanner.ts:91`.
    - *«Stores nothing».* `xapiLimits` reads the database after each refusal; the refused copy in
      `ContentDuplicatorSaveAsCopy` counts the copies before and after. Mutations: `xapiRoutes.ts:46` (stored
      before the envelope is read) and `ContentDuplicator.ts:155`; the second is caught by the test's existing
      assertion, so the count is a second fence.
    - *The cache's expiry* is read from Redis's own clock. Mutation: `LtiCacheManager.ts:72` without its time
      limit.
    - *Saved progress* has a second learner. Mutation: `PrismaContentUserDataStorage.ts:120` without the learner.
    - *The manual results' file names* are held to the protocol's set-ups; the protocol gives the optional ones
      the IDs FC, TB and VO-MAC. The old pattern accepted `…-NVDA.md`.
  - **The xAPI test's recorder** (`test/h5p/support/xapiBridgeEndpoint.ts`) marks a batch whose connection had
    closed before the server read it (it says it is JSON, yet no content was read), leaves it out of the count,
    and fails on any other request without content. The browser had sent such a batch whole, so the bridge sends
    its statements again and the tests count statements. Node's own «request complete» flag is true for these
    batches too and cannot tell them apart (tried: two of three late runs failed). Mutation: `xapiSending.js:63`
    with another content type; three tests failed and named the batch.
  - **Two from the earlier notes.** «The formative notice closes» (`e2e/deepLinking.e2e.test.ts`) waits until the
    picker's script has run; mutation `deepLinkPicker.js:43`. `editorBlockedSave` waits in three steps: the editor
    built, the save answered, the findings shown; mutation `editorPage.js:88`.
  - **Two tests that run on no machine automatically** say so in their headers: the secret scan of this machine's
    installed library folder, and the PDF sandbox case that needs root.
  - **Left as they are:** the twelve findings the second readers refuted in step 95, the six they could not
    settle, and three accessibility waits that are the subject of their test.
- **2026-12-10 · Step 101 (D-214; NFR-004, LTI-003, DATA-009): a failed end-to-end run keeps a record of the launch
  inside the mock Canvas's frame, and the two tests were run under load until they failed** — the third step of
  the pull request.
  - **The need.** `e2e/archiveInCanvas.e2e.test.ts` and `e2e/pickerCreateNew.e2e.test.ts` each timed out once on
    GitHub while waiting for a page inside the mock Canvas's frame (#73, #74). GitHub's logs could not say where
    the launch had stopped.
  - **The record** (`test/support/flowRecorder.ts`, `flowRequests.ts`, `flowArtifacts.ts`, `canvasFrameFacts.ts`).
    When a step of a flow fails, the test's message lists the flow's requests (every one still without an answer,
    marked, and the last 60 answered ones) and the refusals from the mock Canvas's side. The two flows in the
    mock Canvas's frame add what each frame showed as the test's browser driver read it (host and path, heading,
    first words, whether the frame counted itself as visible and focused), the browser's own list of its pages
    and frames, and which storage messages of the launch arrived. A screenshot of each open tab and the server's
    last 80 log lines go to `apps/server/var/e2e-artifacts/`; GitHub's end-to-end part keeps that folder for 14
    days when it fails. `archiveInCanvas` now runs through the same recorder as the picker test. Every line
    passes the token redaction; the tests of the recorder hold that with a made-up token.
  - **The load runs** (`archiveInCanvas` and `pickerCreateNew` together, every processor busy for up to 40 rounds,
    then every answer 1.5 s late for up to 10; stopped at the first failure):
    - *First run: busy round 2 failed.* «A first-time teacher … reopens the picker» waited 30 s for the picker's
      list after the second launch. The record: every request of that launch was answered, the mock Canvas refused
      nothing, the storage messages arrived, the server's log shows the launch finished in about 200 ms, and the
      screenshot shows the picker drawn in the frame. The driver's own record of the frame still held the address
      of the step before (`/api/lti/authorize_redirect`) and gave no answer within 1.5 s. So the server and the
      page did their part, and the test's browser driver (Playwright 1.65.1) lost track of the frame after the
      hops between the two sites. The browser's own list of pages and frames was added to the record after this
      round, so that such a failure shows at a glance: the driver's entry stands still, the browser's has moved.
    - *Second run: 40 busy rounds passed (120 tests); late round 1 failed in another place.* «A joined teacher
      makes, publishes and places a new activity» waited 20 s for the picker's list to update itself after the
      teacher came back to the Canvas tab. The record: the picker never asked for its list; every frame was
      readable and complete, and the browser's list agreed with the driver's. The cause is in the test: with
      every answer late it pressed «Lag ny aktivitet» before the picker's script had loaded. That script notes
      the press, and only then updates the list when the tab comes back. Shown by holding the script back 4 s:
      the old test failed in the same step with no list request, and the repaired test passed. The repair is in
      the test's helper (`e2e/support/pickerCreateFlow.ts`): `openPicker` hands the picker back only when its
      script has run, the same wait `e2e/deepLinking.e2e.test.ts` got in step 100. The frame facts gained
      visibility and focus, and a failed flow a picture of every tab, because this failure needed both.
    - *After the repair:* the ten late rounds passed, each with both files (3 tests; `archiveInCanvas` in 180 to
      210 s, `pickerCreateNew` in 255 to 262 s): the first inside the whole end-to-end suite's late run, the
      other nine alone, one after the other.
  - **What the two failures say.**
    - The first is not in the product and not in the mock Canvas, and it is not small: one busy round in 42 lost
      the frame in the driver. It stays for a step of its own (a newer Playwright, or a report to its makers with
      the record); «Planned next» names it. Until then such a failure on GitHub can be told from a real one by
      the record, and one re-run is the answer the step routine already gives.
    - The second showed one thing about the product, which this pull request does not change: a teacher who
      presses «Lag ny aktivitet» in the moment before the picker's script has loaded gets the new tab, but the
      list does not update itself afterwards. «Oppdater lista» (Update the list) still does. The late run of
      the whole end-to-end suite showed the same moment for «Legg inn i Canvas» (Place in Canvas): pressed
      before the script has loaded, the browser sends the form itself and the frame shows a refused page.
      «Planned next» has the two as one small candidate for the owner.
- **2026-12-11 · Steps 99–101: the reviews, the browser tests' three runs, the documents and the check** — shared
  by the three steps above, which go in one pull request with one full gate (the owner's choice; D-212 records
  it).
  - **Reviews before the push.** Five read-only helpers: three code reviews (the checks; the server tests; the
    accessibility and end-to-end tests with the record), a security review, and an independent second read of the
    documents against the code. Each finding was checked against the code before it was acted on.
    - *Security review:* no finding. It read what a failed run writes and GitHub keeps (the server's lines pass
      the production redaction and then the tests' token redaction; request lists hold paths without query
      strings; cookie names only; every launch, key and user comes from the mock Canvas), the workflow step (the
      same pinned upload action, no new permission or secret, a fixed path, a file name that cannot leave the
      folder) and the lint split (no ban weaker, none on fewer files).
    - *Code review of the checks:* seven findings. The title reader did not know vitest's `shuffle`; the casing
      ban missed a class behind a variant or marked important; the colour ban missed a colour after `_`; the
      focus-ring test read only the first rule; nothing held the web app's `body` rule to the line-height token;
      a title held in a variable is not read; an empty list or group passed the empty-text check.
    - *Code review of the server tests:* six findings. The tour test's wait could be met by the tour's own write
      of its flag; the xAPI recorder's mark for a closed connection also fitted a batch that had arrived whole;
      a wait for «no request open» is met at once on a page that went quiet earlier; the tour test counted its
      fields before the editor was built; a stray comment in the mock Canvas's types; a roster request was listed
      only once answered.
    - *Code review of the browser tests and the record:* five findings. Four plain scans could still pass on a
      page that showed only its heading and an «authors only» notice; a failure in a second tab left no picture
      of that tab; the request list was not passed through the redaction; the message keeps the last 60 answered
      requests, not all; D-214 named a test that did not hold the workflow step.
    - *Second read of the documents:* eight points: two decision entries named the wrong test, two headers named
      the wrong users of a helper, and four wordings said more than the code does.
    - *Corrected, tests first where a check or a helper changed* (the commits «act on the reviews» and «picture
      every tab»): step 99's and step 100's entries above describe the code after these corrections. New tests
      that failed first: the title reader's two, the empty list and zero-width text, the roster request listed on
      arrival, the workflow's upload step held to the end-to-end part, on failure, for 14 days.
    - *Read once more* by one helper, which got the corrections and the plan: fourteen points, all acted on (the
      commit «act on the second read»). Seven sample rows of the lint bans failed first (a colour before `_`, a
      property in another letter case or with something after its value); the empty-text check counts the soft
      hyphen and the word joiner; the focus-ring and line-height tests read the stylesheets `globals.css`
      imports; the tab test tells the two pictures apart by width; D-214, the guide, the workflow comment and two
      headers say which flows write the files and that a screenshot is not cleaned.
    - *After that read:* five test changes that the late run asked for (`realTypes` gets an endpoint for the
      learner page's results, and four end-to-end files wait for the page; all below) and the documents'
      sentences about the late run. No helper has read those; the three runs below are their check.
  - **Browser tests three ways** (as written, every answer 1.5 s late, every processor busy; §5.1). The late run
    was read test by test, because it found more than the other two.
    - *The 18 browser files of the server tests that the steps change or whose helper they change:* 98 tests
      passed as written and with every processor busy. With every answer late 56 passed and 42 failed:
      - one was a weak test. `realTypes.browser.int.test.ts` gave the learner page no endpoint for its results, so
        seven of the ten types reported an unanswered send once the answer came late; step 100's entry has the
        repair. The file then passed all three ways, with the two tests of the record
        (`flowRecorder.browser.test.ts`, `canvasFrameFacts.browser.test.ts`): 11 tests each way.
      - 41 ran out of time while H5P's editor opened (`editorGoToField` 17, `editorGoToTitle` 11,
        `editorGoToFieldEarly` 8, `branchingTour` 2, `editorPage` 1, `placeholderMarker` 1, `skeletonCreation` 1);
        a second late run with nothing else on the machine gave the same 41. Measured for each of the ten types:
        the editor fetches 170 to 354 files each time it opens, six at a time. As written the form is there in
        0.7 to 1.3 s and the editor has settled in 1.1 to 1.7 s; with every answer late the form takes 32 to 80 s
        and the editor 42 to 85 s. The tests allow 30 s for the form and 60 s to settle (45 s for the form in the
        accessibility files). With only those limits lengthened, in a run that was not committed, `branchingTour`
        and `editorPage` passed late, `editorGoToField` passed 9 of 17 and `editorGoToFieldEarly` 4 of 8; the 12
        left are each test's own 90 s limit, which that run did not lengthen, and «Gå til feltet» giving up on a
        field that H5P builds late (Column, Question Set and Interactive Book), which «Planned next» already
        names. So the late run says nothing about the tests that open the editor on a page of their own; the
        guide (§5.1) now says so, and «Planned next» has the step that would change it.
    - *The whole end-to-end suite* (35 files; four are changed by the steps, and the record's helper is used by
      more), on the commit before the four test repairs below:
      - as written: 34 files passed and one failed, the known `learnerDataRights` (the privileged database); 51
        tests passed, 1 skipped;
      - every processor busy: 33 files passed; besides the known one, `branchingInsight` failed once: its helper
        waited 45 s for the driver to report the player's frame at `/lti/play`. Neither the test nor its helper
        is changed by the steps, and it keeps no record. Alone with every processor busy it then passed five
        times of five. It is the symptom step 101 recorded, in a third test; «Planned next» has it;
      - every answer late, one file at a time: 23 files passed and 12 failed. One is the known file. The other
        eleven, read one by one:
        - *four were weak waits in the test, repaired here* (D-213; no assertion changes).
          `deepLinking`: its second test read the picker's address before the picker's script had taken the
          token out of it, and its first waited the default second for the stored choice.
          `journeyPlaceInCanvas` pressed «Legg inn i Canvas» before that script had taken over the form.
          `journeySeminarInsight` waited the default second for the list of courses. `appPlayEditor` waited
          inside the player's frame for H5P to start again after a save; the player is then behind the open
          «Rediger» tab, and the wait did not notice a player that had started, even with 150 s allowed. A
          probe listed every frame at that moment: the player was there, started, with its content. The test
          now asks the frame from outside. The four files then passed all three ways (6 tests each way).
        - *one measures time:* `journeyPhoneResume` asserts that the activity opens in under 3 s (NFR-001), which
          a run that delays every answer cannot meet.
        - *three are the editor's opening time or «Gå til feltet» on a slow network, as above:*
          `journeyVideoPattern` (the editor did not settle in 60 s), `patternToPublish` and `publishWithReason`
          (the editor said it could not open the field itself and put focus on the nearest part).
        - *two only ran out of time:* `sessionChanged` (30 s for a sign-in in a second tab while the editor
          opens in the first) and `filesOrigin` (the test's 60 s for two players, one of them Interactive
          Video). With only their limits lengthened, in a run that was not committed, both passed late.
      - *What the late run showed about the product,* which this pull request does not change: when a teacher
        presses «Legg inn i Canvas» in the moment before the picker's script has loaded, the browser posts the
        form itself. The server answers 404 with a page that may not be shown in a frame, so the teacher sees
        the browser's broken-page sign where the picker was, and has to open the picker again. The failed run's
        picture and request list show it. It is the same moment as the «Lag ny aktivitet» finding of step 101;
        «Planned next» has both as one small candidate for the owner.
    - *The 13 accessibility files that the steps change or that use the changed editor helper* (559 tests): all
      passed with every processor busy, and as written in the whole suite's recorded run below. With every
      answer late 523 passed and 36 failed:
      - 35 ran out of time on a page that frames H5P's editor or an Interactive Video. 25 waited Playwright's
        default 30 s for the network to go quiet: 13 on `/aktivitet/ny`, 8 on an Interactive Video launched in
        Canvas and 4 on its page in the portal. 10 waited 45 s for the editor's form (Course Presentation and
        Branching Scenario). The other editor tests of these files passed late, so the wait step 100 gave the
        editor's frame (H5P's own count of what is still loading) holds where the page arrives inside the
        limits.
      - one was caused by this session, not by late answers: `language`'s test of a learner purpose found the
        same content-bank entry twice. The late run before it had been stopped in the middle of a file by this
        container's two-hour limit on a background command, and a file removes its seeded rows only when it
        closes, so that file's rows stayed in the test database. With those rows taken off the list the test
        passed late. The runs after it were sized to end inside the limit.
    - *The two tests that wait inside the mock Canvas's frame* (`archiveInCanvas`, `pickerCreateNew`; step 101's
      entry has the rounds): 42 rounds with every processor busy, of which one failed in the driver, and after
      the repair of the test's helper ten rounds with every answer late, all passed.
  - **Documents:** D-212, D-213 and D-214; `docs/DOCUMENTATION-STANDARD.md` (which files the checker reads, every
    test title, a text in all three languages); `docs/EVALUATOR-GUIDE.md` §5.1 (a test waits for a condition, what
    the late run can and cannot say, where a failed run's record is); spec 03 (UD-001, UD-002 and UD-010 name the
    new checks); the manual test protocol and the results' README (IDs for the three optional set-ups);
    `tools/doc-lint/README.md`, the new `tools/lint-config/README.md` and `tools/mock-platform/README.md`;
    `.github/CODEOWNERS` (the lint bans' folder); pointers in `docs/assurance/human-review.md`,
    `threat-model.md` and `how-it-was-built.md` that follow moved lines; the hand-off index (D-001…D-214); the
    status table (row RV) and «Planned next»; `docs/TRACEABILITY.md`, the spec site and the WCAG report
    regenerated. No row of `docs/assurance/compared-with-h5p.md` changes: what the service does about security
    and privacy is the same, and no code of the server, the web app or the packages changes.
  - **Failures this container always has** (they pass on GitHub): the tests that need a privileged database
    (`test/db/auditRetentionGrant.int.test.ts`, `test/db/databaseRoles.int.test.ts`,
    `test/db/databaseRolesDeploy.int.test.ts` and `test/privacy/operationsClis.int.test.ts` in the server project,
    and `e2e/learnerDataRights.e2e.test.ts`) and the PDF sandbox's seccomp case (`taggedPdf.browser.test.ts`, one
    test). The server's tests showed these and one more: in the third of the four shards,
    `test/auth/identity/accountLinking.int.test.ts` «`feide_login` is never stored with the launch» ran out of
    its 20 s, and the file's closing step out of its 10 s. In those minutes a second web server and a browser ran
    beside the shard here (screenshots of the problem form for the owner), which the run is not sized for. The
    step does not touch the file. It then passed alone three times in about 5 s (7 tests each), and the whole
    shard passed when run again with nothing beside it (176 files, 1,367 tests). The block below counts that
    second run.
  - **Check: the full gate** (a workflow and checks themselves change), with the whole accessibility suite, and
    with two parts left to GitHub by the owner's choice on 2026-12-11, to shorten the wait:
    - *the whole end-to-end suite was not run a second time.* It ran as written on `e8f17d2` (above). After that
      commit only four end-to-end test files changed, and each passed alone three ways. GitHub runs the whole
      suite;
    - *the Docker smoke was not run here.* The steps change nothing in the image, the deploy files or the
      packages, and GitHub's Docker job runs the same smoke.

    `npm run clamd:check`, a deployment check that is not part of the gate, was also tried and cannot pass
    here: this container has no virus scanner.

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         12 checks passed; file-size passed
  $ npm run pointers:check                             every pointer to a file and line points at its recorded text
  $ npm run privacy:inventory-check                    22 models, 183 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (137 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 453 production packages compatible
  $ npm run check:lockfile                             947 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            4 workflows: actions by commit, images by digest, tokens that read;
                                                       2 dev containers by digest
  $ npm run check:audit                                5 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 443 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ npm run libraries:check                            77 library folders, no build machine's secrets in them
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npx vitest run --project web                       971 passed (143 files)
  $ npx vitest run --project api-contract              131 passed (17 files)
  $ npx vitest run --project tools                     1810 passed (177 files)
  $ npx vitest run --project design-tokens             358 passed (9 files)
  $ npx vitest run --project hvl-h5p-theme             360 passed (35 files)
  $ LIVE_TARGET=mock npm run test:live                 36 passed (6 files)
  $ npm run factory:weekly                             exit 0: nothing needs a decision; 118 pinned tags and commits are
                                                       upstream as pinned; 4 pins not proven from this container; to
                                                       watch: @lumieducation/h5p-server 11.0.10 (we pin 10.0.4), H5P
                                                       Core moodle-1.28.2 (we pin 1.28.0), Scorecard v2.6.0 (we pin
                                                       v2.5.0), 14 of 100 H5P libraries with a newer release, the
                                                       three cross-spawn exceptions end in 51 days
  $ bash deploy/smoke/dockerSmoke.sh                   not run here (the owner's choice, above); GitHub's Docker job
                                                       runs it
  $ npm run a11y:report -- --run                       726 passed (31 files); recorded on 3acdb96 (clean)
  $ npm run a11y:report -- --check                     exit 0 (after the run above)
  $ npm run test:e2e                                   on e8f17d2, before the four end-to-end repairs: 51 passed,
                                                       1 skipped; 1 file failed, learnerDataRights (needs the
                                                       privileged database; passes on GitHub). Not run again on the
                                                       last commit (the owner's choice, above): the four changed
                                                       files passed alone, 6 tests, three ways
  $ npx vitest run --project server (four shards)      27671 passed, 35 skipped; 1 failed in 5 files: a privileged
                                                       database (four files) and the seccomp PDF sandbox (taggedPdf),
                                                       limits of this container (DATA-010, DATA-007, MAPPE-004). The
                                                       third shard is counted from its second run (above)
  ```
- **2026-12-11 · Step 102 (D-215, D-216; NFR-009, SEC-007): December's updates, the monthly update as part of the
  software factory, and what a full-gate step runs here** — one step and one pull request, as the owner asked.
  - **GitHub's result for the last pull request (#80, steps 99–101):** green on its first run for the head
    `f14ec0b`: all ten checks passed (CI run 48770941957, Docker run 48770941953, CodeQL run 48770935665). The
    owner merged it on 2026-12-11 as `315c174`.
  - **The need.** Three things came together.
    - Dependabot had three proposals open (#75, #76, #77), twelve updates in all. One is a security release:
      `@fastify/busboy` 3.2.7, the library that reads file uploads, repairs a fault by which a crafted upload
      could make the server hold too much memory.
    - Steps 32, 43 and 46 took the month's updates by hand with the same commands each time, and nothing in the
      repository sorted an update by what it touches or looked at the age of the packages it brings with it.
    - Before every push of a full-gate step this container ran the whole server suite, the whole end-to-end
      suite and the Docker smoke, and GitHub then ran all of it again. The owner asked what the local runs had
      caught. Read from this log: of 16 full gates since D-160, 13 found nothing or only this container's noise,
      two found a fault the smaller run also selects, and one found a fault the smaller run would have missed.
  - **What changed.**
    - *D-216 (amends D-160):* a full-gate step runs here every quick, dependency, privacy, workflow and
      deploy-file check, the `web`, `api-contract`, `tools`, `design-tokens` and `hvl-h5p-theme` projects whole,
      the server tests of the code it changes, new browser tests three ways and the whole accessibility suite.
      The whole server suite, the whole end-to-end suite and the Docker smoke are GitHub's, except after a change
      to the shared server test support or a test configuration, or to the image or the deploy files. GitHub's
      «checks» part now also runs `npm run sbom -- --check`. This step is the first under the rule.
    - *D-215 (amends D-185), `tools/dependency-update/`:* a rule file (7 days' minimum age; the held libraries:
      Lumi's H5P server library, ltijs, H5P Core and its editor, the Ubuntu image); a sorter, `npm run deps:sort`,
      which lists the newest release of every direct pin and every pinned action that stays in its major version
      (before version 1, its minor version) and is old enough, as «Tools only», «Code that runs» or «Build steps
      and images»; and an apply command, `npm run deps:apply`, which writes exact versions, refreshes the lock
      file with npm held to releases at least 7 days old, prints the other lock-file entries with their age, the
      published files that differ and the repository's files that import the package, and runs `npm ci`, the
      package list and the dependency checks. The weekly facts gain the section «Updates waiting». The recipe for
      one monthly pull request, «Månadleg oppdatering YYYY-MM», is in `docs/ops/software-factory.md` §2 and the
      step routine; the scheduled task that follows it is made with the owner's go-ahead after the merge.
    - *December's twelve updates, taken with the new command,* each at the version Dependabot proposes:
      - code that runs: `@fastify/busboy` 3.2.7 (first); `@aws-sdk/client-s3` and `@aws-sdk/lib-storage`
        3.1184.0; `jose` 6.2.19 (the lock file keeps it in a production install, so it is not «tools only» as the
        plan said); `playwright-core` 1.65.2 (it expects the Chromium build the image holds, 1255); `next` 16.5.0;
      - tools only: `eslint` 10.16.0, `eslint-plugin-jsdoc` 65.6.3, `globals` 17.15.0, `lint-staged` 17.6.3 and
        the Next.js lint plugin 16.5.0;
      - build steps: `actions/setup-node` 7.2.0, by commit in four workflows.

      Every package the updates brought with them is at least 7 days old (the AWS pair brought 3 entries where a
      refresh without the limit chose 18; Next.js brought 49, among them the new, optional
      `@next/safe-image-optimization`, MIT, without an install script). Every package entry of the lock file
      equals the one in Dependabot's #76 and #77. `prettier` 3.10.2 is not among Dependabot's twelve; the sorter
      lists it as 7 days old on 2026-12-11, and it waits for the next monthly run, with the newer releases that
      are still too young (Next.js 16.5.1, Playwright 1.66.0 and nine others).
      Next.js: 26 pictures of the main pages (`nn`, 1280 and 390 px, the preview's built mode) before and after,
      compared pixel by pixel: all identical, so Next.js stays in this pull request.
  - **Tests first.** The tool's parts were written by helpers in separate copies of the repository, each test
    file before its code: the candidates with fixed dates, the classes, the refusals (a major version, a `0.x`
    minor version, a young or undated release, a held package, a range), the lock-file comparison, the rule file
    against `.github/dependabot.yml`, the action pins and their rewrite, and the «Updates waiting» section. The
    dated lock refresh: six tests failed before the code; without `--before` six fail again, and without the
    second try three. The corrections after the reviews: eleven tests failed first, and eleven mutation proofs
    (each check taken out in turn) each fail at least one test; the corrections after the re-read: three tests
    failed first (the two refusals' wording and the quoted and tag lines).
  - **Reviews before the push.** Four read-only helpers: a code review of the sorter and the weekly section, a
    code review of the apply command, a security review, and an independent second read of the documents
    against the code. Each finding was checked against the code before it was acted on.
    - *Found and corrected (the commit «ties an action's age to one commit»):*
      - nine tests of the sorter and the weekly section read the repository's own pins and broke when the twelve
        updates landed; they now read a small repository of fixed pins (`test/sortFixture.mjs`);
      - a `--today` later than the clock's day made a young release look old and moved the lock refresh's limit;
        both commands now refuse it;
      - the apply command did not hold a version to the registry's `latest`, which the README's rule table and
        the sorter did; it now refuses a newer one;
      - the security review's one finding: where Dependabot's pull request stands in for an action's release
        date, the evidence was about a version, while the command pins whatever commit the tag names that day.
        The command now reads that pull request's files and takes the action only at the commit Dependabot
        pins. Where GitHub's release date is read instead, a tag moved after its release is still not noticed;
        T-90 and the tool's README say so;
      - the sentence after a lock refresh without the limit claimed to know why the dated refresh failed; four
        document sentences stated the monthly run or the weekly report's notice as present fact, named the
        container images as sorted, or left out the two exceptions of D-216; the token test did not cover
        `SSH_ASKPASS`.
    - *Read once more* by one helper, which got the corrections. It found the code sound and no way to make the
      apply command take an action wrongly, and named six points, all acted on (the commit «a quoted or tag
      reference»):
      - four places said that Dependabot proposes every container image's digest. Its settings cover only the
        base images of `deploy/Dockerfile`; the workflows' service images and the Scorecard image are updated by
        hand, and the papers and `updateClass.mjs` now say so;
      - the header of `applySteps.mjs` still gave one reason for the second lock refresh; it now says «when the
        refresh with that limit fails»;
      - NFR-009's amendment stated the monthly run in the present and listed only some refusals; it now says the
        run starts once the owner says so and points to the tool's README;
      - a quoted `uses:` line and a tag after the `@` were passed over when Dependabot's lines were read. That
        was not unsafe (the one commit read must still equal the commit the tag names), but silent; such a line
        now counts, so a second reference or a tag refuses the action;
      - the refusal of a later `--today` now names UTC, the day it compares in;
      - the sorter's test repository is removed when the test process ends.
    - *Seen while acting on it:* the pinned Playwright version was named as 1.65.1 in fifteen comments (module
      headers of the PDF code and of the browser test support, the settings example, one line of the
      Dockerfile) and in six papers (`CLAUDE.md`, the evaluator guide, the architecture page, the threat model,
      the NFR-003 matrix, the Docker page). All say 1.65.2 now. `npm run check:comment-only -- --base b4aa228`
      proves the two commits of comments: 15 source files compared, no line of code differs. Left as they are:
      the upstream reports under `docs/upstream/`, which record the version a fault was seen on, the sandbox
      profile's README (it compares the bytes of two named releases) and one `WHY:` line about release 1.65.1.
  - **Browser tests.** The step adds or changes no browser test, so the three-ways rule does not apply. Because
    `playwright-core` drives every browser test and prints the mappe PDF, the server tests of the code that
    imports the twelve packages ran on the new versions: 38 files and 291 tests passed (the upload, storage, LTI
    and PDF tests, the third-party cookie canary and the record of a Canvas frame's facts). Three failed in that
    run: the known seccomp case of `taggedPdf.browser.test.ts`, and two that ran out of time with 41 files and
    Chromium at once, `mappePdf.browser.int.test.ts` and `ltijsResumedLaunch.int.test.ts`, which then passed
    alone (5 and 3 tests).
    - *The lost frame (step 101):* the two tests that wait inside the mock Canvas's frame (`archiveInCanvas`,
      `pickerCreateNew`) ran with every processor busy on Playwright 1.65.2. The fourth round failed with the
      symptom step 101 recorded: the driver did not see the picker's frame arrive, while the record shows the
      picker's page and all its scripts answered. So the update does not cure it. Eight rounds ran (seven
      passed); the 40 planned were stopped there, because the question was answered and the rounds shared the
      machine with the reviews and the checks. «Planned next» keeps the item.
  - **Documents:** D-215 and D-216; NFR-009's amendment in spec 00; `docs/ops/software-factory.md` (§2 «Monthly
    update», the status row, the guardrails); `docs/EVALUATOR-GUIDE.md` §5.2 (the two halves of the full gate,
    what «the code the step changes» is for a package update); the step routine («When a step is the monthly
    update») and `CLAUDE.md` (the commands, the tools list, two operational rules); the README (the scheduled
    work); the new `tools/dependency-update/README.md` and `tools/factory/README.md`; `.github/CODEOWNERS` (the
    new folder); row 14 of `docs/assurance/compared-with-h5p.md` and T-90 of the threat model (how the month's
    updates are taken, and what the 7-day wait does not hold); `docs/assurance/human-review.md` and
    `how-it-was-built.md` (which runs are GitHub's alone); ROS-24 and T-90 follow the lock file's 959 packages;
    the hand-off index (D-001…D-216); the six papers that name the Playwright version; the status table (row
    MU) and «Planned next»; `docs/TRACEABILITY.md`, the spec site, the package list and the WCAG report
    regenerated. No DPIA residual changes.
  - **Failures this container always has** (they pass on GitHub): one test of
    `test/learningDesign/mappe/taggedPdf.browser.test.ts` (the seccomp PDF sandbox, MAPPE-004), in the server
    tests of the code the updates touch. The four files that need a privileged database are not among the tests
    this step runs here.
  - **Check: the full gate under D-216** (workflows, checks and code that runs change), with the whole
    accessibility suite recorded. Left to GitHub's run on the pull request: the whole server suite, the whole
    end-to-end suite and the Docker smoke. Neither exception applies: the step changes no test configuration,
    and in the shared server test support, the Dockerfile and `deploy/smoke/sandboxProof.mjs` only comments
    change (the Playwright version they name; the proof above). The proof's advice to run the server's unit
    tests is met by a search of the server's tests for the changed text (none reads it) and by GitHub's run.
    The whole accessibility suite ran before the corrections of the re-read; after it only the update tool, its
    tests, comments and documents changed.

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         12 checks passed; file-size passed
  $ npm run pointers:check                             every pointer to a file and line points at its recorded text
  $ npm run privacy:inventory-check                    22 models, 183 fields, all documented
  $ npm run privacy:dpia-check                         13 sections, the developer key, the residuals and the DPO's brief agree
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (137 requirements, traceability up to date)
  $ npm run check:pins && npm run check:licences       every version pinned; 455 production packages compatible
  $ npm run check:lockfile                             959 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            4 workflows: actions by commit, images by digest, tokens that read;
                                                       2 dev containers by digest
  $ npm run check:audit                                5 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 445 npm packages, 12 H5P components, 3 images
  $ npm run content:check && npm run tokens:check      exit 0
  $ npm run libraries:check                            77 library folders, no build machine's secrets in them
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run docs:api                                   exit 0
  $ npm run check:comment-only -- --base b4aa228       on the two commits of comments: 15 source files compared, 0
                                                       documents changed, no line of code differs
  $ npx vitest run --project web --project api-contract --project tools --project design-tokens
      --project hvl-h5p-theme                          3773 passed (404 files): web 971 (143), api-contract 131 (17),
                                                       tools 1953 (200), design-tokens 358 (9), hvl-h5p-theme 360 (35)
  $ npx vitest run --project server <the tests of the code the twelve updates touch>
                                                       291 passed (38 files); 3 failed: the seccomp PDF sandbox
                                                       (taggedPdf, a limit of this container, MAPPE-004), and two that
                                                       ran out of time beside 41 files and Chromium and passed alone
                                                       (mappePdf.browser.int 5 tests, ltijsResumedLaunch.int 3 tests)
  $ LIVE_TARGET=mock npm run test:live                 36 passed (6 files)
  $ npm run factory:weekly                             exit 0: nothing needs a decision; updates waiting: prettier
                                                       3.10.1 → 3.10.2 (tools only, 7 days old); 118 pinned tags and
                                                       commits are upstream as pinned; 4 pins not proven from this
                                                       container; Dependabot's open pull requests and main's rules are
                                                       not read from this container; to watch:
                                                       @lumieducation/h5p-server 11.0.10 (we pin 10.0.4), H5P Core
                                                       moodle-1.28.2 (we pin 1.28.0), Scorecard v2.6.0 (we pin
                                                       v2.5.0), 14 of 100 H5P libraries with a newer release, the
                                                       three cross-spawn exceptions end in 51 days
  $ npm run a11y:report -- --run                       726 passed (31 files); recorded on b4aa228 (clean)
  $ npm run a11y:report -- --check                     exit 0 (after the run above)
  $ npx vitest run --project server (whole)            not run here (D-216); GitHub's four server parts run it
  $ npm run test:e2e                                   not run here (D-216); GitHub's end-to-end part runs it
  $ bash deploy/smoke/dockerSmoke.sh                   not run here (D-216); GitHub's Docker job runs it
  ```
- **2026-12-11 · Månadleg oppdatering 2026-12 (D-215; NFR-009): the scheduled run's trial takes `prettier`
  3.10.2** — the first pull request made by the monthly update run, started by the owner by hand («Run now»).
  - **GitHub's result for the last pull request (#81, step 102):** green for the head `1267ac6`: all ten checks
    passed (CI run 48806295612 with «Session gate», Docker run 48806295482, CodeQL run 48806288581). The owner
    merged it on 2026-12-11 as `41c8684`, and `main`'s own run on that merge (48816711819) passed.
  - **The need.** The owner started the monthly update run by hand, to see whether a fresh scheduled session can
    do the whole recipe. December's twelve updates were taken in #81, so the run takes what
    `npm run deps:sort` lists today.
  - **What the sorter listed** (2026-12-11):
    - *Tools only:* `prettier` 3.10.1 → 3.10.2, 7 days old. *Code that runs:* none. *Build steps and images:*
      none.
    - *Held:* Lumi's H5P server library 10.0.4 (D-003; its newest release is 11.0.10) and `ltijs` 7.0.7 (D-005).
    - *Too young (under 7 days), left for the next run:* `@aws-sdk/client-s3` and `@aws-sdk/lib-storage`
      3.1185.0 to 3.1189.0, the Next.js lint plugin and `next` 16.5.1, `@types/node` 24.19.5,
      `eslint-plugin-jsdoc` 65.7.0 to 65.8.0, `jose` 6.3.0 and 6.3.1, `lint-staged` 17.7.0, `oauth2-mock-server`
      9.4.0, `playwright-core` 1.66.0 and `typescript-eslint` 8.75.0.
    - *A new major version exists (information only, each waits for a planned step):* the Lumi virus-scanner and
      Redis-lock libraries 11.0.10, `@types/cache-manager` 5, `@types/jsdom` 30, `@types/node` 26,
      `@types/yauzl` 3.4, `cache-manager` 7, `i18next` 27, `jsdom` 31, `markdown-it` 15, `redis` 6, `stylelint`
      18 and `typescript` 7.
  - **What changed.** `npm run deps:apply -- prettier@3.10.2` wrote the exact pin in the root `package.json` and
    one entry of the lock file. Its three lists:
    - every package npm chose for the lock file is at least 7 days old;
    - no other lock-file entry changed;
    - `prettier` is not kept by a production install, so its published files are not listed. Of our files only
      one test imports it, `tools/doc-lint/test/buildHistoryAllowance.test.mjs`.

    The command refused nothing. Nothing was left out for a failing check. `prettier` is the formatter the
    developers' machines and GitHub's «checks» part run over the files; the service does not run it. The new
    version asks for no file to be formatted differently (`npm run format:check` passes on the unchanged files).
  - **Tests first:** does not apply; the step writes no code and no test.
  - **Reviews before the push.** The diff is three changed lines of the lock file and one of `package.json`. One
    read-only helper read it as a code review and as the independent second read, with this entry and the pull
    request's text against the repository. It found the change itself right (one exact pin, one lock entry from
    the registry with its checksum, the targeted check the right one) and named four points, all corrected:
    - the spec site was regenerated before the last change to this entry, so its check failed; it is
      regenerated after the last change now;
    - this entry said that `main`'s run on #81's merge was still running; it has passed;
    - the «Step 102» lines of «Planned next» still said «in its pull request» and that the owner had yet to
      choose a trial run; they now say what is so;
    - the pull request's text said that every quick check passed while the spec site's check did not.

    The helper then read the corrections once more and found nothing further.
    No security review: no code that runs changes (the skill's rule for a step of tools and documents alone).
  - **Browser tests:** the step adds or changes none, and no browser test imports `prettier`, so the three-ways
    rule does not apply. No page looks different.
  - **Documents:** this entry, the status row MU and «Planned next»; `docs/TRACEABILITY.md` is unchanged and the
    spec site is regenerated. The package list (`docs/assurance/sbom.cdx.json`) is unchanged, because it holds
    only what a production install keeps. No decision entry: nothing was decided. No row of the two papers and
    no DPIA residual changes.
  - **What this fresh session could do** (the owner asked): `gh api` read the repository's pull requests and
    check runs; the clone was in place and `npm ci` passed on Node 24.22.3; the registry was read through the
    session's proxy; the Docker service was not running and started by hand (`dockerd`), after which
    `docker compose up -d` started PostgreSQL, Redis and the S3 emulator, and the backup tests of the `tools`
    project passed against them. It could not start a browser test: the container holds Chromium build 1243,
    and Playwright 1.65.2 starts only build 1255, the one the image names. A month whose updates need browser
    tests (Playwright, Next.js) needs that build in the scheduled session first.
    Two things a fresh clone needs before the quick checks pass: `npm run db:generate --workspace apps/server`
    (without the generated database client `npm run typecheck` and `npm run docs:api` fail) and
    `npm run build`.
  - **A failure of this session's container** (it passes on GitHub): the one test of
    `tools/web-preview/test/webPreview.browser.int.test.mjs` cannot start its browser (Chromium build 1243
    here, 1255 expected, above). It does not import `prettier`.
  - **Check: the targeted check** (a tools-only update: a manifest and the lock file change, no code that runs).
    GitHub runs everything on the pull request.

  ```
  $ npm run deps:apply -- prettier@3.10.2              exit 0: the update is written and every check passed (npm ci,
                                                       the package list, pins, lock file, licences, advisories)
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0 (all matched files use Prettier code style)
  $ npm run lint:css                                   exit 0
  $ npm run doc:lint && npm run check:filesize         12 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    exit 0 (137 requirements, traceability up to date)
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npm run content:check && npm run tokens:check      exit 0
  $ npm run privacy:inventory-check                    22 models, 183 fields, all documented
  $ npm run docs:api                                   exit 0
  $ npm run check:pins && npm run check:licences       every version pinned; 455 production packages compatible
  $ npm run check:lockfile                             959 packages from the registry with sha512; 4 install scripts reviewed
  $ npm run check:workflows                            4 workflows: actions by commit, images by digest, tokens that read;
                                                       2 dev containers by digest
  $ npm run check:audit                                5 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 445 npm packages, 12 H5P components, 3 images
  $ npx vitest run --project tools                     1946 passed, 7 skipped (198 files); 1 file failed:
                                                       webPreview.browser.int cannot start Chromium here (above).
                                                       buildHistoryAllowance, the test that imports prettier, passed
  ```

- **2026-12-11 · Step 103 (D-217; NFR-009, SEC-007): the factory's two tools name each answerer once and print a
  package's own tests apart; two papers name the commit to deploy as GitHub shows it** — a tidy-up after step 102
  and the scheduled run's trial, in a pull request of its own as the owner's plan of the same day says.
  - **GitHub's result for the last pull request (#83, «Månadleg oppdatering 2026-12»):** green for the head
    `1c968e8`: all ten checks passed (CI run 48824437413 with «Session gate», Docker run 48824437455, and
    CodeQL). The owner merged it on 2026-12-11 as `d861248`, and `main`'s own runs on that merge passed (CI run
    48830153853, Docker run 48830153980). Dependabot closed its own #82.
  - **The faults.** The first real uses of the monthly health report and of `deps:apply` showed four:
    - the report's list of who owes an answer had «Owner» and «The owner» as two answerers, so the owner's
      questions were on two lines;
    - the same list had the line «with Q2 and Q17: Q38»: a pointer to two other questions read as a name, and
      «ALU and HVL's language advisers» as a group of its own beside «ALU»;
    - for a package that publishes its own tests, `deps:apply` listed those test files among «Code the service
      runs», mixed with the files a reviewer has to read;
    - among the repository's files that import a package it listed two files of its own test folder, which hold
      import lines only as sample text.

    And one paper was behind: `docs/assurance/test-environment.md` said that no commit with the newest controls
    had passed the whole gate, with a list of runs from November. The risk table's row ROS-04
    (`docs/assurance/ros-analyse.md`) asked for «the whole local gate», which a full-gate step does not run
    whole here (D-216).
  - **What changed (D-217).**
    - `tools/factory/monthlyPapers.mjs`: the «Owner» cell of the question table is split at `,` and `/`; a part
      that starts with «with» is dropped whole; what is left is split at the word «and», read word by word;
      «Owner», «The owner» and «Repository owner», in any case, are one answerer. On today's table the list has eleven answerers, the
      owner once with 16 questions, and no line for «with …».
    - `tools/dependency-update/publishedFiles.mjs` and `applyReport.mjs`: `splitPublishedFiles` also returns
      `ownTests` (a file under a `test`, `tests` or `__tests__` folder, or with `.test.` or `.spec.` in its name),
      a part of `running`, which holds exactly the files it held; the report prints three groups: «Code the
      service runs», «The package's own test files (they count as code that runs)» and «Other files». The rule
      that decides between the targeted check and the full gate is unchanged.
    - `tools/dependency-update/packageUsers.mjs`: the search leaves out `tools/dependency-update/test`.
    - `docs/assurance/test-environment.md`: the commit to build from is one on `main` on which «Session gate»
      and «Image build and app stack smoke test» have passed, with where that is seen. ROS-04's measure and its
      line in the list of measures say the same; the row's record of the earlier runs stays.
    - `docs/ops/software-factory.md`: the weekly report says whether the month's update pull request exists,
      and «Monthly update» has a point 7: what the scheduled run's machine needs (the packages, the generated
      database client, the pinned Chromium, Docker), and who sets that up.
  - **Outside the repository, the same day (the owner's «prepare it»):** the scheduled runs' cloud environment
    has a start-up script (`npm ci`, `npm run db:generate --workspace apps/server`,
    `npx playwright-core install chromium`; a failed step prints a line and the session still starts), and the
    monthly task's instructions say how a run starts Docker and that Chromium is installed again after a
    Playwright update. The script ran here three times without error; no fresh session has run it yet.
  - **Tests first.** Each new test failed on the unchanged code:
    - `tools/factory/test/monthlyAnswerers.test.mjs`: one answerer for the three spellings of the owner («The
      owner: Q2» was a line of its own); no answerer from a «with» part («with Q2 and Q17: Q1» was a line); «A and
      B» under both. A fourth, a name that only holds the letters «and», passed before as well and guards the
      split.
    - `tools/dependency-update/test/publishedFiles.test.mjs`, `applyReport.test.mjs`, `packageUsers.test.mjs`:
      the test files named apart and still running (`ownTests` was undefined); the third printed group (five and
      six lines against seven); the tool's own test folder left out (its files were listed).
    - **Mutation proofs:** the owner pattern put back, the «with» filter removed, the split at «and» removed, a
      split at the bare letters «and», and the two steps in the other order each fail a named test;
      `ownTests` emptied, the test files taken out of `running` (the rejected option; it also fails the earlier
      `[SEC-007]` test that holds `test/a.test.js` among the running files), the third group removed, and the
      folder searched again each fail a named test.
  - **Reviews before the push** (three read-only helpers; none saw another's conclusions):
    - *Code review:* one point, corrected with a test first. «and» was split only between spaces, so «HVL IT,
      and ALU» gave an answerer named «and ALU». The cell's parts are read word by word, which also keeps the
      time linear in a long cell; `[NFR-009] reads «and» after a comma, or at an end of a part, as the word and
      not as a name` failed before the change (`'and ALU: Q1'`).
    - *Security review:* no finding. A package's test files stay among the running files, so a file's name or
      folder cannot lower the check an update gets; the search leaves out one exact folder; the report still
      writes numbers and IDs only.
    - *The independent second read:* four points, all corrected: `test-environment.md` said that «Session gate»
      runs every check and every test, which is more than `ci.yml` shows (it has no load run), so it names what
      the workflow runs; D-217 and the factory tool's README gave the cell's rule in an order that, read
      literally, would make «Q17» an answerer; D-217 did not name the change to ROS-04; and point 7 of the
      factory page named one host where Docker also needs its three images. It then read the corrections once
      more: all five hold, and it found one new thing, corrected: the added test had taken
      `monthlySections.test.mjs` to 206 lines, past the 200 the file-size check allows, so the tests of who
      answers are in a file of their own, `monthlyAnswerers.test.mjs` (60 lines; the other is back at 156).
  - **Browser tests:** the step adds or changes none, and no page looks different, so the three-ways rule and
    the screenshots do not apply. **Accessibility:** no page or shared part changes, so no accessibility file ran
    and the report is unchanged.
  - **Documents:** D-217; the two tools' READMEs; `docs/assurance/test-environment.md` and
    `docs/assurance/ros-analyse.md`; `docs/ops/software-factory.md`; the hand-off index (D-001…D-217); this
    entry, the status row MU and «Planned next»; the pointer record (71 pointers re-pointed after the lines
    moved); `docs/TRACEABILITY.md` and the spec site regenerated. No row of
    `docs/assurance/compared-with-h5p.md` and no DPIA residual changes: what the service does about security and
    privacy is as before.
  - **A failure of this session's container, not the step's:** the first run of the `tools` project failed
    `tools/sbom/test/buildSbom.test.mjs` («the real npm sbom»), because the installed packages were from before
    #83 was merged (`prettier` 3.10.1 against the lock file's 3.10.2). After `npm ci` it passes.
  - **Check: the targeted check** (tools and documents only: no code of the service, no page, no workflow, no
    manifest). GitHub runs everything on the pull request.

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0 (all matched files use Prettier code style)
  $ npm run lint:css                                   exit 0
  $ npm run pointers:fix                               71 pointers re-pointed; every pointer points at its recorded text
  $ npm run doc:history-allowance                      the allowance list is at today's counts (unchanged)
  $ npm run doc:lint && npm run check:filesize         12 checks passed; file-size passed
  $ npm run spec:trace -- --check --done-through=S6    137 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npx vitest run tools/factory tools/dependency-update   39 files, 236 tests passed
  $ npx vitest run --project tools                     201 files, 1961 tests passed (after `npm ci`, above)
  ```

- **2026-12-11 · Step 104 (D-218; LTI-005, LTI-003, PROD-011, UD-013): the Canvas picker's buttons work from the
  moment they show** — the candidate seen in steps 99–101, in a pull request of its own as the owner's plan of the
  same day says.
  - **GitHub's result for the last pull request (#85, step 103):** green for the head `d38d391`: all ten checks
    passed (CI run 48844679402 with «Session gate», Docker run 48844679375, CodeQL run 48844672767). The owner
    merged it on 2026-12-11 as `b1002b9`, and `main`'s own runs on that merge passed (CI run 48862866413, Docker
    run 48862866444, and CodeQL).
  - **The fault.** The picker is the page a teacher meets in Canvas when placing an activity. Its three scripts
    were loaded with `defer`, so the browser drew the page first and ran them a moment later. On a slow network a
    quick teacher met controls that were on the screen and not yet connected:
    - «Legg inn i Canvas» (Place in Canvas) made the browser post the form itself to the picker's own address,
      which answers 404 with a page that may not be framed, so the teacher saw the browser's broken-page sign and
      had to open the picker again;
    - «Lag ny aktivitet» (Create a new activity) opened the new tab, but the list did not update itself when the
      teacher came back;
    - «Oppdater lista» (Update the list) and the «Lukk» button of the notice about formative use did nothing.
  - **A sentence of the approved plan was out of date.** The plan said that the same gap is why the end-to-end
    test of the notice's button «has failed now and then». That was true until step 100: since D-213 the
    end-to-end tests wait until the picker's address holds no ltik before they press anything, so the test no
    longer failed for this reason. The teacher's fault was real and is what the step repairs; the tests keep
    their wait, which now shows that the ltik has left the address (LTI-003).
  - **What changed (D-218).**
    - `apps/server/src/http/pages/htmlPage.ts`: a new option `headScripts`. Its files pass the same path check as
      `scripts` (one of our own static `.js` files, no `..`) and are written into `<head>` as plain
      `<script src>` tags, without `defer` or `async`. `scripts` is unchanged, and every other server page loads
      its script as before.
    - `apps/server/src/lti/pages/deepLinkPickerPage.ts`: the picker passes its scripts as `headScripts`, in the
      order `deepLinkListMerge.js`, `deepLinkRefresh.js`, `deepLinkPicker.js` (the picker's script alone where no
      «Lag ny aktivitet» box is offered). The browser draws nothing of the page before they have run.
    - `client/deepLinkPicker.js`: reads the ltik and removes it from the address before the page is drawn;
      listens on `document` for the notice's button and for the form's submit, and looks the elements up at a
      press. A submit made while the document is still being parsed is held and carried out once, when it has
      been parsed.
    - `client/deepLinkRefresh.js`: listens on `document` from the head. A press on «Lag ny aktivitet» is seen at
      once (in the capture phase, so that a press which does not bubble counts too). The list region, the status
      line and the texts are read once, when the document has been parsed; a press on «Oppdater lista» before
      that is answered then.
    - Nothing looks different and no text changes. On a slow network the picker shows a moment later than
      before, and works when it shows.
  - **Not covered, a candidate for a later step:** a script that does not arrive at all (the connection drops
    while the picker loads). The browser then draws the page without it, and «Legg inn i Canvas» gets the same
    404 as before. That is rare; a remedy would be a server answer to the browser's own form post that tells the
    teacher to open the picker again.
  - **Tests first.** Each new or changed test failed on the unchanged code:
    - `test/lti/pages/deepLinkPickerFirstMoment.browser.test.ts` (new; the scripts held back about 2 s and each
      control pressed as soon as it shows): the submit (`expected +0 to be 1`, no POST to
      `/lti/deeplink/response`), the notice's button (no PUT to `/api/me/notices/formative-use`), «Lag ny
      aktivitet» and «Oppdater lista» (no GET of `/lti/deeplink/list`), and the address (it still held
      `?ltik=…` when the first control showed);
    - `test/lti/pages/deepLinkPickerPage.test.ts`: the three scripts in the head, in order, not deferred (the
      page matched `/ defer| async/`);
    - `test/http/pages/htmlPage.test.ts`: `headScripts` in the head and `scripts` still deferred at the end of
      the body (`expected -1 to be greater than -1`); a head script from another address refused (the page was
      built where the test expects a throw).
    - **Mutation proofs:** `defer` put back on the head scripts fails all five first-moment tests; the hold of
      an early submit switched off fails the early-press test of the submit (below).
  - **Reviews before the push** (three read-only helpers; none saw another's conclusions):
    - *Code review:* one real fault and three smaller points, all corrected.
      - The fault: the picker's status line comes after the form in the page. A submit made after the button had
        shown and before the status line had arrived stopped with an error after the browser's own post had been
        cancelled: nothing was sent and the button stayed disabled. Corrected with a test first, by the hold
        described above. `test/lti/pages/deepLinkPickerEarlyPress.browser.test.ts` (new) serves the page in two
        pieces and presses between them: the submit (before the correction a time-out waiting for the error
        summary; after it, one POST with the Bearer ltik), «Oppdater lista» and «Lag ny aktivitet».
      - The first-moment test could not reach that moment (scripts held back in the head hold the whole page
        back), which is why the early-press test serves the page in two pieces; and two comments were stale.
    - *Security review:* no finding. The ltik is still read first, kept in memory and sent only as
      `Authorization: Bearer`; it leaves the address earlier than before; the head scripts pass the same path
      check, and the page's script policy is unchanged.
    - *The independent second read:* four points that mattered and six smaller ones, all corrected.
      - `test/lti/deepLinking/deepLinkCreateOffer.int.test.ts` still expected the deferred tag and would have
        failed on GitHub; it failed here first and now expects the tag in the head.
      - Three comments in the end-to-end tests (`e2e/deepLinking.e2e.test.ts`,
        `e2e/journeyPlaceInCanvas.e2e.test.ts`, `e2e/support/pickerCreateFlow.ts`) still said that an early press
        is lost; they now say what the wait shows.
      - D-218's wording about what is looked up when, the «Tests:» lists of the changed files, the shared test
        server's header and one count in the first-moment test that a real focus event could have doubled.
      - It then read the corrections once more: all seven hold, and it found three new small things, corrected:
        an over-long header line, a loose sentence in D-218 about a script that never arrives, and the
        early-press test's «sent once», which now waits until the network is quiet before it counts.
  - **Browser tests, three ways** (the two new files, eight tests): as written, with every answer 1.5 s late,
    and with all four processors busy; the check block has the three results. No picture: no page looks
    different, so the screenshot rule does not apply.
  - **Accessibility:** a full-gate step runs the whole suite (the check block has the result), and the report
    is regenerated. The four accessibility files that open the picker (`axePickerCreate`, `axeServerPages`,
    `keyboardJourneys` and `keyboardPickerCreate`) are unchanged and pass.
  - **Documents:** D-218; the headers of the changed files; the server README (the picker's folder line, the
    launch sequence and the requirement table's tests); the hand-off index (D-001…D-218); this entry, the
    status rows MU and RV and «Planned next»; the pointer record; `docs/TRACEABILITY.md`, the WCAG report and the
    spec site regenerated. No row of `docs/assurance/compared-with-h5p.md`, no line of the threat model and no
    DPIA residual changes: the rule for the ltik (in memory only, removed from the address, sent as a header) is
    as before, and row T-13 of the threat model is still true as written.
  - **Check: the full gate, in its two halves (D-216).** The scripts handle the launch token, so the step takes
    the full gate. Here: the build, the quick and dependency checks, the small test projects whole, the server
    tests of the picker and of the page builder, the new browser tests three ways, the picker's three end-to-end
    files, the mock live run and the whole accessibility suite. GitHub runs the whole server suite, the whole
    end-to-end suite and the image test on the pull request.

  ```
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0 (all matched files use Prettier code style)
  $ npm run lint:css && npm run check:filesize         exit 0
  $ npm run content:check && npm run tokens:check      exit 0
  $ npm run privacy:inventory-check                    exit 0
  $ npm run privacy:dpia-check                         exit 0
  $ npm run check:workflows                            exit 0
  $ node tools/deploy-check/checkDeployFiles.mjs       exit 0
  $ npm run check:pins && npm run check:lockfile       exit 0
  $ npm run check:licences                             exit 0
  $ NODE_USE_ENV_PROXY=1 npm run check:audit           5 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            current: 445 npm packages, 12 H5P components, 3 container images
  $ npm run docs:api                                   exit 0
  $ npx vitest run --project web --project api-contract --project design-tokens --project hvl-h5p-theme
                                                       204 files, 1820 tests passed
  $ npx vitest run apps/server/test/lti/pages apps/server/test/http/pages apps/server/test/lti/deepLinking
                                                       32 files, 224 tests passed
  $ npx vitest related --run <htmlPage.ts, deepLinkPickerPage.ts, pickerRefreshStub.ts>
                                                       200 files, 1111 tests passed
  $ npx vitest run <the two new browser test files>    2 files, 8 tests passed (as written)
  $ NODE_OPTIONS="--import <1.5 s late>" npx vitest run <the same>
                                                       2 files, 8 tests passed (every answer 1.5 s late)
  $ npx vitest run <the same>, four busy loops         2 files, 8 tests passed (every processor busy)
  $ npx vitest run --root apps/server --config vitest.e2e.config.ts e2e/deepLinking.e2e.test.ts
      e2e/pickerCreateNew.e2e.test.ts e2e/journeyPlaceInCanvas.e2e.test.ts
                                                       3 files, 5 tests passed
  $ LIVE_TARGET=mock npm run test:live                 6 files, 36 tests passed
  $ npm run test:a11y                                  31 files, 726 tests passed
  $ npm run a11y:report                                written; the report is unchanged
  $ npm run pointers:fix                               71 pointers re-pointed; every pointer points at its recorded text
  $ npm run doc:history-allowance                      the allowance list is at today's counts (unchanged)
  $ npm run doc:lint                                   12 checks passed
  $ npm run spec:trace -- --check --done-through=S6    137 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npx vitest run --project tools                     201 files, 1961 tests passed
  ```
- **2026-12-16 · Step 105 (D-219; SEC-007, NFR-009): a study of Lumi's h5p-server 11 and of the newer H5P Core
  tag; the versions stay** — documents only, in a pull request of its own, as the owner's plan of the same day
  says.
  - **GitHub's result for the last pull request (#86, step 104):** green for the head `7d51ce6`: all ten checks
    passed (CI run 48886188236 with «Session gate», Docker run 48886188407, CodeQL run 48886184382). The Docker
    run passed on its second attempt: the first stopped in its first minute, in «Install poppler-utils», because
    a package source of GitHub's runner itself (Microsoft's) answered 403 to `apt-get update`. The pull request
    changed no workflow and no image, so the failure was not its own: one comment on the pull request and one
    re-run of the failed job, as the rule says. The owner merged it on 2026-12-11 as `c85531f`, and `main`'s own
    runs on that merge passed.
  - **The need.** The weekly facts said for two weeks that a newer `h5p-server` (11.0.6, then 11.0.10) and «H5P
    Core 1.28.2» are out. Both are on the monthly update's hold list, so nothing takes them by itself, and nobody
    had read what they change. A Lumi release was also the first of D-112's three choices before 2027-03-27.
  - **How it was done.** Five readers, each with one question (the changed interfaces against our imports; the
    flaw in uploaded files and the new file check; our workarounds; Core and the editor; a trial install in a
    throw-away copy of the repository), and a sixth that tried to disprove their main claims against the same
    sources. The sources were the packages on npm, and Lumi's and H5P's repositories at their tags. The trial
    copy was a git worktree outside the repository, removed before the commit.
  - **What it found (D-219 has it in full).**
    - Version 11 does not remove CVE-2025-7062: its new check of a file's first bytes still accepts a real SVG,
      and files are still served from the application's own address. All four of our layers stay needed.
    - It does not install as it is (it needs the Redis client in version 6; we pin 4.7.1), and it would refuse
      every upload until our virus-scanner client is rewritten. The cache library and 17 H5P texts must follow.
    - With the Redis client raised in the trial: 4 type errors in 2 files, and at least 6 failing unit tests in 4
      files of 19 342. No integration, browser, end-to-end or Docker test was run.
    - It makes four of our workarounds unnecessary and ends the two `image-size` exceptions.
    - There is no H5P Core release named 1.28.2: `moodle-1.28.2` changes two PHP files and nothing a browser
      loads, and Lumi 11.0.10 is built on the core and editor commits we already pin.
  - **The owner's choice (2026-12-16):** the versions stay, and a new look after one week, on 2026-12-23. The
    study had recommended to look again on 1 February 2027. A reminder for the look is set in the session.
  - **A figure corrected on the way.** The plan and the first report to the owner said «ten releases in eight
    days». npm has seven releases of version 11 (11.0.1 to 11.0.6 and 11.0.10); the other numbers are tags in
    Lumi's repository that were not published for this package. The owner was told, and the papers hold seven.
  - **Reviews.** No code that runs changed, so there was no code review and no security review of code. An
    independent second read by three read-only helpers (the facts against the sources; what else in the
    repository had become untrue; a first-time reader's view) found 24 points, all acted on. Among them:
    - two factual slips in D-219: the escaping repair in a data-view script is in H5P's core, not its editor,
      and the editor's main branch has a commit that narrows the attributes its text field keeps on a `div`,
      which D-219 had not named (the server's own cleaning of saved text does not depend on it; noted for the
      next review of the editor pin);
    - version 11 repairs F3 for both lists; what the editor's list still lacks is two core scripts;
    - stale lines the first pass had missed: two rows of the threat model, the «before stage 2» list of the
      risk analysis, the summary of the seed-package notes, the drafts index's row of where links go, and
      three code comments that still said «unreleased» or called a Moodle tag a Core release;
    - the third Lumi draft (eight smaller gaps) read against `v11.0.10`: all eight are still there;
    - `docs/handoff/lumi-path.md`'s «Tests it needs» now names a test for each thing version 11 changes.

    Two helpers then read the corrections once more and found six smaller points, all acted on: one status line
    that brought the F3 mix-up back, «a planned step» where the estimate is two to four steps (eight places),
    two wordings of D-219 that said more than their source, and two gaps in its list of changed papers.
  - **Three code files changed, in comments only:** `apps/server/src/h5p/H5pConfigFactory.ts`,
    `apps/server/src/h5p/h5pAssets.ts` and `tools/factory/upstreamPins.mjs`. `npm run check:comment-only` proves
    it on the commit (below). The plan named documents only; a comment that says «unreleased» about a fix Lumi
    has released is a document's fault in a code file, and it is corrected with the papers.
  - **No browser test is added or changed, and no page looks different,** so the three-ways rule, the
    screenshots and the accessibility run do not apply.
  - **Documents:** D-219; spec 01 §1 (five rows of the fact table); the README (one clause) and the server
    README (one bullet); `docs/handoff/lumi-path.md` rewritten in place, the hand-off index (D-001…D-219, the
    2027-03-27 paragraph, two rows) and the meeting brief (item 6); `docs/assurance/`: row 1 of
    `compared-with-h5p.md` (what version 11 does and does not do about uploaded files), row ROS-22 and three
    lines of `ros-analyse.md`, rows T-30 and T-34 of `threat-model.md`, the Lumi row of `architecture.md`, the
    end-date proposal of `test-environment.md`; `docs/upstream/`: the release request and the 10.0.x request
    marked not to be filed and taken out of the drafts table, the three Lumi drafts' «Checked» rows, the index;
    the seed-package notes in `docs/reference/` (summary and F4); one bullet in CLAUDE.md §5; this file: row HV,
    risk R-09, «Planned next», the S6 checklist's note, and step 104's three wordings («in its pull request»
    is now «merged as #86»); the pointer record and the spec site regenerated (`docs/TRACEABILITY.md` and the
    history allowance are unchanged). No DPIA residual changes.
  - **Check: the targeted check.** Documents and the words of three comments changed: no code of the service,
    no page, no workflow, no package. Here: the quick checks, the documents' checks, the comment-only proof, the
    tests the proof names for the changed documents, and the whole `tools` test project. The local database, Redis and storage emulator had to be started first: this
    session's machine was new, and three backup tests of the `tools` project need them. Eight tests in four
    files skip themselves here, because the new machine has no built web app, no fetched content types and no
    load-test data (`webPreview.browser.int`, `previewSafety`, `bundleSecretGuard`, `loadBench`). None of them
    reads a document, and GitHub runs them.

  ```
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check               exit 0 (all matched files use Prettier code style)
  $ npm run check:filesize                             exit 0
  $ npm run pointers:fix                               73 pointers re-pointed; every pointer points at its recorded text
  $ npm run doc:history-allowance                      the allowance list is at today's counts (unchanged)
  $ npm run doc:lint                                   12 checks passed
  $ npm run spec:trace -- --check --done-through=S6    137 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npx vitest run --project tools                     201 files: 199 passed, 2 skipped; 1961 tests: 1953 passed, 8 skipped
  $ npm run check:comment-only -- --base c85531f --allow docs/site/ --allow tools/doc-lint/pointerRecord.json
                                                       comment-only: 3 source files compared, 22 documents changed
  $ npx vitest run <the four tests that name the changed documents or files: contentFixtures,
      HvlTop10ContentTypeFilter, hubCheck, H5pConfigFactory>
                                                       4 files, 138 tests passed
  $ npx vitest run --root apps/server --config vitest.a11y.config.ts a11y/accessibilityDocs.a11y.test.ts
                                                       1 file, 3 tests passed
  ```
- **2026-12-23 · Step 106 (D-220; SEC-007): four new advisories repaired by taking repaired releases, and
  `cross-spawn`'s three exceptions ended; the owner's choice to plan the h5p-server upgrade recorded** — a
  full-gate step in a pull request of its own, as the owner's plan of the same day says.
  - **GitHub's result for the last pull request (#87, step 105):** green for the head `68d3614` at the first
    attempt: all ten checks passed (CI run 49939549979 with «Session gate» and its five parts, Docker run
    49939550075, CodeQL run 49939545257). The owner merged it on 2026-12-17 as `f3d14ce`, and `main`'s own runs
    on that merge passed (CI 50010885389, Docker 50010885381, CodeQL).
  - **The look of 2026-12-23 (D-219's amendment).** Two readers and a checker read what Lumi has published since
    11.0.10: five more releases on npm, 11.0.15 the newest when it was read (11.0.20 came while the amendment was
    written, and its one source commit is described there). The flaw in uploaded files is still not
    removed, the same four things in our code break, and three points are new for the upgrade's plan: a saved
    list item that holds content and names no content type is now refused, where 10.0.4 keeps it as it is;
    three new messages have no Nynorsk or Bokmål text; and fewer stored states are put in the player page. The owner was asked again and chose **to plan the upgrade now**, with this repair first.
  - **The fault.** The daily «Advisories» run on `main` failed on 2026-12-22 (run 51050321170), and here on
    2026-12-23 `npm run check:audit` named four advisories nobody had reviewed: one in `mysql2` (through
    Prisma's command-line tool), one in `axios` (through Lumi's server library) and two in `domutils` (through
    the HTML reader that checks authors' text). No path in the service reaches any of them (D-220 says why for
    each). But every new pull request fails its «checks» part until the list is clean, the upgrade's steps
    included.
  - **What changed.** A repaired release of each package is older than seven days, so nothing is accepted as a
    risk:
    - `axios` 1.20.0 → 1.22.0 and `domutils` 4.0.2 → 4.1.1, in the lock file only (they are inside the ranges
      their parents ask for; D-203's pair of commands);
    - `mysql2` 3.24.4 → 3.26.1 by an exact `overrides` entry in the root `package.json`, because Prisma 7.10.1
      names 3.24.4 exactly; `sql-escaper` follows it (1.5.2 → 1.10.5);
    - `cross-spawn` 7.0.6 → 7.1.2, and its three exceptions deleted from
      `tools/dependency-check/audit-exceptions.json`, 39 days before they would have ended;
    - two packages are no longer needed and leave the lock file (`proxy-from-env`, `named-placeholders`): 957
      registry packages where there were 959, and 443 in a production install where there were 445.

    Every command ran with npm's age limit at 2026-12-16 and without install scripts, one package at a time, and
    the lock file's difference was read after each: nothing else moved. A second refresh, with and without the
    age limit, changes nothing. The same four changes had first been tried in a throw-away copy outside the
    repository, and the two lock files are identical.
  - **Not taken:** Prisma 8.0.1 (a new major version, one day old), `axios` 1.23.0 (one day old), `domutils`
    4.1.2 (the same code as 4.1.1, but it brings a further copy of another package).
  - **The published changes were read before they were taken (D-147).** Four readers, one per package named above (the reader of `mysql2` also read `sql-escaper`), compared the files
    npm publishes for the old and the new version. None found anything that speaks against taking it:
    no install script, no new network call, no changed publisher; the files the server loads from `axios`
    (`dist/node/axios.cjs`) and `domutils` (`dist/`) were read in full.
  - **Tests first.** The failing evidence is the advisory check itself: red with four advisories on today's
    code (kept from before the change), green after. No new test is written: the check that failed is the test.
  - **No browser test is added or changed, and no page looks different,** so the three-ways rule and the
    screenshots do not apply.
  - **Honest limits.** No test sends a real request through `axios` (the service has the H5P Hub switched off)
    and none uses `mysql2` (the service uses PostgreSQL). The tests show that everything still installs, builds,
    starts, validates the schema, migrates, and checks authors' text as before.
  - **Reviews.** Code that runs changed, so all three were held, by read-only helpers that saw repository
    files, the public registry and Lumi's public repository only.
    - *Code review:* the lock file's difference is exactly the seven entries named, every changed entry agrees
      with the registry (dependencies, engines, licence, address, checksum), nothing still asks for the two
      packages that left, and the override reaches the one place `mysql2` is installed. Four points on the
      papers and the test, all acted on: with one package left on the exception list, no case of
      `handoffFacts.test.mjs` showed any more that each exception is judged on its own, so a case with two
      made-up entries is added (shown to fail against a rule that is content when any one exception is named);
      the README's new rule now has its own section, names the 7-day wait and the two npm options, and lists the
      three overrides with the condition that removes each.
    - *Security review:* no finding in the change. Addresses and checksums equal the registry's; every release
      is older than the age limit; no install script; the same maintainers as before, and provenance where the
      old version had it; the new versions are outside all seven advisory ranges; `npm audit` for the production
      set lists `image-size` as the only high one, with its exceptions; and the three claims that nothing
      reaches the faults hold against the code (only `Parser` is used; `mysql2` is loaded only by Prisma Studio
      for a MySQL address; Lumi's client sends nothing with the Hub switched off). One point for the record:
      this entry did not say who read `sql-escaper`'s published change; it now does.
    - *Independent second read* (facts against the sources; what else had become untrue; a first-time reader's
      view): 28 points, all acted on. The ones that mattered:
      - the amendment said 10.0.4 removes a list item that holds content and names no content type. It keeps
        it, as our own test of Lumi's behaviour shows, so such an item can be stored today, and the upgrade
        must look for stored ones too;
      - version 11 puts only some stored learner states in the player page: one more thing to test;
      - only `h5p-server` is on the monthly update's hold list; the two other Lumi packages are kept from
        version 11 by the rule against major versions (D-219's first text said all three);
      - «a release most days» was more than npm shows; the count is now given;
      - the Lumi page still read as if nothing were chosen, and several pages said «until a choice is made»
        where the choice is made and the work is what remains; several other papers still said «held»;
      - the pages disagreed on the day the check starts to fail: it is the day after 2027-03-27.
    - *The corrections read once more* by two helpers: eleven further points, all acted on. Lumi published
      11.0.20 while the papers were written, so its one source commit is described in the amendment and the
      hand-off pages no longer carry a release count that ages; the override table named the wrong parent for
      `effect` (`@prisma/config`, not `prisma`); and CLAUDE.md §5 and spec 01 still said «held».
  - **Seen on the way, for the upgrade's plan:** the comment at
    `apps/server/src/h5p/semantics/SubContentPolicy.ts:103` says Lumi removes an entry with no named type, which
    holds only outside a list. No code is changed for it here; «Planned next» names it.
  - **Documents:** D-220 and the amendment under D-219; `tools/dependency-check/README.md` (a new section on
    repairing an advisory in a package that arrives through another, with the three overrides) and one paragraph
    in `tools/dependency-update/README.md`; `docs/handoff/lumi-path.md` rewritten in place (decided, not yet
    done; the chosen way and the fallback), the hand-off index (D-001…D-220; one date, not two; the overrides)
    and the meeting brief (item 6); `docs/assurance/`: row 14 of `compared-with-h5p.md` (two accepted
    advisories, not five), ROS-22, ROS-24 and three lines of `ros-analyse.md`, T-34 and T-90 of
    `threat-model.md`, the Lumi row of `architecture.md`, and the regenerated package list `sbom.cdx.json`;
    spec 01 §1 (one row); two pages in `docs/upstream/`; one bullet in CLAUDE.md §5; this file: row AR, row HV
    («merged as #87»), «Planned next», risks R-09 and R-11 and the S6 checklist's note; the pointer record and the
    spec site regenerated (`docs/TRACEABILITY.md`, the history allowance and the accessibility report are
    unchanged). No DPIA residual changes.
  - **Check: the full gate, the half that runs here (D-216).** Code the server loads changed, so the step gets
    the full gate (D-147). Here: the build, the quick and dependency checks, the five small test projects
    whole, the server tests of the code that uses the packages, the mock live test and the whole accessibility
    suite. The whole server suite, the whole end-to-end suite and the Docker smoke are GitHub's. This session's
    machine was new, so the local services were started and the H5P client files and content types fetched
    first. Two commands outside the gate were tried and cannot pass on this machine: `npm run seed:libraries`
    (the seed packages are not in the repository, and this machine has no copy) and `npm run clamd:check` (a
    deployment check that needs a running scanner). `seedLibraries.int.test.ts` passes.

  ```
  $ npm run check:audit      (before the change)       exit 1: 4 unreviewed advisories (domutils ×2, axios, mysql2)
  $ npm ci                                             exit 0
  $ npm run sbom                                       443 npm packages (5 of them our workspaces), 12 H5P components
  $ npm run check:pins                                 6 manifests, every version is pinned exactly
  $ npm run check:lockfile                             957 packages, each from registry.npmjs.org with a sha512 checksum
  $ npm run check:licences                             453 production packages, all GPL-3.0-compatible
  $ npm run check:audit                                2 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            docs/assurance/sbom.cdx.json is current
  $ npm run check:workflows                            4 workflows; actions by commit, service images by digest
  $ npm ls mysql2 --all                                prisma@7.10.1 └── mysql2@3.26.1 overridden
  $ npx prisma validate && npm run db:generate && npm run db:migrate
                                                       the schemas are valid; no pending migrations to apply
  $ npm run boot-check --workspace apps/server         H5P engine configured (h5pCoreApi 1.28)
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check && npm run lint:css
                                                       exit 0 (all matched files use Prettier code style)
  $ npm run check:filesize && npm run content:check && npm run tokens:check
                                                       exit 0
  $ npm run privacy:inventory-check && npm run privacy:dpia-check
                                                       22 models, 183 fields; the DPIA input and the DPO's brief agree
  $ node tools/deploy-check/checkDeployFiles.mjs       the deploy files are as D-110, D-134 and D-144 set them
  $ npm run pointers:fix                               every pointer points at its recorded text
  $ npm run doc:history-allowance                      the allowance list is at today's counts (unchanged)
  $ npm run doc:lint                                   12 checks passed
  $ npm run spec:trace -- --check --done-through=S6    137 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npx vitest run --project tools --project web --project api-contract --project design-tokens --project hvl-h5p-theme
                                                       405 files passed; 3782 tests passed
  $ npx vitest run <30 server test files: the text checks, the editor and Hub tests, the tests that pin Lumi's
      behaviour, the exporter and permission guard, the database-role tests, the operations CLIs>
                                                       30 files passed; 337 tests passed
  $ LIVE_TARGET=mock npm run test:live                 6 files passed; 36 tests passed
  $ npm run test:a11y                                  31 files passed; 726 tests passed (34 minutes)
  $ npm run a11y:report                                the report is unchanged
  ```

- **2026-12-23 · Step 107 (D-221; H5P-004, LTI-011, NFR-002, SEC-007): the Redis client from version 4 to
  version 6, the first step of the upgrade to Lumi's `h5p-server` 11.**
  - **GitHub's result for #88 (step 106):** all ten checks passed at the first attempt on `1b4e8a5`: «Session
    gate» with its five parts (a11y, checks, e2e, tests-1, tests-2) in CI run 51302231866, the image build and
    app-stack smoke test in Docker run 51302232233, and CodeQL with its two analyses. The owner merged it on
    2026-12-23 as `d803df3`; on `main` the CI run 51409984010 and the Docker run 51409983500 passed. The daily
    «Advisories» run on `main` last ran before the merge (red, on `f3d14ce`); the next one is the first on the
    repaired lock file.
  - **The need.** Lumi's version 11 asks for `redis` 6 (D-219's amendment), and the service pinned 4.7.1. The
    client carries the sign-in sessions, the rate limits, the jobs' leases and the locks, so it moves in a step of
    its own, before anything of H5P changes. The rule of the step: the service behaves as before.
  - **The study first** (five readers and one who tried to disprove them; both client versions run side by
    side against a Redis 7.4): one file of ours fails on version 6 (`redisClient.ts`, whose repair of version 4
    for transactions during an outage is no longer needed); every answer the code reads is the same; Lumi's
    lock 10.0.4 runs on the new client; a pin alone installs the old client beside the new one; and the new
    client's defaults differ (below).
  - **What changed.** `redis` 6.4.0, pinned in `apps/server` and, so that npm installs one copy, by an exact
    entry in the root `overrides`, to be removed when Lumi's lock is 11. `npm run check:pins` refuses a root
    override that differs from the version a manifest names for the same package. `redisClient.ts`: the repair
    deleted; the settings in one exported function (`redisClientSettings`): the offline queue off as before,
    protocol version 2, at most half a second between tries to reconnect, and an idle connection probed after
    five seconds, the last three being what version 4 did by itself. The tests' shared client
    (`test/support/apiTestbed.ts`) and `duplicateRouteBench.ts` take the same settings. Nothing else that uses
    Redis is changed.
  - **Three departures from the approved plan, with their reasons (D-221):**
    - no setting for the client's maintenance notices: with protocol version 2 the client leaves them off by
      itself (read in its code, and the greeting test passes with and without the setting);
    - a fourth setting, the keep-alive of five seconds: the first review found that version 6 waits half a
      minute where version 4 waited five seconds;
    - the tests' shared client changed (the plan said the tests' helper clients stay): with the library's
      defaults, 39 test files would have spoken another protocol version to Redis than the server does.
  - **Two differences that stay,** both recorded in D-221 and in «Planned next»: a command that cannot be sent
    within five seconds is refused (the old client let it wait); and a stop of the server while a connection
    attempt to Redis hangs waits until the process is killed, where the old client gave up when the attempt
    timed out (tried on both versions). Ending the client with version 6's `close()` was built for this and
    taken out again after the second review: it waits without end when a command is on its way as the
    connection breaks (tried), so a stop that always ends is a step of its own.
  - **Tests first.**
    - *The evidence that today's code fails on version 6:* `npm run typecheck` exit 2 with three errors on the
      two lines of the old repair (`src/infra/redisClient.ts(39,26)`, `(40,10)`, `(40,27)`), and both outage
      tests fail with `TypeError: Cannot read properties of undefined (reading 'bind')`.
    - *New, `apps/server/test/infra/redisConnection.int.test.ts` (five tests), each shown to fail without what
      it holds:* the wait between tries is capped at half a second for any number of tries and the keep-alive
      is five seconds (fails without the cap, and without the setting); during a real outage of four seconds
      the client tries at most about half a second apart (fails with the library's default: a gap of 1.8 s);
      the tests' shared client has the server's settings (fails when the testbed drops them); the client signs
      in with `AUTH` to a stand-in server that refuses `HELLO`, `CLIENT SETINFO` and a request for maintenance
      notices (fails without protocol version 2: it never connects); and it signs in to the real test Redis as
      a user whose password holds characters with a meaning in an address, with that user's rights only (the
      first test of a password; it holds no setting of ours).
    - *The pin rule:* fourteen cases in `tools/dependency-check/test/checkPins.test.mjs`; each part of the rule
      removed in turn makes one fail. By hand: with the server's pin at 6.3.1 the command
      prints the difference and exits 1.
    - *Strengthened:* the lock test of `sharedState.int.test.ts` also holds that the second node gets the lock
      when the first gives it back, not when it runs out.
    - *Unchanged and passing:* `redisOutage.int.test.ts` without the deleted repair (a command, a count of the
      xAPI limit, a transaction, a script and a ping are refused at once while Redis is away, none sent later).
    - No browser test is new or changed and no page looks different, so the three-ways rule and the
      screenshots do not apply.
  - **Reviews.** Code review, security review, a reader of the tests and two independent second readers
    (helpers, repository files only): 35 points. Then a second read of the corrections by three readers (13
    points) and a third by two (5 points). All acted on. The ones that changed something a reader would meet:
    - two more defaults differ in version 6 (the keep-alive, set; the five-second limit for a command waiting
      to be sent, kept and recorded), and `quit()` waits in one more case (recorded; see above);
    - the reconnect test passed with the cap removed, so a test of the setting itself was added; the lock test
      proved only exclusion; the password test left its user behind when sign-in failed and gave it every
      command (it has five now, and the user is removed first); the stand-in server answered `CLIENT SETINFO`,
      which an old Redis refuses;
    - the pin rule missed three ways an override can name a package (`"name@range"`, `"name": { ".": … }`, an
      entry under the workspace's own name) and, once widened, refused two setups npm accepts; its message was
      untrue for the root manifest;
    - untrue or stale text: five `@redis/*` packages move, not four; 39 test files, not 44; the SBOM's README
      and `architecture.md` still said 443 packages; risk R-09, the threat model's T-34, the meeting brief, the
      upstream page and CLAUDE.md §5 still said the upgrade was only being planned; the hand-off page did not
      say how the `redis` override is removed or raised;
    - the keep-alive was described as noticing any lost Redis within seconds; it is an idle connection that is
      given up after about fifteen seconds.
  - **Seen on the way, not the step's:** `apps/server/test/server/main.smoke.test.ts` fails here (two of four)
    because this machine's `.env` has `WEB_APP=dev`, and in that mode the server process does not end after
    «HVL Interaktiv server stopped». The same happens on the commit before this step with the old client (tried
    in a separate copy), and with `WEB_APP=off`, GitHub's setting, the file passes (4 of 4). «Planned next»
    names it with the other small candidates.
  - **Documents:** D-221; NFR-002's amendment line in spec 00 and one row of spec 01 §1;
    `tools/dependency-check/README.md` (the `redis` row of the override table, how an override is removed, how
    a newer `redis` is taken), `tools/dependency-update/README.md`, `tools/sbom/README.md` (counts) and one
    sentence in the step skill; `docs/assurance/`: the Lumi and server-package rows and the SBOM count of
    `architecture.md`, ROS-22 and ROS-24 of `ros-analyse.md`, T-34 and T-90 of `threat-model.md`, the
    regenerated `sbom.cdx.json`; `docs/handoff/lumi-path.md`, the hand-off index (D-001…D-221) and the meeting
    brief; `docs/upstream/README.md`; the server's README; CLAUDE.md §5; this file: rows AR and RC, «Planned
    next», risk R-09; the pointer record, `docs/TRACEABILITY.md` and the spec site regenerated. No row of
    `docs/assurance/compared-with-h5p.md` changes (none names the client or the deleted repair), and no DPIA
    residual changes.
  - **Check: the full gate, the half that runs here (D-216), and the whole server suite.** A major version of
    a package the server runs gets the full gate (D-147). Here: the build, the quick and dependency checks,
    the five small test projects whole, the live-contract tests against the mocks and the whole accessibility
    suite. Because the client that 39 test files share changed, the whole server suite ran here too, on the
    finished code, and not only the tests of the code that uses Redis. One of its 710 files fails on this
    machine, with and without the change (`main.smoke.test.ts`, see «Seen on the way»); it passes with GitHub's
    setting. Two files are skipped here as always (they need a running virus scanner). The whole end-to-end
    suite and the Docker smoke are GitHub's, which also runs the whole server suite again.

  ```
  $ npm run typecheck        (redis 6.4.0, the code before the change)
                                                       exit 2: three errors in src/infra/redisClient.ts
  $ npm ci                                             exit 0
  $ npm ls redis --all                                 redis@6.4.0 only (overridden; deduped under Lumi's lock)
  $ npm run sbom                                       439 npm packages (5 of them our workspaces), 12 H5P components
  $ npm run check:pins                                 6 manifests, every version is pinned exactly
  $ npm run check:lockfile                             953 packages, each from registry.npmjs.org with a sha512 checksum
  $ npm run check:licences                             449 production packages, all GPL-3.0-compatible
  $ npm run check:audit                                2 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            docs/assurance/sbom.cdx.json is current
  $ npm run check:workflows                            4 workflows; actions by commit, service images by digest
  $ npm run boot-check --workspace apps/server         H5P engine configured (h5pCoreApi 1.28)
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check && npm run lint:css
                                                       exit 0 (all matched files use Prettier code style)
  $ npm run check:filesize && npm run content:check && npm run tokens:check
                                                       exit 0
  $ npm run privacy:inventory-check && npm run privacy:dpia-check
                                                       22 models, 183 fields; the DPIA input and the DPO's brief agree
  $ node tools/deploy-check/checkDeployFiles.mjs       the deploy files are as D-110, D-134 and D-144 set them
  $ npm run docs:api                                   exit 0
  $ npm run pointers:fix                               every pointer points at its recorded text
  $ npm run doc:history-allowance                      the allowance list is at today's counts (unchanged)
  $ npm run doc:lint                                   12 checks passed
  $ npm run spec:trace -- --check --done-through=S6    137 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npx vitest run --project tools --project web --project api-contract --project design-tokens --project hvl-h5p-theme
                                                       405 files passed; 3792 tests passed
  $ npx vitest run --project server                    707 files passed, 1 failed, 2 skipped (710);
                                                       27714 tests passed, 2 failed, 6 skipped (56 minutes)
      the failed file: test/server/main.smoke.test.ts, 2 of its 4 tests
  $ npx vitest run apps/server/test/server/main.smoke.test.ts      (the commit before this step, redis 4.7.1)
                                                       the same 2 of 4 fail
  $ WEB_APP=off npx vitest run apps/server/test/server/main.smoke.test.ts
                                                       1 file passed; 4 tests passed
  $ npx vitest run apps/server/test/infra              (every processor busy)
                                                       4 files passed; 14 tests passed
  $ LIVE_TARGET=mock npm run test:live                 6 files passed; 36 tests passed
  $ npm run test:a11y                                  31 files passed; 726 tests passed (37 minutes)
  $ npm run a11y:report                                the report is unchanged
  ```

- **2026-12-24 · Step 108 (D-222; H5P-004, NFR-002, SEC-007): the lock around a library install is the
  service's own, and Lumi's lock package is removed.**
  - **GitHub's result for #89 (step 107):** all ten checks passed on `fba35fc`: «Session gate» with its five
    parts in CI run 51443292390, the image build and app-stack smoke test in Docker run 51443292577, and CodeQL
    with its two analyses. The part «tests-1» passed at its second attempt: at the first, one test of
    `tools/doc-lint/test/commentOnlyGitErrors.test.mjs` that starts `git` took 7.6 seconds against its limit of
    five, in a file the step did not touch (it takes under three seconds here). One comment on the pull request
    said so, and the failed part was run again once. The owner merged it on 2026-12-23 as `cece513`; on `main`
    the CI run 51467683457, the Docker run 51467683483 and «Push on main» 51467682690 passed. A longer limit
    for that file's tests is a candidate in «Planned next».
  - **The fault.** Lumi's engine takes a lock around every library install, from the provider it is handed.
    The service handed it Lumi's `h5p-redis-lock`. A study of that package (five readers, then three who tried
    to break the design that replaces it) found, by reading it and by running it: a caller whose wait runs out
    has its work run without the lock; a Redis command that is refused while it waits is a rejection nobody
    handles, which ends the server process; the lock is let go after ten seconds although the files are still
    being copied; a release that fails turns a finished install into a failed one; and it keeps a second
    connection, asks Redis 200 times a second and leaves a counter that never runs out. Version 11 of the
    package is the same. Only an admin's package import and the seed command reach the lock. **The owner chose
    the service's own lock on 2026-12-23**, and approved the plan with the faults written out in the decision.
  - **What changed.** `apps/server/src/h5p/storage/RedisLeaseLock.ts` is the lock provider: `SET NX PX` with a
    token that is new for each call, under `hvli:h5p:lock:`; a wait with a timer of its own, after which the
    caller is refused with Lumi's word `timeout` and the work is never started; a refused command ends the wait
    at once (D-144); a ten-second lease renewed every three seconds while the work runs; a limit for the work
    that counts from when the lock is got; a release that is waited for at most one second and never replaces
    the work's outcome. The two Lua scripts and the renewal timer are shared with the activity write lock in
    `apps/server/src/infra/LeaseRenewal.ts`; `RenewedLease.ts` keeps the confirmation before a write. The
    limit Lumi passes for an install is ten minutes (`H5pConfigFactory`), not its ten seconds.
    `@lumieducation/h5p-redis-lock` and `simple-redis-mutex` are gone from the manifests and the lock file, and
    so is the root override for `redis`: 951 packages, two fewer, none added.
  - **Measured:** the seed of the ten real packages into an empty folder on this machine's disk takes 19
    seconds for 80 library folders; Branching Scenario alone, with 70 libraries, 6.6 seconds.
  - **Tests first.** The tests written through `createH5pStorage(…).lockProvider` ran on Lumi's package before
    anything changed: `leaseLockWait.int.test.ts` 2 of 8 failed (the refused caller's work ran; the text
    `occupation-time-exceeded` as a value became an error), `leaseLockOutage.int.test.ts` 3 of 3 failed with
    105 rejections without a handler, `leaseLockInstall.int.test.ts` 2 of 2 failed (ten seconds, and an admin's
    import answered 200 while another node held the lock). On the service's lock all pass, with the unit tests
    of each command, timer and log line on a stand-in client (`redisLeaseLock.test.ts`,
    `leaseLockTimers.test.ts`), the renewal on the real Redis (`leaseLockRenewal.int.test.ts`) and Lumi's two
    errors through the engine (`leaseLockLumiWords.int.test.ts`): 7 files, 47 tests.
  - **A mutation check, twice.** Before the reviews 24 changes were made to the code one at a time and the
    tests run: 22 failed a test; two changed nothing a caller can see (stopping the renewal at the limit, which
    the renewal's own ceiling does too; and the wait limit, where Lumi's default is the same 20 seconds). After
    the reviews 21 more, for what the reviews added, and 21 of the first again on the changed tests: every one
    failed a test.
  - **Reviews.** A code review, a security review, a reader of the tests and an independent second reader who
    got the approved plan (helpers, repository files only): 31 points. Then a second read of the corrections by
    three readers (13 points) and a third by two (8 points). All acted on. The ones that changed something a
    reader would meet:
    - **a fault in the new lock:** an answer `OK` that came many seconds late was taken as the lock, although
      the lease runs from the moment Redis set the key and could be over. A lock whose answer took longer than
      three seconds is now given back unused, and the caller asks again (two new unit tests);
    - the tests could not tell a lock that was given back from one that ran out (the next caller waited longer
      than the lease), did not hold Lumi's two error words, did not see a rejection that came after a test's
      own check, and handled a dropped command's rejection in the recording client itself; several waits were
      shorter than a stall of GitHub's runner. All changed, and `leaseLockLumiWords.int.test.ts` added;
    - `sharedState.int.test.ts`' lock test explained its time bound by the old lock; the bound is removed, for
      the wait is now shorter than the lease;
    - untrue or missing text: an outage of a little over six seconds, not ten, can lose the lock; «renewed
      every third» of ten seconds was three seconds; the warning line when Redis is still away; the runbook
      said nothing about imports during an upgrade or about an install that takes minutes;
      `docs/upstream/README.md` still said one step was made, and the release request named the removed
      package;
    - **the runbook's new paragraph, twice:** its first form told an operator that importing a package again is
      safe and that the seed step repairs a half-copied library. Neither holds: each server remembers for five
      minutes which libraries are installed, and Lumi counts a library as installed once its `library.json` is
      there. The paragraph now says when a library may be half copied (also after a server is stopped during an
      install, which no log line shows), which log lines to act on, and the repair that works;
    - the test through the engine asked Lumi whether the library was installed while it was being written,
      which Lumi remembers and can act on; it now waits for the lock's keys to be gone first. The late-answer
      tests now hold the three-second threshold on both sides and that the lock is given back before it is
      asked for again;
    - the shared file is named `LeaseRenewal.ts` after the class it exports (DOC-007).
  - No browser test is new or changed and no page looks different, so the three-ways rule and the screenshots
    do not apply. The lock's tests ran also five times with six busy processes on the four processors.
  - **Documents:** D-222; spec 01 (§1's add-ons row, the file tree, H5P-004's adapter table and amendment
    line); `docs/privacy/DATA-INVENTORY.md` (one row for the lock's keys in place of the old package's two);
    `docs/ops/runbook.md` (library installs and the lock: an upgrade, an install that takes minutes, the log
    lines); `docs/assurance/`: `architecture.md` (the Lumi row, the count, and Next.js 16.5.0 where it said
    16.4.6), `ros-analyse.md` and `threat-model.md` (counts, T-34, T-54), the regenerated `sbom.cdx.json`;
    `tools/sbom/README.md`, `tools/dependency-check/README.md` and `tools/dependency-update/README.md` (no
    override names a package a manifest names), one sentence in the step skill; `docs/handoff/lumi-path.md`,
    the hand-off index (D-001…D-222, three overrides) and `docs/upstream/` (two pages); the server's README;
    CLAUDE.md §5; this file: rows RC and LL, «Planned next» (steps 109 and 110, the candidates), risk R-09;
    the pointer record, `docs/TRACEABILITY.md` and the spec site regenerated. No row of
    `docs/assurance/compared-with-h5p.md` becomes untrue or is added (none names the library lock), and no
    DPIA residual changes: the lock's keys hold a library's name and a random token.
  - **Check: the full gate, the half that runs here (D-216).** A package the server runs is replaced by code
    of the service (D-147). Here: the build, the quick and dependency checks, the five small test projects
    whole, the server tests of the lock, the storage, the installs, the activity write lock and the server's
    start, the live-contract tests against the mocks and the whole accessibility suite. The whole server
    suite, the whole end-to-end suite and the Docker smoke are GitHub's. Three files of the shared test support
    changed in their header comments only, where they list the tests that use them (`redisRelay.ts`,
    `capturedLogger.ts`, `pausePoints.ts`), so the whole server suite did not run here.

  ```
  $ npx vitest run apps/server/test/h5p/storage/leaseLock{Wait,Outage,Install}.int.test.ts   (Lumi's lock package, before the change)
                                                       3 files failed; 7 tests failed, 6 passed; 105 unhandled rejections
  $ npm install --package-lock-only --ignore-scripts   two packages removed, none added or changed
  $ npm ci                                             exit 0
  $ npm ls redis --all                                 redis@6.4.0 only, named by apps/server alone
  $ npm run sbom                                       437 npm packages (5 of them our workspaces), 12 H5P components
  $ npm run check:pins                                 6 manifests, every version is pinned exactly
  $ npm run check:lockfile                             951 packages, each from registry.npmjs.org with a sha512 checksum
  $ npm run check:licences                             447 production packages, all GPL-3.0-compatible
  $ npm run check:audit                                2 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            docs/assurance/sbom.cdx.json is current
  $ npm run check:workflows                            4 workflows; actions by commit, service images by digest
  $ npm run boot-check --workspace apps/server         H5P engine configured (h5pCoreApi 1.28)
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check && npm run lint:css
                                                       exit 0 (all matched files use Prettier code style)
  $ npm run check:filesize && npm run content:check && npm run tokens:check
                                                       exit 0
  $ npm run privacy:inventory-check && npm run privacy:dpia-check
                                                       22 models, 183 fields; the DPIA input and the DPO's brief agree
  $ node tools/deploy-check/checkDeployFiles.mjs       the deploy files are as D-110, D-134 and D-144 set them
  $ npm run docs:api                                   exit 0
  $ npm run pointers:fix                               every pointer points at its recorded text (one re-pointed by hand)
  $ npm run doc:history-allowance                      the allowance list is at today's counts
  $ npm run doc:lint                                   12 checks passed
  $ npm run spec:trace -- --check --done-through=S6    137 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npx vitest run --project tools --project web --project api-contract --project design-tokens --project hvl-h5p-theme
                                                       405 files passed; 3792 tests passed
  $ npx vitest run apps/server/test/h5p/storage        7 files passed; 47 tests passed
  $ npx vitest run apps/server/test/h5p/storage apps/server/test/h5p/sharedState.int.test.ts      (six busy processes, five times)
                                                       8 files passed; 50 tests passed, each time
  $ npx vitest run <the lock, the storage, library installs and imports, the activity write lock, the admin pages' races, the Redis client>
                                                       50 files passed; 278 tests passed
  $ WEB_APP=off npx vitest run apps/server/test/server 12 files passed; 51 tests passed
  $ LIVE_TARGET=mock npm run test:live                 6 files passed; 36 tests passed
  $ npm run test:a11y                                  31 files passed; 726 tests passed (30 minutes)
  $ npm run a11y:report                                the report is unchanged
  ```

- **2026-12-24 · Step 109 (D-223; SEC-008, H5P-002, SEC-006): a piece that names no content type is emptied
  by the cleaning, and the virus-scan client answers under both names Lumi's two versions ask by.**
  - **GitHub's result for #90 (step 108):** all ten checks passed on `d73298c`: «Session gate» with its five
    parts in CI run 51580266379, the image build and app-stack smoke test in Docker run 51580266345, and CodeQL
    with its two analyses. The owner merged it on 2026-12-24 as `8971129`. On `main` the Docker run
    51596743334 and «Push on main» 51596742819 passed; the CI run 51596743418 failed at its first attempt in
    the part «tests-1», in one test of `apps/web/test/features/AdminFocus.test.tsx` («on the last page «Neste
    side» is gone, and the focus is on the table's caption»: the wait ran out with the focus on the page's
    body). The same tree had passed on the pull request, and the test passes 25 times of 25 here. The failed
    part was run again once and passed, with the whole run. The cause, by reading, and the repair are a
    candidate in «Planned next».
  - **The fault and the need.** The owner chose on 2026-12-24 to take the upgrade to Lumi's version 11 in two
    steps: this one on the version in use, and the two Lumi packages when the release to take is seven days
    old. The study for the packages (nine readers, a throw-away copy of the repository on 11.0.23, three who
    tried to break the design) found two things to do now. *One:* the cleaning of an activity's content walks
    into each piece that names its content type; a piece that names none was passed over, so its text was not
    cleaned and its files were not checked, on a save, when the editor opens the activity, on an upload and
    when it is played. H5P's editor writes no such piece with content, so it comes only from a package made by
    hand or from an old row; but where a field offers one type only (a chapter of an Interactive Book), the
    editor shows what such a piece holds. Version 11 also refuses to save an activity with such a piece in a
    list. *Two:* version 11 asks the virus-scan client by another name than 10.0.4 does, so every upload would
    be refused after the upgrade.
  - **What changed.** `apps/server/src/h5p/semantics/unreadablePiece.ts` gives the fixes for a piece whose
    `library` cannot be read as a name with a version, and `semanticsConformance.ts` makes them with its own:
    an item of a list stays in its place with empty `params` and `metadata` and without an unusable `library`
    key or any key a piece may not have; a piece under a key of an object is removed whole. It runs wherever
    the fitting runs: on a save before Lumi's enforcer, in the editor's form (an opened activity, an uploaded
    package) and in what the player is handed; the stored row changes only at its next save. The walker reads
    the name once (`readableLibraryName`, shared by the walk and the fix) and no longer refuses a piece
    without a readable name for its `params`. What a save refuses is unchanged: a `library` value that is set
    and is no name its field offers (403), a named piece inside a nameless one (403), an unsafe file path
    (400). `strictVerdicts` in `security/malware/clamdClient.ts` returns its one strict function as
    `isInfected` and as `scanFile`, and Lumi's scanner is told that it may not scan bytes in memory through
    the client. No package changes.
  - **Tests first.** Five helpers wrote the tests from the decision, each in its own files; run on the code
    as it was, eight of the nine files fail and the ninth cannot load (66 of 89 tests). They also compared the
    decision with the code and found six places where the two disagreed. Two were faults in the first form of
    the change and are repaired: a piece with a `library` key that cannot be read and `params` that are no
    object was refused with 400 on open and play instead of emptied, and an emptied list item kept the keys
    its field's `extraAttributes` allow. The others corrected the decision's text (below).
  - **On version 11.** The same tests and the service's other scanner tests ran in the throw-away copy on
    11.0.23, which also has drafts of step 110's cache and text changes, since version 11 does not start
    without them: 180 pass, and one fails as it should, the case that pins that Lumi 10.0.4's importer refuses
    an administrator's package with an empty `library` value. The whole server suite in that copy: 704 of 717
    files pass, 2 are skipped (the tests that need a running clamd) and 11 fail: ten are step 110's list in
    «Planned next», and one always fails in this container (the PDF sandbox).
  - **Reviews.** A code review (correctness, and what the change removes), a security review, a second read of
    the papers and a read of the tests, each by a read-only helper, and each finding then challenged by
    another: no fault in the code and no security finding; 27 points on text and tests, 23 confirmed and 4
    partly, all acted on. Those that changed something a reader would meet:
    - the decision said that Interactive Book's player passes over a chapter without a name. It stops on one
      that holds content, as Column's and Course Presentation's do; only Question Set passes over. The browser
      test now also plays the book;
    - the first save of a stored row that held such a piece asks the learner-state question also in a Course
      Presentation, a Branching Scenario and an Interactive Video, not only in an Interactive Book. D-223 says
      so, with a route test for the Course Presentation;
    - a Course Presentation element whose piece is removed shows as a link to another slide, which is how H5P
      reads an element without a piece; until the next save the check before publishing and «Innsikt»'s list
      of questions still read the stored row. Both are in D-223's consequences;
    - spec 01's line under `SEC-008` said a save empties every such piece; a save refuses one whose `library`
      value is set and cannot be read. Corrected, with the stale sentences that still listed the virus-scanner
      client among what version 11 needs (spec 01 §1, the server README, risk R-09) and that counted two steps
      as made (the threat model's T-34, `docs/upstream/README.md`);
    - an administrator's package whose piece names its type inside a list is not refused but emptied; the
      Question Set's result-page fault needs the entry to sit near the start of the list;
    - tests added: an ID that is none on an emptied entry; a keyed piece with keys of its own (the count of
      fixes); a name in a list, in all three unit files; every answer of the scanner that is no yes or no
      (`undefined`, text, a number), not `null` alone; what Lumi's scanner is told; the save itself emptying a
      Question Set's entry while a learner has progress; a wait for a late script error after the book's
      save. The case that pins Lumi 10.0.4's importer is a test of its own, marked as an upstream pin.
  - **A second read of the corrections,** by three readers who got the list of corrections and were told not
    to take it as true, each point again challenged by another: no fault in the code; 16 points, 14 confirmed
    and 2 partly, all acted on. One reader tried further shapes of a piece in memory (a list of lists, a group
    in a group, a name with stray spaces, very large content) and found each handled as D-223 says. What
    changed:
    - a Question Set and a Column are asked the learner-state question after all when the nameless piece held
      a named piece, which the check counts; the Question Set's result-page fault depends on where the entry
      sits in the list, not on the order played; a piece with a readable name and `params` that are no object
      is still refused with 400. D-223 says each now;
    - the comparison's row 4 and the threat model's T-03 said a save empties every such piece; they now say
      what the spec says. `CLAUDE.md`, the header of `unreadablePiece.ts` and D-223 give version 11's refusal
      with the same conditions; the hand-off page no longer gives an estimate of steps beside a longer list;
    - the browser test of the book's save removes a learner's saved progress first, which the test that
      plays the book can leave, and checks the save's answer before it waits for «Lagra.»; an administrator's
      package with a name in a list is part of the test that pins the installed Lumi; a number, a boolean and
      empty text as `params` are held; the test of the scanner's options is titled for what it can show;
    - not changed: a name that reads but names no installed library fails to open and to play with Lumi's
      404, as before this step; a save refuses it.
  - **A mutation check, after the reviews.** Fifteen one-line changes to the four source files, one at a
    time, each against the five unit files: every one fails at least one test, and six of them fail only
    cases the reviews added. With the emptying switched off, 21 of the 26 route and browser tests fail; the
    five that pass pin the refusals of an upload and an activity without such a piece.
  - **Browser tests, three ways** (`test/h5p/unreadablePiece.browser.int.test.ts`, four tests): as written,
    with every answer 1.5 s late, and with all four processors busy. The first late run found a test that
    read whether the Column's picture was visible at once; it now waits for the picture. No page looks
    different, so the screenshot rule does not apply.
  - **Documents:** D-223; spec 01 (§1's version row and an amendment line under `SEC-008` and under
    `H5P-002`); `docs/assurance/compared-with-h5p.md` row 4 and the threat model's T-03 and T-34 (the row and
    its tests); ROS-22; `docs/handoff/lumi-path.md` and the hand-off index (D-001…D-223, three steps made);
    `docs/upstream/README.md`; the server README; `CLAUDE.md` §5; the headers of the changed files; this
    entry, the status row and «Planned next» (step 110's list from the study, step 111, three candidates).
    No row of the DPIA input changes: the step stores and sends no new data.
  - **The check: the full gate** (D-160, D-216), because the step changes what the service does about
    security: the cleaning of content and the virus scan. Here: the build, the quick and dependency checks,
    the small test projects whole, the server tests of the cleaning, the save, the editor, uploads and
    imports, the player, copies, learners' progress and the virus scan, the new browser test three ways and
    the whole accessibility suite. GitHub runs the whole server suite, the whole end-to-end suite and the
    Docker smoke. Not run here: the two tests that need a running clamd (skipped without one; GitHub's image
    job has one). `npm run clamd:check` answers «no scanner» here for the same reason.

  ```text
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check && npm run lint:css
                                                       exit 0 (all matched files use Prettier code style)
  $ npm run check:filesize && npm run content:check && npm run tokens:check
                                                       exit 0
  $ npm run privacy:inventory-check && npm run privacy:dpia-check
                                                       22 models, 183 fields; the DPIA input and the DPO's brief agree
  $ npm run check:pins                                 6 manifests, every version is pinned exactly
  $ npm run check:lockfile                             951 packages, each from registry.npmjs.org with a sha512 checksum
  $ npm run check:licences                             447 production packages, all GPL-3.0-compatible
  $ npm run check:workflows                            4 workflows; actions by commit, service images by digest
  $ npm run check:audit                                2 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            docs/assurance/sbom.cdx.json is current
  $ npm run boot-check --workspace apps/server         H5P engine configured (h5pCoreApi 1.28)
  $ node tools/deploy-check/checkDeployFiles.mjs       the deploy files are as D-110, D-134 and D-144 set them
  $ npm run libraries:check && npm run docs:api        exit 0
  $ npm run pointers:fix                               every pointer points at its recorded text
  $ npm run doc:history-allowance                      the allowance list is at today's counts
  $ npm run doc:lint                                   12 checks passed
  $ npm run spec:trace -- --check --done-through=S6    137 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npx vitest run --project tools --project web --project api-contract --project design-tokens --project hvl-h5p-theme
                                                       405 files passed; 3792 tests passed
  $ npx vitest run <the nine new files> on the code as it was
                                                       8 files failed, 1 could not load; 66 of 89 tests failed
  $ npx vitest run <the five unit files>, fifteen one-line changes to the source, one at a time
                                                       each time at least one test failed
  $ npx vitest run <the three route files and the browser file>, the emptying switched off
                                                       4 files failed; 21 of 26 tests failed
  $ npx vitest run apps/server/test/h5p/unreadablePiece.browser.int.test.ts
                                                       1 file, 4 tests passed (as written)
  $ NODE_OPTIONS="--import <1.5 s late>" npx vitest run <the same>
                                                       1 file, 4 tests passed (every answer 1.5 s late)
  $ npx vitest run <the same>, four busy loops         1 file, 4 tests passed (every processor busy)
  $ npx vitest run apps/server/test/h5p/semantics apps/server/test/h5p/upstream apps/server/test/h5p/libraries
      apps/server/test/security/malware apps/server/test/http apps/server/test/learningDesign/safeEditing
      apps/server/test/learningDesign/collaboration apps/server/test/h5p/learnerState
                                                       180 files passed, 2 skipped; 4700 tests passed, 6 skipped
  $ WEB_APP=off npx vitest run apps/server/test/server 12 files passed; 51 tests passed
  $ npm run test:a11y                                  31 files passed; 726 tests passed (37 minutes)
  $ npm run a11y:report                                the report is unchanged
  ```

- **2026-12-25 · Step 109a (D-224; UD-006, LTI-003, LTI-006, SEC-005): four tests that failed by chance; the
  admin page's focus is repaired in the page, the other three in the tests.**
  - **GitHub's result for #91 (step 109):** all ten checks passed on `378bc16`: «Session gate» with its five
    parts in CI run 51629883922, the image build and app-stack smoke test in Docker run 51629884000, and CodeQL
    with its two analyses. The owner merged it on 2026-12-24 as `17618d1`. On `main` the Docker run
    51638281466 and «Push on main» 51638280837 passed; the CI run 51638281525 failed at its first attempt in
    the end-to-end part, in the first of the two variants of `apps/server/e2e/ltiEditor.e2e.test.ts` (the wait
    for the player inside the mock Canvas's frame ran its 30 seconds; the second variant passed a second
    later, and the same tree had passed on the pull request). The run kept no record files. The failed part
    was run again once and passed, with the whole run. This step is about that failure and three like it.
  - **The fault and the need.** Four of the repository's own tests had failed once and passed when run again:
    the admin page's focus test and the editor's end-to-end test on `main`, and two server tests in the trial
    runs for the upgrade of Lumi's engine. The owner chose on 2026-12-25 to repair them before that upgrade,
    so that its long runs fail only for a reason. Eight readers studied them: four looked for each cause and
    made the failure happen on demand, and four tried to refute what the first four found. One fault was in
    the page, one in the browser driver, two in the tests (D-224 has each in full).
  - **What changed.**
    - *The admin page.* `apps/web/src/features/admin/useFocusAfterAction.ts` handles a request for the focus
      in a layout effect, inside the commit that shows a list, where it was a passive effect that React runs
      in a later task. An administrator who pressed «Neste side» (next page) with the keyboard in the moment
      between a list appearing and that later task could lose their place: the focus stayed on the page's
      body. One rarer order still loses it and is stated in the hook's header, in D-224 and in «Planned next».
    - *The launch inside the mock Canvas.* `apps/server/e2e/support/launchHop.ts` holds the launch's request
      until the main page has answered one question from the driver, which is after Playwright has dropped
      the frame's earlier session; `ltiEditor.e2e.test.ts` and `ltiIframe.e2e.test.ts` use it and run their
      steps inside the flow record with the frames' facts, the browser's own list and the server's log lines.
      The two-launch test of `ltiIframe` has a limit of 90 seconds (see the three runs).
    - *The count.* `apps/server/test/http/contentBudget.int.test.ts` counts the activities of the author the
      file creates, and its test of an accepted save expects that count to rise by one.
    - *The open files.* `expectNoOpenFiles` in `apps/server/test/support/openFiles.ts` waits at most five
      seconds for a refused package's file to be closed; `checkedPackageReading.test.ts` (three places) and
      `packageImportOpenFiles.int.test.ts` (five) use it.
  - **Tests first, and each failure on demand.**
    - *The admin page:* the new test, which presses in the microtask after the list's commit and asserts that
      React had not yet run that commit's effects, failed on the passive effect in three runs of three (the
      focus on `body`) and passes on the layout effect. The unchanged test file, run with the thread kept busy
      for 4 ms after every zero-length timer, failed in the one test GitHub's run failed in, with the same
      message; with the repair it passes.
    - *The launch:* with the driver's answers made 15 ms late in memory (a load hook that is not in the
      repository), the unchanged `ltiEditor` failed two of two and one of two tests with GitHub's message, and
      `ltiIframe` three of four, twice. With the hold, three runs of each pass under the same delay. With the
      hold taken out and the record kept, the failure names the step «launch», shows the frame at the
      platform's redirect page with no answer to the driver while the browser's own list has it on
      `/lti/play`, and lists every request as answered; the screenshot and the log were written, and neither
      they nor the message held an ltik or a signed token.
    - *The count:* with another author's save put between the two counts, four of the old tests fail and all
      eight of the new pass; with a save by the file's own author put there, the new test fails.
    - *The open files:* with the zip reader's close made 200 ms late, three of five and four of five of the
      old tests fail and all of the new pass; with the close never carried out, the new tests fail at their
      five seconds and list the open files. With four busy processors the old unit file failed in five runs
      of twelve, the new one in none.
  - **Reviews.** Code review from three angles (the web change, the end-to-end changes, the server tests with
    the conventions of the whole change), the security review and an independent second read, all read-only.
    No fault in the code and no security finding: the one line that runs for users moves a focus, and what
    the record keeps passes the same cleaning as before. Corrected after them:
    - the limit that stays on the admin page is worded by when the request is made, since a list that
      arrives just after an archive's or a restore's answer can use the request up too (the hook's header,
      D-224, «Planned next»);
    - the editor's own error «editor did not start» carries the first line of the wait's error, because the
      flow record keeps an error's first line and not its cause;
    - the helper's `UPSTREAM:` comment links Playwright's source and says when the hold can go;
    - the guide says «four of the flows» keep the frames' facts, since other recorded flows run in the frame
      too; the list of tests that count more than they own names what each counts (three whole tables, two
      kinds of audit rows, the upload folders of the whole machine in four files); 14 other end-to-end tests
      launch through the course page, not «about 17», and all of them open it themselves, seven before
      `startedPlayer` waits; «Planned next» says where each fault was and that the link to GitHub's failure
      is inferred.
    The second reader then read the corrections and this entry. It confirmed them and found the last of the
    points above still inexact (the count of launching tests, how many wait with `startedPlayer`, four more
    files that count more than they own) and the limit on the admin page better stated by the fetch than by
    the drawing: «a list from an earlier fetch that arrives before the action's own fetch has started». All
    are corrected as they stand here. The document check then asked for the helper's upstream link on the
    line of its tag.
  - **Browser tests, three ways** (`ltiEditor.e2e.test.ts`, two tests; `ltiIframe.e2e.test.ts`, four): as
    written, with every answer 1.5 s late, and with all four processors busy. The first late run of
    `ltiIframe` ran its two-launch test out of its 60 seconds: the unchanged test took about 53 seconds that
    way, and a page with a route has no browser cache, so each launch fetches the player's files again
    (about 61 seconds). Its limit is 90 seconds, as the editor's test has, with the reason beside it. The page
    looks the same, so the screenshot rule does not apply. The frontend guidance was read first (the guides
    on accessibility and on HTML: keep the focus on a logical element when the focused one is removed).
  - **Documents:** D-224; `docs/EVALUATOR-GUIDE.md` §5.1 (which flows keep the frames' facts, and how to read
    a frame the driver lost); the server README's list of end-to-end flows; the hand-off index (D-001…D-224);
    the headers of the changed files; this entry, the status row and «Planned next» (step 109b, the
    candidates; two test files taken off step 110's list of tests that fail on version 11, since they failed
    by chance). No row of `docs/assurance/compared-with-h5p.md` or of the DPIA input changes: the step
    changes nothing the service does about security or privacy.
  - **The check: the targeted check** (D-160). One line of code that runs changes, inside the admin page;
    the rest is tests, test support and documents. Here: the quick checks, the build, the web tests that open
    the admin page and those that import the changed code, the changed server tests, the two end-to-end files
    three ways, the tools tests, and of the accessibility suite the file that opens the admin page
    (`a11y/axeArchiveAdmin.a11y.test.ts`, D-180), with the report regenerated. GitHub runs everything.

  ```text
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check && npm run lint:css
                                                       exit 0 (all matched files use Prettier code style)
  $ npm run check:filesize && npm run content:check && npm run tokens:check
                                                       exit 0
  $ npm run privacy:inventory-check                    22 models, 183 fields
  $ npm run docs:api                                   exit 0
  $ npm run pointers:fix                               every pointer points at its recorded text
  $ npm run doc:history-allowance                      the allowance list is at today's counts
  $ npm run doc:lint                                   12 checks passed
  $ npm run spec:trace -- --check --done-through=S6    137 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npx vitest run --project tools                     201 files passed; 1972 tests passed
  $ npx vitest run <the six web files that open the admin page, sharingFocusRace, BankListingOrder>
                                                       8 files passed; 41 tests passed
  $ npx vitest related --run <the hook, adminPage.tsx, commitOrder.tsx>
                                                       8 files passed; 41 tests passed
  $ npx vitest run apps/web/test/features/AdminFocus.test.tsx, the hook back on the passive effect
                                                       1 of 7 tests failed: the new one, the focus on body
  $ npx vitest run <contentBudget.int, checkedPackageReading, packageImportOpenFiles.int, multipartUpload,
      canvasFrameFacts.browser>                        5 files passed; 28 tests passed
  $ npx vitest run --root apps/server --config vitest.e2e.config.ts e2e/ltiIframe.e2e.test.ts
                                                       1 file, 4 tests passed (as written, 17 s)
  $ NODE_OPTIONS="--import <1.5 s late>" <the same>    1 file, 4 tests passed (every answer 1.5 s late, 144 s)
  $ <the same>, four busy loops                        1 file, 4 tests passed (every processor busy, 24 s)
  $ npx vitest run --root apps/server --config vitest.e2e.config.ts e2e/ltiEditor.e2e.test.ts
                                                       1 file, 2 tests passed (as written, 7 s)
  $ NODE_OPTIONS="--import <1.5 s late>" <the same>    1 file, 2 tests passed (every answer 1.5 s late, 118 s)
  $ <the same>, four busy loops                        1 file, 2 tests passed (every processor busy, 13 s)
  $ npx vitest run --root apps/server --config vitest.a11y.config.ts a11y/axeArchiveAdmin.a11y.test.ts
                                                       1 file, 14 tests passed
  $ npm run a11y:report                                the report lists the new test title under `UD-006`
  ```

- **2026-12-25 · Step 109b (D-225; SEC-005): a package entry whose file cannot be created no longer leaves its
  reading abandoned, and a zero byte in an entry's name is refused.**
  - **GitHub's result for #92 (step 109a):** all ten checks passed on `98bf03c`: «Session gate» with its five
    parts in CI run 51848206029, the image build and app-stack smoke test in Docker run 51848206075, and
    CodeQL with its two analyses. The owner merged it on 2026-12-26 as `4ac9729`; this step was pushed
    after that, while `main`'s runs on the merge commit were still going.
  - **The fault and the need.** While step 109a's open-file tests were studied, one case was found in which
    a refused package really was left open. `extractCheckedPackage` opened an entry's stream from the package
    and then created the file to write it to; when that file could not be created at all (a zero byte in the
    last part of the entry's name: Node refuses such a path at once), `pipeline` was never called, so nothing
    owned the stream that was already open. The request was answered correctly, with 400
    `upload.archive.unreadable`, but the zip reader counted the stream as in use and never closed the
    uploaded package, and when the entry's data did not match what the archive declares, the stream nobody
    listened to failed with an error that had no handler, which ends the server by design
    (`src/server/processFaults.ts`). Only a signed-in author or administrator can upload a package, and only
    a hand-made package has such a name; no data was lost or shown. Four readers studied it before the plan:
    three looked for every way it goes wrong and for what else takes such a name, and a fourth tried to
    refute them and found the ended server. The owner approved the plan on 2026-12-25.
  - **What changed.**
    - *The unpacking.* `apps/server/src/h5p/libraries/checkedPackageReading.ts` keeps the entry's stream and
      destroys it in a `finally` beside the `pipeline` call. After a `pipeline` that ran, the call does
      nothing; when the target could not be created it releases the package and silences the stream.
    - *The door.* `isSafeName` in `apps/server/src/security/zipEntryGuard.ts` refuses a name that holds a
      zero byte, in a file or a folder name, so the package is answered with 400
      `upload.archive.unsafePath` before anything is read or unpacked, and before an administrator's import
      writes its audit row. Only the zero byte: a line feed, a tab or a carriage return in a name unpacks
      and leaves nothing behind, and refusing them would refuse packages that import today.
  - **Tests first.** All `[SEC-005]`, each run on the code as it was, then on the repair, then with each half
    of the repair taken out in turn; a second reader repeated every run.
    - `apps/server/test/security/zipEntryGuard.test.ts`: a zero byte in a file name, a folder name, a
      directory entry, a library's folder and at the start of a name is refused as an unsafe path. Before:
      all five accepted.
      A second test holds the limit of the rule: names with æ, ø and å, an emoji, spaces, 240 characters,
      U+0085, a line feed, a tab and a carriage return are accepted; it fails when the rule is widened to
      every control character.
    - `apps/server/test/h5p/libraries/checkedPackageReading.test.ts`, calling `extractCheckedPackage`
      directly so that the door is not involved: (1) a package with such a name and 1 MB of random data
      leaves the package closed; before, «a file under zero-byte.h5p is still open» after five seconds (the
      data is random and large because a small or compressible entry is read to its end at once and then
      holds nothing open); (2) the same name with data longer than the archive
      declares leaves no error unhandled: the test replaces the process's `uncaughtException` listeners with
      a collector for half a second and puts them back; before, the collector received «too many bytes in
      the stream», in every run and also with every processor busy. (3) An
      entry that cannot be opened (its own header is broken, `breakLocalHeader` in
      `test/support/damagedPackage.ts`) leaves no file of the target folder open; this passes on the code
      as it was and fails when the target's write stream is created first, the order D-225 rejects. (4) A
      name too long for the file system stays a server error and leaves the package closed; this holds the
      limit D-225 states and passes before and after.
    - `apps/server/test/http/packageImportOpenFiles.int.test.ts`: the upload itself, as an author with such
      a name in a content file and as an administrator with it in a file of a newer library version: 400
      `upload.archive.unsafePath`, no open file, no upload folder, and no audit row for the administrator.
      Before: `upload.archive.unreadable`, and with that expectation relaxed, an open deleted `upload.h5p`
      for each and one audit row.
    - *Each half held by its own test:* without the `finally` the two direct tests fail and the door and
      upload tests pass; without the door rule the door test and the two upload tests fail and the direct
      tests pass.
  - **Reviews.** The code review read the change from three angles (the two edits line by line with
    yauzl's own code, the callers and the conventions, the tests), the security review read it once more,
    and an independent second reader read the papers; all five read-only. None found a fault in the code,
    and the security review reported nothing. What they found, and what was done:
    - the papers claimed more than the step repairs: «a refused or failed import leaves no open file» in the
      spec's amendment, the checklist and D-225 now reads that the uploaded package is closed after a
      refusal or a failed unpacking, which is what the tests show;
    - D-225 said that no working package is refused, and named only an author's library folders as newly
      refused; it now says that no ordinary tool writes such a name, and names the entries the unpacking
      passes over (an author's library folders, a directory entry, a file whose name starts with a dot or
      an underscore, a file at the package's root other than `h5p.json`);
    - D-118 had no amendment pointing to D-225; it has one;
    - two claims had no test: a name too long for the file system (a server error, the package closed) has
      one, and the door test has a name inside a library's folder;
    - this entry gave the size at which the old fault showed and how soon the error arrived; both figures
      are out, here and in the test's comment, since they add nothing to the repair;
    - this entry's reason for leaving the comparison paper unchanged named the wrong rows, and «no shared
      test support» was wider than the rule; both are worded as they stand above. «See below» in «Planned
      next» pointed the wrong way.
    Before the reviews, the reader who repeated the build's runs found two tests that a rejected
    alternative would still pass; the door test now accepts a line feed, a tab and a carriage return, and
    the unpacking has the test of an entry that cannot be opened.
    The second reader then read the corrections and this entry. It confirmed the narrowed claim for every
    way a package is refused or its unpacking fails, and found five things: the amendment under D-118 stood
    there twice; D-225's list of newly refused entries lacked a file at the package's root and a file whose
    name starts with an underscore; two sentences still said «no file is left open» where the test shows
    that the package is closed; D-225's list of the door test's names lacked the library's folder; and this
    entry's check lacked the live contract tests against the mocks, which the full gate's local half
    includes. All five are corrected, and those tests ran.
  - **The browser tests' three runs.** No browser test is new or changed, so the rule does not apply.
  - **Documents.** D-225 (written first; it corrects a sentence of D-118, which said that closing the
    package always frees the file); the threat model's row T-33 and the human-review checklist name the new
    refusal and that a refused package is closed; SEC-005 has its amendment in spec 01; the hand-off index
    counts D-225; the headers of the changed files; this entry, the status row and «Planned next» (step
    109c, and one small candidate: a name too long for the file system is answered with 500). No row of
    `docs/assurance/compared-with-h5p.md` changes: its rows on uploads state the file-type checks, the virus
    scan and who may install libraries, and its §3 the size limits; none describes an archive's names or its
    closing, and none is added, because this repairs the service's own code and is no difference from H5P
    to claim.
    No row of `docs/privacy/DPIA-INPUT.md` changes: no personal data is involved. No text for users changes:
    `upload.archive.unsafePath` exists in `nn`, `nb` and `en`.
  - **The check: the full gate's local half (D-216).** The whole server suite, the whole end-to-end suite
    and the Docker smoke test are GitHub's: the step changes none of the test support every server test
    starts from (`test/support/damagedPackage.ts` is used by two test files, and both ran here) and nothing
    in the image. Of the server project, the folders of the code the step changes ran here. Two of its files
    are skipped here, as in earlier entries: the tests against a real clamd, which GitHub runs.
  ```text
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check && npm run lint:css
                                                       exit 0 (all matched files use Prettier code style)
  $ npm run check:filesize && npm run content:check && npm run tokens:check
                                                       exit 0
  $ npm run privacy:inventory-check && npm run privacy:dpia-check
                                                       22 models, 183 fields; the DPIA input and the DPO's brief agree
  $ npm run check:pins                                 6 manifests, every version is pinned exactly
  $ npm run check:lockfile                             951 packages, each from registry.npmjs.org with a sha512 checksum
  $ npm run check:licences                             447 production packages, all GPL-3.0-compatible
  $ npm run check:workflows                            4 workflows; actions by commit, service images by digest
  $ npm run check:audit                                2 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            docs/assurance/sbom.cdx.json is current
  $ npm run boot-check --workspace apps/server         H5P engine configured (h5pCoreApi 1.28)
  $ node tools/deploy-check/checkDeployFiles.mjs       the deploy files are as D-110, D-134 and D-144 set them
  $ npm run libraries:check && npm run docs:api        exit 0
  $ npm run pointers:fix                               every pointer points at its recorded text
  $ npm run doc:history-allowance                      the allowance list is at today's counts
  $ npm run doc:lint                                   12 checks passed
  $ npm run spec:trace -- --check --done-through=S6    137 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npx vitest run --project tools --project web --project api-contract --project design-tokens --project hvl-h5p-theme
                                                       405 files passed; 3793 tests passed
  $ npx vitest run <the three test files> on the code as it was
                                                       3 files failed; 5 tests failed (the door, the open file,
                                                       the unhandled error, the two uploads)
  $ npx vitest run <the same>, the finally taken out   the two direct tests failed; the door and the uploads passed
  $ npx vitest run <the same>, the door rule taken out the door test and the two uploads failed; the direct tests passed
  $ npx vitest run <zipEntryGuard>, every control character refused
                                                       1 test failed (the names that stay accepted)
  $ npx vitest run <checkedPackageReading>, the write stream created first
                                                       1 test failed (an entry that cannot be opened)
  $ npx vitest run apps/server/test/h5p/libraries apps/server/test/h5p/upstream apps/server/test/security
      apps/server/test/http                            108 files passed, 2 skipped; 747 tests passed, 6 skipped
  $ LIVE_TARGET=mock npm run test:live                 6 files passed; 36 tests passed
  $ npm run test:a11y                                  31 files passed; 726 tests passed (29 minutes)
  $ npm run a11y:report                                the report is unchanged
  ```

- **2026-12-26 · Step 109c (D-226; H5P-004, NFR-002, NFR-006): an uploaded file or a content type's file is
  sent through one function that always closes what it was handed, also when the reader has already left.**
  - **GitHub's result for #93 (step 109b):** all ten checks passed on `64ac4c5`: «Session gate» with its five
    parts in CI run 51915577707, the image build and app-stack smoke test in Docker run 51915577675, and
    CodeQL with its two analyses. It was merged on 2026-12-26 as `4e6754c`. On `main`, after the merge of
    #92 as `4ac9729`, the CI run 51915202305, the Docker run 51915202364 and CodeQL passed.
  - **The fault and the need.** While step 109b was studied, a second place was found where something the
    server had opened was not let go when a request stopped half-way: the sending of files. The server
    opened a stored file in the file storage (or a content type's file on the disk) and handed its stream,
    with the response, to Node's `pipeline`. When the reader had already left at that moment (a page closed
    or left while the server looked the file up), `pipeline` refused the closed response and returned at
    once, leaving the stream open and with nobody listening to it. A stored file's stream keeps one
    connection of the storage client, whose connections the whole process shares, so later file reads and
    uploads could be kept waiting; a content type's file stayed open; and a stream nobody listened to could
    fail later with an error nobody handled, which ends the server by design
    (`src/server/processFaults.ts`). It needs no ill will: a reader who closes a page at that moment does
    it. The local storage emulator closes its connections by itself, which
    is why no test had shown it. A second thing was found with it: a reader who left before the file was
    sent, or while it was still arriving, was logged as an `error` line «h5p request failed», and the operations guide asks for
    an alert on every `error` line. No data was lost or shown. Three readers studied it before the plan and
    a fourth tried to refute them and the repair; two of them ran it independently. The owner approved the
    plan on 2026-12-26.
  - **What changed.**
    - *One function sends these files.* `apps/server/src/http/sendStream.ts` is new. It destroys the
      source in a `finally`, whatever happened to the sending; it listens for the source's errors from the
      moment it is handed the source; it destroys the source itself, with an error, when the response
      closes before the source was read to its end; and it tells a reader who left from a storage that
      failed by which of the two closed first: the first is no error, the second is thrown on, logged as
      one `error` line and ends the answer, as before.
    - *The two senders call it.* `apps/server/src/http/sendUserFile.ts` (content files, the editor's files,
      uploads not yet saved) and the content type files of `apps/server/src/http/routes/staticRoutes.ts`.
    - *A content type's file has a listener from its opening.* Lumi opens the file and reads its size at
      the same time, so a file removed in between (a content type being updated) failed before the route
      was handed it, with nobody listening. The editor's `getLibraryFileStream`, which only that route
      uses, now gives the stream a listener before answering it (`apps/server/src/h5p/libraryFileStreams.ts`,
      called where the editor is built). The security review found this; the library storage itself is
      unchanged.
  - **Tests first.** Each new test ran on the code as it was (the function holding only the `pipeline`
    call the two senders had), then on the repair, then with each part of the function taken out in turn;
    an independent reader repeated every run.
    - `apps/server/test/http/sendStream.test.ts`, the function alone with a small server and stand-in
      sources. Before: five of its nine tests failed: a reader gone before the send left the source open;
      a reader who left in the middle, or after the last byte was read, was an error; a source that could
      not be opened, and one that failed later, each raised one unhandled error. The four that describe
      what was already right (a source that fails or closes early with the reader present, an ordinary
      answer, a header-only request) passed before and after.
    - `apps/server/test/http/abandonedDownloads.int.test.ts`, the real routes and the real storage, with
      the file handed over only after the reader's connection had closed. Before: all seven failed. After
      many early departures an ordinary read got no answer; on each address that sends uploaded files
      (content files with a whole request, a part of a file and a header-only request; the editor's files;
      uploads not yet saved) the handed-over stream stayed open; and a content type's file stayed open.
    - `apps/server/test/http/abandonedDownloadsLog.int.test.ts`. Before: a reader who left before the file
      was sent, and one who left in the middle, each gave the `error` line «h5p request failed». A storage
      that fails in the middle with the reader present gives exactly one such line, before and after.
    - `apps/server/test/http/userFileSenders.test.ts` has one more test: under `apps/server/src/http` only
      `sendStream.ts` calls `pipeline` with a response or calls `.pipe`. It failed with a `pipeline` call
      left in `sendUserFile.ts`.
    - *One more case, found by the reader who repeated the runs.* With the function as first written, a
      slow reader who left after the whole file had arrived from the storage left `pipeline` waiting for
      ever: Node has nothing left to cancel on a storage answer that is complete, and the part still
      waiting was never read or let go. `apps/server/test/http/sendStreamStorageAnswer.test.ts` uses the
      answer of a real HTTP request as the source, as a stored file is. Its first test failed on the
      function as first written (the promise still pending, the source open, the storage connection in
      use) and passes with the line that destroys the source when the response closes; it fails again
      when that line carries no error. Its other three hold what must stay: a reader who leaves in the
      middle, an answer sent to its end (the storage's connection is kept for the next file), and an
      answer that breaks off with the reader present (an error).
    - *Each part held by a test:* without the error listener the two unhandled-error tests fail; without
      the question whether the source was read to its end, the test of a reader who leaves after the last
      byte; without the `finally`, the seven tests through the real routes and one of the function's own;
      with every error thrown on, the tests of a reader who left; with every error swallowed, the tests of
      a storage that fails.
  - **Reviews.** Five read-only reviewers read the change: one line by line, one the callers and what the
    papers say of them, one the tests, one for security, and an independent second reader who was given the
    repository files and the plan, not the conclusions. None found a fault in `sendStream`. What they
    found, all corrected before the commit:
    - *The papers said more than the code holds.* «Every file the server streams» was untrue: the
      service's own scripts and styles and H5P's core and editor files are sent by Express's own file
      sender. D-226, the two amendments in spec 00, T-115 and this file now say «an uploaded file or a
      content type's file».
    - *A content type's file could fail before the function was handed it* (see «What changed»). The test
      came first: `apps/server/test/h5p/libraryFileStreams.test.ts` failed with one unhandled error for a
      file that cannot be opened, and `apps/server/test/h5p/H5pFactories.test.ts` failed for the editor
      the factory builds. The listener was first put on the library storage; the independent check showed
      that this reaches other readers of the storage too, so it moved to the editor method that only the
      library route uses, and a test holds that a stream from the storage itself gets no listener.
    - *Sentences made exact.* D-226: a storage fault after the reader has left goes unlogged only once the
      file's stream has been handed over; the request line carries more fields than `aborted: true`; the
      rejected time limits in fewer words. The operations guide: what an `aborted: true` line with and
      without an `error` line means, and that many such lines with a long duration can mean a slow file
      storage. The data inventory and the header of `requestLog.ts`: `aborted` marks an answer that was
      cut short, by the reader or by a fault.
    - *The server README* names the new function and its tests in its module map and under H5P-004,
      NFR-002 and NFR-006.
    - *Comments and test support.* The `UPSTREAM:` comment in `sendStream.ts` says when its line can go;
      the test of many early departures reads the storage client's number of connections when it runs,
      so no source file states it; in `test/support/leavingReaders.ts` a file that could not be opened no
      longer keeps the others from being closed, and a request that is answered before its file is opened
      fails with the status instead of waiting for the time limit; two test-support headers list their
      users in full.
    - The corrections in code and tests were made test first by one helper and repeated by an independent
      one, with each correction taken out in turn.
    - *The second read of the corrections* (two read-only readers: the papers against the code, and the
      corrected code and tests) found, all corrected: the reworded header of `requestLog.ts` had grown by
      a line and moved three pointers of the assurance papers (it is back at its length); the server
      README did not name `libraryFileStreams.ts`; D-226 and this entry said that every reader who left
      was logged as a fault, though the slow reader of the second case was not; T-115's last columns
      pointed at T-111 for a limit that row does not name; one test-support header list and one
      invariant; and `leaveEarly` in `test/support/leavingReaders.ts` now fails with a clear error also
      when the connection ends before the file is opened. One finding did not hold: that a response
      waiting behind another on the same connection gets no `close` when the connection ends. On the
      Node the service runs it does, and it is destroyed (tried with a small script).
  - **The browser tests' three runs.** No browser test is new or changed, so the rule does not apply. The
    new test files that use the real services ran three times as written and once with every processor
    busy; all passed.
  - **Documents.** D-226 (written first); NFR-002 and NFR-006 have their amendments in spec 00; the threat
    model has a new row, T-115, and residual risk 9 names it; the operations guide says how to read a
    request line with `aborted: true`; the data inventory's line on the request log; the server README's
    module map and requirement rows; the hand-off index counts D-226; the headers of the new and changed
    files; the assurance papers' pointers into this file follow its moved lines; this entry, the status row and «Planned next» (step 109d). No row of
    `docs/assurance/compared-with-h5p.md` changes: no file this repository holds shows how H5P.com or
    Lumi's own router treats a reader who leaves, and the paper states only what one shows. No row of
    `docs/privacy/DPIA-INPUT.md` changes: no personal data is involved. No text for users changes.
  - **The check: the full gate's local half (D-216).** The whole server suite, the whole end-to-end suite
    and the Docker smoke test are GitHub's: the step changes none of the test support every server test
    starts from (`test/support/leavingReaders.ts` is new and used by the two new test files alone) and
    nothing in the image. Of the server project, the folders of the code the step changes ran here.
  ```text
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check && npm run lint:css
                                                       exit 0 (all matched files use Prettier code style)
  $ npm run check:filesize && npm run content:check && npm run tokens:check
                                                       exit 0
  $ npm run privacy:inventory-check && npm run privacy:dpia-check
                                                       22 models, 183 fields; the DPIA input and the DPO's brief agree
  $ npm run check:pins                                 6 manifests, every version is pinned exactly
  $ npm run check:lockfile                             951 packages, each from registry.npmjs.org with a sha512 checksum
  $ npm run check:licences                             447 production packages, all GPL-3.0-compatible
  $ npm run check:workflows                            4 workflows; actions by commit, service images by digest
  $ npm run check:audit                                2 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            docs/assurance/sbom.cdx.json is current
  $ npm run boot-check --workspace apps/server         H5P engine configured (h5pCoreApi 1.28)
  $ node tools/deploy-check/checkDeployFiles.mjs       the deploy files are as D-110, D-134 and D-144 set them
  $ npm run libraries:check && npm run docs:api        exit 0
  $ npm run pointers:fix                               71 pointers re-pointed; every pointer points at its recorded text
  $ npm run doc:history-allowance                      the allowance list is at today's counts
  $ npm run doc:lint                                   12 checks passed
  $ npm run spec:trace -- --check --done-through=S6    137 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npx vitest run --project tools --project web --project api-contract --project design-tokens --project hvl-h5p-theme
                                                       405 files passed; 3793 tests passed
  $ npx vitest run <the new test files> with sendStream reduced to `pipeline` alone
                                                       16 of 25 tests failed (every early departure, the two log
                                                       cases of a reader who left, the unhandled errors, the
                                                       storage answer that waits)
  $ npx vitest run <the same>, one part of sendStream taken out at a time
                                                       the error listener: 2 failed; `readableEnded`: 1 failed;
                                                       the `finally`: 8 failed; the closing of a source whose
                                                       reader left: 1 failed
  $ npx vitest run <libraryFileStreams, H5pFactories> on the code without the listener
                                                       3 of 12 tests failed (the unhandled error, the listener
                                                       count, the wiring)
  $ npx vitest run apps/server/test/http apps/server/test/h5p apps/server/test/server
      --exclude '**/*.browser.int.test.ts'             20129 tests: 20127 passed, 2 failed (both in
                                                       test/server/main.smoke.test.ts: this machine's `.env` has
                                                       WEB_APP=dev, as step 107's entry records)
  $ WEB_APP=off npx vitest run apps/server/test/server/main.smoke.test.ts
                                                       4 tests passed (GitHub's setting)
  $ npx vitest related --run <sendStream.ts, sendUserFile.ts, staticRoutes.ts, requestLog.ts>
                                                       982 tests passed
  $ LIVE_TARGET=mock npm run test:live                 6 files passed; 36 tests passed
  $ npm run test:a11y                                  31 files passed; 726 tests passed (26 minutes)
  $ npm run a11y:report                                the report is unchanged
  ```
- **2026-12-26 · Step 109d (D-227; NFR-002, NFR-006, H5P-006): a download of an activity as a package opens
  each file when its turn comes and closes every file it opened.**
  - **GitHub's result for #94 (step 109c):** all ten checks passed on `1c7213a`: «Session gate» with its five
    parts in CI run 51950452615, the image build and app-stack smoke test in Docker run 51950452620, and
    CodeQL with its two analyses. It was merged on 2026-12-26 as `fba8614`; `main`'s own run after that
    merge was still under way when this entry was written (CodeQL, the image build with the smoke test
    and the quick checks had passed). On `main`, after the merge of #93 as `4e6754c`, the CI run
    51950045695, the Docker run 51950045729 and CodeQL passed.
  - **The fault and the need.** The owner of an activity, a co-author or an administrator can download it
    as a package (a `.h5p` file); learners cannot. The route handed its response to Lumi's exporter, which asked for the
    stream of every file of the activity and of every content type it needs, and queued them in the
    archive. The archive reads one entry at a time, so each file was open from its queuing until its turn.
    A person who cancelled the download left the files that still waited open: connections to the file
    storage and open files of content types, so later file reads and uploads could be kept waiting. Nobody
    listened to the queued streams either, so a file that failed on the way raised an error nobody handled,
    which ends the server by design (`src/server/processFaults.ts`). It needs no ill will: ordinary use
    could cause it. No data was lost or shown. The fault was found while step 109c was studied;
    four readers studied the area, a fifth tried to refute them and the repair, and the repair was tried on
    Lumi's version 11 as well, which closes its files but still opens them ahead. The owner approved the
    plan on 2026-12-26.
  - **What changed.**
    - *Opened late.* `apps/server/src/h5p/packageFileStream.ts` is a stream that opens its file when it is
      first read, passes the file's errors on, and closes the file with itself, also when the file arrives
      after the stream was closed.
    - *Always closed, always listened to.* `apps/server/src/h5p/packageFiles.ts` keeps the streams of one
      download. It gives the exporter views of the content storage and of the library manager in which
      only `getFileStream` differs. When the download's output closes, every stream is closed and no
      further file is opened; an error of a stream ends the download.
      `apps/server/src/h5p/permissionCheckedExporter.ts` runs one of Lumi's exporters per download over
      those views, with the same permission system and the same options; Lumi's package is not changed.
    - *Sent like any other file.* The route moved to `apps/server/src/http/routes/packageDownloadRoutes.ts`.
      The exporter writes to a stream of the route's own, and the route sends it with step 109c's
      `sendStream` once the package has its first bytes. Until then a refusal, an unknown activity or a
      fault is the ordinary JSON error, as before.
    - *One fault, with a word that says why.* Whatever stops a package once it is being sent is a
      `PackageFailedError` (`apps/server/src/h5p/PackageFailedError.ts`): one `error` line and a cut
      download. The line carries one short word, the storage's or the system's own identifier of the
      error, and never a message, a path or a file name.
  - **Tests first.** Each test of the first round ran on the code as it was, then on the repair, then with
    each part of the repair taken out in turn; each test a review added was shown to fail with its
    correction taken out; an independent checker repeated the runs after every round.
    - `apps/server/test/http/packageDownloadLeaving.int.test.ts`, on the real routes and storages: a person
      who leaves before the route is reached, while the permission is checked, just after it, half-way, or
      while a content type's file is being opened leaves no stream open and no storage connection in use;
      a person who takes nothing does not keep another reader of a stored file waiting; and a person who
      left before the route, during the permission check, just after it or half-way is no `error` line. Before: six of its seven tests failed.
    - `apps/server/test/http/packageDownloadFaults.int.test.ts`: a content type's file that cannot be
      opened, a stored file that fails or closes early, a stored file that is missing, a content type's
      file removed from the disk and a stored file its author removed during the download each end that
      download alone, with exactly one `error` line that names why and no unhandled error. Where the test
      blocks or removes a real file, the line is also held to name neither the file, the activity nor the
      account, and in all cases but the missing stored file the server is shown to keep answering. An
      error with the status of a refusal that arrives after the first bytes ends the download in the same
      way, with one `error` line that names neither the file, the activity nor the account. Before: uncaught errors, a download that
      waited without end, streams left open, and no `error` line for a file that was gone.
    - `apps/server/test/http/packageDownload.int.test.ts`: the package holds the same entries as the one
      Lumi's exporter writes by itself; a learner, a stranger and an unknown activity get the same refusals
      as before; a package that is over without bytes is the ordinary error; and at most a few files are
      open at once, which fails if a later version of Lumi's package stops asking for its files through
      the views. Before: the last one failed.
    - `apps/server/test/h5p/packageFileStream.test.ts`, `PackageFailedError.test.ts` and
      `permissionCheckedExporter.int.test.ts` (the editor's limit on the length of a file path reaches the
      exporter of each download).
    - `apps/server/test/http/userFileSenders.test.ts` reads the server's code and fails if a file under
      `src/http` hands a response to the exporter; `apps/server/test/http/ownAnswerHeaders.int.test.ts`
      now also holds `nosniff` (the header that stops a browser from guessing a file's type) on each
      of the refused addresses it asks for, the download among them.
    - With the files opened at once again, 7 tests failed; without the closing, 2; without the listening,
      4; with the route waiting for the exporter to return before it sends, 1.
  - **Reviews.** An independent checker read and ran the build, then three read-only reviewers read the
    corrected change (line by line with the removed behaviour and the callers; the tests and the house
    rules; security), and an independent checker read and ran each round of corrections.
    - *The checker of the build:* a file that was gone when its turn came (the storages report it with the
      status of a refusal) cut the download and was logged below the `error` level. Corrected: every error
      of a file of the package is the fault above. One test depended on timing: it counted the `error`
      line of the test before it (it failed 7 of 40 runs with every processor busy, and 0 of 40 after).
      The route waited for good on a package closed without bytes and without an error. Corrected, with a
      test. The route's header claimed more about the download's headers than a test held. Reworded.
    - *The test review:* the tests of a person who leaves waited for a later request, not for the route of
      the request they had left, so they could pass by luck: with `sendStream` changed to report every
      departure as an error, some still passed. Corrected: the test support now waits until that route's
      handler has settled (`apps/server/test/support/routeSettling.ts`); with the same change all four
      fail in 10 runs of 10. The test that reads the server's code did not see two other names by which
      the exporter can be called.
      Corrected. No test held that the editor's path-length limit reaches the exporter. Added. Three waits
      had a shorter limit than the others. Corrected.
    - *The security review:* nothing important. The Download permission is still asked before any file is
      listed or opened, the views lose no check of the real storages, and an ltik (the token of a Canvas
      launch) is refused as before. It asked that an error with the status of a refusal that arrives
      after the first bytes be a fault too (no path does that today), and that the decision say what
      happens when a content type is updated during a download. Both done.
    - *The line-by-line review:* no finding.
    - *The second read of the papers* (two readers, one against the code and one against the writing
      rules): in three places the papers claimed more than the tests show (which cases check the log
      line, and which check that the server keeps answering); two requirement rows of the server README
      each missed a test, they missed three source files between them, and one listed a file that does
      not carry its requirement; «as before» stood in the README and the threat model, which describe the present; the
      decision said the permission is asked «before anything else», while the exporter first looks up
      that the activity exists; «the library» meant Lumi's exporter in one header and one test title; the
      runbook did not name the fault's one word, and the upgrade page did not name the test that holds
      the layer. All corrected, and the corrections read once more.
    - *Left as they are, with the reason:* the fault's one word is read only from three fields in
      which programs keep a fixed identifier, and its form is checked; no error on this path puts an
      author's text there. Two lines
      are held by no test of their own and are second safeguards: the registered stream's own wrapping of
      its error (the route wraps every late error as well), and the route's check that the package's
      stream was not closed while it waited.
  - **The browser tests' three runs.** No browser test is new or changed, so the rule does not apply. The
    new test files that use the real services ran three times as written, and the leaving tests 30 times
    with twice as many busy loops as processors; all passed.
  - **Documents.** D-227 (written first); NFR-002 and NFR-006 have their amendments in spec 00; the threat
    model has a new row, T-116, and residual risk 9 names it; the server README's module map and
    requirement rows; the runbook's paragraph on the request log says how a cut package download is
    read; the upgrade page (`docs/handoff/lumi-path.md`) names the test that holds the layer; the
    hand-off index counts D-227; the headers of the new and changed files; the
    assurance papers' pointers into this file follow its moved lines; this entry, the status row and
    «Planned next». No row of `docs/assurance/compared-with-h5p.md` changes: no file this repository holds
    shows how H5P.com treats a package download that is cancelled, and the paper states only what one
    shows. No row of `docs/privacy/DPIA-INPUT.md` changes: no personal data is involved. No text for users
    changes.
  - **The package itself is unchanged.** A real Course Presentation with its content types, downloaded
    before and after the change: the same number of entries, the same number of bytes, and entry lists
    that are equal byte for byte. Writing it took about 1.0 to 1.3 s before and 1.7 to 1.9 s after on this
    machine, because the files are now looked up one after the other; the first bytes come as quickly as
    before.
  - **The check: the full gate's local half (D-216).** The whole server suite, the whole end-to-end suite
    and the Docker smoke test are GitHub's: the step changes none of the test support every server test
    starts from (the new support files are used by the new test files, and one of them,
    `test/support/openedStorageFiles.ts`, also by `test/http/abandonedDownloads.int.test.ts`, whose count
    of the storage client's connections moved there;
    `test/support/capturedLogger.ts` and `test/support/openFiles.ts` change in their headers only) and
    nothing in the image. Of the server project, the folders of the code the step changes ran here.
  ```text
  $ npm run build                                      exit 0
  $ npm run typecheck                                  exit 0
  $ npm run lint && npm run format:check && npm run lint:css
                                                       exit 0 (all matched files use Prettier code style)
  $ npm run check:filesize && npm run content:check && npm run tokens:check
                                                       exit 0
  $ npm run privacy:inventory-check && npm run privacy:dpia-check
                                                       22 models, 183 fields; the DPIA input and the DPO's brief agree
  $ npm run check:pins                                 6 manifests, every version is pinned exactly
  $ npm run check:lockfile                             951 packages, each from registry.npmjs.org with a sha512 checksum
  $ npm run check:licences                             447 production packages, all GPL-3.0-compatible
  $ npm run check:workflows                            4 workflows; actions by commit, service images by digest
  $ npm run check:audit                                2 high/critical advisories, all covered by reviewed exceptions
  $ npm run sbom -- --check                            docs/assurance/sbom.cdx.json is current
  $ npm run boot-check --workspace apps/server         H5P engine configured (h5pCoreApi 1.28)
  $ node tools/deploy-check/checkDeployFiles.mjs       the deploy files are as D-110, D-134 and D-144 set them
  $ npm run libraries:check                            exit 0
  $ npm run docs:api                                   first run: exit 4 (one signature of
                                                       `src/h5p/packageFiles.ts` had no description); the type
                                                       got a name and a description; then exit 0, with typecheck,
                                                       lint and the step's ten test files (68 tests) run again
  $ npm run pointers:fix                               every pointer points at its recorded text
  $ npm run doc:history-allowance                      the allowance list is at today's counts
  $ npm run doc:lint                                   12 checks passed
  $ npm run spec:trace -- --check --done-through=S6    137 requirements, traceability up to date
  $ node tools/spec-site/buildSpecSite.mjs --check     up to date (after this entry)
  $ npx vitest run --project tools --project web --project api-contract --project design-tokens --project hvl-h5p-theme
                                                       405 files passed; 3793 tests passed
  $ npx vitest run <the new test files, as first written> on the code as it was
                                                       the leaving tests: 6 of 7 failed; the fault tests: 4 of
                                                       5; the package tests: 1 of 4; the new case of the test
                                                       that reads the server's code failed
  $ npx vitest run <the same>, one part of the repair taken out at a time
                                                       the files opened at once: 7 failed; the closing: 2; the
                                                       listening: 4; the route waiting for the exporter to
                                                       return: 1; `sendStream` reporting every departure as an
                                                       error: the four log tests of a person who left, in 10
                                                       runs of 10; the exporter given the permission system
                                                       alone: the path-length test
  $ npx vitest run <the new test files that use the real services>, three times, and the leaving tests 30
      times with every processor busy                  all passed
  $ npx vitest run apps/server/test/http apps/server/test/h5p apps/server/test/server
      --exclude '**/*.browser.int.test.ts'             20172 tests: 20170 passed, 2 failed (both in
                                                       test/server/main.smoke.test.ts: this machine's `.env` has
                                                       WEB_APP=dev, as step 107's entry records)
  $ WEB_APP=off npx vitest run apps/server/test/server/main.smoke.test.ts
                                                       4 tests passed (GitHub's setting)
  $ npx vitest related --run <packageFileStream.ts, packageFiles.ts, PackageFailedError.ts,
      permissionCheckedExporter.ts, packageDownloadRoutes.ts, contentRoutes.ts, createH5pRouter.ts>
                                                       187 files; 1014 tests passed
  $ LIVE_TARGET=mock npm run test:live                 6 files passed; 36 tests passed
  $ npm run test:a11y                                  31 files passed; 726 tests passed (31 minutes)
  $ npm run a11y:report                                the report is unchanged
  ```
