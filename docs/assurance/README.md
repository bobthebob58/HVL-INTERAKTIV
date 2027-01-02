# IT assurance pack: start here

| | |
|---|---|
| **For** | HVL IT: operations and security staff at HVL (Høgskulen på Vestlandet, Western Norway University of Applied Sciences) who decide whether HVL Interaktiv may be hosted, first for testing only |
| **Status** | **Draft for HVL IT to correct.** Lines marked *(IT to fill in)* are HVL facts the repository cannot know |
| **Written by** | The same AI assistant (Claude) that wrote the code. A figure given with a commit holds at that commit; the checks' current results are on GitHub («Where to see today's results», below). A test in the repository's own suite (`tools/doc-lint/test/sourcePointers.test.mjs`; also `npm run pointers:check`) fails when the lines a `file:line` reference here points at no longer hold the text it was written for |
| **Reviewed by** | Nobody yet. No person has reviewed this pack, the code or its tests |

## Samandrag (nynorsk): a summary in Nynorsk

> Dette samandraget er ikkje gjennomgått av språkrådgjevarane ved HVL.

HVL Interaktiv er eit verktøy der lærarar ved HVL lagar korte, interaktive H5P-aktivitetar og legg dei inn i Canvas. Ein
KI-assistent (Claude) har skrive all koden og alle testane, og har sjølv gjort kodegjennomgangane. Arbeidet følgde ein
fast syklus med plan, bygging, testing og kontroll: regelen var at ein feil først skulle visast med ein test som feila,
før han vart retta, og andre KI-agentar prøvde å avkrefte funna. Alt arbeidet ligg no i hovudgreina («main») på
GitHub, og dei automatiske testane på GitHub gjekk gjennom før det vart slått saman. Ingen person har gått gjennom koden
enno. Denne pakken er til HVL IT, som skal vurdere om tenesta kan setjast opp, først berre til testing. Vi ber om tre
steg: Steg 0 er studentar som prøver verktøyet på eigne maskinar eller i Codespaces, mot ein etterlikna Feide og ein
etterlikna Canvas, og det treng ingenting frå IT. Steg 1 er ein isolert testserver med berre oppdikta data, testbrukarar
i Feide og testinstansen av Canvas, i ei avgrensa tid. Steg 2 er ein pilot med ekte studentar i eitt eller to emne, men
først når personvernombodet har godkjent, ein person har gjort ein tryggleiksgjennomgang, og ROS-analysen og ein
driftsavtale er på plass. Dokumenta her er utkast som IT skal rette.

## What HVL Interaktiv is

A tool for HVL teachers to build short, accessible H5P activities (H5P is an open format for interactive web content)
from research-based patterns, place them in Canvas, HVL's learning platform, with LTI 1.3 (Learning Tools
Interoperability, the standard by which Canvas opens an outside tool), and see anonymised insight before the next
seminar ([root README](../../README.md)). It is one Node.js 24 server process (Express 5 with the Next.js web app
inside it, D-068) that uses PostgreSQL 16, Redis 7 and S3-compatible storage, logs in through Feide (the national login
service for Norwegian education), and serves uploaded files from a second host name, the files origin (D-012);
[architecture.md](architecture.md) describes its parts and how it is hosted. It is open source (GPL-3.0-or-later, D-015) and still in
development.

Learners are stored as keyed pseudonyms, with no names or e-mail addresses; the one exception is a learner's Canvas ID,
kept encrypted in a grade job (the queued task that sends a score to Canvas) until 30 days after the job stops
(`DATA-002` and its D-104 amendment). Teachers see aggregates with groups under five hidden (`INS-006`). About staff,
the service stores the name shown to colleagues and, for each way of signing in, a keyed hash of the login ID. Logins
and teachers' launches from Canvas are recorded for 2 years in an audit table that holds a keyed hash of the IP
address, never the address itself; the administrators' Feide IDs are listed in the server's configuration
(`ADMIN_FEIDE_IDS`). [DATA-INVENTORY.md](../privacy/DATA-INVENTORY.md) lists every stored field.

