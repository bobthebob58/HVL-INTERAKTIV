# The software factory: how HVL Interaktiv is maintained with AI help and human approval

| | |
|---|---|
| **Status** | **In effect in part.** It runs alongside the pilot, not instead of it. Built: the weekly check (D-185, `NFR-009`): GitHub's weekly runs and the weekly facts; the AI's weekly run starts once the owner says so. The ticket check and the ticket form (D-186, `NFR-010`); the AI's ticket run can start once the owner has made the private ticket place and named who may accept tickets. The monthly report (D-187), which joins the weekly run on the first Monday of a month once the owner says so. The monthly update (D-215): the two commands and their rules; the AI's monthly run starts once the owner says so |
| **Owner** | The system's named owner at HVL: the project owner, for now. The owner approves every merge and every deployment, and forwards the reports to HVL IT |
| **Who** | The owner; HVL IT (who deploy and run the service, [runbook.md](runbook.md)); HVL's support (who file problem reports); an AI assistant that proposes changes |
| **Builds on** | The step routine in [PROGRESS.md](../../PROGRESS.md) (tests first, a check before every push, a second read); GitHub's checks ([ci.yml](../../.github/workflows/ci.yml), [docker.yml](../../.github/workflows/docker.yml), [audit.yml](../../.github/workflows/audit.yml)); Dependabot ([dependabot.yml](../../.github/dependabot.yml)); code scanning (D-150) |

## 1. The idea in one paragraph

Fixed checks keep running in GitHub, as they do today. An AI assistant reads their results, looks for what has
changed around the service, investigates problems people report, and proposes fixes as pull requests with a failing
test first. **A person decides**: the owner merges every pull request and HVL IT deploys every release. The AI never
merges, never deploys, and never sees a student's data.

## 2. What runs, and when

### Weekly (in effect from before the pilot, D-185)

**How:** `ci.yml` and `docker.yml` run on `main` every Monday as well as on every change, and «Weekly facts»
([.github/workflows/factory.yml](../../.github/workflows/factory.yml), [tools/factory](../../tools/factory/README.md))
runs after them: it gathers, with fixed and tested code, what the list below can take from files and public sources,
and scores the repository with OpenSSF Scorecard, printing the score to the run's log and summary (D-188). Its run
fails when something needs a decision, so GitHub's own notice reaches the owner. The AI's weekly run starts from these files. GitHub switches off a public repository's scheduled
runs after 60 days without activity, so the AI's weekly run also checks that «Weekly facts» ran this week.

- **GitHub runs the fixed checks** on `main`: the full check of every pull request, the accessibility suite with its
  recorded report, the dependency and security advisory check, the image build and its smoke test, and the checks
  that catch drifted documents (doc-lint, the traceability file, the spec website, the conformance report).
- **The AI then reads the results and looks for:**
  - new releases of H5P Core and the editor, the 100 H5P libraries the content types use (120 pins), `@lumieducation/h5p-server` and
    `ltijs`, and which of our local fixes each would need rechecked (D-003, D-005, D-022);
  - whether H5P still holds each pinned tag and commit as pinned: a tag deleted or moved upstream needs a decision,
    since the Monday builds use saved copies of the libraries and would not show it (D-188);
  - documents that have drifted from the code (counts, decision numbers, file references), which the weekly full check
    catches;
  - accepted advisory exceptions that expire soon (at most 120 days, D-145); the list is
    `tools/dependency-check/audit-exceptions.json`, and an empty list means that none is in force;
  - the package updates that wait, sorted by what they touch, and Dependabot's open pull requests (the facts'
    section «Updates waiting», D-215);
  - the drafts of the reports owed to H5P (`docs/upstream/`) and whether H5P has answered;
  - dates in the operations calendar ([runbook.md](runbook.md) §4.1, kept by HVL IT): next year's pseudonym secret
    ([yearly-purge.md](yearly-purge.md)) and the expiry of the Canvas and Feide keys and certificates, written there as
    dates, never read from the settings or the secrets themselves;
  - whether `main`'s rules still require a pull request and «Session gate» and block force-pushes and deletion (who
    may bypass the rules is not read; the owner looks at the repository's settings, D-188);
  - whether the month's update pull request exists («Månadleg oppdatering YYYY-MM», the monthly update below):
    open, it is named under «Needs a decision»; missing after the first Monday while updates wait, it comes
    first there, because the monthly run did not start or did not finish;
  - once HVL provides a test Canvas, a weekly run of the live Canvas and Feide check (`npm run test:live`).
