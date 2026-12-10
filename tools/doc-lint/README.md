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
| `test-readability` | DOC-006 | a test file that runs no `it()`/`test()` with a title written as text (every one is skipped, there is none, or no title is a string), a running `it()`/`test()` title that opens neither with an `[ID]` nor with `upstream pin: ` (at that title's line), or a fixture folder without a README. The rule reads titles written as a string or template literal; a title built from a variable or a call is not read. |
| `file-size` | DOC-007 | a source or `.prisma` file over 200 lines |
| `env-documented` | DOC-008 | a variable in `apps/*/src/config/env.ts` that `.env.example` does not explain, or the reverse |
| `locale-parity` | DOC-009 | `nn.json`, `nb.json` and `en.json` in a `locales/` folder with different keys, or a message that is empty, only white space, soft hyphens or zero-width characters, an empty object or array, or not text |
| `deviations` | DOC-010 | a `SPEC-DEVIATION:` naming a decision that `docs/DECISIONS.md` does not have |
| `leftovers` | DOC-013 | a `TODO:` without a requirement such as `(UD-012)` or a URL (a build session is not a reference); commented-out code |
| `content-guides` | DOC-014 | a folder in `content/` without a README |
| `build-history` | DOC-015, DOC-016 | build history (the owner credited with a request or decision, a build session label, a step or pull request number, a date that says when something was decided or built; in code comments also a comment that holds only a decision number) or a private claude.ai link, in an entry page, or more of it in another file than its allowance; an allowance left higher than the file's count |

`checkCommitMessage.mjs` (DOC-011) runs from the `commit-msg` hook: Conventional Commit header, and a
`Refs:` footer with known IDs on `feat` and `fix` commits.

The checks that read source files read the code files under `apps/`, `packages/`, `tools/` and `deploy/`, and the
settings files at the repository's top named `<name>.config.<ext>` (`eslint.config.mjs`, `stylelint.config.mjs`,
`vitest.config.mjs`). Fetched third-party files (`apps/server/h5p/`), `vendor/`, `generated/`, migrations and test
fixtures are not checked.

## How to run

```bash
npm run doc:lint                                   # every check; exit code 1 on any problem
node tools/doc-lint/docLint.mjs --only=file-size   # one check (npm run check:filesize); a name no check has exits 2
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
proof's readers below, without the Markdown kinds), except test fixtures. It never reads their strings or regular
expressions, except for a link to a private claude.ai page, which counts anywhere in a code file, strings included. A
file kind with no reader, such as the JSON with comments of `devcontainer.json`, and code files under `docs` (all of
them reference material under `docs/reference`) are not read. It reads every Markdown file in those folders, in `docs`
and `.claude/skills`, and at the root. Like the other doc-lint checks that walk the folders (they list files through
`lib/repo.mjs`), it skips, for code and Markdown alike, the folders named `node_modules`, `.git`, `dist`, `build`,
`coverage`, `.next`, `vendor`, `generated`, `migrations` and `var` wherever they stand, the fetched H5P files in
`apps/server/h5p/` and the generated `apps/web/next-env.d.ts`. It leaves out the documents whose purpose is the build's
history (`PROGRESS.md`, `docs/DECISIONS.md`, `docs/assurance/how-it-was-built.md`) and the generated
`docs/TRACEABILITY.md`, `docs/site/` and `docs/api/`. In the generated WCAG (Web Content Accessibility Guidelines)
conformance report it reads only the blocks people write between its `manual:start` and `manual:end` markers. Three uses
of a session label pass in a document, since they name the session that delivers or loads a requirement: a spec's «Load
in sessions» row, the session column of a requirement heading (`#### SEC-001 · MUST · S1 · …`), and a label right before
MUST, SHOULD or MAY. So does every label of a document that numbers them past nine, which is a list of its own.

**Comments that steer a tool.** The check reads a comment the way the comment-only proof reads it:
`lib/buildHistoryProse.mjs` asks `lib/commentDirectives.mjs` and keeps no list of its own.

- A comment that opens with a directive is not read: an ESLint, TypeScript, Prettier, Stylelint, coverage or
  shellcheck directive, a TypeScript triple-slash line (`/// <reference …>`), a Dockerfile parser directive
  (`# syntax=…`), a source map line, a YAML language-server line, a release named after an action pinned by its commit
  (`# v4.2.1`), or a notice that opens with `/*!` or `//!`. A tool reads its words, or a bundler copies it as it
  stands.
