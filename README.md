# HVL Interaktiv

**Short, accessible, interactive learning activities for asynchronous study at Høgskulen på
Vestlandet (HVL), with feedback to teachers before the next class.**

HVL Interaktiv is an open-source service built on H5P, in development. A teacher takes one learning outcome,
picks a research-based *pattern* (for example "an 8-minute video with three retrieval checks" or "a
clinical dilemma with three decisions"), and builds it in under 30 minutes. The teacher then places
it in Canvas and, before the next seminar, sees which misconceptions to address. Students get short
activities that explain *why* an answer is wrong, work with screen readers and on phones, and can
be resumed where they left off.

> **Status (2026-12-02): Sessions 1–6 passed their gates (Session 6, the last planned one, on 2026-11-06). A security
> audit followed; its repairs, updates and follow-ups took 39 steps (2026-11-20 to 2026-11-28), and 36 steps of
> improvements came after (2026-11-28 to 2026-12-02): problem reporting, the privacy notice made true, Nynorsk and
> Bokmål in H5P's editor and player, the browser's own dialogs, the phone's text size, tables that keep their first
> column, dark mode, results that reach the server when a phone hides the page, a refused save repeated only for the
> same person, an activity's write lock that lasts as long as its save, publish or delete, hand-off documents whose
> figures are tested, archiving instead of deleting, an admin page that hands activities over, a warmer look from the
> owner's mock-ups, a preview of the pages with sample data for Codespaces (step 66a), and the software factory: a
> weekly check of what needs a decision (step 66), problem tickets checked for personal data before the AI reads them
> (step 67) and a monthly health report (step 68); then a review of steps 40–68 and its repairs (steps 69–75).
> Steps 1–75 are on `main`, with the preview; GitHub's check passed on their last pull request, #66, on
> 2026-12-02. Since 2026-12-03 the owner's requests after the old app was read again are being built (steps
> 76–82, PROGRESS.md row «CO»): first, a teacher's `.h5p` file from H5P.com comes in when its content types have
> our versions, and the publish check names a video the pages will not play (steps 76, 77 and 79); then a fuller
> help page, which says which content type suits what and how to use an activity in Canvas (step 78); then HVL's
> signal colours on the start page and the activity page, with small answers to the pointer that move nothing on a
> device that asks for less motion (step 80), and «Ting å sjå på att», a short list under a finished activity of the
> tasks that were not quite right, built in the student's own browser from what H5P reports, with nothing sent or
> stored (step 82). All are on `main` (pull requests #67 and #68 of 2026-12-03, and #69 of 2026-12-04), with two
> steps asked for on 2026-12-04: «Lag ny aktivitet» in Canvas's picker, which opens the portal in a new tab to make
> an activity from a pattern, after which the picker's list shows it, ready to place (step 83), and the pattern's
> guidance beside the editor on **Rediger** (step 84; pull request #70). Now, in one pull request: after a test
> round, «Minnespel» (Memory Game) can be put inside a «Kolonne», while «Tidslinje», «Innbygging med iframe» and
> «Finn klikkpunktet» are refused, by the name the editor shows; a register lists every piece the six types that
> hold pieces offer, and a test holds it (step 81); and Canvas's picker warns when a «Kurspresentasjon» will send no
> score.**
> The server (`apps/server`) runs the H5P engine with the
> ten content types, Feide login, Canvas LTI 1.3 launches and Deep Linking, and the pre-publish validator; the web
> app (`apps/web`) has the activity pages, the publish flow and the Canvas page, with the HVL design tokens and H5P
> theme, and (S5) the læringsdesign studio: the guide, the patterns, the planner, sharing with co-authors and the
> content bank, and the pedagogisk mappe export. Session 6 added the xAPI → Canvas grade bridge, teacher insight as
> an **Innsikt** tab with groups of fewer than five learners hidden, the privacy jobs (the yearly purge,
> data-subject requests), deployment and operations (Docker images, a separate origin for user files, virus
> scanning, backups, the runbook), the conformance report, HVL's Nynorsk and Bokmål texts for H5P's own buttons,
> problem reporting for the pilot, the drafts of the reports owed upstream, and end-to-end tests of the five user
> journeys and accessibility tests of every new view. Canvas and Feide are tested against mocks only, and HVL must
> still verify what needs its own Canvas, Feide, servers or people: the 200-learner load test, the restore drill,
> the manual assistive-technology run and the data protection officer's review. The **[hand-off
> index](docs/handoff/README.md)** lists that, and what Session 6 does not reach, for HVL's bachelor students in
> programming (spring 2027), who take the project on (D-101). For a first meeting about a test Canvas and a test
> server, the **[meeting brief](docs/handoff/meeting-brief.md)** is the short way in. Build progress, what is open
> and every gate's output are in [PROGRESS.md](PROGRESS.md); the [Evaluator Guide](docs/EVALUATOR-GUIDE.md) says how
> to check it, and its limitations say what is not verified yet.

---

## What it does for teachers and students

| For teachers | For students |
|---|---|
| Start from **nine learning-design patterns** for *forarbeid*, *mellomarbeid* and *etterarbeid*, not a blank editor | Short, focused activities with **explanatory feedback** |
| Use **ten curated H5P content types**, chosen for pedagogical value and accessibility | **Resume** on any device; unlimited retries in practice activities |
| A **pre-publish check** catches missing alt text and captions, and nudges towards good design | Works with **keyboard, screen readers and 320 px phones** (WCAG 2.2 AA) |
| **Before-the-seminar insight**: hardest questions, most common wrong answers, anonymised | **Nynorsk** by default, plus Bokmål and English |
| Place activities in **Canvas** with one click (LTI 1.3 Deep Linking); optional formative grades | **Privacy**: pseudonymous; teachers never see individual answers |
| **Pedagogisk mappe export** documents designs and their reasoning for merit and promotion applications | |

## Documentation map

| If you want to… | Read |
|---|---|
| **Read everything in a browser**, with a searchable list of requirements | `docs/site/index.html`, generated by `node tools/spec-site/buildSpecSite.mjs`. A published copy is at https://claude.ai/artifact/1E9eCZdTZ1RKU98fH9fNDf (private until its owner shares it) |
| **Try it in GitHub Codespaces**: only the pages with sample data (works in the browser), or the whole system against the mock Feide and Canvas | [.devcontainer/README.md](.devcontainer/README.md); the preview alone: `npm run preview:web` ([tools/web-preview](tools/web-preview/README.md)) |
| Understand the product, users and pedagogy | [docs/specs/00-product-and-pedagogy.md](docs/specs/00-product-and-pedagogy.md) |
| Review the H5P engine and upload security | [docs/specs/01-h5p-core128.md](docs/specs/01-h5p-core128.md) |
| Review Feide login, Canvas LTI 1.3 and grade sync | [docs/specs/02-auth-feide-lti13.md](docs/specs/02-auth-feide-lti13.md) |
| Review accessibility, theme and the validator | [docs/specs/03-hvl-wcag-theme.md](docs/specs/03-hvl-wcag-theme.md) |
| Review the learning-design studio and portfolio export | [docs/specs/04-laeringsdesign-page.md](docs/specs/04-laeringsdesign-page.md) |
| Review teacher insight and data protection | [docs/specs/05-analytics-privacy.md](docs/specs/05-analytics-privacy.md) |
| **Evaluate the code** against the specs | [docs/EVALUATOR-GUIDE.md](docs/EVALUATOR-GUIDE.md) |
| Know how code must be documented | [docs/DOCUMENTATION-STANDARD.md](docs/DOCUMENTATION-STANDARD.md) |
| See which requirements are planned, in code or tested | [docs/TRACEABILITY.md](docs/TRACEABILITY.md) |
| See why things were decided, including corrections to the original plan | [docs/DECISIONS.md](docs/DECISIONS.md) |
| Look up a Norwegian term | [docs/GLOSSARY.md](docs/GLOSSARY.md) |
| Supply HVL reference material | [docs/reference/README.md](docs/reference/README.md) |
| **Take over the project** (HVL's bachelor students, spring 2027): what is done, what needs HVL, what passes to you | [docs/handoff/README.md](docs/handoff/README.md) |
| **Prepare a first meeting** about a test Canvas and a test server (an HVL developer, the Canvas team): where it stands, what each is asked for, what to decide | [docs/handoff/meeting-brief.md](docs/handoff/meeting-brief.md) |
| **Decide whether to host it** (HVL IT): the staged request, architecture, threat model, a draft ROS-analyse, what has had no human review, and the SBOM; drafts for IT to correct | [docs/assurance/README.md](docs/assurance/README.md) |
| Run it in production: image, deployment checklist, backups, ClamAV, the yearly purge | [docs/ops/README.md](docs/ops/README.md) |
| Report a problem found in the pilot (testers, in Nynorsk) | [docs/testing/rapportere-problem.md](docs/testing/rapportere-problem.md); maintainers: [docs/testing/labels-and-triage.md](docs/testing/labels-and-triage.md) |
| Report a security problem (privately, never as an issue) | [SECURITY.md](SECURITY.md) |
| See what we owe upstream (Lumi, H5P): drafts for the owner to file | [docs/upstream/README.md](docs/upstream/README.md) |
| Build it with Claude Code | [CLAUDE.md](CLAUDE.md) and [PROGRESS.md](PROGRESS.md) |

## How the specification is organised

The specification has **135 numbered requirements** (e.g. `SEC-001`), each with a priority
(MUST / SHOULD / COULD), the build session that delivers it, testable acceptance criteria, and a
verification method. The code must quote these IDs in file headers and test titles. That lets
anyone trace a requirement to its implementation and its tests:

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

Stack: Node.js 24 LTS, TypeScript, Express 5, Next.js, Prisma/PostgreSQL, Redis, Vitest,
Playwright and axe-core. See [DECISIONS.md](docs/DECISIONS.md) for why it differs from the original
plan in places (Node 24, ltijs 7, the CVE-2025-7062 mitigation, the focus-ring colour).

## Licence

Copyright © 2026 the HVL Interaktiv contributors.

HVL Interaktiv is free software: you can redistribute it and/or modify it under the terms of the
GNU General Public License as published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version. See [LICENSE](LICENSE). The licence follows from the
H5P server library the project builds on (decision D-015).

The HVL name and logo are trademarks of Høgskulen på Vestlandet and are not covered by this licence.
Vendored third-party files keep their own licences (for example `tools/spec-site/vendor/`).
