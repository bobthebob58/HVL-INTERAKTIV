# tools/factory

## Purpose

The fixed part of the software factory ([docs/ops/software-factory.md](../../docs/ops/software-factory.md),
`NFR-009`, D-185, D-187). Every Monday the workflow «Weekly facts» (`.github/workflows/factory.yml`) gathers the facts for
the weekly report with Node alone, after CI and Docker have run their weekly checks on `main`. The AI's weekly run
starts from these facts, adds its judgement and sends the report to the owner; it changes nothing.

The facts come in three sections, in this order:

| Section | What goes there |
|---|---|
| **Needs a decision** | An advisory exception or a date in the operations calendar that has passed or falls due within 30 days, or whose date cannot be read; a yearly step whose day, in the year after its `done` year, has passed; a rule on `main` that is gone (a pull request, «Session gate» from GitHub Actions, no force-push, no deletion) |
| **Watch** | The same dates within 60 days; a newer release than a pin, with the decision whose local fixes it would need rechecked; upstream drafts not yet filed (a draft is filed when its status starts with «Filed»); a source, a pin or a table that could not be read |
| **All fine** | Everything else, one line per topic |

The run fails when «Needs a decision» has an entry, so GitHub's notice of a failed scheduled run reaches the owner even
if no report does.

What it compares, and where the pins are read:

| Pin | Read from | Decision to recheck |
|---|---|---|
| `@lumieducation/h5p-server`, `ltijs` | `apps/server/package.json`; newest version from the npm registry | D-003, D-005 |
| H5P Core's tag, the editor's commit | `tools/h5p-core/fetchCoreClients.sh`; Core's tags (also `moodle-1.28.2` and the like) and the editor's default branch from GitHub | D-022 |
| The 100 H5P libraries (120 pins) | `tools/h5p-libraries/libraries.manifest.json`, each by its newest pin and within its major version; tags from GitHub | D-078 |
| The Scorecard image | the comment beside its digest in `.github/workflows/factory.yml` | D-185 |

## How to run

```bash
npm run factory:weekly                              # writes weekly-facts/facts.json and facts.md, prints the report
npm run factory:weekly -- --out /tmp/facts --repository <owner>/<repo>
npx vitest run --project tools tools/factory        # the tests, without network
```

Behind a proxy that Node does not use by itself, set `NODE_USE_ENV_PROXY=1`. Without `GITHUB_TOKEN` GitHub's API is
read without a token (enough for a public repository); without a repository named, `main`'s rules are «not read».

## The monthly health report (D-187)

`npm run factory:monthly -- --month 2026-11` writes `monthly-report/monthly-2026-11.md` and prints it. The AI's run on
the first Monday of a month fetches two things only it can reach and passes them in; everything else comes from the
repository's files and the npm registry:

```bash
gh api --paginate --slurp "repos/<owner>/<repo>/pulls?state=closed&per_page=100" > pulls.json
NODE_USE_ENV_PROXY=1 npm run factory:monthly -- --month 2026-11 --merged pulls.json --open-tickets 3
```

| Section | From |
|---|---|
| **Fixes merged** | `--merged`: the pull requests merged into `main` in the month (UTC), by number and title; every page, as `--paginate --slurp` gives them |
| **Tickets** | `--open-tickets`: a count from the private ticket place (D-186), never a ticket's text |
| **Accessibility** | `docs/accessibility/automated-run.json`, and the dated manual result files in `docs/accessibility/results/` |
| **Dependencies** | The exact pins of the server, the web app, and the tools and packages, against the npm registry: how many have a newer release (not a pre-release) and how long the one furthest behind has been behind; a package the registry did not answer for is named |
| **Privacy risks** | The residuals in `docs/privacy/DPIA-INPUT.md` §12, and those added in the month |
| **Waiting on HVL and others** | The open questions in `PROGRESS.md`, under each one who answers; struck-through ones are resolved |
| **Security** | Always «Security: see the private channel.» (software-factory.md §3.2) |

Without `--month` it covers the month before today's. A wrong option, or an `--open-tickets` that is not a whole
number, stops with exit code 2. The report folder (`monthly-report/`, like `weekly-facts/`) is in `.gitignore`.

## Rules it keeps

- **It only reads.** It installs nothing and runs no dependency's code; the weekly run writes only its two output
  files, and the monthly run only its report.
- **SECURITY:** the token goes to `https://api.github.com` only, for a `/repos/<owner>/<repo>/…` path; git is run
  without a shell, without the token in its environment and with no credential helper, for a plain
  `https://github.com/<owner>/<repo>` address only, so an address in a manifest cannot become an option or a
  transport. At most eight sources are asked at once.
- **No person:** the report holds versions, dates, counts and repository files; the operations calendar holds dates and
  what falls due, never a secret.
- **What cannot be read is never «fine»:** a source, a pin, the calendar's table or the drafts' table that cannot be read
  is to watch, and a date that cannot be read is a decision.

## Module map

| File | What it does |
|---|---|
| `cli.mjs` | `npm run factory:weekly`: the options and the real sources |
| `weeklyRun.mjs` | One run: gathers, writes the two files, adds to the run's summary, and says whether a decision is due |
| `weeklyFacts.mjs` | Reads the repository's files and asks the sources, one kind after another, eight at a time |
| `factsReport.mjs` | The Markdown report in its three sections |
| `factorySources.mjs` | The npm registry, git and GitHub's API, with the address and token rules above |
| `exceptionDates.mjs`, `operationsCalendar.mjs`, `dueDates.mjs` | The advisory exceptions and the runbook's calendar (§4.1), by how soon they fall due |
| `mainRules.mjs` | `main`'s rules |
| `upstreamPins.mjs`, `upstreamReleases.mjs` | The pins, and newer releases than them (tests: `upstreamPins.test.mjs`, `upstreamReleases.test.mjs`) |
| `upstreamDrafts.mjs` | The upstream drafts not yet filed (`docs/upstream/README.md`) |
| `monthlyCli.mjs`, `monthlyRun.mjs` | `npm run factory:monthly`: the options, and one run that gathers, writes and returns the monthly report |
| `monthlyReport.mjs` | The monthly report in Markdown, the tickets' count and the fixed security line |
| `monthlyMerged.mjs`, `monthlyAccessibility.mjs`, `monthlyDependencies.mjs`, `monthlyPapers.mjs` | The monthly sections (tests: `monthlySections.test.mjs`, `monthlyDependencies.test.mjs`, `monthlyReport.test.mjs`) |
| `test/` | A test file per part, `weeklyReport.test.mjs` for a whole run, and `factoryWorkflows.test.mjs` for the weekly schedules, the runs' concurrency, the facts workflow and `.github/CODEOWNERS` |
