# Documentation Standard

| | |
|---|---|
| **Status** | Mandatory (v1.0) |
| **Owns requirement IDs** | `DOC-*` |
| **Applies to** | Every file in `apps/`, `packages/`, `tools/`, `content/` and `deploy/`, and the settings files at the top of the repository (`eslint.config.mjs`, `stylelint.config.mjs`, `vitest.config.mjs`) |

## Why this standard exists

HVL Interaktiv will be reviewed by people who did not write it: ALU learning designers, TeCopp
administrators, security and privacy reviewers, and external evaluators. Most will not know H5P,
LTI or Norwegian higher-education terms. They should be able to open **any** file and answer
these five questions within a minute:

1. **What** does this file do?
2. **Why** does it exist? Which requirement in `docs/specs/` does it fulfil?
3. **What must never go wrong** here? (invariants, security or privacy assumptions)
4. **How do I know it works?** Which tests prove it?
5. **What does it connect to?** (callers and collaborators)

The rules below make those answers appear in predictable places. Wherever possible a tool checks
them, so the documentation cannot quietly rot.

---

## The documentation layers

| Layer | Where | Answers | Rule |
|---|---|---|---|
| 1. Repository orientation | `README.md`, `docs/GLOSSARY.md`, `docs/DECISIONS.md`, `PROGRESS.md`, `docs/EVALUATOR-GUIDE.md` | What is this project, what state is it in, what was decided and why? | — |
| 2. Specifications | `docs/specs/*.md` | What must the system do, and how will we know? | Requirement IDs |
| 3. Package READMEs | `apps/*/README.md`, `packages/*/README.md` | How is this package structured, and how do its main flows work? | `DOC-005` |
| 4. Module headers | Top of every source file | What / why / spec / invariants / tests / collaborators | `DOC-001` |
| 5. API docs (TSDoc) | Every exported symbol | How to call it correctly | `DOC-002` |
| 6. Rationale comments | Inline, tagged | Why this non-obvious line is the way it is | `DOC-003` |
| 7. Tests | `*.test.ts`, `e2e/*.spec.ts` | Executable proof, named by requirement | `DOC-006` |
| 8. Traceability | `docs/TRACEABILITY.md` (generated) | Requirement → code → test, at a glance | `DOC-004` |

---

## Rules

#### DOC-001 · MUST · S1 · Every source file starts with a module header
Use exactly these labels. Omit a label only when it truly does not apply, never "TODO".

```ts
/**
 * FileTypeSniffer — refuses content files whose bytes do not match their extension.
 *
 * Why: H5P decides how to treat and serve a file by its extension (MIME type, measuring a picture, Content-Type), but
 *      the bytes come from the author's computer. HTML in a `.png`, a `.txt` a browser would sniff as HTML, or
 *      ICNS/HEIF/JXL bytes under a picture's name (D-030) must be stopped before H5P stores the file. SEC-002.
 * Spec: SEC-002, SEC-001
 * Invariants:
 *   - The extension is lower-cased (./fileExtension.ts); one outside CONTENT_WHITELIST is refused (`notAllowed`).
 *   - SECURITY: `svg` is outside the list and has its own message, `upload.file.svgNotAccepted`, which names PNG:
 *     an SVG can carry script, and none is accepted or cleaned (SEC-001, D-155). The file is not read.
 *   - Binary extensions need a matching file-type detection (./sniff/binaryFormats.ts); raster images must also
 *     pass the polyglot checks (./sniff/imagePolyglots.ts). Text extensions follow ./sniff/textFormats.ts.
 *   - Fails closed: an extension with no rule, a detection error or any mismatch is refused (`typeMismatch`).
 *   - Never changes the file; returns NotSanitized when the file is acceptable.
 * Collaborators: the one entry of `fileSanitizers` of H5PEditor (editor uploads and package imports); Lumi
 *   turns any thrown error into `upload-validation-error`, so routes that want the message call `sanitize`
 *   themselves first (../http), and a package's content files are checked by name before Lumi unpacks it
 *   (../h5p/libraries/packageContentFileTypes.ts). Uses file-type 22.
 * Tests: apps/server/test/security/FileTypeSniffer.test.ts, apps/server/test/security/FileTypeSniffer.bypass.test.ts
 */
```

