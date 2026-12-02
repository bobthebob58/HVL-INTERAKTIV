# The software factory: how HVL Interaktiv is maintained with AI help and human approval

| | |
|---|---|
| **Status** | **In effect in part.** Agreed with the owner on 2026-11-30; built as steps 66–68, alongside the pilot, not instead of it. Step 66 built the weekly check (D-185, `NFR-009`): GitHub's weekly runs and the weekly facts; the AI's weekly run starts once the owner says so. Steps 67 and 68, the tickets and the monthly report, follow (the plan the owner approved on 2026-12-02) |
| **Owner** | The system's named owner at HVL: the project owner, for now. The owner approves every merge and every deployment, and forwards the reports to HVL IT |
| **Who** | The owner; HVL IT (who deploy and run the service, [runbook.md](runbook.md)); HVL's support (who file problem reports); an AI assistant that proposes changes |
| **Builds on** | The step routine in [PROGRESS.md](../../PROGRESS.md) (tests first, a check before every push, a second read); GitHub's checks ([ci.yml](../../.github/workflows/ci.yml), [docker.yml](../../.github/workflows/docker.yml), [audit.yml](../../.github/workflows/audit.yml)); Dependabot ([dependabot.yml](../../.github/dependabot.yml)); code scanning (D-150) |

## 1. The idea in one paragraph

Fixed checks keep running in GitHub, as they do today. An AI assistant reads their results, looks for what has
changed around the service, investigates problems people report, and proposes fixes as pull requests with a failing
test first. **A person decides**: the owner merges every pull request and HVL IT deploys every release. The AI never
merges, never deploys, and never sees a student's data.

## 2. What runs, and when

### Weekly (step 66, before the pilot starts; in effect, D-185)

**How:** `ci.yml` and `docker.yml` run on `main` every Monday as well as on every change, and «Weekly facts»
([.github/workflows/factory.yml](../../.github/workflows/factory.yml), [tools/factory](../../tools/factory/README.md))
runs after them: it gathers, with fixed and tested code, what the list below can take from files and public sources,
and scores the repository with OpenSSF Scorecard. Its run fails when something needs a decision, so GitHub's own notice
reaches the owner. The AI's weekly run starts from these files. GitHub switches off a public repository's scheduled
runs after 60 days without activity, so the AI's weekly run also checks that «Weekly facts» ran this week.

- **GitHub runs the fixed checks** on `main`: the full check of every pull request, the accessibility suite with its
  recorded report, the dependency and security advisory check, the image build and its smoke test, and the checks
  that catch drifted documents (doc-lint, the traceability file, the spec website, the conformance report).
- **The AI then reads the results and looks for:**
  - new releases of H5P Core and the editor, the 100 H5P libraries the content types use (120 pins), `@lumieducation/h5p-server` and
    `ltijs`, and which of our local fixes each would need rechecked (D-003, D-005, D-022);
  - documents that have drifted from the code (counts, decision numbers, file references), which the weekly full check
    catches;
  - accepted advisory exceptions that expire soon (at most 120 days, D-145) and the image-size exceptions
    (2027-03-27);
  - Dependabot pull requests that are waiting;
  - the drafts of the reports owed to H5P (`docs/upstream/`) and whether H5P has answered;
  - dates in the operations calendar ([runbook.md](runbook.md) §4.1, kept by HVL IT): next year's pseudonym secret
    ([yearly-purge.md](yearly-purge.md)) and the expiry of the Canvas and Feide keys and certificates, written there as
    dates, never read from the settings or the secrets themselves;
  - whether `main`'s rules still require a pull request and «Session gate» and block force-pushes and deletion;
  - once HVL provides a test Canvas, a weekly run of the live Canvas and Feide check (`npm run test:live`).
- **The weekly report** opens with **«Needs a decision»**, then **«Watch»**, then **«All fine»**. It is short, in
  plain language, and goes by email to the owner, who forwards it to HVL IT.

### Problem reports become tickets, then fixes (step 67, from the pilot's first day)

1. A person uses «Har du problem med HVL Interaktiv?», which opens an email to HVL's support address (D-156).
2. **A support person files a ticket** with a form that has no personal fields: what happened, on which page, in
   which browser, the steps, and the technical facts the page adds. The person's name and address stay in the
   support mailbox. Tickets live in a **private** place that only support and the owner can write to, never in this
   public repository's issues, so no outsider can hand the AI a ticket.
