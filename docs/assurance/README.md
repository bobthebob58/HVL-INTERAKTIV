# IT assurance pack: start here

| | |
|---|---|
| **For** | HVL IT: operations and security staff who decide whether HVL Interaktiv may be hosted, first for testing only |
| **Status** | **Draft for HVL IT to correct.** Lines marked *(IT to fill in)* are HVL facts the repository cannot know |
| **Written** | 2026-11-05, at the repository owner's request, by the same AI assistant (Claude) that wrote the code; updated three times on 2026-11-06, last after pull requests #18 and #21 were merged. Figures are from commit `43c6673` (`main` after pull request #21) and GitHub's API, read 2026-11-06, last at 18:44 UTC. Line references were re-pointed on 2026-11-26 by following each through the repository's history (D-146); on 2026-12-02 each was read against its sentence and corrected, and a test holds them since (D-194) |
| **Reviewed by** | Nobody yet. No person has reviewed this pack, the code or its tests |

## Samandrag (nynorsk)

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

A tool for HVL teachers to build short, accessible H5P activities from research-based patterns, place them in Canvas
with LTI 1.3, and see anonymised insight before the next seminar ([root README](../../README.md)). It is one Node.js 24
server process (Express 5 with the Next.js web app inside it) that uses PostgreSQL 16, Redis 7 and S3-compatible
storage, logs in through Feide, and serves uploaded files from a second host name (CLAUDE.md §2; D-068; D-012; D-110).
Learners are stored as keyed pseudonyms, with no names or e-mail addresses; the one exception is a learner's Canvas ID,
kept encrypted in a grade job until 30 days after the job stops (`DATA-002` and its D-104 amendment). Teachers see
aggregates with groups under five hidden (`INS-006`). It is open source (GPL-3.0-or-later, D-015) and still in
development: the last build session, S6, passed its gate on the development machine on 2026-11-06 (PROGRESS.md, session
log «2026-11-06 · S6 gate») and passed GitHub CI in pull request #18, which the owner merged into `main` the same day;
CI and the image workflow then passed on `main` (the last row of the status table). Pull request #21, merged later that
day, added two security controls: the server proves clamd's alert settings before it scans uploads, and one scan for a
build machine's secrets now runs on every way an H5P library gets in (D-110's amendments of 2026-11-06).

## What we ask of IT, in stages

| Stage | What it is | What it needs from IT | What must be true first |
|---|---|---|---|
| **0** | Students and reviewers run the app on their own machines or in GitHub Codespaces, against the mock Feide and mock Canvas, with made-up users ([.devcontainer/README.md](../../.devcontainer/README.md); D-049) | Nothing | — |
| **1** | An **isolated test server**: made-up data only, Feide test users, HVL's test Canvas, named testers, time-limited | A host, two DNS names and certificates, PostgreSQL 16, Redis 7, S3-compatible storage in the EEA, a clamd, outbound access to Feide and the test Canvas: **[test-environment.md](test-environment.md)** | IT's go-ahead after reading this pack; a named system owner and a contact for the test install (Q31); Feide registration (Q3); TeCopp's test developer key (Q4, Q13); the hosting answers (Q5) |
| **2** | A **pilot** with real students in one or two courses | Production operation: every line of the deployment checklist ([runbook §9](../ops/runbook.md)), backups, monitoring, an operations agreement *(IT to fill in)* | The DPO's approval of the DPIA (Q6); a human security review ([human-review.md](human-review.md)); the ROS-analyse ([ros-analyse.md](ros-analyse.md)); an operations agreement and a named maintainer (Q31); ALU's review of the studio drafts (Q17); the manual accessibility run (`UD-031`); the 200-learner load test and a restore drill (runbook §8, §6) |

The Q numbers are the open questions in [PROGRESS.md](../../PROGRESS.md), «Open questions and blockers». The
stages are recorded in D-116; PROGRESS.md's «Blocks» column names a session or "the pilot" (stage 2) instead.

## How it was built and checked

