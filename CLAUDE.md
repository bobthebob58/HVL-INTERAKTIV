# HVL Interaktiv — Project Memory and Engineering Harness

## 1. CRITICAL INVARIANTS (NEVER VIOLATE)

- **Runtime:** Node.js 24 LTS (ltijs 7 needs ≥ 24). TypeScript strict. Pin runtime dependencies exactly (no `^`).
- **H5P engine:** `@lumieducation/h5p-server@11.0.40` behind our own Express 5 routes (no `h5p-express`, D-035). Set
  `coreApiVersion` to `{ major: 1, minor: 28 }`, Hub endpoints to `https://hub-api.h5p.org/v1/content-types/`
  and `https://hub-api.h5p.org/v1/sites`. Core from tag `1.28.0`; editor from the pinned commit in D-022.
  NEVER use `api.h5p.org` or track a moving H5P git branch.
- **Exactly ten authorable types:** CoursePresentation, InteractiveVideo, QuestionSet, InteractiveBook,
  Column, DragText, MultiChoice, Blanks, ImageHotspots, BranchingScenario. NEVER offer `H5P.DragQuestion`,
  not even as sub-content. Dependencies stay installable.
- **Security:** CVE-2025-7062 is UNPATCHED in h5p-server, version 11 included. Refuse every SVG on BOTH upload paths (D-155; H5P
  libraries keep their own `.svg` icons), sniff magic bytes, serve user files from a separate origin with
  `CSP: sandbox` + `nosniff`. Only `admin` holds `GeneralPermission.*` (library install/update). NEVER use
  `LaissezFairePermissionSystem`.
- **LTI:** ltijs 7 `Provider` with our `PrismaLtiDatabaseManager`. The ltik travels as `Authorization: Bearer`,
  is kept in memory only, and is stripped from the URL and logs. An LTI launch NEVER grants `admin`.
- **Privacy:** learners are HMAC pseudonyms (`learnerKey`). NEVER store learner names, e-mails, Feide IDs, NIN
  or raw LTI `sub` (except encrypted in `GradeSyncJob`). Teachers see aggregates only; suppress groups < k (5).
  Logs contain no personal data or tokens.
