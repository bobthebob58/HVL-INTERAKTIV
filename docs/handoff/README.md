# Hand-off to HVL's bachelor students (spring 2027)

| | |
|---|---|
| **For** | HVL's bachelor students in programming, spring 2027, and whoever at HVL supervises them. An HVL developer or TeCopp (HVL's Canvas team) before a first meeting about a test Canvas and a test server: start with the short [meeting brief](meeting-brief.md) |
| **Your project** | Review this AI-written code with your own tools (explainer documents and quizzes, for example), and finish the Canvas integration against the Canvas test instance of ALU (HVL's unit for learning and teaching) |
| **Keep up to date** | This index describes the project as it is and points into the documents that hold the detail. [PROGRESS.md](../../PROGRESS.md) holds the build's history, the open questions and every check's output. A test that `npm test` runs fails when this index's number ranges (D-…, Q…, R…), its count of accessibility verdicts, the audit exceptions' end dates or a path it names no longer match their sources (`tools/doc-lint/test/handoffFacts.test.mjs`) |

## Samandrag på nynorsk: a summary in Nynorsk

HVL Interaktiv er eit verktøy for interaktive H5P-aktivitetar til asynkron læring ved HVL. Ein KI-assistent (Claude)
har skrive koden etter spesifikasjonane i `docs/specs/`, og kvar avgjerd står i `docs/DECISIONS.md`. Historia om
korleis det vart bygd står i `PROGRESS.md`. Dette dokumentet er inngangen for bachelorgruppa i programmering våren
2027. Det seier kva som er ferdig og kvar de les om det (del 1), kva som ventar på HVL og ikkje på dykk (del 2), kva
som går over til dykk, dei fleste med eit designnotat i denne mappa (del 3), kva modular som er mest risikable og
difor dei beste måla for kodegjennomgangen dykkar (del 4), og korleis de set opp prosjektet (del 5).
Canvas-integrasjonen er testa berre mot ein etterlikna Canvas (mock); `apps/server/live/` og sjekklista
[canvas-acceptance.md](canvas-acceptance.md) er verktøya for å stadfeste han mot testinstansen til ALU. Resten av
dokumentet er på engelsk, som utviklardokumentasjonen elles.

## How to read this repository

Start with the [root README](../../README.md), then [CLAUDE.md](../../CLAUDE.md) (the rules every change follows,
written for the AI assistant but binding for anyone), then the part of the code you are reviewing. Five kinds of
document answer "why is it like this?":

| Question | Where |
|---|---|
| What must the system do? | `docs/specs/00`–`05`, each requirement with an ID such as `LTI-012`, a priority and testable acceptance criteria |
| Why was it built this way? | [docs/DECISIONS.md](../DECISIONS.md), D-001…D-231. Nearly every entry gives the context and the decision; most also give the consequences, some the alternatives weighed, and many carry later amendments |
| Which code and which tests belong to a requirement? | [docs/TRACEABILITY.md](../TRACEABILITY.md) (generated), and the spec site `docs/site/index.html` (open it in a browser) |
| How is a package laid out? | The module map in each README: [apps/server](../../apps/server/README.md), [apps/web](../../apps/web/README.md), `packages/*/README.md`, `tools/*/README.md`, [content/README.md](../../content/README.md) |
| What is open, and what did each check prove? | [PROGRESS.md](../../PROGRESS.md): the open questions Q1–Q40, the risk register (risks `R-01` onwards), and the build's log with every check's output |

Every source file starts with a module header (What, Why, Spec, Invariants, Collaborators, Tests), every export has
TSDoc, and non-obvious lines carry a tag: `SECURITY:`, `PRIVACY:`, `A11Y:`, `PEDAGOGY:`, `UPSTREAM:`, `WHY:` or
`SPEC-DEVIATION:` ([DOCUMENTATION-STANDARD.md](../DOCUMENTATION-STANDARD.md)). `git grep -n "SECURITY:" -- apps packages`
is a tour of the security-relevant lines (it searches tracked files only, not build output). Test titles start with
the requirement they prove, so `npx vitest run -t "INS-006"` runs one requirement. The
[Evaluator Guide](../EVALUATOR-GUIDE.md) §2 shows how to check one requirement end to end, and §6 lists the known
limitations honestly.

## 1. What is done

Requirement IDs link to the specs through TRACEABILITY.md. Each area's code has its own module map in the README of
its app or package. A path on this page that starts with `src/`, `test/`, `e2e/` or `a11y/` is inside `apps/server`.

| Area | What is built | Requirements | Read first |
|---|---|---|---|
| **The foundation** | The monorepo (Node.js 24, TypeScript, npm workspaces), the database schema (Prisma on PostgreSQL), configuration checked at start-up, log redaction, learner pseudonyms, three languages (Nynorsk first, Bokmål, English), the documentation and dependency checks, continuous integration (CI) on GitHub | `PROD-012`, `NFR-004`, `NFR-005`, `SEC-005`, `SEC-007`, `DATA-001`, `DATA-002`, `DATA-009`, `DOC-*` | `src/config`, `src/privacy`, `src/logging`, `tools/doc-lint/`, `tools/dependency-check/` |
| **H5P and uploads** | H5P Core 1.28 behind Lumi's H5P server library (`@lumieducation/h5p-server`), exactly ten content types, offline seeding (the content types installed from checked packages, never from H5P's online Hub), our own permission system, saved progress, import of a teacher's `.h5p` file; uploads checked by their first bytes, every SVG refused on both upload paths (a file uploaded in the editor and a file inside an imported `.h5p` package) because CVE-2025-7062 (stored cross-site scripting through uploads) is unpatched in Lumi 10.0.4 (D-155), and uploaded files served from a separate, sandboxed origin | `PROD-002`, `PROD-008`, `H5P-001`…`H5P-006`, `H5P-008`, `H5P-011`, `SEC-001`…`SEC-004`, `SEC-008` | `src/security`, `src/h5p` |
| **Sign-in and Canvas** | Feide login (OpenID Connect with PKCE, Proof Key for Code Exchange), LTI 1.3 (the standard Canvas uses to launch external tools) with ltijs 7 on our own router and storage, Deep Linking (placing an activity from Canvas's picker), sessions, linking a teacher's Canvas and Feide accounts, «Lag ny aktivitet» (create a new activity) in the picker, which opens the portal in a new tab (D-201), and end-to-end tests in Chromium with third-party cookies blocked | `PROD-004`…`PROD-006`, `H5P-007`, `AUTH-001`…`AUTH-005`, `LTI-001`…`LTI-007`, `DOC-012`. Not built: `LTI-005`'s content bank in the picker, and, for a teacher of a copied course, `LTI-007`'s duplicate and **Innsikt** (insight) tab in `/app/play`; they pass to you (section 3) | `src/auth`, `src/lti`, `tools/mock-platform` |
| **The web app and accessibility** | Design tokens, the HVL H5P theme, the test suite for WCAG (the Web Content Accessibility Guidelines) 2.2 AA, the pre-publish check («Sjekk og publiser», check and publish), the Next.js web app inside the Express server, dark mode, the help page, problem reporting for the pilot, and «Ting å sjå på att» (things to look at again), a short list under a finished activity, built in the student's browser | `PROD-003`, `PROD-011`, `PROD-015`, `PROD-018`, `PROD-019`, `NFR-003`, `H5P-009` (theme part), `UD-*`, `PED-020`, `DATA-006`, `DATA-011` | `packages/design-tokens`, `packages/hvl-h5p-theme`, `apps/web`, `src/validation`, `apps/server/a11y` |
| **The læringsdesign studio** (learning design) | The guide, nine patterns, the planner, co-authors, the content bank, duplicating, safe editing of a published activity, the pattern's guidance beside the editor on **Rediger** (Edit), suggested repetition dates, archiving and restoring an activity, the admin page that lists every activity and hands one over to a new owner, and the pedagogisk mappe (teaching portfolio) in Markdown and PDF | `PROD-001`, `PROD-007`, `PROD-009`, `PROD-013`, `PROD-014`, `PROD-016`, `PROD-017`, every `PED-` requirement except `PED-020`, `MAPPE-001`…`MAPPE-004` | `src/learningDesign`, `src/content`, `src/admin`, `content/` |
| **Grades, insight and privacy** | The xAPI → AGS grade bridge (H5P reports a learner's results as statements in xAPI, the Experience API; the bridge sends them as formative scores to Canvas's gradebook through LTI Assignment and Grade Services, AGS), teacher insight with groups under five learners hidden (*k*-suppression), branching paths in insight, the privacy operations (the yearly purge, data-subject requests, database roles, production checks, the request log, the input to HVL's DPIA, its data protection impact assessment) | `LTI-008`, `LTI-010`…`LTI-013`, `DATA-012`, `INS-001`…`INS-010`, `PROD-010`, `DATA-003`…`DATA-005`, `DATA-007`, `DATA-008`, `DATA-010` | `src/xapi`, `src/grades`, `src/insight`, `src/privacy`, `docs/privacy/` |
| **Operations** | The Docker image, the app stack's smoke test, ClamAV virus scanning, backups, a load harness, the conformance report, HVL's language overlay (HVL's own Nynorsk and Bokmål texts for H5P's buttons, messages and editor, used in place of the libraries' own; `src/h5p/languageOverlay` with `content/h5p-tekstar/`), the drafts of reports owed upstream, the software factory (a weekly check of what needs a decision, problem tickets checked for personal data, a monthly health report) and a preview of the web app with sample data | `NFR-001`, `NFR-002`, `NFR-006`…`NFR-010`, `SEC-006`, `UD-040`, `H5P-010` | `deploy/`, `docs/ops/`, `docs/testing/`, `docs/upstream/`, `tools/factory/`, `tools/ticket-check/`, `tools/web-preview/` |

**The gate** is the full set of checks that the workflow «CI» (`.github/workflows/ci.yml`) runs, in parallel parts,
on every pull request and every push to `main`. Its last job, «Session gate», passes only when every part passed.
`main`'s rules take a change only through a pull request with a green «Session gate», and refuse force-pushes
([software-factory.md](../ops/software-factory.md) §3.3). Before a push, a change runs a check on the developer's
machine; the [Evaluator Guide](../EVALUATOR-GUIDE.md) §5.2 says which. Its «full gate» is a list of commands much
like CI's and the Docker workflow's together, run locally; a smaller targeted check is enough for most changes. Section
5 lists the other workflows.

Not built at all: LTI Dynamic Registration (`LTI-009`, section 3). TRACEABILITY.md marks a requirement *tested* once
one test names it, so it does not show what is only partly built, such as `LTI-005` and `LTI-007` above.

## 2. What needs HVL, not you

These need a person or a system at HVL. They are not student tasks, but several block parts of the pilot, and your
review should not report them as defects. The full text of each question is in PROGRESS.md, «Open questions and
blockers». What HVL IT is asked for before it hosts anything, in three stages, is in the IT assurance pack,
[docs/assurance/](../assurance/README.md) (D-116): the architecture, a threat model sorted by STRIDE (spoofing,
tampering, repudiation, information disclosure, denial of service, elevation of privilege), a draft ROS-analyse
(HVL's risk and vulnerability analysis), what has had no human review and where a review should start, and the SBOM
(software bill of materials), all drafts by the AI for IT to correct.

| Who | What | Questions and requirements |
|---|---|---|
| **HVL IT and TeCopp (Canvas)** | Feide registration and redirect URIs; the developer key (Canvas's registration of the tool) in the test and production Canvas, its client ID and deployment IDs (each one installation of the key), which instance TeCopp uses, whether Canvas fills in `feide_login` (the teacher's login ID) while the key's `privacy_level` is `anonymous`; the `hvl_placement` custom field. The [glossary](../GLOSSARY.md) explains these Canvas terms | Q3, Q4, Q13 |
| **HVL IT (hosting)** | On-premises or Sikt (the Norwegian agency for shared services in education and research), in the EEA (European Economic Area); a container runtime that allows the seccomp profile (the list of system calls the server may make) in `deploy/seccomp/` and `CAP_SYS_CHROOT` for the PDF export's sandbox; a DNS name and certificate for `files.<host>`; the reverse proxy's limits for each client address (requests to login, launch and uploads; open connections to the files host), with room for the many people who can share one campus address; a clamd (ClamAV's scanning service) with daily signatures and `AlertExceedsMax` and `AlertEncrypted` turned on (without them clamd calls files it could not scan in full clean, D-110); a leaver routine for staff accounts (nothing removes the account of someone who leaves HVL); who may log in with Feide; whether a Feide ID can hold letters outside a–z; where the production image is built and signed; which secret scan IT runs once the code lives with HVL; a short risk review of the software factory, and the dates of the operations calendar (runbook §4.1, D-185); whether HVL's network may reach GitHub Codespaces | Q5, Q27, Q29, Q32, Q33, Q34, Q36, Q37; [docs/ops/runbook.md](../ops/runbook.md) §9 (the deployment checklist) |
| **HVL's data protection officer (DPO)** | The legal basis and the DPIA ([docs/privacy/DPIA-INPUT.md](../privacy/DPIA-INPUT.md), with the residual risks R1–R46 that remain after its measures; a short way in for a first meeting: [dpo-first-meeting.md](../privacy/dpo-first-meeting.md)); learner launches missing from the authentication audit; grade-sync counts that are not *k*-suppressed; research use; objections; students as insight readers | Q6, Q15, Q22, Q25, Q28, Q30 |
| **ALU and Pedagogisk akademi** (HVL's academy of merited teachers; with HVL and TeCopp for Q2) | **Reference inputs:** confirm the inputs assembled from public sources (HVL's colours and typefaces, the læringsdesign model, the mappe criteria) and supply the originals (logo files, the ALU model document, the mappe guidance). **The studio:** review its drafts (phase texts, guide, patterns, mappe template and criteria, the content bank's consent text); "(formativ)" in Canvas assignment names; whether Interactive Book and Interactive Video send a score to Canvas; whether every ending of the «Profesjonelt dilemma» (professional dilemma) pattern, `uv-case`, keeps scoring 10 of 10; whether a chapter check in the «Studiemodul» (study module) pattern, `uv-module`, must be possible to retry; student authors; the publish flow; insight's freshness. **H5P's texts,** with HVL's language advisers: the language overlay's Nynorsk and Bokmål drafts (the editor's and the learners' texts, D-166 and D-168 to D-171) and the guidance for Panopto (HVL's video service), each file then marked `status: reviewed`, and whether the guidance names HVL's Panopto address. **HVL's profile,** with HVL's profile office (profil@hvl.no): Georgia on the large page headings, the dark mode's derived shades, the decorative colours on the welcome band, and web licences for HVL's profile fonts (D-183) | Q2, Q8, Q12, Q14, Q17–Q20, Q24, Q35; [docs/reference/alu-review-s5.md](../reference/alu-review-s5.md), [content/h5p-tekstar/README.md](../../content/h5p-tekstar/README.md) |
| **The repository owner** (whose GitHub account holds this repository and merges its pull requests, and who makes the product decisions until HVL names a system owner and a maintainer, Q31) | Network access for the build (Q7), committing seed packages (Q10), container builds outside the proxy (Q21), whether a graded Canvas link's score counts a learner's plays of the same activity through every link in the course or only through that link (Q23); before the pilot: the GitHub labels, HVL's security contact in [SECURITY.md](../../SECURITY.md) (GitHub's private vulnerability reporting is on), the pilot's contact person for testers, and the two GitHub claims marked *(verify)* in [labels-and-triage.md](../testing/labels-and-triage.md); filing the drafts in [docs/upstream/](../upstream/README.md) and sending the security reports held outside the repository privately; naming a system owner and a maintainer at HVL | Q7, Q10, Q21, Q23, Q31; problem reporting for the pilot (D-101's amendments) and the upstream drafts (D-112) |
| **HVL, by hand** | The manual accessibility run with screen readers and browsers, and the 56 verdicts of the conformance report; the 200-learner load test on HVL's hardware; the restore drill; during the pilot, the server's log lines for problems seen only in HVL's Canvas or Feide (HVL IT), a re-test of each issue labelled `treng HVL-test` (needs a test at HVL: only HVL's Canvas, Feide, devices or screen readers can confirm it) before it closes, and the review and merge of every fix's pull request | `UD-031`, `NFR-003`, `UD-040`, `NFR-001`, `NFR-002`; [docs/accessibility/manual-test-protocol.md](../accessibility/manual-test-protocol.md), `npm run load:full`, [docs/ops/runbook.md](../ops/runbook.md) |

One date matters to everyone. It ends the reviewed exceptions in `tools/dependency-check/audit-exceptions.json`,
the list of known advisories that `npm run check:audit` accepts until a set date:
- **2027-03-27**: the exceptions for two denial-of-service advisories in `image-size` end (D-030; risk R-08), during
  your term. Lumi's server library uses `image-size` to read image sizes, and a crafted file makes its parser loop;
  only a signed-in author's upload reaches it, and the check of each file's first bytes refuses those formats first.
  Before then one of two things must be done ([lumi-path.md](lumi-path.md), D-219): the upgrade to Lumi's version
  11, which does not use `image-size` and is taken as steps with the full gate (three are made: the Redis client at
  version 6, D-221, the service's own lock around a library install, D-222, and the scanner client and the
  cleaning of saved content made ready for version 11, D-223), or a renewed exception.

From the day after that date, `npm run check:audit` fails, and with it the gate, until the exception is renewed, or
the package is updated and the exception removed (the check also fails on an exception that no longer matches an
advisory). A renewed exception can run 120 days at most (D-145). The root `package.json` also pins three packages
that arrive through others, by `overrides`. No check says when such a pin can go, so
[tools/dependency-check/README.md](../../tools/dependency-check/README.md) lists when each is removed. The workflow «Advisories»
(`.github/workflows/audit.yml`) runs the check every day on `main`, so the failure shows on the Actions tab without a
push (section 5 says whom GitHub tells).

## 3. What passes to you

Most items have a design note beside this index; the pilot's issues, the language overlay and the upstream links
point to the guides in `docs/testing/`, `content/h5p-tekstar/` and `docs/upstream/`. A note states what is known, the
options with a recommended default, the tests it would need and what must be decided first. It decides nothing: by
CLAUDE.md §1, a choice gets its decision (or an amendment) in `docs/DECISIONS.md` before code, and the repository
owner, or HVL's system owner once named, approves decisions that change what the product does.

| Item | Note | Priority and why it is yours |
|---|---|---|
| **Contract tests against a real Canvas and Feide** (the live-contract seam, `apps/server/live/`, run by hand with `npm run test:live`) **and the Canvas acceptance checklist**: confirm what the mocks assume against ALU's test Canvas and real Feide | [live-contract-seam.md](live-contract-seam.md), [canvas-acceptance.md](canvas-acceptance.md), [apps/server/live/README.md](../../apps/server/live/README.md) | First. Every Canvas test in CI runs against the mock Canvas; this is "finish the Canvas integration" |
| **The Canvas side of the studio** (D-098): the content bank in Canvas's Deep Linking picker (`LTI-005`), and, on `/app/play` (the page a Canvas launch opens), duplicating into one's own library an activity that a copied course links to, and showing that course's teacher the **Innsikt** tab (`LTI-007`). «Lag ny aktivitet» (new from a pattern) is built: it opens the portal in a new tab (D-201), with the pattern's guidance on **Rediger** (D-202) | [canvas-studio.md](canvas-studio.md) | `LTI-005` is a MUST and names the bank; «Lag ny aktivitet» shows in HVL's Canvas only once `feideLinking` (joining a teacher's Canvas and Feide accounts) is on, after Q4 and step C6 of the acceptance checklist |
| **LTI Dynamic Registration** (`LTI-009`, COULD): Canvas installs the tool from one URL instead of a pasted developer key | [dynamic-registration.md](dynamic-registration.md) | Needs a Canvas administrator to try; a security-sensitive endpoint |
| **Branching paths in insight** (`INS-004`, SHOULD; built, D-154) | [branching-paths.md](branching-paths.md) | What stays open: two residual risks for the DPO (R42: the learner counts of a scenario's later parts bound an option's hidden count; R43: one pseudonym's stored choices give that learner's path), and the report to H5P that Branching Scenario keeps an `answered` statement for each choice but does not send it |
| **Insight's freshness** (Q24) | [insight-freshness.md](insight-freshness.md) | Only if the owner and ALU choose the note's alternative: a new view only once *k* new learners have played, instead of the current view, which shows the data up to yesterday |
| **The research export** (Q25), designed in [docs/privacy/research-export.md](../privacy/research-export.md) | [research-export.md](research-export.md) | Only after the DPO's approval |
| **The simplification check**: a review that removes what an AI tends to leave in code (comments that restate it, repeated checks, copied boilerplate) without changing behaviour; PROGRESS.md lists it as open before the pilot | [simplification-check.md](simplification-check.md) | Fits your review project directly |
| **The Lumi path** before 2027-03-27 (D-219) | [lumi-path.md](lumi-path.md) | The upgrade to Lumi's version 11 is under way: the Redis client is moved, the Lumi packages are not. The gate turns red the day after that date unless the upgrade is finished or the exceptions are renewed |
| **The pilot's issues**: triage and fixes of what testers report | [docs/testing/labels-and-triage.md](../testing/labels-and-triage.md), [docs/testing/rapportere-problem.md](../testing/rapportere-problem.md) | Privacy first (health text, image attachments), then the severity label, a reproduction with test data, a failing test, the gate, a pull request with `Refs:` and `Fixes #n`. Accessibility barriers in H5P's own markup are repaired in the page where changing attributes removes them (`a11yRepairs.js`, `a11yEditorRepairs.js`); otherwise a barrier that the axe accessibility scanner reports gets an entry in the accessibility suite's register of H5P barriers (`a11y/support/upstreamRegister.ts`), and one axe cannot see gets an amendment to the decision on H5P's own barriers (D-080) and an `upstream pin:` test (a test that records how the unchanged H5P code behaves, so a change upstream is noticed). `tools/issue-forms` keeps the forms, labels and guides in step |
| **HVL's language overlay** (D-111): the `nn` and `nb` texts | [content/h5p-tekstar/README.md](../../content/h5p-tekstar/README.md) | The editor, its fields, the server's texts and the learners' texts are translated (D-166, D-168 to D-171), as drafts for HVL's language advisers; keep the entries current when a pinned library changes (`content:check` names each changed English text); once HVL has reviewed them, offer the texts to H5P's own language files (D-112) and remove the entries H5P then ships |
| **Upstream links after filing** (D-112) | [docs/upstream/README.md](../upstream/README.md) | Once the owner has filed a draft, its link goes where that README says (the register, the repairs' and workarounds' `UPSTREAM:` tags); InteractiveVideo's untranslatable end-screen summary is one of them. When Lumi fixes `alterLibraryLanguageFile`, consider replacing the overlay's storage wrapper with Lumi's hook (its `UPSTREAM:` tag) |

Also open, and smaller: the items marked «Still open» in PROGRESS.md's checklist, for example the mappe not yet
reading the purge's snapshots. Some name who owns them, and some have been closed since, so check each against the
code before you take it on.

## 4. Suggested review targets

Your project is to review this code with your own tools. These modules carry the most risk, because a defect there
leaks personal data, lets one user act as another, or sends wrong grades, and because each rests on reasoning that is
easy to get subtly wrong. For each: why it is risky, what to try, and which tests claim to prove it. Treat every test
as a claim to be checked, not as proof: mutation testing (change a line, see whether a test fails) with your own
tools is a good first exercise.

| Module | Why it is risky | What to try | Tests that claim it |
|---|---|---|---|
| ***k*-suppression of insight** (`src/insight/suppression/`, `src/insight/aggregate/gapMisconceptions.ts`, `src/insight/scope/insightPeriod.ts`; the mappe's `src/learningDesign/mappe/storedActivityResults.ts` and `activityResults.ts`) | A teacher must never learn one student's answers. Hiding cells below *k* = 5 is not enough: complements, sums across sections, two periods or two versions can give a hidden count back (differencing). So the code also hides the next-smallest cell of a group whose total is known, treats a question's right and wrong options as separate groups when every first answer names at most one option, because the share correct (`INS-002`) then gives their total away, ends every period at the latest midnight in Oslo so that all views on one day agree, and has the mappe read the same rows by the same rules (D-106) | Write your own differencing attacks: two views a day apart, a course of exactly *k* + 1, a gap answer that only one learner gave, the CSV against the tab, the mappe against insight | `test/insight/insightSuppression.property.test.ts` (fast-check), `additiveGroupExhaustive.test.ts`, `thirtyLearners.test.ts` (hand-calculated), `insightPeriodEnd.int.test.ts`; DPIA residuals R3, R6–R14 |
| **The grade worker** (`src/grades/`: claims, the send, retries, the reconcile pass, the line-item URL rule) | It runs without a user, holds the tool's signing key and a learner's Canvas ID, and decides what lands in the gradebook. Its claim query (`FOR UPDATE SKIP LOCKED` in a materialized common table expression, with a lease per claim) is easy to get wrong: written another way, PostgreSQL's planner can claim more jobs than the limit (the comment in `gradeJobClaims.ts` says how) | Race two workers; replay statements; make Canvas answer 401, 404, 429 and 5xx; check that `sub` is deleted 30 days after a job stops; check that no URL from a launch can send the token elsewhere | `test/grades/` (worker, faults, flood, refusals, reconcile, subject cleanup), `e2e/xapiToCanvas.e2e.test.ts`; the live seam against the real Canvas |
| **The files origin** (`src/http/filesOriginRouter.ts`, `src/http/routes/signedFileRoutes.ts`, `src/http/routes/signedUploadRoutes.ts`, `src/h5p/HvlUrlGenerator.ts`, `src/h5p/contentFileGrants.ts`, `src/security/`) | Authors upload files; CVE-2025-7062 (stored cross-site scripting through uploads) is unpatched in Lumi 10.0.4 and not removed by Lumi's version 11 (D-219), so refusing SVG on both upload paths (D-155), magic-byte checks and a separate sandboxed origin are the defence. Every uploaded file, the editor's included, comes from that origin behind a grant: a signed token in its URL that expires after 12 to 13 hours and opens one activity's files (or one author's fresh uploads), with a separate kind for each use. The app origin serves none (`SEC-004`, D-153) | Upload polyglots, SVGs under any name and letter case, HTML disguised as images; request files without a grant, with a grant for another activity or of another kind, with odd paths (NUL bytes, `..`); check every header | `test/security/`, `test/http/filesOrigin.int.test.ts`, `test/http/editorFiles.int.test.ts`, `test/http/packageImport.int.test.ts` |
| **The xAPI bridge** (`packages/hvl-h5p-theme/src/xapiBridge.js`, `xapiSending.js`, `xapiBatching.js`, `xapiStatements.js`; server `src/xapi/`) | Learner data enters here, from the browser, where a student can forge anything. The server may store only three kinds of statement (the start of a play, each answer and a finished activity), each reduced to the fields `DATA-012` lists and the `XapiStatement` model (`apps/server/prisma/schema/analytics.prisma`) holds: never a name, a question's text or a preview's statements (D-115). It must also keep a forged batch from becoming another learner's result | Send batches by hand (forged actors, replays, huge or deep JSON, prototype keys, another course's IDs); play every content type and compare what is stored with D-115's table | `test/xapi/`, the probes `test/h5p/xapiQuestionTypes.browser.int.test.ts` and `xapiContainerTypes.browser.int.test.ts`, `e2e/xapiPortal.e2e.test.ts`; D-102, D-115 |
| **The LTI launch** (`src/lti/launch/`, `src/lti/ltikPrincipal.ts`, `src/lti/LtiRoleMapper.ts`, `src/lti/storage/PrismaLtiDatabaseManager.ts`, `src/lti/platforms/LtiDeploymentGuard.ts`, `src/auth/requestPrincipal.ts`) | A launch turns a signed message from Canvas into a user with roles. ltijs 7 does not check the deployment ID or the platform's active flag (D-050, D-051); we do. A launch must never grant `admin`, and the ltik (the launch token ltijs hands the page, sent as a bearer token) must never reach a URL or a log after landing | Forge launches with the mock (wrong `aud`, foreign key, replayed nonce, unknown deployment, `Administrator` roles); look for the ltik in logs, Referer and history | `test/lti/ltiLaunch.int.test.ts`, `test/lti/ltikPrincipal.int.test.ts`, `test/lti/LtiRoleMapper.test.ts`, `e2e/ltiIframe.e2e.test.ts` |

