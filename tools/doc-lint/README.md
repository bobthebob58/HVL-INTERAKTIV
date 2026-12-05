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
| `build-history` | DOC-015, DOC-016 | build history (the owner credited with a request or decision, a build session label, a step or pull request number, a date that says when something was decided or built; in code comments also a comment that holds only a decision number) or a private claude.ai link, in an entry page, or more of it in another file than its allowance; an allowance left higher than the file's count |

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

**Why.** Documents and comments are read by people who did not follow the build, so they say what the code does now
and why, in words (`DOC-015`, `DOC-016`). The build's history belongs in `PROGRESS.md` and `docs/DECISIONS.md`.

**What the build-history check reads.** It runs in `npm run doc:lint` as the `build-history` check
(`--only=build-history`). It reads the comments of every code file under `apps`, `packages`, `tools`, `deploy`,
`.github`, `.devcontainer` and `content`, and of the code files at the root, whose kind has a comment reader (the
proof's readers below, without the Markdown kinds), but never strings, regular expressions or the lines of a comment
that steer a tool. A file kind with no reader, such as the JSON with comments of `devcontainer.json`, and code files
under `docs` (all of them reference material under `docs/reference`) are not read. It reads every Markdown file in those
folders, in `docs` and `.claude/skills`, and at the root. It leaves out the documents whose purpose is the build's
history (`PROGRESS.md`, `docs/DECISIONS.md`, `docs/assurance/how-it-was-built.md`) and the generated
`docs/TRACEABILITY.md`, `docs/site/` and `docs/api/`. In the generated WCAG conformance report it reads only the
blocks people write between its `manual:start` and `manual:end` markers. Three uses of a session label pass in a
document, since they name the session that delivers or loads a requirement: a spec's «Load in sessions» row, the
session column of a requirement heading (`#### SEC-001 · MUST · S1 · …`), and a label right before MUST, SHOULD or
MAY. So does every label of a document that numbers them past nine, which is a list of its own.

**What it counts.** Seven forms:

- the repository owner credited with a decision or a request: the owner's possessive before a noun of deciding
  («at the owner's request», «the owner's later decision»), or the owner as the subject of a verb of deciding
  (decided, asked, approved, merged) or of a past-tense verb of acting on the project (made, set, deleted, moved,
  changed, wrote, tried and the like), also with one adverb such as «also» or «later» before the verb
  («the owner made them public», «the owner also tried the app»). The list of verbs is closed and leaves out what an
  activity's owner does in the app (listed, accepted, published, archived, shared). The same words pass where they
  are not the past tense («can the owner set …», «the owner kept as co-author»), where «owner» is part of another
  word («co-owner») or opens a wrapped line, and in a rule of the present such as «the owner's merge approves it»;
- a build session label (`S6`, `Session 6`). `S3` is also the storage service: it is read as storage when a colon
  follows it, when a storage word stands in its clause (a bucket, MinIO, moto, an endpoint), when a stored thing (files,
  media, packages, backups and the like) is kept in it («stored in», «kept in») or read or deleted from it, and when it
  follows «in» or «from» with a stored thing in the five words before. Without one of these, «in S3» or «from S3»
  counts as the session;
- a build step number. A number of ten or more counts unless it follows the name of a flow or procedure; a smaller
  one counts only beside a build cue (a session label, «fixed in», «review», a decision number). The numbered steps
  of a procedure pass;
- this project's pull request numbers and links. Another project's passes when that project, or «upstream», is named
  just before it or alone in a bracket after it;
- a date in ISO form (year, month, day) that says when something was decided, written or checked. A date passes when
  a word of limit, example or release stands among the three words before it (until, expires, ends, deadline, due,
  before, after, valid, between, cut-off, starts, meeting, next, later than, example, such as, released, published
  and the like), right after «by», «like» or «from», after «at the latest», in a clause that opens with an
  instruction (remove, renew, replace, upgrade and the like), or with a limit word after it in its clause. A
  timestamp, a day that does not exist and a date before the build began pass too. Other wording of a deadline
  («the gate turns red on» a date) counts, so name the limit with one of those words;
- a comment that holds nothing but a decision number;
- a link to a private claude.ai page (an artifact, a session, a chat, a share or a project), anywhere in a file the
  check reads.

Code shown as code is a sample and passes: a backtick span, or a fenced block tagged with a programming, shell, data
or diagram language (mermaid included). An untagged fence, or one tagged as text, is prose and is read. Text in
quotes or guillemets is a sample only in the files that describe the check: `docs/DOCUMENTATION-STANDARD.md`,
`CLAUDE.md`, this README, the step skill and the check's own sources and tests.

**The allowance list.** The six entry pages (`README.md`, `apps/server/README.md`, `apps/web/README.md`,
`docs/assurance/README.md`, `docs/handoff/README.md` and `docs/handoff/meeting-brief.md`) may hold none, and each must
exist. Every other file is held to exactly its count per form in `tools/doc-lint/build-history-allowance.json`, above
or below. The comment clean-up lowers the list folder by folder until it is empty. A file or form named twice, or a
list that is not valid JSON, fails with one line.

| When the check says | Do this |
|---|---|
| «has N …, its allowance is M» | Write the reason in words instead of the history; the message names the lines |
| «fewer than its allowance M» | `npm run doc:history-allowance`, which lowers the list to today's counts and never raises it (only when no list exists yet does it write today's counts as the list) |
| «is an entry page and may not have an allowance» | Remove the page from the list; an entry page is held to none |
| «no longer exists» | Remove the file from the list (`npm run doc:history-allowance` does it) |

