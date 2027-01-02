# Brief for a first meeting: a test Canvas and a real backend

| | |
|---|---|
| **For** | An HVL developer and the person responsible for Canvas at HVL (TeCopp), before a first meeting about a test Canvas and a test server |
| **Who wrote it** | The same AI assistant (Claude) that wrote the code. Reviewed by nobody yet |
| **What it is** | A short way in. Except for question 9 in section 6, which stands only here, it asks for nothing new: every statement comes from the document it links to, and where the two differ, that document is right |
| **Keep up to date** | Edit it in place when what the service does, or what HVL is asked for, changes. What changed when is in [PROGRESS.md](../../PROGRESS.md); a test keeps the end dates of the audit exceptions named here true (`tools/doc-lint/test/handoffFacts.test.mjs`) |

## Samandrag på nynorsk

> Dette samandraget er ikkje gjennomgått av språkrådgjevarane ved HVL.

HVL Interaktiv er eit verktøy der lærarar ved HVL lagar korte, interaktive H5P-aktivitetar og legg dei inn i Canvas.
Ein KI-assistent (Claude) har skrive all koden og alle testane, og ingen person har gått gjennom koden enno. Canvas og
Feide er berre prøvde mot ein etterlikna Canvas og ein etterlikna Feide. Dette notatet er til ein utviklar ved HVL og
til den som har ansvar for Canvas, før eit første møte. Det seier kvar arbeidet står i dag (del 2), kva vi ber
utviklaren om (del 3), kva vi ber Canvas-ansvarleg om (del 4), kva ein testserver treng (del 5), kva møtet bør avgjere
(del 6) og kva vi ikkje ber om no (del 7). Alt gjeld ein test med berre oppdikta data og testbrukarar. Ekte studentar
kjem først når personvernombodet har godkjent og ein person har gjort ein tryggleiksgjennomgang. Resten av notatet er
på engelsk, som utviklardokumentasjonen elles.

## 1. What it is