**How sign-in and Canvas launches are protected.** Feide sign-in uses OpenID Connect's authorization code flow with
PKCE (Proof Key for Code Exchange), state and nonce, and a 10-minute cookie ties each login to the browser that started
it. The portal session lives in Redis behind a `__Host-` cookie that is `HttpOnly`, `Secure` and `SameSite=Lax`; it
ends after 2 hours idle or 12 hours in all, and every portal request that changes something must also carry the
session's CSRF (cross-site request forgery) token. The server's configuration (`LTI_PLATFORMS`) lists which Canvas
instances (in LTI terms, platforms) and which installations of the tool in them (deployments) may launch it. A launch
from a deployment not on that list is refused, and every later request checks again that its deployment is still
listed and its platform still active, so a deployment or platform removed from the setting stops working once the
server restarts; the LTI library (ltijs) makes neither check. The ltik, the token that carries a launch forward inside
Canvas's frame, lives for 24 hours and reaches only the activity or the activity picker its launch opened. The page
keeps it in memory and sends it in a request header. A page address may carry it only on the pages a launch lands on,
which then remove it from the address bar, and on two addresses that H5P's own scripts build. The server removes it
from its own logs, but the reverse proxy in front must leave query strings out of its access log
([runbook](../ops/runbook.md) §9). A launch never makes anyone an administrator: that role comes only from a Feide
login whose ID is in `ADMIN_FEIDE_IDS`. [architecture.md](architecture.md) and [threat-model.md](threat-model.md) give
the detail; the defences around uploads are in the status table below.

## What we ask of IT, in stages

| Stage | What it is | What it needs from IT | What must be true first |
|---|---|---|---|
| **0** | Students and reviewers run the app on their own machines or in GitHub Codespaces, against the mock Feide and mock Canvas, with made-up users ([.devcontainer/README.md](../../.devcontainer/README.md); D-049) | Nothing | — |
| **1** | An **isolated test server**: made-up data only, Feide test users, HVL's test Canvas, named testers, time-limited | A host, two DNS names and certificates, PostgreSQL 16, Redis 7, S3-compatible storage in the European Economic Area (EEA), a clamd, outbound access to Feide and the test Canvas: **[test-environment.md](test-environment.md)** | IT's go-ahead after reading this pack; a named system owner and a contact for the test install (Q31); Feide registration (Q3); a test developer key from TeCopp, HVL's Canvas team (Q4, Q13); the hosting answers (Q5); the address of HVL's Panopto and one real video (Q39), if video is to be tried |
| **2** | A **pilot** with real students in one or two courses | Production operation: every line of the deployment checklist ([runbook §9](../ops/runbook.md)), backups, monitoring, an operations agreement *(IT to fill in)* | The approval of the DPIA (data protection impact assessment) by HVL's data protection officer (DPO) (Q6); a human security review ([human-review.md](human-review.md)); the ROS-analyse (risk and vulnerability analysis, [ros-analyse.md](ros-analyse.md)); an operations agreement and a named maintainer (Q31); the linking of a teacher's Canvas and Feide accounts tried on stage 1 and turned on (Q4, D-063): until then nothing a teacher makes in the portal reaches the list in Canvas; the review by ALU, HVL's unit for the development of learning and teaching, of the learning-design studio's draft texts (Q17); the manual accessibility run (`UD-031`); the 200-learner load test and a restore drill (runbook §8, §6) |

The Q numbers are the open questions in [PROGRESS.md](../../PROGRESS.md), «Open questions and blockers». The table
above says which stage each one must be answered for; the questions' own «Blocks» column often names a part of the
build instead of a stage, so go by this table. The three stages are recorded in D-116.

## How it is built and checked

An AI assistant (Claude) writes the code, the tests and the reviews; the repository owner approves the plans and merges
the pull requests. Each change follows one routine ([the step routine](../../.claude/skills/hvl-step/SKILL.md)): a
plan the owner approves, tests that fail before the change, small documented files, reviews, and a check before the
push. A small fix for a reported problem that needs no new decision and no new dependency, and touches nothing about
security, privacy, sign-in or grades, needs no plan: it goes straight to a pull request, and the owner's merge approves it. A fault is fixed as an experiment: a test
that fails shows the fault, and the fix makes the same test pass. The reviews are the AI's own: a code review of the
change, a security review whenever code that runs changes, and an independent second read, in which another AI
reader, given the files and the plan but not the author's conclusions, reports what is wrong or untrue. When a review
asks for more tests, the author shows that each new test fails with its fix removed (a mutation check). Much of the
code was first reviewed with a heavier method: separate AI agents, one per lens (such as security, privacy or
accessibility), and a skeptic agent that tried to refute each finding before it was fixed ([human-review.md](human-review.md) §2.2).

