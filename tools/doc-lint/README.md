# tools/doc-lint

## Purpose

Checks the [Documentation Standard](../../docs/DOCUMENTATION-STANDARD.md) by machine, so documentation
cannot drift between reviews. Each rule is one small file in `checks/`, named after what it checks and
tagged with the requirement it enforces.

| Check (`--only=`) | Requirement | What fails |
|---|---|---|
| `module-header` | DOC-001 | a source file without a summary, `Why:`, `Spec:` (known IDs) and `Tests:`; tests need only summary and `Spec:` |
| `export-docs` | DOC-002 | an exported TypeScript symbol without a TSDoc comment, or an `@spec` tag naming an unknown ID |
| `rationale-tags` | DOC-003 | a `WHY:`/`SECURITY:`/… tag with under 15 characters, `UPSTREAM:` without a link, `SPEC-DEVIATION:` without `D-xxx` |
| `package-readme` | DOC-005 | an app or package README without its six sections, or a tool README without Purpose and How to run |
| `test-readability` | DOC-006 | a test file without an `[ID]` title, or a fixture folder without a README |
| `file-size` | DOC-007 | a source or `.prisma` file over 200 lines |
| `env-documented` | DOC-008 | a variable in `apps/*/src/config/env.ts` that `.env.example` does not explain, or the reverse |
| `locale-parity` | DOC-009 | `nn.json`, `nb.json` and `en.json` in a `locales/` folder with different keys |
| `deviations` | DOC-010 | a `SPEC-DEVIATION:` naming a decision that `docs/DECISIONS.md` does not have |
| `leftovers` | DOC-013 | a `TODO:` without a requirement such as `(UD-012)` or a URL (a build session is not a reference); commented-out code |
| `content-guides` | DOC-014 | a folder in `content/` without a README |
| `build-history` | DOC-015, DOC-016 | build history (who asked, a session, step or pull request number, the day something was decided) or a private link in an entry page, or more of it in another file than its allowance; an allowance left higher than the file's count |

`checkCommitMessage.mjs` (DOC-011) runs from the `commit-msg` hook: Conventional Commit header, and a
`Refs:` footer with known IDs on `feat` and `fix` commits.

Fetched third-party files (`apps/server/h5p/`), `vendor/`, `generated/`, migrations and test fixtures
are not checked.

## How to run

```bash
npm run doc:lint                                   # every check; exit code 1 on any problem
node tools/doc-lint/docLint.mjs --only=file-size   # one check (npm run check:filesize)
node tools/doc-lint/docLint.mjs --root=/some/tree  # lint another tree
npx vitest run tools/doc-lint                      # the tests, with good and bad example trees
npm run pointers:check                             # the papers' pointers to a file and line (D-194)
npm run pointers:fix                               # re-point every pointer whose text has moved
npm run pointers:list -- docs/ops/runbook.md       # each pointer of a paper, with the text it points at now
npm run pointers:record                            # record what the pointers point at, after reading them
npm run doc:history-allowance                      # lower the build-history allowance list to today's counts
npm run check:comment-only -- --base <commit>      # prove that a change since <commit> touched only comments
```

Output lines look like `✗ apps/server/src/x.ts:12 [DOC-002 export-docs] exported function "y" has no TSDoc comment`.

## Build history and the comment-only proof

**What the check refuses.** Documents and comments are read by people who did not follow the build, so they say
what the code does now and why, in words (`DOC-015`, `DOC-016`). The `build-history` check counts five forms in code
comments and in Markdown documents: a decision credited to the owner, a build session label, a build step number, a
pull request number and, in code comments, a date that says when something was decided or built. It also counts a
comment that holds only a decision number, and a private claude.ai link anywhere. Quoted or code-formatted samples,
an activity's owner, «S3» the storage service, the numbered steps of a described flow and a date the code needs (a
deadline, an example) do not count. `PROGRESS.md`, `docs/DECISIONS.md`, `docs/assurance/how-it-was-built.md`, the
specs and the generated files are history documents and are not read.

**The allowance list.** The entry pages (the README files a newcomer opens first, the hand-off index and the meeting
brief) may hold none. Every other file may hold at most the count per form that
`tools/doc-lint/build-history-allowance.json` gives it; the list was written from the counts the day the check came,
and the comment clean-up lowers it folder by folder until it is empty.

| When the check says | Do this |
|---|---|
| «has N …, its allowance is M» | Write the reason in words instead of the history; the message names the lines |
| «fewer than its allowance M» | `npm run doc:history-allowance`, which lowers the list to today's counts and never raises it |
| «is an entry page and may not have an allowance» | Remove the page from the list; an entry page is held to none |
| «no longer exists» | Remove the file from the list (`npm run doc:history-allowance` does it) |