A tool for HVL teachers to build short, accessible H5P activities from research-based patterns, place them in Canvas
with LTI 1.3 (Learning Tools Interoperability, the standard Canvas uses to open external tools), and see the hardest
questions and the most common wrong answers before the next seminar ([root README](../../README.md)). It is one
Node.js 24 server process (Express 5 with the Next.js web app inside it) that uses PostgreSQL 16, Redis 7 and
S3-compatible object storage, logs in through Feide (the Norwegian education sector's login service), and serves
uploaded files from a second host name. Learners are stored as keyed pseudonyms; teachers see only aggregates, with
groups under five learners hidden. It is open source (GPL-3.0-or-later). The longer description is in
[docs/assurance/README.md](../assurance/README.md), «What HVL Interaktiv is».

Three things to know before anything else ([docs/assurance/README.md](../assurance/README.md), «The honest caveat»):

- **An AI wrote it.** The code, the tests and every review round are by Claude. No person has reviewed the code
  ([human-review.md](../assurance/human-review.md) §1).
- **Canvas and Feide are tested against mocks only** (`tools/mock-platform`). A test install is the first contact with
  the real ones.
- **Made-up data only**, so far and in a first test (`DATA-010`).

## 2. Where it stands

| | |
|---|---|
| **Built** | Every area of the planned service, except what «Not built» below lists. Area by area, with the requirements each area meets and where to start reading: [hand-off index](README.md) §1. Each requirement's code and tests: [TRACEABILITY.md](../TRACEABILITY.md) |
| **Tests** | Every full local run's output is in PROGRESS.md's log. Read the server count with care: most of it comes from three tables that try every combination of who may do what (`userDataMatrix`, `contentMatrix` and `duplicateRules`); the written test cases number a few thousand. Six test files in `apps/server/` do not run in the container the AI worked in. Five need a PostgreSQL superuser, which may create database roles: `test/db/auditRetentionGrant.int.test.ts`, `test/db/databaseRoles.int.test.ts`, `test/db/databaseRolesDeploy.int.test.ts`, `test/privacy/operationsClis.int.test.ts` and `e2e/learnerDataRights.e2e.test.ts`. One, `test/learningDesign/mappe/taggedPdf.browser.test.ts`, needs Chromium's sandbox for the PDF export. GitHub's «CI» runs all six; a Codespace has the superuser (the database user of `docker-compose.yml`) and has the sandbox where its kernel allows it. The same AI wrote every test, so treat each as a claim, not as proof |
| **Checks on GitHub** | Two of the repository's workflows run on every pull request, again on `main` after each merge, and every Monday: «CI», which runs the full check in seven parts side by side, and «Docker», which builds the image and smoke-tests the app stack. GitHub's code scanning (CodeQL in its default setup, a repository setting, D-150) also checks every pull request and `main`. Two more workflows run on a schedule only: «Advisories» (`audit.yml`) checks the production dependencies against published security advisories once a day (`npm run check:audit`), and «Weekly facts» (`factory.yml`) gathers on Mondays what needs a decision ([software-factory.md](../ops/software-factory.md)). A failed run shows on its pull request or in the repository's Actions tab. `main` takes a change only through a pull request with a green «Session gate», the last job of «CI», which passes only when every part passed |
| **Not built** | Three things. LTI Dynamic Registration (`LTI-009`), which would install the tool in Canvas from one address. The content bank in Canvas's picker (`LTI-005`): the bank lists published activities that their owners share so that HVL colleagues can copy them, and the picker is where a teacher chooses an activity to place. And, for the teacher of a copied Canvas course, a button that copies an activity into their own library, and the activity's **Innsikt** (insight) tab, both on `/app/play`, the page a Canvas launch opens (`LTI-007`). The bank and the copy button belong to the studio, the teachers' tools for building and sharing activities. A new activity can already be started from the picker on a platform with Feide linking turned on (section 4; D-201) ([hand-off index](README.md) §1, §3) |
| **Done by nobody yet** | A person's code review; a real Canvas and a real Feide; the manual accessibility test; the data protection officer's review; the load test and a restore drill on HVL's hardware ([docs/assurance/README.md](../assurance/README.md), «What people must review and test») |
| **History** | What changed when, with each check's output: [PROGRESS.md](../../PROGRESS.md). Why each choice was made: [docs/DECISIONS.md](../DECISIONS.md) |

Some of the longer documents this brief points to quote figures (test counts, commit IDs, GitHub run numbers) from
the day they were written. The rules they state are kept current; their figures are examples, and PROGRESS.md has the
latest.

## 3. For the developer

1. **Run it.** This needs nothing from HVL IT. Use GitHub Codespaces ([.devcontainer/README.md](../../.devcontainer/README.md):
   a machine with 4 cores, about 20–30 minutes for the first start, opened in VS Code on your own computer because
   the mocks need `localhost` ports), or your own machine with Node.js 24 and Docker («How to run» in
   [apps/server/README.md](../../apps/server/README.md)). The app then runs against the mock Feide and the mock
   Canvas, with made-up users.
2. **Read in this order:** the [root README](../../README.md); [CLAUDE.md](../../CLAUDE.md), the rules every change
   follows; [architecture.md](../assurance/architecture.md) and [threat-model.md](../assurance/threat-model.md); then
   the [hand-off index](README.md) §4, «Suggested review targets». It names the five modules where a defect costs
   most, each with why it is risky, what to try and which tests claim to prove it: *k*-suppression of insight (groups
   under five hidden), the grade worker, the files origin (the second host name that serves uploaded files), the xAPI
   bridge (the script that passes a learner's results from the H5P player to the server) and the LTI launch.
3. **Check, do not trust.** `npx vitest run -t "LTI-004"` runs the tests of one requirement, and
   `grep -rn "SECURITY:" apps/` is a tour of the security-relevant lines. Change a line and see whether a test fails.
   The full plan for reviewers, in order of risk and with a checklist per area, is
   [human-review.md](../assurance/human-review.md) §4.
4. **Report what you find.** A security finding goes privately, never into a public issue, comment or pull request.
   [SECURITY.md](../../SECURITY.md) names two routes: GitHub's private reporting, which is on, and an HVL
   e-mail address that is not filled in yet. Other faults go into a GitHub issue with the «Feil» (Fault) issue form. A fix
   is a pull request that starts with a test that fails; `main` takes changes only through a pull request with a
   green «Session gate» ([hand-off index](README.md), «Ground rules for changing the code»).

## 4. For the person responsible for Canvas

Everything here happens in HVL's **test** Canvas, never in a course with real students. The first three need the
address of a test server (section 5); which Canvas instance it will be (the fourth) can be answered today. The Q
numbers in this brief are the open questions in [PROGRESS.md](../../PROGRESS.md), «Open questions and blockers»,
where each is written out in full.

| # | What | Where it is described |
|---|---|---|
| 1 | Paste [canvas-lti13-developer-key.json](../reference/canvas-lti13-developer-key.json) into *Developer Keys → + LTI Key → Paste JSON*, with the test server's address in place of `https://interaktiv.hvl.no` (also in `extensions[].domain`). Keep `hvl_placement` in each placement: it tells the server which placement opened the picker when Canvas does not, so an activity placed as an assignment still gets its grade column | [canvas-acceptance.md](canvas-acceptance.md), step A2; [canvas-platform-values.md](../reference/canvas-platform-values.md) §1.1; Q13 |
| 2 | Set the key's Redirect URIs field to `<test server address>/lti/launch`. The pasted JSON does not carry it | canvas-platform-values.md §1.1 |
| 3 | Turn the key on and deploy it only to a test course with one test teacher and at least two test students. Check that the three scopes are not restricted for the account | canvas-acceptance.md, steps A2, A4 and A5 |
| 4 | Report three things: the client ID, each deployment ID, and whether the instance is Instructure's test or beta environment or a separate one, with its exact address | canvas-platform-values.md §10, items 1 and 3; Q4 |
| 5 | Run the acceptance checklist with the testers: set-up, launches, Deep Linking, grades, the roster, course copy and Student View, accounts and Feide, and the automated contract checks (sections A to H) | [canvas-acceptance.md](canvas-acceptance.md) |

What the key asks Canvas for: three scopes (send a score, read a line item, read the course's member list) and
privacy level `anonymous`, so Canvas sends no names or e-mail addresses (canvas-platform-values.md §4, §8). One custom
field, `feide_login`, carries the Canvas login ID of a user who opens the picker. It is on the Deep Linking placements
only, never on a learner's launch, and the server links no accounts with it until a test launch has shown what it holds
(`feideLinking` stays `false`; Q4, D-063). Whoever runs the test server turns it on by setting `"feideLinking": true`
on the test platform's entry in `LTI_PLATFORMS`, for acceptance step G1 ([canvas-acceptance.md](canvas-acceptance.md)).
Until then the list in Canvas holds nothing that a teacher has made in the service's own pages, so G1 comes before the
steps that place an activity.
The picker's «Lag ny aktivitet» («Make a new activity», D-201) shows only once `feideLinking` is `true`, after that test
launch and a check that a link in Canvas's tool frame opens an ordinary tab (step C6).

## 5. What "a real backend" means

For a first test it is stage 1 of the request to HVL IT. The full request, with the evidence for each line, is
[test-environment.md](../assurance/test-environment.md). In short (its §2 and §3):

- **A host** that runs the server image (Docker, Kubernetes or OpenShift) under the seccomp profile (the list of
  system calls the server may make) in `deploy/seccomp/`, with the Linux capability `CAP_SYS_CHROOT` (`SYS_CHROOT` in
  Docker's `--cap-add`); Chromium's sandbox for the PDF export needs both. Where the runtime refuses those, the PDF
  export of the pedagogisk mappe (teaching portfolio) answers 503 and the Markdown export still works. The server's
  container needs at least 4 GiB of memory and a rule that starts it again when it stops.
- **Two DNS names with TLS certificates:** the app, and a separate host for uploaded files. By default the files host
  is `files.<app host>`, which is the same site as the app; a separate registrable domain isolates more and is HVL's
  choice (Q5; [Evaluator Guide](../EVALUATOR-GUIDE.md) §6, item 10).
- **A reverse proxy** whose access log leaves out the query string, because the ltik (the token the server gives a
  browser for one Canvas launch) and the CSRF token (which guards against cross-site request forgery) travel in the
  query on some launch and H5P addresses. It must not cache responses that set cookies (Evaluator Guide §6, item 9).
  For each client address it limits the requests to login, launch and uploads, and the connections held open to the
  files host, with room for the many people who can share one campus address.
- **PostgreSQL 16** with three database roles, **Redis 7** (7.2 or 7.4) over TLS and **S3-compatible storage** with two buckets,
  all in the European Economic Area (EEA). The storage must be able to hand out a part of a file, because the server
  reads videos and other large files in pieces.
- **A clamd** (virus scanner) with daily signatures and the two alert settings the server checks for.
- **Network:** outbound to Feide, the test Canvas and the services above, and nothing else at run time; inbound
  from the testers' browsers, and from Canvas to `/lti/keys`.
- **A secret store**, somewhere to keep the logs, and a check of `GET /healthz`.
- **Two addresses:** HVL's Panopto (the video service), without which no Panopto video plays, and a shared mailbox for
  problem reports that somebody reads.
- **A Feide registration** for the test server's address, made in Feide's Customer Portal by HVL's Feide
  administrator (Q3; [feide-values.md](../reference/feide-values.md)).
- **An image built from one commit** and handed to IT by its digest. No workflow publishes or signs an image yet
  (Q33).

The rules of a first test (its §4): made-up data only, test users only, no production Canvas, named testers, an end
date, patched by rebuilding the image, and torn down at the end. What such a test proves and what it does not is its
§6. How to install is in [docs/ops/](../ops/README.md): [docker.md](../ops/docker.md),
[database-roles.md](../ops/database-roles.md), and the [runbook](../ops/runbook.md) §2 (first deployment) and §9 (the
deployment checklist).

## 6. What the meeting should decide

1. **Who owns it.** A system owner at HVL, and a contact who owns the test install and its list of testers (Q31).
2. **Which Canvas.** The instance used for testing, and who pastes the key and reports the IDs (Q4, Q13).
3. **Where the test server runs.** HVL on-premises or Sikt (the Norwegian agency for shared services in education
   and research), in the EEA; whether the runtime allows the seccomp profile and `CAP_SYS_CHROOT`; the two DNS names; a
   clamd (Q5).
4. **Feide.** Who registers the tool, with which test users, and who may log in (Q3, Q29).
5. **The image.** Who builds it and where, and whether it is signed (Q33).
6. **An end date** for the test install. The proposal (test-environment.md §4) is that the test server is taken down on
   **30 June 2027**, or ten weeks after the installation if that comes after April, and at the latest on **31 July
   2027**, before the yearly change of the pseudonym secret on 1 August. The install gets security fixes only when
   somebody rebuilds it, and its accounts, keys and data should not outlive the test.
7. **Who reads the code first,** which area, and the private channel for security findings (section 3;
   human-review.md §4, §5).
8. **Panopto,** HVL's video service. We need three things (Q39): the address HVL uses; one link to a real video that may
   be used in the test; and whether a student must sign in to Panopto again inside the Canvas page, or a video can be
   shared so that it plays without. Until the address is set on the server, no Panopto video plays in an activity.
9. **Does writing count as activity for the two-hour login?** A login to the service's own pages ends after two hours
   without a request to the server, and after twelve hours in all. Typing in the editor sends no request, so the login
   can end while a teacher writes. The editor keeps what is typed as long as the page is open, but the teacher cannot
   save it from there, and has to load the page again, which loses it. Should writing count as activity? That makes
   logins last longer, also on a machine somebody has left, so it is for HVL's IT to say. Our advice: not now. Whether
   it is enough that the same person can log in again and then save is an open question; that is not built.
10. **Two small ones.** Whether a Feide ID may hold letters outside a–z before the `@` (Q32), and which secret scan
    HVL IT uses once the code lives with HVL (Q34; GitHub's own secret scanning is on).

## 7. What is not asked now

Real students. A pilot with real students is stage 2, and it needs more first: the data protection officer's approval
of the DPIA input (data protection impact assessment, Q6), a security review by a person, the ROS-analyse (HVL's
risk and vulnerability analysis), an operations agreement and a named maintainer
(Q31), the linking of Canvas and Feide accounts shown to work in the test (Q4), ALU's review of the studio's drafts
(Q17), the manual accessibility test (`UD-031`), the 200-learner load test and a restore drill
([docs/assurance/README.md](../assurance/README.md), «What we ask of IT, in stages»).
