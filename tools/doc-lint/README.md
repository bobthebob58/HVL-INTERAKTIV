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
| `leftovers` | DOC-013 | a `TODO:` without `(S4)`, `(UD-012)` or a URL; commented-out code |
| `content-guides` | DOC-014 | a folder in `content/` without a README |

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
npm run pointers:record                            # record what the pointers point at, after reading them
```

Output lines look like `✗ apps/server/src/x.ts:12 [DOC-002 export-docs] exported function "y" has no TSDoc comment`.

## The papers' pointers to a file and line

The assurance, operations, privacy and hand-off papers send a reader to a line, written in backticks: a path, a colon
and the line or lines. A line added above it would leave the pointer on other text, so `pointerRecord.json` holds the
text of the line each pointer was read against, and a test fails when a pointed-at line no longer holds it (D-194).

| When the test fails and says | Do this |
|---|---|
| «the text it was read against is on line N now» | `npm run pointers:fix`. It changes the papers and the record, and prints each move |
| «is gone from the file» or «is on N lines» | Read the paper's sentence and the file, correct the pointer by hand, then `npm run pointers:record` |
| «is not in the record» (a new pointer) | Check that it points at what the sentence says, then `npm run pointers:record` |
| «the record holds … which no longer points there» | `npm run pointers:record` |

`pointers:record` records whatever the pointers point at now, so it would make the test pass for a wrong pointer too:
use it only after reading, and look at the record's diff, which shows the text behind every pointer that changed.
`PROGRESS.md` and `docs/DECISIONS.md` are dated logs and are not held, and neither is `docs/reference/`, whose
pointers go into other projects' files.

## Folder structure

| Path | Responsibility |
|---|---|
| `docLint.mjs` | Runs the checks and prints problems |
| `checks/*.mjs` | One rule each; every module exports `id`, `name` and `run(ctx)` |
| `lib/repo.mjs` | Which files count as source, and which requirement IDs exist |
| `checkCommitMessage.mjs` | Commit-message rule for the `commit-msg` hook |
| `lib/sourcePointers.mjs`, `lib/sourcePointerFixes.mjs`, `sourcePointersCli.mjs` | The papers' pointers to a file and line: finding them and what is wrong with them; re-pointing and recording; the three commands (`NFR-004`, D-194) |
| `pointerRecord.json` | The text of the line each pointer was read against, per paper |
| `test/sourcePointers.test.mjs` | Checks the three on small example trees, and that every pointer in this repository's papers points at its recorded text |
| `test/tempRepo.mjs` | Builds the small example trees the tests lint |
| `test/ciWorkflow.test.mjs` | Checks that CI runs every gate of `NFR-004`, and that its `--done-through` is the last session `PROGRESS.md` marks ✅ (`DOC-004`) |
| `test/journeyDeviations.test.mjs` | Checks that the journeys S6 tests in part (J1's split, J5's promotion) are decided in D-101 and cited by their tests, the picker's code, spec 02's code map and the runbook (`DOC-010`), and that the Evaluator Guide's `npm run test:e2e` row names every end-to-end test file (`DOC-004`) |
| `test/handoffFacts.test.mjs`, `test/handoffFacts.mjs` | Checks that the README's status, the hand-off index and the meeting brief state what their sources say (steps, decision, question and residual ranges, the requirement count, the audit exceptions' end dates), and that every file the hand-off documents name exists (`NFR-004`, D-180) |