*Checked by:* `tools/doc-lint`. It fails if a source file under `apps/`, `packages/`, `tools/` or `deploy/`, or a
settings file at the top of the repository named `<name>.config.<ext>`, lacks a header, or if a `Spec:` ID does
not exist in `docs/specs/`. React components, CSS files and shell scripts use the same header in their language's
comment syntax (D-212).

#### DOC-002 · MUST · S1 · Every exported symbol has TSDoc
Each exported function, class, method, type and constant has a one-sentence summary. Add
`@param` and `@returns` where they add meaning beyond the type. Use `@throws` for every error a
caller must handle. Add an `@example` for anything with more than two parameters or a non-obvious
call order. Add `@spec <ID>` when the symbol directly implements a requirement.

```ts
/**
 * Derives the learner pseudonym for the academic year that contains `at`.
 * @param source - Feide or LTI identity of the learner.
 * @param secrets - Per-year secrets from PSEUDONYM_SECRETS.
 * @param at - The moment of the event; defaults to now.
 * @returns The 43-character base64url `learnerKey`.
 * @throws MissingPseudonymSecretError when the year has no secret.
 */
export function deriveLearnerKey(source: LearnerSource, secrets: PseudonymSecrets, at: Date = new Date()): string { … }
```

(From `apps/server/src/privacy/deriveLearnerKey.ts`.)

*Checked by:* `eslint-plugin-jsdoc` (`require-jsdoc` for exported functions, classes, interfaces, types
and enums; `require-param` for exported functions; `check-tag-names` with `spec` as a defined tag) and
doc-lint's `export-docs` check (TSDoc on every exported declaration, known `@spec` IDs). Class methods
that implement a documented interface, such as Lumi's storage interfaces, may rely on that interface's
documentation. `npm run docs:api` builds browsable TypeDoc pages of the server's exported code from its TSDoc into `docs/api/` (D-031); the HTTP routes are described by the OpenAPI document from `packages/api-contract`, served at `/api/docs`.

#### DOC-003 · MUST · S1 · Explain non-obvious code with tagged rationale comments
Comments explain **why**, never restate **what**. Use one of these tags so reviewers can grep for them:

| Tag | Use when | Must contain |
|---|---|---|
| `WHY:` | The obvious alternative is wrong for a reason | The reason |
| `SECURITY:` | The line defends against a threat | The threat **and** how this line mitigates it |
| `PRIVACY:` | The line limits personal data | Which data, and which `DATA-*` requirement |
| `A11Y:` | The line exists for accessibility | The WCAG criterion or user need |
| `PEDAGOGY:` | A threshold or default comes from learning research | The reference key from spec 04 §3 |
| `UPSTREAM:` | A workaround for a bug in H5P, Lumi, ltijs or Canvas | Link to the upstream issue, and when it can be removed |
| `SPEC-DEVIATION:` | The code knowingly differs from a spec | The decision ID in `DECISIONS.md` |

```ts
// SECURITY: the ltik grants access to a learner's launch for 24 h. Strip it from the URL
// immediately so it cannot leak through Referer headers, history or screenshots (LTI-003).
window.history.replaceState(null, '', withoutLtik(window.location.href));
```

*Checked by:* review (see the PR template). `grep -rn "SECURITY:" apps/` must give an evaluator a
complete tour of the security-relevant lines.

#### DOC-004 · MUST · S1 · Requirement IDs connect spec, code and tests
- Code: `Spec:` in the module header and/or `@spec` in TSDoc.
- Tests: the title of an `it()` or `test()` call that runs starts with the ID in brackets:
  `it('[SEC-001] refuses an SVG by its name, in any letter case and as a dot-file, whatever it holds', …)`.
  Mentions in comments, strings, `describe` titles and skipped tests do not count (D-033). A test that pins a
  bug in an upstream library passes while the upstream code is unsafe, so it proves nothing: its title starts
  with `upstream pin: ` instead, and its `describe` title and module header name the requirement the
  workaround protects. *Checked by:* `npm run doc:lint` (`test-readability`), which reads every running title and
  names the line of one that starts with neither (D-212). It reads a title written as a string or a template
  literal; a title built from a variable or a call is not read, so write titles as literals.