Good second targets: the H5P permission system (`src/h5p/HvlPermissionSystem.ts`, `src/h5p/permissions/`), the
pseudonyms and key rings (`src/privacy/deriveLearnerKey.ts`, `src/security/keys/`), what the log keeps of an error
(`src/logging/errorSummary.ts`, `src/logging/stackPlaces.ts`) and log redaction (`src/logging/redact*.ts`), and
the run-time accessibility repairs of H5P's markup (`packages/hvl-h5p-theme/src/a11yRepairs.js`, D-080).

## 5. How to set up

| Where | How | Notes |
|---|---|---|
| **GitHub Codespaces** (easiest) | [.devcontainer/README.md](../../.devcontainer/README.md): create a codespace with 4 cores, wait 20–30 minutes for `setup.sh`, then `bash .devcontainer/start.sh` | Open it in VS Code on your own computer, not the browser editor: the mock Feide and mock Canvas need `localhost` ports |
| **Your own machine** | Node.js 24, Docker; then the commands under «How to run» in [apps/server/README.md](../../apps/server/README.md) (services, H5P core, Prisma, Chromium, content types) | The ten real content types come from GitHub at pinned commits (`npm run h5p:fetch-libraries`, about 2 GB) |
| **CI** | `.github/workflows/ci.yml` («CI»): the gate on every pull request, on every push to `main` and on `main` every Monday, including the live-contract seam against the mocks (`LIVE_TARGET=mock npm run test:live`); `docker.yml` («Docker»): the image and the app stack's smoke test on the same events; `factory.yml` («Weekly facts»): every Monday, the weekly facts and an OpenSSF Scorecard run, a score of the repository's supply-chain practices (D-185, [tools/factory](../../tools/factory/README.md)); `audit.yml` («Advisories»): the advisory check every day (section 2) | A failed run shows on the Actions tab. When a scheduled run fails, GitHub notifies one person: the user who last changed that workflow's schedule or last turned the workflow back on, as that user's notification settings say. A new maintainer becomes that person by turning each scheduled workflow off and on again on the Actions tab |
| **A test server for ALU's Canvas** | The image in `deploy/` ([docs/ops/docker.md](../ops/docker.md)) or `npm start` on an https host; `LTI_PLATFORMS`, `CANVAS_ORIGINS` and the developer key as in [docs/reference/canvas-platform-values.md](../reference/canvas-platform-values.md) §1 | Never with real student data: test accounts in a test course only (`DATA-010`). A server on HVL's infrastructure is stage 1 of HVL IT's request ([docs/assurance/test-environment.md](../assurance/test-environment.md)) |

The commands you will use most are in [CLAUDE.md](../../CLAUDE.md) §3. Problems found during the pilot come in through
GitHub's issue forms ([docs/testing/rapportere-problem.md](../testing/rapportere-problem.md),
[docs/testing/labels-and-triage.md](../testing/labels-and-triage.md)); a fix starts with a test that fails.

## Ground rules for changing the code

- The invariants in CLAUDE.md §1 are not suggestions: exactly ten content types, no `api.h5p.org`, SVG refused on
  both upload paths, learners as pseudonyms only, groups under *k* suppressed, colours only from the design tokens,
  feedback never by colour alone, every UI string in `nn`, `nb` and `en`.
- A decision or an amendment first, then code marked with `SPEC-DEVIATION:` where it differs from a spec.
- A test that fails before the fix, titled with its requirement ID; then the area's tests, and, before you push,
  the check the Evaluator Guide §5.2 names for the change (the full gate or a targeted check).
- No personal data anywhere outside the product's own storage: not in issues, fixtures, logs, screenshots or the
  results you add to `docs/handoff/`.