Two automated checks follow, and both run tests the same AI wrote, so neither replaces a person:

- **The gate** is the full set of checks: typechecking, linting, the unit, integration, end-to-end and accessibility
  tests, the dependency, licence and privacy checks, the requirement traceability and more (the commands are listed in
  [CLAUDE.md](../../CLAUDE.md) §3). Before a push, the AI runs on its development machine either the gate or a smaller
  targeted check, chosen by the change's risk as [EVALUATOR-GUIDE.md](../EVALUATOR-GUIDE.md) §5.2 sets out.
- **GitHub's continuous integration (CI)** runs the whole gate on a fresh machine for every pull request and every push
  to `main`, so a change that had only the targeted check on the development machine gets the whole gate there. GitHub
  also builds the container image and scans the code («Where to see today's results», below).

[how-it-was-built.md](how-it-was-built.md) describes the method and compares the two checks.

## What people must review and test

No person has reviewed the code yet. What people need to do, security first: a security review of the riskiest code
(the LTI launch and the ltik; uploads and the files origin; the grade worker; the xAPI bridge, the script that sends
learners' results to the server as Experience API (xAPI) statements; Feide sessions and CSRF protection), then a
privacy review that starts with *k*-suppression in insight (hiding groups under five learners); an HVL developer
reading the code and treating each test as a claim; a real Canvas and real Feide on the stage-1 server; a manual
accessibility test by people who use assistive technology daily; the DPO's review of the DPIA input; the 200-learner
load test and a restore drill on HVL's hardware; and a named system owner and maintainer who own the findings (Q31).
The checklist is [how-it-was-built.md](how-it-was-built.md) §7; the plan, in order of risk and with the AI's time
estimates, is [human-review.md](human-review.md) §4–§6.

## Status in one table

"AI only" in the last column means the AI's own tests and reviews, with no person involved.

| Area | Built | Verified how | Verified by |
|---|---|---|---|
| The ten H5P content types: author and play | Yes | Unit, integration and Chromium tests, including the ten real types from pinned GitHub commits (`apps/server/test/h5p/realTypes.browser.int.test.ts`; D-078) | AI only |
| Feide login and portal sessions (the portal is HVL Interaktiv's own pages outside Canvas, where people sign in with Feide) | Yes | Tests against a mock Feide (`tools/mock-platform`, D-049); never against real Feide | AI only |
| Canvas LTI 1.3: launch, Deep Linking (the LTI exchange in which a teacher picks an activity to place in a Canvas course), grades (Assignment and Grade Services, AGS), roster (Names and Role Provisioning Services, NRPS) | Yes, except the content bank in the Deep Linking picker, the duplicate in `/app/play` (`LTI-007`) and Dynamic Registration (`LTI-009`, not built; with it a Canvas administrator would register the tool by pasting one address instead of setting up its developer key by hand); the picker's «Lag ny aktivitet» (Create a new activity) opens the portal's page for making an activity (the pattern catalogue, `/laeringsdesign`) in a new tab (D-201) ([hand-off §1, §3](../handoff/README.md)) | Tests against a mock Canvas. The live-contract seam (`npm run test:live`) holds 19 checks meant for a real Canvas and Feide, which skip unless the `LIVE_*` variables name a target, and 17 tests of its own code (how it reads its settings, where it may send a token, how it follows Canvas's next-page links); it has run only against the mocks (`LIVE_TARGET=mock`), on the development machine and in every CI run | AI only |
| Upload security against CVE-2025-7062 (a vulnerability in the H5P server library, unpatched upstream) | Yes. Every uploaded file, the editor's included, comes from the files origin, and the app origin serves none of them as a file; it sends an activity's `.h5p` export only as a zip download with `nosniff` (`SEC-004`, D-153, `apps/server/src/http/createH5pRouter.ts:58-65`). Before it scans uploads, the server checks that clamd (the ClamAV virus scanner's service) reports a file it cannot scan in full (its `AlertEncrypted` and `AlertExceedsMax` settings), and refuses uploads until it does; `npm run clamd:check` makes the same check at deployment | Unit tests with bypass payloads (`FileTypeSniffer.bypass.test.ts`), integration tests, a strict and a lax clamd (ClamAV 1.4) on the development machine and in CI, the Docker smoke test. The decisions: our own defence, since upstream has no fix (D-003); a scanner wrapper that refuses every file it cannot show to be clean (D-110); every SVG refused on both upload paths (D-155) | AI only |
| Build secrets in H5P library code: tokens or keys that the machine which built a library left in its files (threat model T-81) | Yes: the same scan runs on every way a library is installed: the bundle tool, `seed:libraries`, an administrator's package import and, with `npm run libraries:check`, the installed library folder | Unit and integration tests (`apps/server/test/h5p/libraries/`, `tools/h5p-bundle/test/`) | AI only; the scan looks for known names and shapes of secrets, so it can miss one (D-110) |
| Teacher insight with *k*-suppression | Yes | Property-based tests (`insightSuppression.property.test.ts`) and a hand-calculated 30-learner fixture (`thirtyLearners.test.ts`) | AI only |
| Privacy operations: pseudonyms, yearly purge, data-subject requests, database roles, production start-up checks, log redaction | Yes | Integration tests on local PostgreSQL and Redis ([docs/ops/](../ops/README.md)) | AI only; the DPO has not reviewed the DPIA input (Q6) |
| Accessibility, WCAG 2.2 AA (Web Content Accessibility Guidelines) | Yes | axe (an automated accessibility checker) and Playwright, Chromium only. The suite runs in every CI run; `docs/accessibility/automated-run.json` holds the last whole-suite run that someone recorded, with its commit and counts | AI only; no manual results, so all 56 criteria are *Not yet determined* ([conformance report](../accessibility/WCAG-CONFORMANCE-REPORT.md)) |
| Docker image and app stack | Yes | The smoke test (`deploy/smoke/dockerSmoke.sh`, [docs/ops/docker.md](../ops/docker.md)) builds the image, starts the stack and checks it, on the development machine and, through the image workflow, on GitHub | AI only |
| Load | A k6 load-test harness in `tools/load/` (k6 2.3.0 in a container image pinned by digest, D-114) | A 20-learner smoke on one 4-CPU machine passed in early November 2026, on the code of that time; no later run is recorded. The 200-learner test has not run (runbook §8) | AI only |
| Backups and restore | Yes | Round trip on local services (`tools/ops/test/backupRoundTrip.test.mjs`); no restore drill on HVL hardware | AI only |
| Requirements overall | 138 requirements: 137 have a test whose title names them, and 1 is planned, `LTI-009` (Dynamic Registration, a COULD: the lowest priority) | "Tested" only means a test title carries the ID; it is not proof (`docs/TRACEABILITY.md:6-7`). The generated [TRACEABILITY.md](../TRACEABILITY.md) has the current count | AI only |
| CI on GitHub | Yes: a pull request merges into `main` only after GitHub's check «Session gate» has passed | GitHub's runs («Where to see today's results», below) | AI only: the checks run the AI's tests |

## Where to see today's results

GitHub runs these checks on the code and shows each run on the repository's **Actions** tab:

- **CI** (`.github/workflows/ci.yml`) runs the gate on a fresh machine on every pull request and every push to `main`
  (`.github/workflows/ci.yml:11-14`), and on `main` every Monday and when started by hand, so that a build broken from
  outside (an image or a package that is no longer there) shows within a week. It runs in seven parts at the same time:
  the build and the static checks, the unit and integration tests in three parts, the end-to-end flows, and the
  accessibility suite in two halves.
  Its last job, «Session gate», passes only when every part passed, and `main`'s rules let a pull request merge only
  after it has passed ([software-factory.md](../ops/software-factory.md) §3.3). A part that fails turns «Session gate»
  red, and the pull request cannot merge until «Session gate» passes: after a fix, or, when the failure was not caused
  by the change, after the failed part is run again on the same commit.
- **The image workflow** (`.github/workflows/docker.yml`) builds the server's container image and runs the app stack's
  smoke test in it, on the same events as CI.
- **Code scanning** with CodeQL, GitHub's static analysis, in GitHub's default setup (a repository setting, not a file
  here), analyses the JavaScript and TypeScript code and the workflows on every pull request, every push to `main` and
  once a week. A finding in a pull request is added as a comment on its line and can fail the pull request's
  code-scanning check.
- **Advisories** (`.github/workflows/audit.yml`) runs on `main` every day at 04:23 UTC: it checks the lock file and
  fails on any high or critical published security advisory for a production dependency that has no reviewed
  exception, so a vulnerability published between pushes shows within a day.
- **Weekly facts** (`.github/workflows/factory.yml`) runs on Mondays after CI's and the image workflow's weekly runs.
  It gathers what needs watching (releases newer than the pinned versions, whether H5P's repositories still have each
  pinned tag and commit, exceptions and dates that end soon, `main`'s rules), scores the repository's supply-chain
  practices with Scorecard from the OpenSSF (Open Source Security Foundation), and fails when something needs a decision ([software-factory.md](../ops/software-factory.md) §2).

Only «Session gate» is required by `main`'s rules. A red image build or a code-scanning finding shows on the pull
request but does not by itself stop a merge: it is up to the person who merges to notice it. A scheduled run that
fails shows on the Actions tab, and GitHub notifies the user who last changed that workflow's schedule or turned it
back on, as that user's notification settings say.

To see the current state, open the Actions tab and the latest run of each on `main`. For example, at commit `9391ab4`
on `main` CI passed, every part and «Session gate»
([run 47393386930](https://github.com/bobthebob58/HVL-INTERAKTIV/actions/runs/47393386930)), and so did the image
workflow ([run 47393386987](https://github.com/bobthebob58/HVL-INTERAKTIV/actions/runs/47393386987)) and code scanning
([run 47393386165](https://github.com/bobthebob58/HVL-INTERAKTIV/actions/runs/47393386165)). GitHub keeps a run's log
only for a limited period (at most 90 days for a public repository), so look at a recent run.

## The honest caveat

- **AI-written.** On `main` at commit `9391ab4`, 470 of the 514 commits are by Claude; the other 44 are merges of pull
  requests, made on GitHub from the repository owner's account (`git log --format='%an'` counts them). The repository
  owner decides what the product should do, approves the plans and merges the pull requests, and has tried the app in a
  Codespace and looked at screenshots of it. That is using the app, not reviewing its code.
- **Tests and reviews by the same author.** The AI wrote the code, the tests and every review round, and checked its own
  tests by changing the code on purpose (mutation checks). Where PROGRESS.md and `docs/privacy/DPIA-INPUT.md` §10 say
  "independent review", they mean separate AI agent passes, not people.
- **No human review yet.** No code review by a person is recorded. Of the 44 pull requests merged into `main` by commit
  `9391ab4`, none has an approving or change-requesting review from a person. Apart from replies, the only review
  entries on GitHub are code scanning's comments on four pull requests. On three of them, replies say where each finding was fixed; the AI
  wrote those replies, and they were posted through the repository owner's account, which the AI's GitHub connection
  uses, so on GitHub they look like the owner's. On the fourth, the findings were fixed in a later commit with no
  reply. The planned reading of a sample of the code by an HVL developer has not happened
  ([human-review.md](human-review.md) §3).
- **What the method did show.** The record also shows the checks working: AI reviews found faults that were confirmed
  and fixed (PROGRESS.md counts them per review); faults that full test runs found were first reproduced with a failing
  test, and the same test passed after the fix; mutation checks exposed weak tests, and the tests added for them fail on
  those mutations ([how-it-was-built.md](how-it-was-built.md) §3 gives examples). They were targeted, not systematic: no
  mutation-testing tool is installed.
- **Why a human review comes next.** One author's code, tests and reviews can share blind spots. The record shows it:
  full test runs keep finding faults the AI reviews missed, for example the grade worker claiming three jobs with a
  limit of one (caught by `apps/server/test/grades/gradeSyncFlood.int.test.ts` in a full server run), faults that showed
  only when the checks ran on a fully loaded processor, and a test that passed on the development machine only because
  a developer `.env` file existed there, which GitHub's fresh machine exposed ([how-it-was-built.md](how-it-was-built.md)
  §3.2, §5.2). A person reading the riskiest modules first is the cheapest way to find what the method cannot. Where to
  start: [human-review.md](human-review.md).
- **Mocks, not HVL's services.** Canvas and Feide have been tested against mocks only ([root README](../../README.md),
  status; [hand-off §3](../handoff/README.md)); stage 1 is the first contact with the real ones.

## Who is accountable

| Role | Who |
|---|---|
| System owner (*systemeigar*) at HVL | **Not named.** *(IT to fill in.)* Open question Q31 in PROGRESS.md (D-116): needed before stage 1 |
| Maintainer (*forvaltar*) at HVL: patches, image rebuilds, the yearly key and purge steps | **Not named.** *(IT to fill in)*; Q31: needed before stage 2 at the latest, since the runbook's steps need one ([docs/ops/runbook.md](../ops/runbook.md) §4–§7) |
| Product decisions, until the above are named | The repository owner (PROGRESS.md and docs/DECISIONS.md record the decisions) |
| Data protection | HVL's data protection officer reviews the DPIA input (Q6) |
| Canvas | TeCopp, HVL's Canvas team (docs/GLOSSARY.md): the developer key and test courses (Q4, Q13) |
| Security reports | Private reporting per [SECURITY.md](../../SECURITY.md); HVL's e-mail address there is still a placeholder |

**HVL's bachelor students in programming (spring 2027).** Their project is to review this AI-written code with their
own tools and to finish the Canvas integration against ALU's Canvas test instance (D-101;
[hand-off index](../handoff/README.md)). That review is welcome evidence, but it has a limit: it is a one-term student
project. It does not replace a named system owner and maintainer, HVL IT's own security review or the DPO's review,
and the hand-off index says the tasks that need a person or system at HVL "are not student tasks" (§2).

## The pack's documents

| Document | What it holds |
|---|---|
| [README.md](README.md) | This overview: stages, method, what people must review and test, status, caveat, accountability |
| [architecture.md](architecture.md) | Components, trust boundaries, network flows, data stores, secrets and deployment |
| [threat-model.md](threat-model.md) | A threat model draft: threats listed by trust boundary, each classed by STRIDE (spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege), with mitigations, evidence and residual risks |
| [ros-analyse.md](ros-analyse.md) | A draft ROS-analyse (risk and vulnerability analysis) for IT to correct |
| [human-review.md](human-review.md) | What has and has not been reviewed, by whom, and what people should review first |
| [how-it-was-built.md](how-it-was-built.md) | The method: the plan, build, test, verify cycle; fixes as experiments; adversarial AI review; the local gate and GitHub CI compared; the evidence, and what people still need to check |
| [compared-with-h5p.md](compared-with-h5p.md) | What the service adds to the H5P software in security and privacy, row by row with the file or test that shows it; where it is not better; and what is not verified (H5P.com) |
| [compared-with-h5p-nynorsk.md](compared-with-h5p-nynorsk.md) | What a Nynorsk author and learner meet in H5P as it comes and in HVL Interaktiv, area by area with the decision or test that shows it, and what is still English, Bokmål or unreviewed |
| [compared-with-h5p-accessibility.md](compared-with-h5p-accessibility.md) | What the service adds to H5P's user interface and accessibility (its own pages, HVL's theme, repairs of H5P's markup, the publish check), with the file or test that shows it, and what no person has tested yet |
| [test-environment.md](test-environment.md) | The stage-1 request: an isolated test install with made-up data only |
| [sbom.cdx.json](sbom.cdx.json) | A CycloneDX software bill of materials (SBOM), made by `npm run sbom` ([tools/sbom/](../../tools/sbom/README.md)) |

## Where the evidence is

| Evidence | Where |
|---|---|
| Why each choice was made (D-001 onwards, with their amendments) | [docs/DECISIONS.md](../DECISIONS.md) |
| Requirement → code → test (generated) | [docs/TRACEABILITY.md](../TRACEABILITY.md) |
| How to check the code against the specs, and its known limitations | [docs/EVALUATOR-GUIDE.md](../EVALUATOR-GUIDE.md) (§2, §6) |
| Personal data, legal basis, residual risks R1–R46, the DPO's questions | [docs/privacy/DPIA-INPUT.md](../privacy/DPIA-INPUT.md) |
| A short way into the DPIA input for the DPO's first meeting: the residuals by theme | [docs/privacy/dpo-first-meeting.md](../privacy/dpo-first-meeting.md) |
| Every stored field, Redis key and log field | [docs/privacy/DATA-INVENTORY.md](../privacy/DATA-INVENTORY.md) |
| Operations: what IT provides, secrets, backups, monitoring, the deployment checklist | [docs/ops/runbook.md](../ops/runbook.md) and [docs/ops/](../ops/README.md) |
| Accessibility conformance (automated results; manual pending) | [docs/accessibility/WCAG-CONFORMANCE-REPORT.md](../accessibility/WCAG-CONFORMANCE-REPORT.md) |
| Today's results of the checks on GitHub | The repository's Actions tab: the latest runs on `main` |
| What is done, what needs HVL, what passes to the students | [docs/handoff/README.md](../handoff/README.md) |
| The build's history and progress, open questions Q1–Q40 (there is no Q11), every gate's output | [PROGRESS.md](../../PROGRESS.md) |
