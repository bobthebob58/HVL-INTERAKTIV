# Evaluator Guide

This guide is for people who review HVL Interaktiv without having built it: ALU's learning designers (ALU is HVL's
unit for the development of learning and teaching), the Canvas administrators of TeCopp (HVL's Canvas team), security
and privacy reviewers, examiners and external code reviewers. It explains how to check, efficiently and independently,
that the code does what the specifications promise. The [GLOSSARY](GLOSSARY.md) explains the terms and abbreviations;
a Q number (such as Q17) is an open question in [PROGRESS.md](../PROGRESS.md), and a limitation number is an item of
the numbered list in §6.

**What there is to check.** The server (`apps/server`) runs the H5P engine with the ten content types, the permission
system, learners' saved progress and the upload checks behind its own routes. Teachers sign in to the portal with
Feide (the national login service for Norwegian education); Canvas opens the tool through LTI 1.3 (Learning Tools
Interoperability) launches and Deep Linking (Canvas's activity picker) with the ltijs 7 library, and both kinds of
visitor become one `Principal` (the server's record of who a request acts for). Canvas and Feide are tested only
against the mock platform in `tools/mock-platform` (limitation 5). The web app (`apps/web`, Next.js served inside
Express) has the activity pages, the publish flow with the check before publishing and the Canvas page `/app/play`,
styled with HVL's design tokens (`packages/design-tokens`); the server injects the HVL H5P theme
(`packages/hvl-h5p-theme`) into the H5P player and editor pages. The læringsdesign (learning design) studio (spec 04)
has the public guide and pattern catalogue on `/laeringsdesign`, with ALU's texts loaded from `content/` and checked
by `npm run content:check`; nine patterns that create a draft activity with marked guidance (`⟦…⟧`, rule
V-PLACEHOLDER); the **Læringsdesign** («Learning design») tab with outcomes, rationale, time and purpose, and the
alignment planner; co-authors, the content bank and copies on the **Deling** («Sharing») tab; and the pedagogisk mappe
(teaching portfolio) export as Markdown and as a tagged PDF. Its texts are drafts until ALU confirms them (Q17,
limitation 16). Its Canvas side is built in part: «Lag ny aktivitet» («Create a new activity») in Canvas's activity
picker opens the studio in the portal in a new tab. The link is offered only where the server's settings let that
Canvas link its accounts to Feide accounts and the web app runs; in HVL's Canvas that waits for a test launch to
confirm that the launch field `feide_login` carries the teacher's Feide user ID (Q4, D-201). The content bank in the picker and copying an activity in `/app/play` are not built (limitation 20). A learner's results travel from the
player page through the xAPI bridge to the server, and formative scores go to Canvas through the project's own AGS
(Assignment and Grade Services) client: a background worker sends the scores waiting in PostgreSQL about every 15
seconds. When Canvas asks it to slow down, answers with a server error or cannot be reached, the worker tries again
later, at most eight attempts within 24 hours; a score Canvas refuses for another reason, or one that runs out of
attempts, is marked failed, and an author can send it again from the **Poeng til Canvas** («Scores to Canvas») tab
for up to 30 days, while its encrypted Canvas user ID is kept. A score whose grade column was deleted in Canvas is
marked as such and is not sent again.
Teachers see insight on an **Innsikt** («Insight») tab, with groups under five hidden.
The yearly purge, data-subject requests, database roles, the Docker image with a separate files origin and ClamAV,
backups and the load harness complete the service. What only HVL can verify (limitation 23) is listed in the
[hand-off index](handoff/README.md); what changed when, with each check's output, is in [PROGRESS.md](../PROGRESS.md).

---

## 1. Orientation in 25 minutes

Prefer a browser? `docs/site/index.html` holds the same documents as one searchable page, with a
requirement explorer. Regenerate it with `node tools/spec-site/buildSpecSite.mjs`. To look at the pages with sample
data before reading anything, run `npm run preview:web` (the README's «Quick start»).

| Minutes | Read | You will know |
|---|---|---|
| 3 | [README](../README.md) | What the service is and how the repository is organised |
| 6 | [Spec 00 §1–§4](specs/00-product-and-pedagogy.md) | Who it is for, the five user journeys, and the pedagogical principles |
| 2 | [GLOSSARY](GLOSSARY.md) | The Norwegian terms used in code and UI (*forarbeid*, *læringsutbytte*, …) |
| 4 | [DECISIONS](DECISIONS.md): D-001 to D-007 | The first seven decisions, which much of the code rests on: Node.js 24; the pinned H5P server; defences against that server's unpatched flaw with uploaded files (SVG, Scalable Vector Graphics, images are refused, D-155); library installation kept to admins; ltijs 7; Branching Scenario in place of Drag and Drop; and the two-tone focus ring. Search the log for any other decision number a page cites |
| 3 | [apps/server README](../apps/server/README.md): «Purpose» and «How to run» | What the server does and how to run it against the mock platform; its «Key flows» diagrams (start-up, Feide login, LTI launch, Deep Linking) are there when you need them |
| 3 | [assurance/README.md](assurance/README.md) | For security and privacy reviewers: what HVL IT is asked to allow, what no person has reviewed yet, and where the threat model and the data protection impact assessment (DPIA) input are |
| 2 | [content/README.md](../content/README.md) | What ALU edits without code (phases, guide, patterns, mappe template and criteria) and how `npm run content:check` catches mistakes; the review packet for ALU is [reference/alu-review-s5.md](reference/alu-review-s5.md) |
| 2 | [TRACEABILITY](TRACEABILITY.md) | Which requirements are planned, in code or tested |

**To see it run**: set up the services, the H5P files and `apps/server/.env` as for `npm start` (§3; `.env.example`
already holds the mock's values and `WEB_APP=dev`). The content-type packages from the H5P Hub (H5P's online registry
of content types) are not in the repository (Q10), so install the ten real content types first:
`npm run h5p:fetch-libraries` fetches them, and the libraries they need, from GitHub at the commits the project pins
(mostly H5P's own repositories), then
`npm run seed:libraries -- var/h5p-real/packages` installs them (D-078). Then start `npm run mock:platform` in one
terminal and run `npm start` in another. The mock Canvas home page (`http://127.0.0.1:4100/`) offers demo
launches into the tool, and the start page (`http://localhost:3000/`) offers Feide login against the mock Feide. Sign in (the mock Feide signs in
its `author`), create an activity at `/aktivitet/ny`, save it and publish it from **Sjekk og publiser** («Check and
publish»); the mock Canvas can then launch it by the ID in its address (`/aktivitet/<id>`) or place it through Deep
Linking. With `WEB_APP=prod`, run `npm run build` first. The e2e tests (`npm run test:e2e`) create their own
activities and show the whole flows in a browser. Details:
[tools/mock-platform/README.md](../tools/mock-platform/README.md).

**The studio**: with the server running as above, `/laeringsdesign` shows the guide, the phase matrix and
the pattern catalogue to anyone, signed in or not, and each pattern has a page `/laeringsdesign/monster/<id>` (for
example `fa-video`). Signed in as the mock `author` (HVL staff), «Lag frå dette mønsteret» («Create from this
pattern») creates a draft and opens its **Rediger** («Edit») tab; the activity page also has the **Læringsdesign**
and **Deling** tabs. Give a few activities a course code, a phase and outcomes, then open `/laeringsdesign/planlegg`
(the planner), list a published activity shared with HVL in the bank from its **Deling** tab and open
`/laeringsdesign/innhaldsbank`, and choose activities on `/mappe` to download the portfolio as Markdown and as PDF. The PDF needs a Chromium the server can start:
`npx playwright-core install chromium` (or `PDF_BROWSER_EXECUTABLE`), and, in a container that runs as root, the
development-only `PDF_ALLOW_NO_SANDBOX=true` in `apps/server/.env` (D-096); without it the PDF button answers that the
PDF is unavailable and points to the Markdown file, which always works. A banner on the studio pages says their
texts are drafts until ALU confirms them (Q17).

---

## 2. Checking one requirement end-to-end

Every requirement has an ID such as `SEC-001`. The same ID appears in the spec heading, in the
code (`Spec:` header or `@spec` tag) and in test titles (`[SEC-001] …`). To verify one:

```bash
# 1. Read what is promised (statement, acceptance criteria, verification method)
grep -n "SEC-001" docs/specs/*.md

# 2. Find the implementation and read its module header: what, why, invariants, tests
grep -rln "SEC-001" apps packages tools --include=*.ts --include=*.tsx

# 3. Run exactly the tests that claim to prove it
npx vitest run -t "SEC-001"

# 4. Confirm the matrix agrees and nothing references an unknown ID
node tools/spec-trace/specTrace.mjs --check
```

Things to judge as you go: Do the acceptance criteria in the spec match what the test actually
asserts? Does the module header's *Invariants* section match the code? Is every `SECURITY:`,
`PRIVACY:`, `A11Y:` and `PEDAGOGY:` comment justified?

**"Tested" is not "verified" for the two manual requirements.** [TRACEABILITY](TRACEABILITY.md) calls a requirement
*tested* as soon as one test title carries its ID. For `UD-031` and `NFR-003` that test is
`apps/server/a11y/accessibilityDocs.a11y.test.ts`, a check of documents. It proves that the manual protocol scripts
J1–J4 for the five set-ups `UD-031` names, that the `NFR-003` matrix names every browser and screen reader of the
requirement and only suites that exist, and that every file in `docs/accessibility/results/` has a dated name. It
does not prove that anyone has run the protocol, that a browser other than Chromium works, or that a screen reader
announces anything: it passes while the results folder holds no result. Both requirements are documented protocols
whose results HVL records (D-079); `UD-031`'s own check, a dated result file for the release, stays an open item in
[PROGRESS.md](../PROGRESS.md) until HVL's first run.

---

## 3. Commands

| Command | What it proves |
|---|---|
| `node tools/spec-trace/specTrace.mjs --check` | Specs are internally consistent; traceability is current |
| `node tools/spec-site/buildSpecSite.mjs --check` | The spec website matches the Markdown |
| `docker compose up -d` | PostgreSQL, Redis and an S3 emulator start locally (D-023). The mock Feide and mock Canvas (`tools/mock-platform`) are not compose services: tests start them in-process, and `npm run mock:platform` runs them for manual use (D-049) |
| `npm ci && npm run db:generate --workspace apps/server && npm run typecheck` | The monorepo installs and compiles from a clean checkout; the Prisma client is generated, not committed |
| `npm run build` | Builds `apps/web` (Next.js) and regenerates the token and theme files; needed before `WEB_APP=prod`, the e2e flows that use the web app and `npm run test:a11y` |
| `npm run typecheck && npm run lint` | Types and lint |
| `npm run doc:lint` | The Documentation Standard, checked by machine (`DOC-001`–`003`, `005`–`010`, `013`, `014`; `DOC-004` is `spec:trace`, `DOC-011` the commit-msg hook) |
| `npm run privacy:inventory-check` | The data inventory matches the database schema (`DATA-001`) |
| `npm run h5p:fetch-core && npm run boot-check --workspace apps/server` | H5P client files are the verified 1.28 release; the engine would start (`H5P-001`); needs no services or `.env` |
| `npm test` | Unit and integration tests (Vitest). Generate the Prisma client first (row above). Integration tests also need `docker compose up -d`, `npm run db:migrate` and `apps/server/.env` copied from `.env.example` (D-023); they start the mock Feide and mock Canvas themselves. Browser tests need full Chromium (`npx playwright-core install chromium`, never `--only-shell`, D-065) |
| `npm run mock:platform` | A mock Canvas on `http://127.0.0.1:4100` and a mock Feide on `http://localhost:4200` start for a tool on `http://localhost:3000`, and the six `.env` lines that point the server at them are printed (D-049); Ctrl+C stops both. `.env.example` already holds these values for the fixed ports; paste the printed lines into `apps/server/.env` only after changing ports or IDs (the mock Feide refuses another client ID with `unauthorized_client`; [tools/mock-platform/README.md](../tools/mock-platform/README.md)) |
| `npm start` | The server starts: tsx runs `apps/server/src/server/main.ts` (no build step), which syncs `LTI_PLATFORMS`, re-encrypts platform keys, starts the cleanup jobs and listens on `PORT`. With `npm run mock:platform` running, `curl http://localhost:3000/healthz` answers `{"status":"ok"}` and `/lti/keys` the tool's public keys. Needs the setup of `npm test` plus `npm run h5p:fetch-core`; a bad configuration exits with code 1 and names the variables, never their values (`NFR-002`) |
| `npm run test:e2e` | Chromium flows against the whole server and the mock platform (D-065), in CI too. **Launch, Deep Linking and sharing**, on a synthetic content type (limitation 3): launch → play → answer → reopen in the cross-site Canvas iframe with third-party cookies blocked (checked by a canary), once with stock Chrome's partitioned frame storage and once with frame storage blocked (LTI Platform Storage), plus our error page when neither is available (`ltiIframe.e2e.test.ts`); the same launch as a browser that sends no fetch metadata makes it, taken with the `Origin` the browser sets on the last step and refused with a `null` one (`ltiLaunchOwnPage.e2e.test.ts`, D-141); the Deep Linking round trip, whose signed answer the mock Canvas accepts with a line item (`deepLinking.e2e.test.ts`); portal Feide login, sharing with the CSRF token, and logout through Feide (`portalSharing.e2e.test.ts`); a form that was open when the login ended, which says that nothing is saved and can be saved once the same person has signed in again, and never for somebody else (`editorNewLogin.e2e.test.ts`, AUTH-003, D-249); and the owner edits and saves in the H5P editor inside the cookie-less Canvas iframe with the Bearer ltik (`ltiEditor.e2e.test.ts`). **Editing and publishing**: on the built web app with the real content types, a Feide author is refused without a reason and then publishes despite a validator error with one, which stores one ValidationAcknowledgement and leaves no reason in the audit or the log (`publishWithReason.e2e.test.ts`, PROD-003, UD-022); the teacher's Canvas page `/app/play` with Spel («Play») and Rediger («Edit»), where frame storage is blocked (LTI Platform Storage), saves from the editor inside its chrome with the teacher's ltik as Bearer, with no Set-Cookie from the tool and no ltik in any frame address (`appPlayEditor.e2e.test.ts`, LTI-006, LTI-003); «Rediger bilete» («Edit image») turns, crops and saves a saved picture, drawn and exported from the files origin (`editorImageTool.e2e.test.ts`, H5P-001, SEC-004, D-153); the editors of the ten types, and a piece pasted from another activity, ask for every uploaded file on the files origin and for none on the app origin (`editorFilesOrigin.e2e.test.ts`, SEC-004); on «Last opp» («Upload») in H5P's editor a package that needs another minor version is refused by name in Nynorsk, and one that fits opens in the form, is saved as the author's draft and installs nothing (`importPackage.e2e.test.ts`, SEC-003, D-195); an Etterarbeid («Post-work», the phase after a session) draft published on its tab shows the two suggested repetition dates, in a browser of another time zone, and «Lag ein kopi» («Make a copy»), pressed with the keyboard, opens the author's draft copy (`repetitionSuggestion.e2e.test.ts`, PROD-014, D-152); a page left open by one teacher saves nothing after another teacher signs in in the same browser, and says so (`sessionChanged.e2e.test.ts`, AUTH-003, D-177); a menu link, Back and Forward make the browser ask before unsaved work in the editor is left, and «no» keeps the text (`unsavedWork.e2e.test.ts`, UD-006, D-248); and a student's saved progress in an activity placed in Canvas survives an archive: the teacher archives it on **Deling**, where the question names the one Canvas course; the student then sees «Ikkje tilgjengeleg» («Not available»); the teacher restores it from «Arkivert» («Archived»), and the student is back with the saved answers (`archiveInCanvas.e2e.test.ts`, PROD-016, LTI-006, D-181). **The test bed**: a failed step names itself, what failed before it (ltik redacted) and whether another process removed its rows (`flowRecord.e2e.test.ts` tests this); a closed test bed removes what it created and keeps an account an earlier run left (`testbedCleanup.e2e.test.ts`). **The studio**, on the built web app: J1's portal part from the filtered catalogue through a pattern, a filled placeholder and the learning design to publishing with reasons (`patternToPublish.e2e.test.ts`); a colleague's copy from the content bank (`bankDuplicate.e2e.test.ts`); both mappe downloads with nothing stored (`mappeDownloads.e2e.test.ts`); and a confirmed reset of a Canvas student's saved progress (`safeEditReset.e2e.test.ts`). **Results and insight**: a Canvas student's right answer through the xAPI bridge, the grade queue and the worker to the mock Canvas's gradebook, and a portal preview that stores nothing (`xapiToCanvas.e2e.test.ts`, `xapiPortal.e2e.test.ts`); a «Kolonne» (H5P.Column) that ends with a Summary, one group right and one wrong, a «Kolonne» whose tasks are done in two launches, and a «Kolonne» with a video without a submit screen that the student leaves alone, each with the right score in the gradebook (`columnScoreToCanvas.e2e.test.ts`, LTI-012, D-240, D-241); the teacher's **Innsikt** tab in `/app/play` showing six learners of one course, two of another course as «< 5», a learner refused and another course's teacher kept to their own course (`insightInCanvas.e2e.test.ts`); five Canvas learners who answer a Single Choice Set in the real player, after which the teacher's view has a row and a distribution for each question of the set (`singleChoiceSetInsight.e2e.test.ts`, INS-002, INS-003, D-151); and five Canvas learners who play the real Branching Scenario in the player, back through its loop to a decision, after which the teacher's view through the API and the author's **Innsikt** tab in the portal show each decision's first choices and how many chose again (`branchingInsight.e2e.test.ts`, INS-004, LTI-010, D-154). **Files and learners' rights**: the player's files from the files origin with no cookie, ltik or Referer, and a crafted SVG still in storage that never runs (`filesOrigin.e2e.test.ts`); a learner's export and erasure and the yearly purge through the operations CLIs, on what a real launch stored (`learnerDataRights.e2e.test.ts`). **The journeys of spec 00 §3**, in part (D-101's amendments): J1's Canvas half, a portal activity placed as an assignment and its score in the gradebook (the portal half is `patternToPublish` and `publishWithReason`; J1 whole from the picker is `pickerCreateNew`, below) (`journeyPlaceInCanvas.e2e.test.ts`); J1's steps 2 to 5 with the video pattern in the portal, where the editor opens with the Interactive Video skeleton, a pasted Panopto link is saved and the check then reports V-VID-CAPTIONS, with every request off the machine refused (`journeyVideoPattern.e2e.test.ts`, D-151); J2's steps 1–3 on a phone 320 px wide, resumed the next evening (`journeyPhoneResume.e2e.test.ts`; its step 4 is the manual protocol's); J3, where the tab writes an option's count, not the share the journey's second step names (`journeySeminarInsight.e2e.test.ts`); J4's Markdown export (`journeyPortfolio.e2e.test.ts`); J5's first step only, ALU's edit of the content files (`journeyGovernance.e2e.test.ts`), its second step being HTTP tests (`packageImport.int.test.ts`, `ajax.int.test.ts`) and a runbook procedure ([ops/runbook.md](ops/runbook.md) §2); and J1 whole from the Canvas picker, in full Chromium with third-party cookies blocked (D-201, D-202): «Lag ny aktivitet» opens the portal's catalogue in a new tab without the ltik, marked as from Canvas; the teacher signs in with Feide, makes an activity from a pattern, finds the pattern's guidance on **Rediger** and publishes. Back in the Canvas tab the list updates itself, marks the activity «Ny» («New») and chooses it; the teacher places it, the mock Canvas accepts the signed answer, and Canvas's **Rediger** shows the guidance too. A teacher whose Canvas account is not yet joined to Feide is told so; an update then finds nothing, and opening the picker again once joins the accounts and lists the activity (`pickerCreateNew.e2e.test.ts`, LTI-005, PED-012). **Help**: the Deep Linking picker as the page of Canvas's frame shows the header with Hjelp («Help»), and the player frame inside `/app/play` no second one (`pickerHelpLink.e2e.test.ts`, UD-013, D-146); «Har du problem med HVL Interaktiv?» («Having a problem with HVL Interaktiv?») from a portal page and from the Canvas page (a new tab), the form answered with the keyboard, and the mail link's address, subject and text, with the copy button (`problemReport.e2e.test.ts`, PROD-015, D-156). Needs the setup of `npm test`; the web app flows also need `npm run build` and `npm run h5p:fetch-libraries` (skipped without them locally, failing in CI). Run it without other test processes on the same database |
| `npm run test:a11y` | axe-core (WCAG 2.2 AA tags) on every web route, the server pages and the player and editor of all ten real types, in the light theme and with forced colours, plus reflow at 320 px, reduced motion, text spacing and 200 % zoom, keyboard walks (focus visible and not covered), target size, `lang` and first-party requests (`UD-030`, D-079). H5P's own findings are repaired at run time or listed in `apps/server/a11y/support/upstreamRegister.ts` (D-080). Every check also walks the studio's pages, signed in with seeded data (a pattern page, the planner with gaps, the bank, `/mappe` with a word count, the **Læringsdesign** and **Deling** tabs, a copy's page), plus keyboard scripts of the studio's journeys and the editor's save choice dialog with the page around it inert (`axeStudioViews`, `keyboardStudioJourneys`, `axeSaveChoice`), and the editor page with its notice about files that no longer exist (`axeEditorLostFiles`). Also the **Innsikt** tab (with «< 5» cells, the projection dialog and print) and the **Poeng til Canvas** («Scores to Canvas») tab (scores in every state, a keyboard retry), in the portal and in `/app/play` (`axeInsight`, `axeGradeSync`, and every view walk through `support/dataTabViews.ts`); the Deep Linking picker's no-score note on a graded placement (`axeServerPages`, `support/noScoreActivity.ts`); and a MultiChoice and a QuestionSet made in Nynorsk with HVL's language overlay, in the player and the editor (`support/nynorskActivities.ts`). And a Branching Scenario's decisions on the **Innsikt** tab (D-154), in the light theme and with forced colours, and at phone width without sideways scrolling of the page or a decision's table (`axeInsightBranching`). Needs `npm run build`, the real packages and Chromium; about 15 minutes; run it on its own |
| `npm run h5p:fetch-libraries` | Clones the ten content types and their dependencies at pinned commits, builds those without committed files and verifies every tree against `tools/h5p-libraries/libraries.manifest.json` (D-078); a cached checkout is reused only while its `HEAD` is still the pinned commit, which CI's cache of the checkouts relies on |
| `npm run tokens:check && npm run lint:css` | The committed token CSS matches `tokens.json`; no colour literal, upper case or justified text in any stylesheet (`UD-001`, `UD-002`, D-072) |
| `npx vitest run -t "UD-0"` | The tokens' contrast pairs, the theme inside H5P, the validator rules with their fixtures, the publish flow (`-t "PROD-003\|UD-022"`), the notices (`-t "PROD-011\|DATA-006\|DATA-011"`) and the pedagogical hints (`-t "PED-020"`) |
| `WEB_APP=dev npm start` | With `npm run mock:platform`: `/`, `/hjelp`, `/personvern` and, outside production, `/api/docs` (the OpenAPI document, `DOC-012`). Also the studio (§1, *The studio*): `/laeringsdesign` and a pattern page signed out, and signed in the planner `/laeringsdesign/planlegg`, the content bank `/laeringsdesign/innhaldsbank` and `/mappe`, whose Markdown and PDF downloads both arrive |
| `npm run content:check` | ALU's files in `content/` load exactly as the server loads them at start-up: phases, references, the guide in nn, nb and en (closed Markdown, same headings, markers and citations), the patterns and the mappe template and criteria. Every mistake is printed with its file, line and key, and the command fails; the `✓` line summarises what loaded (`PED-001`, `PED-011`, `MAPPE-002`, D-082). With the pinned content types installed (`npm run h5p:fetch-libraries`; CI always has them) it also checks each skeleton's library versions, keys and field lengths. CI runs it, and so does the pre-commit hook when a file under `content/` is staged. Needs no services |
| `npx vitest run -t "PED-0"` | The studio: phases and labels from content, the guide's node tree and its refusals, the catalogue filters in the address, the patterns on the real types, the **Læringsdesign** tab's routes and limits, the planner's gaps and the time and purpose learners see (`PED-001`…`PED-032`). Also `-t "PROD-001\|PROD-009"` (creating from a pattern; formative defaults), `-t "PROD-007\|PROD-013"` (co-authors, the bank and copies; the save choice and its reset) and `-t "MAPPE-"` (the portfolio; its PDF tests need Chromium). The integration tests among them need the services and the real packages |
| `npm run spec:trace -- --check --done-through=S<n>` | Every MUST requirement up to session *n* has a test |
| `npm run check:filesize` | No source file over 200 lines (`DOC-007`) |
| `npm run check:audit` | No unreviewed high or critical advisory in production dependencies; an exception is complete, dated at most 120 days ahead and written for its package (`SEC-007`, D-029, D-145) |
| `npm run check:pins && npm run check:licences` | Exact pins; GPL-3.0-compatible licences (`SEC-007`, `NFR-005`) |
| `npm run check:lockfile` | Every package of the lock file comes from the npm registry with a SHA-512 checksum; each install script is in the reviewed list, and npm refuses any other (`SEC-007`, D-145) |
| `npm run check:workflows` | The workflows name actions by commit and service images by digest, with a token that only reads (`SEC-007`, D-145) |
| `npm run docs:api` | Browsable API documentation builds with no warnings (TypeDoc; `DOC-002`) |
| `npx vitest run -t "H5P-002\|PROD-002"` | Only the ten types are creatable; DragQuestion is never offered |
| `npx vitest run -t "SEC-003\|H5P-011\|H5P-006"` | Non-admins cannot install libraries; every library change is audited; the permission matrix |
| `npx vitest run -t "SEC-001"` | An SVG is refused on both upload paths (by its name in any letter case; a package whole, with the file's name), SVG text under other names is refused, a library keeps its own `icon.svg`, and an SVG already stored is kept and served as a download a browser does not draw (the integration tests need the services) |
| `npx vitest run -t "AUTH-00"` | Feide login against the mock Feide: PKCE, state and nonce in a single-use login transaction, the ID-token checks, roles from the Groups API (failing closed), portal sessions and CSRF, data minimisation, and Canvas–Feide account linking (`AUTH-001`…`AUTH-005`). Needs the services |
| `npx vitest run -t "LTI-00"` | LTI 1.3 against the mock Canvas: launches and their refusals (foreign signature, replay, unknown deployment), ltijs storage on PostgreSQL, the cookie-less ltik transport, role mapping that never grants `admin`, Deep Linking with a JWT the mock verifies, resource links and course copy (`LTI-001`…`LTI-007`). Needs the services |
| `npx vitest run -t "PROD-004\|PROD-005\|PROD-006\|H5P-007"` | One 404 page for unknown, draft and invisible activities; placing activities in Canvas; sharing that applies at once, only for those who may edit; H5P AJAX and learner-state calls refused without an ltik or CSRF token, and signed content-file URLs. Needs the services |
| `npm run seed:libraries` | Installs the content types offline from the verified seed packages (`H5P-003`); needs the packages (Q7). `npm run seed:libraries -- var/h5p-real/packages` installs the real types that `npm run h5p:fetch-libraries` built (D-078) |
| `npm run privacy:dpia-check` | The DPIA input has its 13 sections, its §6 matches the Canvas developer key (privacy level, scopes, every placement's custom fields), its residuals R1…Rn are whole and every one cited exists, and the brief for the DPO's first meeting ([privacy/dpo-first-meeting.md](privacy/dpo-first-meeting.md)) sorts each residual into one theme (`DATA-005`, the document check of D-113) |
| `npx vitest run -t "DATA-0"` | The privacy operations: the yearly purge and its dry run (`DATA-003`), the production checks for TLS and the EEA (`DATA-004`), the DPIA check (`DATA-005`), the append-only audit (`DATA-007`), the data-subject CLI (`DATA-008`), the database roles on a throwaway database (`DATA-010`) and the xAPI fields (`DATA-012`); needs the services and a local PostgreSQL superuser for the role tests |
| `npm run --silent privacy:purge -- --dry-run` *(in `apps/server`)* | What the yearly purge would delete and write, as counts per table and year; nothing is deleted, and the run is audited (`DATA-003`, D-107, [ops/yearly-purge.md](ops/yearly-purge.md)) |
| `npx vitest run apps/server/test/privacy/operationsClis.int.test.ts` | The operations CLIs together, each through its npm script, on a database only they set up: `db:roles` (roles and the migrate step), a data-subject export, the purge's dry run and real run as `hvli_app`, then an erasure; every run audited with counts only (`DATA-010`, `DATA-003`, `DATA-008`, `DATA-007`) |
| `npm run deploy:check && npm run docker:smoke` | The deploy files keep D-110's rules (images by digest, uid 10001, no GitHub fetch, the CA only as a secret, the seccomp profile, the loader's cache off, a short health check, only `SYS_CHROOT` added back); then the image builds and the app stack (`deploy/compose.app.yml`, with its own clamd) starts: `/healthz`, every migration, the seeded types, pages from the image, an upload scanned by clamd (EICAR refused), the stored file for the player and for the editor and a fresh upload each served from the files origin with the sandbox policy and answered 404 on the app origin, the mappe PDF tagged A4 with æ, ø and å embedded and Chromium's sandbox seen in `/proc`, and the server's own start-up probe line (`NFR-007`, `SEC-006`, `SEC-004`, `MAPPE-004`; [ops/docker.md](ops/docker.md)). Needs Docker, about 8 GB free and 2.5 minutes; GitHub runs it in `.github/workflows/docker.yml` |
| `npx vitest run tools/ops` | The backup round trip on the local services: back up, wipe, restore and compare every table's count and an object's SHA-256; a tampered backup, a non-empty target and a backup that differs are refused or reported (`NFR-002`, [ops/runbook.md](ops/runbook.md) §6) |
| `npm run load:smoke` | k6 2.3.0 (by digest, in Docker) against the whole app on one node with the mock Canvas and the ten real types: 20 learners for 30 s, each a real launch, the player page with its assets, xAPI batches and state saves; exit 0 only when every threshold holds (`NFR-001`, D-114; `npm run load:full` is HVL's 200-learner run, [ops/runbook.md](ops/runbook.md) §8) |
| `npm run a11y:report -- --check` | The conformance report `docs/accessibility/WCAG-CONFORMANCE-REPORT.md` matches its sources (the 56 WCAG 2.2 A/AA criteria, axe-core's rules, the committed run summary, the protocol and the upstream register), with HVL's manual blocks kept byte for byte (`UD-040`, D-079's amendments) |
| `npx vitest run -t "H5P-008\|H5P-010"` | HVL's language overlay (D-111): the path resolver and merge keep every key H5P ships, `libraryStrings` included, for every real entry on the pinned libraries; a stale `en` is skipped; `content:check` refuses markup, a straight `"`, an unknown field or string and a changed English text; the start-up hands its texts to the engine; a real `nn` player names QuestionSet's and MultiChoice's controls in Nynorsk and a real `nb` editor shows the overlay's labels, while English is unchanged; the Panopto guidance in nn, nb and en (`H5P-010`). The browser tests need Chromium and the real types |
| `npm run test:live` | The live-contract seam (`apps/server/live/`, D-101): with nothing set, only its configuration and guard tests run (the checks are skipped); with `LIVE_TARGET=mock` (as in CI) every check passes against the mock Canvas and mock Feide; with the `LIVE_CANVAS_*` and `LIVE_FEIDE_ISSUER` variables it checks ALU's test Canvas and real Feide, which only HVL or the students can run ([handoff/canvas-acceptance.md](handoff/canvas-acceptance.md)) |
| `npx vitest run tools/issue-forms` | The pilot's GitHub issue forms, chooser and label list are valid for GitHub and in step with each other and with the tester guide: the privacy confirmation required, blank issues off, the ten types by their Nynorsk names, the protocol's set-ups, one repository in every link (`NFR-004`, `DATA-010`, D-101's amendments) |
| `NODE_USE_ENV_PROXY=1 npm run hub:check` | The Hub probe of spec 01 §7, run on demand: Hub registration status, the 15-character `local_id`, versions of the ten types |

---

## 4. Evaluation rubric

For each area: what *good* looks like, where to look, and the red flags that should fail a review.

### 4.1 Pedagogical fitness: does it help teachers help students learn asynchronously?
- **Good:** Teachers start from patterns (`PED-010`), not a blank list. Defaults are formative:
  retries on, no timers (`PROD-009`). Hints nudge towards short segments and explanatory feedback
  (`PED-020`). Insight answers "what should I address in the next session?" (`INS-002`, `INS-003`).
- **Look at:** `content/laeringsdesign/` (the guide, the phases and the nine patterns with their skeletons),
  `apps/server/src/learningDesign/patterns/`, `apps/server/src/validation/rules/*Hint.ts` and
  `placeholderRule.ts`, and the **Innsikt** tab on the activity page and in `/app/play` *(one activity, one
  context and one fixed period at a time, no separate page, D-101, D-106; the code is in `apps/server/src/insight/`
  and `apps/web/src/features/insight/`)*. In the studio: the guide on
  `/laeringsdesign`, whose research claims cite `references.yaml` (`PED-002`); each pattern's page, with when to
  use it, why it works and the times it asks of authors and students (`PED-010`); a new activity from a pattern,
  whose guidance «⟦…⟧» the check reports until the author replaces it (D-086); the **Læringsdesign** tab, which asks
  for outcomes and a rationale before publishing without blocking it (`PED-030`); the planner's gaps
  (`PED-031`); and the pedagogisk mappe, which turns that rationale into the author's own teaching portfolio
  (`MAPPE-002`). What ALU and the pilot teachers are asked to judge is listed in
  [reference/alu-review-s5.md](reference/alu-review-s5.md).
- **Red flags:** Thresholds without a `PEDAGOGY:` reference. Hints that *block* publishing. Insight
  that ranks individual students. Pattern text that is not editable without code (`PED-011`). A phase label
  written in code rather than read from `phases.yaml` (`PED-001`). A research claim in the guide or a pattern
  without a citation. A pattern whose skeleton turns retries or «Vis svar» off or sets a timer (`PROD-009`).
  Students' scores presented in the mappe as evidence of learning rather than as formative aggregates (`MAPPE-003`).
- **Best evidence:** Pilot results against the success measures in spec 00 §8, and ALU's review of the studio's
  drafts (Q17).

### 4.2 Accessibility (WCAG 2.2 AA and HVL house rules)
- **Good:** All colour comes from tokens, with a contrast test (`UD-001`). Feedback shows text and an
  icon (`UD-003`). Two-tone focus ring (`UD-004`). The validator blocks missing alt text and
  captions unless acknowledged (`UD-021`, `UD-022`). axe runs inside H5P iframes (`UD-030`). Manual
  screen-reader results are recorded (`UD-031`). The portfolio PDF is tagged, with an outline, a language and a
  title (`MAPPE-004`), and what Chromium cannot tag is checked by hand with PAC and NVDA (D-096, protocol J4).
- **Look at:** `packages/design-tokens/`, `packages/hvl-h5p-theme/`, `docs/accessibility/`.
- **Red flags:** Hex colours outside the tokens package. `outline: none` without a replacement.
  `!important` without a `WHY:` comment. `H5P.DragQuestion` creatable anywhere.

### 4.3 Security
- **Good:** Every SVG is refused on **both** upload paths (`SEC-001`). User files are served from a
  separate origin with `CSP: sandbox` (`SEC-004`). Non-admins can never install library code
  (`H5P-006`, `SEC-003`). An LTI launch never grants `admin` (`LTI-004`). The ltik is stripped from
  URLs and logs (`LTI-003`). Nonces are consumed atomically (`LTI-002`).
- **Look at:** `grep -rn "SECURITY:" apps packages`, `apps/server/src/security/`,
  `HvlPermissionSystem.ts`, `apps/server/src/lti/`.
- **Red flags:** `LaissezFairePermissionSystem` anywhere. `localStorage` holding an ltik. A
  `^`-ranged runtime dependency. An `npm audit` exception without an expiry date.

### 4.4 Privacy (GDPR)
- **Good:** Learners exist only as HMAC pseudonyms (`DATA-002`). No insight cell under *k* = 5 (`INS-006`,
  backed by a property test). Yearly purge with secret destruction (`DATA-003`). The data inventory
  matches the schema (`DATA-001`). Logs are redacted (`DATA-009`). No third-party requests (`DATA-011`). Staff names
  reach colleagues only through co-author search and the content bank, which `/personvern` says (D-090, D-091), and
  the portfolio export shows learners only as aggregates of at least *k* and stores nothing (`MAPPE-003`, D-095).
  Insight views end at the latest Oslo midnight and never cross 1 August, and Canvas's test student
  never counts (D-106's and D-102's amendments). Data-subject requests are a CLI that HVL operations run, audited
  with counts only (`DATA-008`, D-108). The app's database role can only append to the audit tables, and the
  analytics role reads *k*-suppressed views only (`DATA-010`, D-109). Production refuses clear-text connections and
  storage outside the EEA list (`DATA-004`). The request log names route patterns and a request ID only (`NFR-006`).
- **Look at:** `docs/privacy/` (the inventory, the DPIA input with its residuals R1–R46, the research-export design),
  `docs/ops/` (the runbooks), `apps/server/src/privacy/` (with `purge/` and `dsr/`), `apps/server/prisma/roles/`,
  `apps/server/src/config/connectionEncryption.ts` and `storageResidency.ts`, `apps/server/src/http/requestLog.ts`,
  `apps/server/src/insight/`, `apps/server/prisma/schema/`.
- **Red flags:** Learner names or e-mails in any table. An endpoint returning per-learner rows to
  teachers. `actor.name` or `mbox` persisted from xAPI. A learner key, identity hash, Feide ID or `sub` in an audit
  event, a CLI's output or a log line. A purge that selects rows by timestamp instead of their stored year (D-107).

### 4.5 Interoperability (Canvas and Feide)
- **Good:** A Playwright test passes with third-party cookies blocked (`LTI-003`). Deep Linking returns
  a valid signed JWT (`LTI-005`). AGS sync is durable, idempotent and visible to teachers (`LTI-012`).
  Feide roles follow the table in `AUTH-002`.
- **Look at:** `apps/server/src/lti/`, `apps/server/src/grades/`, `apps/server/src/auth/`, the mock platform in `tools/mock-platform/`.
- **Red flags:** Code that depends on a value marked *(verify)* in spec 02 that is neither confirmed nor listed as an
  open question in `PROGRESS.md`. Grade sync
  happening inside the request path.

### 4.6 Code quality and documentation
- **Good:** Every file has a module header that answers the five questions in the
  [Documentation Standard](DOCUMENTATION-STANDARD.md). Tests read as specifications. Files are under
  200 lines. Every decision is logged.
- **Red flags:** Files called `utils.ts` or `helpers.ts`. Comments that restate code. `TODO`
  without a session or requirement reference. Hard-coded UI strings.

---

## 5. Session gates

Each Claude Code build session ends with a deterministic gate. The gate must pass, and its output
must be pasted into `PROGRESS.md`, before the next session starts.
After the six milestone sessions, the check that each later step runs in the development container follows its risk
(§5.2, D-160); GitHub's own full check («Session gate», `ci.yml`) runs on every pull request.

| Session | Gate |
|---|---|
| S1 | `npm run typecheck`, `npm run lint`, `npm run doc:lint`, `npx vitest run` (services up), `spec:trace --check --done-through=S1`, the inventory, pin, licence and audit checks pass; the boot check logs Core 1.28 and hub-api.h5p.org (or a recorded R-01 fallback decision) |
| S2 | Only the ten types are creatable; non-admins cannot install libraries; SVG is refused on both upload paths (D-155); `--done-through=S2` passes |
| S3 | Every S1 and S2 gate command stays green; the mock-OIDC and mock-LTI integration tests pass (`-t "AUTH-00"`, `-t "LTI-00"`, and each S3 requirement on its own with `-t "\[<ID>\]"`); `npm run test:e2e` passes its three Chromium flows (D-065): the cookie-less Canvas iframe launch → play → resume with third-party cookies blocked, the Deep Linking round trip whose signed JWT the mock Canvas accepts, and portal sharing with logout; `npm start` against `npm run mock:platform` answers `/healthz` and `/lti/keys`; `--done-through=S3` passes; the still open *(verify)* items (Q3, Q4) and owner questions (Q12–Q15) are listed with the gate output |
| S4 | Every S1–S3 gate command stays green; `npm run build`, `npm run tokens:check`, `npm run lint:css` and `npm run h5p:fetch-libraries` pass; `npm run test:a11y` passes: no serious or critical axe violation on our own pages (web routes and server pages), and inside the player and editor of all ten types none beyond the registered upstream entries (D-080); contrast and validator tests pass (`-t "UD-0"`, `-t "PED-020"`, `-t "PROD-003\|UD-022"`, `-t "PROD-011\|DATA-006\|DATA-011"`, and each S4 requirement with `-t "\[<ID>\]"`); `npm run test:e2e` passes with the S4 flows; `--done-through=S4` passes; `WEB_APP=dev npm start` shows `/`, `/hjelp`, `/personvern` and `/api/docs`; what stays manual (`UD-031`, `NFR-003`) and the open owner items (Q2 logo and token confirmation, Q6 privacy text) are listed with the gate output |
| S5 | Every S1–S4 gate command stays green: among them `npm run build`, `npm run tokens:check`, `npm run lint:css`, `npm run h5p:fetch-libraries`, `npm run test:a11y` (now with the studio's pages and the editor's save choice dialog), `npm run test:e2e` (now with the S5 flows: pattern → publish, bank copy, both mappe downloads, safe-edit reset) and the S2–S4 `-t` filters; `npm run content:check` passes on the real `content/`; `npx vitest run -t "PED-0"`, `-t "PROD-001\|PROD-009"`, `-t "PROD-007\|PROD-013"` and `-t "MAPPE-"` pass, and so does each S5 requirement on its own with `-t "\[<ID>\]"` (`PED-001`, `PED-002`, `PED-003`, `PED-010`, `PED-011`, `PED-030`, `PED-031`, `PED-032`, `PROD-001`, `PROD-007`, `PROD-009`, `PROD-013`, `MAPPE-001`, `MAPPE-002`, `MAPPE-003`, `MAPPE-004`); `npm run spec:trace -- --check --done-through=S5` passes; `WEB_APP=dev npm start` against `npm run mock:platform` shows `/laeringsdesign`, a pattern page, the planner, the content bank and `/mappe`, and both exports (Markdown and PDF) download; the ALU and pilot review is recorded as requested and open (Q17, D-100, packet [reference/alu-review-s5.md](reference/alu-review-s5.md)), and the other open items are listed with the gate output: the bank consent text (ALU and HVL legal), the manual PDF check with PAC and NVDA, the Canvas side of the studio (S6, D-098), results in the mappe (S6, D-095), and Chromium with æøå fonts in the S6 image (D-096) |
| S6 | The full form (D-113), **run in parts of under 2 hours**, each a tracked background task, with the output saying which part ran where (here, or GitHub CI's run on the gate commit, cited by its run ID). **Every S1–S5 gate command stays green:** `npm run typecheck`, `lint`, `format:check` and `lint:css`; `npm run doc:lint` and `check:filesize`; `npm run check:pins`, `check:licences` and `check:audit`; `npm run privacy:inventory-check`; `npm run h5p:fetch-core`, `h5p:fetch-libraries` and `boot-check --workspace apps/server` (Core 1.28 and hub-api.h5p.org); `npm run build` and `tokens:check`; `npm run content:check`; `npm run spec:site -- --check` and `docs:api`; `npx vitest run` with the services up (`npm test`); `npm run test:e2e`, now with the S6 flows and the five user journeys of spec 00 §3 (J1's Canvas half without «new from a pattern», which passes to the students, limitation 20); `npm run test:a11y`, now with the **Innsikt** and **Poeng til Canvas** tabs in the portal and in `/app/play`, the picker's no-score note and activities made in Nynorsk with HVL's language overlay; the S2–S5 filters (`-t "H5P-002\|PROD-002"`, `-t "SEC-003\|H5P-011\|H5P-006"`, `-t "SEC-001"`, `-t "AUTH-00"`, `-t "LTI-00"`, `-t "PROD-004\|PROD-005\|PROD-006\|H5P-007"`, `-t "UD-0"`, `-t "PED-020"`, `-t "PROD-003\|UD-022"`, `-t "PROD-011\|DATA-006\|DATA-011"`, `-t "PED-0"`, `-t "PROD-001\|PROD-009"`, `-t "PROD-007\|PROD-013"`, `-t "MAPPE-"`); and every S3–S5 per-ID run. **S6's filters:** `npx vitest run -t "LTI-01"`, `-t "INS-0"`, `-t "DATA-0"`, `-t "NFR-00"` and `-t "H5P-008\|H5P-010"`. **Each S6 requirement on its own**, `npx vitest run -t "\[<ID>\]"`, every run selecting at least one test: `LTI-008`, `LTI-010`, `LTI-011`, `LTI-012`, `LTI-013`, `INS-001`, `INS-002`, `INS-003`, `INS-005`, `INS-006`, `INS-007`, `INS-008`, `INS-009`, `INS-010`, `PROD-010`, `DATA-003`, `DATA-004`, `DATA-005`, `DATA-007`, `DATA-008`, `DATA-010`, `DATA-012`, `NFR-001`, `NFR-002`, `NFR-006`, `NFR-007`, `H5P-010`, `SEC-006` and `UD-040`, and the two S2 requirements S6 rebuilt, `SEC-004` (the files origin) and `H5P-008` (the language overlay); the S6 IDs not built have no run and are listed so: `INS-004` (deferred by D-115) and `LTI-009` (a design note only, D-101, [handoff/dynamic-registration.md](handoff/dynamic-registration.md)); `PROD-014` was built after the gate (D-152) and has tests in the web project, the end-to-end suite and the accessibility suite. **IDs tested only in the accessibility suite** run as `npm run test:a11y -- -t "\[<ID>\]"`: `NFR-003` and `UD-031`, whose document check is `accessibilityDocs.a11y.test.ts` (their root runs select only the issue forms' checks); no S6 ID is tested only there (2026-11-05), and the S6 IDs that also have accessibility tests (`INS-003`, `INS-008`, `LTI-012`, `PROD-010`) run in the full `npm run test:a11y`. The AGS tests against the mock Canvas pass within `-t "\[LTI-012\]"` (success, 5xx retry, 404 orphaned, idempotency, coalescing, the token round trip). The live-contract seam passes skipped (`npm run test:live`) and against the mocks (`LIVE_TARGET=mock npm run test:live`). The real-clamd tests pass against a clamd with `AlertExceedsMax` and `AlertEncrypted` on (`CLAMAV_TEST_HOST`, [ops/clamav.md](ops/clamav.md)), and `npm run load:smoke` passes every threshold (`NFR-001`). `npm run spec:trace -- --check --done-through=S6` passes. **Docker:** `npm run deploy:check` and the smoke `npm run docker:smoke` (`deploy/smoke/dockerSmoke.sh`: the image builds, the app stack with its own clamd starts, an upload is scanned and served from the files origin, the mappe PDF prints with æ, ø and å under Chromium's sandbox) pass here, and GitHub's `.github/workflows/docker.yml` passes on the gate commit, cited by its run ID. **The conformance report:** the gate's full accessibility run is recorded (`npm run a11y:report -- --run`, or `-- --from-run=<dir>` for a run made with `A11Y_REPORT_DIR`, as [tools/a11y-report/README.md](../tools/a11y-report/README.md) shows), which rewrites the committed run summary and the report's automated parts and keeps HVL's manual blocks byte for byte; `npm run a11y:report -- --check` then passes. **The DPIA input:** `npm run privacy:dpia-check` passes. **The document checks** for `DATA-004` (the deployment checklist, [ops/runbook.md](ops/runbook.md) §9), `DATA-005` (the DPIA input), `DATA-010` (the database roles), `NFR-002`'s restore drill (runbook §6) and `UD-040` (the 56 verdicts) are listed with the output as *verified by document review, not by HVL until HVL acts* (the table below). **The running server:** `WEB_APP=dev npm start` against `npm run mock:platform` answers `/healthz` and `/lti/keys`, shows the S4 and S5 pages and both mappe downloads, and after a launch from the mock Canvas the **Innsikt** tab and **Poeng til Canvas** in `/app/play` and on the activity page. **Listed as open with the output:** Q2–Q8, Q13, Q15, Q17 and Q18–Q21 (D-113 and its amendment), with the questions S6 raised since (Q22–Q30); the confirmation against HVL's real Canvas and Feide (`npm run test:live` with the `LIVE_*` variables and [handoff/canvas-acceptance.md](handoff/canvas-acceptance.md)); the 200-learner load test (`npm run load:full`); the restore drill on HVL's hardware; the manual assistive-technology run and the 56 verdicts (`UD-031`, `UD-040`); the DPO's review (Q6); and `docker.yml`'s first run on GitHub if the gate cites none (limitation 23). CI moves to `--done-through=S6` once the gate passes |

**How the privacy and operations requirements are verified.** Some can be checked here only as documents or as
start-up refusals (D-113): they are *verified by document review and by these tests, not by HVL until HVL acts*, and
the gate output in `PROGRESS.md` lists them so (limitation 23).

| Requirement | Verified here by | Not verified until |
|---|---|---|
| `DATA-003` Yearly purge | `-t "\[DATA-003\]"`: the purge with time travel at 31 July, 1 August and 31 August in Oslo time, the dry run, idempotency, the current year untouched, a login that races it (`test/privacy/purge/`, `test/auth/identity/accountPurgeRace.int.test.ts`), and the CLI's real run on a fresh database (`operationsClis.int.test.ts`) | HVL operations destroy the ended year's pseudonym secret ([ops/yearly-purge.md](ops/yearly-purge.md), step 4) |
| `DATA-004` Data in Norway or the EEA | `-t "\[DATA-004\]"`: production refuses clear-text database, Redis and S3 connections, storage outside the EEA list, a bucket variable that is not a plain bucket name (an access point or Outposts ARN would route past the list; `bucketNameProblems` in `test/config/storageResidency.test.ts`) and the AWS SDK's own endpoint variables (`test/config/`, `test/infra/s3Client.test.ts`, `test/server/main.smoke.test.ts`); `npm run db:roles` refuses a clear-text URL to a database on another host before it connects (`test/db/databaseRolesTls.test.ts`); the server's Redis client talks only to a Redis whose certificate Node trusts (`test/infra/redisEncrypted.int.test.ts`); document review of [ops/database-roles.md](ops/database-roles.md) | HVL names its hosting (Q5) and the deployment checklist ([ops/runbook.md](ops/runbook.md) §9) is ticked against the start-up line `deployment locations` |
| `DATA-005` DPIA input | Document review of [privacy/DPIA-INPUT.md](privacy/DPIA-INPUT.md); `npm run privacy:dpia-check` and `-t "\[DATA-005\]"` compare it with the developer key and the inventory | HVL's data protection officer has reviewed it (Q6) |
| `DATA-007` Audit | `-t "\[DATA-007\]"`: `purge.run`, `dataSubject.export` and `dataSubject.erase` with counts, years and fixed words only; the app role cannot change or delete audit rows (`test/db/databaseRoles.int.test.ts`, `auditAppendOnly.test.ts`); rows past 2 years go through one database function the app may run, and younger ones stay (`test/privacy/auditRetention/`, and `test/db/auditRetentionGrant.int.test.ts` for the grant, D-157) | Rows reach their 2 years in production (the first 2 years after a pilot starts); backups keep deleted rows 30 days (DPIA R27) |
| `DATA-008` Data-subject requests | `-t "\[DATA-008\]"`: export and erasure in two years and under both pseudonym variants, the operator check, the dry run, a failed or interrupted run, and both through `npm run privacy:dsr` on a fresh database | HVL's DPO approves the routine; a Canvas admin confirms how to read a user's `lti_id` *(verify)* |
| `DATA-010` Database roles | `-t "\[DATA-010\]"`: each role logs in to a throwaway database and may run only its statements; the migrate step (`views-down`, migration, `grants`); `db:roles` on a new database | HVL's database administrator runs `01-roles.sql` on the real database |
| `NFR-006` Request log | `-t "\[NFR-006\]"`: one line per request with the route pattern, status and duration, an `X-Request-Id` that a client cannot fill with text of its choice, and no ltik, learner key or activity ID in any line through a whole launch, play and xAPI batch (`test/http/requestLog*.test.ts`); the LTI error pages log their route pattern and a fixed code, never the path or a client's text (`test/lti/http/ltiErrorLog.test.ts`) | The reverse proxy's access log leaves out the query string (deployment checklist) |
| `NFR-001` Performance | `npm run load:smoke` (20 learners for 30 s, here: page ready p95 1.1–1.5 s against 3 s, API p95 22–27 ms against 300 ms, no failed request) and `-t "\[NFR-001\]"` (the k6 profiles, batches and summary in `tools/load/test/`); the phone journey times one learner's open from Canvas to a started activity, under 3 s on the test machine with no network profile (`e2e/journeyPhoneResume.e2e.test.ts`, D-151) | HVL runs `npm run load:full` (200 learners) on a node like production ([ops/runbook.md](ops/runbook.md) §8); Lighthouse on Fast 4G is not added (D-114) |
| `NFR-002` Availability, backups | `-t "\[NFR-002\]"`: the backup round trip and the restore's refusals (`tools/ops/test/`), the health check and clean start and stop (`test/server/`); document review of [ops/runbook.md](ops/runbook.md) §6 | HVL schedules the daily backup with its encrypted off-server copy and logs the restore drill each semester |
| `NFR-007` Docker | `npm run docker:smoke` here (on the integrated tree: passed in 155 s) and in GitHub's `docker.yml` ([run 42170423045](https://github.com/bobthebob58/HVL-INTERAKTIV/actions/runs/42170423045), with Chromium from Playwright's CDN and its SHA-256, and AppArmor's limit lifted on the runner); `-t "\[NFR-007\]"` (`tools/deploy-check`, `tools/h5p-bundle`) | HVL's runtime allows the seccomp profile and `CAP_SYS_CHROOT` (Q5) |
| `SEC-004` Files origin | `-t "\[SEC-004\]"`: headers, files-origin-only serving, expiry, other activities refused, CORS, the editor's own grants (`test/http/filesOrigin.int.test.ts`, `editorFiles.int.test.ts`), the page policies, and `e2e/filesOrigin.e2e.test.ts` in full Chromium (images and captions from the files origin, no cookie or ltik sent, a scripted SVG never runs); the image's smoke serves an uploaded file from `files.localhost` | HVL's DNS name and certificate for the files host (Q5, deployment checklist) |
| `SEC-006` Malware scanning | `-t "\[SEC-006\]"`: fail-closed on both upload paths against a fake clamd, the start-up rules, the clamd settings probe (strict and lax fakes); the real-clamd tests with `CLAMAV_TEST_HOST`, and against a clamd without the alert settings with `CLAMAV_TEST_LAX_PORT` (CI's `clamav` and `clamav-lax` services); `npm run clamd:check`; the image's smoke against the stack's clamd | HVL runs clamd with daily signatures and TLS ([ops/clamav.md](ops/clamav.md)) |
| `UD-040` Conformance report | `npm run a11y:report -- --check` and `-t "\[UD-040\]"` (`tools/a11y-report/test/`): every criterion present, manual blocks kept, no verdict without a dated HVL evaluation, a failed or partial run never recorded as passed | HVL/ALU run the manual protocol, set the 56 verdicts (each with a dated `**Evaluated by HVL:**` line, or the generator stops) and write the uustatus.no notes (`UD-031`) |

---

### 5.1 Two machines run the checks: the development container and GitHub

Every step is checked on two machines, which differ on purpose. What each has caught that the other did not is in
[assurance/how-it-was-built.md](assurance/how-it-was-built.md) §5.

| | The development container | GitHub (`.github/workflows/`) |
|---|---|---|
| **When** | Before a push, by the session that wrote the change | On every pull request and every push to `main`, and on `main` every Monday (`ci.yml`, `docker.yml`); the advisory check once a day (`audit.yml`); the weekly facts and OpenSSF Scorecard every Monday (`factory.yml`, D-185) |
| **What** | A milestone session's row of the table above; for a security repair step, its full gate or its targeted check, by its risk (§5.2) | Its own full check (the check «Session gate»: `npm test` and the other commands of `ci.yml`, in seven parts at the same time, D-161 and D-247), the image build with the app stack smoke test, and code scanning (CodeQL, D-150) |
| **Where the result is** | Pasted into `PROGRESS.md` by the session; nobody else saw the run | On the pull request, for anyone with access: each check passed or failed |
| **What it cannot run** | A few test files that need a privileged database or a kernel sandbox the container lacks; each step's gate output names them | Nothing is left out |

GitHub's result is the one that counts: the owner merges a pull request only when its checks are green.

**Why both.** The container answers in minutes while the work is being done. GitHub's runner starts from nothing
each time, so nothing left over from earlier work can help a test pass, and it is slower. A slower machine changes
only *when* things happen, never what the code does. That is its use: it exposes a test, or a piece of code, that
was right here by lucky timing. A browser test of the picture tool that read a list before the server's answer had
arrived failed only on GitHub, and so did one run of the test of the line the server logs after its event loop
stood still (`eventLoopWatch`, D-144), for the same kind of reason. The cost of such a find is time (GitHub's check
runs in seven parallel parts and takes about 20 minutes, the time of its longest part, D-247), not a risk to users.

**The rule that follows.** Before its first push, a new
or changed browser test (`*.browser.int.test.ts`, `apps/server/e2e/`, `apps/server/a11y/`) is run three ways
here: as it is, with every answer to the browser delayed by about 1.5 s, and with every processor busy. A test
that waits for the thing itself (an element, a stored row, an answer) passes all three. A test that waits a fixed
time, or relies on a helper's default wait of one second, fails one of them. A delayed run has found such a wait
before anything was pushed. One failure of the delayed run is not a fault of timing: a time limit shorter than the
page's delayed load. H5P's editor fetches 170 to 354 files each time it opens, six at a time, so with the delay it
needs 42 to 85 s where it otherwise needs under 2 s, and the browser tests that open it, or a page that frames it
or an Interactive Video, allow 30 to 60 s. Such a test stops at its wait for the page, which says nothing about
the lines after it.

**How a test waits (D-213).** A test waits for the condition it needs: the editor's own count of what is still
loading, the server's answer, or a poll with a deadline that fails the test when it runs out. To show that
something did *not* happen, a test makes a later thing happen and waits for that, or reads the cause (no request
reached the mock Canvas, no row was written). Where only time can show an absence, the wait is a named constant
with its reason beside it.

**The record of a failed end-to-end run (D-214).** When a step of an end-to-end flow that runs inside the
recorder's `run` fails, the test's message lists the flow's requests: every one still without an answer, marked,
and the last 60 answered ones. Four of the flows
that run inside the mock Canvas's frame (`pickerCreateNew`, `archiveInCanvas`, `ltiEditor`, `ltiIframe`) add what
each frame was showing as
the test's browser driver read it (with whether the frame counted itself as visible and focused), the browser's own
list of its pages and frames, and which of the launch's storage messages arrived. When the browser's list has the
frame on the tool's page while the driver still holds an earlier address and gets no answer from it, the launch went
through and the driver lost the frame: Playwright 1.66.1 can delete the frame's new session together with its old
one when the frame changes site twice in quick succession (D-224). Every flow that launches through the mock
Canvas opens its course page with `openCourse` (`apps/server/e2e/support/launchHop.ts`), which holds the launch's
request until the main page has answered once and so closes that gap. The test also writes a screenshot
of each open tab, and for the flows that pass the server's log, its last 80 lines, to
`apps/server/var/e2e-artifacts/`. On GitHub the end-to-end part keeps that folder for 14 days
when it fails: open the failed run of «CI», then «Artifacts», then `e2e-artifacts`. The files hold test data only:
the mock platform's made-up users, log lines the server's logger has already cleaned, and addresses with tokens
removed. A screenshot is the test page as it was drawn and is not cleaned.

**When GitHub fails and the container passed:** read the failed check's log, reproduce it here with the delay or
the load, and correct the cause. A wait is never just made longer, and a test is never skipped or switched off to
get a green check.

### 5.2 Which check a step gets, and which steps share a pull request (D-160)

The check a step runs here before its first push follows its risk. A milestone session still runs its row of the
table above. GitHub's «Session gate» runs on every pull request, and the owner merges only when it is green (§5.1).

- **The step's full gate** has two halves (D-216). GitHub runs every test on the pull request anyway, so the half
  that runs here is what GitHub's run does not do, or would show only after the push.
  - **Here, before the first push:** `npm run build`; the quick checks below with the pin, lock-file, licence,
    advisory and SBOM checks; `npm run privacy:dpia-check`, `npm run check:workflows` and
    `node tools/deploy-check/checkDeployFiles.mjs`; the vitest projects `web`, `api-contract`, `tools`,
    `design-tokens` and `hvl-h5p-theme`, whole; of the `server` project, the tests the targeted check below picks
    (each new or changed test file, the tests that import the changed code, the files a changed text is named in);
    each new or changed browser test three ways (§5.1); `LIVE_TARGET=mock npm run test:live`; and
    `npm run test:a11y`, recorded in the conformance report.
  - **On GitHub, on the pull request:** the `server` project whole, `npm run test:e2e` whole, and the Docker smoke
    test. A fault in a test that neither imports the changed code nor names a changed text first shows there: a red
    run, a fix, and a rerun of about 20 minutes.
  - **Two kinds of change still run whole here first:** a change to the test support every server test starts from,
    or to a test configuration, runs the whole `server` project; a change to the image or the deploy files runs the
    Docker smoke test with the sandbox (`HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh`).
  - **For a package update,** «the code the step changes» is the repository's code that imports the package;
    `npm run deps:apply` lists it ([tools/dependency-update](../tools/dependency-update/README.md)).

  A step gets it when it:
  - changes what the service does about security or privacy, so that a row of
    [assurance/compared-with-h5p.md](assurance/compared-with-h5p.md) or of
    [privacy/DPIA-INPUT.md](privacy/DPIA-INPUT.md) changes because the code changes;
  - changes the database: the schema, a migration, a role or a grant;
  - changes sign-in, the LTI launch or the grades sent to Canvas;
  - changes the image, the deploy files, a workflow, or a check itself (a script under `tools/` that a check runs, a
    check's npm script, a test configuration);
  - takes a major version, or an update whose published files change code the server or the browser runs (D-147).

  When in doubt, the full gate.
- **Otherwise the targeted check.** A step that changes documents only gets it too, also when it corrects a row of
  those two papers to say what the code already does.
  - The quick checks, every time: `npm run typecheck`, `npm run lint && npm run format:check`, `npm run lint:css`,
    `npm run doc:lint && npm run check:filesize`, `npm run spec:trace -- --check --done-through=S6`,
    `node tools/spec-site/buildSpecSite.mjs --check`, `npm run content:check`, `npm run tokens:check`,
    `npm run privacy:inventory-check` and `npm run docs:api`; when a manifest or the lock file changes, also
    `npm run check:pins && npm run check:lockfile && npm run check:licences && npm run check:audit` and
    `npm run sbom -- --check`.
  - Each new or changed test file, and the tests that import the code the step changes
    (`npx vitest related --run <changed files>`); when a document or `content/` changes, `npx vitest run --project
    tools`, whose document checks read files rather than import them.
  - Each new or changed browser test three ways (§5.1).
  - When the step changes a text people see (a label, a message, a heading): a search of the browser tests
    (`*.browser.int.test.ts`, `apps/server/e2e/`, `apps/server/a11y/` and their support files) for the old text, and
    a run of every file that names it. A browser test is tied to a text by its words, not by an import, so
    `vitest related` does not find it. The step's entry names the files, or says that none names the text (D-197).
  - The accessibility suite (D-180):
    - When a change stays inside one page or view, only the accessibility files that open that page run here,
      named in the step's entry. `npm run a11y:report` still regenerates the conformance report, whose lists of
      tests come from the test files.
    - When the change touches anything shared (the layout, shared components, the design tokens, the H5P theme,
      texts used on many pages) or the accessibility suite itself, the whole suite runs here (`npm run test:a11y`).
      It is recorded in the conformance report as [tools/a11y-report/README.md](../tools/a11y-report/README.md) says.
    - GitHub runs the whole suite on every pull request.
  - `npm run build` when `apps/web` or a package under `packages/` changes, so that the built files CI compares are
    current.
- **A change of comments only** (D-206). When a step changes comments and documents and nothing else, the proof tool
  shows it: `npm run check:comment-only -- --base <the branch's base commit> --allow docs/site/` (and
  `--allow tools/doc-lint/pointerRecord.json` when a pointer was re-recorded; the quick checks hold both generated
  files to the documents) reduces each changed source file to its code before and after, keeping the comments that
  steer a tool (`@ts-expect-error`, `eslint-disable`, `prettier-ignore` and the like) as code, and the line of a
  comment that holds a marker a tool finds anywhere in it, such as `@vitest-environment`. It fails on any difference in the code. A blank line is layout and passes, except
  inside a string, a here-document or a YAML block scalar, after a line a backslash continues, or between a line-scoped
  directive such as `eslint-disable-next-line` and its code; in a test fixture and in YAML under `content/` the code
  must also stay on its line, so an added or removed blank line there fails. Spacing within a line of TypeScript or
  JavaScript is layout and passes; in the kinds read by line (CSS, shell scripts, YAML, Dockerfiles and the rest) a
  change of spacing within a line fails. It also fails on any change to a database migration, on an allowance list that
  rose, on a code file, or a Markdown file under `content/` or in a test fixture (which code reads), that was added,
  deleted or renamed, on a link or a changed file mode, and on a changed file it has no reader for unless `--allow`
  names it (`--allow` also lets such a file be added or deleted); a changed document is not compared but listed, whether
  it was added, deleted, renamed or edited, with the code that names it (`tools/doc-lint/README.md` describes it in
  full). Such a step gets the quick checks, the proof tool, `npx vitest run --project tools`,
  `npm run build`, the unit tests of each package it changes
  (`npx vitest run --project <name> --exclude '**/*.int.test.ts' --exclude '**/*.browser*.test.ts'`; the proof names
  the packages), because a few unit tests read comments as text, and the tests of the code the proof names for a
  changed document. The integration and browser suites are not run again here, since the code they run is
  unchanged. GitHub runs everything on its pull request.

The step's entry in `PROGRESS.md` names the check it got and holds the output of what ran here; for a full gate it
also says which parts were left to GitHub's run, and the pull request says so under its first box. GitHub's result for
a pull request (the run IDs of «Session gate» and of the image smoke test) is written into the first entry made after
that run has finished, usually the first step of the next pull request: writing it into an entry of the same pull
request would need a commit after the green run, and that commit would start GitHub's run again.

**Which steps share a pull request.** GitHub's run takes its time on each pull request and again on the merge to
`main`, so related steps that get the targeted check share one pull request, two to four at a time; a step with
nothing related may go alone. A step that needs the full gate shares one only with steps that change documents
alone, so that a failure points at it. The plan the owner approves names the steps of a pull request. The pull request
is opened when its last step is done: each push to an open pull request starts GitHub's run again, and `ci.yml`'s
`concurrency` cancels the run in progress. Each step keeps its own commits, its decision entry and its entry in
`PROGRESS.md`. If GitHub's run fails, the repair belongs to the step it repairs and goes into the same pull request,
and every step in it waits for the repair.

**What the targeted check gives up.** Of the faults the local runs found and GitHub's did not
([assurance/how-it-was-built.md](assurance/how-it-was-built.md) §5.1), the ones that depended on test order came
from the milestone gates' runs of one requirement or a subset of tests, which a step's full gate does not repeat
either; the ones under full processor load came from a milestone gate's loaded runs, and the slowed and loaded runs
of new and changed browser tests stay. What the targeted check
leaves to GitHub is every test that does not import the changed code: the end-to-end and accessibility tests of a
change outside their own files, and the tests of other areas. A fault there first shows in GitHub's run, about 20
minutes after the push, the time of its longest part (D-247).

## 6. Known limitations (stated honestly)

1. **Scores are computed in the browser.** H5P scoring cannot be made tamper-proof. HVL Interaktiv
   is for formative use only (`LTI-013`, `PROD-011`).
2. **Upstream accessibility.** Some barriers are inside H5P content types and can only be fixed
   upstream. The conformance report (`UD-040`) lists them with links to the upstream code. No issue is filed yet:
   the reports are drafted in [upstream/README.md](upstream/README.md) for the owner to file (D-112), and each
   link goes into the register once filed.
3. **The H5P Hub is still unreachable; real content types come from GitHub** (D-078, D-047). The ten content types
   and their dependencies are cloned at pinned commits and verified file by file; all ten install through the seed
   path, play, open in the editor and save under Core 1.28 and Lumi 11.0.40 (R-01 settled). Hub registration and
   the Hub's own packages stay untested while hub-api.h5p.org is unreachable from the build environment (Q7). The
   end-to-end flows of the Canvas launch, Deep Linking, portal sharing and the Canvas editor still use a synthetic
   content type; the other flows and the accessibility suite use the real ones.
4. **Institutional reference material is not yet in the repository** (see
   [reference/README.md](reference/README.md)). Labels, brand colours and portfolio headings are
   therefore kept in configuration, so they can be corrected without code changes.
5. **Feide and Canvas are tested against mocks only; HVL's own values are open.** Feide login and the
   Canvas tool run end to end, but only against `tools/mock-platform` (D-049): HVL's Feide client and redirect
   URIs (Q3) and TeCopp's developer key, client ID and deployment ID (Q4) are not available yet, and
   `auth.dataporten.no` and `*.instructure.com` are unreachable from the build environment (Q7). The
   *(verify)* values in spec 02 therefore stay unverified (§4.5), and so do whether Canvas sends
   `feide_login` under privacy level `anonymous` (Q4) and the `hvl_placement` field in the developer key
   (Q13). Canvas–Feide account linking stays off for a platform until `"feideLinking": true` is set in
   `LTI_PLATFORMS` after that test launch (D-063). Every HVL value is an environment variable, so the real services need configuration rather than
   code, unless they behave differently from the documented values the mocks follow. The facts the mocks
   assume are also checks that can run against ALU's test Canvas and real Feide (`npm run test:live`), with a checklist
   for what a test cannot do; both pass to HVL's bachelor students
   ([handoff/live-contract-seam.md](handoff/live-contract-seam.md), [handoff/canvas-acceptance.md](handoff/canvas-acceptance.md)).
6. **Package versions.** An author's `.h5p` import takes in the content only, and only when every library and
   piece it needs is installed in the same major and minor version; the patch version may differ (`SEC-003`,
   D-195; requiring the same patch version too would refuse most files from H5P.com). A file that needs a higher minor
   version of a type than the installed one is refused by name until the content types are updated (`H5P-011`).
7. **Some pages stay server-rendered** (D-067). The web app (`apps/web`) serves the start page, the activity pages,
   `/hjelp`, `/personvern` and the Canvas chrome `/app/play`; the Deep Linking picker (`/lti/deeplink`) and the
   friendly error pages stay server-rendered by Express (they need its 401/403/404/503 statuses) but use the token
   CSS, the formative notice and the **Hjelp** link. The activity page's **Deling** tab sets the visibility
   through the sharing API (`PATCH /api/content/:contentId/sharing`), and the activity page and `/app/play` also have the **Innsikt** and **Poeng til Canvas** tabs, one context at a time (D-101, D-106).
8. **The H5P pages allow inline styles, and Panopto's script once a Panopto site is configured** (D-070). The
   player (`/h5p/play/:contentId`, `/lti/play`) and editor pages (`/h5p/edit/:id`, `/h5p/new`, `/lti/edit`)
   send `script-src 'self'` and allow no inline script (D-140), so a script inside an activity
   cannot run and read the page's URL token (the ltik or the CSRF token). When `EXTERNAL_MEDIA_ORIGINS` lists a
   Panopto site, `script-src` also allows one third-party file,
   `https://developers.panopto.com/scripts/v1.2.0/embedapi.min.js`, which H5P.Video needs to play Panopto videos and
   loads without SRI, on pages that hold the ltik in memory (`SPEC-DEVIATION` from `H5P-009` and `DATA-011`); with
   no Panopto site configured, no outside script can run. Our own tags on these pages carry no SRI or nonce either:
   they are same-origin files allowed by `'self'` (D-070). `style-src` still allows `'unsafe-inline'`, because H5P
   sets style attributes throughout; injected CSS can change how an activity looks but not run code. The upload
   checks (`SEC-001`, `SEC-002`) and admin-only library installation (`SEC-003`) limit what an activity can carry.
9. **Tokens travel in some URLs, so proxies must not log query strings** (D-057, D-058). A launch reaches
   `/app/play`, `/lti/play`, `/lti/edit` and `/lti/deeplink` with the ltik in the query (a first-party script then removes it from the
   address bar), and the H5P AJAX and learner-state URLs carry the ltik or the CSRF token as a query value,
   because H5P builds those URLs itself. An ltik reaches only what its launch's pages ask for (the launched
   activity, or the picker), and a landing address with one is taken only from our own pages (D-130).
   Our logs redact these values (`DATA-009`), but a reverse proxy, load
   balancer or CDN in front of the server must not log query strings and must not cache responses that set
   cookies. The deployment checklist carries this rule ([ops/runbook.md](ops/runbook.md) §9); whether HVL's proxy
   keeps it is checked only when HVL deploys.
10. **The separate files origin is the same site as the app** (D-045, D-110's amendment on the files origin, D-153). Every
    uploaded file comes from `files.<host>` (or `FILES_BASE_URL`): the player's files, the editor's saved files and an
    author's fresh uploads, through signed, expiring URLs with a grant of their own kind (D-058), with `nosniff`, a
    sandbox CSP, no cookie and no ltik; the app origin serves none as a file (an activity's `.h5p` export is a zip download). A separate registrable domain is HVL's choice (Q5).
    A grant opens every file of one activity (an upload grant: the author's fresh uploads) for 12–13 hours. A piece pasted from another activity shows its picture
    only after «Lagre»: the pasting activity's grant does not open the other activity's file, and saving copies it.
11. **No launch where frame storage is blocked and the platform offers no Platform Storage** (D-050). ltijs
    keeps a short-lived recovery token for its login state in the frame's `localStorage` or, where the browser
    blocks that, in LTI Platform Storage. With storage blocked and no `lti_storage_target` in the login
    request, ltijs cannot recover its state and the launch ends on our error page (pinned by
    `apps/server/e2e/ltiIframe.e2e.test.ts`). Canvas sends `lti_storage_target`, so this affects only other
    platforms. Where storage is blocked, the Canvas player gives H5P Core a page-memory stand-in for
    `localStorage` (`apps/server/src/lti/pages/client/h5pStorageGuard.js`), so what H5P keeps there (the
    xAPI actor ID, the copy-and-paste clipboard, the xAPI queue) lasts only as long as the page; learner
    state is saved on the server and is not affected.
12. **ltijs loads database drivers it never uses** (D-050). ltijs 7.0.7 imports mongoose (with mongodb) and
    ioredis when it loads. They are installed and loaded but never connected: our `PrismaLtiDatabaseManager`
    and node-redis `LtiCacheManager` replace them, and ESLint forbids importing ltijs's
    `MongoLegacyDatabaseManager` and `RedisCacheManager`. They still count in the audit and licence checks;
    an upstream issue asks ltijs to load them lazily.
13. **No build step for the server.** `npm run build` builds the web app, but the server runs its TypeScript
    sources through tsx, so every start compiles them in memory. tsx is a runtime dependency of
    `apps/server` (D-110), so `npm ci --omit=dev` and the Docker image start it (`node --import tsx
    src/server/main.ts`); a compiled server would need its `import.meta.url` anchors reworked.
14. **Two interim rules wait for the owner** (Q12). Student authors (through `AUTHOR_COURSE_GROUPS`) may share
    an activity only as `private` until a course visibility exists (D-059), and they neither add co-authors
    nor see or list in the content bank, which shows colleagues' names (D-090, D-091); Feide users without a Feide
    ID, such as guests, cannot log in (D-054).
15. **Accessibility is verified automatically in Chromium only; H5P's own barriers are listed, not hidden** (D-079,
    D-080). Firefox, Safari, Edge, mobile browsers and the three screen readers are covered by the manual protocol
    in `docs/accessibility/`, which HVL runs and records (`UD-031`, `NFR-003`); no run is recorded yet, and the
    "tested" status of both in `docs/TRACEABILITY.md` comes from a check of the documents (§2). Barriers in H5P's own markup that
    a run-time repair cannot remove safely are listed in `apps/server/a11y/support/upstreamRegister.ts` with links
    to the upstream code; they are reported in every run but do not fail CI (`SPEC-DEVIATION` from `UD-030`).
16. **The studio's texts are drafts until ALU confirms them** (Q17, D-100). The phase labels and texts
    (`phases.yaml` says `status: proposed`, so the studio pages show a draft banner), the guide in three languages,
    the sixteen references (every one `verify: true`), the nine patterns, the mappe template, the criteria and their
    limits (7 500 words and 11 attachments, *(verify)*), the content bank's consent text (also for HVL's lawyers)
    and the privacy sentences about colleagues seeing staff names were written by the build from public sources
    and have not been reviewed by ALU or tried by pilot teachers. Some guide claims rest on search excerpts of
    Møgelvang & Isaksen (2025), and some criteria are translations or paraphrases. The review packet
    [reference/alu-review-s5.md](reference/alu-review-s5.md) lists each; the review is required before the pilot.
    The English guide keeps Norwegian terms such as *kontekst* and *samskaping* in running text, which its Markdown
    cannot mark with their own language (WCAG 3.1.2 allows such terms).
17. **The portfolio PDF needs Chromium on the server** (D-096). `playwright-core` 1.66.1 prints it with the server's
    own Chromium, in a fresh context per export with JavaScript off, offline and every request aborted; at most
    `PDF_MAX_CONCURRENCY` exports at once (2) and one per person, 30 seconds each. Where no browser starts, the PDF
    export answers 503 and the page points to the Markdown export, which always works. The Docker image carries
    Playwright's full Chromium 161 and fonts with æ, ø and å (the PDF uses Liberation Serif, because Georgia, the body
    font token, is not installed) and runs the server as uid 10001; Chromium keeps its sandbox only with the
    seccomp profile in `deploy/seccomp/` and `CAP_SYS_CHROOT`, which OpenShift's `restricted-v2` does not allow (Q5; the
    development-only `PDF_ALLOW_NO_SANDBOX=true` is refused in production). The server logs at start whether the
    export works (`PDF export availability`). HVL keeps Chromium patched by rebuilding the image.
18. **What the PDF does not tag yet is checked by hand** (D-096, `MAPPE-004`). The automated test reads the
    structure tree, the outline, `/Lang`, the title and the text with `pdfjs-dist`; a person checks the rest with PAC
    and NVDA (protocol J4 in `docs/accessibility/manual-test-protocol.md`). Known residuals to record there, as
    Chromium 161 tags it (D-149): a list item has its `Lbl` but no `LBody`; a table has its `Caption` but no `THead`
    or `TBody` for its header row; there is no XMP metadata and so no PDF/UA identifier; links have no
    `/Contents`; the header says PDF 1.4; activity titles and references carry no language of their own (D-094
    amendment); and an activity's address is plain text, not a link. No manual check is recorded yet.
19. **Students' results in the mappe last until the yearly purge, not one academic year** (D-095 and its
    amendments, D-107). The mappe reads the stored learning data on demand: groups of at least *k*
    (`MIN_GROUP_SIZE`, 5 by default, never below 3) per course, version and semester, with two-sided suppression,
    from rows stored before the latest midnight in Oslo, as insight reads them; Canvas's test student never counts.
    No period limits it: every stored row counts until the purge deletes it on `PURGE_RUN_DATE` (31 August by
    default, at the latest 31 December), so an export made after 1 August and before that day still holds the ended
    year's groups. It does not read the purge's *k*-suppressed snapshots yet, so after the purge an ended year's
    results leave the mappe (an open item in [PROGRESS.md](../PROGRESS.md)).
20. **The Canvas side of the studio passes to the students** (D-098, D-101). The content bank in the Deep Linking
    picker and the `LTI-007` duplicate in `/app/play` are not built; they pass to HVL's bachelor students with a
    design note ([handoff/canvas-studio.md](handoff/canvas-studio.md)), and the [hand-off index](handoff/README.md)
    lists everything else that does. A new activity from the picker is built (D-201): «Lag ny aktivitet»
    opens the portal in a new tab, and it shows only where the platform links Feide accounts (in HVL's Canvas once Q4 is answered) and the web app runs. In Canvas the editor's save choice offers
    only resetting the students' progress or cancelling, with a pointer to the portal for saving a new version.
21. **Known limits of collaboration and copies, accepted for now** (D-091, D-092, D-093). The content bank shows
    the 200 newest listings without paging, and a listing only while its owner is findable HVL staff (an eligible
    Feide login in the last 13 months). People search allows 30 searches a minute per person, a fixed number. A copy
    whose source and source author are both deleted shows no «Kopi av …» sign and looks like an original. On the
    **Deling** tab a student-author owner still sees the people search, because the web app knows roles but not that
    fact, and gets the server's explanation (`hvl:sharing-not-allowed`) when searching (D-092). When HVL
    installs a newer minor version of a content type, the first save of each older activity counts as structural,
    because H5P's editor upgrades it, so authors whose students have saved progress are asked to reset or copy. A file
    that a save removes is kept for forms that are still open. A pasted piece, in the activity itself or in another,
    can use it for 24 hours. A form that names it by its own name can use it until the hourly clean-up deletes it, 25
    to 26 hours after the removal. A form that names it as an upload finds it only while the upload is there, twelve
    hours, which can be too short for a form opened from Canvas. An activity with more than 1 000 removed files or 200
    MB of them loses the oldest at once. A form or a copied piece used later loses the file: the save is stored and
    the author gets a list of the pieces to choose a file for again, and «Lagre som ny versjon» makes no new version
    until they have (D-237). On a slide and in a branching scenario «Gå til feltet» in that list may reach only the
    nearest part of the form, and says so. When an open form that still names a removed file is saved, the file is back
    (D-235). An author whose form is older than the stored activity is asked first (D-248), but the question does not
    name the file.
    In a branching question, when an author chooses « - » as the next step of an alternative that alone leads to a
    piece, H5P's editor removes the picture from the alternative's feedback before the author has answered whether the
    piece may go. After «Avbryt» (cancel) the next step, the heading and the text are as they were, but the picture is
    gone from the form without a message, and «Lagre» (save) stores the activity without it. The author must add it
    again. The picture also goes when the author confirms, and when H5P has nothing to ask about, for example because
    something else leads to the same piece. The heading, the text and the score then stay, and the learner sees them
    (D-236).
22. **Some of H5P's own texts are still English in Nynorsk and Bokmål** (D-111). HVL's language overlay translates
    the learner-facing buttons and messages of the ten types and their common sub-content, the editor labels of
    MultiChoice, QuestionSet, InteractiveBook and BranchingScenario, and DragNBar's toolbar; its texts are drafts
    until HVL's language advisers and ALU review them (Q2, Q17), and an activity keeps the texts it was saved with.
    The editor's own words (its buttons, dialogs and messages) come from HVL's drafts in Nynorsk and Bokmål (D-166)
    wherever the editor's own file is English, Bokmål or a mix; two whose English holds markup stay English. For a
    Nynorsk author, every field of the ten types and of the pieces inside them (names, help texts, list item names,
    placeholders and dropdown choices), the H5P server library's licence and metadata forms and core words, and the
    names in the content-type list and the words of the editor widgets those types load are HVL's Nynorsk drafts too
    (D-168), and a test fails when a library update brings a text without one. The same holds for a Bokmål author
    (D-170) and for the learners' default texts in both languages (D-169); the four words H5P writes in its program
    code (the type list's search field, «Additional information», and «Data Reset» and «OK» in the changed-activity
    message) come from HVL's drafts through the theme's scripts, and the text editors' multi-line help through the
    overlay (D-171). Three
    texts no language file reaches are listed in the upstream register (`UPSTREAM_ENGLISH_TEXTS`): H5P.Video's
    "Video source is missing.", ImageHotspots' "Missing required background image" and InteractiveVideo's
    end-screen summary of a scored question, which screen readers read in English.
23. **What cannot be verified here waits for HVL** (D-101, D-113). The build environment has no access to HVL's
    Canvas, Feide, servers or people, so the items below stay *verified by document review or against the mocks,
    not by HVL* until HVL acts. Each is listed with the last milestone gate's output and among the open questions in
    [PROGRESS.md](../PROGRESS.md), and the [hand-off index](handoff/README.md) says who takes it on.
    - **Real Canvas and real Feide** (limitation 5). Every LTI, AGS, NRPS and Feide test runs against the mocks in
      `tools/mock-platform`. The facts the mocks assume are checks that `npm run test:live` runs against ALU's test
      Canvas and real Feide, which only HVL or the students can do, and the Canvas acceptance checklist
      ([handoff/canvas-acceptance.md](handoff/canvas-acceptance.md)) covers what a test cannot see, such as how
      Canvas shows the formative label (Q3, Q4, Q7, Q8, Q13).
    - **The 200-learner load test** (`NFR-001`). Only `npm run load:smoke` runs here: 20 learners for 30 seconds on
      one node. `npm run load:full`, on a node like production, is HVL's ([ops/runbook.md](ops/runbook.md) §8).
    - **Backups and the restore drill on HVL's hardware** (`NFR-002`). The backup round trip runs here on the local
      services; the daily backup with its encrypted copy off the server, and the restore drill each semester with
      its log, are HVL's (runbook §6).
    - **Hosting** (`DATA-004`, `NFR-007`, `SEC-004`, `SEC-006`). Storage in the EEA, a container runtime that allows
      the seccomp profile in `deploy/seccomp/` and `CAP_SYS_CHROOT`, the files host's DNS name and certificate, and a clamd with
      daily signatures (Q5) are ticked on the deployment checklist (runbook §9) when HVL deploys. The image and its
      smoke test run here and in `.github/workflows/docker.yml` on GitHub (first passed in
      [run 42166052745](https://github.com/bobthebob58/HVL-INTERAKTIV/actions/runs/42166052745)).
    - **The manual assistive-technology run** (`UD-031`, `NFR-003`; limitation 15), the manual PDF check
      (limitation 18) and the conformance report's 56 verdicts, each *Not yet determined* until HVL's dated
      evaluation (`UD-040`).
    - **The data protection officer's review** of the DPIA input and its residuals (`DATA-005`, Q6), and the DPO's
      questions Q15, Q22, Q25 and Q27–Q30. Running the database roles' script on the real database (`DATA-010`) and
      destroying an ended year's pseudonym secret (`DATA-003`) are steps for HVL operations.
    - **Reviews and choices for ALU, HVL or the owner:** the studio's and the H5P texts (Q2, Q17), which types send a
      score (Q18–Q20), the build rule for containers (Q21), how a graded link counts plays (Q23), insight's
      freshness (Q24), and the earlier questions Q10, Q12 and Q14.
24. **Insight and grade passback have known gaps** (D-104, D-106, D-115). Every insight view ends at the latest
    midnight in Oslo, so what learners do today shows tomorrow, and no view crosses 1 August (Q24,
    [handoff/insight-freshness.md](handoff/insight-freshness.md)). Branching paths (`INS-004`) are built
    (D-154): H5P sends no statement with a learner's choice, so the bridge sends the one
    BranchingScenario keeps, and the view counts each decision's first choices and who chose again, never one
    learner's path ([handoff/branching-paths.md](handoff/branching-paths.md)); the repetition suggestion (`PROD-014`) only advises
    (D-152), and LTI Dynamic Registration (`LTI-009`) is a design note only. Some activities send Canvas no score as
    they are set up today: ImageHotspots; an InteractiveVideo without a submit screen; a BranchingScenario set to
    «No scoring»; a CoursePresentation in active-surface mode, or with its summary slide hidden and no text field to
    export; and a Column in which no task can report a score. The Deep Linking picker says so beside each of them
    (D-115, D-205, D-241, Q18). In a Column, a video without a submit screen is left out of the score, and one with a
    submit screen, when H5P counts it as a task, keeps the whole score back until the student has chosen «Send inn
    svar» (Submit Answers); the help page says both. Some more activities send no score, and the picker does not see
    them; of these, the help page tells the teacher about (e): (a) a video with a submit screen but no question, alone
    or as the only possible task in a Column; (b) a presentation without a task, alone or as the only possible task in
    a Column; (c) a Column whose only task is a video with a submit screen, when that video's only task is its closing
    Summary; (d) a book without tasks or with its summary page switched off; (e) a Column that holds, beside other
    tasks, a presentation that has a task and where «Skjul samandrag» (Hide summary slide) is off: in active-surface
    mode no score ever comes, and otherwise none before the student has reached the summary slide. The reason for (c):
    InteractiveVideo adds the closing Summary after the Column has asked which pieces are tasks. Beside other tasks,
    that Summary's points are left out. In an activity made with the older Column 1.18, whose videos are
    InteractiveVideo 1.27, both also hold for a video whose only scored questions are Single Choice Sets: alone it
    sends no score, and beside other tasks its points are left out. Every
    ending of the `uv-case` pattern scores 10 of 10 (Q19). The grade-sync counts on **Poeng til Canvas** are live,
    not *k*-suppressed, and include Canvas's test student, and an activity's owner and co-authors see them for every
    course it is placed in (Q22; DPIA input R1, R13). A learner's score in a graded link counts their plays of the
    same activity in the same course through any other link too (Q23).