- **WCAG 2.2 AA + HVL rules:** colours only from `packages/design-tokens` (HVL palette, contrast-tested; D-017). Feedback NEVER by
  colour alone: icon + text prefix (✓ Riktig: / ✗ Feil:). Two-tone focus ring (#004357 + white), never orange
  alone. Body text line-height ≥ 1.5, left-aligned, never justified, no ALL CAPS, underline only for links.
- **Formative only:** H5P scores are client-side. Label AGS scores formative. Never present them as exam evidence.
- **Language:** UI strings only via i18n in `nn` (default), `nb`, `en`. Code and comments in English;
  Norwegian domain terms keep their Norwegian form (see `docs/GLOSSARY.md`).
- **Documentation (docs/DOCUMENTATION-STANDARD.md):** every source file starts with a module header
  (What/Why/Spec/Invariants/Collaborators/Tests); every export has TSDoc; tag rationale with
  `WHY:` `SECURITY:` `PRIVACY:` `A11Y:` `PEDAGOGY:` `UPSTREAM:` `SPEC-DEVIATION:`; test titles start with `[REQ-ID]`.
- **File size:** ≤ 200 lines per source file, one responsibility, explicit names (no `utils.ts`).
- **Deviation:** if you must deviate from a spec, add a `docs/DECISIONS.md` entry first, then mark the code.
- **Writing for a first-time reader (DOC-015, DOC-016):** documents and comments describe the present and give
  reasons in words; the build's history goes only in `PROGRESS.md` and `docs/DECISIONS.md` (§7).

## 2. TECH STACK AND MONOREPO MAP

- `apps/server`: Express 5 + TypeScript, `@lumieducation/h5p-server` (own routes in `src/http`), `ltijs` 7,
  `openid-client` 6 (Feide), Prisma (PostgreSQL 16), Redis 7, S3-compatible storage (moto emulator locally and in CI, D-023), pino.
- `apps/web`: Next.js (App Router) + React + TypeScript + Tailwind (token preset), `/aktivitet/*`,
  `/laeringsdesign`, `/mappe`, `/app/*` (LTI views). Insight is an «Innsikt» tab, not a page (D-101, D-106).
- `packages/design-tokens`: `tokens.json` → CSS variables + Tailwind preset, with a contrast test.
- `packages/hvl-h5p-theme`: `hvl-h5p-theme.css` and plain-JS client scripts, injected into H5P player and editor
  iframes (among them `xapiSingleChoiceSet.js`, the Single Choice Set correction the bridge and «Ting å sjå på att»
  read, D-209; `columnResults.js` and `summaryRestore.js`, the points of a Column and a Summary, D-240; and
  `sendAnswersLine.js`, the line under a video a Column waits for, D-243: read what changed in Column, Summary and
  InteractiveVideo before their pins are raised); the xAPI bridge (`xapiBranchingChoices.js`, `xapiStatements.js`,
  `xapiBatching.js`, `xapiSending.js`, `xapiBridge.js`) runs only in the top player document, for learners (D-102).
- `content/`: ALU-editable YAML/Markdown (phases, patterns, guide text, portfolio templates; D-083). No code.
- `tools/`: `spec-trace`, `spec-site`, `doc-lint`, `dependency-check`, `privacy`, `h5p-core`, `seed`,
  `mock-platform` (mock OIDC + LTI platform for tests), `factory` (the weekly facts and the monthly report, D-185,
  D-187), `ticket-check` (problem tickets checked for personal data before the AI reads them, D-186),
  `dependency-update` (the monthly package update: what waits, and a command that takes it, D-215).
- `docs/specs/`: 00 product/pedagogy · 01 H5P/security · 02 auth/LTI/AGS · 03 WCAG/validator ·
  04 læringsdesign/mappe · 05 insight/privacy. **Load ONLY the specs named for the active session in PROGRESS.md.**

## 3. COMMANDS

- Typecheck: `npm run typecheck` · Lint and format: `npm run lint && npm run format:check` · Build: `npm run build` (includes `apps/web`)
- Test one file: `npx vitest run <path>` · Tests for one requirement: `npx vitest run -t "SEC-001"`
- Accessibility: `npm run test:a11y` · E2E: `npm run test:e2e` · Tokens: `npm run tokens:check`
- Live contract seam against a real Canvas/Feide (skips without its env vars; `LIVE_TARGET=mock` runs it against the mocks): `npm run test:live`
- Traceability: `npm run spec:trace -- --check --done-through=S1` · Docs: `npm run doc:lint`
- Dependencies: `npm run check:pins && npm run check:lockfile && npm run check:workflows && npm run check:licences && npm run check:audit` · Privacy: `npm run privacy:inventory-check`
- H5P client files: `npm run h5p:fetch-core` · Real content types from GitHub (D-078): `npm run h5p:fetch-libraries` · H5P boot check: `npm run boot-check --workspace apps/server`
- Studio and mappe content (`content/`): `npm run content:check` · Seed content types (offline): `npm run seed:libraries` · Library folder build-secret check: `npm run libraries:check` · clamd settings check: `npm run clamd:check` · API docs: `npm run docs:api` · Hub probe (spike, on demand): `NODE_USE_ENV_PROXY=1 npm run hub:check`
- Spec website: `node tools/spec-site/buildSpecSite.mjs` (regenerate after any doc change; `--check` in CI)
- Weekly facts (newer releases, ending exceptions and dates, `main`'s rules; D-185): `NODE_USE_ENV_PROXY=1 npm run factory:weekly`
- Package updates (D-215): what waits `NODE_USE_ENV_PROXY=1 npm run deps:sort` · take them
  `NODE_USE_ENV_PROXY=1 npm run deps:apply -- <name>@<version> …` (exact pins, lock file, SBOM and the dependency checks)
- Monthly health report (D-187): `NODE_USE_ENV_PROXY=1 npm run factory:monthly -- --month YYYY-MM` · Ticket check (D-186):
  `npm run ticket:check -- --ticket <file> --events <file> --comments <file> --accepters <file>`
- Local services: `docker compose up -d`

## 4. SESSION PROTOCOL

1. Read `PROGRESS.md`. Find the first session that is not done. Read ONLY the specs it lists.
2. Plan in Plan Mode. Keep to ONE milestone. Do not scaffold future sessions' features.
3. Implement in small files with headers and TSDoc as you go (not afterwards).
4. Run the gate from `docs/EVALUATOR-GUIDE.md` §5: a milestone session its row; a security repair step the full gate
   or the targeted check that §5.2 names for its risk (D-160). Paste its output into `PROGRESS.md`, with GitHub's
   result for the last pull request whose run has finished since the previous entry.
5. Regenerate `docs/TRACEABILITY.md`, update the `PROGRESS.md` checklist and log, then make a conventional commit with a `Refs:` footer.

Operational rules:
- **Two-strike debugging:** after two failed fixes for the same error, stop. Record the exact error
  in `PROGRESS.md`, and continue in a fresh context from a different angle.
- Compact the context at about 50 % use. Clear it when switching to an unrelated task.
- Let hooks or Husky run Prettier and ESLint. Do not spend output on manual formatting.
- **Progress screenshots:** whenever frontend work (`apps/web`)
  makes a page or view look different, take Playwright screenshots in `nn` at desktop (1280 px) and mobile
  (390 px) width and send them to the owner as images during the session (not only at the end). Keep them in
  the scratchpad; commit none unless the owner asks.
- **Browser tests before the first push:** run every new or changed browser test
  (`*.browser.int.test.ts`, `apps/server/e2e/`, `apps/server/a11y/`) also with every answer delayed about 1.5 s
  and with every processor busy. GitHub's runner is slower and exposes waits that rely on timing
  (`docs/EVALUATOR-GUIDE.md` §5.1).
- **Steps share a pull request:** related steps that get the targeted check go in one
  pull request, two to four at a time, as the approved plan names them; a step that needs the full gate shares one
  only with documents-only steps. Open the pull request when its last step is done (`docs/EVALUATOR-GUIDE.md` §5.2,
  D-160).
- **Accessibility run (D-180):** a change inside one page or view runs here only the
  accessibility files that open it, named in `PROGRESS.md`, and still regenerates the report (`npm run a11y:report`);
  a change to anything shared, a full-gate step or a change to the suite runs the whole suite here
  (`docs/EVALUATOR-GUIDE.md` §5.2).
- **Full gate, two halves (D-216):** a full-gate step runs here the build, the quick
  and dependency checks, the small test projects whole, the server tests of the code it changes, new browser tests
  three ways and the whole accessibility suite; the whole server suite, the whole end-to-end suite and the Docker
  smoke are GitHub's, except after a change to the shared test support or to the image (`docs/EVALUATOR-GUIDE.md` §5.2).
- **Monthly update (D-215):** the month's package updates follow the step skill's «When a
  step is the monthly update»: `deps:sort`, `deps:apply`, one pull request «Månadleg oppdatering YYYY-MM» without
  plan mode; the owner's merge approves it. A major version and the held libraries wait for a planned step.
- **Ticket fixes (D-186):** a step that starts from an accepted problem ticket follows
  the step skill's «When a step starts from a ticket». A small fix inside the fixed rules goes straight to a pull request
  named «Sak T-n» without plan mode, and the owner's merge approves it; anything else is planned as above.
- **Skills:** each step follows the `hvl-step` skill (`.claude/skills/hvl-step/SKILL.md`). Reviews use the
  code-review skill, the security-review skill whenever code that runs changes, and an independent read-only second
  read; frontend work starts with modern-web-guidance, and charts use the dataviz skill.
- **Two papers kept true:** a step that changes what the service does about security
  or privacy updates the row it touches in `docs/assurance/compared-with-h5p.md`, or adds one, in the same pull
  request; a row states only what a named file or test shows. A new residual in `docs/privacy/DPIA-INPUT.md` §12
  also goes into the theme table of `docs/privacy/dpo-first-meeting.md` (`npm run privacy:dpia-check` fails otherwise).
- Values marked *(verify)* in specs must be confirmed from `docs/reference/` or by the owner before you depend on them.

## 5. KNOWN TRAPS (verified 2026-10-16; details in docs/DECISIONS.md)

- Lumi h5p-server's defaults for Core and the Hub are the ones we use (Core 1.28, `hub-api.h5p.org`); its file lists,
  sizes and lifetimes are not. Always build the config via `H5pConfigFactory`, which also resets stored settings.
- No h5p-server release fixes CVE-2025-7062, so never drop one of our protections because of an update: that defence
  is our job (D-003).
- The monthly update HOLDS `h5p-server` and `h5p-clamav-scanner` (D-232). Move both to the same version, in a planned
  full-gate step that reads the release first; no release younger than seven days, unless the owner decides it for
  that one release (`docs/handoff/lumi-path.md`). Lumi publishes almost daily.
  `apps/server/test/h5p/upstream/` pins the Lumi code we rely on; a failure there asks a person to read, not to edit
  the number. `cache-manager`, `keyv` and `cacheable` are our own pins and must fit Lumi's.
- Lumi's `playerAssetList.json` and `editorAssetList.json` hold every style of Core 1.28, and Lumi removes no
  duplicate: never add a core style in `h5pAssets.ts`. The editor list still lacks two core scripts, which we add.
- Lumi checks a file's first bytes before our `FileTypeSniffer` and would refuse ordinary text files; `lumiContentCheck.ts`
  sets that one answer aside for text extensions only (D-232). Lumi hands a title to the player with `"` as `&quot;`;
  `titleQuotes.ts` shows ” instead, and `&` for an `&amp;` with no letter a–z, digit, underscore or `#` after it (D-238).
  A save refuses a piece without a content type in a list when it has content, so we empty such a piece first (D-223).
- An open form sends the same file addresses at every save, so a save deletes neither the uploads it copied (a job does,
  twelve hours after the upload, D-233) nor a stored file it no longer names: it marks it, a job deletes it a day later (D-235).
- A package whose libraries need one that is neither in it nor installed is refused (`validateLibraryDependencies`).
- Lumi passes over a library that is not installed. `neededLibraries.ts` refuses the activity (409) through the library
  manager's `getSemantics`; a new reader of an activity's parameters must ask that manager too (D-238).
- H5P Core's `moodle-` tags belong to H5P's Moodle plug-in and are left out of the weekly facts: keep tag `1.28.0`. Whoever
  moves Lumi reads what changed there.
- Two H5P libraries are held back (`tools/h5p-libraries/held-libraries.json`, D-239): never raise their pins by hand. Lift a
  hold when its `takeWhen` is met.
- The new Hub takes a `local_id` of at most 15 characters. We send our own (`getLocalIdOverride`), and a pre-set
  `uuid` saves the registration call. See spec 01 §1.
- Library installation is `GeneralPermission.*`, not `ContentPermission.*` (D-004).
- Most ltijs examples online are v5 (`lti.setup`, `ltiaas`, `lti.redirect`). Use the v7 API (D-005):
  `new Provider(...)`, `onResourceLink`, `onDeepLinking`, `context.redirect`,
  `context.deepLinking.createDeepLinkingMessage` with our own form (D-061). `context.grading.submitScore` works only
  inside a live launch (it needs the ltik), so we do not use it: the background grade worker sends scores with our
  own AGS client and the tool key ltijs stores (D-104, SPEC-DEVIATION).
- `openid-client` 6 is ESM-only and functional (`discovery`, `authorizationCodeGrant`); v5 `Issuer`/`Client` examples do not apply.
- ltijs 7 does NOT validate the deployment ID, and `getLaunchContext(ltik)` ignores `platform.active`: both are our
  checks (D-050, D-051). `LaunchContext.contextId` is the ID-token record, not the course (`idToken.launch.context.id`).
  Never call `Provider.listen()` (it installs a SIGINT `process.exit`); ltijs runs on our router.
- Playwright 1.66.1 turns off Chromium's third-party storage partitioning, and its default headless shell ignores
  cookie blocking: start full Chromium with `launchCookieTestChromium` (`test/support/thirdPartyCookies.ts`; it sets the
  profile's «Block third-party cookies», D-065, D-149) and assert a canary. A blocked frame's `localStorage` getter throws.
- H5P sub-content is nested in `params` as `{ library: "H5P.Name 1.2", params, subContentId }`. Validator rules must walk it recursively.
- `#FF9E1B` (orange) is 2.07 : 1 on white. Never use it alone as a focus or state indicator (D-007).

## 6. WHERE THINGS ARE DOCUMENTED

- Why something was decided: `docs/DECISIONS.md` · Norwegian terms: `docs/GLOSSARY.md`
- How to document code: `docs/DOCUMENTATION-STANDARD.md` · How reviewers check it: `docs/EVALUATOR-GUIDE.md`
- Requirement → code → test: `docs/TRACEABILITY.md` (generated; never edit by hand)
- HVL inputs (brand, læringsdesign model, mappe criteria, Feide, Canvas, seed packages): `docs/reference/`

## 7. WRITING FOR A FIRST-TIME READER

The documents and the code are read by people who did not follow the build: an HVL developer, an IT security
reviewer, a Canvas administrator, the students who take the project on (DOC-015, DOC-016, D-206).

- **The present, not the history.** Documents and comments say what is there now and why. Who asked for something,
  when, and in which step or pull request it came goes only in `PROGRESS.md` and `docs/DECISIONS.md`. The README and
  the hand-off pages are edited in place, and only when what the service does, or what HVL must do, changes.
- **Plain, direct English.** Keep a standard technical term where avoiding it would make the sentence longer or
  vaguer; write an abbreviation out on first use (LTI, AGS, OIDC, xAPI, SBOM); explain a Norwegian term or screen
  label in English on first use, as `docs/GLOSSARY.md` does.
- **Say how a thing runs.** For a feature, a check or an automated job: who sets it up or starts it, when it runs and
  what happens when it fails.
- **Reasons in words.** A decision or requirement number follows a plain statement of what it says, never replaces
  it. No link a reader outside the project cannot open.
- **Checked against the code.** Every claim in a document or comment is true of the code as it stands.
- **The check.** `npm run doc:lint` (`build-history`) refuses build history and private links in the entry pages and
  holds every other file it reads to exactly its count on `tools/doc-lint/build-history-allowance.json`. It does not
  read `PROGRESS.md`, `docs/DECISIONS.md`, `docs/assurance/how-it-was-built.md`, the specs' column of delivery
  sessions or the generated files (`docs/TRACEABILITY.md`, `docs/site/`, `docs/api/`, and the WCAG report outside its
  hand-written blocks). `npm run doc:history-allowance` lowers that list and never raises it. A number raised by hand
  together with the same amount of new history passes the check; only review catches it, so never raise one. A
  change of comments only is proved with `npm run check:comment-only -- --base <commit> --allow docs/site/` (the
  regenerated spec site; `tools/doc-lint/README.md` names the rest).