- `node tools/spec-trace/specTrace.mjs` (`npm run spec:trace`) regenerates
  `docs/TRACEABILITY.md`. With `--check` it fails CI on: duplicate IDs, references to unknown IDs,
  and **MUST** requirements of completed sessions that have no test reference.

#### DOC-005 · MUST · S1 · Each app and package has a README
Sections, in order:
1. Purpose (2–3 sentences).
2. How to run it locally.
3. Folder structure, one line per folder.
4. Key flows as Mermaid sequence diagrams. Required: Feide login, LTI launch, Deep Linking,
   xAPI → AGS, pseudonymisation, library install.
5. Configuration (link to `.env.example`).
6. Which specs it implements.

#### DOC-006 · MUST · S1 · Tests are written to be read
- Name tests as behaviour, not implementation: `[H5P-006] denies library installation to authors`,
  not `test checkForGeneralAction 2`.
- Use *Arrange / Act / Assert* comments in tests longer than 10 lines (`// Arrange`, `// Act`, `// Assert`,
  or `// Act and assert` where the steps interleave). `npm run doc:lint` fails on an `it()`/`test()` body of
  more than 10 lines whose comments do not name its Act and Assert steps.
- Every fixture directory has a `README.md` that says what each fixture represents and why it exists
  (e.g. `V-IMG-ALT/positive-branching-start-image-without-alt.json — a BranchingScenario start image whose alt text
  is blank`).
- Table-driven tests (`it.each`) are preferred for permission and role matrices, so the table in the
  test matches the table in the spec.

#### DOC-007 · MUST · S1 · Small, explicitly named files
Source files have **≤ 200 lines** and one responsibility. Names say what the file is
(`HvlTop10ContentTypeFilter.ts`, not `utils.ts`). PascalCase is used for files exporting a class or
component, and camelCase for files exporting functions.
*Checked by:* `npm run check:filesize`, on the files `DOC-001` names.

#### DOC-008 · MUST · S1 · Configuration is documented where it is defined
Every environment variable appears in `.env.example` with: a purpose comment, whether it is secret,
its default, and an example value. Startup validation (zod) fails with a message naming the
variable and pointing to `.env.example`.

#### DOC-009 · MUST · S1 · Language conventions
- Code, comments and developer docs are in **English**, so international reviewers and the
  open-source community can read them.
- Norwegian domain terms keep their Norwegian form in identifiers and enums (`forarbeid`,
  `laeringsutbytte`, `mappe`) and are explained in [GLOSSARY.md](GLOSSARY.md). Do not
  invent English translations that a teacher at HVL would not recognise.
- **No user-facing string is hard-coded.** UI text lives in `nn`/`nb`/`en` locale files.
  *Checked by:* `eslint-plugin-i18next` (`no-literal-string` in JSX), the key-parity test (`PROD-012`), and
  `npm run doc:lint` (`locale-parity`), which compares the keys of the three languages in every `locales` folder
  and refuses a text that is empty, or only white space, soft hyphens and zero-width characters, in any of them,
  and an empty list or group in a text's place (D-212).

#### DOC-010 · MUST · S1 · Decisions and deviations are logged
Record a decision in [DECISIONS.md](DECISIONS.md) whenever you: choose between real alternatives,
deviate from a spec, pin or accept a vulnerable dependency, or add or remove a content type. The
entry gives context, the decision, its consequences, and the date. Code affected by a deviation
carries `SPEC-DEVIATION: D-xxx`.

#### DOC-011 · MUST · S1 · Commit messages are traceable
Use Conventional Commits (`feat(h5p): …`, `fix(lti): …`, `docs(spec): …`). Add a `Refs:` footer
listing requirement IDs, for example `Refs: SEC-001, H5P-006`.

