# IT assurance pack: start here

| | |
|---|---|
| **For** | HVL IT: operations and security staff at HVL (Høgskulen på Vestlandet, Western Norway University of Applied Sciences) who decide whether HVL Interaktiv may be hosted, first for testing only |
| **Status** | **Draft for HVL IT to correct.** Lines marked *(IT to fill in)* are HVL facts the repository cannot know |
| **Written by** | The same AI assistant (Claude) that wrote the code. The figures in the status table and the caveat are from commit `43c6673` on `main` and from GitHub's API at that commit, unless a row names a later source; what changed after it is in [PROGRESS.md](../../PROGRESS.md) and [docs/DECISIONS.md](../DECISIONS.md). Each `file:line` reference here has been re-pointed and read against its sentence (D-146, D-194), and a test fails when the lines a reference points at no longer hold the text it was written for (`tools/doc-lint/test/sourcePointers.test.mjs`; `npm run pointers:check`) |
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
CLAUDE.md §2 and D-110 describe the deployment. Learners are stored as keyed pseudonyms, with no names or e-mail
addresses; the one exception is a learner's Canvas ID, kept encrypted in a grade job (the queued task that sends a
score to Canvas) until 30 days after the job stops (`DATA-002` and its D-104 amendment). Teachers see aggregates with
groups under five hidden (`INS-006`). It is open source (GPL-3.0-or-later, D-015) and still in development. The code is
on `main` on GitHub, where GitHub's continuous integration (CI) and the image workflow (which builds the server image
and runs the app stack's smoke test in it) passed at commit `43c6673` (the runs are listed under the status table;
PROGRESS.md's log holds the output of the full local check, the gate). Two security controls guard what comes in: the
server proves clamd's alert settings (that clamd, the ClamAV virus scanner's service, reports a file it cannot scan in
full) before it scans uploads, and one scan for a build machine's secrets runs on every way an H5P library gets in
(D-110).

## What we ask of IT, in stages

| Stage | What it is | What it needs from IT | What must be true first |
|---|---|---|---|
| **0** | Students and reviewers run the app on their own machines or in GitHub Codespaces, against the mock Feide and mock Canvas, with made-up users ([.devcontainer/README.md](../../.devcontainer/README.md); D-049) | Nothing | — |
| **1** | An **isolated test server**: made-up data only, Feide test users, HVL's test Canvas, named testers, time-limited | A host, two DNS names and certificates, PostgreSQL 16, Redis 7, S3-compatible storage in the European Economic Area (EEA), a clamd, outbound access to Feide and the test Canvas: **[test-environment.md](test-environment.md)** | IT's go-ahead after reading this pack; a named system owner and a contact for the test install (Q31); Feide registration (Q3); a test developer key from TeCopp, HVL's Canvas team (Q4, Q13); the hosting answers (Q5) |
| **2** | A **pilot** with real students in one or two courses | Production operation: every line of the deployment checklist ([runbook §9](../ops/runbook.md)), backups, monitoring, an operations agreement *(IT to fill in)* | The approval of the DPIA (data protection impact assessment) by HVL's data protection officer (DPO) (Q6); a human security review ([human-review.md](human-review.md)); the ROS-analyse (risk and vulnerability analysis, [ros-analyse.md](ros-analyse.md)); an operations agreement and a named maintainer (Q31); the review by ALU, HVL's unit for the development of learning and teaching, of the learning-design studio's draft texts (Q17); the manual accessibility run (`UD-031`); the 200-learner load test and a restore drill (runbook §8, §6) |

The Q numbers are the open questions in [PROGRESS.md](../../PROGRESS.md), «Open questions and blockers». The
stages are recorded in D-116; PROGRESS.md's «Blocks» column names a build session or "the pilot" (stage 2) instead.

## How it was built and checked