**The comment-only proof.** `npm run check:comment-only -- --base <commit>` compares each source file changed since
the base commit with its version there, after removing the comments, and fails when anything but a comment changed.
A comment that steers a tool (`@ts-expect-error`, `eslint-disable`, `prettier-ignore`, `@vitest-environment` and the
like) counts as code. Changed Markdown files are listed as documents; the allowance list, and a file named with
`--allow`, is allowed without comparing; anything else (an added, removed or renamed file, a changed file mode, JSON,
an image) fails. A change it passes needs no new run of the test suites here, because the code they run is the same;
GitHub still runs everything on the pull request (D-206).

## The papers' pointers to a file and line

The assurance papers send a reader to a line: a path, a colon and the line or lines (`src/config/env.ts:81`,
`docs/ops/runbook.md:342-346`, `ci.yml:37, 95-102`). A line added above it would leave the pointer on other text, so
`pointerRecord.json` holds the text each pointer was read against (for a range, its first and its last line), and a
test fails when the pointed-at lines no longer hold it (D-194). The papers in `docs/ops`, `docs/privacy`,
`docs/handoff`, `docs/testing` and `docs/accessibility` are checked too; they hold no pointer yet.

**What is held.** Every pointer in a `.md` file directly in one of those six folders whose path is a file of this
repository: written from the root, or under `apps/server`, `apps/server/src`, `apps/web` or `apps/web/src`
(`src/…`, `config/…`), or by the file's name alone when it is under none of those and one file has that name. The
files are the ones git tracks or would track: a path into an ignored folder (fetched H5P files, build output) names
nothing, on every machine. A path written as a package's file (`node_modules/…`, `LUMI/…`, `CORE/…`) is not held and
is no problem. In a list, every number after a comma is a line (`a.ts:1, 3-4, 9`). The text of a line includes its
indentation, so a block's closing line is not taken for the closing line of the block inside it.

| When the test fails and says | Do this |
|---|---|
| «the text it was read against is on line N now» | `npm run pointers:fix`. It changes the papers and the record, and prints each move |
| «is gone from the file» or «is in N places» | Run `pointers:fix` first if any pointer's text has moved. Then read the paper's sentence and the file, correct the pointer by hand, and `npm run pointers:record` |
| «is not in the record» (a new pointer) | Check that it points at what the sentence says (`npm run pointers:list -- <paper>` shows the text at each pointer), then `npm run pointers:record` |
| «names X in N places and the record holds M» | A mention of those lines was added or removed since the record was written. Read each against its sentence; if one's text has moved, re-point it by hand; then `npm run pointers:record`. `pointers:fix` leaves such lines alone, because it cannot tell the new mention from the old |
| «whose text is in N places of the file» | Widen the pointer (start or end it on a line that names the thing) until its first and last line are in one place only, then `npm run pointers:record` |
| «which the file does not have» | The lines are past the file's end, or run backwards: correct them in the paper |
| «starts on an empty line» | Start the pointer on the line that holds the text |
| «names … in words» | Write the file, a colon and the lines. A sentence that only counts lines has to say it another way («its lines for 30 days») |
| «writes more lines after X that are not held» | Lines follow the pointer after «and», a line break or a long dash: write them in one list (`a.ts:1, 3-4, 9`) |
| «writes X, which is no file of this repository» | The path is mistyped, or the file was renamed or removed: correct the path. A package's file is written from `node_modules/` |
| «writes X, which is A and B» | Write the path from the repository root |
| «the record holds … which no longer points there» | `npm run pointers:record` |
| «pointerRecord.json cannot be read» | A merge left its marks: mend the file, or read the pointers and run `npm run pointers:record`, which writes it anew |

**The order is: `pointers:fix`, then by hand, then `pointers:record`.** `pointers:fix` moves a pointer only when its
text is in exactly one place, and never onto lines that a pointer it leaves behind is recorded on with another
text; when it leaves a pointer whose text «is on line N now», correct the pointer that stands on those lines and
run it again. `pointers:record` refuses to run while the text of any pointer has moved, because it would record
that pointer where it stands.

`pointers:record` records whatever the pointers point at now, so it would make the test pass for a wrong pointer too:
use it only after reading, and look at the record's diff, which shows the text behind every pointer that changed.
It keeps the entry of a pointer it cannot judge (lines the file lacks, a path that fits two files), so the text is
still there to follow. **The test holds a pointer to the text it was read against; it cannot tell whether that
reading was right.**

What the test does not find:

- a change inside a range that leaves its first and last line alone, and a line added to or taken from a range when
  the line that lands on its recorded end is the same text with the same indentation;
- a mistyped path with none of the known file endings (`deploy/Dockerfil:3`);
- lines named without the word «line» («and 244–256», «l. 12»);
- a name that is under a path root and also elsewhere: the one under the root is meant (`.gitignore`);
- a pointer at a line of a paper that itself holds a pointer: when `pointers:fix` re-points that line, the pointer
  at it has to be read and recorded again.

