# tools/dependency-update

## Purpose

Takes the month's package updates in a way a reviewer can check (`NFR-009`, `SEC-007`, D-215,
[docs/ops/software-factory.md](../../docs/ops/software-factory.md) §2 «Monthly update»). Two commands do it: a
sorter that lists which newer releases may be taken, and an apply command that writes them in as exact versions and
prints what the update changed. A person can run both at any time. The monthly recipe has the AI's scheduled run
use them on the first Monday of a month and open one pull request, which the repository owner merges or closes;
that run starts once the owner says so.

Dependabot proposes the same updates once a month, but its pull requests are not merged as they are: its lock file
writes a loose version (`^1.2.3`) where the pin check wants an exact one. Dependabot closes its own pull requests
once `main` holds the versions. For the npm packages held below it opens no version pull request
(`.github/dependabot.yml`; a test compares the two lists), but it may still propose a security update.

## The rules

They live in [updateRules.json](updateRules.json), which a code owner reviews, not in a prompt.

| Rule | What it means |
|---|---|
| **At least 7 days old** | A release is taken only when it has been out for 7 whole days, so that a bad release is found by others first. A test holds the number equal to Dependabot's own wait in `.github/dependabot.yml` |
| **Same major version** | `16.4.6` to `16.5.0` is taken; `16.x` to `17.0.0` is not. Before version 1 a package may break what uses it in a minor version, so `0.28.x` to `0.29.0` is not taken either |
| **A plain release** | Three whole numbers (`1.2.3`). A pre-release, a version the registry no longer lists, and a version newer than the registry's `latest` are never taken |
| **Held** | `@lumieducation/h5p-server` (the service carries its own protections around this exact version), `@lumieducation/h5p-clamav-scanner` (its malware scanner, which asks for an engine of its own version or later), `ltijs`, H5P Core and its editor, and the Ubuntu image change only in a planned step. Each entry names its decision |
| **Exact versions** | The apply command writes `1.2.3`, never a range |

**How old a release is.** For a package it is the npm registry's date. For a GitHub action it is GitHub's release
date. A run that may read only this repository cannot ask GitHub about another repository; there, Dependabot's open
pull request for exactly that version counts instead, because Dependabot waits the same 7 days before it proposes a
release. The apply command then reads that pull request's files and takes the action only when the commit
Dependabot pins is the commit the tag names today. A date that can be read always decides. With neither, the age is
not known and the release is not taken.

## How to run

```bash
NODE_USE_ENV_PROXY=1 npm run deps:sort                      # what waits, by class
NODE_USE_ENV_PROXY=1 npm run deps:sort -- --json            # the same as one JSON document
NODE_USE_ENV_PROXY=1 npm run deps:apply -- --dry-run @fastify/busboy@3.2.7 actions/setup-node@7.2.0
NODE_USE_ENV_PROXY=1 npm run deps:apply -- @fastify/busboy@3.2.7 actions/setup-node@7.2.0
npx vitest run --project tools tools/dependency-update      # the tests
```

`NODE_USE_ENV_PROXY=1` is needed only behind a proxy. Both commands read `GITHUB_TOKEN` when it is set and send it to
GitHub's API only. `--today YYYY-MM-DD` counts the ages to an earlier day; a day later than today is refused,
because it would make a young release look old.

### `npm run deps:sort`

Reads every direct pin in the manifests and every action pin in `.github/workflows/`, asks the npm registry, git and
GitHub, and prints:

- **Tools only**: used by the checks, the tests and the build, and not in the image.
- **Code that runs**: the image holds the package. The lock file keeps a copy of it in a production install, whether
  the server or the web app names it or another package brings it. `typescript` and the type packages are here for
  that reason.
- **Build steps and images**: GitHub's actions. The container images are not read here. Dependabot proposes new
  digests of the image's base images in `deploy/Dockerfile` (the Ubuntu version is held); the images the workflows
  name (the test services and Scorecard) are updated by hand, and the weekly facts list a newer Scorecard release.
- **Held**, **Too young**, **A new major version exists** (information only) and **Not read** (a source that did
  not answer; what it would have said is unknown, never «nothing waits»).

It writes nothing. Exit code 0 when the list was made, 1 when it could not be made (a rule file with a problem, a
lock file that cannot be read), 2 for a wrong option. The weekly facts carry the same list as the section «Updates
waiting» ([tools/factory](../factory/README.md)).

### `npm run deps:apply -- <name>@<version> …`

1. **Checks every request** against the rules above, with a fresh answer from the registry or GitHub. One refused
   request refuses them all, and nothing is written. `--dry-run` stops here.
2. **Writes** the exact version into every manifest that pins the package, and the commit and version of an action
   into every workflow that uses it.
3. **Refreshes the lock file** with `npm install --package-lock-only --ignore-scripts`. It never runs `npm dedupe`,
   which would move packages the update did not name. npm is first asked for releases from before the day that
   lies 7 days back (`--before`), so the packages an update brings with it have waited as long as the update
   itself. When that refresh fails (most often because a package has no release that old), it runs once more
   without that limit, and the command says so under npm's own message.