- A comment that holds a licence or preserve marker (`@license`, `@preserve`) or a webpack or Turbopack import note,
  on its first line or further down, is not read either: a bundler copies such a comment whole, and webpack runs an
  import note as code. So a module header that only names such a marker in passing is not read.
- A comment in which only the lines that hold a marker steer a tool (the Vitest environment and its options, Vitest's
  module tag, a JSX pragma, `@ts-check` and the like) is read without those lines, and without the line that holds the
  value Vitest reads after a marker that ends its line. The rest is read as prose.
- A comment that becomes a directive only because a TypeScript error tag (`@ts-expect-error`, `@ts-ignore`) opens one
  of its later lines is read whole. It is a note written for people that carries a tag, so its history counts.
- In a Dockerfile, no line of the block of parser directives at the top of the file is read, whatever its key.

In the files the check reads, the proof compares as code every comment, and every line of one, that the check does
not read, so a change of comments only could not reword history there, and the check does not ask for that change.
A link to a private claude.ai page is the one exception: it counts even in such a comment or in a string, and removing
it from there is a change of code. In the test fixtures and the skipped folders the proof reads comments as it does
everywhere else, so a comment-only step can change their prose comments, and nothing counts their history. Two kinds
fail all the same: any change to a file in a `prisma/migrations/` folder, comments included, and a file of a kind the
proof has no reader for, such as the Python script under `docs/reference`, unless it is named with `--allow`.

**What it counts.** Seven forms:

- the repository owner credited with a decision or a request: the owner's possessive before a noun of deciding
  («at the owner's request», «the owner's later decision»), or the owner as the subject of a verb of deciding
  (decided, asked, approved, merged) or of a past-tense verb of acting on the project (made, set, deleted, moved,
  changed, wrote, tried and the like), also with one adverb such as «also» or «later» before the verb
  («the owner made them public», «the owner also tried the app»). A verb of deciding counts in the perfect tense too
  («the owner has decided», «had approved»). The list of verbs is closed and leaves out what an activity's owner does
  in the app (listed, accepted, published, archived, shared). The same words pass where they are not the past tense
  («can the owner set …», «the owner kept as co-author») and in a rule of the present such as «the owner's merge
  approves it». A verb of acting also passes where «owner» is part of another word («the co-owner made») or opens a
  wrapped line; a verb or noun of deciding still counts there («the co-owner decided», «the co-owner's decision», a
  line that opens «owner approved»), so name that person another way;
- a build session label (`S6`, `Session 6`). `S3` is also the storage service. It is read as the session when a
  session cue stands beside it: right after «session», «since» or «until», beside another session label, after a
  date or before a date in brackets, or right before a word of the build (step, gate, review, code, scope, a route,
  or a verb such as built, added or fixed). Otherwise it is read as storage when a colon follows it (but not when it
  opens a bracket that names no storage word, as in «(S3: mock OIDC …)»), when a storage word stands in its clause (a
  bucket, MinIO, moto, an endpoint), when a stored thing (files, media, packages, backups and the like) is kept in it
  («stored in», «kept in»), when anything is read, fetched, loaded, downloaded, streamed, deleted or removed from it
  («the config is read from S3»), and when it follows «in» or «from» with a stored thing in the five words before.
  Without one of these, S3 is also read as the session after «in», «from», «as in», «after» or «before», alone in
  brackets (unless a word for stored things stands just before the bracket: «the files (S3)»), after a decision
  number, «PROGRESS» or a date in its bracket («(D-050, S3)»), and alone in a table cell;