3. **A check refuses ticket text** that holds an email address or a Feide ID, before the AI reads it, and the AI acts
   only on a ticket a named person has accepted.
4. **The AI reproduces the problem** with test data, writes a test that fails, and opens a pull request with the fix
   and the ticket's number. The routine is the same as for any step: a check before the push and a second read.
5. **The owner merges it**; HVL IT deploys it with the next release.
6. **The reply:** the AI drafts a plain-language answer on the ticket (what was wrong, when the fix arrives);
   support sends it from their mailbox. The AI never holds the person's address.

### Monthly health report (step 68, after the first pilot month)

- Fixes merged and tickets still open.
- Accessibility: the conformance report's automated results and how far the manual protocol has come.
- How old the dependencies are, by group, in months behind their newest release.
- Risks: the data protection impact assessment's open items ([DPIA-INPUT.md](../privacy/DPIA-INPUT.md)).
- Decisions waiting on HVL (the open questions in `PROGRESS.md` and `docs/DECISIONS.md`).
- Security: only «see the private channel» (§3.2).

## 3. Guardrails

### 3.1 No student data reaches the AI

- The AI works only on the code, GitHub's check results and logs, test data, and cleaned tickets.
- It never reads the production database, its backups, the server's logs, the insight data or Canvas. The cloud
  environment it works in cannot reach production hosts.
- Tickets have no personal fields, and a check refuses text with an email address or a Feide ID (§2).
- Reports carry counts and dates, never a person (`DATA-009`).

### 3.2 Security findings stay private until they are fixed

- A security finding goes to a private place: GitHub's private security advisories for this repository, or the
  owner's private register (D-117). Public text, reports and tickets name a finding only once it is repaired, as the
  rule the code then enforces.
- Outsiders can report a weakness privately through GitHub's private vulnerability reporting (on since 2026-11-27,
  [SECURITY.md](../../SECURITY.md)).

### 3.3 A person approves every merge and every deployment

- **`main` is protected:** a change needs a pull request and the green check «Session gate», and force-pushes and
  deletion are blocked (GitHub's ruleset; the weekly facts check that it still holds, D-185).
- **As found in step 66:** the AI works through the owner's GitHub connection, so its pull requests are opened under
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
| **A harmful change slips in** through an AI pull request | The same gates as any change: tests first, the full or targeted check (D-160), GitHub's checks, code scanning, a second read, and a human merge |
| **A malicious or broken dependency** (supply chain) | Exact pins and a checked lock file; Dependabot; the daily advisory check; licence and install-script checks; the SBOM; a new dependency needs the owner's approval in its pull request |
| **The AI's own access is misused** | Least privilege: it can read the repository and open pull requests, nothing more; no admin rights, no deployment keys, no production network. The owner can pause the scheduled tasks and revoke its access at any time |
| **GitHub's build steps are tampered with** | Actions pinned by commit and services by checksum, with a check that holds it (D-145); the default token only reads; no workflow runs untrusted code with secrets |
| **A secret reaches the repository** | Secrets live only in HVL's deployment and GitHub's encrypted settings; reports and tickets never carry them; the AI never needs them |
| **Personal data reaches the AI** | §3.1: no access to production, tickets without personal fields and a check that refuses addresses and Feide IDs |
| **No one notices that something went wrong** | Every AI action is a commit, a pull request or a comment with its attribution; the weekly report lists them; GitHub keeps the history |

**Done in step 66 (D-185):** an OpenSSF Scorecard run every Monday, a score of the repository's supply-chain practices
kept as a run file and never published; private vulnerability reporting was already on (since 2026-11-27).
**Still to do:** a short risk assessment of the factory with HVL IT (Q36), and a note to HVL's data protection officer
that the AI processes code and cleaned tickets only (step 67).

## 5. What this document leaves out on purpose

This repository is public, and so is this plan: what the factory may and may not do, and how it is guarded. The
details an attacker could use stay private, with the owner and in HVL IT's own documentation: when the scheduled runs
start, where the tickets live and who can accept them, the exact rules of the ticket check, the accounts and
permissions the AI uses, and the instructions the scheduled runs are given. Security does not rest on these being
secret; keeping them private only makes an attack harder to aim.

## 6. What it does not do

- It does not replace people: the owner decides, HVL IT runs the service, support talks to users, and teachers and
  ALU judge the pedagogy and the Nynorsk.
- It does not test with real students or a real Canvas until HVL provides one.
- It does not change the service's privacy promises, its accessibility rules or its security rules; those change
  only through a decision the owner approves.