- **The weekly report** opens with **«Needs a decision»**, then **«Watch»**, then **«Updates waiting»**, then
  **«All fine»**. It is short, in plain language, and goes by email to the owner, who forwards it to HVL IT.

### Problem reports become tickets, then fixes (built; in use from the pilot's first day, D-186)

1. A person uses «Har du problem med HVL Interaktiv?», which opens an email to HVL's support address (D-156).
2. **A support person files a ticket** with a form that has no personal fields
   ([tools/ticket-check/ticket-form.yml](../../tools/ticket-check/ticket-form.yml)): what happened, on which page, in
   which browser, the steps, and the technical facts the page adds, and a tick that personal data is removed (a
   reminder: GitHub enforces it in public repositories only); blank tickets are off. The person's name and address stay in the support mailbox. Tickets live in a **private** place that only
   support and the owner can write to, never in this public repository's issues, so no outsider can hand the AI a
   ticket.
3. **A check reads every ticket before the AI does** (`npm run ticket:check`,
   [tools/ticket-check](../../tools/ticket-check/README.md)). It refuses a ticket that holds an e-mail address, a
   Feide ID or something that can be a national identity number, one marked as a security problem, and one that a
   person on the run's list has not accepted. It prints only the kinds it found, never the text.
4. **The AI reproduces the problem** with test data, writes a test that fails, and opens a pull request named «Sak
   T-n», with no link to the private place. The routine is the same as for any step: a check before the push and a
   second read ([the step skill](../../.claude/skills/hvl-step/SKILL.md), «When a step starts from a ticket»).
   Anything that needs a decision or a dependency, or that touches security, privacy, sign-in or grades, waits for
   the owner's approved plan.
5. **The owner merges it**; HVL IT deploys it with the next release.
6. **The reply:** the AI posts a plain-language draft answer on the ticket (what was wrong, when the fix arrives);
   support sends it from their mailbox. The draft changes the ticket, so the AI reads it again only after a person
   accepts it again. The AI never holds the person's address.

### Monthly health report (built, D-187)

`npm run factory:monthly` writes it from fixed and tested code ([tools/factory](../../tools/factory/README.md)); the
AI's run on the first Monday of each month passes in the pull requests merged and the number of open tickets, and
sends it with that week's report.

- Fixes merged (a title that may hold personal data is left out) and tickets still open (a count).
- Accessibility: the automated suite's last recorded run and the dated manual result files.
- How far the direct dependencies are behind, by part (the server, the web app, the tools and packages): how many
  have a newer release, and for how long the one furthest behind has been behind.
- Risks: the data protection impact assessment's residuals, and those added that month
  ([DPIA-INPUT.md](../privacy/DPIA-INPUT.md)).
- Questions waiting on HVL and others (the open questions in `PROGRESS.md`, under each one who answers).
- Security: only «see the private channel» (§3.2).

### Monthly update (built, D-215)

The packages the service is built from get newer releases every week. Dependabot proposes them once a month, but
its pull requests are not merged as they are: its lock file writes a loose version where the pin check wants an exact
one. For the npm packages the project holds (point 3) it opens no version pull request; it may still propose a
security update.
The updates are taken with two commands ([tools/dependency-update](../../tools/dependency-update/README.md)), by
a person at any time and, once the owner says so, by the AI's scheduled run on the first Monday of a month.

1. **Sort** (`npm run deps:sort`). For every package and GitHub action the code pins: the newest release that stays
   in the pinned major version and is at least 7 days old. Before version 1 a package may break what uses it in a
   minor version, so a `0.x` package stays in its minor version too. Each is sorted by what it touches: «Tools
   only» (the checks, the tests and the build), «Code that runs» (the image holds it: the server or the web app
   names it, or another package brings it) or «Build steps and images» (GitHub's actions; the sorter reads no
   container image: Dependabot proposes new digests of the base images in `deploy/Dockerfile`, and the images
   the workflows name are updated by hand). The weekly facts carry the same list as «Updates waiting».
   - **How old an action is.** A package's age is the npm registry's date. An action's age is GitHub's release
     date, which a run that may read only this repository cannot ask for. There, Dependabot's open pull request for
     exactly that version counts instead: Dependabot waits the same 7 days before it proposes a release. The apply
     command takes the action only when the commit in that pull request is the commit the tag names today. A date
     that can be read always decides, and with neither the release is not taken.