- a build step number. A number of ten or more counts unless it follows the name of a flow or procedure, or is
  followed by «of» and a number or a flow. A smaller one counts beside a build cue (a session label right before it,
  «fixed in», «review» after it, a decision number in its bracket), even inside a numbered procedure. Unless a
  numbered procedure around it reaches that number, it also counts when it is hyphenated («step-3»), when a
  possessive follows it («step 3's», but not where its paragraph, list item or comment names a journey), or when it
  ends a bracket after a comma («(…, step 4)», but not when the bracket names a document: a §, a numbered section, a
  `.md` file or a link). A count of ten or more steps («took 39 steps») counts too, unless its sentence names a flow,
  check or gate before the count («the local gate took 144 steps»). The numbered steps of a procedure pass;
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

Code shown as code is a sample and passes: a backtick span, or the code of a fenced block tagged with a programming,
shell, data or diagram language (mermaid included). A comment inside such a block (a `#` or `//` with a space after
it) is prose and is read, and so is an untagged fence or one tagged as text. A link to a private claude.ai page counts
even inside backticks or a code block. Text in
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

Known limits of the check. It judges words, not meaning, and it leaves the words a tool reads alone:

- a number raised by hand together with the same amount of new history passes; only review catches it, so never
  raise one;
- an S3 that none of the rules above reads as the session, such as «the S3 server», is read as the storage service,
  even where it names the session; and «in S3» or «from S3» with no stored thing named before it and no verb of
  reading or deleting («Restore from S3») counts as the session, so name what is stored;
- «session» with a number counts whatever the session is, a teaching session included («before session 2»); write
  «lesson» or «økt» (a teaching session) there;
- «the owner» before a counted past-tense verb, and «the owner's» before a noun of deciding («the owner's choice»),
  count even where they mean an activity's owner, so write «the activity's owner» there; the perfect tense of a verb
  of acting («once the owner has made …») is not counted, while that of a verb of deciding («the owner has decided»)
  is;
- only dates in ISO form and the English word «owner» are read: a date written in words (in English or Norwegian)
  and Norwegian wording such as «eigaren» are not counted, so review finds them;