`PROGRESS.md` and `docs/DECISIONS.md` are dated logs: their own pointers are not held (an entry says what was true on
its day), but a held paper's pointer into them is. `docs/reference/` points into other projects' files and is not
held.

## Folder structure

| Path | Responsibility |
|---|---|
| `docLint.mjs` | Runs the checks and prints problems |
| `checks/*.mjs` | One rule each; every module exports `id`, `name` and `run(ctx)` |
| `lib/repo.mjs` | Which files count as source, and which requirement IDs exist |
| `checkCommitMessage.mjs` | Commit-message rule for the `commit-msg` hook |
| `lib/sourcePointerMentions.mjs`, `lib/sourcePointerPaths.mjs`, `lib/sourcePointerForms.mjs`, `lib/sourcePointers.mjs`, `lib/sourcePointerFixes.mjs`, `lib/sourcePointerRecording.mjs`, `sourcePointersCli.mjs` | The papers' pointers to a file and line: finding every mention; which file a written path names; lines named in words; the record and what is wrong; re-pointing; recording; the four commands (`NFR-004`, D-194) |
| `pointerRecord.json` | The text each pointer was read against, per paper: the line, or a range's first and last line; with the number of mentions when a paper names the lines more than once |
| `test/sourcePointers.test.mjs`, `test/sourcePointerEdges.test.mjs`, `test/sourcePointerRecording.test.mjs`, `test/sourcePointerForms.test.mjs`, `test/sourcePointerCommands.test.mjs`, `test/pointerRepo.mjs` | Check them on small example trees (finding and fixing; the edges the reviews found; what is recorded, kept and dropped; the forms a pointer may be written in; the commands), and that every pointer in this repository's papers points at its recorded text; the helper builds the trees |
| `test/tempRepo.mjs` | Builds the small example trees the tests lint |
| `test/ciWorkflow.test.mjs` | Checks that CI runs every gate of `NFR-004`, and that its `--done-through` is the last session `PROGRESS.md` marks ✅ (`DOC-004`) |
| `test/journeyDeviations.test.mjs` | Checks that the journeys the end-to-end tests cover only in part (J1's split, J5's promotion) are decided in D-101 and cited by their tests, the picker's code, spec 02's code map and the runbook (`DOC-010`), and that the Evaluator Guide's `npm run test:e2e` row names every end-to-end test file (`DOC-004`) |
| `checks/buildHistory.mjs`, `lib/buildHistoryScan.mjs`, `lib/buildHistoryForms.mjs`, `lib/buildHistorySamples.mjs`, `lib/buildHistoryDates.mjs`, `lib/buildHistoryAllowance.mjs` | The build-history check: the files it reads; the forms it counts; the quoted and code-formatted samples it skips; the dates in a comment that say when; the allowance list's rules (`DOC-015`, `DOC-016`, D-206) |
| `historyAllowance.mjs`, `build-history-allowance.json` | `npm run doc:history-allowance`, which lowers the list to today's counts; and the list, per file and form |
| `commentOnly.mjs`, `lib/gitChanges.mjs` | `npm run check:comment-only`: what git says changed since the base, and the comparison of each file's code |
| `lib/sourceComments.mjs`, `lib/scriptComments.mjs`, `lib/delimitedComments.mjs`, `lib/hashComments.mjs`, `lib/commentDirectives.mjs` | The comment readers both tools share: TypeScript and JavaScript with TypeScript's own parser; CSS and Prisma; shell, YAML and Dockerfiles; and which comments steer a tool |
| `test/buildHistoryForms.test.mjs`, `test/buildHistoryDates.test.mjs`, `test/buildHistoryAllowance.test.mjs`, `test/buildHistoryEdges.test.mjs`, `test/buildHistoryCheck.test.mjs` | Check the forms and what they let pass, the dates, the allowance rules, the edges the reviews found, and the check on small example trees and on this repository |
| `test/commentOnly.test.mjs`, `test/commentOnlyEdges.test.mjs`, `test/commentOnlyRepo.mjs`, `test/sourceComments.test.mjs`, `test/sourceCommentKinds.test.mjs`, `test/scriptCommentEdges.test.mjs`, `test/hashCommentEdges.test.mjs`, `test/commentDirectives.test.mjs` | Check the proof on small git repositories (the helper builds them) and the comment readers on each kind of file |
| `test/handoffFacts.test.mjs`, `test/handoffFacts.mjs` | Checks that the README's count of requirements, the hand-off index's ranges of decisions, questions, residuals and accessibility verdicts, and the audit exceptions' end dates in the index and the meeting brief match their sources, and that every file the hand-off documents name exists (`NFR-004`, D-180, D-206) |