#### DOC-012 · SHOULD · S3 · HTTP APIs are self-describing
Request and response bodies are zod schemas. An OpenAPI document is generated from them and served
at `/api/docs` in development. Every route file states its authentication mode (portal, LTI,
either, or admin) and its error responses in the module header.

#### DOC-013 · MUST · S1 · No silent leftovers
- No commented-out code.
- No `TODO` without an owner and a reference: `TODO(UD-012): …` or an issue URL.
- No comment that contradicts the code. If you change behaviour, update the header, the TSDoc and
  the spec in the same commit.

#### DOC-014 · MUST · S1 · Content that non-developers edit has its own guide
`content/**/README.md` explains, for ALU staff, how to edit patterns, guide text, phase labels and
portfolio templates. It includes an example and states which tests will catch mistakes.

#### DOC-015 · MUST · S6 · Public documents are written for a first-time reader
Every document outside the history documents is read by people who did not follow the build: an HVL developer, an IT
security reviewer, a Canvas administrator, the students who take the project on.
- Describe what is there now. The history (who asked for something, when, in which step or pull request) goes only in
  `PROGRESS.md` and [DECISIONS.md](DECISIONS.md). The history documents are those two,
  `assurance/how-it-was-built.md`, the specs' column of delivery sessions and the generated `TRACEABILITY.md`.
- Write plain, direct English. Keep a standard technical term where avoiding it would make the sentence longer or
  vaguer, and write an abbreviation out on first use (LTI, AGS, OIDC, xAPI, SBOM).
- Explain a Norwegian term or screen label in English on first use, as [GLOSSARY.md](GLOSSARY.md) does.
- For a feature, a check or an automated job, say who sets it up or starts it, when it runs and what happens when it
  fails.
- A decision or requirement number follows a plain statement of what it says; it never stands alone. Link nothing a
  reader outside the project cannot open.
- Check every claim against the code before writing it.

*Checked by:* review, and `npm run doc:lint` (`build-history`): the README, the hand-off index, the meeting brief, the
IT pack's index and the server's and web app's READMEs hold no build history and no private link; every other
document the check reads holds exactly its count on `tools/doc-lint/build-history-allowance.json`. `npm run doc:history-allowance`
lowers that list and never raises it; a number raised by hand together with the same amount of new history passes the
check, and only review catches it (D-206).

#### DOC-016 · MUST · S6 · A comment gives its reason in words, not the build's history
- A comment says why in words. A decision number may follow the reason as a pointer to the full record
  (`// WHY: <the reason in words> (D-nnn).`), but never stands in its place.
- A comment carries no build history: not who asked for or decided something, not the build session, step or pull
  request it came from, not the date it was decided, written or checked. That history is in `PROGRESS.md` and
  [DECISIONS.md](DECISIONS.md). A date the code needs, such as a deadline, stays.
- A Norwegian screen label in a comment gets its English meaning beside it.

*Checked by:* `npm run doc:lint` (`build-history`), with the remaining cases on
`tools/doc-lint/build-history-allowance.json` (D-206); review for the reason in words and for an allowance raised by
hand together with new history.

---

## Reviewer checklist (also in `.github/pull_request_template.md`)

- [ ] Every new or changed file has a correct module header (`DOC-001`).
- [ ] New exports have TSDoc; `@spec` IDs exist (`DOC-002`, `DOC-004`).
- [ ] Security, privacy, accessibility and pedagogy decisions are tagged and explained (`DOC-003`).
- [ ] Tests are named with requirement IDs and readable on their own (`DOC-006`).
- [ ] `docs/TRACEABILITY.md` is regenerated and `--check` passes.
- [ ] Any deviation is in `DECISIONS.md` and marked in code (`DOC-010`).
- [ ] UI strings exist in `nn`, `nb` and `en` (`DOC-009`).
- [ ] Documents describe what is there now, for a reader new to the project; terms are explained (`DOC-015`).
- [ ] Comments give their reason in words and carry no build history (`DOC-016`).