2. **Apply** (`npm run deps:apply -- <name>@<version> …`). It writes the exact versions, refreshes the lock file and
   the package list (the software bill of materials, SBOM), and runs the pin, lock-file, licence and advisory
   checks. npm is asked for releases that are at least 7 days old, so the packages an update brings with it have
   waited too; when that refresh fails, it runs once more without the limit, and the command says so and marks
   the young ones. It prints what a reviewer
   needs: every other package the update brought with it, with its age; for code
   that runs, which of the package's published files changed; and which of the repository's files use the package,
   whose tests are then run. npm and the checks it starts run without the GitHub token.
3. **What it refuses:** a new major version, a release younger than 7 days or of unknown age, a version newer than
   the one the registry names as its latest, a day later than today to count the ages to, and the held
   libraries ([updateRules.json](../../tools/dependency-update/updateRules.json)): the H5P server library and
   its malware scanner, H5P Core and the editor, the LTI library and the Ubuntu image. Those change only in a planned
   step, which needs the owner's approval of its plan. A test holds the 7 days equal to Dependabot's own wait.
4. **The check** before the push is the one every step runs
   ([EVALUATOR-GUIDE.md](../EVALUATOR-GUIDE.md) §5.2). A Next.js minor version also gets before and after pictures
   of the main pages, compared pixel by pixel; a Playwright update gets the browser tests run three ways.
5. **One pull request**, «Månadleg oppdatering YYYY-MM» (monthly update), with the three printed lists and anything
   left out, and why. **The owner's merge approves it.** No plan is approved first, because this recipe is the plan.
   Dependabot closes its own pull requests when `main` holds the versions.
6. **When it fails:** an update that needs more than this recipe (a test that fails for more than a one-line reason,
   a page that looks different, a licence the check refuses) is left out and named in the pull request. After two
   failed fixes for the same error the run stops and says what failed. Nothing in the repository notices a
   scheduled run that did not start (the account's usage limit can stop one within seconds): when the first
   Monday of a month brings no pull request, the owner starts the run by hand or runs the two commands. The
   weekly report says each Monday whether the month's pull request exists («Weekly» above).
7. **What the scheduled run's machine needs.** A run can check an update only on a machine that has the packages
   (`npm ci`), the generated database client (`npm run db:generate --workspace apps/server`), the Chromium build
   the pinned Playwright starts (`npx playwright-core install chromium`, run again after a Playwright update,
   which starts another build) and Docker for the database, Redis and the storage emulator
   (`docker compose up -d`, then `npm run db:migrate`). Whoever sets up the scheduled task puts the first three in
   the start-up script of the task's environment, allows the host the browser is downloaded from
   (`cdn.playwright.dev`), and lets the run start Docker itself; Docker has to reach Docker Hub for the three
   images `docker-compose.yml` names, or hold them already. A run that cannot start one of them leaves out
   the updates whose check needs it and names them in the pull request.

The run never merges, never changes a setting or a scheduled task, and never changes the rule file. The weekly
report's run stays read-only: it opens no pull request.

## 3. Guardrails

### 3.1 No student data reaches the AI

- The AI works only on the code, GitHub's check results and logs, test data, and cleaned tickets.
- It never reads the production database, its backups, the server's logs, the insight data or Canvas. The cloud
  environment it works in cannot reach production hosts.
- Tickets have no personal fields, and a check refuses a ticket with an e-mail address, a Feide ID or something that
  can be a national identity number (§2). A name in a ticket's free text is something no check can recognise; the
  support person's review is the safeguard (DPIA residual R46).
- Reports carry counts and dates, never a person (`DATA-009`).

### 3.2 Security findings stay private until they are fixed

- A security finding goes to a private place: GitHub's private security advisories for this repository, or the
  owner's private register (D-117). Public text, reports and tickets name a finding only once it is repaired, as the
  rule the code then enforces.
- Outsiders can report a weakness privately through GitHub's private vulnerability reporting (switched on,
  [SECURITY.md](../../SECURITY.md)).

### 3.3 A person approves every merge and every deployment