4. **Prints three lists for the reviewer:**
   - every other lock-file entry the update changed, with its age. After a refresh without the limit, an entry
     younger than 7 days is marked, not refused: npm chose it, and the pull request names it;
   - for code that runs, the package's published files that differ between the two versions, split into code the
     service runs and other files (licences, read-me files, type declarations, source maps). A file is «other»
     only by its name and ending; anything else counts as running code. The package's own test files (under a
     `test`, `tests` or `__tests__` folder, or with `.test.` or `.spec.` in the name) are printed in a group of their
     own, «The package's own test files (they count as code that runs)», and still count as running code, so they
     never lower how much checking an update gets. When the list cannot be read, the update counts as changing
     running code;
   - the repository's own files that import the package, sources and tests apart. Their tests are the ones to run.
     The search leaves out `tools/dependency-update/test`, this tool's own tests, whose files hold import lines
     only as sample text.
5. **Runs** `npm ci`, `npm run sbom` and the pin, lock-file, licence and advisory checks (and the workflow check
   when an action changed). It stops at the first that fails and names it. `--no-install` skips this step.

Exit code 0 when everything passed, 1 for a refusal or a failed step. When the lock refresh fails after the
manifests are written, the message names the changed files and the `git checkout` that undoes them.

The command does not change the `overrides` of the root `package.json`. They pin packages that arrive through
others: after an update of the package that brings one (`prisma`, above all), look whether its override can go.
None pins a package that a manifest also names. If one ever does, set that override to the new version by hand
before the update, then run the command. Without it the command stops at `npm run check:pins`; that stop is the
check working, not a reason to drop the update.
[tools/dependency-check/README.md](../dependency-check/README.md) lists the overrides and when each is removed.

## What it is safe against

- **A token that travels.** npm, `npm ci` (which runs the install scripts the repository approves) and the checks
  are started without `GITHUB_TOKEN` and `GH_TOKEN` in their environment.
- **Text from outside in the terminal.** File names from a package's tarball, names from the lock file and the
  request text are printed with control and direction characters replaced by `?`, so a crafted name cannot hide
  a line from the reviewer.
- **A name that becomes an option.** Programs are started without a shell; a package name, a version and an action
  name must match their plain forms before they are handed on.
- **A tag with two meanings.** When a repository has both `v1.2.0` and `1.2.0` at different commits, that version
  is not taken.
- **A tag that moved, where Dependabot shows the age.** The action is taken only when the commit in Dependabot's
  pull request is the commit the tag names today; a pull request whose files cannot be read counts as no evidence.
- **A day that makes a release look older.** `--today` later than the clock's day is refused by both commands.
- **A release offered to nobody yet.** A version newer than the one the registry names as `latest` is refused, and
  so is every version of a package whose `latest` is not a plain release.

What it does not do: it does not decide whether an update is good. The tests, the screenshots a Next.js update
gets and the review before the merge do that ([docs/EVALUATOR-GUIDE.md](../../docs/EVALUATOR-GUIDE.md) §5.2). Where GitHub's
release date was read, a tag that was moved after its release is not noticed: the command pins the commit the tag
names today, as Dependabot does, and the pull request shows that commit to the reviewer. The Dependabot evidence
for an action rests on a pull request's title and files, which whoever may write to the repository can change; the
same people can change the rule file.

## Files

| File | What it holds |
|---|---|
| `updateRules.json`, `updateRules.mjs` | The minimum age and the hold list, their reader, and how an age is counted |
| `versionSteps.mjs` | What a plain version is, and which step may be taken (numbers compared as numbers) |
| `updateSources.mjs` | The npm registry, git, GitHub's release dates, this repository's open pull requests and their files |
| `dependabotProposal.mjs` | Dependabot's open pull request for exactly one version, and the commit it pins an action to |
| `actionPins.mjs` | The actions the workflows pin, and the rewrite of one pin |
| `updateCandidates.mjs`, `updateClass.mjs` | Which release of one pin may be taken, and the class of a pin |
| `sortGather.mjs`, `sortCli.mjs` | The sorter: gathering, and the command with its text |
| `applyRequests.mjs`, `applyAnswers.mjs` | The apply command's requests, their refusals, and the answers they need |
| `applyPins.mjs` | What the repository pins, and the writing of new pins |
| `applySteps.mjs` | The programs the command starts, without the token |
| `lockChanges.mjs`, `publishedFiles.mjs`, `packageUsers.mjs` | The three lists: lock-file entries, published files, our files that import the package |
| `applyReview.mjs`, `applyReport.mjs`, `applyPrintable.mjs` | The lists put together, their text, and text made safe to print |
| `applyCli.mjs` | `npm run deps:apply`: the order of the steps and the exit code |
| `test/` | A test file per part; `applyFixture.mjs` and `sortFixture.mjs` are made-up repositories for the two commands' tests |