Each session, S1 to S6, ran one cycle: read only the specs it lists, plan (the owner's approval is recorded for S2–S6),
build small documented files, test, review, verify, and pass a session gate logged in PROGRESS.md (CLAUDE.md §4). The
rule for a fix was an experiment: reproduce the fault with a test that fails, fix it, and show the same test passing;
from S6, skeptics also broke the code on purpose (mutation checks) or put the old code back, to check that the tests
notice ([human-review.md](human-review.md) §2.2). Reviews were adversarial: each AI reviewer took one lens, and in most
rounds a skeptic agent tried to refute each finding. Two automated checks followed: the local gate (for S6, 144 steps,
with 19 filtered and 89 per-requirement runs that CI does not do) and GitHub CI, which runs the committed workflow on a
fresh machine and keeps its log. Both run tests the same AI wrote, so neither replaces a person
([how-it-was-built.md](how-it-was-built.md)).

## What people must review and test

No person has reviewed the code yet. What people need to do, security first: a security review of the riskiest code
(the LTI launch and the ltik, uploads and the files origin, the grade worker, the xAPI bridge, Feide sessions and
CSRF), then a privacy review that starts with *k*-suppression in insight; an HVL developer reading the code and
treating each test as a claim; a real Canvas and real Feide on the stage-1 server; a manual accessibility test by
people who use assistive technology daily; the DPO's review of the DPIA input; the 200-learner load test and a
restore drill on HVL's hardware; and a named system owner and maintainer who own the findings (Q31). The checklist
is [how-it-was-built.md](how-it-was-built.md) §7; the plan, in order of risk and with the AI's time estimates, is
[human-review.md](human-review.md) §4–§6.

## Status in one table

| Area | Built | Verified how | Verified by |
|---|---|---|---|
| The ten H5P content types: author and play | Yes (S2, S4) | Unit, integration and Chromium tests, including the ten real types from pinned GitHub commits (`apps/server/test/h5p/realTypes.browser.int.test.ts`; D-078) | AI only |
| Feide login and portal sessions | Yes (S3) | Tests against a mock Feide (`tools/mock-platform`, D-049); never against real Feide | AI only |
| Canvas LTI 1.3: launch, Deep Linking, grades (AGS), roster (NRPS) | Yes (S3, S6), except the picker's content bank and "new from a pattern", the duplicate in `/app/play`, and Dynamic Registration (`LTI-009`, not built) ([hand-off §1, §3](../handoff/README.md)) | Tests against a mock Canvas; the live-contract seam (36 tests) has run against the mocks only (PROGRESS.md, S6 step 7), also in GitHub CI run 42170423046 and the later passing runs 42183630447, 42253214678 (pull request #21), 42205391766 and 42266303529 (on `main`) | AI only |
| Upload security against CVE-2025-7062 (unpatched upstream) | Yes (S2, S6); since D-153 every uploaded file, the editor's included, comes from the files origin, and the app origin serves none (`SEC-004`, `apps/server/src/http/createH5pRouter.ts:56-63`). Since pull request #21 the server refuses uploads until clamd proves `AlertEncrypted` and `AlertExceedsMax` (`npm run clamd:check` at deployment) | Unit tests with bypass payloads (`FileTypeSniffer.bypass.test.ts`), integration tests, a strict and a lax local clamd 1.4.6 (also in CI), the Docker smoke test (D-003, D-110, D-155) | AI only |
| Build secrets in H5P library code (threat model T-81) | Yes (S6; pull request #21): one scan on the bundle, `seed:libraries`, an admin's package import and, with `npm run libraries:check`, the installed library folder | Unit and integration tests (`apps/server/test/h5p/libraries/`, `tools/h5p-bundle/test/`); the ten real packages and the development machine's 77 library folders pass (PROGRESS.md, session log of 2026-11-06) | AI only; the scan is a heuristic (D-110's amendment of 2026-11-06) |
| Teacher insight with *k*-suppression | Yes (S6) | Property-based tests (`insightSuppression.property.test.ts`) and a hand-calculated 30-learner fixture (`thirtyLearners.test.ts`) | AI only |
| Privacy operations: pseudonyms, yearly purge, data-subject requests, database roles, production start-up checks, log redaction | Yes (S1, S6) | Integration tests on local PostgreSQL and Redis ([docs/ops/](../ops/README.md)) | AI only; the DPO has not reviewed the DPIA input (Q6) |
| Accessibility, WCAG 2.2 AA | Yes (S4–S6) | axe and Playwright, Chromium only: 558 tests passed on 2026-11-05 (`docs/accessibility/automated-run.json` now records the latest run, 682 tests on 2026-12-02), and again in GitHub CI run 42170423046 on 2026-11-06 and the later passing runs 42183630447, 42253214678 (pull request #21), 42205391766 and 42266303529 (on `main`) | AI only; no manual results, so all 56 criteria are *Not yet determined* ([conformance report](../accessibility/WCAG-CONFORMANCE-REPORT.md)) |
| Docker image and app stack | Yes (S6) | Smoke test in the development sandbox ([docs/ops/docker.md](../ops/docker.md)) and on GitHub's runner: `.github/workflows/docker.yml` passed in pull request #18 (runs 42166052745 on `3eeea8d` and 42170423045 on `8d4eaf0`), on `main` after its merge (run 42205391749, on `38b1743`), in pull request #21 (run 42253214575, on `9bfa1b2`) and on `main` after that merge (run 42266303382, on `43c6673`) | AI only; GitHub keeps the run logs |
| Load | Harness built (D-114) | 20-learner smoke on one 4-CPU machine passed; the 200-learner test has not run (runbook §8) | AI only |
| Backups and restore | Yes (S6) | Round trip on local services (`tools/ops/test/backupRoundTrip.test.mjs`); no restore drill on HVL hardware | AI only |
| Requirements overall | 123 of 126 have a test that names them; 3 are planned | "Tested" only means a test title carries the ID; it is not proof (`docs/TRACEABILITY.md:6-7`) | AI only |
| Continuous integration | S1–S5 passed on GitHub in pull request #8 (run 41066236672), S6 in pull request #18 and the security follow-ups in pull request #21; all three are merged into `main` | The CI run on `main` after #8's merge failed in one end-to-end test (run 41075981429; PROGRESS.md, Q16); its fix, the Codespaces dev container and S6 went to `main` in pull request #18, since CI ran only on pushes to `main` and on pull requests (`.github/workflows/ci.yml:11-14`; a weekly run and a run by hand came later, D-185). That pull request's first finished run (42166052880, on `3eeea8d`) failed 1 of 27,933 tests: GitHub's fresh runner has no developer `apps/server/.env`, which the local gate could not see; reproduced locally and fixed in `8d4eaf0`. The Session gate then passed on `8d4eaf0` (run 42170423046, every step, finished 06:45:23 UTC on 2026-11-06): 27,932 tests passed and 1 skipped of 27,933, the end-to-end flows, the live seam against the mocks and the accessibility suite included; and again on the last head, `eb79b30`, which changed documents only (run 42183630447). The owner merged #18 as `38b1743` on 2026-11-06, and on `main` CI (run 42205391766) and the image workflow (run 42205391749) passed. Pull request #21 (`9bfa1b2`) passed CI (run 42253214678, every step of the job «Session gate») and the image workflow (run 42253214575) and was merged as `43c6673`; on `main` the image workflow passed (run 42266303382) and CI (run 42266303529) passed, every step (17:57–18:44 UTC). The local S6 gate passed on `5a5b8c3` on 2026-11-06; pull request #21 was checked locally with the full test run (725 files, 28,007 tests) and the Docker smoke, not the whole gate | AI only; GitHub keeps the run logs |

## The honest caveat

- **AI-written.** 221 of the repository's 224 commits are by Claude; the other three are the merges of pull requests #8,
  #18 and #21, made on GitHub from the repository owner's account (`git log --format='%an'` at `43c6673`, 2026-11-06).
  The owner made the
  product decisions, approved the plans of S2–S6 (PROGRESS.md), tried the app in a Codespace (commit `0943a73`) and
  looked at screenshots (PROGRESS.md, S4). That is using the app, not reviewing its code.
- **Tests and reviews by the same author.** The AI wrote the code, the tests and every review round, and checked its own
  tests by changing the code on purpose (mutation checks). Where PROGRESS.md and `docs/privacy/DPIA-INPUT.md` §10 say
  "independent review", they mean separate AI agent passes, not people.
- **No human review yet.** No code review by a person is recorded. Pull request #8 was merged with no review on GitHub
  (0 reviews, read through GitHub's API on 2026-11-05), pull requests #18 and #21 were merged with none either (read
  2026-11-06), and the planned "an HVL developer reads a sample" has not happened (PROGRESS.md, S6 step 10).
- **What the method did show.** The record also shows the checks working: reviews with recorded counts confirmed and
  fixed 209 findings (PROGRESS.md: S1 16, S4 120, S5 33, S6 step 10 18; pull request #21's description on GitHub: 13
  on the build-secret scan and 9 on the clamd settings probe); faults found by full runs were reproduced, and
  the same test passed after the fix (for example the grade claim, and the `.env` case in `8d4eaf0`); mutation checks
  exposed weak tests, and the tests added since fail on those mutations (D-110's amendments of 2026-11-05). They were
  targeted, not systematic: no mutation-testing tool is installed ([how-it-was-built.md](how-it-was-built.md) §3).
- **Why a human review comes next.** One author's code, tests and reviews can share blind spots. The record shows it:
  full test runs keep finding faults the AI reviews missed, for example the grade worker claiming three jobs with a
  limit of one (PROGRESS.md, S6 step 3), three faults under load at the S5 gate (session log, 2026-10-30), and a test
  that passed locally only because a developer `.env` exists (GitHub CI run 42166052880). A person reading the riskiest
  modules first is the cheapest way to find what the method cannot. Where to start: [human-review.md](human-review.md).
- **Mocks, not HVL's services.** Canvas and Feide have been tested against mocks only ([root README](../../README.md),
  status; [hand-off §3](../handoff/README.md)); stage 1 is the first contact with the real ones.

## Who is accountable

| Role | Who |
|---|---|
| System owner (*systemeigar*) at HVL | **Not named.** *(IT to fill in.)* Open question Q31 in PROGRESS.md (D-116): needed before stage 1 |
| Maintainer (*forvaltar*) at HVL: patches, image rebuilds, the yearly key and purge steps | **Not named.** *(IT to fill in)*; Q31: needed before stage 2 at the latest, since the runbook's steps need one ([docs/ops/runbook.md](../ops/runbook.md) §4–§7) |
| Product decisions, until the above are named | The repository owner (PROGRESS.md, for example «Decided while planning S6 (owner, 2026-10-30)») |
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
| [threat-model.md](threat-model.md) | A STRIDE threat model draft: threats, mitigations with evidence, residual risks |
| [ros-analyse.md](ros-analyse.md) | A draft ROS-analyse (risk and vulnerability analysis) for IT to correct |
| [human-review.md](human-review.md) | What has and has not been reviewed, by whom, and what people should review first |
| [how-it-was-built.md](how-it-was-built.md) | The method: the plan, build, test, verify cycle; fixes as experiments; adversarial AI review; the local gate and GitHub CI compared; the evidence, and what people still need to check |
| [compared-with-h5p.md](compared-with-h5p.md) | What the service adds to the H5P software in security and privacy, row by row with the file or test that shows it; where it is not better; and what is not verified (H5P.com) |
| [compared-with-h5p-nynorsk.md](compared-with-h5p-nynorsk.md) | What a Nynorsk author and learner meet in H5P as it comes and in HVL Interaktiv, area by area with the decision or test that shows it, and what is still English, Bokmål or unreviewed |
| [compared-with-h5p-accessibility.md](compared-with-h5p-accessibility.md) | What the service adds to H5P's user interface and accessibility (its own pages, HVL's theme, repairs of H5P's markup, the publish check), with the file or test that shows it, and what no person has tested yet |
| [test-environment.md](test-environment.md) | The stage-1 request: an isolated test install with made-up data only |
| [sbom.cdx.json](sbom.cdx.json) | A CycloneDX software bill of materials, made by `npm run sbom` ([tools/sbom/](../../tools/sbom/README.md)) |

## Where the evidence is

| Evidence | Where |
|---|---|
| Why each choice was made (D-001…D-116, with dated amendments) | [docs/DECISIONS.md](../DECISIONS.md) |
| Requirement → code → test (generated) | [docs/TRACEABILITY.md](../TRACEABILITY.md) |
| How to check the code against the specs, and its known limitations | [docs/EVALUATOR-GUIDE.md](../EVALUATOR-GUIDE.md) (§2, §6) |
| Personal data, legal basis, residual risks R1–R46, the DPO's questions | [docs/privacy/DPIA-INPUT.md](../privacy/DPIA-INPUT.md) |
| A short way into the DPIA input for the DPO's first meeting: the residuals by theme | [docs/privacy/dpo-first-meeting.md](../privacy/dpo-first-meeting.md) |
| Every stored field, Redis key and log field | [docs/privacy/DATA-INVENTORY.md](../privacy/DATA-INVENTORY.md) |
| Operations: what IT provides, secrets, backups, monitoring, the deployment checklist | [docs/ops/runbook.md](../ops/runbook.md) and [docs/ops/](../ops/README.md) |
| Accessibility conformance (automated results; manual pending) | [docs/accessibility/WCAG-CONFORMANCE-REPORT.md](../accessibility/WCAG-CONFORMANCE-REPORT.md) |
| What is done, what needs HVL, what passes to the students | [docs/handoff/README.md](../handoff/README.md) |
| Build progress, open questions Q1–Q34 (there is no Q11), every gate's output | [PROGRESS.md](../../PROGRESS.md) |
