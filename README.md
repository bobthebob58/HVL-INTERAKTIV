# HVL Interaktiv

**Short, accessible, interactive learning activities for asynchronous study at Høgskulen på Vestlandet (HVL,
Western Norway University of Applied Sciences), with feedback to teachers before the next class.**

HVL Interaktiv is an open-source service, in development, built on H5P (an open format for interactive learning
content). A teacher takes one learning outcome, picks a research-based *pattern* (for example "an 8-minute video with
three retrieval checks" or "a clinical dilemma with three decisions") and builds the activity from it, aiming for
under 30 minutes. The teacher places it in Canvas, HVL's learning platform, and before the next seminar sees which
misconceptions to address. Students get short activities that explain *why* an answer is wrong, work with screen
readers and on phones, and can be resumed where they left off.

## Quick start

To look at the pages with sample data, with nothing else running (Node.js 24):

```bash
npm ci
npm run preview:web    # then open http://localhost:3000/__preview
```

To run the whole system against mock versions of Feide (the Norwegian education sector's login) and Canvas, with
made-up users, follow «How to run» in [apps/server/README.md](apps/server/README.md) (Node.js 24 and Docker), or open
it in GitHub Codespaces ([.devcontainer/README.md](.devcontainer/README.md)).

## Current status

- **Built:** the H5P engine with ten content types, sign-in with Feide, opening the tool from Canvas and placing
  activities with Canvas's activity picker (through LTI 1.3, Learning Tools Interoperability, the standard Canvas uses
  to open outside tools), the check before publishing, the learning-design studio, teacher insight, formative scores
  sent to Canvas, the privacy jobs, and the files to deploy and run it. The [hand-off index](docs/handoff/README.md)
  §1 says what each area does and where to start reading.
- **Not built:** installing the tool in Canvas from one address (`LTI-009`, designed only); the content bank
  (published activities that colleagues list for others to copy) in Canvas's activity picker; and, on the Canvas page
  that plays an activity (`/app/play`, `LTI-007`), two things for the teacher of a copied Canvas course: a button that
  copies the activity into their own library, and its **Innsikt** (Insight) tab
  ([hand-off index](docs/handoff/README.md) §3).
- **A known vulnerability with no upstream fix:** CVE-2025-7062, stored cross-site scripting through uploaded files,
  in Lumi Education's H5P server library (`@lumieducation/h5p-server` 11.0.40, the open-source Node.js library this
  server runs H5P with). Version 11 compares a file's first bytes with its name, but that does not remove the flaw
  (D-219, D-232). The server defends itself: it refuses every SVG file an author adds, in the editor or inside an
  imported `.h5p` file (the H5P content types' own library files keep their `.svg` icons; those libraries come from
  the checked bundle the deployment installs, or from an administrator),
  checks each upload's first bytes against its type, and serves uploaded files only from a separate, sandboxed
  address ([HVL IT's assurance pack](docs/assurance/README.md)).
- **Tested against mocks only:** no test has yet run against a real Canvas or a real Feide; the tests use mocks,
  mostly the mock platform in `tools/mock-platform`. A test installation at HVL would be the first contact with the
  real ones.
- **Made-up data only.** A pilot with real students waits, among other things, for the data protection officer's
  approval, a security review by a person, the *ROS-analyse* (HVL's risk and vulnerability analysis), an operations
  agreement and the review by ALU (HVL's unit for the development of learning and teaching) of the studio's draft
  texts.
- **No person has reviewed the code.** An AI assistant (Claude) wrote the code, the tests and every review, so treat
  each test as a claim to check. [human-review.md](docs/assurance/human-review.md) is the plan for people's review.
- **HVL must still verify** what needs its own Canvas, Feide, servers or people, such as a load test with 200
  learners, a restore drill, a manual test with assistive technology, and the data protection officer's review.
- **Scores are formative only.** H5P calculates them in the learner's browser, so they are never exam evidence. By
  default the Canvas assignment's name ends in «(formativ)» (formative).
- **Who takes it on:** HVL's bachelor students in programming, in spring 2027.

## What it does for teachers and students

| For teachers | For students |
|---|---|
| Start from **nine learning-design patterns**, sorted by phase: *forarbeid* (pre-work before a session), *mellomarbeid* (work between sessions) and *etterarbeid* (follow-up after a session), instead of a blank editor | Short, focused activities with **feedback that explains** the answer |
| Use **ten H5P content types**, chosen for their teaching value and accessibility | **Continue where they left off**, on another device too when they come in the same way (the same Canvas course, or the portal: HVL Interaktiv's own pages outside Canvas, with Feide sign-in) |
| A **check before publishing** stops a missing alternative text or missing captions until fixed or explained, and suggests better design without blocking | Works with a **keyboard, screen readers and phones 320 px wide**; the aim is WCAG 2.2 AA (Web Content Accessibility Guidelines, level AA) |
| **Insight before the seminar**: the hardest questions and the most common wrong answers, with no names, and counts of one to four learners hidden | **Nynorsk** (the written form of Norwegian that HVL uses) by default, plus Bokmål (the other written form) and English |
| Place activities in **Canvas** from its activity picker, with optional formative scores in Canvas's gradebook | **Privacy**: stored under a pseudonym; teachers never see one student's answers |
| Export a **pedagogisk mappe** (teaching portfolio) that documents designs and their reasoning, for merit and promotion applications | **«Ting å sjå på att»** («Things to look at again»): under a finished activity, the tasks that were not quite right, built in the browser and never sent |

## How some things work

**Privacy, insight and scores.** A learner's answers, saved progress and grade jobs are stored under a pseudonym: a
keyed hash (HMAC-SHA256) of their Feide ID, or of the opaque user ID Canvas sends when it opens the tool (the LTI `sub`)
together with the Canvas registration that sent it, made with a secret that changes each academic year. No learner's
name, e-mail address or Feide ID is stored. Insight shows teachers only totals per question and per answer, never one
learner's row: a count of one to four learners, or a percentage computed from fewer than five learners, is hidden (shown
as «< 5»; five is the default group size), and so is any other number that would let a hidden one be worked out. Scores
are separate. When a teacher adds an activity as a Canvas assignment, the server reads each learner's results by the
same pseudonym and sends that learner's current score to Canvas's own gradebook, again after each new result, where the
course's teachers already see each student. So that Canvas knows which student a score belongs to, the server keeps that
student's LTI `sub` encrypted in the grade queue, and clears it 30 days after the grade job ends, whether the score was
sent or not. Canvas gets the score, never the answers. Once a year a purge deletes the answers, saved progress and grade
jobs of past academic years, and HVL then destroys that year's secret, so what is left of that year's pseudonymous data
can no longer be linked to a person.

**What the check before publishing blocks.** The «Sjekk og publiser» tab («Check and publish») sorts its findings
into errors, warnings and hints, each marked by an icon and a word, never by colour alone. Five kinds are errors: an
image without a real alternative text, a video without captions, pattern guidance left in ⟦…⟧ brackets (or an empty
required video or image), a video at an address the player will not load, and an activity too large to check. An
error blocks publishing until it is fixed, or until the teacher writes a reason for it; a reason covers that one
error for 14 days. Warnings and hints never block: the accessibility warnings (vague link text, skipped heading
levels and similar) and the eleven learning-design hints (a video over 15 minutes, more than 15 questions in a set
and similar) only advise. The server checks the stored activity again on every publish and never trusts the
browser's findings.

**Administrators, archiving and handing over.** A person is an administrator when their Feide ID is listed in the
server setting `ADMIN_FEIDE_IDS` and they sign in with Feide as an HVL member; opening the tool from Canvas never
makes anyone an administrator. On the admin page (`/admin`) an administrator sees every activity with its owner, and
can archive, restore and hand over any of them; only an administrator may install or update H5P content types. The
role by itself gives no access to learners' answers or to insight. Handing over makes another HVL staff member the
owner, and the activity's Canvas links keep working. Deleting an activity archives it: it is hidden at once (only its
owner's list of archived activities, «Arkivert», and the admin page still show it), its owner or an administrator can
restore it for 30 days, and then an hourly job removes it with its saved progress and results.

**Maintenance with AI help (the «software factory»).** Every Monday GitHub runs the full checks and the image build
on `main`, then the «Weekly facts» workflow ([tools/factory](tools/factory/README.md)). It lists newer releases of
Lumi's H5P server library, the LTI library ltijs, H5P Core and its editor, and the pinned H5P libraries; dates that
fall due (accepted exceptions for known advisories, certificates, keys); and whether `main`'s protection rules still
hold. When something needs a decision the run fails, so GitHub's notice of a failed run reaches the repository owner
(the person who holds this repository on GitHub, makes the product decisions and merges every pull request). Once the
owner turns it on, an AI assistant (Claude), started each Monday by a scheduled task in the owner's Claude account,
reads these results and e-mails the owner a short report; on the first Monday of a month it adds a health report made
with `npm run factory:monthly` (fixes merged, accessibility, dependencies behind, privacy risks, open questions). A
second scheduled task, which the owner also turns on, takes the month's package updates on the first Monday of a
month ([tools/dependency-update](tools/dependency-update/README.md)): it lists the newer releases that are at least
7 days old and stay in their major version (`npm run deps:sort`), writes them in as exact versions and runs the
dependency checks (`npm run deps:apply`), runs the tests and opens one pull request, «Månadleg oppdatering» (monthly
update), which the owner merges or closes. Lumi's H5P server library and its virus-scanner package, ltijs, H5P Core
and its editor and the Ubuntu image are never taken this way; they change only in a planned step. The [software
factory page](docs/ops/software-factory.md) says which parts run today.

**Problem tickets.** A problem report from the pilot reaches HVL's support by e-mail. Support files a ticket in a
private place, without the reporter's name or address, and a person on a named list accepts it. A scheduled run of
the AI assistant fetches the ticket and, before reading it, runs a rule-based check with no AI in it
(`npm run ticket:check`). The check refuses a ticket that is not accepted or is marked as a security problem, or that
holds an e-mail address, a Feide ID or something shaped like a national identity number; a name in the free text is
left to support's review. After a refusal the run reads no more of the ticket and tells support the reasons, so that
support can correct it and have it accepted again. After a pass the AI reproduces the problem with test data and
proposes a fix as a pull request for a person to review and merge. The ticket runs begin once the owner has made the
private ticket place and named who may accept tickets ([software-factory.md](docs/ops/software-factory.md)).

**Reports owed upstream.** [docs/upstream/](docs/upstream/README.md) holds drafts of the reports this project owes the
projects it builds on: mostly Lumi's H5P server library and H5P's content types and editor, plus a few for ltijs and
the clamscan package (the server's link to the virus scanner). The repository owner files them; security reports are
kept out of this public repository until the vendor has a fix.

## Documentation map

**Getting started**

| If you want to… | Read |
|---|---|
| Read the specifications and the main documents for reviewers (among them the decision log and the glossary) in a browser, with a searchable list of requirements | `docs/site/index.html`, built by `node tools/spec-site/buildSpecSite.mjs` |
| Try the pages, or the whole system, in GitHub Codespaces | [.devcontainer/README.md](.devcontainer/README.md); the preview alone: [tools/web-preview](tools/web-preview/README.md) |
| Look up a term: Norwegian words, screen labels, and H5P, LTI and Canvas terms | [docs/GLOSSARY.md](docs/GLOSSARY.md) |

**Teachers and ALU**

| If you want to… | Read |
|---|---|
| Understand the product, its users and its pedagogy | [docs/specs/00-product-and-pedagogy.md](docs/specs/00-product-and-pedagogy.md) |
| Review the learning-design studio and the portfolio export | [docs/specs/04-laeringsdesign-page.md](docs/specs/04-laeringsdesign-page.md) |
| Edit the patterns, phases and guide texts (no code) | [content/README.md](content/README.md) |

**Developers and reviewers**

| If you want to… | Read |
|---|---|
| Evaluate the code against the specification | [docs/EVALUATOR-GUIDE.md](docs/EVALUATOR-GUIDE.md) |
| Run the checks before a pull request | [docs/EVALUATOR-GUIDE.md](docs/EVALUATOR-GUIDE.md) §5.2 says which checks a change runs before it is pushed: the full gate (the whole list of checks) or a smaller targeted check; [CLAUDE.md](CLAUDE.md) §3 gives the commands. GitHub runs the full set on every pull request (the «Session gate» in `ci.yml`, with the image build in `docker.yml`), and `main` takes a change only when «Session gate» has passed |
| Review the H5P engine and upload security | [docs/specs/01-h5p-core128.md](docs/specs/01-h5p-core128.md) |
| Review Feide sign-in, Canvas LTI 1.3 and the scores sent to Canvas | [docs/specs/02-auth-feide-lti13.md](docs/specs/02-auth-feide-lti13.md) |
| Review accessibility, the theme and the check before publishing | [docs/specs/03-hvl-wcag-theme.md](docs/specs/03-hvl-wcag-theme.md) |
| Review teacher insight and data protection | [docs/specs/05-analytics-privacy.md](docs/specs/05-analytics-privacy.md) |
| See which requirements are in code and tested | [docs/TRACEABILITY.md](docs/TRACEABILITY.md) |
| See why each choice was made, and where the code departs from the specification | [docs/DECISIONS.md](docs/DECISIONS.md) |
| Know how code is documented | [docs/DOCUMENTATION-STANDARD.md](docs/DOCUMENTATION-STANDARD.md) |
| Know the rules every change follows, and what is open | [CLAUDE.md](CLAUDE.md): written for the AI assistant that builds the project, and every rule in it applies to anyone who changes the code; [PROGRESS.md](PROGRESS.md) lists what is open |

**HVL IT, security and operations**

| If you want to… | Read |
|---|---|
| Decide whether to host it: what HVL IT is asked for in stages (from students' own machines to an isolated test server and a pilot), the architecture, the threat model, a draft ROS-analyse (risk and vulnerability analysis) and the SBOM (software bill of materials) | [docs/assurance/README.md](docs/assurance/README.md) |
| Run it: the image, the deployment checklist, backups, the virus scanner, the yearly purge | [docs/ops/README.md](docs/ops/README.md) |
| See what the weekly check and the monthly health report do, and how a problem ticket becomes a fix | [docs/ops/software-factory.md](docs/ops/software-factory.md) |
| Report a security problem (privately, never as an issue) | [SECURITY.md](SECURITY.md) |

**Canvas and Feide administrators**

| If you want to… | Read |
|---|---|
| Prepare a first meeting about a test Canvas and a test server | [docs/handoff/meeting-brief.md](docs/handoff/meeting-brief.md) |
| Set up and accept the tool in a test Canvas | [docs/handoff/canvas-acceptance.md](docs/handoff/canvas-acceptance.md) and [canvas-platform-values.md](docs/reference/canvas-platform-values.md) |
| Register the tool with Feide | [docs/reference/feide-values.md](docs/reference/feide-values.md) |

**Taking over the project**

| If you want to… | Read |
|---|---|
| Know what is done, what needs HVL and what passes to you | [docs/handoff/README.md](docs/handoff/README.md) |
| File the reports owed upstream | [docs/upstream/README.md](docs/upstream/README.md) |
| Supply or read HVL's reference material | [docs/reference/README.md](docs/reference/README.md) |

**Pilot testers**

| If you want to… | Read |
|---|---|
| Report a problem found in the pilot (in Nynorsk) | [docs/testing/rapportere-problem.md](docs/testing/rapportere-problem.md); maintainers: [docs/testing/labels-and-triage.md](docs/testing/labels-and-triage.md) |

## How the specification is organised

The specification has **138 numbered requirements** (for example `SEC-001`), each with a priority (MUST, SHOULD or
COULD); most also say how they are verified, and many give testable acceptance criteria. The code quotes these IDs in
file headers and test titles, so anyone can trace a requirement to its code and its tests:

```bash
node tools/spec-trace/specTrace.mjs --check   # needs only Node; fails on unknown IDs or a stale matrix
node tools/spec-trace/specTrace.mjs           # regenerates docs/TRACEABILITY.md
```

## Architecture at a glance

```
 Teacher / student browser ──► interaktiv.hvl.no (reverse proxy, one origin)
                                 ├─ apps/web     Next.js: studio, insight, portfolio, LTI views
                                 └─ apps/server  Express: H5P engine (Lumi h5p-server, Core 1.28),
                                                 Feide OIDC, LTI 1.3 (ltijs 7), validator, xAPI → AGS
 Canvas (iframe) ── LTI 1.3 launch / Deep Linking / AGS ──►  apps/server
 files.interaktiv.hvl.no  ── user-uploaded H5P files (sandboxed, cookie-less)
 PostgreSQL · Redis · S3-compatible storage (EEA)
```

The host names are the planned ones; no server runs at HVL yet. OIDC is OpenID Connect, the sign-in protocol Feide
uses. Lumi h5p-server is the H5P server library named above, and ltijs is an open-source Node.js library for LTI 1.3.
In LTI, a launch is Canvas opening the tool, Deep Linking is the activity picker, and AGS (Assignment and Grade
Services) sends scores to Canvas's gradebook. xAPI (Experience API) is the format H5P uses to report what a learner
answered. The validator is the check before publishing. EEA is the European Economic Area.

Stack: Node.js 24 LTS, TypeScript, Express 5, Next.js, Prisma/PostgreSQL, Redis, Vitest, Playwright and axe-core.
[DECISIONS.md](docs/DECISIONS.md) gives the reason for each such choice and for each place the code departs from the
specification, for example Node 24, ltijs 7, the defence against CVE-2025-7062 and the two-tone focus ring.

## Licence

Copyright © 2026 the HVL Interaktiv contributors.

HVL Interaktiv is free software: you can redistribute it and/or modify it under the terms of the
GNU General Public License as published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version. See [LICENSE](LICENSE). The licence follows from the
H5P server library the project builds on (decision D-015).

The HVL name and logo are trademarks of Høgskulen på Vestlandet and are not covered by this licence.
Vendored third-party files keep their own licences (for example `tools/spec-site/vendor/`).