The service was built in six milestones (build sessions), each in one cycle: read only the specs it lists, plan (the
repository owner approves it; PROGRESS.md records the approval for every milestone but the first), build small
documented files, test, review, verify, and pass a gate (the full set of checks) logged in PROGRESS.md (CLAUDE.md
§4). Later changes come in smaller steps, each with the full gate or a targeted check chosen by its risk (D-160). The
rule for a fix was an experiment: reproduce the fault with a test that fails, fix it, and show the same test passing;
from the last milestone on, skeptics also broke the code on purpose (mutation checks) or put the old code back, to
check that the tests notice ([human-review.md](human-review.md) §2.2). Reviews were adversarial: each AI reviewer took
one lens, and in most rounds a skeptic agent tried to refute each finding. Two automated checks followed: the local gate
(144 steps in the last milestone, with 19 filtered and 89 per-requirement runs that CI does not do) and GitHub CI,
which runs the committed workflow on a fresh machine and keeps its log. Both run tests the same AI wrote, so neither
replaces a person ([how-it-was-built.md](how-it-was-built.md)).

## What people must review and test

No person has reviewed the code yet. What people need to do, security first: a security review of the riskiest code
(the LTI launch and the ltik, the token that identifies a launch; uploads and the files origin; the grade worker; the
xAPI bridge, the script that sends learners' results to the server as Experience API (xAPI) statements; Feide
sessions and cross-site request forgery (CSRF) protection), then a privacy review that starts with *k*-suppression in
insight (hiding groups under five learners); an HVL developer reading the code and treating each test as a claim; a
real Canvas and real Feide on the stage-1 server; a manual accessibility test by people who use assistive technology
daily; the DPO's review of the DPIA input; the 200-learner load test and a restore drill on HVL's hardware; and a named
system owner and maintainer who own the findings (Q31). The checklist is [how-it-was-built.md](how-it-was-built.md) §7;
the plan, in order of risk and with the AI's time estimates, is [human-review.md](human-review.md) §4–§6.

## Status in one table