- the owner form misses a past-tense verb outside its lists («the owner listed»), one followed by a preposition
  («the owner put in a request»), and a noun of deciding after a describing word that ends in a single «s»
  («the owner's settings decision»), which it reads as a verb;
- a step numbered below ten without a build cue nearby passes, and a journey's steps where the journey is not named
  can be misread either way;
- history in a comment the check does not read is not counted: one that opens with a directive (the description after
  `--` in an ESLint directive, and the text after `@ts-expect-error` or `@ts-ignore`, included), and one that holds a
  licence, preserve or import note anywhere (a module header that only names one in passing included). The proof
  compares such a comment whole, so review has to catch that history;
- history on the line of a marker (`@vitest-environment`, a JSX pragma, `@ts-check`) is not counted, since the whole
  line is taken out; review has to catch it;
- history in a comment that the check reads but the proof keeps as code is counted, but a step that rewords it is a
  change of code, not a change of comments only. These are the comments that only a TypeScript error tag on a later
  line makes a directive, the comments between a line-scoped directive and the code it acts on (such as a note
  between `eslint-disable-next-line` and its line), and the others the proof's readers keep as code, listed under
  «The comment-only proof» below. Examples are a shell comment after code, on a continued line or inside `$(…)`; a
  Prisma `///` comment that opens with `@`, `[` or `![`; a comment in a file read by line that holds a marker; a
  comment inside a continued Dockerfile instruction; an SQL comment between two strings; and a CSS comment at a first
  `@charset`;
- links to this repository's pull requests are known by the name of the clone's `origin` remote on GitHub. In a clone
  without such a remote, or a fork under another name, they are not counted, and the check reports files with fewer
  than their allowance; run it in a clone of this repository.

**The comment-only proof.** Whoever does a comment clean-up step commits it, then runs
`npm run check:comment-only -- --base <commit>` by hand; no workflow or hook runs it. (`npm run doc:lint`, with the
build-history check, runs by hand and in GitHub's «Session gate» on every pull request.) Give as `--base` the commit
the comment-only change started from: for a pull request of comment-only steps, the commit on `main` its branch
started from, so that the proof covers every step in it. It proves that the last commit changed nothing but comments
and layout (blank lines, and spacing within a line of TypeScript or JavaScript) since the base:

- It reads both commits as git stores them, never the working tree. It refuses to run while a tracked file has
  uncommitted changes, and when nothing changed.
- It first asks git which commit `--base` names. A base that names no commit is a wrong argument, and so is a base that
  git names only with a warning: a name that is both a branch and a tag, or a date older than the reflog (git's local
  record of where a branch pointed), for which git would quietly take the oldest entry and leave earlier commits of the
  change out of the comparison. Give the commit's hash instead.
- git runs with `core.warnAmbiguousRefs=true` on its command line and with its trace switched off (the `GIT_TRACE`
  variables removed and the three trace2 targets set to 0), so no config file or variable can silence that warning or
  write into git's error output. Only git's own words about the base count: a line git also writes when it names
  HEAD, such as a warning about an out-of-date setting, neither refuses a good base nor turns a wrong one into a
  failure of git.
- Each changed file is read by the reader for its kind, and its code, with the prose comments taken out, must be the
  same at both commits. TypeScript and JavaScript use TypeScript's own parser and are compared token by token, so
  spacing within a line is layout. CSS, Prisma, shell scripts, YAML, Dockerfiles, `.dockerignore`, `.env.example` and
  SQL have readers of their own, which keep the code byte for byte except blank lines. A blank line is layout, so
  adding or removing one is no change, except where it is part of the code: inside a string, a here-document or a YAML
  value that runs over several lines; after a line that a `\` continues (shell) and among the lines of a continued
  Dockerfile instruction; among the lines a directive reaches; in a Dockerfile's block of parser directives at the
  top; and before or inside a first CSS `@charset`. Test fixtures and YAML under `content/` also keep each code line
  on its line number.
- Dockerfiles are read the way BuildKit, Docker's builder, splits them into instructions. A line continues its
  instruction only when its last backslash, followed by nothing but spaces or tabs, stands alone or follows another
  character, so a line that ends in two backslashes does not continue. A Dockerfile line drops every carriage return
  before its line feed; a `.dockerignore` line drops one. Here-document words are looked for in the instruction joined
  from its lines.
- SQL is read as PostgreSQL's lexer reads it (`--` and nested block comments; strings, escape strings, quoted
  identifiers and dollar quotes kept whole). A file in a `prisma/migrations/` folder has no reader at all.
- These count as code, so a change to them fails: a comment that steers a tool as a whole (`@ts-expect-error`,
  `eslint-disable`, `prettier-ignore`, a source map line, a `/*!` notice, a comment that holds `@license`, `@preserve`
  or a webpack import note) and the lines a line-scoped directive reaches, such as the lines between
  `eslint-disable-next-line` and its code. The readers keep more as code: a shell comment after code on its line, on a
  line that a `\` continues, or inside `$(…)`; a Dockerfile comment inside a continued instruction, every line of the
  block of parser directives at the top of the file, and a first `#!` line; a Prisma `///` comment whose text opens
  with `@`, `[` or `![`, the form other generators read; a CSS comment before or inside a first `@charset` rule, which
  CSS honours only as the very first bytes of a file; and an SQL block comment between two strings in single quotes,
  which stops PostgreSQL joining them.
- A marker a tool finds anywhere in a comment (`@vitest-environment` and its options, Vitest's module tag, a JSX
  pragma, `@ts-check` and the like) makes its own line code, and the line that holds the value Vitest reads after a
  marker that ends its line. In a script the rest of the comment is prose; in the kinds read by line the whole comment
  is code. Vitest hands the value of the environment options to `JSON.parse` exactly as written, so that value is
  compared with its white space; other white space in a directive is merged, since no tool reads it.
- In CSS a comment is not white space: `.a/* x */.b` is one selector. A comment glued to code on both sides leaves an
  empty comment `/**/` in its place where the two sides would otherwise run together, so removing it is a change and
  rewording it is not. A character after an odd number of backslashes is part of a name (`.md\:flex`), and so is a
  space or tab that a backslash escapes or that ends a hex escape (`\31 `), which stays beside a removed comment.
- Test fixtures and YAML under `content/` also keep every code line on its line number, because their readers report
  problems by line. Markdown under `content/` or in fixtures is read as data and compared like code (in a portfolio
  template only the text of a `<!-- … -->` note may change), except the folders' READMEs listed in
  `lib/dataMarkdown.mjs`, which only people read and are documents.
- Where a reader cannot be sure, it compares the whole file as one piece, so any change there fails, a reworded comment
  included:
  - a script: a parse error, anything but comments and white space between its tokens (a conflict marker, an unclosed
    comment), or a comment from which Vitest could read a value past the comment's end (a `//` comment that ends with
    a bare marker, or environment options on the line where a block comment closes);
  - CSS: a name with a backslash right before `(`, which could spell `url` in escapes, and a hex escape that meets a
    line break or a comment; Prisma: a string open at the end of its line;
  - a shell script: a quote or expansion left open, a here-document that never starts, a `case` inside `$(…)`, a quote
    or `#` inside backticks, the older arithmetic `$[…]`, an extglob pattern such as `@(…)`, or a backslash-newline
    right after `$` or `<` or inside an opener such as `$((`;
  - YAML: a file the lexer cannot account for, one that does not parse, and one whose text without its comments would
    not hold the same data;
  - a Dockerfile: an `escape` directive at the top; a `<<` that is not a here-document word of a RUN, COPY or ADD
    instruction, or a here-document that never ends; an instruction that opens a here-document and holds a quote, a
    backslash or a `$` in another word, which BuildKit's shell lexer could split into other words; a first
    instruction that starts with `//` or `{`, since BuildKit can take the syntax directive from such lines and a
    comment line above them decides whether it does; and a U+FEFF anywhere but at the very start, which JavaScript
    reads as white space and BuildKit (written in Go) does not;
  - `.env.example`: a value that a reader may run over lines or take from a line below its key (a quote left open, a
    key with only spaces or tabs after its first `=`, a line that starts with a quote or `=`, a bare `KEY:`), and an
    indented `#` line that holds `=`, which Node's reader may read as a key;
  - SQL: a string, quoted identifier, block comment or dollar quote left open; a `$` right after a number; a string in
    single quotes that continues an escape string (`E'…'`); a backslash in code, which psql reads as the start of one
    of its own commands; the word STDIN right after FROM (`COPY … FROM STDIN`, whose following lines psql sends as
    data); the word `standard_conforming_strings` outside a comment; and a `\'` inside a plain string in single
    quotes, since with that setting off the string could end elsewhere.
- It fails a code or data file that was added, deleted or renamed, a changed file mode, a link, a submodule pointer,
  a file that is not UTF-8 text, JSON, an image, a kind it has no reader for, any change to a database migration (a
  migration that has run must never change), and an allowance list that rose against the base. A changed file whose
  name is not UTF-8 stops the whole run with a refusal that says so. A document (Markdown outside `content/` and
  fixtures, and the READMEs inside them that `lib/dataMarkdown.mjs` lists) is not compared: it is listed by name
  whether it was added, deleted, renamed or edited, and whatever its bytes, with the code that names it. Any other
  README under `content/` or a fixtures folder, such as `apps/server/test/fixtures/content/README.md`, is compared as
  data, so any change to it fails. A document in a `prisma/migrations/` folder, a link and a document whose mode
  changed still fail.
- `--allow <path>` lets a named file, or a folder written with a final `/`, change without comparing, added or deleted
  included, but only when the proof has no reader for it; a file it can read is always compared, a migration, a link
  and a file whose mode changed still fail, and the allowance list is still compared, passing only when no count
  rose. A deleted allowance list also passes the proof, but the check then allows no history in any file and fails:
  never delete the list, lower it with `npm run doc:history-allowance`.
- A comment clean-up regenerates two files the proof has no reader for: the spec site (`docs/site/index.html`, built
  from the documents) and, when a paper's pointer had to follow a moved line, `tools/doc-lint/pointerRecord.json`.
  Name them with `--allow docs/site/ --allow tools/doc-lint/pointerRecord.json`. The quick checks hold both to the
  documents (`node tools/spec-site/buildSpecSite.mjs --check` and `npm run pointers:check`).

First it prints each `--allow` value that matched no changed file, on a failure too. On a pass it then prints the
path of the allowance list when the list only shrank, the allowed files and the changed documents; then a summary
line that starts with ✓; then, when code
under `apps/` or `packages/` names a changed document, «Code that names these documents (run its tests):» with each
such document and that code; and, when a changed file belongs to one, «Run the unit tests of: …» with its unit-test
projects.
The step runs those tests, because a few unit tests read comments or documents as text. Every name it prints has its
control characters written out, so a name cannot split a line. It exits 0 on a pass, 1 on a problem, a refusal or a
failure of git, and 2 with the usage on wrong arguments, a base that names no commit or that git names only with a
warning included. A change it passes needs no new run of the integration and browser suites here; GitHub still runs
everything on the pull request (D-206).

| When the proof says | Do this |
|---|---|
| «… differs near line N: …» («… became …», or «a line break was added before …» or «… removed before …») | Code changed. Undo that part, or treat the step as a change of code and give it the targeted check |
| «… not proven to be comments only» | The proof cannot read the file; it was added, deleted, renamed or changed its mode; or, in a test fixture or in YAML under `content/`, code moved to another line («the code moved from line …»). As above; a file the proof has no reader for can be named with `--allow` |
| «a database migration that has run must never change» | Undo the change to the migration |
| «the list may only shrink, but …» («… rose from … to …» or «… appeared») | The allowance list rose. Lower it with `npm run doc:history-allowance` instead of raising it |
| «--base … is not certain, give the commit's hash» | Give the base as the commit's full hash |
| «uncommitted changes in …» | Commit or stash them; the proof reads only commits |

Known limits of the proof:

- a document whose name the code builds from pieces, matches with a pattern, finds by listing its folder, or names
  only as `README.md` while the folder comes from an imported module, is not found among its readers; its tests run
  on GitHub;
- the proof judges a change to its own files (`commentOnly.mjs` and the `lib/` files it imports) with the code that
  change makes, so a fault in it could hide itself; the `tools` tests, which every comment-only step runs, test the
  proof's code and hold it;
- some comment changes fail although they are harmless: re-wrapping an SQL block comment that sits between code on
  one line, removing a CSS comment that holds a line break and touches code on both sides (even where one side is a
  bracket), removing a CSS comment that stands with no space between a name and `[` or `>` (it leaves the mark
  `/**/`), rewording a shell comment that follows code on its line, any change before or inside an opening `@charset`
  rule, and adding or removing a comment line in a TypeScript module under `fixtures/`. These fail safe;
- a file compared as one piece cannot have its comments cleaned up on their own: any change to it fails, so a person
  reviews the change and the step is checked as a change of code. In this repository that is one file, the test
  fixture that is invalid YAML on purpose (a repeated key),
  `apps/server/test/fixtures/studio-content/repeated-key/laeringsdesign/phases.yaml`;
- the one-piece rules are wider than the reading of the tools they follow (BuildKit's lexer, Go's white space, psql),
  so some files those tools read the same way are compared whole, which only makes the proof stricter;
- the Dockerfile reader assumes that Docker's own Dockerfile frontend reads the file, whatever image a `# syntax=`
  directive names; that directive is code, so naming another frontend is a change of code;
- the SQL reader follows the server and psql, the two ways the database role scripts are run; it does not model other
  clients, which may read a script in their own way;
- the shell reader follows bash, and compares a script whole where bash and dash read it differently; it does not
  model other shells, and an extglob sign before `(` makes a script one piece even when extglob is off, which only
  makes the proof stricter;
- a full 40-character hash that is also a branch name is refused as ambiguous, because git warns about it; that is a
  wrong argument (exit 2), never a pass;
- a warning git writes for HEAD as well as for the base, such as «refname 'HEAD' is ambiguous» with a base `HEAD~2`,
  is not counted against the base: the comparison reads HEAD the same way, so the base and the compared commit still
  agree;
- when git cannot name HEAD either (a broken `packed-refs` file, for example) and a warning about a setting comes
  first, the message quotes that warning rather than git's own error; the exit code is still 1, a failure of git;
- a UTF-8 file name that holds the text `\xff` prints like a name that is not UTF-8 with the byte ff, and in the
  refusal of uncommitted changes nothing tells the two apart; a changed name that is not UTF-8 is refused, in words
  that say so, before anything is compared, so neither can pass;
- two tests of the rule that a line git also writes for HEAD is left out rely on git warning about the old setting
  `core.fsyncObjectFiles`; a git that stopped giving that warning would let them pass without testing the rule, so
  whoever updates git checks that the warning still appears.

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
| `checks/buildHistory.mjs`, `lib/buildHistoryScan.mjs`, `lib/buildHistoryReading.mjs`, `lib/buildHistoryProse.mjs`, `lib/buildHistorySamples.mjs`, `lib/buildHistoryForms.mjs`, `lib/buildHistoryOwner.mjs`, `lib/buildHistorySessions.mjs`, `lib/buildHistoryS3Label.mjs`, `lib/buildHistorySteps.mjs`, `lib/buildHistoryProcedures.mjs`, `lib/buildHistoryPullRequests.mjs`, `lib/buildHistoryDates.mjs`, `lib/buildHistoryAllowance.mjs`, `lib/buildHistoryAllowanceFile.mjs` | The build-history check: the files it reads and which part of each; which part of a comment is prose and which a tool reads; the quoted and code-formatted samples it skips; the forms it counts (the owner, sessions and S3 the storage service, steps and the numbered procedures whose steps pass, pull requests, dates); the allowance list's rules, and the refusal of a list that cannot be read (`DOC-015`, `DOC-016`, D-206) |
| `historyAllowance.mjs`, `build-history-allowance.json` | `npm run doc:history-allowance`, which lowers the list to today's counts; and the list, per file and form |
| `commentOnly.mjs`, `lib/gitChanges.mjs`, `lib/gitObjects.mjs`, `lib/gitRun.mjs` | `npm run check:comment-only`: which commit the base names and what git says changed since then, the files read from git's objects, and running git (its settings and trace, names that are not UTF-8, refusals) |
| `lib/changeVerdicts.mjs`, `lib/codeDifference.mjs`, `lib/allowanceRise.mjs`, `lib/dataMarkdown.mjs` | The verdict on each change (kinds, migrations, `--allow`, code kept on its line in fixtures and `content/` YAML); the message that names where the code differs; the allowance list that may only shrink; which Markdown is data |
| `lib/documentReaders.mjs`, `lib/testProjects.mjs`, `lib/visibleText.mjs` | What a pass lists: the code that names each changed document, and the unit-test projects of the changed files; names written out so they stay on one line |
| `lib/sourceComments.mjs`, `lib/codeView.mjs`, `lib/exactView.mjs`, `lib/directiveReach.mjs`, `lib/commentDirectives.mjs`, `lib/commentMarkers.mjs` | The comments both tools share (`commentsOf` for the build-history check) and the view the proof compares: the reader for each kind, the exact text of files read by line, the reach of line-scoped directives, which comments steer a tool, and the markers a tool finds anywhere in a comment (which lines they make code, how each is compared, and whether Vitest may read a value past the comment) |
| `lib/scriptComments.mjs`, `lib/delimitedComments.mjs`, `lib/cssJoins.mjs`, `lib/shellComments.mjs`, `lib/shellHeredocs.mjs`, `lib/yamlComments.mjs`, `lib/dockerComments.mjs`, `lib/envComments.mjs`, `lib/sqlComments.mjs` | The readers: TypeScript and JavaScript; CSS and Prisma; what a removed CSS comment leaves between the code on its two sides, and which space beside it is part of a name; shell scripts and their here-documents; YAML (whole when removing comments would change its data); Dockerfiles and `.dockerignore` as BuildKit reads them; `.env.example`; SQL as PostgreSQL reads it |
| `test/buildHistory*.test.mjs`, `test/buildHistoryRepo.mjs`, `test/buildHistoryRotations.mjs` | Check the forms and what they let pass (the owner and its verbs, sessions and storage, steps, pull requests and upstream projects, dates, links), the documents and samples read, the allowance rules, the edges the reviews found, and the check on small example trees and on this repository. `buildHistoryRepo.mjs` builds the example trees with the six entry pages; `buildHistoryRotations.mjs` holds the key-rotation procedure samples whose numbered steps pass |
| `test/commentOnly*.test.mjs`, `test/commentOnlyRepo.mjs`, `test/sourceComments*.test.mjs`, `test/sourceCommentKinds.test.mjs`, `test/*CommentEdges.test.mjs`, `test/cssCommentBytes.test.mjs`, `test/dockerCommentBuildKit.test.mjs`, `test/commentDirectives.test.mjs`, `test/vitestMarkers.test.mjs`, `test/vitestOptions.test.mjs`, `test/directiveScope.test.mjs`, `test/scriptSoundness.test.mjs`, `test/envComments.test.mjs`, `test/sqlComments.test.mjs`, `test/dataMarkdown.test.mjs` | Check the proof on small git repositories (the helper builds them), its base, its output and its arguments, and each comment reader on its kind of file |
| `test/handoffFacts.test.mjs`, `test/handoffFacts.mjs` | Checks that the README's count of requirements, the hand-off index's ranges of decisions, questions, residuals and accessibility verdicts, and the audit exceptions' end dates in the index and the meeting brief match their sources, and that every file the hand-off documents name exists (`NFR-004`, D-180, D-206) |