Known limits of the check. It judges words, not meaning:

- a number raised by hand together with the same amount of new history passes; only review catches it, so never
  raise one;
- an S3 with none of the cues above, such as «the S3 server», is read as the storage service, even where it names
  the session; and «in S3» or «from S3» with no stored thing named before it («Restore from S3») counts as the
  session, so name what is stored;
- «session» with a number counts whatever the session is, a teaching session included («before session 2»); write
  «lesson» or «økt» (a teaching session) there;
- «the owner» before a counted past-tense verb, and «the owner's» before a noun of deciding («the owner's choice»),
  count even where they mean an activity's owner, so write «the activity's owner» there; the perfect tense
  («once the owner has made …») is not counted;
- only dates in ISO form and the English word «owner» are read: a date written in words (in English or Norwegian)
  and Norwegian wording such as «eigaren» are not counted, so review finds them;
- the owner form misses a past-tense verb outside its lists («the owner listed»), one followed by a preposition
  («the owner put in a request»), and a noun of deciding after a describing word that ends in a single «s»
  («the owner's settings decision»), which it reads as a verb;
- a step numbered below ten without a build cue nearby passes, and a journey's steps where the journey is not named
  can be misread either way.

**The comment-only proof.** Whoever does a comment clean-up step commits it, then runs
`npm run check:comment-only -- --base <commit>`. It proves that the last commit changed only comments since the base:

- It reads both commits as git stores them, never the working tree. It refuses to run while a tracked file has
  uncommitted changes, and when nothing changed.
- Each changed file is read by the reader for its kind, and its code, with the prose comments taken out, must be the
  same at both commits. TypeScript and JavaScript use TypeScript's own scanner. CSS, Prisma, shell scripts, YAML,
  Dockerfiles, `.dockerignore`, `.env.example` and SQL have readers of their own, which keep the code byte for byte.
  SQL is read as PostgreSQL's lexer reads it (`--` and nested block comments; strings, escape strings, quoted
  identifiers and dollar quotes kept whole).
- These count as code: a comment that steers a tool (`@ts-expect-error`, `eslint-disable`, `prettier-ignore`,
  `@vitest-environment`, a Dockerfile parser directive at the top) and the lines a line-scoped directive reaches; a
  CSS comment glued to code on both sides; an SQL block comment between two strings, which stops PostgreSQL joining
  them. Test fixtures and YAML under `content/` also keep every code line on its line number, because their readers
  report problems by line. Markdown under `content/` or in fixtures is read as data and compared like code, except the
  folders' READMEs listed in `lib/dataMarkdown.mjs`, which only people read and are documents.
- Where a reader cannot be sure (a string left open, an SQL string that continues an escape string, a YAML comment
  whose removal would change the data), it compares the whole text, so any change there fails.
- It fails a code or data file that was added, deleted or renamed, a changed file mode, a link, a submodule pointer,
  a file that is not UTF-8 text, JSON, an image, a kind it has no reader for, any change to a database migration (a
  migration that has run must never change), and an allowance list that rose against the base. A document (Markdown
  outside `content/` and fixtures, and the READMEs inside them) is not compared: it is listed by name
  whatever happened to it, added, deleted, renamed or not UTF-8, with the code that names it.
- `--allow <path>` lets a named file, or a folder written with a final `/`, change without comparing, added or deleted
  included, but only when the proof has no reader for it; a file it can read is always compared.

On a pass it prints the shrunk allowance list, the allowed files and the changed documents, a summary line that
starts with ✓, then «Code that names these documents (run its tests):» with each changed document and the code under
`apps/` or `packages/` that names it, and «Run the unit tests of: …» with the unit-test projects of the changed files.
The step runs those tests, because a few unit tests read comments or documents as text. Every name it prints has its
control characters written out, so a name cannot split a line. It exits 0 on a pass, 1 on a problem or a refusal,
and 2 with the usage on wrong arguments. A change it passes needs no new run of the integration and browser suites
here; GitHub still runs everything on the pull request (D-206).

Known limits of the proof:

- a document whose name the code builds from pieces, matches with a pattern, finds by listing its folder, or names
  only as `README.md` while the folder comes from an imported module, is not found among its readers; its tests run
  on GitHub;
- the proof judges a change to its own files (`commentOnly.mjs` and the `lib/` files it imports) with the code that
  change makes, so a fault in it could hide itself; the `tools` tests, which every comment-only step runs, test the
  proof's code and hold it;