| Area | Built | Verified how | Verified by |
|---|---|---|---|
| The ten H5P content types: author and play | Yes | Unit, integration and Chromium tests, including the ten real types from pinned GitHub commits (`apps/server/test/h5p/realTypes.browser.int.test.ts`; D-078) | AI only |
| Feide login and portal sessions (the portal is HVL Interaktiv's own pages outside Canvas, where people sign in with Feide) | Yes | Tests against a mock Feide (`tools/mock-platform`, D-049); never against real Feide | AI only |
| Canvas LTI 1.3: launch, Deep Linking (the LTI exchange in which a teacher picks an activity to place in a Canvas course), grades (Assignment and Grade Services, AGS), roster (Names and Role Provisioning Services, NRPS) | Yes, except the content bank in the Deep Linking picker, the duplicate in `/app/play` (`LTI-007`) and Dynamic Registration (`LTI-009`, not built; with it a Canvas administrator would register the tool by pasting one address instead of setting up its developer key by hand); the picker's «Lag ny aktivitet» (Create a new activity) opens the portal's page for making an activity (the pattern catalogue, `/laeringsdesign`) in a new tab (D-201) ([hand-off §1, §3](../handoff/README.md)) | Tests against a mock Canvas; the live-contract seam (`npm run test:live`, 36 tests meant for a real Canvas and Feide) has run against the mocks only, locally (PROGRESS.md's log) and in GitHub CI runs 42170423046, 42183630447, 42205391766, 42253214678 and 42266303529 | AI only |
| Upload security against CVE-2025-7062 (a vulnerability in the H5P server library, unpatched upstream) | Yes. Every uploaded file, the editor's included, comes from the files origin, and the app origin serves none of them as a file; it sends an activity's `.h5p` export only as a zip download with `nosniff` (`SEC-004`, D-153, `apps/server/src/http/createH5pRouter.ts:56-63`). The server refuses uploads until clamd proves `AlertEncrypted` and `AlertExceedsMax` (`npm run clamd:check` checks them at deployment) | Unit tests with bypass payloads (`FileTypeSniffer.bypass.test.ts`), integration tests, a strict and a lax local clamd 1.4.6 (also in CI), the Docker smoke test. The decisions: our own defence, since upstream has no fix (D-003); a scanner wrapper that refuses every file it cannot show to be clean (D-110); every SVG refused on both upload paths (D-155) | AI only |
| Build secrets in H5P library code: a build machine's tokens baked into a library's files (threat model T-81) | Yes: one scan on the bundle, `seed:libraries`, an admin's package import and, with `npm run libraries:check`, the installed library folder | Unit and integration tests (`apps/server/test/h5p/libraries/`, `tools/h5p-bundle/test/`); the ten real packages and the development machine's 77 library folders pass (PROGRESS.md's session log records the run) | AI only; the scan is a heuristic (D-110) |
| Teacher insight with *k*-suppression | Yes | Property-based tests (`insightSuppression.property.test.ts`) and a hand-calculated 30-learner fixture (`thirtyLearners.test.ts`) | AI only |
| Privacy operations: pseudonyms, yearly purge, data-subject requests, database roles, production start-up checks, log redaction | Yes | Integration tests on local PostgreSQL and Redis ([docs/ops/](../ops/README.md)) | AI only; the DPO has not reviewed the DPIA input (Q6) |
| Accessibility, WCAG 2.2 AA (Web Content Accessibility Guidelines) | Yes | axe (an automated accessibility checker) and Playwright, Chromium only: 558 tests passed in the last milestone's gate, and the suite passed again in GitHub CI runs 42170423046, 42183630447, 42205391766, 42253214678 and 42266303529; the latest recorded run, 726 tests at commit `c1739f0`, is in `docs/accessibility/automated-run.json` | AI only; no manual results, so all 56 criteria are *Not yet determined* ([conformance report](../accessibility/WCAG-CONFORMANCE-REPORT.md)) |
| Docker image and app stack | Yes | Smoke test in the development sandbox ([docs/ops/docker.md](../ops/docker.md)) and on GitHub's runner: `.github/workflows/docker.yml` passed on the five commits below the table for which an image run is named (`3eeea8d`, `8d4eaf0`, `38b1743`, `9bfa1b2` and `43c6673`; runs 42166052745, 42170423045, 42205391749, 42253214575 and 42266303382) | AI only; GitHub keeps the run logs |
| Load | A k6 load-test harness in `tools/load/` (k6 2.3.0 in a container image pinned by digest, D-114) | 20-learner smoke on one 4-CPU machine passed; the 200-learner test has not run (runbook §8) | AI only |
| Backups and restore | Yes | Round trip on local services (`tools/ops/test/backupRoundTrip.test.mjs`); no restore drill on HVL hardware | AI only |
| Requirements overall | At commit `43c6673`, 123 of 126 had a test that names them and 3 were planned; the generated `docs/TRACEABILITY.md` has the current count | "Tested" only means a test title carries the ID; it is not proof (`docs/TRACEABILITY.md:6-7`) | AI only |
| Continuous integration | Yes: the whole service and its security controls passed CI before they were merged into `main` | The runs listed below the table, failed runs included | AI only; GitHub keeps the run logs |

**GitHub's runs behind the table.** GitHub's CI workflow, `.github/workflows/ci.yml`, runs the whole check on a fresh
machine on every push to `main` and every pull request (`.github/workflows/ci.yml:11-14`); it also runs on `main` every
Monday and when started by hand, so that a build broken from outside (an image digest, a download or a registry package
gone) shows within a week (D-185). Its last job, «Session gate», decides the run, and `main`'s rules let a pull request
in only after that job has passed (D-185). The image workflow, `.github/workflows/docker.yml`, builds the server image
and runs the app stack's smoke test on the same events. GitHub keeps each run's log. The runs this page cites, oldest
first:

- On `72e5516`, which held the first five milestones, CI passed (run 41066236672). On its merge into `main`, one
  end-to-end test failed (run 41075981429): it pressed «Lagre» (Save) before the editor could save, a real fault on a
  slow device, fixed in the last milestone's code (PROGRESS.md, Q16).
- On `3eeea8d`, the last milestone's code (which also carried that end-to-end fix and the Codespaces dev container),
  the first CI run to finish failed 1 of 27,933 tests (run 42166052880): GitHub's fresh runner has no developer
  `apps/server/.env`, which the local gate could not see. The fault was reproduced locally and fixed in `8d4eaf0`. The
  image workflow passed (run 42166052745).
- On `8d4eaf0`, the last milestone's code with that fix, CI passed every step (run 42170423046): 27,932 tests passed
  and 1 was skipped, the end-to-end flows, the live-contract seam against the mocks and the accessibility suite
  included. The image workflow passed (run 42170423045).
- On `eb79b30`, which changed documents only on top of `8d4eaf0`, CI passed again (run 42183630447).
- On `38b1743`, the merge of `eb79b30` into `main`, CI (run 42205391766) and the image workflow (run 42205391749)
  passed.
- On `9bfa1b2`, which added the clamd settings probe and the build-secret scan on every way in, CI passed every step
  (run 42253214678) and the image workflow passed (run 42253214575). Locally this commit had the full test run (725
  files, 28,007 tests) and the Docker smoke test, not the whole gate.
- On `43c6673`, the merge of `9bfa1b2` into `main`, the image workflow (run 42266303382) and CI (run 42266303529)
  passed, every step.

The whole local gate of the last milestone passed on `5a5b8c3`; PROGRESS.md's session log holds its output.

## The honest caveat

- **AI-written.** At commit `43c6673`, 221 of the repository's 224 commits were by Claude; the other three were
  merges of pull requests, made on GitHub from the repository owner's account (`git log --format='%an'`). The
  repository owner decides what the product should do, approves the build plans (PROGRESS.md records the approval of
  every milestone's plan but the first) and merges pull requests, and has tried the app in a Codespace (commit
  `0943a73`) and looked at screenshots (PROGRESS.md). That is using the app, not reviewing its code.
- **Tests and reviews by the same author.** The AI wrote the code, the tests and every review round, and checked its own
  tests by changing the code on purpose (mutation checks). Where PROGRESS.md and `docs/privacy/DPIA-INPUT.md` §10 say
  "independent review", they mean separate AI agent passes, not people.
- **No human review yet.** No code review by a person is recorded. The three pull requests merged into `main` up to
  commit `43c6673` had no review on GitHub (0 reviews, read through GitHub's API), and the planned reading of a sample
  of the code by an HVL developer has not happened (PROGRESS.md carries it to the pilot list).
- **What the method did show.** The record also shows the checks working: reviews with recorded counts confirmed and
  fixed 209 findings, 187 in four milestone reviews (16, 120, 33 and 18, in PROGRESS.md) and 22 in the reviews of the
  build-secret scan (13) and the clamd settings probe (9), recorded in the description on GitHub of the pull request
  merged as `43c6673`; faults found by full runs were reproduced, and the same test passed after the fix (for example
  the grade claim, and the `.env` case in `8d4eaf0`); mutation checks exposed weak tests, and the tests added for them
  fail on those mutations (recorded in D-110). They were targeted, not systematic: no mutation-testing tool is
  installed ([how-it-was-built.md](how-it-was-built.md) §3).
- **Why a human review comes next.** One author's code, tests and reviews can share blind spots. The record shows it:
  full test runs keep finding faults the AI reviews missed, for example the grade worker claiming three jobs with a
  limit of one (caught by `apps/server/test/grades/gradeSyncFlood.int.test.ts` in a full server run), three faults
  found when a gate ran under full processor load, and a test that passed locally only because a developer `.env`
  exists (GitHub CI run 42166052880); PROGRESS.md's log records each. A person reading the riskiest modules first is
  the cheapest way to find what the method cannot. Where to start: [human-review.md](human-review.md).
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
| What is done, what needs HVL, what passes to the students | [docs/handoff/README.md](../handoff/README.md) |
| The build's history and progress, open questions Q1–Q40 (there is no Q11), every gate's output | [PROGRESS.md](../../PROGRESS.md) |