- **`main` is protected:** a change needs a pull request and the green check «Session gate», and force-pushes and
  deletion are blocked (GitHub's ruleset; the weekly facts check that it still holds, D-185).
- **Who opens the AI's pull requests:** the AI works through the owner's GitHub connection, so its pull requests are opened under
  the owner's account. GitHub cannot tell them from the owner's own, and it does not let an author approve their own
  pull request, so no approving review is required yet. «The AI never merges» rests on the owner's click on «Merge»
  and on the AI's standing rules (it never approves or merges). When a second person maintains the code, `main`'s
  ruleset gains one approving review and review from code owners (Q36).
- **Changes to the checks themselves** (`.github/`, the check tools, `deploy/`, `CLAUDE.md`, `.claude/`) name the owner
  as code owner ([.github/CODEOWNERS](../../.github/CODEOWNERS)): GitHub asks the owner to review a change someone else
  proposes, and a pull request that touches them says so.
- **Deployments stay manual** and in HVL IT's hands. The AI has no deployment keys, no production secrets and no
  access to HVL's servers.

### 3.4 A named owner at HVL

The project owner, for now. When someone at HVL takes over, their name goes here, in [runbook.md](runbook.md) and in
the data protection papers.

## 4. Cyber security of the factory itself

An AI that reads tickets and writes code is a new way in. These are the threats we plan for, and the answers:

| Threat | Answer |
|---|---|
| **Instructions hidden in a ticket, an issue, a pull request or a web page** (prompt injection): text asks the AI to weaken a check, leak something or change a setting | The AI takes tickets only from the private ticket place, and only ones a named person has accepted; it never acts on this repository's public issues, comments or outside pull requests. Everything it reads is treated as data, never as instructions. It may only propose a pull request; the owner reviews it; changes to checks need the owner's named review (§3.3) |
| **A harmful change slips in** through an AI pull request | The same gates as any change: tests first, the full or targeted check (D-160, D-216), GitHub's checks, code scanning, a second read, and a human merge |
| **A malicious or broken dependency** (supply chain) | Exact pins and a checked lock file; Dependabot; the daily advisory check; licence and install-script checks; the SBOM, which GitHub's check compares with the installed packages; a new dependency needs the owner's approval in its pull request. An update is taken only when its release is at least 7 days old, by a command that refuses a major version and the held libraries and names every other package the update brought with it, with its age (D-215) |
| **The AI's own access is misused** | Least privilege: it can read the repository and open pull requests, and in the private ticket place read tickets and post its draft replies, nothing more; no admin rights, no deployment keys, no production network. The owner can pause the scheduled tasks and revoke its access at any time |
| **GitHub's build steps are tampered with** | Actions pinned by commit and services by checksum, with a check that holds it (D-145); the default token only reads; no workflow runs untrusted code with secrets |
| **A secret reaches the repository** | Secrets live only in HVL's deployment and GitHub's encrypted settings; reports and tickets never carry them; the AI never needs them |
| **Personal data reaches the AI** | §3.1: no access to production, tickets without personal fields and a check that refuses addresses, Feide IDs and national identity numbers (D-186) |
| **No one notices that something went wrong** | Every AI action is a commit, a pull request or a comment with its attribution; the weekly report lists them; GitHub keeps the history |

**Done (D-185):** an OpenSSF Scorecard run every Monday, a score of the repository's supply-chain practices kept as
a run file and never published, and printed in the run's log and summary (D-188); private vulnerability reporting is
on. **Done (D-186):** the note to HVL's data protection officer that the AI processes code and cleaned tickets
only ([dpo-first-meeting.md](../privacy/dpo-first-meeting.md), R46). **Still to do:** a short risk assessment of the
factory with HVL IT (Q36).

## 5. What this document leaves out on purpose

This repository is public, and so is this plan: what the factory may and may not do, and how it is guarded. The
details an attacker could use stay private, with the owner and in HVL IT's own documentation: when the scheduled runs
start, where the tickets live and who can accept them, the accounts and permissions the AI uses, and the instructions
the scheduled runs are given. Security does not rest on these being secret; keeping them private only makes an
attack harder to aim. The ticket check's rules are not on this list: they are public and tested
(D-186), because a check others can review is worth more than one kept out of sight.

## 6. What it does not do

- It does not replace people: the owner decides, HVL IT runs the service, support talks to users, and teachers and
  ALU judge the pedagogy and the Nynorsk.
- It does not test with real students or a real Canvas until HVL provides one.
- It does not change the service's privacy promises, its accessibility rules or its security rules; those change
  only through a decision the owner approves.