- some comment changes fail although they are harmless: re-wrapping an SQL block comment that sits between code on
  one line, removing a CSS comment that holds a line break and touches code on both sides (even where one side is a
  bracket), and adding or removing a comment line in a TypeScript module under `fixtures/`. These fail safe.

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
| `test/journeyDeviations.test.mjs` | Checks the records of the user journeys the end-to-end tests do not run whole (`DOC-010`): D-101 records J1's split and J5's promotion, and the tests it names exist; D-201 ends J1's split, and the picker's «Lag ny aktivitet» (create a new activity) test exists; the picker's code, the J1 tests and spec 02's code map keep D-101's deviation for the content bank alone; the runbook holds the J5 promotion its test cites. Also checks that the Evaluator Guide's `npm run test:e2e` row names every end-to-end test file (`DOC-004`) |
| `checks/buildHistory.mjs`, `lib/buildHistoryScan.mjs`, `lib/buildHistoryReading.mjs`, `lib/buildHistorySamples.mjs`, `lib/buildHistoryForms.mjs`, `lib/buildHistoryOwner.mjs`, `lib/buildHistorySessions.mjs`, `lib/buildHistoryStorage.mjs`, `lib/buildHistorySteps.mjs`, `lib/buildHistoryProcedures.mjs`, `lib/buildHistoryPullRequests.mjs`, `lib/buildHistoryDates.mjs`, `lib/buildHistoryAllowance.mjs`, `lib/buildHistoryAllowanceFile.mjs` | The build-history check: the files it reads and which part of each; the quoted and code-formatted samples it skips; the forms it counts (the owner, sessions and S3 the storage service, steps and the numbered procedures whose steps pass, pull requests, dates); the allowance list's rules, and the refusal of a list that cannot be read (`DOC-015`, `DOC-016`, D-206) |
| `historyAllowance.mjs`, `build-history-allowance.json` | `npm run doc:history-allowance`, which lowers the list to today's counts; and the list, per file and form |
| `commentOnly.mjs`, `lib/gitChanges.mjs`, `lib/gitObjects.mjs`, `lib/gitRun.mjs` | `npm run check:comment-only`: what git says changed since the base, the files read from git's objects, and running git (names that are not UTF-8, refusals) |
| `lib/changeVerdicts.mjs`, `lib/codeDifference.mjs`, `lib/allowanceRise.mjs`, `lib/dataMarkdown.mjs` | The verdict on each change (kinds, migrations, `--allow`, code kept on its line in fixtures and `content/` YAML); the message that names where the code differs; the allowance list that may only shrink; which Markdown is data |
| `lib/documentReaders.mjs`, `lib/testProjects.mjs`, `lib/visibleText.mjs` | What a pass lists: the code that names each changed document, and the unit-test projects of the changed files; names written out so they stay on one line |
| `lib/sourceComments.mjs`, `lib/codeView.mjs`, `lib/exactView.mjs`, `lib/directiveReach.mjs`, `lib/commentDirectives.mjs` | The comments both tools share (`commentsOf` for the build-history check) and the view the proof compares: the reader for each kind, the exact text of files read by line, the reach of line-scoped directives, and which comments steer a tool |
| `lib/scriptComments.mjs`, `lib/delimitedComments.mjs`, `lib/shellComments.mjs`, `lib/shellHeredocs.mjs`, `lib/yamlComments.mjs`, `lib/dockerComments.mjs`, `lib/envComments.mjs`, `lib/sqlComments.mjs` | The readers: TypeScript and JavaScript; CSS and Prisma; shell scripts and their here-documents; YAML (whole when removing comments would change its data); Dockerfiles and `.dockerignore`; `.env.example`; SQL as PostgreSQL reads it |
| `test/buildHistory*.test.mjs`, `test/buildHistoryRepo.mjs`, `test/buildHistoryRotations.mjs` | Check the forms and what they let pass (the owner and its verbs, sessions and storage, steps, pull requests and upstream projects, dates, links), the documents and samples read, the allowance rules, the edges the reviews found, and the check on small example trees and on this repository. `buildHistoryRepo.mjs` builds the example trees with the six entry pages; `buildHistoryRotations.mjs` holds the key-rotation procedure samples whose numbered steps pass |
| `test/commentOnly*.test.mjs`, `test/commentOnlyRepo.mjs`, `test/sourceComments*.test.mjs`, `test/sourceCommentKinds.test.mjs`, `test/*CommentEdges.test.mjs`, `test/commentDirectives.test.mjs`, `test/directiveScope.test.mjs`, `test/scriptSoundness.test.mjs`, `test/envComments.test.mjs`, `test/sqlComments.test.mjs`, `test/dataMarkdown.test.mjs` | Check the proof on small git repositories (the helper builds them), its output and its arguments, and each comment reader on its kind of file |
| `test/handoffFacts.test.mjs`, `test/handoffFacts.mjs` | Checks that the README's count of requirements, the hand-off index's ranges of decisions, questions, residuals and accessibility verdicts, and the audit exceptions' end dates in the index and the meeting brief match their sources, and that every file the hand-off documents name exists (`NFR-004`, D-180, D-206) |
