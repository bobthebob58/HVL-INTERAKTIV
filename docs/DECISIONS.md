# Decision Log

Lightweight architecture decision records. Add an entry for each real choice between alternatives,
each deviation from a spec, each accepted vulnerability, and each change to the content-type set
(`DOC-010`). Code affected by a deviation carries `SPEC-DEVIATION: D-xxx`.

Entries D-001 to D-007 **correct the original development plan**
(`HVL_Interaktiv_Development_Plan.pdf`). The facts behind them were checked on 2026-10-16 against
the npm registry, the published package source and public CVE records. Evaluators can re-check them
with the commands given.

| ID | Title | Status |
|---|---|---|
| D-001 | Node.js 24 LTS instead of 22 | Accepted |
| D-002 | Pin h5p-server 10.0.4 / h5p-express 10.0.5 | Accepted |
| D-003 | Own SVG sanitising and defensive file serving (CVE-2025-7062) | Accepted; amended by D-155 (2026-11-28): SVG is no longer accepted |
| D-004 | Library installation is a `GeneralPermission` | Accepted |
| D-005 | ltijs 7 with a PostgreSQL `DatabaseManager` | Accepted |
| D-006 | Branching Scenario replaces Drag and Drop in the ten types | Accepted (from plan) |
| D-007 | Two-tone focus ring instead of an orange outline | Accepted |
| D-008 | Formative use only | Accepted (from plan) |
| D-009 | Nynorsk first, with Bokmål and English fallback | Accepted (from plan) |
| D-010 | Teachers see aggregates only, with *k* = 5 | Accepted |
| D-011 | Learners are HMAC pseudonyms with yearly key rotation | Accepted |
| D-012 | One public origin, plus a separate origin for uploaded files | Accepted |
| D-013 | Validator errors can be acknowledged rather than hard-blocking | Accepted |
| D-014 | English in code, Norwegian domain terms preserved | Accepted |
| D-015 | Licence GPL-3.0-or-later | Accepted (2026-10-16) |
| D-016 | Specs beyond the plan's four, plus requirement IDs and traceability | Accepted |
| D-017 | Brand tokens follow HVL's design manual (Mørk blå 2, Sjøgrønn …) | Accepted (2026-10-21), HVL to confirm values |
| D-018 | Typefaces: Arial and Georgia, as the manual's office fonts | Accepted (2026-10-21), ALU/HVL to confirm |
| D-019 | Phases are course-organisation vocabulary at the model's *mikronivå*; `underveis` is labelled *Mellomarbeid* | Accepted (2026-10-21), ALU to confirm |
| D-020 | Portfolio export follows HVL's three-part merit portfolio and the 2025 criteria, as content | Accepted (2026-10-21), ALU to confirm |
| D-021 | The Feide ID token is kept in the server-side session for logout only | Accepted (2026-10-21) |
| D-022 | H5P editor 1.28 client files come from a pinned, reviewed commit | Accepted (2026-10-21) |
| D-023 | Integration tests use docker compose or CI service containers, not Testcontainers | Accepted (2026-10-21) |
| D-024 | TypeScript pinned to 6.0.3 | Accepted (2026-10-21) |
| D-025 | Own S3 adapters on AWS SDK v3 instead of `h5p-mongos3` | Accepted (2026-10-21) |
| D-026 | Library storage on a shared volume until deployment needs S3 | Accepted (2026-10-21) |
| D-027 | H5P core and editor files are fetched and verified, not committed | Accepted (2026-10-21) |
| D-028 | The H5P user-data adapter moves to S2 with `H5P-005` | Accepted (2026-10-21) |
| D-029 | Own licence and audit checks instead of `license-checker` and plain `npm audit` | Accepted (2026-10-21) |
| D-030 | Accepted advisory: `image-size` parser loops (until 2027-01-31) | Accepted (2026-10-21); renewed on 2026-11-27, expires 2027-03-27 (D-148) |
| D-031 | Session 1 items that finish in Session 2 (spike steps 3–6, F1/F3 wiring, import directory, TypeDoc) | Accepted (2026-10-22) |
| D-032 | `h5p-express` installed in S1; its Express 4 is overridden to 4.22.3 | Superseded by D-035 (2026-10-22) |
| D-033 | Only running it()/test() titles prove a requirement | Accepted (2026-10-22) |
| D-034 | The yearly purge also deletes learner `User` rows | Accepted (2026-10-22) |
| D-035 | Own Express 5 routes over `H5PAjaxEndpoint`; `h5p-express` removed | Accepted (2026-10-22) |
| D-036 | The H5P actor has an account view and a state view | Accepted (2026-10-22) |
| D-037 | H5P "finished" data is off; the state save interval is fixed at 5 s | Accepted (2026-10-22) |
| D-038 | How learner state is stored, deleted and invalidated | Accepted (2026-10-22) |
| D-039 | Our own sub-content policy on save (list items, DragQuestion, titles) | Accepted (2026-10-22) |
| D-040 | Our own player and editor page templates with script-safe JSON | Accepted (2026-10-22) |
| D-041 | Library change control: one audited install path, no Hub installs | Accepted (2026-10-22) |
| D-042 | The seeder lives in `apps/server`; where the seed packages are kept | Accepted (2026-10-22) |
| D-043 | Multipart uploads keep their extension and are limited while streaming | Accepted (2026-10-22) |
| D-044 | SVG sanitising rules and order | Superseded by D-155 (2026-11-28) |
| D-045 | Headers for user files; the separate files origin moves to S3/S6 | Accepted (2026-10-22) |
| D-046 | Library language files fall back nn → nb → en | Accepted (2026-10-22) |
| D-048 | The Session 3 LTI views are server-rendered pages until `apps/web` (S4) | Accepted (2026-10-23) |
| D-049 | A mock Feide and a mock Canvas in `tools/mock-platform`; HVL values from env | Accepted (2026-10-23) |
| D-050 | How we use ltijs 7: our router, our cache, our pages, our ltik checks | Accepted (2026-10-23) |
| D-051 | LTI platforms and deployments from `LTI_PLATFORMS`; deployment IDs checked by us | Accepted (2026-10-23) |
| D-052 | ltijs records: 10-minute nonces, 24-hour ID tokens with a claim allowlist | Accepted (2026-10-23) |
| D-053 | The `Principal`: always a user ID, roles as a list, one mapping to the H5P actor | Accepted (2026-10-23) |
| D-054 | The Feide subject is the Feide ID; Groups API failures fail closed | Accepted (2026-10-23) |
| D-055 | A stable identity key ring with HKDF purposes and a rotation rule | Accepted (2026-10-23) |
| D-056 | Secrets at rest are encrypted with AES-256-GCM from a key ring | Accepted (2026-10-23) |
| D-057 | Own Redis portal sessions, login transactions and a synchronizer CSRF token | Accepted (2026-10-23) |
| D-058 | H5P URL tokens and signed content-file URLs | Accepted (2026-10-23) |
| D-059 | How the Feide and LTI role tables are read | Accepted (2026-10-23), owner to confirm (Q12) |
| D-060 | Authors may view a published activity they launched from Canvas (course copy) | Accepted (2026-10-23) |
| D-061 | Deep Linking in Session 3 | Accepted (2026-10-23), TeCopp to confirm (Q13) |
| D-062 | The LTI-006 tabs and the LTI-007 duplicate come with their pages | Accepted (2026-10-23) |
| D-063 | Linking an author's Canvas and Feide identities | Accepted (2026-10-23) |
| D-064 | What the authentication audit records | Accepted (2026-10-23), owner to confirm (Q15) |
| D-065 | End-to-end tests in Session 3 | Accepted (2026-10-23) |
| D-066 | Friendly "not available" pages and visibility-only sharing until S4 | Accepted (2026-10-23), owner to confirm (Q14) |
| D-047 | R-01 settled: Core 1.28 and Lumi 10.0.4 run the ten real content types | Accepted (2026-10-23) |
| D-067 | H5P runtime pages stay in Express; the Next.js app frames them | Accepted (2026-10-23) |
| D-068 | Express is the front door and runs Next.js in the same process | Accepted (2026-10-23) |
| D-069 | Query-ltik paths and file grants for the S4 views and the editor | Accepted (2026-10-23) |
| D-070 | Content Security Policy for H5P pages and Next.js pages; no YouTube | Accepted (2026-10-23) |
| D-071 | CC-BY-4.0 is an allowed licence (caniuse-lite) | Accepted (2026-10-23) |
| D-072 | Design tokens: generated CSS, a Tailwind v4 theme file and colour lint | Accepted (2026-10-23) |
| D-073 | The validator is pure: shape-based walk, configuration passed in | Accepted (2026-10-23) |
| D-074 | Publishing: server re-validation, acknowledgements and concurrency | Accepted (2026-10-23) |
| D-075 | Notice dismissals are stored per user | Accepted (2026-10-23) |
| D-076 | The web app's own typed translations | Accepted (2026-10-23) |
| D-077 | API schemas in `packages/api-contract` and an OpenAPI document | Accepted (2026-10-23) |
| D-078 | Real H5P libraries from GitHub at pinned commits | Accepted (2026-10-23) |
| D-079 | What S4 verifies automatically and what HVL records by hand | Accepted (2026-10-23) |
| D-080 | H5P markup barriers: repaired in the page where we can, registered where we cannot | Accepted (2026-10-24) |
| D-081 | One Node.js system with Lumi's H5P server half; a PHP server half considered and not chosen | Accepted (2026-10-24) |
| D-082 | The studio's content pipeline: files in `content/`, loaded and checked at start-up | Accepted (2026-10-28), ALU to confirm the texts (Q17) |
| D-083 | `SPEC-DEVIATION` PED-002: the guide is CommonMark Markdown, not MDX | Accepted (2026-10-28) |
| D-084 | `SPEC-DEVIATION` spec 04 §4: pattern skeletons live in `content/`, with text tokens and pinned versions | Accepted (2026-10-28) |
| D-085 | Creating an activity from a pattern is one server request | Accepted (2026-10-28) |
| D-086 | Guidance placeholders are marked `⟦…⟧`, and V-PLACEHOLDER is an error that can be acknowledged | Accepted (2026-10-28) |
| D-087 | Learning-design metadata: learner purpose, pattern, course code and access | Accepted (2026-10-28) |
| D-088 | The alignment planner: one course, outcomes × phases, two gap rules | Accepted (2026-10-28) |
| D-089 | Studio access, routes and tabs | Accepted (2026-10-28) |
| D-090 | Finding co-authors: HVL staff only, rate-limited, audited | Accepted (2026-10-28) |
| D-091 | The content bank: opt-in, published, shared with HVL, for HVL authors | Accepted (2026-10-28), consent text to ALU and HVL legal (Q17) |
| D-092 | Duplicating an activity | Accepted (2026-10-28) |
| D-093 | Safe editing: a structure signature, a confirmation, and saving as a copy | Accepted (2026-10-28) |
| D-094 | Rendering the pedagogisk mappe | Accepted (2026-10-28), ALU to confirm limits and criteria (Q17) |
| D-095 | Minimum group size in exports | Accepted (2026-10-28) |
| D-096 | The portfolio PDF is rendered by Chromium on the server | Accepted (2026-10-28) |
| D-097 | New dependencies in S5 | Accepted (2026-10-28) |
| D-098 | The Canvas side of the studio moves to S6 | Accepted (2026-10-28) |
| D-099 | The API contract gets binary responses and `DELETE` | Accepted (2026-10-28) |
| D-100 | The S5 gate, and the ALU and pilot review left open (Q17) | Accepted (2026-10-28) |
| D-101 | Session 6: order, specs to load, insight in tabs, and what passes to the bachelor students | Accepted (2026-10-30) |
| D-102 | `SPEC-DEVIATION` LTI-010: the xAPI bridge is plain JavaScript in the player document, for learners only | Accepted (2026-10-30) |
| D-103 | Course contexts are stored with their platform: `<platformId>:<contextId>` | Accepted (2026-10-30) |
| D-104 | `SPEC-DEVIATION` LTI-012: our own minimal AGS client in a durable worker, not ltijs's `submitScore` | Accepted (2026-10-30) |
| D-105 | The formative line-item label is configurable, and scores are labelled formative wherever shown | Accepted (2026-10-30), HVL and ALU to answer Q8 |
| D-106 | `SPEC-DEVIATION` spec 05 §1: insight per context, fixed periods, suppression as `INS-006` writes it | Accepted (2026-10-30), residuals to the DPO (Q6) |
| D-107 | `SPEC-DEVIATION` DATA-003: the yearly purge runs on 31 August and deletes by a stored academic year | Accepted (2026-10-30) |
| D-108 | Data-subject requests: a server CLI that HVL operations run | Accepted (2026-10-30) |
| D-109 | Database roles, encrypted-connection checks in production, and a request log without personal data | Accepted (2026-10-30); amended by D-157 (2026-11-29): the app role may run one function that deletes audit rows older than 2 years |
| D-110 | Deployment and operations design: runtime, image, compose, content types, files origin, ClamAV | Accepted (2026-10-30), built in S6 step 6 (amendments of 2026-11-05 and 2026-11-06), HVL's runtime and DNS open (Q5), build egress to the owner (Q21) |
| D-111 | An HVL language overlay in a library-storage wrapper; `H5P-010`'s guidance through it | Accepted (2026-10-30), texts to HVL's language advisers and ALU (Q2, Q17) |
| D-112 | Upstream reports drafted for the owner to file; Lumi stays at 10.0.4 | Accepted (2026-10-30) |
| D-113 | The S6 gate in full, run in parts; CI raised to S5; per-ID runs that select tests; a licence guard | Accepted (2026-10-30) |
| D-114 | New development dependencies in S6 | Accepted (2026-10-30) |
| D-115 | xAPI capture, statement identity, attempts and gradable results (probe P1) | Accepted (2026-10-30), ALU and the owner to answer Q18–Q20 |
| D-116 | An IT assurance pack for HVL IT and an SBOM generator, outside the specs; a request in three stages | Accepted (2026-11-05), drafts for HVL IT to correct, a system owner and maintainer to name (Q31) |

---

### D-001 · Node.js 24 LTS instead of 22
- **Context:** The plan specifies Node 22 LTS. `ltijs@7.0.7`, the current maintained release,
  declares `"engines": { "node": ">=24" }`. Node 24 is an LTS line supported until April 2028.
- **Decision:** Target Node.js 24 LTS (`.nvmrc`, Docker `node:24-*` images, `engines` field).
- **Consequences:** Development containers that ship Node 22 must install Node 24. Revisit once
  Node 26 becomes LTS.
- **Re-check:** `npm view ltijs@7 engines`.

### D-002 · Pin `@lumieducation/h5p-server@10.0.4` and `h5p-express@10.0.5`
- **Context:** The plan says "lock to version 10.1.0 or newer". No such version exists. The latest
  `h5p-server` is 10.0.4 (2025-03-08) and the latest `h5p-express` is 10.0.5.
- **Decision:** Pin the exact versions (`SEC-007`). Watch the upstream repository for a release that
  fixes CVE-2025-7062 (see D-003).
- **Re-check:** `npm view @lumieducation/h5p-server versions`.

### D-003 · Own SVG sanitising and defensive file serving
- **Context:** CVE-2025-7062 (stored XSS through uploaded files) affects h5p-server versions up to and
  including 10.0.4. 10.0.4 removed `svg` from the default allowlist, but it still identifies files
  by extension only. No fixed version is published. (CVE-2025-47828, which the plan also cites, is a
  different bug, fixed in 9.3.3.)
- **Decision:** Defence in depth: `@lumieducation/h5p-svg-sanitizer` plus our own extra rules
  (`SEC-001`), magic-byte sniffing (`SEC-002`), a separate file origin with `CSP: sandbox` (`SEC-004`),
  and a narrowed allowlist.
- **Consequences:** Slightly slower uploads. SVG stays usable for diagrams.
- **Re-check:** OSV and NVD entries for CVE-2025-7062; the h5p-server CHANGELOG.
- **Amendment (2026-11-28, D-155):** SVG is no longer accepted, so the consequence "SVG stays usable for
  diagrams" ends and Lumi's SVG sanitiser with our extra rules is not used any more. The other layers stand:
  the narrowed allowlist (now without `svg`), the content check, the separate files origin and the headers.

### D-004 · Library installation is a `GeneralPermission`
- **Context:** The plan restricts `ContentPermission.InstallRecommended`. In h5p-server 10.0.4 the
  enum is `GeneralPermission` (`CreateRestricted`, `InstallRecommended`, `UpdateAndInstallLibraries`).
- **Decision:** Use `GeneralPermission.*`, admin-only (`H5P-006`).
- **Re-check:** `build/src/types.d.ts` in the installed package.

### D-005 · ltijs 7 with a PostgreSQL `DatabaseManager`
- **Context:** The plan describes the ltijs 5 API (`lti.setup(…, { ltiaas: true })`) with
  `ltijs-postgresql`. ltijs 7 is a TypeScript rewrite: `Provider`, `LaunchContext`, a cookie-less ltik
  (24 h), and a pluggable 14-method `DatabaseManager` that ships with MongoDB only.
  `ltijs-postgresql` and `ltijs-sequelize` were last published in 2022 and target v5.
- **Alternatives:** (a) ltijs 5 with sequelize: legacy and unmaintained. (b) Add MongoDB just for
  LTI: a second database to run and back up. (c) Implement `DatabaseManager` on Prisma/PostgreSQL:
  about 14 small methods.
- **Decision:** (c), as `PrismaLtiDatabaseManager` (`LTI-002`). Keep ltijs behind our own
  `LtiProviderFactory` so a future library change stays local.
- **Re-check:** `npm view ltijs@7 dependencies`; `services/database-manager/database-manager.types.d.ts`.

### D-006 · Branching Scenario replaces Drag and Drop in the ten types
- **Context:** `H5P.DragQuestion` is popular, but free 2-D dragging is a well-known barrier for
  keyboard, switch and screen-reader users (WCAG 2.1.1, 2.5.7). Case-based judgement is central to
  HVL's professional programmes.
- **Decision:** Exclude DragQuestion from authoring, including as sub-content; include
  `H5P.BranchingScenario` (`H5P-002`).

### D-007 · Two-tone focus ring instead of an orange outline
- **Context:** The plan pairs coastal teal with a `#FF9E1B` focus outline. Measured contrast against
  white is 2.07 : 1, which fails WCAG 1.4.11 (needs 3 : 1). The plan also overstated two feedback
  contrast ratios (7.21 : 1 and 7.08 : 1 measured; both still pass).
- **Decision:** `outline: 3px solid` HVL Mørk blå 2 (`#004357`, 10.82 : 1 on white; originally `#003D4C`,
  changed by D-017) with a 2 px white inner ring, which works on light and dark surfaces (`UD-004`).
  Contrast is tested in CI from the tokens (`UD-001`). `#FF9E1B` is not an HVL colour; HVL's orange is
  Oransje `#EB6851`. It clears 3 : 1 on white only narrowly (3.17 : 1), so it stays decorative.

### D-008 · Formative use only
H5P scores in the browser, so scores can be forged. AGS scores are labelled formative and the UI
says so (`LTI-013`, `PROD-011`). Exams stay in Wiseflow.

### D-009 · Nynorsk first, with Bokmål and English fallback
HVL's main administrative language is Nynorsk. i18next uses `nn → nb → en` for both UI and H5P
strings (`H5P-008`, `PROD-012`).

### D-010 · Teachers see aggregates only, with *k* = 5
- **Context:** Insight helps teaching decisions. Individual grades already exist in Canvas through AGS.
- **Decision:** No per-learner insight endpoint. Suppress groups smaller than *k* = 5, with
  complementary suppression (`INS-006`).
- **Consequences:** Very small classes see little insight. This is an accepted privacy trade-off,
  and *k* can be lowered to 3 by configuration.

### D-011 · Learners are HMAC pseudonyms with yearly key rotation
`learnerKey = HMAC(secret[academicYear], source)`. Destroying the secret at the yearly purge makes
the remaining aggregates unlinkable (`DATA-002`, `DATA-003`). Resume state does not carry across the
1 August boundary. This is acceptable because the summer break falls there.

### D-012 · One public origin, plus a separate origin for uploaded files
A reverse proxy serves Next.js and Express on one origin, which removes CORS and keeps the portal
cookie first-party. User-uploaded files come from a cookie-less second origin, which limits the
damage any file-borne script can do (`SEC-004`).

### D-013 · Validator errors can be acknowledged rather than hard-blocking
Teachers sometimes publish while captions are still being produced (for example in Panopto). A
hard block would push them to tools with no checks at all. An acknowledgement with a reason is
stored, re-raised after 14 days, and visible in insight and the portfolio export (`PROD-003`, `UD-022`).

### D-014 · English in code, Norwegian domain terms preserved
English makes the code reviewable by international evaluators and the open-source community.
Domain terms such as `forarbeid` or `laeringsutbytte` keep their Norwegian form so teachers and ALU
recognise them. They are explained in [GLOSSARY.md](GLOSSARY.md) (`DOC-009`).

### D-015 · Licence GPL-3.0-or-later
- **Context:** `@lumieducation/h5p-server` is GPL-3.0-or-later, so a server that combines with it must be
  GPL-compatible. The other main dependencies are compatible: ltijs (Apache-2.0), marked (MIT), H5P
  content types (MIT).
- **Decision:** The whole repository is licensed **GPL-3.0-or-later**. The repository owner asked
  Claude to confirm the choice on 2026-10-16. `LICENSE` holds the unmodified GPL v3 text. Its SHA-256,
  `3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986`, is the hash of the FSF's
  `gpl-3.0.txt`, and it was cross-checked against the copy shipped in `@lumieducation/h5p-server`.
- **Consequences:** Anyone who distributes a modified version must release its source under the same
  licence. Network use alone does not trigger that. The HVL name and logo are trademarks of Høgskulen på
  Vestlandet and are **not** licensed by the GPL. Logo files must not be committed without HVL's permission.
  Third-party files keep their own licences, for example `tools/spec-site/vendor/marked.LICENSE.md`.
- **Re-check:** `sha256sum LICENSE`.

### D-016 · Specs beyond the plan's four, plus requirement IDs and traceability
The plan defines four module specs. This repository adds spec 00 (product, users, pedagogy), spec 05
(insight and privacy), the [Documentation Standard](DOCUMENTATION-STANDARD.md) and
[Evaluator Guide](EVALUATOR-GUIDE.md). Requirement IDs connect spec, code and tests, and
`tools/spec-trace/specTrace.mjs` enforces them. The plan's session structure and its progressive
loading of one spec per session are kept.

### D-017 · Brand tokens follow HVL's design manual
- **Context:** The plan's colours (`#003D4C`, `#005F6B`, `#007681`, `#FF9E1B`, "deep fjord teal", "coastal
  teal") appear in no HVL source. HVL's *Visuell identitet / Profilmanual* (v2.0, February 2017, p. 16)
  defines the logo colours Mørk blå 2 `#004357` (PMS 3035 U) and Sjøgrønn `#00AFBA` (PMS 7710 U), plus
  signal, support and additional colours. The values were read through search extracts of the manual and
  agree with independent transcriptions and with two public copies of the logo
  ([docs/reference/hvl-visual-identity.md](reference/hvl-visual-identity.md)).
- **Decision:** Spec 03 §2 uses Mørk blå 2 for headings, links, primary buttons and the focus ring
  (10.82 : 1 on white), Mørk blå 1 `#008AAF` for non-text UI only (4.00 : 1), Sjøgrønn and Oransje for
  decoration only, Blågrå lys `#C9D5DA` for bands, Mørk rød `#6D2439` for incorrect-answer text.
  Body text stays a neutral near-black `#111111`, because the HVL palette has no text black and its
  greys fail 4.5 : 1. Neutral tokens are labelled as such.
- **Consequences:** CLAUDE.md, `UD-004` and D-007 now name `#004357`. HVL (profil@hvl.no) must confirm the
  values, the four hex/RGB mismatches noted in the reference file, and whether derived shades are allowed.
- **Re-check:** `python3 -I docs/reference/tools/contrast.py`.
- **Amended (D-199, 2026-12-03):** the signal colours Lys blå, Gul, Grønn, Oransje and Sjøgrønn are also fills
  behind near-black text (tags, tile heads), always beside the name they mark; on light surfaces they stay
  decoration otherwise.

### D-018 · Typefaces: Arial and Georgia
- **Context:** The plan specified Inter, Arial and Calibri. HVL's manual names NB Akademie Std (titles,
  captions) and Lyon Text (body) as profile fonts, with **Arial** and **Georgia** as the office
  substitutes. Both profile fonts are commercial; no source shows that HVL holds web-font licences.
- **Decision:** Headings, UI controls and captions use Arial; long-form body text uses Georgia (`UD-002`).
  The licensed profile fonts may be self-hosted in front of these stacks once HVL confirms web licences.
  Inter and Calibri are dropped.
- **Consequences:** No third-party font requests are needed (`DATA-011`).
- **Amended (D-183, 2026-12-01):** the large page headings (`h1`) use Georgia through the token `font.display`;
  every other heading, control and caption keeps Arial, until HVL's profile office and ALU answer (Q35).

### D-019 · Phases are course-organisation vocabulary at the model's *mikronivå*
- **Context:** Spec 04 assumed that *Modellen for læringsdesign ved HVL* defines phases. HVL's annual
  report 2024 (p. 23) confirms the model exists. Its only public description (Møgelvang & Isaksen 2025,
  MNT-konferansen) presents an alignment model built on *kontekst*, *kunnskap* and *samskaping*, applied
  across levels from the *læringsøkt* (mikronivå) to the institution, using *baklengs planlegging*. HVL's
  course pages use *forarbeid*, *mellomarbeid* and *etterarbeid* (and *før- og etterarbeid*) for work
  around a *samling*. No HVL page uses *underveis* as a phase name, and it is easily confused with
  *undervegsvurdering* (formative assessment).
  ([docs/reference/hvl-laeringsdesign-model.md](reference/hvl-laeringsdesign-model.md))
- **Decision:** Keep the stable keys `forarbeid`, `underveis`, `etterarbeid`. Label them *Forarbeid*,
  *Mellomarbeid* and *Etterarbeid* (en: *Pre-work*, *Intermediate work*, *Post-work*). Present them as the
  structure of a *læringsøkt* around a *samling*, not as the phases of HVL's model. The studio introduces
  the model itself (kontekst, kunnskap, samskaping; backward planning) and links to its public description.
- **Consequences:** Spec 04 §1, the glossary and the proposed `phases.yaml` change. ALU must confirm the
  labels against the model document.

### D-020 · Portfolio export follows HVL's merit portfolio, as content
- **Context:** The plan cited criteria "1.1–3.2". HVL's 2025 merit call has three main criteria and eleven
  sub-criteria (1.1–1.4, 2.1–2.4, 3.1–3.3), revised for each call. The merit portfolio has three parts:
  Del 1 *samanhengande framstilling* (up to 7 500 words, references excluded), Del 2 *pedagogisk CV*, and
  Del 3 up to 11 attachments including the manager's letter.
  ([docs/reference/hvl-pedagogisk-mappe-criteria.md](reference/hvl-pedagogisk-mappe-criteria.md))
- **Decision:** `MAPPE-002` follows the three-part structure with a criterion table as a reader's guide.
  Criteria texts, the word limit and the attachment limit live in content files keyed by criteria set
  (`hvl-merittering-2025`), so the 2027 call needs only a content change. A promotion (*opprykk*) mode
  waits for ALU to confirm its headings.

### D-021 · The Feide ID token is kept in the server-side session for logout only
- **Context:** Feide's RP-initiated logout requires both `post_logout_redirect_uri` and `id_token_hint`.
  The ID token contains the user's name and e-mail when those attribute groups are released.
- **Decision:** Keep the raw ID token only in the Redis session (encrypted at rest, deleted at logout or
  expiry). Never write it to PostgreSQL or logs. Learner name and e-mail are dropped before anything is
  persisted (`AUTH-003`, `AUTH-004`).

### D-022 · H5P editor 1.28 client files come from a pinned, reviewed commit
- **Context:** `H5P-001` asked for core and editor files from a released, versioned 1.28 package. Core has
  the release tag `1.28.0`. The editor (`h5p-editor-php-library`) has **no** 1.28 release tag: its newest
  semver tag is `1.25`, and 1.28-era code exists only on platform branches and untagged commits. Lumi's own
  `master` pins editor commit `ab2daa18bd61b19e7f8729e22eec88f3b637a868`
  ([seed-package status](reference/h5p-core-1.28-seed-packages/README.md) §5).
- **Decision:** Pin core to tag `1.28.0`. Pin the editor to one reviewed commit (start from Lumi's pin),
  record its per-file SHA-256 in `docs/reference/`, and review the diff before any change. Never track a
  moving branch.
- **Consequences:** `H5P-001` and the CLAUDE.md invariant ("never unreleased H5P git branches") now mean
  "never a moving branch; a pinned commit only where no release exists, with this entry". Revisit when
  H5P tags an editor 1.28 release.

### D-023 · Integration tests use docker compose or CI service containers, not Testcontainers
- **Context:** `H5P-004` names Testcontainers for its integration tests. Testcontainers starts containers
  from inside the test process and needs a Docker socket there. CI runners and many development containers
  (including the one Session 1 was built in, where Docker Hub also rate-limited pulls) do not offer that
  reliably, while GitHub Actions service containers and `docker compose` do.
- **Decision:** Integration tests read `DATABASE_URL`, `REDIS_URL` and `S3_*` from the environment. Locally,
  `docker compose up -d` provides PostgreSQL 16, Redis 7 and an S3-compatible store; CI uses service
  containers with the same images. Tests that need a service are named `*.int.test.ts` and skip with a
  clear message when the service is not configured, so `npm test` still runs the unit tests anywhere.
- **S3 emulator:** the moto server (`motoserver/moto`, pinned tag) emulates the S3 API in one container
  that needs no start command. GitHub Actions service containers cannot pass a command, which MinIO needs
  (`server /data`), so moto is used both locally and in CI. Production uses any S3-compatible store in the EEA.
- **Consequences:** `H5P-004` and the evaluator guide say "integration tests against PostgreSQL, Redis and
  S3" instead of naming Testcontainers; CLAUDE.md names the emulator instead of MinIO. CI must never skip
  them: `test/support/services.ts` throws when `CI=true` and a service variable is missing.

### D-024 · TypeScript pinned to 6.0.3
- **Context:** TypeScript 7.0 (the native compiler) is the newest release, but `typescript-eslint` 8.72,
  the newest release of the linter we need for typed rules, supports TypeScript `<6.1` only.
- **Decision:** Pin `typescript` 6.0.3. Revisit when `typescript-eslint` supports 7.x.
- **Re-check:** `npm view typescript-eslint@latest peerDependencies`.

### D-025 · Own S3 adapters on AWS SDK v3 instead of `h5p-mongos3`
- **Context:** Lumi's `@lumieducation/h5p-mongos3` stores content metadata in MongoDB and uses AWS SDK v2,
  which reached end of support in September 2025. Our metadata lives in PostgreSQL (`H5P-004`).
- **Decision:** `PrismaContentStorage` keeps metadata and parameters in PostgreSQL and delegates file I/O
  to `S3ContentFileStore`; `S3TemporaryFileStorage` handles temporary files. Both use
  `@aws-sdk/client-s3` v3 and work with any S3-compatible store (MinIO, Ceph, Sikt's object storage).
- **Consequences:** We own these adapters and their tests. Lumi's `h5p-mongos3` source is a reference for
  edge cases (key sanitising, range reads), not a dependency.

### D-026 · Library storage on a shared volume until deployment needs S3
- **Context:** `H5P-004` allows S3- or file-system-backed library storage. Libraries change only when an
  admin installs or updates a content type and are read on every page view. Lumi's `CachedLibraryStorage`
  caches their metadata in each node's memory; its own default lifetime is 24 hours.
- **Decision:** S1 uses Lumi's `FileLibraryStorage` on a volume shared by all server instances, wrapped
  in `CachedLibraryStorage` with a per-node in-memory cache of 300 s (`LIBRARY_CACHE_TTL_SECONDS`). An S3
  `ILibraryStorage` is added in S6 only if the target platform has no shared volume.
- **Consequences:** Deployment (S6, `NFR-007`) must mount one volume for `H5P_LIBRARY_DIR` on every node.
  After a library install or update (including a security update, `H5P-011`), other nodes can serve the
  old library metadata for up to 5 minutes. If S6 needs instant propagation, use a Redis-backed cache store
  or a cross-node invalidation message.

### D-027 · H5P core and editor files are fetched and verified, not committed
- **Context:** The server needs H5P's client files (core tag `1.28.0`, editor commit per D-022). Committing
  these 281 third-party files (67 core, 214 editor) would bury our own code in reviews and diffs.
- **Decision:** `tools/h5p-core/fetchCoreClients.sh` fetches them into `apps/server/h5p/` (git-ignored).
  The script checks that each tag or commit resolves to the expected commit hash, then checks every file
  against a committed per-file SHA-256 list (`h5p-php-library-1.28.0.files.sha256`,
  `h5p-editor-php-library-ab2daa18.files.sha256`); a changed, missing or extra file stops it. CI runs the
  script before the tests. The server refuses to start when the core API
  version in the fetched files is not 1.28 (`H5P-001`).
- **Consequences:** A fresh clone needs one `npm run h5p:fetch-core`. doc-lint and spec-trace skip
  `apps/server/h5p/`.

### D-028 · The H5P user-data adapter moves to S2 with `H5P-005`
- **Context:** `H5P-004` (S1) lists `IContentUserDataStorage`, but the adapter's key and behaviour are
  defined by `H5P-005` (S2), which needs the LTI context and the learner pseudonym in a request.
- **Decision:** Build and test `PrismaContentUserDataStorage` in S2 together with `H5P-005`. S1 creates its
  database table, so the schema is complete.
- **Consequences:** The S1 integration test of `H5P-004` covers the other five adapters.

### D-029 · Own licence and audit checks instead of `license-checker` and plain `npm audit`
- **Context:** `NFR-005` suggests `license-checker`; it is unmaintained and pulls in its own dependency
  tree. `SEC-007` allows reviewed, expiring exceptions to `npm audit`, which plain `npm audit` cannot express.
- **Decision:** `tools/dependency-check/checkLicences.mjs` reads production packages with
  `npm query ':not(.dev)'` (since S4 `npm query '*'` filtered on the `dev` flag, D-071) and checks their SPDX expressions against a GPL-3.0-compatible allow-list.
  `checkAudit.mjs` runs `npm audit --omit=dev --json` and fails on any high or critical advisory that has
  no unexpired entry in `audit-exceptions.json` pointing to a decision here.
- **Consequences:** No extra dependencies. Packages with legacy licence metadata are listed by name and
  version after a person has read their licence file.

- **Amendment (2026-11-26, D-145):** two more checks stand beside these: `checkLockfile.mjs` (where each package
  of the lock file comes from, its checksum, and the install scripts against the reviewed list) and
  `checkWorkflows.mjs` (the workflows' actions, images and token). The audit check also runs once a day on the
  default branch, and it reads an exception's date as a date.

### D-030 · Accepted advisory: `image-size` parser loops (until 2027-01-31)
- **Context:** `@lumieducation/h5p-server` 10.0.4 depends on `image-size@^1.0.2`. Advisories
  GHSA-5p2g-fcmc-qvqq (JXL and HEIF) and GHSA-w3rx-r6r6-pgpr (ICNS) affect every version up to 2.0.2; no
  1.x release is fixed. Version 2 changes the API that `H5PEditor.saveContentFile` calls (it passes a file
  path), so an override would break image uploads. A third advisory (`underscore` ≤ 1.13.7, via `jsonpath`)
  is fixed by an npm `overrides` entry pinning `underscore` 1.13.8, a patch release.
- **Decision:** Accept both `image-size` advisories until **2027-01-31**. The loop is reachable only through
  an authenticated author's file upload. In S2, `SEC-002` content sniffing rejects any file whose magic
  bytes are not on the allowlist (JXL, HEIF and ICNS are not) before H5P calls `image-size`.
- **Consequences:** `audit-exceptions.json` lists both advisories with this decision and the expiry date.
  Review again at expiry, or earlier if h5p-server releases a version with `image-size` ≥ 2.0.3.

- **Amendment (2026-11-26, D-145):** an exception needs every field, a real calendar date at most 120 days ahead,
  and covers its advisory only for the package it names. The two entries here pass as they are; a renewal on
  2027-01-31 can run to 2027-05-31 at most.
- **Amendment (2026-11-27, D-148):** both advisories were read again and the exceptions renewed. They now expire
  on **2027-03-27**, the latest date the 120-day rule allows from the day of the review.

### D-031 · Session 1 items that finish in Session 2
- **Context:** Some Session 1 work depends on things that only exist in Session 2, or on a network this
  build environment does not have. The Session 1 review (2026-10-22) found these were not recorded as a decision.
- **Decision:** These move to S2 and are listed in its `PROGRESS.md` checklist:
  1. Spike steps 3–6 (spec 01 §7): site registration and seeding against hub-api.h5p.org, rendering
     `H5P.MultiChoice`, the Daylight theme with the F3 CSS, and the R-01 choice between 1.28 and the 1.27
     fallback. This environment's proxy blocks hub-api.h5p.org (Q7).
  2. Wiring workaround F1: `getLocalIdOverride: () => localIdFor(<site UUID>)` is an `H5PEditor` option, so
     it is set in `H5pEditorFactory`. S1 provides and tests `localIdFor`.
  3. Injecting the F3 theme CSS through the player and editor customisation hooks (needs the S2 routes).
  4. `SEC-005`'s "temporary directory with a quota": the S2 package import route runs `inspectZip` before
     Lumi's `PackageImporter`. The quota is `maxTotalSize`, checked from the central directory; yauzl checks
     the real sizes while extracting into a fresh `os.tmpdir()` folder that is removed afterwards. S1 provides
     the guard, the limits and the size-limited S3 uploads.
  5. TypeDoc API pages for `DOC-002`, added with the HTTP API.
- **Consequences:** `SEC-005` and `H5P-001` have tests in S1 for what exists; their S2 parts get their own
  `[ID]` tests in S2.

### D-032 · `h5p-express` installed in S1; its Express 4 is overridden to 4.22.3
- **Context:** Spike step 1 installs `@lumieducation/h5p-express@10.0.5`. It depends on `express` 4.21.2
  exactly, whose dependencies have advisories: `path-to-regexp` < 0.1.13 (GHSA-37ch-88jc-xwx2, high), plus
  moderate ones in `qs` and `body-parser`. Express 4.22.3 (2026-09-14) uses the fixed versions.
- **Decision:** A scoped npm override (`"@lumieducation/h5p-express": { "express": "4.22.3" }` in the root
  `package.json`) replaces Express only inside h5p-express. Our own server (S2) uses Express 5 as its own
  dependency, which the override does not touch. `check:pins` checks nested override values too.
- **Consequences:** S2 must test the h5p-express routers on Express 4.22.3. Remove the override when Lumi
  releases an h5p-express with a fixed Express.
- **Superseded by D-035 (2026-10-22):** S2 does not use h5p-express, so the override and Express 4 are removed.

### D-033 · Only running it()/test() titles prove a requirement
- **Context:** `DOC-004` said "the `describe` or `it` title starts with the ID". The Session 1 review found
  that spec-trace counted an `[ID]` anywhere in a test file, including comments, strings, `describe` titles
  of groups whose tests name other IDs, and skipped tests. Such a mention proves nothing.
- **Decision:** A requirement counts as tested only when its ID opens the title of an `it()` or `test()`
  call that runs. Calls in comments, strings and regex literals are ignored; `skip`, `todo`, `skipIf`,
  `fails` and the `x` prefix, on the test or on an enclosing `describe`, mean it does not run.
  `describe` titles may still carry IDs for readers. `tools/spec-trace/testTitles.mjs` holds the rule;
  spec-trace and doc-lint's `DOC-006` check both use it. `DOC-004` in the Documentation Standard says so.
- **Consequences:** Conditional groups such as `describeWithServices` count, because CI always runs them
  (it fails when services are missing). A title built at run time (not a string literal) is not counted.

### D-034 · The yearly purge also deletes learner `User` rows
- **Context:** `DATA-003` lists `XapiStatement`, `H5PUserData`, `GradeSyncJob` and learner `Identity`
  rows. In the schema the cascade runs from `User` to `Identity`, not back, so a purge that follows the
  list leaves each learner's `User` row (`id`, `kind`, `createdAt`) behind. The data inventory already
  gave those rows the yearly purge as retention.
- **Decision:** `DATA-003` also deletes learner `User` rows that have no `Identity` left after the purge.
  The inventory labels a learner's `userId` references (`Identity.userId`, `AuthAuditEvent.actorUserId`)
  "Pseudonymous (stable key)", because `Identity.subjectHash` links that ID to the person until the purge.
- **Consequences:** The S6 purge test checks that no learner `User` row without an `Identity` survives.
  Staff `User` rows are unaffected.

### D-035 · Own Express 5 routes over `H5PAjaxEndpoint`; `h5p-express` removed
- **Context:** S2 needs the H5P HTTP endpoints. `@lumieducation/h5p-express` 10.0.5 builds Express 4 routers.
  Mounted in our Express 5 app they route correctly, but: the Express 4 layer ignores returned promises, so an
  error after a stream has started is an unhandled rejection that ends a Node 24 process; its error handler
  returns internal error messages; 206 responses get the file name as `Content-Type`; content files get no
  `nosniff`, CSP or `Content-Disposition`; the library-administration and content-type-cache routers have no
  authorisation; `?asUserId=` and `contextId` come straight from the query string; and the download route
  never reaches our permission system (Lumi builds its `PackageExporter` without one).
- **Decision:** `apps/server/src/http/` implements the routes in Express 5 on top of h5p-server's exported
  `H5PAjaxEndpoint` and `H5PEditor`/`H5PPlayer`. `@lumieducation/h5p-express` and the root override for its
  Express 4 are removed (D-032 superseded). ESLint forbids importing it. D-002's pin of h5p-express no longer
  applies; the h5p-server pin stays.
- **Consequences:** We own about ten small route handlers and their tests. The `D-032` checklist item "test
  the h5p-express routers on Express 4.22.3" is closed by removal. CLAUDE.md §1/§2 say so.

### D-036 · The H5P actor has an account view and a state view
- **Context:** Lumi passes one `IUser` everywhere and uses `user.id` both as the content owner and as the key
  of learner state. `DATA-002` requires learner state to be keyed by the pseudonym (`learnerKey`), never by an
  internal or raw ID, while ownership needs the account ID.
- **Decision:** `HvlH5pActor` (`src/h5p/HvlH5pUser.ts`) carries the account ID, role, learnerKey, context and
  visibility facts. Two `IUser` views wrap it: the **account** view (`id` = `User.id`) for content and
  temporary files, and the **state** view (`id` = learnerKey) for user data and the player. The permission
  system reads the actor's explicit fields, never `user.id`, so the wrong view fails closed. `contextId` comes
  from the authenticated request; `?asUserId` is refused with 400. An undefined or unknown user is always
  denied; files an author removes are deleted by our code as that author. The H5P-006 boot check:
  `createH5pRuntime` runs `assertPermissionSystem` on the editor and player the factories build (every Lumi
  component must hold `HvlPermissionSystem`), plus an ESLint ban on `LaissezFairePermissionSystem`.
- **Consequences:** S3 maps its `Principal` to `HvlH5pActor`. Own state also requires View on the content.

### D-037 · H5P "finished" data is off; the state save interval is fixed at 5 s
- **Context:** Lumi stores a separate "finished" record (score, times) per learner. Spec 05 has no such entity;
  scores reach the LMS through xAPI → AGS in S6. `H5P-005` asks for the default 5 s save interval, and S1
  allowed both settings to be loaded from storage.
- **Decision:** `setFinishedEnabled` is `false` and `contentUserStateSaveInterval` is `5000`, set in code after
  loading. There is no `/finishedData` route; the storage's finished-data methods store nothing.
- **Consequences:** Less learner data (data minimisation). S6 reads scores from xAPI statements.

### D-038 · How learner state is stored, deleted and invalidated
- **Context:** H5P sends state as a JSON string and deletes it by posting `data=0`. Lumi deletes invalidated
  state *before* checking the Edit permission on save (`H5PEditor.js:527-528`), so any signed-in user could
  wipe learners' state, and Lumi sorts state by `Number(subContentId)`, which is `NaN` for UUIDs.
- **Decision:** The state string is stored as a JSON string value in `H5PUserData.data` (no migration);
  `data=0` deletes the row; invalidated rows are deleted only after a save that passed the permission check;
  the storage returns the main state (`subContentId` `'0'`) first.
- **Consequences:** `PROD-013` (S5) adds the author's confirmation before invalidating.

### D-039 · Our own sub-content policy on save (list items, DragQuestion, titles)
- **Context:** Lumi's sanitising on save does not reach every part of an activity's parameters, a library the field
  does not offer can pass in some positions, and H5P core's own dialogs show some stored values without escaping. The
  exact places are in the private record and in the report to the maintainers (D-112's amendment of 2026-11-13); they
  return to this entry once the maintainers have published a fix or agreed.
- **Decision:** On save, our `SubContentPolicy` walks the params with the (altered) semantics, refuses with 403 any
  sub-library that the field does not offer and `H5P.DragQuestion` anywhere, sanitises text wherever the walk finds it
  with Lumi's own text rules, and sanitises the titles in main and sub-content metadata. Tests pin the upstream
  behaviour so we notice when it changes. The S2 review and three verification passes after it (the last with a sink
  audit of h5p.js and Chromium fuzzing with more than 60 variants) widened this: the policy refuses any library
  reference the semantics walk did not reach (`semantics/libraryReferences.ts`); `semantics/rightsOfUse.ts` reduces
  metadata and copyright objects anywhere in the parameters to plain text (sanitize-html with no tags, pinned as a
  direct dependency at the version Lumi uses), keeps `source` only as a plain http(s) URL, drops a field that becomes
  empty, and refuses or cleans media paths and alternative texts that are not plain values (400). Inputs that Lumi or
  PostgreSQL turned into a 500 are refused as the request's fault (400): text with U+0000 or a lone surrogate
  (`storage/storableText.ts`, also for learner state), nesting deeper than 256 levels before Lumi's recursive walks
  see it (`semantics/nestingDepth.ts`, also for an imported content.json), and values whose JSON type the field does
  not allow (`paramsWalker.ts`: text, list, group, library, file, image, video and audio fields); a sub-content
  `library` object without a usable `toString` is refused with 403 like any other.
- **Consequences:** The walker (`semantics/paramsWalker.ts`) is reused by the S4 validator. Cleaning data for a
  renderer that does not escape is a list of known sinks, not a guarantee: the real ten types render their own
  copyright data (`getCopyrights`), so their sinks must be reviewed when the Hub packages arrive (Q7), and the
  player page gets a script CSP without `'unsafe-inline'` in S4 (`DATA-011`), which stops injected handlers
  whatever their source.

### D-040 · Our own page templates with script-safe JSON
- **Context:** Lumi's default page templates are not safe for every stored value (the detail is in the private record,
  D-112's amendment of 2026-11-13), and `H5PIntegration.user` in them carries the user's ID.
- **Decision:** We render the player page ourselves and escape `<`, `>`, `&`, U+2028 and U+2029 in the embedded
  JSON. `H5PIntegration.user` is blank (no pseudonym or account ID in the page). The editor returns only its
  model until S4 adds its page with the same escaping; Lumi's templates are never used.
- **Consequences:** S4 adds the editor page and extends both with the theme; S6 adds the xAPI bridge.

### D-041 · Library change control: one audited install path, no Hub installs
- **Context:** `H5P-011` requires an audit event for every library change and no Hub installs on demand in
  production. Lumi has no install hook, and an empty content-type cache makes it call the Hub on every request.
- **Decision:** Libraries change only through (a) the seed command and (b) an admin's package import; both
  write a `LibraryAuditEvent` per new or patched library. Installing from the Hub is refused for everyone, in
  every environment. `LibraryAuditEvent.actorUserId` becomes nullable (the seed command has no user) and gains
  `source` (`seed` or `upload`). An empty content-type cache is stored as `[]`, so the server never calls the
  Hub while serving requests; `npm run hub:check` contacts it explicitly (spike step 3). The audit rows are
  written before Lumi installs anything (`libraries/auditBeforeInstall.ts`, which predicts Lumi's `new`/`patch`
  decision from the package), so a failed audit write installs nothing; changes beyond the prediction are
  recorded right after. The editor's Hub download and Content Hub calls are replaced at construction
  (`disconnectFromHub`).
- **Consequences:** New content types arrive through new seed packages, reviewed like code.

### D-042 · The seeder lives in `apps/server`; where the seed packages are kept
- **Context:** Spec 01 §2 places `seedLibraries.ts` in `tools/seed/`, but seeding needs the server's H5P
  configuration, library storage and Prisma (for the audit).
- **Decision:** The seeder is in `apps/server/src/h5p/libraries/` (`npm run seed:libraries`), and
  `tools/seed/` keeps the fetch script. Spec 01 §2 was amended to match, so no code carries a deviation tag. The ten packages are committed under
  `docs/reference/h5p-core-1.28-seed-packages/` when every file is under 50 MB and all together under 150 MB;
  otherwise they are published as a GitHub Release asset and only `SHA256SUMS` is committed (as D-027).
- **Consequences:** CI will seed from the committed (or release) packages and never fetches from the Hub. Until
  the packages can be fetched (Q7), CI has no seed step; the integration tests seed synthetic packages.

### D-043 · Multipart uploads keep their extension and are limited while streaming
- **Context:** Lumi requires a temporary file path when file sanitisers are registered, and its SVG sanitiser
  ignores any path that does not end in `.svg`; common upload middlewares write temporary files without an
  extension. Lumi also has no size limit on direct editor uploads, and it trusts the client's MIME type.
- **Decision:** `@fastify/busboy` parses uploads into a fresh `mkdtemp` folder; each file keeps its lower-cased
  extension, its MIME type comes from the extension, and the 50 MB limit is enforced while streaming (413).
- **Consequences:** The folder is removed after every request, successful or not.

- **Amendment (2026-11-25, D-143):** the text fields of an upload request are few and small: at most 4 fields of at
  most 64 KB each, a field name of at most 100 characters, at most 8 parts in all. A request past one of these is
  400 after its body was read, and no value is cut short and passed on (`http/multipartUpload.ts`).
- **Amendment (2026-11-28, D-155):** the extension is still kept, lower-cased, for the content check and the
  response headers. Lumi's SVG sanitiser, which read only paths that end in `.svg`, is no longer a reason: it
  is not used any more.

### D-044 · SVG sanitising rules and order
- **Context:** `SEC-001` asks to reject or strip DOCTYPE/ENTITY, scripts, event handlers, `foreignObject`,
  `javascript:`/`data:text/html` URLs and external references. Inkscape and Illustrator exports carry a public
  DOCTYPE, which is harmless without an internal subset.
- **Decision:** An internal DTD subset or any `<!ENTITY` is rejected. A plain DOCTYPE and `xml-stylesheet`
  instructions are stripped. `href`/`xlink:href` may only point to a `#fragment` or a raster
  `data:image/(png|jpeg|gif|webp)`. `script`, `foreignObject`, `use`, `set`, `on*` attributes and animations of
  `href` are removed (`<use>` can load an external document); `@import` and external `url()` are removed from styles. Order: our pre-check, Lumi's sanitiser,
  our stricter DOMPurify pass, and a final check that nothing forbidden is left. Benign SVGs must render
  identically in Chromium before and after (screenshot comparison).
- **Consequences:** SVG files larger than 5 MB are refused. DOMPurify parses with the HTML parser (its XML mode
  returns nothing for a file with an `<?xml?>` prolog); that parser keeps `xmlns` but its SVG profile removes
  `<use>`, so a drawing that relies on `<use>` loses those parts (pinned in `SvgSanitizer.test.ts`).
  Lumi's profile is SVG only (no filter elements), so filter primitives such as `feGaussianBlur` are lost too,
  and DOMPurify removes ids that name document properties (`title`, `blur`, …), which breaks `url(#…)`
  references to them; a test pins all three losses. Our pass writes its result with XMLSerializer, and the final
  check parses it again as XML, as a browser does, and fails closed. Lumi's sanitiser alone does not stop every
  payload in our bypass test set; the layers together stop all of them.
- **Amendment (2026-11-20, D-119):** the four steps are unchanged, but they now run in a worker thread with a time,
  a memory and a waiting limit, never on the server's main thread.
- **Superseded by D-155 (2026-11-28):** SVG is not accepted any more, so no SVG is cleaned. The rules, the order
  and the code that held them are removed.

### D-045 · Headers for user files; the separate files origin moves to S3/S6
- **Context:** `SEC-004` asks for `nosniff`, a sandbox CSP for SVG and documents, and `attachment` for
  non-media types, and for a separate files origin in production. Files on another origin need their own
  authorisation (signed URLs, part of S3's `HvlUrlGenerator`) and deployment (S6).
- **Decision:** Every content and temporary file is served with `X-Content-Type-Options: nosniff` and
  `Content-Security-Policy: sandbox; default-src 'none'; style-src 'unsafe-inline'`; everything except raster
  images, audio, video and VTT captions is served as `attachment`. The separate origin is an S6 checklist item.
- **Consequences:** A stricter superset of `SEC-004` in S2; the origin isolation follows in S3/S6. Text types,
  SVG included, carry `charset=utf-8`. An SVG is an `attachment` too: a browser still draws it in `<img>`, but
  opening it directly downloads it instead of showing it as a page.
- **Amendment (2026-11-05):** the separate origin is built in S6 as D-110's amendment of the same day describes: the
  player's files come from `FILES_BASE_URL` (by default `files.<host>`), every answer there carries these headers, and
  the editor's files stay on the app origin for now (`SPEC-DEVIATION: D-110`).
- **Amendment (2026-11-28, D-155):** `svg` has no type of its own any more. A `.svg` still in storage is served
  like any type the server does not name: `application/octet-stream`, an `attachment`, with `nosniff` and the
  sandbox policy. A browser does not draw it.

### D-046 · Library language files fall back nn → nb → en
- **Context:** `H5P-008` asks that a content type without `language/nn.json` uses its `nb` strings, then `en`.
  Lumi falls back from `nn` straight to `en` (`LibraryManager.js:109-168`), and its `alterLibraryLanguageFile`
  hook cannot supply a missing file.
- **Decision:** A library-storage wrapper serves `language/nb.json` when `language/nn.json` is missing. The
  translation callback for Lumi's own strings uses i18next (`lng: 'nn'`, `fallbackLng: ['nb', 'en']`); our own
  server messages stay in `src/i18n/translate.ts`.
- **Consequences:** Lumi's own `nn` client strings are partly Bokmål; HVL's language advisers review them (Q2).
- **Amendment (2026-11-30, D-168):** HVL's own Nynorsk for those strings (`content/h5p-tekstar/h5p-server-texts.nn.yaml`)
  is laid over Lumi's `nn` before `nb` and `en` are tried.

### D-048 · The Session 3 LTI views are server-rendered pages until `apps/web` (S4)
- **Context:** `LTI-003` and `LTI-005` describe the Canvas views as Next.js pages, but `apps/web` and its design
  tokens arrive in S4. Building the views in Next.js now would add React and Next.js to S3 and style the pages
  twice. The owner chose server-rendered pages for S3 (2026-10-23).
- **Decision:** `SPEC-DEVIATION`: in S3 the server renders `/lti/play` (the player Canvas embeds), `/lti/deeplink`
  (the picker) and the friendly error pages. `LTI-003` still holds in full: the ltik lives only in page memory (a
  script closure or the `H5PIntegration` URLs), never in localStorage, sessionStorage or cookies; a first-party
  script removes it from the address bar with `history.replaceState`; our APIs take `Authorization: Bearer`; every
  page that receives an ltik sends `Referrer-Policy: no-referrer`, `Cache-Control: no-store` and CSP
  `frame-ancestors` from `CANVAS_ORIGINS`, and never `X-Frame-Options`. Page scripts are static files
  (`script-src 'self'`). The pages are unstyled until S4.
- **Consequences:** S4 moves the views to `apps/web` `/app/*` and keeps the same server APIs.

### D-049 · A mock Feide and a mock Canvas in `tools/mock-platform`; HVL values from env
- **Context:** HVL's Feide client values and the TeCopp Canvas instance are not available yet (Q3, Q4), and
  `auth.dataporten.no` and `*.instructure.com` are not reachable from the build environment (Q7).
- **Decision:** `tools/mock-platform` holds a mock Feide (`oauth2-mock-server` plus a Groups API route) and a mock
  Canvas (our own `node:http` + `jose` server: an OIDC auth endpoint with `form_post`, JWKS, the LTI Platform
  Storage frame, a course page that embeds the tool cross-site, and deep-link return verification). Tests start it
  in-process; `npm run mock:platform` runs it by hand. It is not a docker compose service: the server on the host
  and the browser must reach the mock Feide at the same URL. Every HVL value is an environment variable.
- **Consequences:** The *(verify)* items in spec 02 stay open until HVL IT and TeCopp deliver (Q3, Q4).

### D-050 · How we use ltijs 7: our router, our cache, our pages, our ltik checks
- **Context:** ltijs 7.0.7 registers its routes through a pluggable `HttpHandler`; its own `ExpressHttpHandler`
  creates an Express app with `cors({ origin: true, credentials: true })` and helmet, and `Provider.listen()`
  installs a `SIGINT` handler that calls `process.exit()`. Its `RedisCacheManager` uses ioredis. mongoose and
  ioredis load at import. `getLaunchContext(ltik)` does not check whether the platform is still active.
- **Decision:** ltijs runs on our `ExpressRouterHttpHandler` (an Express `Router`); we never call
  `Provider.listen()`. `SPEC-DEVIATION`: our node-redis `LtiCacheManager` replaces ltijs's `RedisCacheManager`
  (`LTI-001` wording); it caches only public JWKS and keysets. ltijs's own HTML gets a CSP with hashes of its
  inline scripts. Its default handlers are replaced by friendly pages. Our ltik resolver also checks
  `platform.active`. ltijs's OIDC *recovery token* (at most 10 minutes, grants nothing on its own) may sit in the
  frame's partitioned localStorage (stock Chrome) or, where storage is blocked and `localStorage` throws, in LTI
  Platform Storage; the ltik never does.
- **Consequences:** mongoose, mongodb and ioredis are installed and loaded but never connected; an upstream issue
  asks ltijs to load them lazily. ESLint forbids importing `RedisCacheManager`, `ExpressHttpHandler` and
  `MongoLegacyDatabaseManager`. The S3 probes (`test/lti/upstream/ltijsProvider.test.ts`) also showed: ltijs
  copies the claims for the handler only after `saveIdToken` returns, so our storage filters a copy, never its
  argument; a resumed context (`getLaunchContext`) has only the stored claims, so the claim allowlist (D-052)
  must keep everything a later request reads (e.g. Deep Linking settings); and our handler must pass Express's
  lower-case `req.headers` through, or ltijs skips its `Sec-Fetch-Site` check without an error. ltijs 7.0.7's
  launch page calls `localStorage.removeItem` outside its `try`, so where frame storage is blocked (the getter
  throws) the launch form is never submitted. A static guard script (`src/lti/pages/client/ltijsStorageGuard.js`)
  runs before ltijs's scripts and, only when the getter throws, puts a stand-in in its place that stores nothing
  and whose `setItem` still fails, so ltijs falls back to Platform Storage as designed. The cookie-less e2e launch
  (`apps/server/e2e/ltiIframe.e2e.test.ts`) found the same problem in H5P Core 1.28: it reads `localStorage` without
  a `try` (xAPI actor UUID, clipboard, xAPI queue), so `H5P.init` stopped and learner state was never saved. The LTI
  player therefore loads `src/lti/pages/client/h5pStorageGuard.js` before H5P Core: only when the getter throws, it
  puts a page-memory stand-in in its place (nothing reaches disk; the ltik is never written to it). With storage
  blocked *and* no `lti_storage_target`, ltijs cannot recover its state and the launch ends on our "launch failed"
  page; Canvas sends `lti_storage_target`, so this affects only other platforms.
- **Amendment (2026-11-25, D-141):** ltijs's `Sec-Fetch-Site` check on its second launch POST is no longer the
  only one: our handler also requires our own `Origin` from a browser that sends no fetch metadata, and ltijs's
  launch page is sent with `Referrer-Policy: same-origin`. ltijs's request handler is replaced by ours
  (`lti/http/LtiOutboundRequests.ts`).

### D-051 · LTI platforms and deployments from `LTI_PLATFORMS`; deployment IDs checked by us
- **Context:** `LTI-001` requires rejecting a launch with a wrong deployment ID. ltijs 7 checks only that the claim
  is a string, and its platform model has no deployment field.
- **Decision:** A new table `LtiDeployment(platformId, deploymentId)`. `LTI_PLATFORMS` (JSON in env) is synced at
  start-up: new platforms are registered (ltijs generates the tool key pair), endpoints updated, removed platforms
  deactivated, and each platform's deployments replaced. The deployment ID is checked in `saveIdToken`, so no ltik
  is ever minted for a foreign deployment, and again on every use of an ltik.
- **Consequences:** Adding a Canvas deployment is a configuration change and a restart. Dynamic Registration
  (`LTI-009`) stays in S6.

### D-052 · ltijs records: 10-minute nonces, 24-hour ID tokens with a claim allowlist
- **Context:** `LTI-002` says nonces expire after 10 minutes; the data inventory said 1 hour. ltijs stores the whole
  ID token, which can carry names, e-mail, `lis` identifiers and custom fields.
- **Decision:** Nonces live 10 minutes (the inventory is corrected), matching ltijs's 600-second state.
  `consumeNonce` is one conditional `DELETE`, which is atomic. ID tokens live 24 hours and expired rows are never
  returned. The stored claims are an allowlist of what the launch needs; names, e-mail, `lis`, `feide_login` and
  unknown custom fields are dropped before storage. A cleanup job runs every 10 minutes under a Redis lease.
- **Consequences:** The launch handler still sees the full claims in memory; only storage is minimised.

### D-053 · The `Principal`: always a user ID, roles as a list, one mapping to the H5P actor
- **Context:** Spec 02 §2 types `Principal.userId` as a string but comments "null for learners", while D-034 gives
  learners pseudonymous `User` rows and `HvlH5pActor.accountId` is required (D-036).
- **Decision:** `userId` is always set. `roles` is a list; the H5P role is the highest of them. LTI principals have
  `hvlMember = false` and `feideAuthenticated = false`, so in Canvas they see the launched activity and their own
  content. `auth/principalToH5pActor.ts` is the one mapping to `HvlH5pActor` (D-036). Spec 02 §2 is amended.
- **Consequences:** No code path has to handle a missing user ID.

### D-054 · The Feide subject is the Feide ID; Groups API failures fail closed
- **Context:** `DATA-002` derives the learnerKey from `feide|<feide-id>`, `AUTH-005` compares Canvas's login ID with
  the Feide ID, and `ADMIN_FEIDE_IDS` lists Feide IDs. `AUTH-004` allows `sub` or the Feide ID.
- **Decision:** The Feide subject is the Feide ID (`eduPersonPrincipalName`, trimmed and lower-cased). It feeds
  `Identity.subjectHash`, the learnerKey, `ADMIN_FEIDE_IDS` and account linking; `sub` is never stored. A login
  without a Feide ID is refused with a friendly page. The organisation comes from the Groups API (`fc:org:<realm>`);
  if that call fails, the login fails closed (503 page). `enableNonRepudiationChecks` adds an ID-token signature
  check against Feide's JWKS on top of openid-client's claim checks.
- **Consequences:** Feide users without a Feide ID (guests, eduGAIN) cannot log in (owner to confirm, Q12).

- **Amendment (2026-11-25, D-142):** «trimmed and lower-cased» is done in ASCII only: SP and HTAB are trimmed and
  `A`–`Z` lower-cased, every other character stays as written, and then the pattern is checked
  (`auth/identity/feideId.ts`). Every reader of a Feide ID uses that one rule, so an ID written with a look-alike
  character (U+212A for `k`, a no-break space at an end) is another ID, never the plain one.

### D-055 · A stable identity key ring with HKDF purposes and a rotation rule
- **Context:** `Identity.subjectHash` and `AuthAuditEvent.ipHash` need a keyed hash whose key does not rotate every
  year (the learnerKey's key does, D-011), and the rotation must be defined (PROGRESS S3).
- **Decision:** `IDENTITY_HASH_KEYS` is a key ring `id=base64,…` whose first entry is current; HKDF derives the
  purpose keys `identity-subject` and `auth-audit-ip`. New columns `Identity.subjectKeyId` and
  `AuthAuditEvent.ipKeyId` record which key made a hash. Rotation: put the new key first; lookups try every key and
  re-hash a match in place at that login. Remove an old key after at least 13 months (learner rows are purged by
  then; a dormant staff member gets a new account). On compromise, rotate the same way at once.
- **Consequences:** Rotation needs no downtime and no bulk re-hash.
- **Amendment (2026-10-23, S3 verification):** rotation has three steps, as in D-056: (1) add the new key second and
  restart every server, so every server finds rows under either key; (2) when every server runs that ring, move it
  first and restart every server (logins re-hash to it, new audit rows use it); (3) remove the old key at least 13
  months after the last step-2 restart. Putting the new key first in one step lets a server still on the old ring
  miss a row hashed with the new key and give that person a second account, and the lookup cannot repair that later
  (`src/auth/identity/identityLookup.ts` prefers the current-key row, else the oldest). A leaked key is rotated with
  the same steps, started at once, and stays in the ring while rows re-hash. Residual risk, accepted: whoever
  holds the leaked key and a copy of the database can test guessed Feide IDs and IP addresses against every hash
  made with that key for as long as such rows exist: `AuthAuditEvent.ipHash` rows with that `ipKeyId` (up to 2
  years) and `Identity` rows of people who never log in or launch again (retention: account). Removing the key
  from the ring does not end this; without a guess the hashes reveal nothing.

### D-056 · Secrets at rest are encrypted with AES-256-GCM from a key ring
- **Context:** `LTI-002` requires platform private keys encrypted at rest; D-021 requires the Feide ID token in the
  session encrypted; S6 stores `GradeSyncJob.ltiSubEncrypted`.
- **Decision:** `DATA_ENCRYPTION_KEYS` key ring; AES-256-GCM with a per-purpose HKDF key and the purpose as AAD.
  Format `0x01 | keyIdLength | keyId | iv(12) | tag(16) | ciphertext`. Used for `LtiPlatform.privateKeyEncrypted`,
  `LtiAccessToken.tokenEncrypted`, the session's Feide ID token, and in S6 for `ltiSubEncrypted`. Values are
  re-encrypted with the current key when they are next written.
- **Consequences:** A database dump alone reveals no private key or token. A platform's key pair is written only
  at registration, so the server re-encrypts stale platform private keys at every start-up
  (`src/lti/platforms/reencryptPlatformKeys.ts`); access tokens and session ID tokens expire within 12 hours.
  Because the first restarted server rewrites the platform keys for everyone, a rotation has three steps (S3
  verification): (1) add the new key second and restart every server, so every server can read both; (2) move it
  first and restart every server; (3) remove the old key 12 hours after the last step-2 restart. Putting the new key
  first in one step would break LTI on servers not yet restarted, and a key that has been first must stay in every
  ring until nothing uses it.
- **Amendment (2026-11-05, S6 step 6 integration):** step (3) waits at least **31 days** after the last step-2
  restart, not 12 hours. Since S6, `GradeSyncJob.ltiSubEncrypted` stays under the key of the job's last write until
  the job's subject is cleared, 30 days after the job stopped (D-104, `DATA-002`,
  `apps/server/src/grades/GradeSubjectCleanupJob.ts`), and a job whose key is gone fails as `subject-unreadable`
  (`apps/server/src/grades/gradeJobSend.ts`). Found by the skeptic review of the backup and runbook work (D-110's
  backup amendment); `apps/server/.env.example` and `docs/ops/runbook.md` §4 say the same.

### D-057 · Own Redis portal sessions, login transactions and a synchronizer CSRF token
- **Context:** `AUTH-003` asks for a Redis session behind an opaque `__Host-hvli_sid` cookie (idle 2 h, absolute
  12 h) and CSRF protection; `H5P-007` requires 401 for an H5P request without a valid token. Generic middleware
  (express-session, csurf) does not give these exact semantics, and csurf is deprecated.
- **Decision:** Small own modules. Sessions in Redis under a hash of the session ID; the cookie is `HttpOnly`,
  `Secure`, `SameSite=Lax`, `Path=/`. A single-use login-transaction cookie (10 minutes) binds state, nonce and
  PKCE verifier to the browser, which prevents login CSRF. One synchronizer token per session, read from the
  `X-CSRF-Token` header, a `csrf` query value (H5P URLs) or a `csrf` form field; it is required on every unsafe
  method and on `/h5p/ajax` and `/h5p/contentUserData` for any method. A missing or wrong token is 401
  `hvl:csrf-invalid`. Roles are computed at login only.
- **Consequences:** A role change in Feide takes effect at the next login. Details settled in the implementation:
  the session cookie has no `Max-Age` (a browser-session cookie; the server enforces both limits); a cookie name
  sent twice is ignored entirely (defence against cookie tossing); logout is a POST, so the CSRF token protects it;
  the session's ID-token blob is sealed once at login, so a retired `DATA_ENCRYPTION_KEYS` key is kept at least
  12 hours. Reverse proxies must not cache responses that carry `Set-Cookie` and must not log query strings
  (`csrf`, `ltik`).

- **Amendment (2026-11-25, D-142):** a logout clears the session cookie only for the session it ended; a request
  without a live session changes no cookie. The order to delete a dead session cookie is added when an answer's
  headers are written, and only to an answer marked `no-store` or `private` (`auth/session/staleCookieClearing.ts`).

### D-058 · H5P URL tokens and signed content-file URLs
- **Context:** `H5P-007` asks that H5P's AJAX and user-data URLs carry the ltik (Canvas) or a CSRF token (portal).
  Lumi's `UrlGenerator` puts the token unencoded, and `contentFilesUrl` receives no user, while H5P builds file
  URLs as `contentUrl + "/" + path`, so a query token cannot work there. D-045 puts signed file URLs in S3.
- **Decision:** `HvlUrlGenerator` appends `ltik` or `csrf`, URL-encoded, from a new actor field `urlToken`.
  Content files are served from a public route `/h5p/files/:grant/:contentId/*file`, where the grant is an HMAC over
  `contentId|expiry` with `URL_SIGNING_KEYS`, valid for 12 hours and issued only by a render that passed the View
  check. An ltik in a query string is accepted only on `/h5p/ajax`, `/h5p/contentUserData/*`, `/lti/play` and
  `/lti/deeplink`; everywhere else it must be a Bearer header.
- **Consequences:** Script inside content could read the token from its page; the S2 sanitising and the S4 CSP
  limit that. The separate files origin stays in S6 (D-045). Details settled in the implementation: Lumi's
  `csrfProtection.queryParamGenerator` is not used, because it does not encode the token the same way on the three
  URLs (SPEC-DEVIATION from `H5P-007`'s wording); a grant's expiry is rounded up to the hour, so it lives 12 to 13
  hours and a file URL stays the same (cacheable) for an hour, verification allows 5 minutes of clock skew, and an
  old `URL_SIGNING_KEYS` key is removed at least 13 h 5 min after rotation; responses are `Cache-Control: private,
  max-age=<seconds left>`; the signed route reads only an activity's registered files (no temporary-file
  fallback); the player factory refuses Lumi's render options that skip the View check (`ignoreUserPermissions`,
  parameter overrides), so no grant is ever signed without it. The authenticated `/h5p/content/:id/*file` route
  stays for the H5P editor, whose integration has no `contentUrl`; an editor in a cookie-less Canvas iframe (S4)
  needs grant-bearing URLs issued after an Edit check.
- **Amendment (2026-10-23, S3 verification):** `URL_SIGNING_KEYS` rotates in the three steps of D-056: (1) add the
  new key second and restart every server; (2) move it first and restart every server; (3) remove the old key at
  least 13 h 5 min after the last step-2 restart. Putting it first in one step would make servers not yet
  restarted refuse the file URLs that restarted servers sign.

### D-059 · How the Feide and LTI role tables are read
- **Context:** `AUTH-002` and `LTI-004` leave some cases open: unknown LTI roles, how a course group matches, and
  what "visibility limited to the course" means for student authors when no course visibility exists yet.
- **Decision:** LTI `institution/person#Administrator` gives `author`, never `admin`; unknown roles and `TestUser`
  give `learner`. An `AUTHOR_COURSE_GROUPS` entry matches a group ID exactly or as a prefix followed by `:`. Student
  authors may share only `private` until a course visibility exists. Users from other organisations are `learner`
  and see only `feide`-visible activities. `ADMIN_FEIDE_IDS` grants `admin` only to an HVL member (a realm in
  `ALLOWED_FEIDE_ORGS`); a listed Feide ID from another organisation gets no admin role.
- **Consequences:** The owner confirms the student-author rule (Q12).

### D-060 · Authors may view a published activity they launched from Canvas (course copy)
- **Context:** `LTI-007` lets instructors of a copied course launch and play an activity they do not own. The S2
  rules granted launched activities to learners only.
- **Decision:** Amendment to `H5P-006`: an author may View a **published** activity opened by their own LTI launch.
  Edit stays with the owner and co-authors. The spec 01 matrix and its test are updated.
- **Consequences:** Copying a course never gives edit rights.

### D-061 · Deep Linking in Session 3
- **Context:** `LTI-005` names a picker with the author's activities, the content bank and "new from a pattern";
  the last two arrive in S5. Canvas sends `lineItem` only for `assignment_selection`.
- **Decision:** The picker lists the author's own and co-authored activities; drafts are shown but cannot be
  selected. The graded placement is recognised from Canvas's placement claim or, failing that, from our custom
  field `hvl_placement` set per placement in the developer key. A `lineItem` is sent only for
  `assignment_selection`. We use `createDeepLinkingMessage` with our own form (no inline script); the return URL
  must be http(s); several items only when `accept_multiple` is `true`.
- **Consequences:** TeCopp adds `hvl_placement` to the developer key (Q13).

### D-062 · The LTI-006 tabs and the LTI-007 duplicate come with their pages
- **Context:** `LTI-006` gives authors **Rediger** and **Innsikt** tabs; the editor page is S4 (D-040) and insight
  is S6. `LTI-007`'s "duplicate" belongs to the content bank (`PROD-007`, S5).
- **Decision:** `SPEC-DEVIATION`: in S3 both roles get the player; the tabs arrive with the editor page (S4) and
  insight (S6), and duplicating with `PROD-007` (S5).
- **Consequences:** `LTI-006` and `LTI-007` are tested for what S3 delivers.

### D-063 · Linking an author's Canvas and Feide identities
- **Context:** `AUTH-005` links an author's Canvas identity to their Feide identity through the custom claim
  `feide_login`.
- **Decision:** `feide_login` is read only when `LTI-004` gives `author`; values starting with `$` are ignored; it is
  never stored. If only the Feide account exists, the LTI identity joins it; if both exist and differ, the LTI
  identity moves only when its account owns no content and no co-authorship, otherwise `link.conflict` is audited
  and nothing changes. Learner identities are never linked.
- **Amendment (2026-10-23, S3 review):** the value is whatever the platform says, and AUTH-005 itself asks for it
  to be confirmed first *(verify with TeCopp)*. So linking runs only for a platform with `"feideLinking": true` in
  `LTI_PLATFORMS` (default false; set after the Q4 test launch), only for a Feide ID whose realm is in
  `ALLOWED_FEIDE_ORGS`, and only onto a Feide account that a Feide login created and that is not a learner's. A
  Feide identity is never created or attached from the Canvas side: the earlier cases "neither exists → one account
  gets both" and "only the LTI account exists → the Feide identity joins it" are dropped, because they let a
  Canvas user pre-claim someone else's Feide ID and linked student TAs whose Feide role was unknown. A Feide account
  that already holds another identity from the same platform is refused (`link.conflict`,
  `platform-identity-exists`); that check and the write run in one transaction with the Feide account's row
  locked; the same person's launch arriving twice at once (a double click) is no rival and no conflict. A refusal
  is audited on the claimant's own account (the one the launch uses), never on the Feide account it named; a link
  is audited on the account the launch then uses, which is the Feide account. If the launch fails after linking,
  the outcome (link or refusal) is audited without an actor.
- **Consequences:** No content ever changes owner through linking. A teacher who starts in Canvas is linked at the
  first Deep Linking launch after their first Feide login; if their Canvas account owns content by then, the two
  libraries stay apart (`link.conflict`) until a "Link with Feide" step that proves both identities exists (the
  AUTH-005 fallback, not built in S3). A Canvas administrator who can set login IDs on a linked platform can still
  join a Canvas account to an existing HVL staff account; that trust in the platform is why the flag exists.
- **Amended (D-182, 2026-12-01):** linking still never changes an owner. An admin can now hand an activity over on
  the admin page (`PROD-017`); that is the only way an owner changes, and it is audited as `content.owner.change`.

### D-064 · What the authentication audit records
- **Context:** spec 02 §7 defines `AuthAuditEvent(at, actorUserId?, event, ipHash)`.
- **Decision:** Recorded events: `login.feide`, `login.feide.failed`, `logout`, `launch.lti.author`,
  `launch.lti.failed`, `link.feide-lti`, `link.conflict`; `ipHash` uses the D-055 key. Learner LTI launches are not
  recorded (volume and data minimisation). `ipHash` is recorded for logins, failed logins, logouts and failed
  launches; author launches and link outcomes carry the actor instead (a link outcome has none when its launch
  then fails, D-063).
- **Consequences:** The owner confirms the learner rule (Q15).
- **Amendment (2026-11-25, D-141):** failed logins and failed launches are recorded up to 10 rows a minute per
  network address and 300 in all; what is past that is counted in the log.

### D-065 · End-to-end tests in Session 3
- **Context:** The EVALUATOR-GUIDE says `npm run test:e2e` runs journeys J1–J5 from S3, but spec 00 places J1–J5 in
  S6 (they need S4–S6 features). The S3 gate needs the cookie-less iframe e2e (`LTI-003`).
- **Decision:** In S3 `npm run test:e2e` runs three Chromium flows: launch → play → resume in a cross-site iframe
  with third-party cookies blocked, the Deep Linking round trip, and portal sharing with logout. J1–J5 stay in S6;
  the EVALUATOR-GUIDE is corrected.
- **Consequences:** The e2e tests use the mock platform and run in CI. The S3 probe
  (`test/browser/thirdPartyCookies.browser.test.ts`) fixed the mechanism: full Chromium (`channel: 'chromium'`,
  not the headless shell, which ignores it) with `--test-third-party-cookie-phaseout`, checked by a canary. CDP
  `Network.setCookieControls` is not used: in full Chromium it misses a site-isolated frame after its first load.
  With Playwright's defaults the blocked frame's `localStorage` throws, which exercises ltijs's Platform Storage
  fallback; `partitionedStorage: true` restores stock Chrome's partitioned storage. CI must keep installing full
  Chromium (never `--only-shell`).

### D-066 · Friendly "not available" pages and visibility-only sharing until S4
- **Context:** `PROD-004` asks for a friendly page with 404 for drafts; `PROD-006` asks that visibility changes take
  effect immediately. Publishing (`PROD-003`) belongs to S4's validator flow.
- **Decision:** An unknown, draft or invisible activity always gets the same "not available" page with 404, so its
  existence is not revealed. A portal page without a session sends the browser to Feide login with a checked
  `returnTo`. The S3 sharing API changes **visibility only**; every change writes an audit event.
- **Consequences:** Activities are published through S4's flow (owner to confirm, Q14).

### D-047 · R-01 settled: Core 1.28 and Lumi 10.0.4 run the ten real content types
- **Context:** R-01 asked whether Lumi h5p-server 10.0.4 works with Core 1.28 libraries (spike steps 3–5, S2); the
  fallback was Core 1.27 without the Daylight theme. The Hub stayed unreachable (Q7), so the spike was carried into S4.
- **Decision:** Keep Core 1.28 with Lumi 10.0.4 and the F1–F3 workarounds. Evidence (2026-10-23): the ten types at
  their newest Core-1.28-era releases (MultiChoice 1.16.14, Blanks 1.14.13, DragText 1.10.52, QuestionSet 1.21.13,
  Column 1.18.8, CoursePresentation 1.28.25, InteractiveVideo 1.28.37, InteractiveBook 1.15.1 with Column 1.22.0,
  ImageHotspots 1.11.6, BranchingScenario 1.10.1; 120 libraries in all, built from GitHub, D-078) install through
  the seed path with the S2 package checks, import with their files, save through the editor with the sub-content
  policy, and play on our player page in Chromium without console errors, page errors or failed requests
  (`apps/server/test/h5p/realTypes.browser.int.test.ts`). Spike step 3 (Hub registration) still waits for Q7.
- **Consequences:** No downgrade to 1.27. Findings for later work: QuestionSet 1.21 announces its end feedback to
  screen readers but no longer shows it (relevant to `PED-H11` and `UD-030`); several libraries' Nynorsk files leave
  UI strings in English or are out of step with their semantics (BranchingScenario `l10n`), so authors may need to
  correct labels; InteractiveBook 1.15 offers only Column 1.22, which has no release tag (pinned commit, D-022 rule).

### D-067 · H5P runtime pages stay in Express; the Next.js app frames them
- **Context:** S4 brings `apps/web` (Next.js), the H5P editor page (D-040) and the move of the S3 LTI views (D-048).
  H5P needs its own global jQuery, CSS and iframes, and `UD-011`/`DATA-011` need a strict script policy. Next.js App
  Router pages always contain inline scripts, and H5P Core writes `<script src>` tags into its iframes, which a
  nonce policy with `'strict-dynamic'` would block.
- **Decision:** The H5P player (`/h5p/play/:id`, `/lti/play`) and editor (`/h5p/edit/:id`, `/h5p/new`, `/lti/edit`)
  stay server-rendered by Express with a hash-based policy (D-070). Next.js pages are the application chrome and
  frame them on the same origin: `/`, `/aktivitet/[id]`, `/aktivitet/ny`, `/app/play`, `/app/deeplink`,
  `/personvern`, `/hjelp`. Amends D-048: the picker and the LTI chrome move to `/app/*`; the friendly error pages stay
  server-rendered (they need Express's 401/403/404/503 statuses) but use the token CSS. Amends D-062: the
  **Rediger** tab arrives on `/app/play` for authors. H5P pages refuse a top-level navigation and send the browser
  to their chrome page, so the privacy link (`DATA-006`) is always on screen.
- **Consequences:** The S2/S3 player tests keep their page; e2e tests reach H5P one frame deeper. Same-origin
  framing does not isolate the ltik from H5P content; the script policy is the defence (D-058).
- **Amendment (2026-10-23, workstream planning):** the Deep Linking picker stays the server-rendered page at
  `/lti/deeplink` from S3, restyled with the token CSS and given the formative notice (`PROD-011`); there is no
  `/app/deeplink`. Its form post to Canvas works today, and a Next.js picker would need a new API for the signed
  Deep Linking answer without adding anything for the teacher. ltijs sends resource-link launches to `/app/play`
  only when the web app runs (`WEB_APP` is not `off`); otherwise to `/lti/play` as in S3, so the integration tests
  without the web app keep their flow.
- **Amendment (2026-10-23, integration):** the refusal of top-level navigations is `src/web/chromeRedirect.ts`,
  mounted only when the web app runs. A browser's own navigation (`Sec-Fetch-Dest: document`, `Sec-Fetch-Mode:
  navigate`) to `/h5p/play/:id` or `/h5p/edit/:id` gets 303 to `/aktivitet/:id`, `/h5p/new` to `/aktivitet/ny`, and
  `/lti/play` or `/lti/edit` to `/app/play` with only the ltik carried over (`no-store`, `no-referrer`). Frames,
  fetches and clients without fetch metadata get the page as before, so the integration tests and older browsers
  are unaffected.
- **Amendment (2026-10-24, review):** the pages Express still renders (the friendly error pages and the Deep Linking
  picker) show the web app's header themselves when the web app runs and they are opened on their own, in the
  browser or as the page of Canvas's iframe (`UD-013`): a skip link, the site name and **Hjelp** to `/hjelp`, which
  opens a new tab inside Canvas (`UD-007`). Inside our own chrome (the error pages of `/lti/play` and `/lti/edit` in
  `/app/play`, the not-available pages of `/h5p/play` and `/h5p/edit` in `/aktivitet`) the chrome's header already
  shows Hjelp, so a frame our own origin asked for (`Sec-Fetch-Dest: iframe` with `Sec-Fetch-Site: same-origin`)
  gets no second header; Canvas's iframe is cross-site, also after the launch's redirects. A browser without fetch
  metadata shows both headers, which repeats Hjelp but hides nothing. With `WEB_APP=off` there is no `/hjelp`, so
  there is no header. The picker lists its problems in an error summary below the heading that takes focus and
  links to the choices (`UD-013`). The editor's outer page uses the server pages' stylesheet for its save button and
  status (`UD-002`).

- **Amendment (2026-11-26, D-146):** "a frame our own origin asked for gets no second header" now holds only for
  the pages our chrome frames (`/h5p/play/:id`, `/h5p/edit/:id`, `/h5p/new`, `/lti/play`, `/lti/edit`). Since D-130
  a launch's last step reaches Canvas's frame from our own origin, so the picker and a launch's error page are not
  told from our chrome by fetch metadata; they are the whole page of that frame and show the header.

### D-068 · Express is the front door and runs Next.js in the same process
- **Context:** D-012 puts a reverse proxy in front of Express and Next.js in production. Development and tests need
  one origin too, and the session cookie (`__Host-`, D-057), ltijs's same-origin checks and `PUBLIC_BASE_URL` must not
  change.
- **Decision:** Express mounts Next.js's request handler (`next({ dev, dir })`) after all its own routes, for GET and
  HEAD only. Before handing over, Express removes `cookie`, `authorization` and the `ltik` query from the request,
  overwrites any client-sent `content-security-policy` and `x-hvli-*` request headers, and sets the per-request nonce
  policy and `x-hvli-locale`. `apps/web` has no route handlers, server actions or middleware (a test enforces it):
  every data request goes from the browser to the Express API. `WEB_APP=off|dev|prod` selects the mode; integration
  tests run with `off`. If the in-process mount fails, the fallback is `next start` behind a small Express proxy with
  the same header code.
- **Consequences:** Amends D-012 for development and tests; production may still put a proxy in front (S6).
  `npm run build` builds `apps/web` before `npm start` in production mode and before the e2e and a11y suites.
- **Probe result (2026-10-23):** the in-process mount works in both modes (Turbopack for `dev` and `build`); Next.js
  reads the nonce from the request's `content-security-policy` header and puts it on every script and the
  stylesheet preload; pages are dynamic because the layout reads `x-hvli-locale`. Findings: `next` 16.0.0–16.4.0
  carry GHSA-2464-fhr4-w9xw, GHSA-p3m5-59mp-jv5r and GHSA-673q-mjm6-r5xr, so the pin is 16.4.2 (with React 19.3.1,
  one copy shared by server and app), and the image optimiser stays off (`images.unoptimized`); Next.js reports
  telemetry unless `NEXT_TELEMETRY_DISABLED` is set, which the build script and the server set; the server imports
  Next.js through a computed specifier with its own type for the factory, because Next.js's global types make
  `process.env.NODE_ENV` read-only and would break the server's compilation; `next-env.d.ts` differs between
  `dev` and `build` in Next.js 16, so it is generated (`next typegen` in `typecheck`) and ignored, not committed.
- **Amendment (2026-10-24, review):** the development server's WebSocket upgrades (`/_next/`, hot reload) get the same
  removal of `cookie`, `authorization`, `x-hvli-*` and the `ltik` query before Next.js sees them; any other upgrade
  is closed. Production refuses `WEB_APP=dev`, so the development server and its relaxed policy (D-070) never run
  there.
- **Amendment (2026-11-22, D-135):** the pin is 16.4.6; the rest of the probe result stands.

### D-069 · Query-ltik paths and file grants for the S4 views and the editor
- **Context:** D-058 accepts an ltik in a query string on four paths. S4 adds the LTI chrome pages and the editor in
  a cookie-less Canvas iframe, whose file URLs cannot carry a cookie.
- **Decision:** The query ltik is accepted on `/app/play`, `/app/deeplink`, `/lti/play`, `/lti/edit`,
  `/h5p/ajax` and `/h5p/contentUserData/*`; `/lti/deeplink` goes away with the server-rendered picker. Express
  resolves the ltik on `/app/*` before Next.js runs and passes only the page; the page script keeps the ltik in
  memory and removes it from the address bar. The editor's content files get signed grants issued after an Edit
  check (D-058's grant, bound to the content), and uploaded temporary files get a grant over
  `temp|userId|expiry` from the same key ring.
- **Consequences:** Amends D-058. The redaction and query-ltik tests cover the new paths.
- **Amendment (2026-10-23):** Express resolves the ltik of `/app/play` inside the LTI router (an invalid one gets the
  friendly 401 page there), checks View, and hands the web app the request header `x-hvli-launch` =
  `encodeURIComponent(JSON.stringify({ contentId, title, mayEdit, locale }))` (header values must be Latin-1; titles
  are not). The header is removed from client requests like every `x-hvli-*` header, and carries no token or user
  ID. `/app/deeplink` is not built (D-067 amendment).
- **Probe result (2026-10-23):** the editor page (`/h5p/edit/:id`, `/h5p/new`, `/lti/edit`) opens all ten real types
  and saves through the content API, also in the cookie-less Canvas iframe with frame storage partitioned or
  blocked. Upload grants use their own HKDF purpose (`temporary-file-url`) over the uploading account, served at
  `/h5p/uploads/<grant>/<account>/<file>`; content grants go into `H5PIntegration.contents`, which H5P's editor
  reads for saved files. Findings fixed on the way: Lumi's editor render checks no permission, so the route checks
  Edit before rendering or issuing a grant; Lumi lists every editor script for the outer page too, where H5P's
  `h5peditor.js` reads `window.parent` and fails when Canvas is that parent, so the outer page loads only H5P Core,
  the iframe creator and its language file, as H5P's own integrations do; H5P's `getAjaxUrl` lives in
  `h5peditor-init.js`, which Lumi does not load, so our boot script defines it; the editor iframe needs the page's
  storage stand-in where frame storage is blocked (`hvliGuardFrameStorage`); the editor keeps its UI state as user
  data of activity `0`, which is now answered empty and never stored; and H5P's hub client always asks for Content
  Hub metadata, which D-041 refused with 403 and now answers with empty lists (still without a network request).
- **Amendment (2026-10-24, final review DOC-4):** two parts of the Decision above did not happen as written.
  `/lti/deeplink` did not go away: the picker stayed server-rendered there (D-067 amendment), so its first page load
  still takes the query ltik as in S3, and `/app/deeplink` does not exist. The query ltik is therefore accepted on
  the pages `/app/play`, `/lti/play`, `/lti/edit` and `/lti/deeplink`, whose routes in the LTI router resolve it
  themselves, and on `/h5p/ajax` and `/h5p/contentUserData/*` (`LTIK_QUERY_PATHS` in
  `apps/server/src/auth/requestPrincipal.ts`, which also lists the three `/lti` pages). Upload grants are
  `HMAC-SHA256` with the HKDF purpose key `temporary-file-url` over `<accountId>|<expiry>`, as the probe result
  above says, not over `temp|userId|expiry` (`apps/server/src/h5p/contentFileGrants.ts`).
- **Amendment (2026-10-24, final review WEBA11Y-5):** activity `0` (the editor's own UI state) is still never
  written, but its GET answer now depends on the flag. H5P's editors read such a flag from the browser's
  localStorage and then let the server's answer override it (`ns.storage` in `h5peditor.js`; BranchingScenario's
  `UserStorage`). `{ success: true, data: false }` arrives as "not set". That is right for an "important
  description" (Blanks, DragText), which stays open until the author closes it. It is wrong for BranchingScenario's
  three guided tours (`h5p-editor-branching-scenario-*tour-v1-seen`), which then started on every open and faded the
  editor (inert, D-080 amendment of review THEME-V3). Those three flags are now answered
  `{ success: false, message: 'hvl:editor-ui-state-not-kept' }`, and H5P then keeps the browser's own flag. Every
  other flag keeps the empty answer, because an error answer for all of them would hide the important descriptions
  on a first open (`apps/server/src/http/routes/userDataRoutes.ts`). No table holds author UI preferences.
  Residual: in a browser that never closed the tour, or whose storage is cleared or blocked, the tour shows again.
  After its "I got it", focus falls to the frame's body because the tour removes its button (upstream), and the
  tour's repair in `packages/hvl-h5p-theme/src/a11yEditorRepairs.js` stays attribute-only. «Gå til feltet» presses
  the tour's "I got it" itself when a tour shows in the BranchingScenario editor
  (`apps/server/src/h5p/render/client/editorFields.js`). Tests: `apps/server/test/http/userData.int.test.ts`,
  `apps/server/test/h5p/branchingTour.browser.int.test.ts` (which reopens the editor after "I got it").
- **Amendment (2026-10-24, final review WEBA11Y-4, WEBSEC-3):** `x-hvli-launch` may also carry `language`, the
  activity's own language tag (`activityLanguage`, `UD-010`), read after the View check
  (`apps/server/src/lti/play/appLaunchRoutes.ts`), so the Canvas page marks the title with `lang` when it differs
  from the page (WCAG 3.1.2, `apps/web/src/i18n/partLanguage.ts`); present but malformed means no launch
  (`apps/web/src/lti/launchHeader.ts`). The portal's content summaries and details carry the same optional
  `language` (`packages/api-contract/src/content.ts`), for the activity page's `h1` and the links of the activity
  list; of the stored metadata only this tag leaves the server (`apps/server/src/content/contentSummaries.ts`). An
  activity saved without `defaultLanguage` reads as `en`, the `language` Lumi writes as a default on every editor
  save, as on the player's content container; activities from our editor and the real packages state
  `defaultLanguage`. Next.js 16 reads `location` into its router's `canonicalUrl` before the page script removes
  the ltik, and writes it back on every router update (refresh, hot reload); after removing the ltik the page calls
  `replaceState` once more, after Next.js's history hooks are installed, with Next.js's `__NA` marker left out of
  the state, so the router adopts the clean address (`UPSTREAM`, `apps/web/src/features/lti/ltikFromAddress.ts`). A
  browser test refreshes the router and checks the address (`apps/server/test/web/webChrome.browser.int.test.ts`).
- **Amendment (2026-10-24, second verification V2-ED-1, V2-ED-2, V2-ED-3: «Gå til feltet»):** three corrections.
  (1) The WEBA11Y-5 amendment's sentence that «Gå til feltet» presses the tour's "I got it" did not hold when the
  web app posts the path on the editor frame's load event (the first opening of Rediger,
  `apps/web/src/features/activity/ActivityView.tsx`) in a browser that never closed the tour: BranchingScenario asks
  for its tour flag with `H5P.getUserData` (a jQuery request) and shows the tour only once answered, which was often
  after the field had been opened, so the tour made it inert and focus fell to the frame's body. The path is now
  followed only once no request of BranchingScenario's editor is open (`H5P.jQuery.active`, within the same 20 s),
  and a tour that still shows after the field was opened is pressed and the path followed again
  (`apps/server/src/h5p/render/client/editorFields.js`). (2) A path that ends at a list (QuestionSet's `questions`,
  ImageHotspots' `hotspots`, Column's `content`) has no `field-name-` wrapper; the whole form stood in for it, focus
  went to the form's first control and nothing was said. The list's own wrapper is now found by the ID of its list
  element (H5P's ListEditor and VerticalTabs give it `getId()`), and the whole form is never counted as a field's
  own, so a path that ends there is announced as not reached. The code that opens what hides a field moved to its own
  file, `apps/server/src/h5p/render/client/editorFieldReveal.js`, served as a boot script before `editorFields.js`
  (`apps/server/src/http/routes/staticRoutes.ts`, `apps/server/src/h5p/render/editorPage.ts`). (3) A "not reached"
  status stayed on screen after a later «Gå til feltet» that reached its field (WCAG 4.1.3); each attempt now empties
  that text first, so a new one is announced again, while a refused save's reason stays
  (`apps/server/src/h5p/render/client/editorPage.js`). Tests: `apps/server/test/h5p/editorGoToFieldEarly.browser.int.test.ts`
  (posted on the load event in a fresh browser, four runs; the three list paths; not reached, then reached),
  `apps/server/test/h5p/render/editorFieldChain.test.ts`.

### D-070 · Content Security Policy for H5P pages and Next.js pages; no YouTube
- **Context:** D-039 and `DATA-011` require a script policy without `'unsafe-inline'` on the player page and no
  third-party requests. H5P Core writes one constant inline script into its iframes (`h5p.js` `getHeadTags`) and sets
  inline styles. The owner decided on 2026-10-23 that YouTube is not offered (it loads scripts and tracks viewers).
- **Decision:** H5P pages move `H5PIntegration` from an inline script into a `<script type="application/json">` block
  read by a static boot file, and send `default-src 'none'; script-src 'self' 'sha256-<getHeadTags>'; style-src
  'self' 'unsafe-inline'; img-src 'self' data: blob: <EXTERNAL_MEDIA_ORIGINS>; media-src 'self' blob:
  <EXTERNAL_MEDIA_ORIGINS>; connect-src 'self'; frame-src 'self' <EXTERNAL_MEDIA_ORIGINS>; font-src 'self';
  base-uri 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'self' <CANVAS_ORIGINS>`. A test computes
  the hash from the installed `h5p.js`, so a core update cannot drift silently. Next.js pages get a per-request
  nonce policy with the same first-party sources. `EXTERNAL_MEDIA_ORIGINS` (for example HVL's Panopto) is the only
  way to allow outside media; YouTube is never listed. `SPEC-DEVIATION`: `H5P-009` asks for nonces or SRI on every
  script; tags that H5P writes into its iframes cannot carry either, so they are covered by `'self'` instead.
- **Consequences:** A content type that needs inline handlers or `eval` gets a scoped, recorded exception, never
  `'unsafe-inline'` for scripts. Inline styles stay allowed on H5P pages only.
- **Probe result (2026-10-23):** all ten real types play and open in the editor under this policy with no script
  exception. Two changes: `base-uri` is `'self'` instead of `'none'` on H5P pages, because jQuery's HTML parser
  gives its scratch document a `<base>` with the page's own URL on every editor field (another origin stays
  refused); and BranchingScenario's editor embeds H5P's online tutorial (`documentation.h5p.com`), which the policy
  keeps out as intended (`DATA-011`); the editor works without it, and the browser test lists it so a new outside
  frame is noticed.
- **Amendment (2026-10-23, integration of the web shell):** the web pages' `form-action` is `'self'` plus the origin
  of `FEIDE_ISSUER`. The start page's logout form posts to `/auth/logout`, which answers 303 to Feide's end-session
  endpoint, and Chromium applies `form-action` to that redirect as well (the web workstream's probe); with `'self'`
  alone, logout from the web app was refused. No other directive names an outside origin.
- **Amendment (2026-10-24, Panopto):** the owner decided on 2026-10-23 that videos come from sources HVL allows in
  configuration, for example Panopto, and never YouTube. H5P.Video 1.6 plays a Panopto viewer link only through
  Panopto's embed API, which `scripts/panopto.js` inserts as a script tag for
  `https://developers.panopto.com/scripts/v1.2.0/embedapi.min.js`; under `script-src 'self'` such a video stayed on
  "loading". `script-src` on H5P pages therefore also lists that file as a path source (the file, not the whole
  `developers.panopto.com` origin), but only when an `EXTERNAL_MEDIA_ORIGINS` entry is a Panopto site (a subdomain
  of `panopto.com` or `panopto.eu`); a configured media origin itself never gets script rights. `SECURITY`: this is
  a third-party script on pages that hold the ltik in memory (D-058), so it is opt-in by configuration and limited
  to that one file; the player's iframe comes from the configured site, which `frame-src` already lists. Whether
  `embedapi.min.js` loads further scripts could not be checked (the file was not reachable from the build
  machine); if it does, Chromium reports the refusal and the video stays on "loading", and the source is widened to
  exactly the further file after checking it on HVL's network. `SPEC-DEVIATION`: `H5P-009` asks for SRI on every
  script and `DATA-011` for no third-party scripts beyond the media the author added; H5P.Video writes the tag
  without `integrity`, so SRI is impossible. A Chromium test plays a Panopto-shaped source with the request
  intercepted: the script loads when a Panopto site is configured and is refused when none is, and another script
  on `developers.panopto.com` stays refused.
- **Amendment (2026-10-24, review):** `font-src` on H5P pages is `'self' data:`: H5P.DragNBar 1.3 and 1.5
  (CoursePresentation, InteractiveVideo) inline their icon font as a data: WOFF in `styles/context-menu.css`; a data:
  font reaches no other origin. The friendly portal pages (not available, error, 404, logged out) send `default-src
  'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none';
  object-src 'none'; form-action 'self'; frame-ancestors 'self'` instead of `frame-ancestors 'self'` alone, so
  `DATA-011` is enforced on them too; `connect-src 'self'` keeps a page script's request to `/auth/session` working
  (the `PROD-006` e2e flow). The `WEB_APP=off` start page sends the same without `form-action`, because its logout
  redirect goes on to Feide (see above). The error pages of `/lti/play` and `/lti/edit` (matched as Express routes
  them: with a trailing slash and in any case) may be framed by `'self'` and `CANVAS_ORIGINS` like those pages,
  because `/app/play` frames them on our origin; launch, login and Deep Linking pages stay framed by Canvas only
  (`LTI-003`).
- **Amendment (2026-10-24, final review DOC-1):** the `SPEC-DEVIATION` from `H5P-009` also covers our own tags on the
  H5P pages. The player and editor pages (`apps/server/src/h5p/render/playerPage.ts`, `editorPage.ts`) write plain
  `<script src>` and `<link rel="stylesheet">` tags, with neither `integrity` nor a nonce, for the first scripts
  (`/static/lti/…`), the boot scripts (`/h5p/boot/…`), the server pages' stylesheet and Lumi's core and library lists,
  which on the player page include HVL's theme files (`/h5p/theme/…`). Like the tags H5P writes, they are allowed by
  `'self'` (in `script-src`, next to Core's hash, and in `style-src`). Spec 01's note of 2026-10-23 that our own page
  tags keep integrity hashes was wrong: no code wrote one. SRI was not added, for three reasons. Every one of these
  files is same-origin, served by the server that sends the page and its policy, so whoever can change a file can
  change the hash in the page as well; SRI guards against content changing on another origin, and the only other
  origin is Panopto's file (amendment above). The same theme files reach the iframes H5P Core writes (for content
  types it embeds in an iframe, and the editor's) only through `H5PIntegration.core` and `editor.assets`, as tags
  without `integrity`, so SRI on our tags would cover some documents with H5P content and not others. A nonce would
  add nothing while `'self'` must stay for H5P's own tags, because a script runs when any source of `script-src`
  allows it. The Next.js pages are not affected: Next.js puts the nonce on each of its scripts (D-068).
- **Amendment (2026-10-24, final review DOC-15):** with `WEB_APP=dev` only, the Next.js pages' policy adds
  `'unsafe-eval'` to `script-src`, which React's development tools need, and allows inline styles (`style-src 'self'
  'unsafe-inline'` instead of the nonce), because the development server injects style elements without one
  (`apps/server/src/web/webPageCsp.ts`). This is the "relaxed policy" of D-068's 2026-10-24 amendment. Production
  refuses `WEB_APP=dev` (`apps/server/src/config/productionChecks.ts`), `WEB_APP=prod` sends the nonce policy above
  unchanged, and the H5P pages' policy has no development variant.
- **Amendment (2026-11-23, D-140):** the H5P pages' `script-src` no longer holds the hash of Core's inline script.
  No page of ours lets Core build its own iframe, so nothing ran by it; the policy is `'self'`, plus Panopto's
  file when a Panopto site is configured.

### D-071 · CC-BY-4.0 is an allowed licence (caniuse-lite)
- **Context:** `next` depends on `caniuse-lite`, a browser-support data set under CC-BY-4.0, which the licence check
  (`tools/dependency-check/checkLicences.mjs`) does not list. Adding it showed that the check never saw it: D-029's
  `npm query ':not(.dev)'` drops every package that any dev tool also reaches, which left about 230 of 470
  production packages unchecked since S1.
- **Decision:** CC-BY-4.0 joins the allowlist. The FSF lists it as compatible with GPLv3, and the package is data,
  not code. A per-version exception was rejected because caniuse-lite releases weekly. Amends D-029: the check now
  reads `npm query '*'` and counts every package whose npm `dev` flag is false, i.e. what a production install
  contains. The packages that surfaced: MIT-0 (`@csstools/color-helpers` via jsdom) joins the allowlist;
  `@visx/vendor` (declared "MIT and ISC") is listed as reviewed; `elkjs` (EPL-2.0, not GPL-compatible) ships only in
  Prisma Studio, the GUI of the `prisma` CLI that production runs as its own process for migrations, and is listed
  by name and version as a separate program (aggregation, not a combined work).
- **Consequences:** Attribution is kept by shipping the package's licence file. A new version of a listed separate
  program fails the check until a person reviews it again.

### D-072 · Design tokens: generated CSS, a Tailwind v4 theme file and colour lint
- **Context:** `UD-001` makes `packages/design-tokens/tokens.json` the only source of colour and asks for "a Tailwind
  preset". Tailwind v4 configures themes in CSS (`@theme`); a JS preset loads only through the legacy `@config`.
- **Decision:** A generator writes `dist/tokens.css` (custom properties, forced-colours overrides) and
  `dist/tailwind-theme.css` (`@theme` aliases to `var(--hvl-*)`, with Tailwind's own palette removed). Both are
  committed and checked by `npm run tokens:check`, so the server needs no build step. `SPEC-DEVIATION`: the Tailwind
  "preset" is this theme file. Stylelint (`color-no-hex`, no colour functions or names, no `uppercase` or `justify`)
  and an ESLint rule against colour literals in `apps/*/src` and `packages/*/src` apply everywhere except
  `packages/design-tokens`; vendored H5P files, the mock platform and test fixtures are exempt, each with a `WHY`.
- **Consequences:** HVL's confirmed values (Q2) change one file; the contrast test decides whether they may be used.
- **Amendment (2026-10-23, W1):** (a) the visually hidden feedback prefix comes from the theme's static
  `feedbackPrefixes.js` in S4, not from the xAPI bridge that `UD-003` names (S6); (b) where a library already draws
  its own ✓/✗ for a state (MultiChoice, Blanks, DragText), that icon is the `UD-003` icon and the visible prefix is
  the label only, so no icon is doubled; (c) the prefix language follows `:lang()` of the element: the UI locale on
  our player page, `metadata.defaultLanguage` in iframes Core writes, and a container `lang` wins; (d) Stylelint also
  bans `color-mix()` (derived shades need HVL's approval, D-017) and ignores all of `tools/spec-site` (the generated
  spec website, not product UI); (e) the generated `dist/` folders are committed through package-level `.gitignore`
  files that re-include `dist/`; (f) H5P's own hard-coded colours remain where a library ignores Daylight
  (BranchingScenario 1.10 start screen); the accessibility suite decides whether they need overrides.
- **Amendment (2026-10-24, review A11Y-1/A11Y-2 and THEME-V1/V2/V9):** the answer prefixes also cover the question
  types the containers offer: TrueFalse 1.8, MarkTheWords 1.11 with its missed words, SingleChoiceSet 1.11, Summary
  1.10, MultiMediaChoice 0.3, and ImageHotspotQuestion 1.8 (offered by Column 1.18 and 1.22; none of the ten example
  packages installs it, a Hub package of Column does). They also cover MultiChoice's solution, whose filled or empty
  radio is no ✓/✗ and so gets the full prefix. Where a library uses the answer's pseudo-elements itself (TrueFalse,
  Summary, MultiMediaChoice), `feedbackPrefixes.js` shows its label as text (`prefixOn: "label"`,
  `.hvl-feedback-text`), which is then both the visible and the announced prefix beside the library's own icon.
  `SPEC-DEVIATION`: UD-003 names a `::before` prefix plus a visually hidden text node. ImageHotspotQuestion marks a
  click with a fixed 32 px circle that its image clips, so its visible label is the image's `::after` (`prefixPseudo:
  "after"`), placed beside the circle with CSS anchor positioning (in the image's corner where that is not supported).
  Where a library styles the answer's first paragraph as `:first-child` (SingleChoiceSet), the label goes into that
  paragraph. An answer inside a radio, checkbox, option or button named by `aria-label` (Summary's wrong claim,
  MultiMediaChoice's option) does not read its content, so the script puts the label in front of that name unless the
  name already states the state as H5P writes it (the label's word and a full stop, Summary's "Feil. …"), and restores
  the name when the state ends. `tokens.json` pairings may name a `color-mix(in srgb, …)` of two tokens where an H5P
  library draws one (CoursePresentation's progress bar), and the contrast test fails when a pair drawn over Daylight
  is not declared there. The cues for where an answer goes and which tasks are answered (DragText's empty drop zone,
  CoursePresentation's answered-task dot, the dot also under forced colours) are in `hvl-h5p-indicators.css`.
- **Amendment (2026-10-24, final review F11):** `SPEC-DEVIATION`: `UD-003`'s acceptance "Checked in greyscale
  screenshots" is not an automated check; no test renders or stores a greyscale screenshot. A grey screenshot proves
  nothing until a person judges it, and a stored reference image would need that judgement again after every
  library update (D-078). The browser tests check instead what lets a state be told apart without colour: the text
  prefix drawn as `::before` content or as `.hvl-feedback-text` (with its own ✓ or ✗ where the library draws none,
  W1 (b) above) and announced in the accessibility tree, for the ten types and the question types they offer
  (`apps/server/test/h5p/hvlFeedback.browser.int.test.ts`, `hvlFeedbackContainers.browser.int.test.ts`,
  `hvlFeedbackHotspot.browser.int.test.ts`); `packages/design-tokens/test/contrast.test.ts` checks the colour pairs
  they are drawn in. The look in greyscale is a step of the manual protocol
  (`docs/accessibility/manual-test-protocol.md` §7, "Greyscale"), which HVL runs with the operating system's
  greyscale filter and records with the other manual results (D-079).
- **Amendment (2026-10-24, final review NEW-1):** a correction of the F11 amendment above, which says more than the
  tests prove. The browser tests answer in MultiChoice, Blanks and DragText, and in the question types inside
  QuestionSet (TrueFalse, MarkTheWords, MultiMediaChoice), Column (SingleChoiceSet, ImageHotspotQuestion) and
  InteractiveVideo (Summary). No browser test answers a question inside CoursePresentation, InteractiveBook or
  BranchingScenario; the questions there are the same libraries, and
  `packages/hvl-h5p-theme/test/feedbackPrefixesCss.test.ts` checks that the target list covers each of these question
  types in both states. The prefix is drawn as `::before` content, as the image's `::after`
  (ImageHotspotQuestion, `prefixPseudo: "after"`, amendment of review A11Y-1 above) or as `.hvl-feedback-text`. So
  "for the ten types and the question types they offer" should read "for the question types the ten types offer".

### D-073 · The validator is pure: shape-based walk, configuration passed in
- **Context:** `UD-020` asks for a pure, deterministic `validateContent`. The S2 parameter walker needs an
  asynchronous semantics lookup, and spec 04 §5 keeps hint thresholds in `content/laeringsdesign/hint-thresholds.yaml`.
- **Decision:** `validateContent(input, context)`: `context` carries the thresholds and the captioned media origins,
  loaded and checked with zod once at start-up (a bad file stops the server). Sub-content is found by shape (an object
  with `library: "H5P.Name x.y"` and `params`), recursively. Rich text is parsed with `htmlparser2` (synchronous, the
  parser sanitize-html already uses); `htmlparser2` and `yaml` become direct, pinned dependencies. Lint forbids I/O
  modules under `src/validation/`. Rule messages live in `src/validation/locales/`.
- **Consequences:** The second parameter is an addition to the spec's signature, not a change to its behaviour.
- **Amendment (2026-10-23, W2):** interpretations the rules make where spec 04 §5 and UD-021 leave room, each also in
  its rule's module header, for ALU to confirm: PED-H06's main path is the path from the first node that meets the
  most decision points without repeating a node (the search stops after 20 000 steps), and "a way back" is backwards
  navigation or a loop to an earlier node; PED-H08 counts learner tasks only, also in InteractiveBook chapters (which
  are Columns); PED-H05 also flags verdict-only wrong-answer feedback («Feil.») and reads TrueFalse's
  `behaviour.feedbackOnWrong`; SingleChoiceSet has no per-answer feedback to check; V-VID-CAPTIONS counts a track
  only when its kind is subtitles, captions or unset (stricter than "any text track"); PED-H01 uses a lower bound of
  the video length from the latest interaction time, because content.json has no duration; V-VID-TRANSCRIPT accepts
  any authored text or link that mentions a transcript, since H5P has no transcript field; V-HOTSPOT-ORDER accepts
  numbered icons or a list order that follows reading order. Findings are unique per `(ruleId, path)`, as the
  acknowledgements of D-074 need.
- **Amendment (2026-10-24, review fixes, validator):** corrections after checking the rules against the code of the
  installed libraries (D-078); each one is also in its rule's module header. V-HOTSPOT-ORDER checks the order in which
  learners meet the hotspots, and only the hotspots the player shows: from 1.10, ImageHotspots drops a hotspot whose
  content has no item with a library, and 1.5 drops one without content. Unless the icons are numbers, ImageHotspots
  (1.5, 1.10, 1.11) sorts the hotspots strictly by y, then x, before it builds the DOM (a hotspot whose x or y is 0
  goes last), so the list order never reaches the learner. The rule warns when hotspots on one visual row (within 10
  percentage points of height) are read right to left, or when a hotspot moved last breaks the reading order. Its
  remedy is to place each hotspot of a row a little lower than the one to its left, because hand-placed hotspots
  rarely get exactly the same height. Numbers as icons are offered only from ImageHotspots 1.11
  (`V-HOTSPOT-ORDER.unorderedWithoutNumbers` for older versions). With numbers (1.11) the list order is kept and only
  hotspots with the default icon get a number, so a list with unnumbered hotspots must follow the image
  (`V-HOTSPOT-ORDER.partlyNumbered`). V-VID-CAPTIONS counts a track only when its kind is subtitles or captions:
  H5P.Video 1.6 does not add a track without a kind, and InteractiveVideo hands its tracks to it
  (`V-VID-CAPTIONS.kindNotSet`). V-IMG-ALT and V-IMG-ALT-LENGTH also check Dialogcards (`dialogs[n].imageAltText`),
  MemoryGame from 1.2 (`cards[n].imageAlt`, `cards[n].matchAlt`; 1.1 has no alt-text fields, and 1.2 gained them in
  patch 1.2.6), Collage (`collage.clips[n].alt`) and a shown QuestionSet cover from 1.21
  (`introPage.backgroundImageAltText`). These have no decorative flag, so an empty alt text is an error to fix or
  acknowledge. V-HEADING-ORDER reads the reading texts of an H5P.Column (every InteractiveBook chapter) as one
  outline. V-COLOUR-WORDS leaves only a BranchingQuestion's choice texts to V-BRANCH-COLOUR. PED-H07 does not report a
  task's switch that its QuestionSet, CoursePresentation or InteractiveVideo forces on with `override.* = "on"`.
  PED-H06 merges alternatives that lead to the same node and computes the best path on from each node on no cycle only
  once. A case without loops is therefore counted exactly as long as it is at most 500 nodes deep and fits the 20
  000-expansion budget, which in practice limits only the search inside loops; past either bound PED-H06 reports no
  count rather than a guess. Message numbers are written per locale (`11,5` and `1 500` in nn and nb), and
  PED-H01/PED-H02 round minutes up to a tenth, so a message never contradicts its threshold. Findings stay keyed on
  the same (ruleId, path) for unchanged content.

### D-074 · Publishing: server re-validation, acknowledgements and concurrency
- **Context:** `PROD-003` and `UD-022` let an author publish despite an error with a recorded reason, raised again
  after 14 days. D-066 waited for this flow.
- **Decision:** `GET /api/content/:id/findings` returns the findings and which errors are acknowledged.
  `POST /api/content/:id/publish` takes the `updatedAt` it checked and acknowledgements `{ruleId, path, reason}`;
  the server validates the stored content again and never trusts the client's findings. An error is covered by an
  acknowledgement for the same rule and path younger than 14 days, or by one in the request; acknowledging something
  that is not a current error is a 400; remaining errors are 409 `hvl:publish-blocked`. The status change, the new
  acknowledgements and an audit event (rule IDs only, no reason text, `DATA-007`) are one transaction conditional on
  `updatedAt` (409 `hvl:content-changed`). `POST …/unpublish` returns an activity to draft. Saving an activity that is
  already published runs the same gate. Only those who may edit (H5P-006) may publish.
- **Consequences:** Acknowledgements keyed on a path ask again when list items move; that fails safe.
- **Amendment (2026-10-23, W3):** every save of an existing activity increases `H5PContent.version` (the inventory
  used to say "on structural change"; since D-093's 2026-10-29 amendment only a structural save does); a refused
  save of a published activity is 409 `hvl:published-save-blocked` with the findings, and nothing is saved; findings, publish and unpublish answer 404 when the person may not view
  the activity and 403 `hvl:edit-not-allowed` when they may view but not edit; unpublish clears `publishedAt`, and
  publishing an activity that is already published validates again and moves `publishedAt` to now.
- **Amendment (2026-10-24, review fixes F-01, F-02):** the save gate validates what the editor will store, not the
  request: HVL's sub-content policy and Lumi's semantics enforcer run on copies of the request first
  (`apps/server/src/content/savedForm.ts`), so markup the sanitiser removes (e.g. an alt text that is only
  `<style>…</style>`) is judged as removed. A save of an existing activity (gate, Lumi's write, version count) and a
  publish (from its read to its commit) each hold the activity's Redis lock `hvli:content:write-lock:<contentId>` with
  the ID in lower case (`apps/server/src/content/ContentWriteLock.ts`, `writeLockKey`; lease 60 s, wait 30 s, then
  409 `hvl:content-changed`), because the save passes the ID as its URL spells it and the publish passes the stored
  ID; so a publish can no longer commit between the gate's status read and Lumi's write. A PostgreSQL lock was
  rejected because it would hold a pooled connection through the whole Lumi save, which needs connections from the
  same pool. Residual risk: if the gate's read and Lumi's write of the parameters were more than the 60-second lease
  apart, a publish could commit in between; only database reads and semantics walks lie between them, no file
  transfer. While Redis is unreachable, the client's offline queue holds the lock command, so a save or publish waits
  for Redis, as the Redis-backed session on the same request already does; it is refused only on an error answer
  from Redis. The saved form repeats the editor's cleaning steps;
  `apps/server/test/content/publishedSaveRealTypes.int.test.ts` compares it with what the editor stores, so a new
  step in `HvlH5PEditor`'s save must be added to `savedForm.ts` as well.
- **Amendment (2026-10-24, final review F1, F3, F4, F5, NEW-6):** a published activity with an error that has no
  acknowledgement that holds (it ran out, or the error is new to a later rule; the findings show both as
  `acknowledgement: null`, so the note names neither) offers **Grunngje på nytt** on **Sjekk og publiser**, next to
  **Gjer om til utkast**: the publish dialog, labelled for new reasons, which sends the same `POST …/publish` (W3:
  it validates again and moves `publishedAt`). With nothing to explain it offers only **Gjer om til utkast**.
  Publish and unpublish share one button element, so keyboard focus stays on it when the status changes, and after
  a publish or new reasons focus is put on it again, since **Grunngje på nytt** goes away once every error has a
  reason; unpublishing runs one request at a time (`aria-disabled` while it runs;
  `apps/web/src/features/activity/CheckPanel.tsx`). The refusal of such a save no longer blames the change:
  `error.publishedSaveBlocked` and the editor page's `page.editor.blockedSave` say that some errors have no reason
  that holds, that a reason holds for 14 days, and how to fix, explain or unpublish; the editor page lists the
  errors in its error summary, each with «Gå til feltet»
  (`apps/server/test/h5p/editorBlockedSave.browser.int.test.ts`). The Canvas page has no **Sjekk og publiser** tab
  (`LTI-006`), so in Canvas the editor says `page.editor.blockedSaveCanvas`: fix the errors and save again, or
  explain them on the activity's page in HVL Interaktiv, which needs a Feide login.
- **Amendment (2026-10-24, second verification V2-ED-4, SEC2-1, V2W-1, V2W-2):** the F3 amendment's refusal texts
  offered «Grunngje på nytt» for every refused save. Sjekk og publiser checks the stored version, and a refused save
  stores nothing, so an error that the change itself adds is never listed there and «Grunngje på nytt» cannot explain
  it; the publish request would refuse a reason for it too. `error.publishedSaveBlocked`, `page.editor.blockedSave`
  and `page.editor.blockedSaveCanvas` (nn, nb, en) now say so by case: fix the errors and save again; an error that is
  also in the published version can be explained with «Grunngje på nytt» (a reason holds for 14 days); an error new
  in the change can be explained only by publishing: in the portal, «Gjer om til utkast», save, and publish with a
  reason; in Canvas, it must be fixed while the activity is published
  (`apps/server/test/h5p/render/blockedSaveTexts.test.ts`). On the tab itself, a `hvl:content-changed` answer to the
  dialog now reloads the activity as well as the findings, so `renew` compares the two of one moment again; and when
  the control that had focus goes away (**Grunngje på nytt** behind its dialog, **Sjekk på nytt** after a retry that
  worked), focus moves to the main action instead of `body` (`apps/web/src/features/activity/CheckPanel.tsx`,
  `apps/web/test/features/CheckPanelFocus.test.tsx`).

### D-075 · Notice dismissals are stored per user
- **Context:** `PROD-011` remembers the formative-use notice's dismissal per user; `User` has no preference fields and
  the Redis session ends at logout.
- **Decision:** A table `NoticeDismissal(userId, noticeId, noticeVersion, at)`; a new notice version is shown again.
  `GET /api/me` and `PUT /api/me/notices/:noticeId`. Learners never see these notices, so no learner data is added.
- **Consequences:** New rows in `docs/privacy/DATA-INVENTORY.md`; deleted with the account.
- **Amendment (2026-10-24, review fix F-03):** `PUT /api/me/notices/:noticeId` refuses a `version` above
  `NOTICE_VERSIONS[noticeId]` with 400 `error.badRequest`, so a stored version always fits the INTEGER column and can
  never hide a later version of the notice in advance; an older version is stored as sent (a page left open).

### D-076 · The web app's own typed translations
- **Context:** UI strings exist in `nn`, `nb` and `en` only (CLAUDE.md). The server's messages are typed from
  `nn.json` (D-046). next-intl adds routing and middleware that D-068 does not use.
- **Decision:** `apps/web/src/i18n/` has the same typed `t()` and `locales/{nn,nb,en}.json` (locale-parity checked);
  the locale comes from Express's `x-hvli-locale` header (session or launch locale, else `nn`).
- **Consequences:** No next-intl dependency; one key style across server and web.
- **Amendment (2026-10-24, final review WEBSEC-2/F2, NEW-3, WEBA11Y-1/DOC-2):** the locale is the launch's, else an
  allowlisted `?lang=` (`nn`, `nb`, `en`; any other value or a repeated parameter is ignored), else the portal
  session's, else `nn` (`apps/server/src/web/webRoutes.ts`). The web app's **Hjelp** and **Personvern** links carry
  the page's locale (`apps/web/src/config/paths.ts` `infoHref`), and so does **Hjelp** on the server-rendered pages
  (`apps/server/src/http/pages/htmlPage.ts`), because inside Canvas they open a new tab without the launch, and
  portal sessions are always Nynorsk; without it the nb and en privacy notices (`DATA-006`) were unreachable. Every
  page but the start page now has its own title, "<page> – HVL Interaktiv" (WCAG 2.4.2,
  `apps/web/src/i18n/pageTitle.ts`); the start page is titled "HVL Interaktiv", and the activity page is titled
  "Aktivitet – HVL Interaktiv" until the activity has loaded, then "<activity's title> – HVL Interaktiv". Tests:
  `apps/server/test/web/webChrome.browser.int.test.ts` (an English launch's links open English pages; each route's
  title), `apps/web/test/features/ActivityView.test.tsx`.

### D-077 · API schemas in `packages/api-contract` and an OpenAPI document
- **Context:** `DOC-012` (moved from S3) asks for zod request and response schemas and an OpenAPI document at
  `/api/docs` in development. The web app becomes the first client of the API.
- **Decision:** `packages/api-contract` holds the zod schemas the server validates with and the web app types against.
  The OpenAPI 3.1 document is built from them with zod 4's own `z.toJSONSchema`, served at `/api/docs` when
  `NODE_ENV` is not `production`, and a test checks that every `/api` route is listed.
- **Consequences:** No OpenAPI library is added.

### D-078 · Real H5P libraries from GitHub at pinned commits
- **Context:** hub-api.h5p.org and github.com's web pages are unreachable from the build environment (Q7), but `git`
  reaches public GitHub repositories. Without real content types, `UD-003`, `UD-011` and `UD-030` would be tested
  on stand-ins only, and R-01 (D-047) stays open.
- **Decision:** `tools/h5p-libraries` (`npm run h5p:fetch-libraries`) clones each library's repository at a commit
  pinned in a committed manifest (repository, tag, commit SHA), resolves `library.json` dependencies recursively,
  builds libraries whose built files are not committed (`npm ci --ignore-scripts` and their build script), and packs
  one `.h5p` per content type with our own example content into the gitignored `apps/server/var/h5p-real/`. The
  packages are installed through the admin package import, so the S2 package checks run on them. Library files are
  not committed (Q10 stays open); synthetic libraries remain for unit tests.
- **Consequences:** Versions can differ from what the Hub serves; the Hub packages (D-042) replace them when Q7 is
  resolved. A type that cannot be assembled stays synthetic and is listed in PROGRESS. `SPEC-DEVIATION`: `H5P-003`
  seeds from packages downloaded from the Hub; these are built from H5P's own repositories at pinned commits and
  serve development, tests and CI until the Hub is reachable.
- **Amendment (2026-10-23, probe 1):** the H5P registry (`github.com/h5p/h5p-registry`, pinned) maps machine names to
  repositories. The resolver follows required dependencies and, as optional, the sub-content types each library's
  semantics offers (without them InteractiveBook could not save its own pages): 120 libraries, 23 of them built
  with webpack; 39 offered old versions are skipped and listed in the manifest (their dependencies are not in the
  registry, or they need a build without a lockfile). Three libraries have no matching release tag and are pinned to
  a reviewed commit (D-022 rule). Network errors are retried and never cause a skip. Builds run outside the repository, because a library's
  build otherwise picks up this repository's TypeScript configuration. Installing the first real package showed
  that S2's narrowed `contentWhitelist` (SEC-002) also applied to library folders through Lumi's
  `libraryWhitelist`, so every real package, from GitHub or the Hub, was refused for its icon fonts:
  `libraryWhitelist` now adds `eot ttf woff woff2 otf` (library folders only; content files keep the SEC-002 list).

- **Amendment (2026-11-25, D-143):** the tool holds a repository address, a machine name, a version, a ref and a
  commit to fixed forms before any of them reaches git or a folder name (`tools/h5p-libraries/sourceRules.mjs`):
  for the registry's addresses, for the names and versions in fetched `library.json` and `semantics.json` files,
  and for every line of the pin list when it is read. A repository is `https://github.com/<owner>/<name>`.

### D-079 · What S4 verifies automatically and what HVL records by hand
- **Context:** `NFR-003` names the last two versions of four browsers and three screen readers; `UD-031` asks for
  dated manual results. The build environment has Chromium only and no assistive technology.
- **Decision:** CI runs the axe suite and the browser checks in Chromium. `docs/accessibility/manual-test-protocol.md`
  scripts the manual tasks and the browser/assistive-technology matrix; HVL/ALU record dated results in
  `docs/accessibility/results/`. The S4 gate lists what remains manual.
- **Consequences:** Firefox, Safari, Edge and the screen-reader results stay open until HVL runs the protocol.
- **Amendment (2026-10-24, final review DOC-7):** `docs/TRACEABILITY.md` lists `UD-031` and `NFR-003` as "tested"
  because `apps/server/a11y/accessibilityDocs.a11y.test.ts` carries their IDs. That test checks that the protocol,
  the matrix and the results README agree with each other, and it passes while no result is recorded. We accept
  this mechanical status and do not give spec-trace a special case for the two. The traceability legend defines
  "tested" as "at least one test title carries the ID". `spec:trace --check --done-through=S4` must still count
  both as covered, because this decision leaves their manual results to HVL and outside the S4 gate. A status kept by
  hand inside the generator would be a second record of what PROGRESS already tracks, and nothing would clear it once
  HVL records results. The open work is the unchecked S4 item "First manual run of the protocol and the matrix" in
  PROGRESS.md. The matrix (§1, §3), the Evaluator Guide (§2, limitation 15) and `tools/spec-trace/README.md` say
  what "tested" means for these two.
- **Amendment (2026-11-05, S6 step 6: the conformance report, `UD-040`):** the split of this decision continues
  inside `docs/accessibility/WCAG-CONFORMANCE-REPORT.md`, which `npm run a11y:report` (`tools/a11y-report/`) writes
  with one section for each WCAG 2.2 Level A and AA success criterion: 56, counting 4.1.1 *Parsing*, which WCAG 2.2
  marks obsolete but WCAG 2.1 and EN 301 549, on which the Norwegian regulation rests, still list.
  - **Generated parts:** per criterion, how it is tested (the axe rules that carry the criterion's tag in the
    axe-core that `@axe-core/playwright` runs, under the suite's own tags, without the rules axe excludes by default;
    our own checks by requirement ID and suite file), which views, the result of the last full run of
    `npm run test:a11y`, links to the tests, the manual protocol's steps and §7 checks for it, and the upstream
    entries of `apps/server/a11y/support/upstreamRegister.ts` it concerns, with their issue links (none filed yet,
    D-112). Also a summary table, the dated manual results in `docs/accessibility/results/`, the register in full,
    and an appendix of the last run. The mapping from criterion to our checks is data in the tool, reviewed like
    code; a protocol step it names must exist in the protocol, or the generator stops.
  - **Manual parts:** text between `<!-- manual:start <id> -->` and `<!-- manual:end <id> -->`: per criterion the
    verdict (*Supports*, *Partially supports*, *Does not support*, *Not applicable* or *Not yet determined*) and the
    manual evidence; and the scope, the assistive-technology runs, the cognitive review, the barriers axe cannot see
    and the notes for the uustatus.no statement. The generator copies each block as it is; it stops on a broken,
    duplicate or unknown marker, a missing verdict line or an unknown verdict instead of dropping or guessing text,
    and seeds a missing block with *Not yet determined* and *Not yet tested by HVL*. No verdict is derived from the
    automated results: axe and our checks find only part of the barriers (the protocol's §1), so a *Supports* from
    them would overstate; the summary table copies the verdict people wrote.
  - **Determinism:** a run enters through a distilled, committed summary, `docs/accessibility/automated-run.json`
    (`--from-run=<dir>` reads Vitest's JSON report and the axe JSON lines of `A11Y_REPORT_DIR`; `--run` runs the
    suite first and needs `npm run build`). The report carries no time except the run's date and commit from that
    summary, so regenerating an unchanged tree gives the same file, and `--check` fails when the committed report
    differs from what its sources give: the gate's «regenerates the automated parts unchanged» (D-113). A new test
    file whose title opens with a mapped ID, a new suite or a new register entry therefore needs a regeneration in the
    same commit, as `docs/TRACEABILITY.md` does.
  - **Alternatives considered:** (a) reading the raw run outputs on every regeneration: a fresh checkout could not
    regenerate the report, and two runs never give the same file; (b) one table for all criteria: the manual blocks
    need a place per criterion; (c) a status kept in spec-trace: rejected above for `UD-031`, for the same reason.
  - **Consequences:** `UD-040`'s tests (`tools/a11y-report/test/`, `[UD-040]`) are its document check under D-113:
    the manual blocks survive a regeneration byte for byte, two regenerations give the same file, every criterion is
    listed and the committed report's blocks parse. HVL's evaluation of each criterion stays open until HVL acts.
- **Amendment (2026-11-05, S6 step 6 review of the `UD-040` generator):** the review found four ways in which the
  report could say more than is true. They are closed as follows.
  - **A failed file is a failure.** Vitest 5 reports a file whose hook (`beforeAll`, e.g. the browser or the services
    not starting) or import failed as `failed`, with its tests `skipped` or none at all; the summary then said
    "0 failed". The summary (format 2) now records such files in `failedFiles`, the report names them in the run's
    header, in the criterion lines of their checks and in appendix A, and `--from-run` exits 1 for a failed run, as
    `--run` does. A run is "clean" only when `git status --porcelain` shows nothing, untracked files included,
    since an untracked test or source file changes what ran.
  - **Only the whole suite is "the last full run".** `--from-run` and `--run` refuse, writing nothing, a run that
    lacks a suite file with running tests (a run of one file or a filtered folder), and a run with two suite files
    of the same path. Files are keyed by their path under `apps/server/a11y/`.
  - **No HVL verdict without a dated HVL evaluation.** A criterion block whose verdict is not *Not yet determined*
    needs the line `**Evaluated by HVL:**` beginning with a date (`YYYY-MM-DD`), and a block holds one verdict line
    only; otherwise the generator stops. So the summary's «Verdict (HVL)» column never shows a verdict that no dated
    evaluation stands behind, nor one of two contradicting lines.
  - **No text is lost to a marker the parser does not see.** Markers are found whatever their letter case (a
    `<!-- Manual:start … -->` stops the generator instead of its block being rewritten as generated text), and the
    composed report is read back before it is returned: it must give exactly the blocks that went in, byte for byte.

### D-080 · H5P markup barriers: repaired in the page where we can, registered where we cannot
- **Context:** `UD-030` lets CI fail on any serious or critical axe violation on every route and inside each type's
  iframe. The suite found such violations in H5P's own markup (player, editor and the content-type list): empty
  links, `role="tab"` items inside `<li>`, inputs without labels, drop zones with `aria-label` but no role. They come
  from the pinned upstream libraries (D-078), which we do not fork; `UD-040` already expects known upstream
  limitations to be listed with links.
- **Decision:** Barriers that a local, attribute-only change can remove without changing behaviour are repaired at
  run time inside H5P documents by `packages/hvl-h5p-theme/src/a11yRepairs.js`, loaded like `feedbackPrefixes.js`
  into player and editor iframes: it adds names, roles and labels, and re-applies them when H5P rebuilds the markup
  (MutationObserver). It never removes H5P's own handlers, focus order or content. Every barrier the suite still
  finds is an entry in `apps/server/a11y/support/upstreamRegister.ts`, matched by rule and markup, with the reason and
  a link to the upstream source at the pinned commit; an entry that stops occurring fails the suite, so the register
  cannot hide a fixed problem or a new one. `SPEC-DEVIATION`: `UD-030` says CI fails on any serious or critical
  violation; registered upstream violations are reported in every run but do not fail CI. Our own pages (the web app
  and the server-rendered pages) have no registered entries.
- **Consequences:** The register is the list for the `UD-040` conformance report (S6) and for issues to file
  upstream. A library update (D-078) re-runs the suite: a repair that no longer matches shows up as a new failure.
- **Amendment (2026-10-24, repairs):** `a11yRepairs.js` repairs eight barriers, each read against the pinned upstream
  code. (1) CoursePresentation's progress bar becomes a list of links (`role="list"`/`"listitem"`, the current slide's
  link `aria-current="step"`, a link without text named by its part's `aria-label`, the slide title). The parts keep
  that `aria-label`, which H5P.Tooltip shows, so they cannot become presentational for a valid tab structure.
  `aria-selected` is dropped from the list items, and so is the summary slide's `aria-controls`, which points at no
  element (cp.js creates that slide without an index, `id="slide-undefined"`). The slides, which H5P writes as the
  `role="tabpanel"` of those tabs, become groups still named by their part. The links keep H5P's roving tabindex: one
  of them is in the Tab order and the arrow, Home and End keys move between them, which the list no longer announces
  (manual protocol §8). (2) DragText's drop zones get `role="group"`, not `button`, because a dropped word (a button)
  sits inside them. (3) The score-range "to" field is labelled by the column heading, the row's "from" value and the
  dash, for example "Poengområde* 51 % –" in MultiChoice; the "*" is H5P's required marker, which the name of every
  required field in H5P's editor carries ("Tittel*"). (4) The editor's vertical tabs become a list of buttons, the
  open item `aria-current`, because a tab list may not hold the items' remove and order buttons; their forms
  (`<fieldset role="tabpanel">`) lose the role and are native groups. (5) The editor-mode switch becomes a group named
  by its title, the active mode `aria-pressed`. (6) The hotspot picker's copy of the background image gets `alt=""`.
  (7) DragNBar's paste button gets its tooltip text as its name: "Paste", which DragNBar 1.5 leaves untranslated in nn
  and nb (a translation gap to report upstream and to list for `UD-040`). (8) The hub's content-type list becomes a
  group named by its heading. What attributes cannot remove stays recorded. The hub's `nested-interactive` entry (tabs
  and content types) stays in the register: the tabs' focus and Enter belong to the inner link, the hub's CSS lays
  them out by `[role=tab]`, and each content type is a button that holds its own Details button. Two keyboard barriers
  that axe cannot see (WCAG 2.1.1, `UD-006`): QuestionSet's editor-mode switch cannot be used by keyboard (Enter and
  Space do nothing; `tabindex="1"`), and the vertical-tab buttons open with Space only, not Enter.
  `apps/server/test/h5p/a11yRepairs.browser.int.test.ts` holds an `upstream pin:` test for each (DOC-004), so a
  library update that fixes one fails there and this record is updated; both belong on the `UD-040` upstream list. The
  theme sizes CoursePresentation's progress-bar parts to 24 px itself, since they are no longer `[role=tab]`
  (`UD-005`). The theme also removed two register entries: under forced colours it sets the text fill of
  BranchingScenario's controls, so the forced-colours "measurement artefact" entry is gone, and while
  BranchingScenario's guided tour is open the parts it fades are inert (amendment of review THEME-V3 below), so the
  tour entry, whose pattern matched any element, is gone too. No entry may match a bare element
  (`apps/server/a11y/upstreamRegister.a11y.test.ts`). The editor's disabled «Paste» item stays registered in both
  colour modes, after the tour only, because its `opacity: .5` also fades it in a contrast theme (3.94:1). Of the
  register's 15 entries before the repairs, 2 remain. Tests: `packages/hvl-h5p-theme/test/a11yRepairs.test.ts`,
  `apps/server/test/h5p/a11yRepairs.browser.int.test.ts`, `apps/server/a11y/upstreamRegister.a11y.test.ts`.
- **Amendment (2026-10-24, review THEME-V3):** one repair changes focus order. While BranchingScenario's editor tour
  shows a step, H5P fades the rest of the editor (`.tour-fade`: opacity 0.15, `pointer-events: none`) but leaves it
  reachable by keyboard and screen readers, where its text and focus ring are all but invisible. `a11yRepairs.js`
  makes each faded part `inert` for as long as it has the class (marked `data-hvl-inert`, so only those parts are
  given back), as H5P's own `pointer-events: none` intends; the tour's dialog is never inside a faded part. The theme
  no longer keeps the faded parts at full opacity: that hid the spotlight while clicks there still did nothing. axe
  skips inert content, so the tour adds no register entry; the reuse panel with the Paste item is faded too, so the
  Paste entry applies after the tour only (`tour: false`).
- **Amendment (2026-10-24, final review DOC-9):** a third keyboard barrier that axe cannot see (WCAG 2.1.1,
  `UD-006`): ImageHotspots' hotspot position picker (H5PEditor.ImageCoordinateSelector 1.2.7,
  `scripts/image-coordinate-selector.js`) is a `<div>` with a click handler only, with no `tabindex`, no key handler
  and no x or y field, and a new hotspot starts at 50 % / 50 %. A keyboard-only author can add a hotspot but cannot
  move it. Attributes cannot add the missing input, so the barrier stays as H5P wrote it (repair 6 only gives the
  picker's copy of the image `alt=""`); the manual protocol (§8) names it, and it belongs on the `UD-040` upstream
  list with the other two. It has no `upstream pin:` test of its own yet: the repairs' browser test file has 199 of its
  200 lines (`DOC-007`), so the pin needs a file of its own; until it has one, the manual protocol is where the
  barrier is checked.
- **Amendment (2026-10-24, final review DOC-13):** no upstream issue has been filed for any repair or register
  entry. Filing them belongs to the `UD-040` work (S6), from this record and the register. `SPEC-DEVIATION`:
  `DOC-003` asks an `UPSTREAM` tag for a link to the upstream issue; until an issue exists, each tag links the
  library source at the pinned commit (D-078 manifest), and the issue link replaces it once the issue is filed. A
  repair can be removed once a pinned version of its library (version pinned now in brackets) writes itself what the
  repair adds: (a) CoursePresentation (1.28.25) a progress bar that is a list of named links,
  not a tab list of `<div>`s, and (b) slides that are no `role="tabpanel"`; (c) H5P.Components (1.0.99, DragText's
  drop zones) a role on the drop zone; (d) H5PEditor.RangeList (1.0.13) a label on the "to" field; (e)
  H5PEditor.VerticalTabs (1.3.16) no `role="tablist"` around items that hold other buttons and no `role="tabpanel"`
  on their forms; (f) the H5P editor (D-022 commit) a mode switch that is a named group whose active mode is
  pressed; (g) H5PEditor.ImageCoordinateSelector (1.2.7) an `alt` on its copy of the image; (h) H5P.DragNBar
  (1.5.23) a name on the paste button; (i) the hub client (in the H5P editor) a content-type list that is a list of
  items or a named group; (j) H5PEditor.BranchingScenario (1.5.13) a tour that makes the parts it fades inert. A
  repair is removed together with its expectations in `packages/hvl-h5p-theme/test/a11yRepairs.test.ts` and
  `apps/server/test/h5p/a11yRepairs.browser.int.test.ts`, and `npm run test:a11y` must then still pass. A register
  entry needs no such condition: an entry that stops occurring fails the suite (Decision above).
- **Amendment (2026-10-24, final review DOC-13, tests of (j)):** repair (j), the tour, is not tested in the two
  files the amendment above names. Its expectations are in `packages/hvl-h5p-theme/test/a11yRepairsTour.test.ts` and
  `apps/server/test/h5p/branchingTour.browser.int.test.ts`, and the axe scan of the BranchingScenario editor with the
  tour open is in `apps/server/a11y/axeEditor.a11y.test.ts`. Removing (j) removes or adjusts those.
- **Amendment (2026-10-24, pin):** the position picker now has its `upstream pin:` test,
  `apps/server/test/h5p/upstreamPins.browser.int.test.ts`, so the DOC-9 amendment's "no `upstream pin:` test of its
  own yet" no longer holds. The pin presses arrow keys, Enter and Space on the picker in the real editor and expects
  the hotspot not to move, then clicks as a positive control; a library update that gives the picker keyboard input
  fails it.
- **Amendment (2026-10-24, final review DOC-13 and NEW-1: repair (k) and the editor's own file):** the repairs are
  now two files, one per surface, loaded in this order into every H5P document after `feedbackPrefixes.js`
  (`apps/server/src/h5p/h5pAssets.ts`). `packages/hvl-h5p-theme/src/a11yRepairs.js` repairs the content types'
  markup: (a) to (c) of the DOC-13 amendment and (k) below. `packages/hvl-h5p-theme/src/a11yEditorRepairs.js`
  repairs H5P's editor, its widgets, DragNBar, the hub's list and BranchingScenario's tour: (d) to (j), so it is
  also the file that makes the tour's faded parts inert (amendment of review THEME-V3), which the Decision and the
  earlier amendments credit to `a11yRepairs.js`. The jsdom tests follow the split: (a) to (c) and (k) are in
  `packages/hvl-h5p-theme/test/a11yRepairs.test.ts`, (d) to (i) in
  `packages/hvl-h5p-theme/test/a11yEditorRepairs.test.ts` (not in `a11yRepairs.test.ts`, as the DOC-13 amendment
  says), and `a11yRepairsTour.test.ts` loads `a11yEditorRepairs.js`. A ninth barrier is repaired, (k):
  H5P.Question (1.5.47, `scripts/explainer.js`) writes the title of the explanation shown after a check (DragText's
  "Forklaring") as `role="heading"` without the `aria-level` that ARIA 1.2 requires (axe `aria-required-attr`,
  critical). `a11yRepairs.js` gives it level 2, because the player document has no heading of its own and the page
  around it gives the activity's title as its `h1`. It can be removed once a pinned H5P.Question writes a heading
  level itself; it is removed together with its case in `a11yRepairs.test.ts`, and the axe scan of DragText
  answered (`apps/server/a11y/axeContentTypes.a11y.test.ts`) must still pass. No upstream issue is filed for (k)
  either.
- **Amendment (2026-10-24, final review NEW-4: CoursePresentation's bar):** the 24 px progress-bar parts of the
  repairs amendment above lay over CoursePresentation's footer. The bar (`.h5p-cp-navigation`) is 3 % of the
  player's height, 5 px at 320 CSS px wide, and the parts' links (`z-index: 3`) covered «Vis sidemeny», «Neste side»
  and «Fullskjerm» at 320 and 640 px wide, so a pointer could not press them (WCAG 1.4.10, 2.5.8). A taller bar
  alone was clipped by the player's `overflow: hidden`. Outside full screen the theme now gives the bar room and the
  player grows by what that adds: `.h5p-wrapper` is `content-box` with `padding-bottom: max(0px, 24px - 1.6875%)`
  (CoursePresentation 1.28 keeps its height at 9/16 of its width, so 3 % of the height is 1.6875 % of the width), the
  bar and its parts are at least 24 × 24 px, and the summary slide's part keeps its 2.2em but at least 24 px
  (`packages/hvl-h5p-theme/src/hvl-h5p-theme.css`, with a removal condition).
  `apps/server/a11y/reflowAndMotion.a11y.test.ts` checks with a pointer that nothing covers a footer control at
  320 × 640 and 640 × 320, and `apps/server/a11y/targetSize.a11y.test.ts` measures the parts with every other target
  of the player. Residual: in full screen, which H5P fits to the screen, the bar stays H5P's own. Its parts then
  cover nothing, but on a phone they are 5 to 10 px high, below 2.5.8's size and spacing; `UD-005` is met there only
  through 2.5.8's equivalent-control exception, because the side menu and the previous and next buttons, which the
  theme's 24 px rule for buttons covers, reach every slide. No automated test opens full screen; the manual protocol
  (§8) checks it.
- **Amendment (2026-10-24, second verification V2T-1, V2T-2, V2T-3: CoursePresentation's footer):** the NEW-4
  amendment above is corrected. Its fix gave the bar room, but the footer stayed 7 % of the player's height (11 to
  15 px on a phone) with 24 to 29 px controls, so their top lay under the bar's links and the player's
  `overflow: hidden` cut off their bottom: a pointer reached «Neste side» in 15 × 11 px at 320 CSS px (WCAG 2.5.8,
  `UD-005`). The footer's middle column (20 %) was also narrower than the slide buttons, and the navigation around
  them (H5P.Components 1.0, a size container with `overflow: hidden`) cut 7 to 9 px off each. The sentence "checks
  with a pointer that nothing covers a footer control" was true of one point per control only, and "its parts then
  cover nothing" in full screen was false: there the bar's 5 to 7 px links lay over the top of the footer's controls,
  so no control met 2.5.8 itself and the equivalent-control exception did not apply. Now, in a file of its own,
  `packages/hvl-h5p-theme/src/hvl-h5p-targets.css` (loaded after `hvl-h5p-theme.css`, which keeps the general 24 px
  rule): outside full screen the footer is at least 24 px too and the player grows by both shortfalls
  (`padding-bottom: calc(max(0px, 24px - 1.6875%) + max(0px, 24px - 3.9375%))`, 7 % of a 9/16 height being 3.9375 %
  of the width); the middle column keeps its 20 % but is at least as wide as two buttons, their margins and the slide
  count; in full screen the footer lies above the bar, so each footer control meets 24 × 24 px itself and they are
  2.5.8's equivalent controls for the bar's smaller parts. QuestionSet's dot spacing moved to the same file.
  `apps/server/a11y/support/pointerReach.ts` now tries every pixel of a control and requires the points that reach it
  to span 24 rows and 24 columns; `apps/server/a11y/reflowAndMotion.a11y.test.ts` runs it at 320 × 640, 640 × 320
  and 390 × 844, in the page and in full screen, on the slide where both slide buttons work, and
  `apps/server/a11y/targetSize.a11y.test.ts` measures CoursePresentation's targets at 320 × 640 and 390 × 844. The
  accessibility suite now moves to CoursePresentation's question slide with a real pointer click on «Neste side»
  (`apps/server/a11y/support/views.ts`). The manual protocol (§8) still confirms the slides can be reached in full
  screen on a phone. Remove the rules when a pinned CoursePresentation gives its bar and footer 24 px.
- **Amendment (2026-10-24, second verification V2T-4):** the register guard (`matchesAnyElement`) accepted an entry
  that names only the start of a class or id (`class="h5p-`), which also matches a class H5P never writes. It now
  extends each class or id the pattern starts with an unknown name and treats a match as a catch-all; register
  entries name their classes whole (the hub entry's `class="h5p-hub-media` is now followed by `[ "]`, the space or quote
  that ends the name). Tests:
  `apps/server/a11y/upstreamRegister.a11y.test.ts`.
- **Amendment (2026-10-24, second verification V2D-5):** `DOC-003` asks an `UPSTREAM` tag for an issue link and
  when it can go. Two kinds of tag added in S4 had neither. `SPEC-DEVIATION`: as for the repairs (DOC-13 amendment),
  no issue is filed for them, and the pinned source stands in for the issue link. (a) Workarounds name their removal
  condition in the tag: the second `replaceState` for Next.js's router (`apps/web/src/features/lti/ltikFromAddress.ts`,
  until a pinned Next.js no longer writes its start-up `canonicalUrl` back) and the error answer to
  BranchingScenario's tour flags (`apps/server/src/http/routes/userDataRoutes.ts`, until HVL keeps author UI flags or
  H5P's editors stop letting the server's answer override localStorage). (b) Tags that record how pinned upstream
  code works, not a bug (where an editor keeps its widgets, how a tour is shown,
  `apps/server/src/h5p/render/client/editorFields.js` and `editorFieldReveal.js`), go when a pinned version changes
  that behaviour; each file's header says so once, and the browser tests in its `Tests:` line then fail.
- **Amendment (2026-10-24, S4 gate: what the CoursePresentation footer fix leaves):** two residuals of the V2T-1 fix,
  found by its fixer and not covered by a test. (1) The footer's middle column is at least as wide as two slide
  buttons, their margins and a slide count of about «10 / 12» in the default font; a presentation with 100 slides or
  more on a 320 px phone can again lose a few pixels of the slide buttons to H5P.Components' `overflow: hidden`
  (`UD-005`). The pointer test uses the four-slide example. (2) At phone width the bottom 2 to 3 px of a footer
  button's focus ring are clipped by the player's `overflow: hidden`; the ring stays visible on the other sides and
  the control is not hidden, so WCAG 2.4.7 and 2.4.11 hold (`keyboardFocus.a11y.test.ts` passes). Both are items for
  the manual protocol's next run and for the S6 conformance report (`UD-040`).
- **Amendment (2026-10-28, S5 probe P1):** without a start image, H5P.BranchingScenario 1.10 shows its default start
  and end pictures with no `alt` attribute (WCAG 1.1.1). The pictures are decorative, so the page repair gives them
  `alt=""`, and the upstream register records the barrier. H5P.Video's "Video source is missing." and
  H5P.ImageHotspots' "Missing required background image" are English text written by the libraries themselves
  (H5P.Video overwrites any `l10n` it is given), so they go into the register too; V-PLACEHOLDER (D-086 as amended)
  keeps an activity in that state from being published by mistake.
- **Amendment (2026-10-29, S5 W2a):** BranchingScenario's default pictures are now repaired (`alt=""`), so the upstream register names them in its header among the page repairs, still to be reported upstream for the conformance report (UD-040), rather than as an entry: an entry that no longer occurs would fail the suite. The two English library texts are entries in the register's `UPSTREAM_ENGLISH_TEXTS`, pinned by a test against the libraries' code.

### D-081 · One Node.js system with Lumi's H5P server half; an official PHP server half was considered and not chosen
- **Context:** H5P has a browser half (Core and the editor client) and a server half (storing content, installing
  libraries, the editor's AJAX, the Hub). We run H5P's official browser half unchanged (Core `1.28.0`, editor commit
  `ab2daa18`, D-022) and Lumi's Node.js server half, `@lumieducation/h5p-server@10.0.4` (D-002), which was built for
  Core 1.27. That costs us adapters: the config factory's Core 1.28 and `hub-api.h5p.org` settings, the 15-character
  `local_id` and the non-200 `/v1/sites` answer (spec 01 §1), Daylight's CSS that Lumi leaves out of the asset lists, our
  own Edit check before Lumi renders the editor (D-069), our own file security for CVE-2025-7062, which is Lumi's, not
  H5P's (D-003), and S6's data-subject tool deleting learner state through the storage (Lumi's
  `deleteAllContentUserDataByUser` deletes the acting user's data). The owner asked (2026-10-24) whether the H5P part could run on H5P's official server half in
  PHP instead, beside our Node.js system. That half is `h5p-php-library` with `h5p-editor-php-library`: a library, not
  a server; a host implements dozens of framework functions (about 60 in `H5PFrameworkInterface`, plus the editor's
  storage and AJAX interfaces) for its database, files, users and permissions, as the Moodle, WordPress and Drupal plugins do.
- **Decision:** Keep one Node.js/TypeScript system with Lumi's server half. Reasons:
  (1) Sign-in and permissions stay in one process. The ltik travels as a Bearer header in a cookie-less Canvas frame
  and lives in memory only (LTI-003, D-069); Feide sessions, CSRF and the View/Edit decisions (D-066) are made in one
  place. A PHP half would need every H5P request's identity and rights handed across a second service, a new
  security seam inside exactly the frames S3 and S4 hardened.
  (2) Privacy is enforced in one place: learners as HMAC pseudonyms (DATA-002), the yearly purge (DATA-003), the data
  inventory checked against one schema (DATA-001), *k*-suppression (INS-006). A PHP half would store learner state
  in its own tables and on local disk by default (`H5PDefaultStorage`), so each rule would be built and checked twice.
  (3) One language, runtime, deployment and set of checks for HVL IT to run, and one test suite.
  (4) The validator (D-073), the publish flow (D-074), the læringsdesign studio (S5) and the grade bridge (S6) read and
  write H5P content directly, inside the same transactions and locks (D-074's write lock).
  (5) The browser half, where H5P's behaviour and markup live, is already H5P's own. The accessibility barriers are in
  the content types and Core (D-080) and stay with either server half, and so does Core writing unescaped markup
  (D-039, D-070).
  (6) Lumi's server half works with Core 1.28 and the ten real types under these adapters (D-047), and a browser test
  replays them after every library change (D-078). A PHP half would mean redoing most of S2–S4's H5P work
  (D-035…D-080: permissions, upload security, the ten types, the editor in Canvas, the strict page policy, file grants).
- **Lumi's state (checked 2026-10-24):** npm's latest is still 10.0.4 (2025-03-08), but the repository's `master` is
  active: about 620 commits since that release, the newest on 2026-10-13. Unreleased changes that concern us:
  "buffer sanitizer and malware scanners and many other improvements in file security checks" (#4600, 2026-09-06),
  "accept SVG uploads with an XML prolog" (2026-10-04) and "reject packages with unsatisfied library dependencies"
  (#4625, 2026-10-06). Recheck: `npm view @lumieducation/h5p-server time` and the repository's commit log.
- **Consequences:** We keep carrying the adapters and the security work above, each marked `UPSTREAM:` or
  `SPEC-DEVIATION:` in code. S6 adds a checklist item: ask Lumi's maintainers for a release, or review and pin a Lumi
  commit built from source as D-022 pins the editor (a change to the CLAUDE.md invariant "h5p-server@10.0.4", so it
  needs its own decision and the full gate), then remove the adapters it makes unnecessary; report our fixes and the
  D-080 barriers upstream to Lumi and H5P.
- **Revisit when:** Lumi's repository has no commit for 12 months; a serious security flaw in Lumi can be neither
  fixed nor contained in our code; a Core version Lumi cannot support becomes necessary; or HVL decides to run regular
  H5P (h5p.com or a Moodle or WordPress installation) and give up the HVL-specific parts.

### D-082 · The studio's content pipeline: files in `content/`, loaded and checked at start-up
- **Context:** Spec 04 puts the phase labels, the guide, the patterns and the portfolio template in files that ALU edits
  without code (`PED-001`, `PED-011`, `MAPPE-002`). The web app reads no files (D-068), and the server already loads
  the hint thresholds from `content/` at start-up and refuses a bad value by name (D-073, `config/validationContext.ts`).
  ALU has not yet confirmed the proposals in `docs/reference/proposals/`.
- **Decision:** The studio's content lives in:
  - `content/laeringsdesign/phases.yaml`: the proposal (`status: proposed`), plus each phase's pedagogical purpose
    and Canvas placement for the phase matrix (spec 04 §3). The recommended patterns per phase come from the
    patterns' own `phase` field, so the matrix and the catalogue cannot disagree.
  - `content/laeringsdesign/references.yaml`: reference key → the full reference, with a `verify` flag until ALU has
    checked it.
  - `content/laeringsdesign/guide.{nn,nb,en}.md` (D-083).
  - `content/laeringsdesign/patterns/<id>/pattern.yaml` and `skeleton.json`, or `skeleton.<type>.json` for a pattern
    with two content types (D-084).
  - `content/mappe/template.{nn,nb,en}.md` and `content/mappe/criteria.{nn,nb,en}.yaml` (D-094).

  The server loads all of it once at start-up, checks it with strict zod schemas and freezes it; any error stops the
  start with a message that names the file and the key, as D-073 does. The checks:
  - every text exists in `nn`, `nb` and `en`; unknown and repeated keys are refused;
  - the three guides have the same headings (by level and order), markers and citation keys in the same order;
  - the three templates have the same template variables, and the three criteria files the same criteria IDs;
  - every reference key cited by a guide or a pattern exists;
  - every skeleton names its main library with a version (`H5P.X a.b`) that the pinned library list of D-078
    contains.

  `npm run content:check` runs the same loader without starting the server; CI runs it, and lint-staged runs it when
  a file under `content/` is staged. The web app gets the content as read-only JSON from `/api` routes. While
  `phases.yaml` says `status: proposed`, the studio pages show a banner saying the texts are a draft awaiting ALU.
- **Consequences:** Renaming a label is a content change (`PED-001`). A library that is pinned but not installed makes
  its patterns unavailable at runtime (D-085), not a boot failure. The shared YAML error reporting moves out of
  `validationContext.ts` into the new loader's folder, `apps/server/src/learningDesign/content/`.
- **Amendment (2026-10-29, S5 W2a):** skeleton versions are checked by `content:check` against the installed libraries' own semantics (the main library is the newest installed minor; each sub-content is a version its field offers), which CI runs after `h5p:fetch-libraries`. The server's start-up checks only the `H5P.X a.b` form, not the pinned list; a skeleton naming a library that is not installed is answered 409 `hvl:pattern-unavailable` at creation instead.
- **Amendment (2026-10-29, S5 integration of the accessibility suite):** a reference in `references.yaml` states the
  language it is written in (`language`, a language tag such as `nb`; English when left out, as most research is),
  the contract's `Reference` carries it, and the guide and pattern pages give the reference's text that `lang` when it
  differs from the page's (`UD-010`, WCAG 3.1.2): on a Nynorsk page an English reference was read with Norwegian
  pronunciation. A malformed tag is refused by `content:check`. `mogelvang2025` is in Bokmål and says `nb`.

### D-083 · `SPEC-DEVIATION` PED-002: the guide is CommonMark Markdown, not MDX
- **Context:** `PED-002` puts the guide in `guide.{nn,nb,en}.mdx`. MDX is compiled to JavaScript, so a content file
  becomes code: ALU could break the build or run script, and the web app bans `dangerouslySetInnerHTML` and reads no
  files (D-068). The guide needs headings, paragraphs, lists, emphasis, links, the "what this means for your activity"
  boxes, citations and the places where the phase matrix and the catalogue go.
- **Decision:** The guide is CommonMark, parsed on the server by `markdown-it` 14.3.3 with `html: false`, into a
  closed tree of nodes: heading, paragraph, list, list item, text, strong, emphasis, link, box, citation and marker.
  React renders the tree; links go through the existing `ExternalLink` component; there is no `innerHTML`.
  Conventions:
  - a line that is only `{{phase-matrix}}` or `{{pattern-catalogue}}` places that component;
  - a blockquote becomes the box, a `<section>` with its own heading «Kva dette betyr for aktiviteten din» (from the
    locale files);
  - a citation is `[@key]`, resolved against `references.yaml`, and the page ends with the references it cites;
  - headings start at `##`, because the page's `h1` comes from the locale files.

  Raw HTML, images, tables, code and links other than `https:`, `mailto:` and same-site paths are refused by the
  loader, naming the file and line.
- **Consequences:** `SPEC-DEVIATION` in spec 04 (`PED-002`, `PED-011`) and CLAUDE.md §2 ("ALU-editable YAML/Markdown").
  `content/laeringsdesign/README.md` documents the conventions for ALU.
- **Amendment (2026-10-28, S5 probe P5):** `html: false` cannot refuse raw HTML by line: markdown-it then emits no
  HTML tokens, and `<script>` reaches the tree as visible text. The guide builder therefore parses with a fresh
  `MarkdownIt({ html: true, linkify: false, typographer: false })`, only reads the tokens (it never calls `render`),
  and refuses every token type outside its closed allowlist, so `html: true` opens no HTML path:
  - **Allowed:** `heading_open` at level 2 or 3 written with `#` (a setext heading made with `===` or `---` is
    refused, because ALU may mean a rule), paragraph, bullet and ordered list (the start number is ignored), list
    item, blockquote (the box), and inline text, strong, emphasis, link and soft break (rendered as a space).
  - **Refused, naming the file and line:** `html_block`, `html_inline`, image, table, fenced and indented code,
    inline code, rule, strikethrough, hard break, a level-1 or level-4+ heading, `{{` outside a marker line, and
    reference definitions (found in `env.references`; they would silently turn citations into links).
  - **Links:** `md.validateLink` lets every link through and the builder checks the `href` itself: `https:` and
    `mailto:` ignoring case, or a same-site path that starts with `/` but not `//`. A `title` attribute is dropped.
    markdown-it would otherwise drop `javascript:` links silently and let `http:` and `data:image` through.
  - **Lines:** a block uses `map[0] + 1`; an inline token uses its paragraph's start line plus the line breaks
    before it, which is exact unless a link destination spans lines, so such a link is refused.
  - **Prose:** an ALU author who writes `<` before a letter gets an error and writes `&lt;` instead.
- **Amendment (2026-10-29, S5 W1a):**
  - **No guide yet:** the three guide files are optional until written: all three absent is "no guide yet" (the guide
    route answers no nodes and no references, so the contract's `Guide.nodes` may be empty, and the page shows the
    phase matrix and the catalogue alone); one or two present is an error naming each missing file.
  - **Markers:** each marker stands exactly once in each language, since the page shows each component once and the
    catalogue's section `id` must be unique; a missing marker would hide the catalogue (`PED-003`). The matrix has
    its own caption and the catalogue its own heading.
  - **Links:** a same-site path is also refused when it decodes to `//` or `/\` (for example `/%2F%2Fhost`), and a
    link whose text is empty or only spaces is refused, since nobody could see or name it.
  - **Patterns:** each pattern's `whyItWorks` is built with the same tree builder in prose mode (paragraphs and lists
    only) and checked when the pattern folder loads, so the pattern route never meets a text it cannot build.
  - **Routes:** `GET /api/studio` (phases, anchor, status and the catalogue with each pattern's `available`, asked per
    request), `GET /api/studio/guide/:locale` and `GET /api/studio/patterns/:patternId`, public (`auth: 'none'`); an
    unknown pattern or language is 404 `error.notFound`.
  - **Phase matrix:** the phases are columns with the *samling* as a column between the first and the second, and
    each phase has a link that filters the catalogue by it (spec 04 `PED-002` §4: "a filter by phase that also
    filters the pattern catalogue"); the filters live only in the address. Following that link moves focus to the
    catalogue's heading, because a Next.js link scrolls to `#monsterkatalog` but leaves focus on the link.
- **Amendment (2026-10-29, S5 integration of stage 3):** the public `GET /api/studio` and
  `GET /api/studio/patterns/:patternId` keep each pattern's availability for 60 seconds
  (`learningDesign/http/patternAvailabilityMemo.ts`), because working it out builds every skeleton and these routes
  need no sign-in ("asked per request" above now means within that minute). Requests that arrive during a build
  share it, and a failure is never kept. A library installed or removed shows in the catalogue within a minute;
  creating an activity always checks the libraries itself. Each guide box is a region named by its own heading and
  the guide heading it follows, so the three mechanisms' boxes have distinct names.

### D-084 · `SPEC-DEVIATION` spec 04 §4: pattern skeletons live in `content/`, with text tokens and pinned versions
- **Context:** Spec 04 §4 puts the skeletons in `apps/server/src/patterns/skeletons/`, but `PED-011` asks that a new
  pattern needs no code change, and ALU edits `content/`. A skeleton holds H5P parameters, and its texts must exist
  in three languages. Creating content on the server lacks the editor's localised semantics defaults and
  `subContentId`s.
- **Decision:** Each pattern is a folder `content/laeringsdesign/patterns/<id>/` with `pattern.yaml` (the fields of
  `PED-010` and the texts in `nn`, `nb` and `en`) and its skeleton JSON. The skeleton names its main library as
  `H5P.X a.b`, pinned to the versions of D-078. A text in the skeleton is a token `{{key}}` resolved from
  `pattern.yaml` in the language the author chooses; the value is plain text and is HTML-escaped on insertion, as H5P
  stores text fields. At creation the server:
  - fills in the fields the skeleton leaves out with the library's localised semantics defaults (a port of
    `tools/h5p-libraries/semanticDefaults.mjs`);
  - gives every sub-content node a fresh `subContentId` (UUID), ignoring any in the skeleton.
- **Consequences:** `SPEC-DEVIATION` in spec 04 §4. `content/laeringsdesign/README.md` explains how to make a skeleton
  from an exported `.h5p` file. A library update that changes a skeleton's fields shows up in `content:check` and in
  the integration test that creates every pattern (`PED-010`).
- **Amendment (2026-10-28, S5 probes P1 and P6):** what creating from a skeleton needs on the real libraries:
  - **Versions:** the main library is the newest installed minor, the one the editor offers (Column 1.22,
    CoursePresentation 1.28, ImageHotspots 1.11 and so on). A sub-content node names exactly a version its parent
    field's semantics `options` list (BranchingScenario 1.10 offers CoursePresentation 1.27); anything else is
    refused by SubContentPolicy. `content:check` checks both against the semantics of the pinned libraries that
    `npm run h5p:fetch-libraries` installs; without them it says so and, in CI, fails.
  - **Metadata:** the save gets `title`, `license: 'U'`, and both `defaultLanguage` and `language` set to the chosen
    language. Without them Lumi writes `language: 'en'`, and V-LANG treats a Nynorsk activity as English.
  - **Sub-content:** every node has `metadata: { title, license: 'U' }` (otherwise the editor writes "Untitled …");
    every list item is written out (the defaults never lengthen a list); BranchingScenario question nodes leave out
    `nextContentId` (its editor removes it) and end screens use `contentId: -1`.
  - **Language:** many `nn` and `nb` library defaults are English (MultiChoice, QuestionSet, InteractiveBook,
    BranchingScenario buttons and messages). A pattern sets these fields from its own `nn`, `nb` and `en` texts.
    Sub-content titles that learners see (InteractiveBook chapters and their table of contents) are pattern texts
    or guidance markers too.
  - **Escaping:** a token value is plain text, HTML-escaped on insertion; `⟦` and `⟧` stay raw characters. Lumi
    clips a text to its field's `maxLength` after escaping (`&` counts as five characters) and refuses a title over
    255 characters, so `content:check` checks every resolved value, escaped, in all three languages, against its
    field's limit. Guidance inside a Blanks blank or a DragText draggable may not contain `:` or `/`, which those
    types read as a tip or an alternative.
  - **Defaults:** `semanticDefaults.ts` also gives `isSubContent` groups (H5P.Summary statements) a
    `subContentId`, as the editor does, and the creation step passes a copy of the parameters, because the save
    changes them in place.
- **Amendment (2026-10-29, S5 W2b):** `content:check` also refuses a skeleton key that the library's semantics do not define, so a misspelt behaviour switch cannot silently leave a `PROD-009` setting at its default. A sub-content node may hold only `library`, `params`, `metadata` and `subContentId`; a key a library's own editor writes beside its semantics (BranchingScenario's `contentId` on each content item) is accepted, so a skeleton made from an exported `.h5p` passes as exported. A test runs the check on every real seed package.
- **Amendment (2026-10-29, S5 review): typo tolerance in fill-in tasks.** H5P.Blanks' «Godta mindre skrivefeil»
  (`acceptSpellingErrors`) counts an answer as correct when it is one edit away from a solution longer than three
  characters (two edits beyond nine), and numbers get no exception: «125» and «1,25» both pass for «12,5». Spec 04 §4
  asks for typo tolerance only in `ea-terms`, whose answers are terms; the real-pattern tests had widened it to every
  Blanks task without a record. Now:
  - `ea-terms`' Blanks accepts small typos (spec 04 §4).
  - `uv-column`, whose example is a dosage calculation, matches exactly (`acceptSpellingErrors: false`), so a number
    with one wrong or swapped digit is never marked correct. Its guidance tells the author to give each accepted
    form of a number as an alternative (`12,5/12.5`) and to switch typo tolerance on only when every answer is a
    word.
  - The other patterns' Blanks keep typo tolerance as ALU's draft choice; the tests no longer require it, so ALU
    can make a pattern strict with no code change (`PED-011`). Every Blanks task stays case-insensitive.
  - `apps/server/test/learningDesign/patterns/realPatternSkeletons.test.ts` pins the setting of `ea-terms` and
    `uv-column`; `content/laeringsdesign/README.md` («What catches mistakes in a pattern») and the ALU packet §6.2
    say so.

### D-085 · Creating an activity from a pattern is one server request
- **Context:** `PROD-001` opens the editor "pre-filled with a pedagogically sound skeleton". The editor client could
  prefill, but then the metadata and the skeleton would travel through the browser, and no test could create every
  pattern without one. Two patterns have a choice: `ea-terms` has two content types and `ea-diagnose` two phases.
- **Decision:** `POST /api/patterns/:patternId/activities` with `{ language, phase?, courseCode?, contentType? }`:
  - **who:** a signed-in portal author (Feide), with the CSRF token;
  - **what:** the server builds the skeleton (D-084) and saves it through `HvlH5PEditor`'s save path, so the
    whitelist, the sub-content policy and the installed-library check run as for any save. In the same request it
    writes the learning-design metadata (the phase, the `patternId`, the course code and the pattern's suggested
    student minutes) and answers `{ contentId }`. If writing the metadata fails, the new activity is deleted;
  - **language:** the activity's language is the one chosen (`nn`, `nb` or `en`), defaulting to the page's language;
  - **choices:** a pattern with two types needs `contentType`, and one with two phases takes `phase` from its own
    list; anything else is a 400;
  - **unavailable patterns:** a pattern whose library is not installed is shown as unavailable, and creating from it
    answers 409 `hvl:pattern-unavailable`.

  The web app then opens `/aktivitet/:id` on the **Rediger** tab. A blank activity stays available from
  `/aktivitet/ny` and from the catalogue.
- **Consequences:** The created activity is a private draft like any other. The Canvas side of "new from a pattern"
  waits for S6 (D-098).
- **Amendment (2026-10-28, S5 probe P1):** "unavailable" covers every library the completed skeleton names, not
  only the main one: the defaults add libraries (InteractiveVideo's summary brings H5P.Summary), and some are
  installed only as dependencies. Without that check Lumi's own error would answer 500 instead of 409
  `hvl:pattern-unavailable`.
- **Amendment (2026-10-29, S5 review):** an installed library whose skeleton cannot be built for another reason (a
  `semantics.json` that does not parse, which Lumi's package validator lets through, or a damaged library folder)
  makes only the patterns that use it unavailable in the overview and the pattern pages, as a missing library does;
  before, one such pattern made `GET /api/studio` answer 500, and with it the guide, the planner and `/mappe`. The
  failure is logged once per pattern and content type (a warning with the pattern ID, the content type and the
  error's name) until a build succeeds again. Creating from such a pattern still fails (500): the overview has already called it unavailable.

### D-086 · Guidance placeholders are marked `⟦…⟧`, and V-PLACEHOLDER is an error that can be acknowledged
- **Context:** `PROD-001` allows a created activity to fail validation only on "placeholders that are deliberately
  flagged as needing input". Guidance text published to students by mistake is a real defect. D-074 lets an author
  publish past an error by acknowledging it with a reason.
- **Decision:** Skeleton guidance is wrapped in `⟦` and `⟧` (U+27E6, U+27E7), which do not occur in ordinary text and
  are visible to the author. A new validator rule, **V-PLACEHOLDER**, has severity *error*. It reports every marked
  text in the parameters and in the metadata title, after decoding entities and removing tags, with the field's path
  for «Gå til feltet». It can be acknowledged with a reason as D-074 sets out; D-074 is unchanged. Probe P6 shows that
  the marker survives CKEditor and Lumi's sanitiser.
- **Consequences:** The integration test that creates every pattern expects V-PLACEHOLDER errors and no others
  (`PED-010`, `PROD-001`). The rule's messages exist in `nn`, `nb` and `en`.
- **Amendment (2026-10-28, S5 probes P1 and P6):**
  - **Where V-PLACEHOLDER looks:** every string of the parameters, including the `UI`, `l10n`, `texts`, `a11y`,
    `confirmCheck` and `confirmRetry` groups the shared walker skips, plus the activity's and every sub-content's
    `metadata.title` (InteractiveBook shows chapter titles as headings). It skips `extraTitle`, which the editor
    copies from the title, so a marker is reported once.
  - **How it reads them:** through `parseRichText` (validation/richText.ts), which removes tags and then decodes
    every character reference exactly once, zero-padded and semicolon-less ones included. Decoding twice would turn
    the literal text `&#10214;` into a marker. A lone `⟦` or `⟧` counts, because authors' partial edits leave them.
    The editor sends plain-text fields back as loaded and only the save makes them raw, and package imports store
    references as they are, so the rule never assumes raw text.
  - **Missing media:** the rule also reports a required media slot that is empty: an InteractiveVideo without a
    video source and an ImageHotspots without a background image. Learners would see only an English error
    message instead of the activity, and nothing else flags it. The finding can be acknowledged like the others.

### D-087 · Learning-design metadata: learner purpose, pattern, course code and access
- **Context:** `PED-030` lists the metadata fields. `PED-032` shows students a one-line "why this matters" that the
  model lacks. The planner and the portfolio need a course code that matches across activities, and outcomes that can
  be recognised again.
- **Decision:**
  - **New fields:** `learnerPurpose` (plain text, at most 200 characters, shown to learners in the activity's
    language) and `patternId` (the pattern the activity came from).
  - **Course code:** normalised (Unicode NFC, trimmed, upper case, inner spaces removed) and checked against
    `^[A-ZÆØÅ0-9][A-ZÆØÅ0-9-]{1,19}$`. The field suggests the course labels of the author's own Canvas placements,
    stored from the launch's `context.label` in the new `LtiPlacement.contextLabel` (a course label, not personal
    data).
  - **Outcomes:** two outcomes are the same when their category matches and their text matches after normalising
    (NFC, trimmed, inner whitespace collapsed, case ignored). The form offers the outcomes the author already uses
    for the same course code as checkboxes.
  - **API:** `GET` and `PUT /api/content/:id/learning-design`. `PUT` replaces everything and must send the `updatedAt`
    it read (409 `hvl:learning-design-conflict` when stale). Only people who may Edit the activity read or write it.
  - **Limits:** at most 20 outcomes of 1–300 characters, a rationale of at most 1 000 characters and 1–600 student
    minutes.
  - **What learners get:** the minutes and the purpose only, and only after the View check: in `/app/play` through
    the `x-hvli-launch` header, and in the portal's **Spel** tab through the activity summary. They never get the
    rationale.
  - **Publishing:** the publish dialog shows a prompt to fill in the metadata that never blocks publishing.
- **Consequences:** Migration `s5_learning_design` and new rows in the data inventory.
- **Amendment (2026-10-28, S5 contracts):**
  - **Course labels and privacy:** Canvas sandbox courses often carry a teacher's name in their label. The server
    therefore stores `LtiPlacement.contextLabel` only when the label, after D-087's normalisation, is a course code
    that contains at least one digit (HVL course codes do; names rarely do), and stores null otherwise. It strips
    control characters and cuts the label to 255 characters by code point. Each launch overwrites the value.
  - **Whose labels:** "the author's own placements" means placements of activities the author owns or co-authors;
    a placement has no user.
  - **The pattern:** a full replace keeps the stored `patternId`; only creation and duplication write it.
- **Amendment (2026-10-29, S5 W3):**
  - **The purpose:** besides a line break, any control character (a pasted tab) is refused (400). The web app's strict
    `x-hvli-launch` parser refuses the whole header on one, so a single stored tab would have shown «no launch» to
    every learner of the activity in Canvas. The server also leaves out such a stored purpose, and a language tag
    longer than the parser's 35 characters, rather than send them.
  - **The stored label:** `LtiPlacement.contextLabel` holds the cleaned label (control characters removed, at most
    255 code points), not the normalised code; suggestions normalise it when read. Residual risk, accepted: a
    sandbox label that normalises to a code with a digit, such as «Kari 2025», is stored as if it were a course code.
    It is never shown to anyone but the authors of activities placed in that course.
  - **The prompt:** the metadata prompt shows in the first-publish dialog only, not when an already published
    activity is published again with new reasons.

- **Amendment (2026-11-25, D-142):** the purpose, the outcomes and the rationale are held to the contract's rule
  for typed text (`packages/api-contract/src/textRules.ts`): besides control characters, U+2028, U+2029 and the
  bidirectional controls are refused (400). The web form takes them out of pasted text before it checks and sends
  it (`apps/web/src/config/typedText.ts`), as it already turned a pasted tab in the purpose into a space.

### D-088 · The alignment planner: one course, outcomes × phases, two gap rules
- **Context:** `PED-031` asks for a grid of learning outcomes × phases for one course, with gaps highlighted and
  *Create from pattern* in empty cells, as an accessible table.
- **Decision:**
  - **Scope:** one course code at a time, chosen from the author's own. The grid holds the author's own and
    co-authored activities with that code; drafts are included and marked as drafts.
  - **Rows and columns:** rows are the distinct outcomes (D-087), ordered by category (kunnskap, ferdigheiter,
    generell kompetanse) and then by text; columns are the three phases in content order.
  - **Untagged activities:** activities with the course code but no outcomes or no phase are listed below the table,
    not hidden.
  - **Gaps:** an outcome with no *Etterarbeid* activity, and a phase with no activity at all. Each gap is shown with
    an icon and a text, never by colour alone.
  - **Empty cells:** a link «Lag frå mønster» whose accessible name names the phase and the outcome. It opens the
    catalogue filtered by that phase, carrying the course code, which creation then pre-fills.
  - **Markup:** a `<table>` with a `<caption>`, `th scope="col"` for the phases and `th scope="row"` for the
    outcomes, inside a focusable, labelled region that scrolls sideways on narrow screens.
- **Amendment (2026-10-29, S5 W3):** the course chooser lists the codes the author's own and co-authored activities
  use; Canvas labels are only suggestions in the Læringsdesign tab. The outcomes of an activity that has the course
  code but no phase still become rows (with empty cells and the no-Etterarbeid gap), and the activity is also listed
  as untagged, so an outcome is never hidden. The empty-phase gap counts only activities that have a phase.

### D-089 · Studio access, routes and tabs
- **Context:** Spec 04 §2 says the guide is "public within HVL". The owner decided on 2026-10-28 that the guide and
  the catalogue are public: they hold research summaries and patterns, nothing about people.
- **Decision:**
  - **Public (no sign-in):** `/laeringsdesign` (guide, phase matrix and the catalogue, with its filters in the URL)
    and `/laeringsdesign/monster/[patternId]`. «Lag frå dette mønsteret» asks a signed-out visitor to sign in.
  - **Authors only:** `/laeringsdesign/planlegg`, `/laeringsdesign/innhaldsbank` (the content bank, D-091) and
    `/mappe`, with the same sign-in redirect and refusal pages as the other portal pages.
  - **New tabs on `/aktivitet/[id]`:** **Læringsdesign** (people who may Edit) and **Deling** (visibility, which
    until now had only an API, plus co-authors, the bank listing and «Lag ein kopi»).
  - **Navigation:** the header has the studio links in the same place on every portal page.
  - **Code location:** the pages are `apps/web/src/app/(portal)/laeringsdesign/…` and
    `apps/web/src/app/(portal)/mappe/`.
- **Consequences:** Spec 04 §2 and its code location are amended. `ActivityView` is split into a tab registry so that
  no file passes 200 lines.

### D-090 · Finding co-authors: HVL staff only, rate-limited, audited
- **Context:** `PROD-007` finds co-authors "by name or Feide ID" among HVL staff. Staff names come from Feide at login
  and are stored only for staff (D-021, DATA-001). Student authors may not share beyond their own work (D-059).
- **Decision:**
  - **Who can be found:** a person can be found only while `User.coAuthorSearchableAt` is set and less than 13
    months old. It is set at each Feide login of an HVL member with an `employee`, `faculty` or `staff` affiliation,
    and cleared at a Feide login without one. Student authors, LTI accounts and learners are never listed.
  - **Search:** `GET /api/people?q=` by name needs at least 3 characters and returns at most 10 matches as
    `{ userId, displayName }`, with no e-mail and no Feide ID. A query in the form of a Feide ID is an exact lookup
    through the identity's login hash. Searches are limited per user in Redis (429 when exceeded), and the query is
    never logged.
  - **Co-authors:** the owner adds and removes them; a co-author may remove themselves; an activity has at most 20.
    Only a person who can be found may be added, so student authors are refused (`hvl:coauthor-not-eligible`).
  - **Audit:** every change is audited with user IDs only.
- **Consequences:** `/personvern` says that colleagues can see staff names through co-author search and bank
  attribution.
- **Amendment (2026-10-28, S5 contracts):**
  - **Who can be found:** someone eligible for the co-author directory is an HVL member with the author role who is
    not a student author (`hvlMember`, `author`, not `studentAuthor` in the Feide login's roles), not anyone of
    kind `staff`: student authors and admin-only members are kind `staff` too. Only the Feide login path writes
    `coAuthorSearchableAt`, never an LTI launch.
  - **One predicate:** the name search, the exact Feide-ID lookup and the check when a co-author is added all use
    the same rule: eligible, and `coAuthorSearchableAt` less than 13 months old.
  - **Search:** LIKE wildcards in the query are escaped; the query is never logged or echoed in an error; a 429
    carries `Retry-After`.
  - **Portal only:** every studio route except the public guide and catalogue starts with
    `requirePortalAuthor` (learningDesign/http/studioPrincipal.ts), which refuses an LTI ltik (401) and a portal
    learner (403), so a Canvas launch can never search HVL staff names.
- **Amendment (2026-10-29, S5 W4):**
  - **Who may search and add:** only an HVL staff author (the same rule): a student author is refused with 403
    `hvl:sharing-not-allowed` (D-059: they share nothing beyond their own work), an admin-only member with 403
    `error.forbidden`. A student-author owner therefore adds no co-authors either; removing is always allowed.
  - **The limit:** 30 searches per person in a fixed 60-second window in Redis (`hvli:people-search:<userId>`, a
    count only); every valid search counts; the 429's `Retry-After` is the rest of the window, at least 1 second.
  - **The routes:** listing the authors needs Edit; adding and removing answer the list as it is afterwards; adding
    an existing co-author and removing someone who is not one change nothing and write no audit event. Adding locks
    the activity's row, so two concurrent adds never pass 20. The permission facts are read on every request, so a
    removed co-author loses Edit at the next one.
  - **The predicate:** `learningDesign/collaboration/staffEligibility.ts`; the Feide login writes
    `coAuthorSearchableAt` through `AccountResolver`, which ignores the field for an LTI launch.
- **Amendment (2026-10-29, S5 review): staff e-mail is no longer stored.** `SPEC-DEVIATION` AUTH-004 ("store a display
  name and e-mail only for authors and admins"). AUTH-004 kept the e-mail for co-author search and attribution, but
  search matches the display name or the Feide-ID hash and answers `{ userId, displayName }`, the bank and a copy
  show the name only, and nothing in the code base reads `User.email`. Keeping it had no purpose (GDPR Art. 5(1)(b)
  and (c)), and `/personvern` and the data inventory named a use that does not exist. The Feide login therefore keeps
  only the display name (`authorProfile`), and `AccountResolver` writes `email: null` at each staff login, so an
  address stored before is cleared at the next one; there is no migration, as nothing is deployed yet. The column
  stays until a schema change drops it. `FEIDE_SCOPE` keeps `email` (AUTH-001 fixes the scope string): the claim is
  only in the encrypted ID token kept for Feide logout, as `/personvern` already says.

### D-091 · The content bank: opt-in, published, shared with HVL, for HVL authors
- **Context:** `PROD-007` lets authors "publish an activity to the HVL content bank so that colleagues can duplicate
  and adapt it".
- **Decision:**
  - **Listing:** the owner lists an activity in the bank (`H5PContent.bankListedAt`). Listing needs a published
    activity whose visibility is HVL (`organisation`) or wider, and an owner who is not a student author.
  - **Unlisting:** making the activity private, or unpublishing it, removes the listing in the same transaction.
  - **Who sees it:** the bank page lists the activities for HVL authors only, with title, type, phase, purpose,
    minutes, outcomes and the owner's name.
  - **Consent text:** listing shows a consent text: colleagues see the activity, your name and its learning-design
    information and can make their own copies, and withdrawing the listing leaves existing copies with their authors.
    The text is a draft for ALU's and HVL's legal review.
  - **Audit:** listing and unlisting are audited.
- **Amendment (2026-10-28, S5 contracts):** the bank is for HVL staff authors, the same people D-090 lets be found:
  student authors neither see the bank nor list in it, because it shows colleagues' names, and `/personvern` says
  colleagues see them. The header link shows to every author, since the web app knows only roles; the bank page
  shows the server's refusal to a student author. Unpublishing an activity or making it private clears
  `bankListedAt` in the same transaction (ContentPublisher and the sharing routes).
- **Amendment (2026-10-29, S5 W4):**
  - **Who sees and changes the listing:** people who may edit the activity read its listing (`{ listedAt, eligible }`),
    so a co-author sees it on the **Deling** tab; only the owner lists and unlists. A student author's `GET /api/bank`
    and listing are 403 `hvl:sharing-not-allowed`, which the bank page explains.
  - **"Eligible":** published, `organisation` or `feide`, and an owner who is HVL staff: the owner's own login facts
    when the owner asks, else the owner's `coAuthorSearchableAt` (an owner who has not signed in as staff for 13
    months is not eligible).
  - **Not a change of the activity:** listing and unlisting do not move `H5PContent.updatedAt`, so the publish flow's
    precondition and the "newest change first" lists stay as they were. Listing is one conditional update, so an
    activity unpublished or made private meanwhile is never listed. Each real change is audited
    (`content.bank.list` with `{ consentVersion }`, `content.bank.unlist` with `{ cause: owner | unpublish | private }`).
  - **The bank list:** the 200 newest listings the reader may view, each passing the same View rule as opening it.
- **Amendment (2026-10-29, S5 integration of stage 4):** the bank shows a listing only while its owner is findable staff
  (D-090: an eligible Feide login in the last 13 months), checked each time the bank is read. The name of someone who
  has left HVL, or who now signs in as a student author, then stops showing to colleagues without anyone unlisting,
  and the listing returns at the owner's next eligible login. The bank shows the 200 newest listings, without paging,
  until use shows a need.

### D-092 · Duplicating an activity
- **Context:** `PROD-007`: a duplicate keeps a link to its source and the original author's attribution, and never
  copies learner data. Lumi copies a duplicate's files only when their paths are rewritten to the paste-source form
  `../<sourceId>/<file>`, and it checks View on the source.
- **Decision:**
  - **Permission:** a pure rule table (`duplicateRules`): a person may duplicate an activity they may Edit, or a
    published, bank-listed activity they may View.
  - **Copied:** the parameters, the H5P metadata and the files, through the paste-source rewrite. Of the
    learning-design data, the phase, `patternId`, outcomes, minutes and purpose are copied. A copy made through the
    bank leaves out the rationale and the course code, which belong to the source's author.
  - **Never copied:** learner state, statements, insight snapshots, placements, acknowledgements, co-authors, the
    bank listing and the published status.
  - **The copy:** a private draft owned by the person who copied it, with `sourceContentId` and the new
    `sourceAuthorUserId`. The source author's name is read when the copy is shown, so a later change of name shows.
  - **API:** `POST /api/content/:id/duplicate` answers `{ contentId }`; it is audited. The copy is saved through
    `HvlH5PEditor`'s save path.
- **Amendment (2026-10-28, S5 probe P2):** Lumi does **not** refuse a paste source the saver may not View: it
  saves the copy with every such file path emptied, and stores no file. Therefore:
  - **Our check first:** `ContentDuplicator` decides `duplicateRules` before it calls the editor and refuses with
    our own error.
  - **What is rewritten:** only references to files the source stores, to `../<sourceId>/<file>`. URLs and names
    the source does not store stay as they are. A `#tmp` reference is kept, because «Lagre som ny versjon» (D-093)
    saves new uploads with the copy.
  - **Unsafe names:** a stored name outside Lumi's pattern (`^[\w\-./_]+$`; spaces or æøå from an imported
    package) is copied by the duplicator itself, through the content storage under a safe name, and its path fixed.
  - **Checked afterwards:** a saved copy with an emptied path or a `../` path left is deleted and the duplicate
    fails, so nothing half-done remains. Lumi gives copied files new names (cut at the first hyphen or with stacked
    suffixes), so nothing may rely on the source's file names.
  - **Speed:** Lumi streams every file through the server; a large video makes a duplicate slow, so the route's time
    limit allows for it.
  - **Editor saves:** the editor's own save routes accept `../<id>/<file>` paths too (H5P's copy and paste).
    `HvlH5PEditor` now allows such a path only from an activity `duplicateRules` allows, and refuses a path the
    storage would refuse (`..`, a leading `/`, a backslash, control characters) before Lumi writes anything;
    before, Lumi wrote the activity and then failed with a 400, leaving a half-saved draft.
- **Amendment (2026-10-28, S5 contracts):**
  - **The rule, exactly:** `decideDuplicate` answers unavailable (404, D-066) for an unknown activity or one the
    person may not View, and refused (403) unless the person may create activities (an author or an admin in the
    account view). Then Edit allows it, and otherwise a published, bank-listed activity allows it for a person the
    bank is for (D-091 as amended: not a student author).
  - **Errors:** a refusal the editor raises before any row exists (the sub-content policy, the paste guard, Lumi's
    metadata schema) reaches the author unchanged as a 4xx; any failure after a row exists removes the copy and
    answers 500 `hvl:duplicate-failed`, logged with its cause by the route. The audit details are
    `{ sourceContentId, via, kind }`; the source author is on the copy's `sourceAuthorUserId`.
  - **Who sees the source:** the copy's detail shows its source's title and author only to people who may Edit the
    copy; learners and other viewers get none of it.
  - **Editor saves:** `PasteSourceGuard` checks every `../<id>/<file>` path on every editor save against the same
    rule, and every `#tmp` and paste path against the storage's safe-name rule, before Lumi writes anything; a web
    address whose scheme has capitals (`Https://`) passes, as H5P plays it. An existing activity that still holds
    a path the guard refuses must have that element removed before it can be saved.
- **Amendment (2026-10-29, S5 W4):**
  - **The bank branch in the actor:** `HvlH5pActor` carries the login's `studentAuthor`, so `duplicateRules`
    allows a bank copy only to an author signed in with Feide who is an HVL member and not a student author
    (`isBankReaderActor`); the editor's paste guard decides with the same rule. A Canvas launch never copies through
    the bank (D-098).
  - **The route:** `POST /api/content/:contentId/duplicate` (portal authors, CSRF) answers 201 `{ contentId }` and
    lets its socket stay idle for up to 15 minutes while Lumi streams a large video's files; a proxy in front must
    allow as long.
  - **Who sees the source:** the copy's detail names its source (ID and title) only while the person may View the
    source, and its author by the account's current display name; an unknown part is left out, and the page says so
    in words.
- **Amendment (2026-10-29, S5 integration of stage 4):** known limit, accepted: both links of a copy are `SetNull`, so
  a copy whose source and source author are both deleted (or whose source is deleted and whose author has no name)
  shows no «Kopi av …» sign and looks like an original. Telling it apart would need a column that survives the
  deletion; that waits until someone needs it. On the Deling tab a student-author owner still sees people search (the
  web app knows roles, not the student-author fact) and gets the server's explanation (`hvl:sharing-not-allowed`) when
  searching.
- **Amendment (2026-10-29, S5 review): a bank copy needs the listing to be in the bank now.** The bank shows a listing
  only while its owner is findable staff (D-091 amendment, S5 integration of stage 4), but the bank branch of
  `duplicateRules` checked only `bankListedAt`, so a colleague who knew the ID could still copy a hidden listing (by
  the duplicate route, «Lagre som ny versjon» or an editor paste), and the copy named the departed owner. The facts'
  `bankListed` (`ContentAccessRepository.factsFor`) now means "listed, and its owner is findable staff"
  (`isFindableStaff`, the in-memory form of the bank list's `findableStaffWhere`), so the duplicator, the copy route
  and the editor's paste guard refuse such a source with 403 `hvl:duplicate-not-allowed` until the owner's next
  eligible login. Copying through Edit is unchanged.
- **Amendment (2026-10-29, S5 review): copies are limited per person.** A duplicate and «Lagre som ny versjon» each
  stream every file of the source through the server, and nothing bounded how many one person could start. Both now
  count against one per-person fixed window in Redis, the people search's pattern (D-090): at most 20 copies in 10
  minutes (`hvli:copies:<userId>`, a count only), counted once the duplicate rule has allowed the copy, so an
  unknown or refused source answers as before. Past the limit the answer is 429 `hvl:rate-limited`, and
  `POST /api/content/:contentId/duplicate` sends `Retry-After` with the rest of the window (at least 1 second). The
  limiter is built with the H5P runtime and reaches the duplicator through the editor it saves with
  (`HvlH5PEditor.copyLimit`), because the studio services take only the editor from the runtime. Not covered: the
  bytes of one copy (a source that repeats one stored file many times) and the editor's own saves of pasted paths;
  both stay open for a per-save copy budget.
- **Amendment (2026-10-29, S5 review): the source's title carries its language.** The «Kopi av …» sign put the
  source's title in the page's language, so an English source on a Nynorsk page was read with a Norwegian voice
  (UD-010, WCAG 3.1.2). The attribution now also has `sourceLanguage`, the source's own language tag
  (`activityLanguage` of its metadata), given only together with `sourceTitle` and under the same View check; the
  sign marks the title with `lang` when it differs from the page's language.
- **Amendment (2026-10-29, S5 review leftovers): both copy routes send `Retry-After`.** «Lagre som ny versjon»
  (`POST /h5p/content/:contentId/copy`) answered the copy limit's 429 `hvl:rate-limited` without `Retry-After`, so
  only the duplicate route told the person when to try again. Now both send it, with the same seconds, and the
  `/api` contract documents the 429 of `duplicateContent` as it does people search's.

### D-093 · Safe editing: a structure signature, a confirmation, and saving as a copy
- **Context:** `PROD-013`: editing an activity that has learner state warns that structural changes reset saved
  progress, offers *Save as new version*, and invalidates state only when the author confirms. Today every save deletes
  the state H5P marks as invalidated (D-038, `HvlH5PEditor.ts`), including after a typo fix and including the author's
  own preview state.
- **Decision:**
  - **Structure signature:** for each sub-content node, its library, `subContentId` and position, plus the answer
    shape of leaf questions (for example the number of options or blanks). Probe P3 on the ten types settles the
    details, erring on the strict side. Any difference counts as structural.
  - **Whose state counts:** other people's. The saver's own state never prompts.
  - **Non-structural save:** keeps all learner state. This amends D-038.
  - **Structural save, other people's state present:** answers 409 `hvl:learner-state-reset-needed` and saves
    nothing. The answer has no counts, so it reveals nothing about how many learners there are.
  - **Confirmed reset:** a retry with `confirmLearnerStateReset: true` saves, deletes the activity's learner state and
    raises `H5PContent.version`, so S6 insight can separate results by version.
  - **Save as a copy:** `POST /h5p/content/:id/copy` saves the edited parameters as a copy (D-092, owner's copy) and
    leaves the original and its learner state untouched. This is the owner's choice for «Lagre som ny versjon»
    (2026-10-28).
  - **The dialog:** a new boot script, `editorSaveChoice.js`, shows a native `<dialog>` in the editor page: focus
    starts on «Avbryt», and Esc cancels. In Canvas it offers only reset or cancel, with a pointer to the portal.
- **Amendment (2026-10-28, S5 probes P3 and P7):**
  - **The signature, in detail:** a pre-order walk of every object with `library` and `subContentId`, recording its
    JSON path, its library as `Name major.minor` and its `subContentId`, plus the main library. Containers add:
    every CoursePresentation slide element's position; BranchingScenario's node count and every `nextContentId`;
    QuestionSet's `poolSize`; InteractiveVideo's video paths and its interactions sorted by start time, with the
    end summary after them. Leaves add their answer shape: MultiChoice's option count, its single or multiple mode
    and its option texts; Blanks' list of blank solutions; DragText's drop-zone and distractor words; a branching
    question's alternatives. A leaf list is structural if its length changes or its texts move; a text changed in
    place is not. Appends count: an appended InteractiveBook chapter crashes the player for learners with state.
  - **Two kinds of leaf:** a library without `getCurrentState` (AdvancedText, Text, Image, Table and others) is
    stateless, so only its position counts and editing its text is never structural. A stateful leaf without a rule
    counts any change of its parameters as structural.
  - **Old pages:** a learner page opened before a structural save keeps sending old state every few seconds. The
    player therefore sends the content `version` with each state write, and a write for an older version is dropped.
  - **The saver's own state:** a structural save always deletes it, even with no prompt, because stale state can
    crash the author's own preview. "Own" means the saver's current learner key; their Canvas or last year's preview
    counts as someone else's, which errs on the safe side.
  - **Reset:** a confirmed reset deletes the rows, and learners start again. H5P's RESET marker is not used: its
    dialog title is hard-coded English and Lumi's Nynorsk strings are Bokmål.
  - **Order:** the check runs before Lumi saves and before dropped files are deleted, so a refused save changes
    neither the parameters nor the files.
  - **The dialog:** the editor is always in a frame (the portal's **Rediger** tab and Canvas), where a native modal
    dialog lets Tab leave the frame. `editorSaveChoice.js` therefore keeps Tab and Shift+Tab inside the dialog, and
    takes focus back only when the H5P editor's own frame takes it. After the dialog closes it re-enables «Lagre»,
    focuses it and only then announces the outcome. In the portal the editor page asks the activity page to make
    its own controls inert while the dialog is open; Canvas's page is out of our reach. The dialog's look comes
    from a stylesheet file under the page's policy, with the `:focus-visible` ring the rest of the service uses.
- **Amendment (2026-10-29, S5 server side):**
  - **The version:** only a structural save that goes through raises `H5PContent.version`, not every save as D-074's
    2026-10-23 amendment said: a text-only save keeps the learners' state, so the pages they have open must go on
    saving under the same version. This amends D-074 and the data inventory.
  - **What a reset deletes:** every structural save that goes through deletes all the activity's state rows and
    raises the version in one transaction, also when the check found only the saver's: a row written between the
    check and the write belongs to the old structure.
  - **The confirmation:** `confirmLearnerStateReset` (a boolean, else 400) in the body of `PUT /h5p/content/:id`
    reaches `HvlH5PEditor.saveOrUpdateContent` as an explicit last argument (`SaveChoice`), not through the
    request's async context: every save of an existing activity comes through that route, so a save without it can
    never reset by accident. `POST /h5p/content` creates an activity, which has no state.
  - **Old pages:** the player's state URL (the portal and `/lti/play`) carries `contentVersion=<version>`, read
    before Lumi renders. The state route makes such a write only while the activity has that version, checked in
    the write's own transaction under a `FOR SHARE` lock on the activity row, which the reset's version update waits
    for. A stale write is answered 200 `{ success: false, message: 'hvl:learner-state-stale' }`: h5p.js hands it to
    an error callback the players' autosave does not set, so nothing is retried or shown. A write without the
    parameter is not checked; a malformed one is 400.
  - **Save as a copy:** `POST /h5p/content/:id/copy` takes `{ params, metadata }` as the editor gives them, is for
    portal authors only (an ltik is 401 `hvl:unauthenticated`, a portal learner 403, the CSRF token as on every
    unsafe method), answers 201 `{ contentId }`, and passes the duplicator's errors on unchanged.
  - **Shuffling:** MultiChoice's `randomAnswers` and QuestionSet's `randomQuestions` are not structural (a resumed
    attempt keeps its saved order, questionset.js:391); `poolSize` is.
  - **The real editor's round trip:** an unchanged save through the editor page must stay text-only for every type
    (`editorRoundTrip.browser.int.test.ts`). H5P's editor drops a branching-question node's own `nextContentId: -1`,
    which the player reads as -1 when it is missing, so a missing one counts as -1. The editor also upgrades an
    activity to the newest installed minor version of its library when it saves it; as the signature compares
    `Name major.minor`, the first save after HVL installs a newer minor version is structural and asks, which errs
    on the strict side.
- **Amendment (2026-10-29, S5 W5b):**
  - **Canvas wording:** from Canvas, the 409 keeps its status and code but its message (`safeEditing.resetNeededCanvas`) does not offer a new version, which Canvas does not have (D-098).
  - **«Gå til feltet» on titles:** `metadata.title` and a sub-content's title reach the title field (Column, QuestionSet, InteractiveBook and InteractiveVideo interactions) or the metadata popup (AdvancedText, ImageHotspots content). BranchingScenario node titles and CoursePresentation element titles are not reached by those custom editors; the page says so («feltet kan ikkje opnast») rather than failing silently, as for their other fields.
  - **The activity page:** while the dialog is open, the portal's activity page and `/app/play` make their own controls inert; after «Lagre som ny versjon» the portal opens the copy's editor tab.
- **Amendment (2026-10-29, S5 W4):**
  - **The copy's library version:** H5P's editor upgrades an activity to the newest installed minor version of its
    library and shapes the parameters for it, so «Lagre som ny versjon» saving them under the source's older version
    stored parameters its semantics did not describe. The editor page now sends its `content.library` with the copy
    (`POST /h5p/content/:id/copy` takes `{ params, metadata, library? }`; a `library` that is not a string is 400),
    and the copy is saved with it when it has the source's machine name and major version and is installed
    (`learningDesign/collaboration/copyLibraryChoice.ts`); anything else keeps the source's version without an error.
    «Lag ein kopi» names no library and always keeps the source's version.
  - **Who sees where it came from:** the copy's page shows «Kopi av <tittel> av <namn>» to the people who may edit it
    (D-092), so the copy «Lagre som ny versjon» opened says lastingly what it is, also when the announcement before
    the navigation was cut off.
- **Amendment (2026-10-29, S5 integration of the accessibility suite):** besides making everything around the editor
  frame inert, the page takes the `tabindex` of the elements that hold the frame (the tab panel's `0`, `main`'s `-1`
  as the skip link's target) while the dialog is open and gives it back afterwards: a click beside the frame focused
  the tab panel and left the dialog. `a11y/axeSaveChoice.a11y.test.ts` checks that nothing outside the frame takes
  focus or is exposed in the accessibility tree while the dialog is open.
- **Amendment (2026-10-29, S5 integration):** while «Nullstill …» or «Lagre som ny versjon» runs, the editor page's
  status region says so («Nullstiller framgangen og lagrar endringa …», `safeEditing.busy.*`) before the result, so a
  screen-reader user knows the request has started. (The `tabindex` of the frame's holders while the dialog is open is
  recorded once, in the amendment above; S5 review, 2026-10-29.)
- **Amendment (2026-10-29, S5 review): the reset is part of the parameter write.** A structural save's reset (state
  rows deleted, version raised) used to be its own transaction after Lumi's save. Lumi's first parameter write commits
  before it copies files and writes a second time, so a failed reset, a failed file copy or a restart in between left
  the new structure with the old state and the old version, and the next save, comparing against the new structure,
  never reset it. Now the editor's learner-state step marks the save in its async context
  (`h5p/storage/learnerStateResetWrite.ts`), and `PrismaContentStorage`'s first update of that activity writes the
  parameters, raises the version (that update comes first, for the `FOR SHARE` order) and deletes every state row in
  one transaction. A save that fails before that write changes nothing; one that fails after it leaves the new
  structure with its reset. A storage without the hook (the unit tests' file storage) gets the separate reset after
  the write, as before.
- **Amendment (2026-10-29, S5 review): focus while a chosen request runs.** The dialog's close removed the focused
  choice while «Lagre» was still natively disabled, so focus fell to the page's `<body>` for the whole reset or copy
  (a copy may take minutes), and Tab went into H5P's form. Now, once the author has chosen «Nullstill …» or «Lagre
  som ny versjon», the editor page focuses «Lagre» before the busy text is announced, keeping it unavailable with
  `aria-disabled="true"` (a click is ignored) instead of `disabled`, which cannot hold focus. When the request ends,
  «Lagre» is available again and the outcome is announced, as before. The ordinary save keeps its native `disabled`.

### D-094 · Rendering the pedagogisk mappe
- **Context:** `MAPPE-002` takes headings from the template and criteria from the criteria files, keyed by criteria
  set; switching the set changes every criterion text and the reader's guide. The word count excludes the references
  and the reader's guide. Activity titles and texts come from authors and must not turn into Markdown structure.
- **Decision:**
  - **Template:** `content/mappe/template.{nn,nb,en}.md` uses Mustache 4.2.0. The loader removes comments and front
    matter and checks every tag against an allowlist of variables; triple braces and `{{& }}` are refused.
  - **Escaping:** Mustache's escape function is replaced by a Markdown escaper, so a title such as `# x` or
    `[a](b)` stays text.
  - **Reader's guide:** built from the criteria data (criterion → chapter and attachment), not written in the
    template.
  - **Limits:** `criteria.{nn,nb,en}.yaml` holds, per set, the criteria and the limits: Del 1 words (default 7 500)
    and attachments (default 11). Both are marked *(verify)*.
  - **Word count:** counts Del 1 only, between markers the loader requires, without the reader's guide and the
    references.
  - **Activities:** the author's own and co-authored activities, filtered by course, phase and date. Each gives its
    title, type, phase, course, outcomes, rationale, the validator's result with any acknowledgements and their
    reasons, a link, and the aggregates of D-095.
  - **API:** `POST /api/mappe/preview` answers the word count, which the page announces politely.
    `POST /api/mappe/export?format=md|pdf` answers the file, which is not stored.
  - **Opprykk:** the promotion mode waits for ALU.
- **Consequences:** Amends D-020: the reader's guide is generated, and the limits live per criteria set.
- **Amendment (2026-10-28, S5 probe P5):** how Mustache is used safely:
  - **Rendering:** `Mustache.render(template, view, undefined, { escape, tags: ['{{', '}}'] })`. Never assign
    `Mustache.escape` or `Mustache.tags`, which are global to the process, and never pass `{}` as partials.
  - **Loading:** the loader reads `Mustache.parse`'s tokens without changing them (they are cached and reused by
    `render`) and strips comments in the source text. It allows only `name`, `#`, `^` and `!` tags with allowlisted
    names, and refuses `&` (which also covers triple braces), `>`, `=`, images, a value inside backticks, a value
    straight after `](` or a backslash, and a value at the start of a line that follows a table header.
  - **The view:** every key is present on every list item (null when unknown), so a missing field never falls back
    to the parent's field of the same name. Dates and numbers are formatted as strings first.
  - **Empty values:** an optional value sits in a `{{#x}}` section or gets a localised placeholder, because an empty
    value can turn the template's own `**…**` into a rule, `## …` into an empty heading and `[…](…)` into an empty
    link.
  - **The escaper** (`mappe/markdownEscape.ts`) is safe in inline positions only: line starts, after a heading,
    list or quote marker, mid-line, table cells and link text.
- **Amendment (2026-10-29, S5 W6a):** how the template, the counts and the routes are built:
  - **No portfolio yet:** the six files (`template.{nn,nb,en}.md`, `criteria.{nn,nb,en}.yaml`) are optional until
    written, all six or none, as the guide is (D-083 amendment). Without them the mappe routes answer 409
    `hvl:mappe-not-ready` (new in the contract), which the page explains; the activity list still answers.
  - **Markers:** the reader's guide and the references are blocks the server builds, so they are placed by markers
    instead of `{{{…}}}`: a line that is only `{{lesarrettleiing}}` or `{{referansar}}`. Two pairs mark the counted
    parts: `{{del1_start}}` … `{{del1_slutt}}` (the word count) and `{{vedlegg_start}}` … `{{vedlegg_slutt}}` (the
    suggested attachments, counted as the outermost list items between them, which the preview's `attachments`
    reports against the set's limit). Each marker stands once, outside every section; the loader cuts the template at
    the marker lines and Mustache parses each part, so a section cannot span a marker.
  - **Names:** the allowlist is a tree of Nynorsk names (`apps/server/src/learningDesign/mappe/mappeVariables.ts`): top
    values, the lists `aktivitetar` (with `uu_merknader` inside) and `emneoversikt`; a list opens only where it is
    defined. Every value is text and never empty: the view gives a localised placeholder for anything unknown, so no
    `{{#x}}` guard is needed around a single value.
  - **Value places:** besides the probe's refusals, a value may not stand straight after `<` (a title such as
    `script>` would open raw HTML in a renderer with HTML on) or straight after `]` (a value starting with `(` would
    turn the brackets into a link to the value). So `{{lenke}}` is written as plain text; the PDF does not make it a
    link.
  - **Word count:** what markdown-it reads as text in Del 1, without the blocks; a word is a run between spaces that
    holds a letter or a digit, and a no-break space joins, so a grouped number (`7 500`) is one word. The template
    is rendered twice, the second time with the count; the count cannot change between them.
  - **References:** the full references the chosen activities' patterns cite, each once, sorted by text.
  - **Validator result:** the UD-021 findings of the stored activity (the findings route's validator and input),
    each error with the newest reason given for it at any age: the 14 days decide whether publishing asks again,
    not whether a reason was given. Who gave it is not read.
  - **Routes:** `GET /api/mappe/activities`, `GET /api/mappe/criteria-sets` (the sets with their limits and the
    default set; new schemas `MappeCriteriaSet` and `MappeCriteriaSetList`), `POST /api/mappe/preview` and
    `POST /api/mappe/export?format=md|pdf`, all `requirePortalAuthor`. More than 50 IDs is 400
    `hvl:mappe-too-many` before the body's schema; an ID that is not the author's own or co-authored is 404
    `hvl:activity-unavailable`, like an unknown one. The file name is ASCII, `pedagogisk-mappe-YYYY-MM-DD.md|pdf`.
  - **The page** filters the author's list in the browser (course, phase from `GET /api/studio`, change dates in
    Oslo time), and the portfolio's language is chosen apart from the page's.
- **Amendment (2026-10-29, S5 integration):** `SPEC-DEVIATION` UD-007: the /mappe download buttons name the file type
  but not its size, because the server makes the file only when asked and stores nothing (MAPPE-003); the size is
  unknown until then. The reference list of the export carries no language per reference yet, so an English
  reference in a Nynorsk PDF is not tagged with `/Lang` (a residual for the manual PAC check, D-096).
- **Amendment (2026-10-29, S5 review): link destinations over two lines, and activity IDs in either case.**
  - **Value places:** CommonMark lets a link destination start on the line after `](` or `]:`, so the loader looks
    for an open destination in the whole paragraph before the value, not only on its line. It refuses a value in a
    destination that starts on the next line (also when the template writes the start of the address), and any
    value in a paragraph that holds a link reference definition. A value after a closed link, or in link text over
    two lines, is allowed. The verification of the review added: a `](` stays open until the `)` that balances it
    (a destination may hold balanced parentheses or an escaped `\)`), and a reference definition counts also in a
    block quote or a list item (`> [a]:`, `- [a]:`, `1. [a]:`); all three passed the loader before. A second
    verification added two more that had passed: a definition whose label holds an escaped bracket (`[a\]b]:`),
    and one whose label runs over a line that holds only a no-break space, because only a line of spaces and tabs
    ends a paragraph in CommonMark, and the scan had taken any white space for a blank line.
  - **IDs:** the mappe routes match an activity ID without regard to case, as the other S5 lookups do: an upper-case
    ID finds the author's activity, and the same ID twice in two cases is 400 `error.badRequest` ("named twice").

### D-095 · Minimum group size in exports
- **Context:** `MAPPE-003` applies `INS-006`'s minimum group size (*k* = 5, configurable, at least 3, with
  complementary suppression) to the portfolio's aggregates. No results are stored before S6: `setFinished` is off and
  no xAPI is recorded.
- **Decision:** `privacy/minimumGroupSize.ts` reads *k* from `MIN_GROUP_SIZE` (an integer of at least 3, default 5).
  It suppresses a count below *k*, and suppresses the completion rate when either the completers or the
  non-completers number fewer than *k*, so a hidden value cannot be worked out from the other. In S5,
  `ActivityResultsSource` answers "no results yet", and the export says so. S6 adds the real source and the insight
  views on the same module.
- **Consequences:** The 4-learner test of `MAPPE-003` runs against a fixture source.
- **Amendment (2026-10-29, S5 W6a):** `ActivityResultsSource.learnerSummaries` hands over one summary per learner
  (attempts, completed, the first and last scaled score) and no identifier or answer text; only aggregates leave
  `activityResults.ts`. Below *k* learners nothing at all is shown, not even the count; the median attempts need *k*
  learners, and the change from the first to the last attempt (the mean, in percentage points) needs *k* learners
  with both scores. A rate of 0 % or 100 % is always hidden by the two-sided rule.
- **Amendment (2026-11-04, S6 step 4, `MAPPE-003`: the real results source):** `StoredActivityResults`
  (`learningDesign/mappe/storedActivityResults.ts`) replaces S5's "no results yet". It reads the stored
  `XapiStatement` rows of the export's activities (the author's own and co-authored ones only, D-066), with no period:
  every row until the yearly purge (D-107). A learner's figures mean what insight's do (D-115): started with any stored
  statement, completed with a stored root result, attempts are the stored root results, and the scores are those of
  root results with a maximum above 0. *Decided:* the mappe adds up what insight shows one group at a time (D-106), so
  an activity's learners are grouped by context (a Canvas course as `<platformId>:<contextId>`, D-103, or the
  portal), content version (`PROD-013`) and semester (from midnight Oslo time on 1 January or 1 August, as insight's
  `semester` period), and only groups of at least *k* distinct learners count; a learner in two groups gives one
  summary in each. Otherwise the mappe's totals less insight's views would give a group that insight hides (the "all
  contexts minus one" D-106 refused), or tell how many learners played in two groups. When a counted group's
  completers number 1 to *k* − 1 (insight hides them), the completion rate and the median attempts are shown only if
  those groups' completers and non-completers each number at least *k* together. First and last scores are given only
  to a learner with two or more scored results in the group, so a single attempt never shows as a change.
  *Consequences:* an activity played only in small groups shows no figures in the mappe, even when its learners
  together number *k* or more, so the mappe's participants can be fewer than all who played; the hand-worked figures
  are tested on stored rows (`storedActivityResults.int.test.ts`, `learnerSummaries.test.ts`).

### D-096 · The portfolio PDF is rendered by Chromium on the server
- **Context:** `MAPPE-004` asks for a tagged PDF with language, title, outline and real text from the same semantic
  HTML. The owner decided on 2026-10-28 that the server renders it with Chromium. `playwright-core` 1.56.1 is already
  pinned as a development dependency, and its `page.pdf` has `tagged` and `outline`.
- **Decision:**
  - **Dependency:** `playwright-core` 1.56.1 becomes a production dependency.
  - **Rendering:** Markdown → semantic HTML with `lang` and `<title>` (markdown-it, `html: false`) →
    `page.pdf({ tagged: true, outline: true })`.
  - **Isolation:** one shared browser per process, started lazily, and a fresh context per export with JavaScript
    off, offline, and every request aborted. The browser starts with a scrubbed environment (no secrets) and keeps
    Chromium's sandbox.
  - **Limits:** at most `PDF_MAX_CONCURRENCY` (default 2) exports per process and one per user, with a time limit.
  - **No browser:** answers 503 `hvl:pdf-unavailable`, and the page points to the Markdown export, which always works.
    `PDF_BROWSER_EXECUTABLE` names the browser.
- **Consequences:** S6's production image needs Chromium and fonts with æ, ø and å. Probe P4 checks the structure
  tree, outline, `/Lang` and title with `pdfjs-dist`. Anything Chromium cannot set, such as `DisplayDocTitle`, is
  recorded as a residual for the manual PAC check.
- **Amendment (2026-10-28, S5 probe P4):**
  - **Launch:** `chromium.launch({ chromiumSandbox: true, env: { PATH, HOME }, executablePath })`, all explicit:
    playwright-core's defaults pass the server's whole environment (secrets included) to Chromium and turn the
    sandbox off. Each export uses a fresh context with JavaScript off and `offline: true` (which blocks prefetches
    the route never sees), every request aborted, and the context closed afterwards. The mappe HTML holds no
    images; even an aborted image paints a placeholder.
  - **Root:** Chromium refuses its sandbox when the process runs as root, as everything does in the development
    container. A development-only `PDF_ALLOW_NO_SANDBOX=true` lets the PDF export work there; the production checks
    refuse it. Production runs the server as a non-root user whose runtime allows unprivileged user namespaces
    (S6). CI runs as a non-root user and lifts Ubuntu 24.04's AppArmor restriction on those namespaces first.
  - **Tables:** markdown-it writes no `scope`, so the mappe renderer gives header cells `scope="col"` and makes the
    first cell of each body row a row header with `scope="row"`.
  - **Residuals:** Chromium sets `DisplayDocTitle`, so that is not a residual. The manual PAC check records these
    instead: list numbers are untagged and lists carry no numbering attribute, caption and thead become
    `NonStruct`, there is no XMP metadata and so no PDF/UA identifier, links have no `/Contents`, and the header
    says PDF 1.4.
  - **Fonts:** Georgia, the body font token, is not installed here, so the PDF uses Liberation Serif. The S6 image
    installs `fonts-liberation`, or the fonts HVL licenses, so that æ, ø and å always embed.
- **Amendment (2026-10-28, S5 contracts):** `PDF_ALLOW_NO_SANDBOX` (default false) lets the root development
  container render PDFs; the production checks refuse it. Tests set it from whether they run as root, so the same
  test keeps the sandbox on the non-root CI runner. `PDF_BROWSER_EXECUTABLE` must be an absolute path; start-up does
  not require it to exist, since a missing browser only means 503 `hvl:pdf-unavailable`.
- **Amendment (2026-10-29, S5 W6a):** the limits in numbers: one export may take 30 seconds and a launch 20; past
  either, or when the browser will not start, the answer is 503 `hvl:pdf-unavailable`, and the next export tries
  again. A full process or a person's second export is 503 `hvl:pdf-busy` at once (no queue) with `Retry-After: 10`.
  Playwright's signal handlers are off, so only the server's shutdown closes the browser. A crashed browser is
  forgotten on `disconnected` and started again on the next export.
- **Amendment (2026-10-29, S5 stage 5):** Chromium's tagged-PDF outline drops the space where a heading wraps over two
  lines («emneom»), so a screen reader's bookmark list ran words together for long activity titles. The PDF's
  headings now have `white-space: pre-wrap`, which keeps the space and renders a one-line Markdown heading the same;
  the PDF browser test has a title that wraps, and its outline must equal the Markdown headings.
- **Amendment (2026-10-29, S5 integration):** the full residual list for the manual PAC check, in one place: list
  items have no `Lbl`/`LBody` and lists no numbering attribute; captions, `thead` and `tbody` give no `Caption`,
  `THead` or `TBody` element (`NonStruct`); no XMP metadata, so no PDF/UA identifier; links have no `/Contents`;
  the header says PDF 1.4; activity titles have no language of their own; references have no language of their own
  (D-094 amendment); the activity address is plain text, not a link. `taggedPdf.browser.test.ts` pins the first two.
- **Amendment (2026-10-29, S5 review): the time limit covers opening the context, and a stalled browser is
  replaced.** In the review, a Chromium that was frozen (SIGSTOP) but still connected never answered `newContext`.
  That call ran before the 30-second limit started, so the export waited for good, and two such exports left every
  later one 503 `hvl:pdf-busy` until a restart.
  - **The limit** now starts before the context opens and covers opening, loading and printing. Past it the answer
    is 503 `hvl:pdf-unavailable`, and a context that opens late is closed at once. The launch keeps its own 20
    seconds.
  - **Discarding:** a browser that fails to open a context, or does not open one or finish closing one within the
    limit, is treated like a crashed one. It is forgotten and closed without waiting, and the next export starts a
    new one. An export that is only slow to print keeps the browser, so other exports running in it are not cut off.
    The context's close after an export still waits at most one more limit, so a browser that stalls during a
    print gets its answer after at most two limits (60 seconds), and its slots are free then.
  - **Tests:** `pdfRendererTimeLimit.test.ts` (a `newContext` that never answers, a late context, a hung close, a
    slow print). `pdfRenderer.test.ts` pins the request handler (abort, never continue), and
    `pdfRendererIsolation.browser.test.ts` shows with the real renderer and Chromium that no stylesheet, image or
    frame of the document reaches a local listener; `offline` alone does not stop a frame, so the abort is needed.

### D-097 · New dependencies in S5
- **Context:** CLAUDE.md pins every runtime dependency exactly, and D-029's checks allow only listed licences.
- **Decision:**
  - `markdown-it` 14.3.3 (MIT). 15.x would bring a dependency whose licence is not on the allowlist.
  - `mustache` 4.2.0 (MIT, no dependencies).
  - `@types/markdown-it` 14.2.0 and `@types/mustache` 4.2.6 (MIT, development).
  - `pdfjs-dist` 6.4.299 (Apache-2.0, development, for the PDF test).
  - `playwright-core` 1.56.1 (Apache-2.0) moves from development to production (D-096).

  All are pinned exactly and pass `check:pins`, `check:licences` and `check:audit`.

### D-098 · The Canvas side of the studio moves to S6
- **Context:** `LTI-005`'s picker includes the content bank and "new from a pattern" (D-061), and `LTI-007`'s
  duplicate was to come with `PROD-007` (D-062). LTI principals are not HVL members (`hvlMember` is false), Canvas and
  Feide accounts stay separate while `feideLinking` is off (D-063), and Canvas has no publish interface, so a draft
  from a pattern could not be placed.
- **Decision:** The owner decided on 2026-10-28 that the bank in the picker, "new from a pattern" in Canvas and the
  `LTI-007` duplicate in `/app/play` move to S6. In Canvas, S5's safe-editing dialog offers reset or cancel (D-093).
- **Consequences:** Amends D-061 and D-062. S6's checklist carries the three items.

### D-099 · The API contract gets binary responses and `DELETE`
- **Context:** D-077 describes every route as JSON in `packages/api-contract`. The portfolio returns Markdown and PDF
  files, and removing a co-author or a bank listing is a `DELETE`. `apiRoutes.ts` and `openApi` are close to 200
  lines.
- **Decision:** A route may declare `mediaType` for a binary or text answer, which the OpenAPI document shows with
  `Content-Disposition: attachment`. The web app's `apiRequest` gets `DELETE`. The route list and the OpenAPI builder
  are split by area.
- **Consequences:** Amends D-077. `docs:api` and the route test keep the document and the mounted routes in step
  (`DOC-012`).
- **Amendment (2026-10-28, S5 contracts):**
  - **Query parameters:** a route may declare `query`, documented as `in: query` parameters (people search, course
    code, export format).
  - **Leaf modules:** `content.ts` imports only the leaf modules `learnerInfo.ts` and `sourceAttribution.ts`, so the
    contract has no import cycle that would leave a schema undefined at load.
  - **Deliberate 5xx codes:** the studio's own 5xx answers (`hvl:duplicate-failed`, `hvl:pdf-*`) keep their code
    and translated message, like the authentication 503s.
  - **Areas:** each studio area registers routes only, under `/api`, in its own module; a path-less `router.use`
    would run for every later area and is refused by a test. Middleware sits on the route itself.
  - **The web app** imports only types from the contract, so zod stays out of the browser bundle.

### D-100 · The S5 gate, and the ALU and pilot review left open (Q17)
- **Context:** The studio's texts, patterns, references, mappe template and criteria, and the bank's consent text, are
  drafts until ALU confirms them. Teachers in the pilot have not tried the patterns. The owner decided on 2026-10-28
  that S5 may close with this review requested and open.
- **Decision:** The S5 gate is the S1–S4 gate plus:
  - `npm run content:check`;
  - `npx vitest run -t "PED-0"`, `-t "PROD-001|PROD-009"`, `-t "PROD-007|PROD-013"` and `-t "MAPPE-"`, and each S5 ID
    on its own;
  - `npm run spec:trace -- --check --done-through=S5`;
  - `WEB_APP=dev npm start` showing the studio pages and downloading both exports.

  The review is open question Q17, with a review packet in `docs/reference/alu-review-s5.md`.
- **Consequences:** Q17 must be answered before the pilot. The manual PDF check with PAC or NVDA is recorded in the
  accessibility results.

### D-101 · Session 6: order, specs to load, insight in tabs, and what passes to the bachelor students
- **Context:** S5 passed its gate on 2026-10-30 (`b8ab740`), and PR #8 merged it into `main` (`47e235e`), which also
  answers Q16: GitHub now runs CI. S6 is the last planned session: the xAPI → Canvas grade bridge, teacher insight
  with *k*-suppression, the privacy jobs, deployment and operations, and the carry-overs from S4 and S5 (PROGRESS,
  S6). It is too large for the days before 1 November 2026, when the project proposal for HVL's bachelor students in
  programming (spring 2027) goes to HVL; their project is to review this AI-written code with their own tools and to
  finish the Canvas integration against ALU's test instance. Mapping S6 (six agents, 2026-10-30) also found that
  PROGRESS's spec-load row for S6 ("02 §5–7; 05; 00 §6") is narrower than its checklist, while CLAUDE.md §4 says to
  read only the listed specs, and that several parts need HVL's own Canvas, Feide or servers, which this environment
  cannot reach.
- **Decision:** The owner decided on 2026-10-30:
  - **Order: learning data first.** (1) The grade bridge: `LTI-010`…`LTI-013`, `DATA-012`, `LTI-008` and the bridge
    part of `H5P-009`. (2) Insight: `INS-001`…`INS-010`, `PROD-010`, the **Innsikt** tab of `LTI-006`, results by
    version (`PROD-013`) and the mappe's real results source (`MAPPE-003`, D-095). (3) The privacy operations:
    `DATA-003`…`DATA-005`, `DATA-007`, `DATA-008`, `DATA-010` and `NFR-006`. Then deployment and operations
    (`NFR-001`, `NFR-002`, `NFR-007`, `SEC-004`, `SEC-006`, `UD-040`, Chromium in the image for `MAPPE-004`), then the
    carry-overs (the language overlay with `H5P-010`, problem reporting, upstream drafts). Before 1 November the
    realistic target is the start, the probes, the shared infrastructure, the grade bridge and insight, with parts of
    the privacy operations; the rest continues afterwards or passes to the students.
  - **Specs to load in S6:** 02 §4–§8; 05 (all); 00 §3 (journeys J1–J5) and §6; 01 `H5P-009`, `H5P-010`, `SEC-004`
    and `SEC-006`; 03 `UD-003` and §6 (`UD-040`); 04 `MAPPE-003` and `MAPPE-004`.
  - **Insight lives in tabs only:** an **Innsikt** tab on the activity page `/aktivitet/[id]` and in the Canvas view
    `/app/play`, one context at a time (D-106). There is no `/innsikt` page, so CLAUDE.md §2 (the `apps/web` routes),
    spec 05's code location (`apps/web/src/app/innsikt/`) and the Evaluator Guide §4.1 are amended.
  - **Running the session:** the hourly restart task stays on until S6's gate passes, and the gate keeps its full
    form, run in parts (D-113).
  - **What passes to the students** when S6 does not reach it, each with a design, a seam or a checklist:
    - the Canvas side of the studio that D-098 moved to S6: the content bank and "new from a pattern" in the Deep
      Linking picker, and the `LTI-007` duplicate in `/app/play`;
    - `LTI-009` Dynamic Registration (COULD), which needs a Canvas administrator to try and must not be undone by the
      start-up sync of `LTI_PLATFORMS` (D-051); S6 writes its design only;
    - confirming against the real services what S6 can only mock: HVL's Feide client (Q3); the developer key, the
      client and deployment IDs and `feide_login` (Q4); the AGS token audience, content type and error answers
      (D-104); how Canvas shows the line-item label (D-105, Q8); NRPS paging and role filter (`LTI-008`); a course
      copy keeping `custom.contentId` (`LTI-007`);
    - the Lumi path (D-112), including the `image-size` audit exceptions that expire on 2027-01-31 (D-030), early in
      the students' term, after which `check:audit` fails unless one of D-112's choices has been made;
    - whatever of the operations and carry-over steps is not reached.

    One index, `docs/handoff/README.md` (written in S6's step 7), says what is done, what needs HVL, where the
    live-contract seam is (`apps/server/live/`: an opt-in suite that runs the mock-platform tests against HVL's test
    Canvas and real Feide) and what the Canvas acceptance checklist holds. It links the runbook, the deployment
    checklist and the privacy documents instead of repeating them.
- **Alternatives considered:** (a) Operations first, so that a deployable image exists early: the owner chose
  learning data, which is the product's purpose (spec 05: insight for the next seminar) and the part nobody can
  build from the specs alone. (b) A separate `/innsikt` overview across activities and courses: spec 05 §1 defines the
  view as one activity in one context, and an overview across contexts invites the differencing D-106 guards
  against. (c) Reaching everything before 1 November by testing less: the owner kept the full gate (D-113).
- **Consequences:** PROGRESS's S6 row and checklist change in the same step. A part handed to the students is listed
  in the hand-off index, in PROGRESS's open items and in the Evaluator Guide's limitations, and its requirement is
  tested only for what S6 built. Where a MUST cannot pass without such a part (J1's Canvas half, "new from a pattern"
  in the picker, which `LTI-005`'s "E2e in J1" needs), the J1 test is split and the gap gets its own `SPEC-DEVIATION`
  amendment once it is certain, not before. What J5's end-to-end test covers (its staging-to-production promotion is
  an operations procedure, not a page) is decided at the integration step, also by amendment.
- **Amendment (2026-11-05, S6 step 7: problem reporting for the pilot):** the owner decided on 2026-10-24 that the
  pilot's testers report problems through GitHub issue forms, with a short tester guide in Nynorsk (PROGRESS, S4 and
  S6 step 7). This records how.
  - **Two forms and nothing else:** `.github/ISSUE_TEMPLATE/feil.yml` (a fault) and `uu-barriere.yml` (an
    accessibility barrier) ask for the steps, what was expected and what happened, the device, the browser, the
    assistive technology and the zoom, the page or tab and the activity type (the ten authorable types by the web
    app's Nynorsk names), a screenshot and the severity. The fault form also asks for the exact error text, the time
    and, for HVL IT, the server's log lines as a code block; the barrier form asks for the manual protocol's set-up
    and result file when the barrier was found in a protocol run. `config.yml` turns blank issues off, so no issue
    skips the forms, and links the guide (`docs/testing/rapportere-problem.md`) and the security policy.
  - **No personal data in an issue:** each form opens with the rule and requires a ticked confirmation: no names of
    students or colleagues, no e-mail addresses, Feide IDs, national identity or student numbers, no students'
    answers, and screenshots cropped or covered (Canvas shows the user's name and picture). The server's log lines
    may be pasted, because they hold no personal data by design (`DATA-009`); Canvas's and the browser's logs may
    not. A log line that does show personal data is itself a privacy fault and is reported privately. An issue is
    a path from the pilot to development, so this is `DATA-010`'s "production data is never copied to development"
    applied to issues; a fault is reproduced with synthetic test data only.
  - **Security goes privately:** `SECURITY.md` names HVL's contact (a placeholder the owner fills) and GitHub's
    private vulnerability reporting (which the owner turns on). A vulnerability, or a privacy fault that someone could
    misuse, never goes into an issue or a pull request.
  - **Severity and labels:** three levels, and the reporter picks the highest that fits: 1 *Kritisk* (someone cannot
    use it at all, or it concerns privacy or security), 2 *UU-barriere*, 3 *Kosmetisk*; a barrier that stops
    someone completely is level 1. The labels are listed in `.github/labels.yml`: two types, the three severities,
    four statuses and `H5P oppstraums`. A form adds its type label and `treng vurdering`; the person who triages sets
    the severity label that matches the reporter's choice, because a form cannot set a label from a choice. The
    owner creates the labels with `gh label create` (`docs/testing/labels-and-triage.md`); the agent creates nothing
    on GitHub.
  - **How a problem is fixed:** it is reproduced in the test set-up, a test that fails is written first, the cause is
    fixed, the area's tests and the gate pass, and the change goes on a branch with a pull request that HVL reviews
    and merges. A problem seen only in HVL's Canvas or Feide needs the error text and the server's log lines; one seen
    only on a device or with a screen reader needs a precise description and a re-test by HVL (`treng HVL-test`).
    H5P's own barriers are repaired at run time or registered (D-080) and reported upstream (D-112). Manual results
    stay dated in `docs/accessibility/results/` (D-079), linked from the issue and back.
  - **Language:** the guide and the forms are in Nynorsk only: GitHub's forms have no language switch, they are not
    product UI (the three locales of `DOC-009` cover the product), and the pilot's testers read Nynorsk. The
    maintainers' label and triage document is in English, as developer documents are.
  - **Alternatives considered:** (a) a feedback form in the product: it would store free text that can hold personal
    data, would need its own privacy review, and would come too late for the pilot; (b) e-mail to a shared inbox: no
    labels, no link from a problem to the test and the pull request that fix it, and nothing the bachelor students
    can pick up; (c) a GitHub Actions workflow that sets the severity label from the choice: it needs write access to
    issues and would run on text from anyone, for a step a person does in seconds.
  - **Consequences:** `tools/issue-forms/` checks the forms, the chooser and the label list on every test run. The
    hand-off index links the guide. Before the pilot the owner creates the labels, fills in HVL's security contact
    and turns on private vulnerability reporting. If the repository moves, the absolute links in the forms and in
    `config.yml` move with it.
- **Amendment (2026-11-05, S6 step 7: the students' hand-off index, the live-contract seam and the Canvas
  acceptance checklist):** decided before the documents and the seam were written.
  - **The index:** `docs/handoff/README.md` is in English, the language of the developer documents and of the
    students' project (`DOC-009`), with a short summary in Nynorsk at the top. Five parts: what is done, by session and
    requirement, with where to read it (the README module maps, this file, `docs/TRACEABILITY.md`, the spec site,
    PROGRESS's gate output); what needs HVL (the open questions, hosting, the DPO, the manual accessibility run, the
    200-learner load test, the restore drill and the owner's own tasks); what passes to the students; suggested review
    targets for their code-review project, the riskiest modules first, each with why; and how to set up (the
    Codespaces container, a local machine, CI). It links the runbook, the deployment checklist, the privacy documents
    and PROGRESS instead of repeating them, and names no person.
  - **One design note per item that passes on**, beside the index: `canvas-studio.md` (D-098's three items),
    `dynamic-registration.md` (`LTI-009`), `branching-paths.md` (`INS-004`, deferred by D-115),
    `insight-freshness.md` (Q24), `research-export.md` (the students' part of `docs/privacy/research-export.md`,
    Q25), `simplification-check.md` (plan step 10's check, for whatever S6 does not reach), `lumi-path.md`
    (D-112's three choices before 2027-01-31) and `live-contract-seam.md`. A note states what is known, the options
    and a recommended default, the tests it would need and what must be decided first. It decides nothing: each choice
    gets its own decision or amendment here before code (CLAUDE.md §1).
  - **The live-contract seam (`apps/server/live/`):** D-101 above describes it as running "the mock-platform tests
    against HVL's test Canvas". As written that cannot work: those tests drive the mock's own controls (fault
    injection, `setMembers`, `deleteLineItem`) and launch made-up users, which a real Canvas has no equivalent for.
    The seam instead states each fact the mocks assume as a check that can run against either platform: the
    client-credentials token (the assertion's audience, the token answer, a refused audience, a scope the developer
    key lacks); AGS (the line item a Deep Linking return created, with its label in the configured `AGS_LABEL_MODE`,
    a line item read, 404 for a missing line item, 401 without the `score` scope and with a bad token, the answer for
    a user outside the course and, only with a named test student, a score sent by our own `AgsScoreClient`); NRPS
    (the media type, the full role URI against the short name `Learner`, paging links, no names or e-mail addresses
    under `privacy_level` `anonymous`, 401 for a token without the NRPS scope); and Feide's discovery document and
    key set. The checks call the server's own modules where one exists (`signClientAssertion`, `AgsAccessTokens`,
    `AgsScoreClient`, `scoresUrlOf`, `outcomeOfStatus`, `LEARNER_ROLE_URI`, `activeLearnerCount`,
    `buildDeepLinkItems`), so a difference shows in the code that runs in production, and each failure message names
    the mock module that assumed otherwise.
  - **When it runs:** only when asked. The `LIVE_CANVAS_*` variables select ALU's test Canvas, with
    `LIVE_DATABASE_URL` and `LIVE_DATA_ENCRYPTION_KEYS` of the test server whose `/lti/keys` the developer key
    names, from which the tool key is read as the grade worker reads it, read-only. `LIVE_FEIDE_ISSUER` selects real
    Feide's public discovery. `LIVE_TARGET=mock` runs the same checks against the mock Canvas and the mock Feide on
    the local services, so a check is known to work before it meets Canvas, and refuses to start when a Canvas target
    is also set. With none of them every check is skipped; a partly set Canvas target fails at once, naming the
    missing variables, rather than skipping. The tests use `describe.runIf`, as `realClamd.test.ts` does, so
    spec-trace counts their `[ID]` titles; they lie outside the root Vitest projects, so the gate's per-ID runs do not
    select them, and they are evidence about Canvas only through a dated run recorded with the checklist.
  - **Safety:** the Canvas checks read only the platform row (and its key) from the test server's database, post a
    score only when `LIVE_CANVAS_STUDENT_SUB` names a test student, and never print a token, an assertion, a key or a
    member's ID (`DATA-009`). They are for a test course with test accounts only, never a course with real students.
  - **The Canvas acceptance checklist** (`docs/handoff/canvas-acceptance.md`) holds the steps against ALU's test
    instance that a test cannot automate: the developer key and deployment (Q4), launches in a browser that blocks
    third-party cookies, the Deep Linking round trip from each placement (Q13), the assignment name and points Canvas
    shows (Q8), a score in the gradebook, a deleted assignment, a course copy (`LTI-007`), Student View (D-102's
    test user), `feide_login` (Q4) and a real Feide login (Q3), and the seam's run. Each step names the mock
    assumption it confirms and what changes when Canvas differs: a decision or amendment first, then the mock and its
    tests, then the code. Results are recorded dated, without personal data.
  - **Alternatives considered:** (a) a Playwright flow that signs in to Canvas to automate the Deep Linking round
    trip: it needs a test account's password in the environment and breaks with each change to Canvas's pages; the
    checklist does it by hand and the seam checks its result through AGS. (b) A developer key for the seam alone:
    Canvas ties a line item to the tool that created it *(verify)*, so a second key could not read or score the
    tool's line items. (c) Running the seam against the mock in every CI run: worth doing, but it needs a script and
    a CI step outside the hand-off's files (below).
  - **Consequences:** for the integrator: a root script `test:live` (`vitest run --root apps/server --config
    live/vitest.live.config.ts`), `apps/server`'s `typecheck` script adding `live/tsconfig.json`, a CI step with
    `LIVE_TARGET=mock` if wanted, and links to the index from the root README's documentation map, the Evaluator
    Guide's limitations and PROGRESS's step 7.
- **Amendment (2026-11-05, S6 step 7: problem reporting, after review):** a review of the reporting files changed
  three things before the pilot. (1) *Health data:* why someone uses assistive technology is health information
  (GDPR art. 9), and an issue ties it to the reporter's GitHub account in public. The forms ask which assistive
  technology was used and say that the reason is not needed; the guide adds health to what is never written and
  offers the contact person, who opens the issue without the tester's account; triage removes such text like other
  personal data. (2) *Level 2, UU-barriere,* is any barrier that hinders someone or withholds information while they
  can still go on, also without assistive technology (low vision, no sound, a video without captions); level 1 stays
  "cannot use it at all". (3) *What an edit cannot undo:* an uploaded screenshot stays reachable at its URL after it
  is removed from the text *(verify)*, and notification e-mails cannot be recalled, so the guide asks testers to edit
  at once and tell their contact person, and triage asks GitHub Support to delete the file; real data about someone
  still goes to the DPO the same day.
- **Amendment (2026-11-05, S6 step 7: the live-contract seam and the hand-off index, after review):** a review of
  the seam and the index changed four things before hand-off. (1) *What a failing check prints:* Vitest prints what
  an assertion was given, so the NRPS checks printed members' `user_id`s and, in the very case they exist to catch, a
  member's name and e-mail address. They now compare counts and booleans only; the seam's safety rule above holds
  for failures too. (2) *Where a token goes:* a line item's `id` and a `Link: next` URL come from Canvas's answers,
  and the seam sent the bearer token to them unchecked; a URL that is not on `LIVE_CANVAS_API_ORIGIN` is now refused
  before anything is sent (`onApiOrigin`, tested in `canvasRequests.test.ts`), as the server checks a launch's
  service URLs (D-104). (3) `LIVE_AGS_LABEL_MODE` set alone counts as a Canvas target set in part and fails loudly,
  like `LIVE_CANVAS_STUDENT_SUB`. (4) *The index and the checklist as built:* `/app/play` shows **Innsikt** and
  **Poeng til Canvas** only to a launch that may edit (D-106's amendment), so a copied course's teacher who may not
  edit sees **Spel** only; the checklist expects that, and `canvas-studio.md` lists `LTI-007`'s insight tab with the
  duplicate. The index says which parts of `LTI-005` and `LTI-007` are built, since TRACEABILITY marks a requirement
  *tested* once one test names it.
- **Amendment (2026-11-05, S6 step 7: the integration):** decided before the integrator's changes; it applies what
  the five step-7 workstreams (the language overlay, problem reporting, the upstream drafts, the hand-off index with
  the live-contract seam, and the hardening after step 6's review) left for integration.
  - **The seam runs from the root and in CI against the mocks.** A root script `test:live` runs
    `apps/server/live/vitest.live.config.ts`; `apps/server`'s `typecheck` also checks `live/tsconfig.json`; and CI runs
    `npm run test:live` with `LIVE_TARGET=mock` after the end-to-end step (about 10 s), so a change to a mock or to the
    server code the seam calls cannot break the checks unnoticed before the students point them at Canvas. Without the
    variable, or with a Canvas target, nothing in CI changes: CI never holds a Canvas or Feide secret.
  - **One read of `content/h5p-tekstar/`.** `main.ts` passes the start-up's loaded H5P texts to `createH5pRuntime`
    (D-111), so the overlay the engine uses is the one the start checked, and a test's content folder reaches the
    engine (`startupLanguageOverlay.test.ts`). `createH5pRuntime` still loads the folder itself when no overlay is
    given (the seed command, the test beds).
  - **InteractiveVideo's scored end-screen summary** (D-111's review amendment) becomes the third entry of D-080's
    English-text register (`UPSTREAM_ENGLISH_TEXTS`), with a draft in `docs/upstream/h5p-accessibility/` (D-112);
    the conformance report shows it under 3.1.2. Checked on 2026-11-05 at the pinned commit and on the default branch
    (114f513): both pass `endCardTableRowSummary`, which the semantics do not have.
  - **Links:** the root README, PROGRESS and the Evaluator Guide link the hand-off index, the tester guide, the
    security policy and the upstream index; the index lists every workstream's hand-off item.
- **Amendment (2026-11-05, S6 step 8: the journey tests and the Canvas half of the studio):** it records what the
  Consequences above left to an amendment. The step-8 tests cited D-101 for both before it existed, and spec 02 §8
  still said these parts "come in S6" (found in the docs-trace review). The tests named are in `apps/server/`.
  - **J1 is split** (`SPEC-DEVIATION` from `LTI-005`'s "E2e in J1" and `PROD-001`'s "e2e for J1"). The picker lists
    the author's own and co-authored activities only: its content bank (`LTI-005` (a)) and «Create new» from a
    pattern (`LTI-005` (b), J1 step 2) pass to the students with `docs/handoff/canvas-studio.md` parts 1 and 2, as
    the `LTI-007` duplicate in `/app/play` and a copied course's **Innsikt** tab do with its part 3. J1 is proved in
    two halves. The portal half, steps 2–5 as the portal has them (a pattern's skeleton with placeholders, the check,
    publishing despite an error with a reason): `e2e/patternToPublish.e2e.test.ts` and
    `e2e/publishWithReason.e2e.test.ts`. The Canvas half, steps 1 and 6 (the picker from *Add item → External tool*
    as an assignment, a graded resource link with a formative line item, a learner's score in the gradebook):
    `e2e/journeyPlaceInCanvas.e2e.test.ts`. The picker's code carries `SPEC-DEVIATION: D-101`
    (`src/lti/deepLinking/deepLinkActivities.ts` and `deepLinkRoutes.ts`), and spec 00 §3 J1, `LTI-005`'s Verify
    line and spec 02 §8's `LTI-005` and `LTI-007` rows say what passes on. The deviation ends when `canvas-studio.md`'s
    parts are built and one J1 test runs from the picker's «Create new» to the gradebook.
  - **J5's coverage.** Step 1 (ALU edits a pattern's guidance in the content files alone, `PED-011`) is
    `e2e/journeyGovernance.e2e.test.ts`. Step 2 has no page of its own: libraries arrive by the seed step from the
    hash-checked bundle (D-041, D-110) or by an admin's `.h5p` import. That only `admin` installs or updates
    libraries, also through an uploaded `.h5p`, and that nobody installs from the Hub, is proved over HTTP by
    `test/http/packageImport.int.test.ts` and `test/http/ajax.int.test.ts` (`H5P-006`, `SEC-003`, `H5P-011`), not in
    a browser. Installing a new version in staging, verifying it and promoting it to production is the procedure *A
    new content-type version* in `docs/ops/runbook.md` §2: the re-pinned manifest in a pull request, one image with
    its bundle, the seed step and checks in staging, then the same image in production. No test runs it; HVL
    operations does.

### D-102 · `SPEC-DEVIATION` LTI-010: the xAPI bridge is plain JavaScript in the player document, for learners only
- **Context:** `LTI-010` puts the bridge in `packages/hvl-h5p-theme/src/xapiBridge.ts`: it subscribes to
  `H5P.externalDispatcher` and posts statements to `/api/h5p/xapi` every 2 s and on `pagehide`, with the ltik or the
  CSRF token, retrying from an in-memory queue and never slowing the activity down. `H5P-009` injects it "inside the
  H5P iframe", CLAUDE.md §2 describes the theme package as "injected into H5P player and editor iframes", and `UD-003`
  says the bridge adds the visually hidden ✓/✗ text. What S4–S6 found:
  - The theme's client scripts are plain JavaScript (an IIFE with JSDoc: `feedbackPrefixes.js`, `a11yRepairs.js`,
    `reducedMotion.js`), which the package exports from `src/` and the server serves unbundled under
    `script-src 'self'` (D-070). There is no browser build for TypeScript.
  - H5P Core relays every event raised in an iframe it wrote itself (`H5P.isFramed && H5P.externalEmbed === false`)
    to `window.parent.H5P.externalDispatcher` (`h5p.js`). The document that holds `H5PIntegration` therefore sees the
    statements of div-embedded and iframe-embedded content alike. A bridge only inside the iframes would miss
    div-embedded content, one in both places would send each iframe statement twice, and every frame would need the
    credential.
  - The hidden prefix already comes from `feedbackPrefixes.js` (D-072 amendment (a)); a second one from the bridge
    would be announced twice.
  - H5P sends no attempt identifier, but `DATA-012` stores an `attemptId`.
  - Authors play activities too: the portal's **Spel** tab is the author's preview, and teachers open `/app/play`.
- **Decision:**
  - **File and place:** `packages/hvl-h5p-theme/src/xapiBridge.js`, plain JavaScript in the style of its siblings.
    It runs only in the player document that `h5p/render/playerPage.ts` renders (`/h5p/play/:contentId` in the portal,
    `/lti/play` in Canvas): not in Core's iframes, not in the Next.js page around them, and never in the editor.
  - **Once per statement:** it subscribes to that document's `H5P.externalDispatcher` and queues a statement object
    once, so a statement relayed from a Core iframe is not queued twice. Probe P1 checks this on the ten real types.
  - **Learners only:** the player page loads the bridge only for a learner principal (whose highest role is
    `learner`), and the server stores and grades statements only from one; anyone else's request stores nothing.
    `LTI-011`'s View check still applies, and in Canvas the content must also be the launched activity.
    Previews in the portal and teachers' plays in Canvas never reach insight or the gradebook.
  - **Attempts:** the bridge makes a random `attemptId` for the root activity when the page loads, and a new one after
    the root's scored `completed` or `answered` statement, so a retry is a new attempt. Probe P1 records the real
    attempt boundaries of the ten types; a different rule is an amendment made before the mapper is written.
  - **Credentials:** in Canvas, the ltik as `Authorization: Bearer` from the page's memory (`LTI-003`); in the portal,
    the session cookie with the `X-CSRF-Token` header (D-057). `/api/h5p/xapi` takes no ltik in the query (D-058,
    D-069).
  - **Sending:** a batch every 2 s. On `pagehide`, `fetch` with `keepalive: true`, which can carry those headers
    (`navigator.sendBeacon` cannot). A failed batch stays in the in-memory queue and is retried while the page lives;
    nothing goes to browser storage, and the activity never waits for the bridge. Browsers limit keepalive requests
    to 64 KiB in flight per page, so a very large last flush can lose its tail; for formative data that is accepted.
  - **Time:** the stored `timestamp` is when the server received the batch, not what the browser claims.
  - **No feedback text:** the bridge adds no ✓/✗ prefix; `feedbackPrefixes.js` does (D-072).
- **Alternatives considered:** (a) A bridge inside every H5P iframe, as `H5P-009` reads: statements missed or sent
  twice, and the ltik or CSRF token handed to every frame. (b) TypeScript compiled for the browser: a build step for
  one file that its siblings do not have. (c) Storing everyone's statements and filtering when reading: previews
  would still be stored as learning data, and the grade worker would need the same filter.
- **Consequences:** `SPEC-DEVIATION` from `LTI-010` (the file is JavaScript, `xapiBridge.js`) and, for the bridge,
  from `H5P-009`: it runs in the player document, not "inside the H5P iframe", so the acceptance's check of the
  iframe document becomes a check of the player document (the theme part is unchanged; D-070 deviated from `H5P-009`
  the same way for nonces). The code carries `SPEC-DEVIATION: D-102`. Amended in the same step: CLAUDE.md §2 (the
  bridge's file and where it runs), `H5P-009`, and `UD-003` (the hidden prefix comes from `feedbackPrefixes.js`,
  never from the bridge, as D-072 amendment (a) already decided). Residuals, for the DPIA input and the students'
  checklist: Canvas's Student View sends the `TestUser` role, which D-059 maps to `learner`, so a teacher's Student
  View play counts as one learner in insight and is graded for Canvas's test student; reloading the page in
  the middle of an attempt starts a new `attemptId`, which inflates `INS-001`'s median attempts; and a learner can
  forge their own statements and attempt IDs, which `LTI-013` already accepts.
- **Amendment (2026-10-30, probe P1):** D-115 makes three parts of this decision concrete. *Once per statement:* the
  bridge registers only in a document that is not one of Core's iframes (`window.frameElement` is not an
  `h5p-iframe`) and ignores an event that `H5P.isFramed && H5P.externalEmbed === false` marks as relayed; a set of
  seen events cannot work, because each window's bridge has its own. *Learners only:* the bridge is the last script
  in `playerGlobalAssets`, and the player page leaves it and its configuration out for anyone but a learner
  principal; without a configuration it does nothing. The server's own check is unchanged.
  *Attempts:* the rule stands, written as `attemptId` = `<viewId>:<n>`. The bridge sends only the statements the
  server stores, each with a `statementId` that the server inserts once, and the stored `timestamp` keeps the
  batch's order (D-115).
- **Amendment (2026-11-04, step 3 integration):** the bridge is three player-only scripts, not one file, to keep
  within DOC-007's 200 lines: `xapiStatements.js` (D-115's root tests and the cut), `xapiBatching.js` (sizes, fitting,
  back-off) and `xapiBridge.js`, still the last script in `playerGlobalAssets` (`XAPI_BRIDGE_FILES`, never in
  `HVL_THEME_FILES`, so never in the editor). Its configuration is a separate inert JSON block `#hvl-xapi-bridge`
  (endpoint, content ID and version, and the request's own ltik or CSRF token), not a key of `H5PIntegration`, so
  Core's iframes, which copy `H5PIntegration`, never see the token. The endpoint must be same-origin path segments
  (`/api/h5p/xapi`), or the bridge does not start. ESLint's `LTI-003` storage ban covers the three scripts. Where
  CLAUDE.md §2 and spec 01's `H5P-009` and spec 02's `LTI-010` notes name `xapiBridge.js` alone, they mean these
  three (CLAUDE.md is the owner's to amend). The end-to-end test `e2e/xapiToCanvas.e2e.test.ts` runs the bridge in a
  real Canvas launch into `/app/play` and checks that a portal author's preview loads none of it.
- **Amendment (2026-11-04, the step-4 privacy review: Canvas's Student View):** *Found:* the residual above is worse
  than a single extra learner. Canvas's Student View launches a test student with the LTI `TestUser` role
  (`http://purl.imsglobal.org/vocab/lti/system/person#TestUser`, which D-059 maps to `learner`), and each «Reset
  Student» makes a new test student, so a new `sub` and a new `learnerKey` *(verify with TeCopp)*. A teacher who
  plays *k* − 1 test students beside one real learner makes a group of *k* in which every value is that learner's,
  so insight, the mappe and every *k* count would show what one learner did. *Decided:*
  - **Carried, not refused:** the launch facts say `testUser` when the roles claim holds the `TestUser` role
    (`lti/LtiRoleMapper.ts` `isLtiTestUser`, read in `lti/launchFacts.ts`), and the principal carries it as
    `Principal.lti.testUser` (`lti/ltikPrincipal.ts`). Nothing else about the principal changes: it is a learner.
  - **Stored, flagged:** a test student's statements are stored as before, with `XapiStatement.testUser = true` (a
    column, default false; migration `s6_test_user_statements`), so the grade worker still sends its score and a
    teacher can test the passback to Canvas's gradebook. The flag comes from the principal, never from the body.
  - **Left out of every aggregate:** insight's statement reader (`insight/data/insightStatements.ts`) and the mappe's
    results source (`learningDesign/mappe/storedActivityResults.ts`) read only rows with `testUser = false`, so a test
    student is never in a view, a distribution, a «Starta» count, a mappe group or any other count compared with
    *k*. The grade queue (`grades/`) reads one learner's own rows by `learnerKey` and is unchanged.
  - *Not chosen:* storing nothing for a test student (the teacher could not test the passback, and the grade job
    needs stored results, D-104); keeping test students out of the counts by their role at read time (the role is
    not stored, and every reader would need it).
  - *Consequences:* `testUser` is a field outside `DATA-012`'s list, a `SPEC-DEVIATION` like `academicYear` (D-107):
    it holds no statement data, only that the launch was Canvas's test student; spec 05 gets a note on `DATA-012`.
    The data inventory has its row. The purge and the data-subject CLI treat these rows like any other. Canvas's NRPS
    count (`LTI-008`) is Canvas's: whether it lists the test student is not known *(verify with TeCopp)*; if it
    does, the course count is one higher than the real learners, which only lowers a completion rate. Verified by
    `LtiRoleMapper.test.ts`, `launchFacts.test.ts`, `xapiTestUser.int.test.ts` (mock Canvas launches with the
    `TestUser` role through the real ingestion route: the flagged rows, the queued grade job, and the insight route,
    where four learners and two test students stay «< 5») and `storedActivityResults.int.test.ts`.

### D-103 · Course contexts are stored with their platform: `<platformId>:<contextId>`
- **Context:** `DATA-012` stores a `contextId?` per statement, `InsightSnapshot` has one, `LTI-008` caches a learner
  count per context, and `INS-007` limits a Canvas author to "that context only". A Canvas context ID is unique within
  one Canvas only. Every hosted Canvas shares the issuer `https://canvas.instructure.com`, so a platform is known by
  issuer and client ID (`docs/reference/canvas-platform-values.md`, D-051), and Canvas's test and beta instances are
  copies of production with the same course IDs *(verify with TeCopp)*. `LtiPlacement` keeps `platformId` and
  `contextId` apart, but `XapiStatement.contextId` and `InsightSnapshot.contextId` hold the bare ID, so courses from
  two of HVL's Canvas instances could merge in insight.
- **Decision:** Wherever S6 stores or compares a course for insight and grades, it uses the string
  `<LtiPlatform.id>:<context ID>`, where the context ID is the launch's context claim (`idToken.launch.context.id`,
  read in `lti/launchFacts.ts`; never ltijs's `LaunchContext.contextId`, CLAUDE.md §5). That covers
  `XapiStatement.contextId`, `InsightSnapshot.contextId`, the Redis key of the NRPS learner count, the insight scope
  and its list of contexts (D-106), and the data-subject export (D-108). The platform ID is a UUID, so the first `:`
  splits the string whatever the context ID contains. A portal play has no context (null). One module builds and
  parses the string; nothing else joins or splits it.
- **Alternatives considered:** (a) A `platformId` column beside `contextId` on the analytics tables: tidier, but a
  field outside `DATA-012`'s list (a `SPEC-DEVIATION`), and every index and query would need both. (b) Keeping the bare
  ID: a teacher in HVL's production Canvas could see aggregates that include plays from a test instance.
- **Consequences:** `DATA-012`'s field list is unchanged; the data inventory says what the value holds. The platform
  ID is stable while the platform stays in `LTI_PLATFORMS`, and a removed platform is deactivated, not deleted
  (D-051), so stored contexts still resolve. The NRPS count key and the xAPI rate-limit key are added by hand to the
  inventory's Redis section, which the inventory check does not read. `H5PUserData.contextId` (learner state per
  course, `auth/principalToH5pActor.ts`) keeps the bare ID: a collision there only shares one learner's own saved
  state between two copies of the same course, while changing the key would reset every learner's saved progress.
  The students' checklist names it.
- **Amendment (2026-11-04, step 3 integration):** the one module is `apps/server/src/xapi/platformContextKey.ts`
  (`platformContextKey`, `parsePlatformContextKey`, `principalContextKey`); the NRPS count imports it. *A Canvas
  launch without a storable course* (an empty context claim, over 255 characters, or with a line break; ltijs accepts
  such a launch): a learner's xAPI batch is answered 202, nothing is stored, and the log counts it as `noCourse`.
  Storing it under null would make it a portal play, 403 would misread a launched activity, and a 500 would make the
  bridge resend for as long as the page is open. Spec 02's `LTI-011` note says the same.

### D-104 · `SPEC-DEVIATION` LTI-012: our own minimal AGS client in a durable worker, not ltijs's `submitScore`
- **Context:** `LTI-012` has a worker call `context.grading.submitScore(lineItemUrl, …)`; spec 02 §1 lists
  `grading.submitScore` on ltijs's `LaunchContext` among "the APIs used below"; and CLAUDE.md §5 names
  `context.grading.submitScore` among the ltijs 7 calls to use (D-005). In ltijs 7.0.7 that method exists only on a
  `LaunchContext`, which `Provider.getLaunchContext(ltik)` rebuilds from a live ltik (24 h). It takes the platform and
  the learner's `sub` from that context, and its token from an internal `AccessTokenManager`
  (`services/grading/grading.service.js`). The package exports only `Provider` and types (its `exports` map has `"."`
  alone), so neither service can be used without a launch. A durable worker runs after the learner's request is gone
  and holds no ltik; keeping one for it would store a bearer credential for the learner's whole launch, against
  CLAUDE.md §1 (the ltik is kept in memory only). `LTI-012` itself already lets a job that outlives the 24 h "request
  a new client-credentials token itself".
- **Decision:**
  - **Token:** `AgsScoreClient` in `apps/server/src/grades/` requests the client-credentials token itself, from the
    first attempt. Its JWT client assertion is signed RS256 with the tool's private key for that platform, read through
    ltijs's `Provider.platformManager` (`getPlatformById`, `getPrivateKey`; our `PrismaLtiDatabaseManager` decrypts
    it, D-056). It carries the claims ltijs's own token manager signs: `iss` = `sub` = the client ID; `aud` = the
    platform's token endpoint (ltijs's default while `authorizationServer` stays unset, which Canvas accepts,
    `canvas-platform-values.md` §2); a fresh `jti`; a 60 s lifetime; and `kid` = the platform ID, which `/lti/keys`
    publishes. Scopes: `…/lti-ags/scope/score` and `…/lti-ags/scope/lineitem.readonly`. A token is cached per platform
    and scope until shortly before it expires, and is never logged.
  - **Score:** a `POST` to the line item's URL with `/scores` added to its path (any query string kept, as ltijs
    does), with the content type `application/vnd.ims.lis.v1.score+json` and `LTI-012`'s body: the learner's `sub` as
    `userId`, `scoreGiven`, `scoreMaximum: 100`, `activityProgress: 'Completed'`, `gradingProgress: 'FullyGraded'`
    and `timestamp`.
  - **Queue:** a `GradeSyncJob` is written only for a learner principal in a Canvas launch (D-102), a root statement
    (no `subContentId`) with the verb `completed` or `answered` and a `result.score`, and a placement found by
    `(platformId, contextId, resourceLinkId)` that has a `lineItemUrl`. Jobs are idempotent per
    `(placement, learnerKey, attemptId)`: a later scored statement of the same attempt updates its job. The learner's
    `sub` comes from the request's launch and is stored only encrypted (`ltiSubEncrypted`, D-056).
  - **Worker:** a `LeasedIntervalJob` (one node at a time) claims due jobs about every 15 s (`FOR UPDATE SKIP LOCKED`
    on the new `nextAttemptAt`) and coalesces them per `(placement, learnerKey)`. It applies the placement's stored
    attempt policy (`best`, `latest`, or `mastery` with its threshold; defaults as in `LTI-012`) to that learner's
    attempt scores in the placement's jobs (an `XapiStatement` has no placement, and `DATA-012` fixes its fields),
    sends one score with `timestamp` = the time of sending, and settles the coalesced jobs together. AGS lets a
    platform ignore a score older than the result it holds; sending one current score means that a late retry can
    never put an old result back.
  - **Outcomes:** a 2xx answer succeeds. A line item that no longer exists (404, confirmed with a `lineitem.readonly`
    read) marks the job `orphaned`, a new status, and it is not retried. A 429, a 5xx or a network error is retried
    with exponential backoff and jitter, at most 8 attempts, the last within 24 h of the first; then the job is
    `failed`. A 401 fetches a new token once. Any other 4xx fails the job at once. The new `terminalAt` records when a
    job stopped.
  - **The `sub`:** `ltiSubEncrypted` is set to null 30 days after `terminalAt`, whether the job succeeded, failed or
    was orphaned (`DATA-002` names success; a job that never succeeds keeps it no longer). A failed job retried after
    that has no `sub`; it stays failed, and the learner's next scored play makes a new job.
  - **Authors** see the counts sent, pending, failed and orphaned per placement on the activity page and in
    `/app/play`, and retry failed jobs there (`LTI-012`'s acceptance). Who may see them follows D-106; the counts are
    not *k*-suppressed (spec 05 §3).
  - **NRPS** (`LTI-008`) still uses ltijs's `context.namesAndRoles`: it runs during a launch, while the context lives.
- **Alternatives considered:** (a) `submitScore` with a stored ltik: a 24-hour bearer credential stored per learner,
  and the job still fails once it expires. (b) `submitScore` inside the learner's own request: learning would wait
  for Canvas, against `LTI-012`'s acceptance, and nothing would retry once the page is closed. (c) ltijs within the
  24 h and our client after, the spec's literal reading: two code paths for one request, and the first still needs an
  ltik in the worker. (d) Importing ltijs's internal `AccessTokenManager` by file path: refused by the package's
  `exports`, and it would break silently with an ltijs update.
- **Consequences:** `SPEC-DEVIATION`, exactly from: `LTI-012`'s sentence "A worker calls
  `context.grading.submitScore(…)`"; spec 02 §1's row naming `grading.submitScore` among the APIs used; and CLAUDE.md
  §5's list of ltijs calls, which repeats D-005's API context. D-005's decision (ltijs 7 with our
  `PrismaLtiDatabaseManager`) is unchanged, and ltijs still handles launches, Deep Linking, NRPS and the key set
  (D-061 likewise replaced `createDeepLinkingForm` with ltijs's message and our own form). Not deviated: the score
  body, the policies, the retry limit, idempotency, `orphaned` and the developer key's scopes. The code carries
  `SPEC-DEVIATION: D-104`; spec 02 §1 and §6 and CLAUDE.md §5 get amendment notes. Migration
  `s6_grade_bridge_insight` adds `orphaned`, `nextAttemptAt`, `attemptId` and `terminalAt`. What Canvas does that S6
  can only mock (the token's `aud` on HVL's instance, the answers for a deleted assignment and for a learner who has
  left the course) goes into the students' Canvas acceptance checklist (D-101). Residual: the learner key changes on
  1 August (D-011), so a learner's policy history starts again, and in a course that runs across 1 August an earlier
  best score can be replaced by a lower later one; accepted for D-011's reason (the summer break) and named in the
  checklist.
- **Amendment (2026-10-30, probe P1):** "a root statement (no `subContentId`) with the verb `completed` or
  `answered` and a `result.score`" is D-115's gradable root result: the root by three structural tests, the
  activity's main library in its category, `score.max` above 0, and not a replay. `scoreGiven` is `scaled × 100`.
  Each attempt holds at most one such result, so `latest` is the job created last. "A later scored statement of the
  same attempt" is then a duplicate, which the statement's ID already stops, or a forged one (`LTI-013`), which still
  updates its job as above (D-115).
- **Amendment (2026-10-30, S6 step 3):** `latest` is not "the job created last" (P1 amendment above): it is the job
  whose result was stored last, by `GradeSyncJob.resultAt`, then by attempt number and attempt ID (D-115's step-3
  amendment).
- **Amendment (2026-11-04, the step-3 security review, findings 1 and 4: the queue):** *Found:* jobs were per attempt,
  and D-115 makes every gradable root result an attempt, so one Canvas learner could write a job for each of the 120
  statements a minute that `LTI-011` lets them post per activity, all made up. The worker claims at most 50 due jobs a
  run, oldest first, every 15 s (about 200 a minute), so one learner could hold back every other learner's score, and
  the table grew with every result. Separately (finding 4), a job was lost when its write failed after the batch's
  statements were stored, since the batch is answered 202 and a resend is skipped. *Decided, in place of "Jobs are
  idempotent per `(placement, learnerKey, attemptId)`" above and the two amendments before this one:*
  - **One job per placement and learner.** `idempotencyKey` is `<placementId>:<learnerKey>`, so the queue holds at
    most one job per pair, however many results a learner stores. The job is that learner's score in that gradebook
    column. A newly stored gradable result updates its `attemptId`, `scoreGiven` and `resultAt` (the result the job
    took in last, which the worker's settlement compares) and the encrypted `sub` (from the request); a pending job
    keeps its attempts and `nextAttemptAt`; a stopped job (succeeded, failed or orphaned) becomes pending at once,
    with its attempts, `terminalAt`, `succeededAt` and `lastError` reset and `createdAt` set to that moment, so each
    reopening gets the 8 attempts within 24 hours again. An author's retry still keeps `createdAt` (one attempt per
    retry after the 24 hours). `LTI-012`'s idempotency per `(placement, learnerKey, attemptId)` holds a fortiori: a
    result taken in twice changes nothing but the job's state.
  - **The score comes from the stored results, read when it is sent.** The worker applies the placement's policy to
    the learner's stored gradable root results (D-115) of the placement's activity in the placement's course
    (`<platformId>:<contextId>`, D-103): `best` the highest, `latest` the last in D-115's result order (`timestamp`,
    then attempt number, then attempt ID), `mastery` 100 once any reaches the threshold, else the latest. It reads the
    best result and the results with the latest timestamp, which give the same score as all of them. A job with no
    stored result (a data-subject erasure, or a link that now opens another activity) fails as `no-result`, unsent.
  - **Fair claiming.** A run still claims at most 50 jobs, oldest due first; as a job is one learner's score, one
    learner takes at most one place a run. A job that takes in a result while its score is in flight is not settled
    over: it is due again at once (a retry keeps its backoff), so the new result goes at the next run, not after the
    30-minute claim.
  - **Reconciling (finding 4).** Each run also reopens a stopped job, `sub` still kept, whose learner has a gradable
    result in the job's activity and course stored after the job's `resultAt`, from 15 minutes up to 1 minute before
    the run (the minute lets the ingestion's own job write finish first), and takes that result in as above. This
    mends a failed job write for a learner who already has the job. One whose first job write failed has no job, and
    so no `sub` in our records: their next gradable result in that placement writes the job, whose send includes the
    lost result; if they never play again it never reaches Canvas. A failure while the worker was down for more than
    15 minutes is likewise left to the learner's next result. Both are residuals for the students' checklist; an
    outbox in the ingestion's transaction would close them, at the price of a grade write in every batch.
  - **No cap on stored results per minute:** with the queue bounded by pairs, a flood costs at most one score post
    per learner and run; `LTI-011`'s limit still bounds the statements, whose table grows with it as before.
  - *Consequences:* the status counts (D-106) are learners' scores in each state, one per learner and placement, not
    attempts; they are still `LTI-012`'s "counts of sent / pending / failed". That a count can then be about one
    learner, also in a colleague's course whose counts an owner or co-author sees unsuppressed (D-106's residual),
    is recorded for the DPO (`docs/privacy/DPIA-INPUT.md`, R1; Q22). Two links to one activity in one course read
    the same stored results (a statement names no link, `DATA-012`), graded or not: each graded link applies its own
    policy and has a job only for a learner who played that link, and that learner's score there also counts plays
    through the other link, an ungraded practice link included, whose newer results also reopen the stopped job
    (the reconciling pass). Keeping them apart needs the link in the statement, a `DATA-012` change for the owner to
    weigh (the skeptic review of 2026-11-04). The S6 migration is unchanged; the meaning of `idempotencyKey`,
    `attemptId`, `scoreGiven`, `resultAt` and `createdAt` changes as above, which the schema's comments and the data
    inventory must say. Rows written per attempt before this amendment (development databases; S6 is not deployed) are
    still sent and settled; their learner's next result writes the per-learner job. Spec 02 `LTI-012` gets an
    amendment note.
- **Amendment (2026-11-04, the step-3 security review, finding 2: the line item's URL):** the worker sends the
  learner's `sub` and a bearer token to the `lineItemUrl` that the launch's AGS claim names, and nothing checked it.
  Canvas serves AGS on the institution's own domain (`canvas-platform-values.md` §1, the AGS service URLs row), the
  domain `CANVAS_ORIGINS` already lists so that Canvas may frame the tool. *Decided:* a line item URL is allowed only
  when it parses as a URL, holds no user name or password, uses https where https is required (production), and its
  origin is in `CANVAS_ORIGINS` or is the origin of one of the platform's own configured URLs (its issuer, as a
  self-hosted Canvas serves AGS on its issuer's host, and its authorisation and token endpoints). The placement
  recorder checks it at every launch and stores none instead (the link is then not graded; the refusal is logged with
  its origin only); the worker checks it again before it asks for a token, and fails the job as `line-item-url`
  without any request (a URL stored before this rule, or after `CANVAS_ORIGINS` changed). Redirects were already
  refused. *Wiring:* the server passes `CANVAS_ORIGINS` and `NODE_ENV === 'production'` to both; without them only the
  platform's own origins are allowed, and production's checks keep those on https (`productionChecks.ts`). *Not
  chosen:* a per-platform origin list in `LTI_PLATFORMS` (a configuration change, while HVL's `CANVAS_ORIGINS` names
  HVL's own Canvas domains only); a DNS check against private addresses, which the allow-list makes unnecessary.

### D-105 · The formative line-item label is configurable, and scores are labelled formative wherever shown
- **Context:** `LTI-013` labels AGS scores formative with the suffix "(formativ)" on the line-item `label`. On
  `assignment_selection` Canvas uses that label as the assignment name and overwrites the teacher's own; spec 02
  leaves to HVL and ALU whether the suffix belongs there, or in the content item's description with Canvas's
  `preserveExistingAssignmentName` extension (Q8, open). `lti/deepLinking/deepLinkItems.ts` sends the plain title
  today. `LTI-013` (c) also says that these scores are never presented as exam evidence, and S6 shows scores in three
  new places: the insight views, the `INS-009` CSV and the grade-sync status.
- **Decision:**
  - `AGS_LABEL_MODE`, read at start-up, chooses between:
    - `suffix`, the default and the spec as written: the line item's `label` is «Tittel (formativ)», the title cut
      when needed so the suffix is never lost;
    - `preserve`: the label is the title, the content item carries
      `"https://canvas.instructure.com/lti/preserveExistingAssignmentName": true`, and its description says that the
      score is formative.
  - The suffix is «(formativ)», as `LTI-013` writes it, in every language.
  - The insight views, the CSV and the grade-sync status say that the scores are formative, computed in the browser
    and not exam evidence, with `PROD-011`'s notice or a label from the same locale texts.
  - Q8 stays open; HVL and ALU's answer changes the setting, not the code.
- **Alternatives considered:** (a) Only the suffix, waiting for Q8: a "no" from HVL would need a new release.
  (b) Only `preserve`: it departs from `LTI-013` (a) before HVL has decided.
- **Consequences:** A unit test checks the label in both modes (`LTI-013`'s Verify). A change of mode affects new
  placements only; assignments already in Canvas keep their names. How Canvas shows the name in each mode is on the
  students' Canvas acceptance checklist *(verify)*.

### D-106 · `SPEC-DEVIATION` spec 05 §1: insight per context, fixed periods, suppression as `INS-006` writes it
- **Context:**
  - `INS-007`: owners and co-authors see an activity's insight; in LTI mode, authors of the launch context see that
    context only; admins only through an audited support action; every view is audited (`DATA-007`).
  - Spec 05 §1: the view covers one activity in one Canvas context (or all portal users), with results "since a
    chosen date (default 7 days ago)". §3: teachers cannot see data from other courses' contexts, and they can see
    grade-sync status counts, which, unlike the learner counts and answer distributions there, carry no
    "(groups ≥ k)".
  - `INS-006`: a cell, bar or list item about fewer than *k* learners shows "< 5" and hides its value; the
    next-smallest cell is hidden too when a hidden value could be worked out from the totals; and there is no
    per-learner endpoint. `privacy/minimumGroupSize.ts` (D-095) shows nothing at all below *k* and also hides a rate
    of 0 % or 100 % (the two-sided rule).
  - Found while mapping: a free "since" date lets two overlapping views isolate one learner (differencing);
    `PROD-013` wants results separated by version; `tokens.json` has one non-text colour for chart marks (`accent`),
    and derived shades wait for HVL (D-017, D-072, Q2). Spec 00 §8 measures from the audit log whether pilot
    teachers opened *Før samlinga*.
- **Decision:** The owner decided on 2026-10-30 that insight is shown in tabs, one context at a time (D-101). In
  detail:
  - **One view:** one activity, one content version (the current one by default; `PROD-013`, D-093) and one context:
    a Canvas context the activity is placed in (D-103), or the portal's plays. There is no view across contexts.
  - **Who:** for a context, the activity's owner and co-authors, and an LTI author whose launch comes from that
    context, whether or not they own the activity (after a course copy, `LTI-007`). On the activity page the owner or
    co-author picks one of the activity's contexts, labelled with `LtiPlacement.contextLabel` where one is stored
    (D-087); in `/app/play` the context is the launch's and cannot be changed. An admin gets no insight through the
    role: `INS-007`'s audited support action is not built in S6, so admins see none.
  - **Periods:** fixed choices only: the last 7, 14 or 30 days, or since the semester started. Each starts at
    midnight, Oslo time, so a teacher cannot place two start dates to difference two views. The semester starts on
    1 January or 1 August until HVL gives its semester dates (open; HVL and ALU decide).
  - **Suppression as `INS-006` writes it:** each value is about a known number of distinct learners. A value about
    fewer than *k* is shown as «< *k*» (for example «< 5»), and the API answer carries no value for it; when a hidden
    value could be worked out from a shown total and the other cells, the next-smallest cell is hidden too. A
    free-text answer appears only when *k* distinct learners gave it (`INS-003`). D-095's two-sided rate rule is not
    added: a rate of 0 % or 100 % over at least *k* learners is shown, because "nobody got question 3 right" is the
    signal a seminar needs. `minimumGroupSize.ts` gets the insight rules beside the mappe's, and its "never shown as
    fewer than" stays true for the mappe.
  - **Exempt:** the grade-sync status counts (spec 05 §3), which Canvas's gradebook shows per learner anyway. The
    `INS-006` property tests (D-114) cover the insight endpoints and the CSV, not those counts.
  - **Charts (`INS-008`):** a single hue, the `accent` token, with each value written as a label next to its bar, a
    visible data table and a text summary; no new colours. A suppressed cell shows its «< *k*» text and no bar.
  - **Audit:** a view writes `insight.view` and a CSV download `insight.export` (`DATA-007`), with the activity as
    the target and details limited to the view, the period, the context (D-103's string, or the portal) and the
    content version: no learner key, count or answer. That is enough for spec 00 §8's measure.
  - **The formative label:** D-105.
- **Alternatives considered:** (a) An all-contexts view for owners: not in spec 05, and "all contexts minus one"
  differences out a single course. (b) A free "since" date, as spec 05 §1 reads: open to differencing. (c) The
  mappe's two-sided rule for insight rates too: it would hide the items a teacher most needs to see. (d) New chart
  colours: they need HVL's approval (Q2).
- **Consequences:** `SPEC-DEVIATION` spec 05 §1: the period is chosen from fixed values, not any date; the code that
  builds periods carries `SPEC-DEVIATION: D-106`, and spec 05 gets an amendment note. Residuals for the DPIA input
  (`DATA-005`) and the DPO (Q6): views of the same period on two days differ by one day's learners; an owner or
  co-author sees aggregates for every course their activity is placed in, including a colleague's course that placed
  it from the bank or copied it, which spec 05 §3's "data from other courses' contexts" can be read to forbid, so the
  DPO and the owner may narrow it by amendment; and a 0 % or 100 % rate tells what every learner in a group of at
  least *k* did.
- **Amendment (2026-11-04, S6 step 4: suppression and the tab as built):** *Found* in the insight core's review: an
  exhaustive check of every group of two to five cells for *k* = 3 to 6 showed that hiding only "the next-smallest
  cell" lets a reader who knows the rule (it is public, here and in `INS-006`) work hidden counts out in about one
  answer in ten (with *k* = 5, the cells `(hidden, 0, hidden, 5)` of a total of 6 can only be `[0, 0, 1, 5]`); and
  `INS-002`'s share right times its learners tells how many chose the right options, which `INS-003` may hide.
  *Decided, in place of "the next-smallest cell is hidden too" and "`minimumGroupSize.ts` gets the insight rules
  beside the mappe's" above:*
  - **A 0 is shown.** A count of 0 is about no learner, so it singles no one out, and it is the "nobody chose this" a
    seminar needs, as a rate of 0 % is. A 0 is hidden only as a complement or inside a hidden group (below).
    `SPEC-DEVIATION` `INS-006`, whose "fewer than *k*" read literally takes in 0 (`insight/suppression/insightCells.ts`).
  - **Complementary suppression.** In a group whose cells add up to a shown total (a choice question's options and
    «no answer»; a gap's right answers, listed wrong answers, other wrong answers and empty gaps), a complement is
    needed when exactly one cell is hidden, or when two or more are and all hold 1 or all hold *k* − 1. Then every
    shown 0 is hidden; in a group without a 0, the smallest shown count is hidden, then each next shown count less
    than *k* above the last one hidden. A hidden total hides every cell of its group. This hides more than one
    "next-smallest cell" where that is needed, and never less. The tab's privacy note says that a hidden cell may hold
    more than *k* − 1 learners; nothing says which cells are complements.
  - **Parts another view gives away.** A single-answer choice question is protected as two parts, its right options
    and its wrong options with «no answer», each with its own total, since `INS-002`'s share gives the right options'
    total; a task with one gap likewise (right, and the rest). A multi-answer question stays one group, since
    `INS-002` counts only fully right answers there.
  - **A hidden starter group hides every question cell.** When the learners who started number 1 to *k* − 1, every
    `INS-002` and `INS-003` cell is hidden, zeros included, as participation and video engagement already are.
  - **`INS-003` for the current content version only.** A version is raised only by a structural save (D-093), which
    may reorder options or change gaps, and older parameters are not stored, so an older version's option numbers
    and gap answers cannot be matched to texts. For an older version the tab says that answer distributions are shown
    for the current version only; participation, `INS-002` and `INS-005` read by sub-content and are shown for every
    version. `SPEC-DEVIATION` `INS-003` for older versions (`insight/buildInsightReport.ts`, the web's
    `MisconceptionSection.tsx`).
  - **Where the rules are:** `apps/server/src/insight/suppression/` (`insightCells.ts`, `additiveGroupCells.ts`),
    with *k* from `minimumGroupSize()` (`MIN_GROUP_SIZE`); `privacy/minimumGroupSize.ts` keeps the mappe's rules.
  - **The Canvas tab:** `/app/play` shows **Innsikt** to a launch that may edit the activity, as it shows **Poeng til
    Canvas**, since the launch tells the page only `mayEdit`. The API admits every LTI author of the launch's course
    where the activity is placed (as above), so a course copy's teacher who may not edit can read the view through
    the API but has no tab yet.
  - *Verified by* `additiveGroupExhaustive.test.ts` (every group of two to five cells, *k* = 3–6, with `INS-002`'s
    share as known) and the `[INS-006]` property tests over the report, the CSV rows, and the API's JSON and CSV.
  - *Residuals for the DPIA input (`DATA-005`, `docs/privacy/DPIA-INPUT.md` R6–R9) and the DPO (Q6):* a share in
    `INS-002` over *k* or more learners can give a count below *k* (10 % of 20 is 2) that `INS-003` hides; when *k* or
    more learners each hold a cell of their own and no cell is empty, every cell is hidden yet each must be 1; the
    fixed periods are nested (7 ⊂ 14 ⊂ 30 days ⊂ the semester), so two views of the same day can isolate the learners
    active only in their difference; and a "first answer" is the first within the chosen period, while answers H5P
    accepts as small spelling errors are listed as wrong in `INS-003`.
- **Amendment (2026-11-04, the step-4 privacy review: when a period ends, 1 August, the gap rule as built, the
  summaries, the roster URL):** *Found* in the privacy review of step 4: (a) every period ended at the request
  (`end: now`), so two views of the same period a few minutes apart differed only by what was stored in between,
  and a teacher who saw one learner play could read which cells that learner moved, below *k* (the residual above,
  and DPIA R3 and R8, named only views on different days); (b) a 7-, 14- or 30-day view opened from 2 to 30
  August spanned 1 August, when the pseudonym secret changes (`DATA-002`), so a learner who played on both sides
  counted twice, under two keys, and a portal session keeps the old year's key up to 12 hours past 1 August
  (D-057); (c) the chart summaries named "the hardest" question and "the most common" wrong answer among the shown
  cells only, which a hidden cell can make false; (d) the gap rule the review built is not written here; (e) the
  NRPS roster URL behind the course count was not checked as D-104 checks a line item's URL. *Decided:*
  - **Every period ends at the latest midnight in Oslo**, the start of today: a view holds the data up to and
    including yesterday, and the tab says so («Tal til og med i går»). Two views of the same period on the same day
    are the same whatever is stored in between. The start is N days before that midnight (7 whole days for `7d`), or
    for `semester` the start of the semester of the period's last day (yesterday), so on 1 January the view is the
    autumn semester and on 1 August the spring semester, never an empty one. *The trade-off:* a teacher sees today's
    plays tomorrow. The alternative, a new view only after *k* new learners, is open for the owner and ALU (PROGRESS
    Q24). `SPEC-DEVIATION` (spec 05 §1, already one for the fixed start): the view never holds today.
  - **No period crosses 1 August.** A view belongs to the academic year of its last day and starts no earlier than
    1 August 00:00 Oslo of that year: a 7-, 14- or 30-day view whose days would reach back before it starts on 1
    August instead (the 7-day view from 2 to 7 August, the 14-day view to 14 August, the 30-day view to 30 August),
    and the tab says the period is shortened and why. On 1 August itself the period ends at that midnight and lies
    wholly in the year that ended, so it is not shortened. The query also reads only rows whose `academicYear` (the
    year of the key, D-107) is the view's year, so the portal's 12-hour tail of old keys cannot count a learner twice;
    a portal play of 1 August under the old year's key is then in no view. The semester never crosses 1 August.
    *Corrected 2026-11-04 (the workstream's skeptic):* this item first said that every 7-, 14- and 30-day view from 2
    to 30 August starts on 1 August; only one whose days reach back before 1 August does.
  - **The mappe's semester groups read one year's keys too** *(added 2026-11-04, the workstream's skeptic)*: the
    mappe counts each course, version and semester as a group of its own and leaves out every group of fewer than
    *k* (D-095's amendment of 2026-11-04), and its autumn semester starts on 1 August. Read by time alone, the
    portal's 12-hour tail made one learner two in that group, under the old and the new key, so *k* − 1 learners could
    make a group of *k* that insight's semester view of the same course shows as «< *k*». The mappe's results source
    (`learningDesign/mappe/storedActivityResults.ts`) therefore reads, for each semester, only the rows whose
    `academicYear` is that semester's academic year, as insight's views do; a result counts only for a learner present
    in its group, so the old key's results of that tail are in no group either. The yearly purge's snapshots already
    select by the stored year (D-107).
  - **The gap rule as built**, in place of "a gap's right answers, listed wrong answers, other wrong answers and
    empty gaps" in the amendment above: a listed wrong answer, which `INS-003`'s public rule says *k* or more
    learners gave, is always shown and is never a complement; per gap, «right», «other wrong» and «empty» are one
    additive group whose total is the question's learners less the listed answers' learners
    (`insight/aggregate/gapMisconceptions.ts`, `insight/suppression/additiveGroupCells.ts`); a task with one gap stays
    split into two parts, «right» (which `INS-002`'s share gives away) and the rest.
  - **Summaries say "of those that can be shown"** (`INS-008`; «av dei som kan visast»): the hardest question, the
    most common wrong option or gap answer and the least answered video task are named among the shown values, and
    the sentence says so in `nn`, `nb` and `en`, so a hidden cell can never make it false. *Added 2026-11-04 (the
    workstream's skeptic):* the questions' list is headed «vanskelegast først» but sorts by shown shares only, with a
    question whose share cannot be shown last (so its place gives nothing away); its introduction now says so in each
    language, so the order is never read as the hidden questions being the easiest.
  - **The course count's roster URL** (the completion base, `LTI-008`): ltijs reads the course's learners with a
    token from the launch's `context_memberships_url`, which nothing checked. D-104's line-item URL rule (its
    amendment of 2026-11-04) applies to it too: the URL must parse, hold no user name or password, use https where
    https is required, and have an origin in `CANVAS_ORIGINS` or one of the platform's own; otherwise no token is
    asked for, the old count stays and the refusal is logged with the origin only (`lti/nrps/NrpsLearnerCounter.ts`,
    `nrps.url-refused`). The server passes the same rules as to the grade worker (`createNrpsServices`' `urlRules`);
    without them only the platform's own origins are allowed. *Added 2026-11-05 (integration):* `main.ts` and the
    test beds' `gradeBridgeInputs` now pass `{ origins: CANVAS_ORIGINS, requireHttps: NODE_ENV === 'production' }`,
    so a roster on the institution's Canvas domain is read when that origin is in `CANVAS_ORIGINS`; and the CSV's
    period-end row is labelled «Til (ikkje med)» (nb «Til (ikke med)», en «Up to (not included)»), since that
    midnight is not part of the view.
  - *Verified by*, besides the tests above: `additiveGroupExhaustive.test.ts`'s `[INS-006]` test that no hidden gap
    count can be worked out from a listed wrong answer; `insightScope.test.ts` (the end at midnight, every day of
    August); `insightPeriodEnd.int.test.ts` (a statement stored today never changes today's view; one learner under
    two years' keys counts once); `NrpsLearnerCounter.test.ts` (a roster URL on another origin is never read, and
    `createNrpsServices` hands the rules to the counter); `storedActivityResults.int.test.ts` (one learner under two
    years' keys is one learner in the mappe's autumn group); and the web's `InsightPeriodNote.test.tsx` and
    `insightSummaries.test.ts`.
  - *Residuals for the DPIA input and the DPO:* views of the same period on two consecutive days still differ by one
    day's learners (R3, R8: now day by day, never within a day); the course's NRPS count can change within a day,
    and with it the base of the completion rate; a learner active only on 1 August under the old key, through
    the portal, is in no view and no mappe group; and stored rows of earlier days still change within a day when
    operations erase a learner's data (D-108) or an activity is deleted, so a view taken before and after an erasure
    differs by that learner's rows (rare, run by operations, and nothing in the tab says that or whom it erased).
- **Amendment (2026-11-05, the step-5 privacy and security review: the mappe ends at midnight too):** *Found:* the
  mappe's results source (`learningDesign/mappe/storedActivityResults.ts`) read every stored row up to the moment of
  the export, while insight's views end at the latest midnight in Oslo (the amendment above). For an activity in one
  course and one version, the mappe's current-semester group is insight's `semester` view plus today's plays, so the
  mappe exported at 14:00 minus that view (or two exports on the same day) gives the participants, completion rate,
  attempts and change of the learners who played today: with one such learner, what that learner did, below *k*. That
  is the within-day differencing the amendment above closed for insight, and it breaks `learnerSummaries.ts`'s rule that
  the mappe's totals cannot be differenced against insight's views. *Decided:* the mappe reads, like insight, only rows
  stored before the latest midnight in Oslo at the moment of the export (presences and root results alike), so two
  exports on one day are the same and an export never holds today's plays. *The trade-off:* as for insight, a teacher
  sees today's plays in the mappe tomorrow (PROGRESS Q24 applies to both). The yearly purge's snapshots cover ended
  years only and are unchanged. *Verified by* `storedResultsBeforeToday.int.test.ts` (a learner who played today is in
  no group until the next day).
- **Amendment (2026-11-05, the S6 security review: another site cannot write the audit trail):** *Found*
  (SEC-S6-01): the view and the CSV download are GETs that write `insight.view` and `insight.export` (**Audit**
  above, `DATA-007`), D-057 asks for the CSRF token on unsafe methods only, and the `SameSite=Lax` session cookie goes
  with another site's top-level navigation. A page on any site could send a signed-in teacher to `…/insight/export`:
  the server wrote audit events under the teacher's name that the teacher never asked for (which spec 00 §8's measure
  reads), saved the aggregated CSV among their downloads, and used up their 60 insight requests a minute. That site
  never reads the answer. The same day's re-check found a second way in that a rule against other sites misses: an
  author can set an H5P image path to `https://<app>/api/content/<id>/insight/export` (`rightsOfUse.ts` and Lumi
  accept an http(s) path, h5p.js `getPath` plays an absolute path as it is, the player's CSP has `img-src 'self'`).
  A teacher who opens that activity in the portal loads it as an image of our own origin, which full Chromium sends
  as `Sec-Fetch-Site: same-origin`, `Sec-Fetch-Mode: no-cors`, `Sec-Fetch-Dest: image` with the session cookie, and
  the server wrote `insight.export` under that teacher's name. *Decided:* every insight route answers 403
  `error.forbidden` (already in the contract) to anything but what our pages send, a script's `fetch` from our own
  origin: `Sec-Fetch-Site` absent or `same-origin`, `Sec-Fetch-Mode` absent, `cors` or `same-origin`, and
  `Sec-Fetch-Dest` absent or `empty`. That refuses a top-level navigation from any site (a typed URL too), a request
  from another origin of any site (`cross-site`, or `same-site`, which takes in the files origin, D-045), and an
  image, video, frame or prefetch that a page of our own origin loads. The check comes after the sign-in check and
  before View, the rate limit and any audit write. Our pages' fetches (`apiRequest`, `apiFileRequest`; also in the
  Canvas frame, whose fetches go to its own origin) and clients that send no fetch metadata (Node's `fetch` sends only
  `Sec-Fetch-Mode: cors`) are served as before. D-057 is unchanged: no CSRF token on these GETs, which the web
  client's `apiHeaders` sends on unsafe methods only. *Residual:* a browser that sends no fetch metadata (Safari
  before 16.4) is not covered; only a token on these GETs would close that, a change to D-057 left open. A script
  running on our own origin can still fetch these routes, as it can every route. *Verified by*
  `insightForeignRequest.test.ts` (no audit event and no rate-limit take for a navigation, another origin's request or
  our own page's image, video, frame or prefetch, with the headers full Chromium sends; our pages' fetch still
  audited).

- **Amendment (2026-11-26, D-146):** the residual of the amendment of 2026-11-05 is closed. Every insight route
  also requires the header that our pages add to every request (`x-hvli-request: fetch`), which a navigation, an
  image or another origin's request cannot carry, so a browser that sends no fetch metadata is covered too.

### D-107 · `SPEC-DEVIATION` DATA-003: the yearly purge runs on 31 August and deletes by a stored academic year
- **Context:** `DATA-003` runs the purge "on a configured date (default 15 August)" for the academic year that has
  ended, deleting rows "older than the academic-year boundary plus 30 days", keeping only *k*-suppressed snapshots
  for the mappe, and destroying that year's pseudonym secret. The academic year ends on 31 July
  (`privacy/academicYear.ts`, D-011), so the 30 days end on 30 August, and on 15 August nothing is old enough yet. The
  tables keep timestamps, not years, while a learner's rows belong to the year whose secret made their `learnerKey`
  (`privacy/deriveLearnerKey.ts`); a cut by timestamp can split them. The secrets are an environment value
  (`PSEUDONYM_SECRETS`), which the server cannot destroy.
- **Decision:**
  - **When:** by default on 31 August, Oslo time, for the academic year that ended on 31 July; the date is
    configurable, but not to a day before 31 August, so the 30 days always pass first. A leased job runs it on one
    node, and a CLI runs the same code by hand.
  - **What:** `XapiStatement`, `H5PUserData` and `GradeSyncJob` get an `academicYear` column, set when a row is
    written to the year of the secret that made its `learnerKey`. The purge deletes the ended year's rows by that
    column, in batched transactions; then the learner `Identity` rows created before that year ended; then learner
    `User` rows left without an `Identity` (D-034).
  - **Snapshots first:** before anything is deleted, it writes the year's `InsightSnapshot` rows per activity, context
    (D-103) and content version, already suppressed with the configured *k* (D-106). Only these outlive the purge.
    They are kept for the mappe (`DATA-003`), so the values the mappe reads from them also follow D-095's rules, the
    two-sided rate rule included, which D-106 leaves out of the insight views only.
  - **Dry run:** counts per table and deletes nothing. Every run, dry or real, writes an audit event with the counts
    (`DATA-003`, `DATA-007`).
  - **The secret:** destroying the year's pseudonym secret is an operations step in the runbook: after the real run,
    HVL removes it from the secret store and from `PSEUDONYM_SECRETS`. At start-up the server names, by year only, any
    secret still configured for a year the purge has completed, so a forgotten step shows.
- **Alternatives considered:** (a) 15 August with a timestamp cut: it deletes nothing on that day, or splits a
  learner's year. (b) The server destroying secrets itself: it would need write access to HVL's secret store.
- **Consequences:** `SPEC-DEVIATION` from `DATA-003` in three points: the default date (31 August instead of
  15 August), which rows go, and who destroys the pseudonym secret. The purge takes the ended year's rows by their
  stored year, and learner `Identity` rows created before 1 August, not every row "older than the academic-year
  boundary plus 30 days", which, read on the run date, would also take the new year's first 30 days. The 30 days
  after the boundary are kept, as the time before the purge may run. `DATA-003` has the scheduled job destroy that
  year's secret; here the job cannot, so HVL operations destroy it in a runbook step after the real run, and the
  start-up warning shows a forgotten one. `DATA-002`'s rule that a year's secret is destroyed when that year's data
  is purged still holds, through that step. `academicYear` on `XapiStatement` is a field outside `DATA-012`'s list,
  so this is a `SPEC-DEVIATION` from `DATA-012` too: it holds no statement data, only the year of the secret behind
  the row's `learnerKey`, which the key cannot reveal and a timestamp can misstate (a portal session made before
  1 August can keep its `learnerKey` for up to 12 hours after it, D-057). D-103 (a) refused a `platformId` column
  partly for this reason; there the context string can carry the platform, while nothing else carries the year.
  Spec 05 gets amendment notes on `DATA-003` and `DATA-012`. Migration `s6_grade_bridge_insight` adds the column, and a
  `contentVersion` to `InsightSnapshot`, which has none today. A learner who comes back after the purge gets new
  rows, as the new year's key already makes them a new pseudonym. The integration test travels through a year in
  time (`DATA-003`'s Verify) and checks D-034's rule.
- **Amendment (2026-11-04, step 3 integration):** where the year comes from. A portal session stores
  `learnerKeyYear`, computed at login from the same moment as its key (a session field; the data inventory's Redis
  section lists it); an LTI request's key and its year come from one moment in `LtiAccounts` (`lti/launch/
  ltiAccount.ts`), and `principalOfLaunch` puts the year on the principal, so no request at the turn of the year pairs
  a key with the other year. `learnerKeyYearOf(principal, receivedAt)` falls back to the request's year only for a
  principal built without one. `XapiStatement` rows (`XapiIngest`) and `GradeSyncJob` rows (from those statements)
  carry it. *Still open, for step 5:* `H5PUserData` rows are written without it (`h5p/storage/learnerStateWrites.ts`
  takes the database default, the year of the write), which is wrong for a portal session made before 1 August and
  used up to 12 hours after; the purge step carries `learnerKeyYear` through `principalToH5pActor` into that write.
- **Amendment (2026-11-04, step 5, the purge built):** how the job, the CLI and the H5P state write carry this out
  (`apps/server/src/privacy/purge/`).
  - *Date:* `PURGE_RUN_DATE` (`MM-DD`, default `08-31`) names a day from 31 August to 31 December; an earlier day, and
    any day from January to July, is refused. A day in spring would keep a year's rows for most of another year,
    which `DATA-003`'s retention does not allow. The leased job (lease `hvli:privacy:retention-purge`) checks every
    hour and runs once the Oslo date has reached that day of the current academic year while the audit log holds no
    completed real run for the year that ended, so a server that is down on the day purges at its first check after.
    The CLI (`privacy/purge/purgeCli.ts`) refuses a real run before that day; its dry run runs on any day.
    *Added 2026-11-05 (integration):* `config/env.ts` declares `PURGE_RUN_DATE`, so a value outside those days stops
    the start-up by name (`test/config/purgeEnv.test.ts`); before, an unknown variable was dropped and the default
    applied. Operations run the CLI as `npm run --silent privacy:purge -- --dry-run|--execute` from `apps/server`.
  - *Which rows:* every row whose stored `academicYear` is before the current academic year, not only the year that
    just ended, so a year that a missed run left behind goes too; a row of the current year is never selected. Then
    the learner `Identity` rows created before the current academic year began (the moment the ended year ended), then
    the learner `User` rows left without an `Identity` that were created before that moment and own no activity.
    *Amends D-034's consequence:* a learner account created in the current year and left without an identity (its
    platform removed, say) stays until the next purge, because the purge leaves everything of the current year alone;
    such a row holds an ID, a kind and a time only. (`AccountResolver` writes a new user and its identity in one
    nested create, one transaction, so no purge can find one without the other; the rule is about the year, not a
    race.) *Corrected
    2026-11-04 (step 5 review):* this sentence first gave such a race as the reason.
  - *Order and batches:* the snapshots first, then `GradeSyncJob`, `XapiStatement`, `H5PUserData`, `Identity` and
    `User`, each in transactions of at most 1 000 rows, so a large year neither locks a table for long nor is held in
    memory. A run that fails part-way keeps its snapshots and what it deleted; the next run deletes the rest. A table
    is done only when a page of its rows comes back empty or short: a batch that deletes fewer rows than it found
    (another writer took them meanwhile: an activity deleted with its statements, a state reset, a data-subject
    erasure, a second run) does not end it, since a run that ended early would be audited as completed and the job
    would leave the rest for a year. The same page found twice with nothing deleted fails the run (audited, retried
    at the next check) instead of looping. *Added 2026-11-04 (step 5 review):* the first version stopped a table at a
    batch that deleted nothing. *Added 2026-11-04 (second step 5 review):* each batch's delete repeats the filter its
    page was read with, so a row that stopped matching in between stays: a learner whom a login made staff after the
    page was read and before its delete (`AccountResolver` changes the kind of the account it found) keeps their
    identity, so their staff account is not left without one. The first version deleted a page's identities by their
    IDs alone. *Added 2026-11-05 (integration):* the other side of that race is closed in `AccountResolver`. A login
    that found an identity makes its account staff only while that identity still exists, in one statement (`UPDATE`
    with an `EXISTS` on the identity); if the purge removed it in between, or before the key rotation's re-hash, the
    login finds nothing and creates a new account, as for a first login. The old learner account, now without an
    identity, is left to the next purge, so no staff account (with a display name) is ever left that no login reaches.
    What remains is the window inside that one statement.
  - *Snapshots:* one per ended year, activity, context and content version, for the period from 1 August of that year
    to the next 1 August (midnight in Oslo), with the configured *k*. `aggregates` holds the mappe's figures
    (`MAPPE-002`: participants, completion rate, median attempts, mean change) as `activityAggregates` computes them
    from that year's rows (by their stored year) under the mappe's group rules (context, version and semester; groups
    below *k* left out; D-095 and its amendment of 2026-11-04), with `source: "yearly-purge"`, the year and
    `suppressed`; a hidden value is absent. They are written in one transaction under a PostgreSQL advisory lock, and
    not again for a year that has them. Insight's per-question cells are not kept: they describe at most a semester,
    which has ended. The mappe does not read the snapshots yet (open).
  - *Dry run and log:* a dry run counts, per table, the rows a real run would delete and the snapshots it would
    write, and changes nothing else. The job logs that plan, counts only, as the first line of every run.
  - *Audit (`DATA-007`):* every run, dry or real, from the job or the CLI, writes `purge.run` with target
    `AcademicYear` and the ended year, no actor (`actorUserId` null, as the schema has it for scheduled jobs; the CLI
    has no login), and the details `trigger` (`job` or `cli`), `dryRun`, `outcome` (`completed` or `failed`), `years`
    (the stored years the run covered) and `counts`. A run that fails writes its event with what it had done, then
    fails.
  - *Idempotent:* a second run finds nothing to delete and writes no snapshot, and is audited like any run; the job
    starts none once a completed real run for the ended year is audited.
  - *The secret:* when the job starts and after each completed real run, it logs a warning with the years (only the
    years) of the secrets in `PSEUDONYM_SECRETS` up to the latest ended year with a completed real run in the audit
    log (a run takes every stored year up to its own, so all those secrets are stale). The runbook
    (`docs/ops/yearly-purge.md`) gives the steps, the configuration change and how to check it.
  - *`H5PUserData`'s year:* `principalToH5pActor` puts `learnerKeyYearOf(principal, now)` on the H5P actor
    (`learnerKeyYear`); the state route runs Lumi's write inside `withLearnerKeyYear`
    (`h5p/storage/learnerStateYear.ts`), and `learnerStateWrites.ts` sets `academicYear` on insert and on update,
    which for one key is always the key's year.

- **Amendment (2026-11-26, D-144):** a real run writes a `purge.run` event with `outcome: "started"` and the plan's
  counts before its first change, and its end (`completed` or `failed`) as before. A run that is cut short leaves
  its start on record; only a `completed` real run marks a year as purged.

### D-108 · Data-subject requests: a server CLI that HVL operations run
- **Context:** `DATA-008` asks for an admin-only tool that takes a Feide ID or an `(iss, sub)` pair, derives the
  learner keys for the retained academic years, and exports (JSON) or deletes that learner's data, with every use
  audited. Lumi 10.0.4's `ContentUserDataManager.deleteAllContentUserDataByUser` checks the permission for the user
  named but deletes the acting user's data (`ContentUserDataManager.js:39-43`, unchanged on Lumi's `master`, D-081).
  Such a request reaches HVL through its data protection officer, not through the app, and the identifiers it needs
  are exactly those the app never stores (`DATA-002`).
- **Decision:**
  - **Form:** a CLI in `apps/server` (export, delete, and a dry run that counts), run by HVL operations where the
    server runs. No web page and no HTTP route.
  - **Finding the learner:** from the Feide ID and/or `(iss, sub)`, in memory only, the CLI derives the `learnerKey`
    for every year in `PSEUDONYM_SECRETS` and the `Identity.subjectHash` for every key in `IDENTITY_HASH_KEYS`
    (D-055).
  - **Scope:** the learner's `XapiStatement`, `H5PUserData` and `GradeSyncJob` rows, their learner `Identity` rows and
    the learner `User` rows then left without one (D-034). `H5PUserData` is deleted through our own storage
    (`h5p/storage/PrismaContentUserDataStorage.ts`), never through Lumi's manager. *k*-suppressed snapshots hold no
    learner data and stay. The export is JSON with the stored fields, contexts as D-103's strings.
  - **Audit:** each run writes an audit event (export or deletion) with the counts. Its target is a random request ID,
    never the Feide ID, the `sub` or a learner key. The operator names their own HVL admin account (a Feide ID in
    `ADMIN_FEIDE_IDS` that has a staff account), which is recorded as the actor; nothing else about them is stored.
- **Alternatives considered:** (a) An admin web page with a Feide admin session and the CSRF token: a page that
  accepts other people's Feide IDs and Canvas subjects over the web, for a rare task that the DPO's process brings to
  HVL operations anyway. (b) Lumi's `deleteAllContentUserDataByUser`: it deletes the wrong person's data.
- **Consequences:** `DATA-008`'s "admin-only" holds twice over: only operations can run the CLI, and only for an HVL
  admin. A staff member's own data (account, authored content, co-authorships) is outside the CLI; the runbook says
  how HVL handles such a request by hand until that is decided (open; HVL's DPO, Q6). The Lumi bug goes into the
  upstream drafts (D-112). The integration test exports and deletes a learner with rows in two academic years and
  checks that another learner's rows remain.
- **Amendment (2026-11-04, step 5, the CLI built):** how `apps/server/src/privacy/dsr/` carries this out; the runbook is
  `docs/ops/data-subject-requests.md`.
  - *Commands:* `export` and `erase`, each with `--operator <feide-id>`; `erase` is a dry run that counts unless it is
    given `--confirm`. Run from `apps/server` as `npm run --silent privacy:dsr -- …`. Exit codes: 0 done, 1 refused or
    failed, 2 usage or an unreadable data subject, 3 an erasure that found rows written while it ran.
  - *The data subject on standard input:* one JSON object, `{"feideId": "…", "lti": [{"issuer": "…", "sub": "…"}]}`,
    with at least one identifier; never in the arguments, which stay in the shell's history and show in the host's
    process list. The Feide ID is normalised as at login (D-054); `iss` and `sub` are taken exactly. A fault is named
    by its field, never by its value, and `JSON.parse`'s own message, which can quote the input, is never shown.
  - *Keys:* for every year in `PSEUDONYM_SECRETS` and every identifier given, the `learnerKey` of `feide|<id>` and of
    each `lti|<iss>|<sub>` (D-011, `DATA-002`), and their `Identity.subjectHash` under every `IDENTITY_HASH_KEYS` key
    (D-055). A Feide ID finds no Canvas rows and a Canvas `sub` no portal rows, as they are different pseudonyms, so
    the runbook asks for both (Canvas's `sub` is the user's `lti_id`). The CLI refuses to start without the secrets,
    and names by year only the stored academic years that no configured secret covers (`unreachableYears`): no
    identifier can find their rows, which the yearly purge should have removed (D-107).
  - *Operator:* `--operator` must be in `ADMIN_FEIDE_IDS` and have a staff account through a Feide identity. Otherwise
    the run is refused before any learner row is read, and the refusal is audited without an actor.
  - *Export:* one JSON document on standard output, with a count summary on standard error: the request ID and moment,
    the years searched, each `learnerKey` with its year and variant, then the stored fields of the `XapiStatement`,
    `H5PUserData` and `GradeSyncJob` rows, each grade job's course as D-103's string. The encrypted `sub` is left out,
    and `ltiSubStored` says whether one is held: its plaintext is the `sub` the request gave, and the ciphertext is of
    no use to the person. It also lists the matched learner `Identity` and `User` rows and, beyond D-108's scope, the
    learner accounts' `AuthAuditEvent` rows (D-064: portal logins and logouts), which are data about the person too.
  - *Erasure:* in the purge's order (D-107's amendment of 2026-11-04): `GradeSyncJob`, `XapiStatement`, `H5PUserData`
    (through `PrismaContentUserDataStorage.deleteAllContentUserDataByUser`, one key at a time, with D-036's state
    view), the matched learner `Identity` rows, then the learner `User` rows left without an identity and owning no
    content. Each table goes in its own statements, not in one transaction (the storage takes the server's client),
    so a run that fails part-way is audited `failed` with what it deleted, and a second run deletes the rest. It then
    counts again: rows a learner wrote meanwhile (a portal session lasts up to 12 hours, D-057; an LTI request stops
    once its identity is gone) are printed as `remaining`, with exit code 3.
  - *Not touched:* staff accounts (counted as `staffAccounts`; D-108 leaves a staff member's own data to HVL by hand);
    the `AuthAuditEvent` rows, kept their 2 years for security (`DATA-007`): once the account is gone no identifier
    finds them, though their `ipHash` stays linkable to an IP address (HVL's DPO to confirm, Q6); and records that
    expire on their own: ltijs's ID tokens (24 hours, D-052), portal sessions (12 hours) and logs, which hold no
    personal data (`DATA-009`).
  - *Audit (`DATA-007`):* `dataSubject.export` or `dataSubject.erase`, target `DataSubjectRequest` with a random
    request ID (printed for HVL's case record, which alone links it to the person), the operator's `User.id` as actor
    (none for a refusal), and the details `dryRun`, `outcome` (`completed`, `failed` or `refused`), `years`,
    `identifiers` (how many Feide IDs and Canvas subjects were given), `counts`, `unreachableYears` and, after an
    erasure, `remaining`: numbers, years and fixed words, never an identifier, key or hash. The CLI writes no log
    lines. A run stopped by its arguments, an unreadable data subject or the configuration reads and writes nothing,
    so it is not audited.
- **Amendment (2026-11-05, step 5 review):** gaps the review found, closed in `apps/server/src/privacy/dsr/` and the
  runbook.
  - *Interruption:* once the data subject is read, `SIGINT` (Ctrl-C), `SIGTERM` and `SIGHUP` are held until the run
    has written its audit event; the first prints one note. By default each of them ended the process at once, so an
    erasure stopped by Ctrl-C, a closed SSH session or a container stop deleted rows with no audit event, against
    `DATA-008`'s "every use is audited". `SIGKILL`, Ctrl-\ (`SIGQUIT`) and a crash cannot be held: such a run stays
    unaudited, a residual the runbook names.
  - *Export only to a file or a pipe:* `export` refuses, with exit code 2 and before standard input is read, when
    standard output is a terminal, so the person's record never lands in a terminal's scrollback or a recorded
    session by mistake.
  - *Failures:* a Prisma or driver error is printed by `logging/prismaErrorSummary.ts`'s value-free line (its name
    and database code), any other error by its name and code, as before (`DATA-009`).
  - *Staff accounts* (`staffAccounts`) are accounts of kind `staff`: a staff member's, but also a student author's
    (D-059; the citation read D-089 until the integration of 2026-11-05) and that of someone Canvas launched as an
    author (`LTI-004`). The runbook tells operations to handle such
    an account by hand, as for a staff member, whoever the person is.
  - *npm's debug log:* npm writes the command line, and so the operator's own Feide ID (never the data subject's,
    which is on standard input), to `~/.npm/_logs` even with `--silent`. The runbook's commands add `--logs-max=0`,
    which writes none (`DATA-009`).

### D-109 · Database roles, encrypted-connection checks in production, and a request log without personal data
- **Context:** `DATA-010` asks for separate database roles for the app, for migrations and for read-only analytics,
  with the migration role used only in CI/CD; today one user, `hvli`, does everything (compose, `.env.example`, CI).
  `DATA-004` asks for EEA hosting, TLS 1.2 or later and encryption at rest, verified by a deployment checklist in
  `docs/ops/`. `config/productionChecks.ts` already refuses some unsafe production settings (an http Feide issuer,
  `PDF_ALLOW_NO_SANDBOX`), but not an unencrypted database, Redis or S3 connection. `NFR-006` asks for structured logs
  with request ID, route, status and latency and no personal data; pino redacts by key (`DATA-009`), but there is no
  request log yet, and a raw URL can carry an ltik, a file grant or IDs.
- **Decision:**
  - **Roles:** an SQL script creates `hvli_migrator` (owns the schema and runs `prisma migrate deploy`), `hvli_app`
    (reads and writes rows only, with default privileges for the tables the migrator adds later) and `hvli_analytics`
    (read-only, without the encrypted and token columns, which the script and the data inventory list). The server
    connects with `DATABASE_URL` (the app role); migrations use their own URL, set only in CI/CD and in the
    deployment's migrate step. Development and CI may keep one user; a test proves that the app role cannot change
    the schema. Creating the roles in production is a step for HVL's database administrator (Q5).
  - **Production checks:** in production the server refuses to start with a `DATABASE_URL` whose `sslmode` is not
    `require` or `verify-full`, a `REDIS_URL` that is `redis://` rather than `rediss://`, or an `http:`
    `S3_ENDPOINT`. Residency in the EEA cannot be read from a setting: it stays a checklist item with the provider's
    facts (Q5), and the start-up log names the configured S3 region and the database and Redis hosts (never
    credentials), so the checklist can be ticked against them. If HVL's set-up protects a hop another way, the
    exception comes by amendment.
  - **Request log (`NFR-006`):** one structured line per response with a request ID (a well-formed inbound
    `X-Request-Id`, otherwise a random one, sent back in the response), the method, the matched route pattern (never
    the raw path or query), the status and the time taken in milliseconds. No user ID, IP address or body. The
    redaction key list (`DATA-009`) gains S6's keys (statement answers, the `sub`, client assertions and tokens).
- **Alternatives considered:** (a) TLS as a checklist item only: a missing `sslmode` is easy to overlook and silently
  unencrypted. (b) Logging the URL with its query redacted: the path itself carries grants and IDs
  (`/h5p/files/<grant>/…`).
- **Consequences:** `docs/ops/` (the deployment checklist and the runbook) describes the roles, the second URL, the
  TLS settings and the 30-day log retention (`DATA-009`); `.env.example` documents the migration URL. The checklist
  recommends `verify-full`, since `require` encrypts without checking the server's certificate.
- **Amendment (2026-11-04, step 5, the roles, checks and request log built):** what was built; the points marked
  *narrowed* or *changes* alter the decision above. The runbook is `docs/ops/database-roles.md`.
  - *Roles, as two scripts:* `apps/server/prisma/roles/01-roles.sql`, run once per database by HVL's database
    administrator (a superuser, or the database owner with `CREATEROLE`), creates the three roles if they are missing
    and resets their attributes (`LOGIN`, never superuser, `CREATEDB`, `CREATEROLE`, replication or `BYPASSRLS`),
    takes every privilege on the database and on schema `public` from `PUBLIC`, gives the three roles `CONNECT`, gives
    `hvli_migrator` `CREATE` on the database and makes it the owner of `public`. `02-grants.sql`, run as
    `hvli_migrator` after every `prisma migrate deploy` (it refuses any other user, because `ALTER DEFAULT PRIVILEGES`
    binds to the user that runs it), grants the app its rows and builds the analytics views. Both are idempotent and
    hold no password: the administrator sets them with psql's `\password` (sent hashed) or uses certificates. A small
    runner, `apps/server/src/infra/databaseRolesCli.ts roles|grants`, runs one script in one transaction with the
    `DATABASE_URL` of that run (the administrator's, or the migration URL, as `prisma migrate deploy` reads it), and
    never prints the URL.
  - *The app (narrowed):* `SELECT`, `INSERT`, `UPDATE` and `DELETE` on every table in `public`, also on the tables
    later migrations add (default privileges), and sequences; nothing on Prisma's `_prisma_migrations`; and on the
    three audit tables (`AuditEvent`, `AuthAuditEvent`, `LibraryAuditEvent`) `SELECT` and `INSERT` only, so a flaw in
    the app cannot rewrite or erase the audit trail (`DATA-007`). Never `TRUNCATE`, `REFERENCES`, `TRIGGER`, `CREATE`
    or `TEMPORARY`. No server code updates or deletes audit rows today (a test scans for it); the two-year deletion of
    audit rows, when it is built, needs its own amendment and grant.
  - *Analytics (narrowed):* instead of "read-only, without the encrypted and token columns", `hvli_analytics` reads
    aggregate views only, and no table at all: it has no `USAGE` on `public`, `USAGE` on schema `analytics`, and
    `SELECT` on `analytics.insight_snapshot`, a view (owned by the migrator) of the `InsightSnapshot` rows, which are
    stored only after *k*-suppression (D-106, D-107), with the activity's content type and snake_case column names for
    R and Python. Its sessions start read-only (`default_transaction_read_only`). A new view is a new amendment and
    may show only aggregates already suppressed with *k*; `02-grants.sql` re-creates the views after each migration,
    and a migration that changes a column a view reads drops that view first.
  - *Storage location (changes "residency cannot be read from a setting"):* in production the server also refuses
    storage outside an EEA allow-list in `apps/server/src/config/storageResidency.ts`. Without `S3_ENDPOINT` (AWS
    itself), `S3_REGION` must be an AWS region in the EEA: `eu-north-1` (Stockholm), `eu-west-1` (Ireland),
    `eu-west-3` (Paris), `eu-central-1` (Frankfurt), `eu-south-1` (Milan) or `eu-south-2` (Spain), not `eu-west-2`
    (London) or `eu-central-2` (Zurich), which are outside the EEA *(verify)*. With `S3_ENDPOINT`, its host must be
    the S3 endpoint of one of those regions (`s3.<region>.amazonaws.com`, also `s3.dualstack.…`) or lie under an
    approved domain: `hvl.no` or `sikt.no` *(verify, Q5)*. The lists are code, not an environment variable, because
    whoever sets `S3_ENDPOINT` would set the list as well; a reviewed change with an amendment here adds an entry. The
    check catches a wrong setting (a region outside the EEA, a test endpoint left in place); it proves nothing about
    where a server stands, which stays the checklist's evidence (Q5). Database and Redis hosts are usually internal
    names or addresses, so they are not judged by name: `deploymentLocations(env)` gives the database and Redis
    hosts, the S3 region and the S3 endpoint's host (never a user, password or path) for the start-up log line.
  - *TLS, made exact:* `DATABASE_URL`'s `sslmode` may also be `verify-ca` (it encrypts and checks the certificate
    authority, more than `require`). Only `sslmode` counts, the parameter libpq tools read too; node-postgres's own
    `ssl=true` is not accepted. node-postgres 8.23 treats `require` and `verify-ca` as `verify-full` (and warns at
    start) unless the URL says `uselibpqcompat=true`; the checklist recommends `verify-full`. Messages name the
    variable, and the region or host for storage, never a URL.
  - *Request log, made exact:* `apps/server/src/http/requestLog.ts`, mounted first in `createApp` (after the proxy
    setting), so every response carries `X-Request-Id`, health checks included. An inbound `X-Request-Id` is kept only
    when it is a UUID or 32 hexadecimal digits (nginx's `$request_id`), lower-cased; anything else is replaced by a
    random UUID, so a client cannot write text of its choice (a name, a token) into the log. The ID is also in
    `res.locals.requestId` for error logs. `route` is the pattern of the last route Express matched, after the paths
    its routers are mounted at (`/api` and `/content/:contentId` give `/api/content/:contentId`), taken when the route
    matches; a response no route served (a static file, the 404 page, the web app) names its router's mount path with
    `/*`, or `*` at the top. Mount paths are static (a test scans the sources for a mount with parameters), so `route`
    holds no ID. One `info` line, `msg: "request"`, when the response closes: `requestId`, `method`, `route`, `status`,
    `durationMs` (to 0.1 ms) and `aborted: true` when the client left first; no URL, query, header, cookie, body, user
    ID, IP address or learner value.
  - *Verified by:* `apps/server/test/db/databaseRoles.int.test.ts` (connects as each role to a throwaway database and
    proves the statements each may and may not run), `auditAppendOnly.test.ts`, `apps/server/test/config/`
    `connectionEncryption.test.ts` and `storageResidency.test.ts`, `apps/server/test/http/requestLog.test.ts` and
    `requestLog.int.test.ts` (an LTI launch, a play and an xAPI batch through the whole app; no line holds the ltik,
    the learner's `learnerKey` or a path with the activity's ID).
- **Amendment (2026-11-05, step 5 review of the roles, checks and request log):** five gaps found and closed; the
  points marked *changes* alter the amendment above.
  - *The AWS SDK's own endpoint variables (changes the storage check):* without an endpoint in its configuration, the
    AWS SDK for JavaScript (3.1155.0) sends S3 requests to `AWS_ENDPOINT_URL_S3`, else `AWS_ENDPOINT_URL`, else an
    `endpoint_url` in the shared AWS config file. Verified: with `S3_ENDPOINT` unset, `S3_REGION=eu-north-1` and
    `AWS_ENDPOINT_URL_S3=http://…`, the client sent to that http host, past both the TLS and the EEA checks. Production
    therefore refuses either variable when it is set (any value), naming the variable only: `S3_ENDPOINT` is the one
    setting for another store. `productionProblems` gets the raw environment for this (`loadEnv` passes its source).
    The shared config file is not in the environment: `apps/server/src/infra/s3Client.ts` should make the SDK ignore
    configured endpoints (an integrator item); until then the deployment checklist says no AWS config file is mounted.
    *Added 2026-11-05 (integration):* done. The client is built with the SDK's `ignoreConfiguredEndpointUrls: true`,
    so `AWS_ENDPOINT_URL_S3`, `AWS_ENDPOINT_URL` and a config file's `endpoint_url` are never read, in any mode, and
    `S3_ENDPOINT` still names the store (`apps/server/test/infra/s3Client.test.ts`, which fails without it). The
    production refusal of the two variables stays, so a mistaken setting is named at start-up rather than silently
    ignored. `main.ts` now writes the start-up line (`deployment locations`: the database and Redis hosts, the S3
    region and endpoint host).
  - *The migration URL's TLS (changes the runbook):* Prisma 7.10.1's CLI (`migrate deploy`, `db execute`) does not
    honour `sslmode=verify-full`: it connected to a server whose certificate names another host. It checks the
    certificate and its host only with `sslaccept=strict`. node-postgres, which the `grants` runner uses, reads
    `sslmode=require` as `verify-full`. The migration URL is therefore `…?sslmode=require&sslaccept=strict` (plus
    `sslrootcert=<CA file>` when the CA is not in the system store): both tools then refuse a wrong certificate
    (verified against the local PostgreSQL with `127.0.0.1` for a `localhost` certificate). The server's
    `DATABASE_URL` keeps `verify-full`; its client is node-postgres.
  - *Start-up facts:* node-postgres connects to a `host` query parameter rather than the URL's host
    (pg-connection-string), so `deploymentLocations` names that host when the URL has one.
  - *The role test:* it sets the three cluster-wide roles' passwords to a published test value, so it refuses a
    database server other than this machine (`localhost`, a `127.x` address, `::1` or a socket), where it would reset
    real roles' passwords.
  - *Views down before each migration (changes "a migration that changes a column a view reads drops that view
    first"):* once `02-grants.sql` has built `analytics.insight_snapshot`, PostgreSQL refuses a migration that retypes
    or drops a column the view reads (verified: `InsightSnapshot.k` or `H5PContent.mainLibrary` to another type gives
    SQLSTATE `0A000`, dropping `InsightSnapshot.contextId` gives `2BP01`). The development database and CI have no
    views, so such a migration would fail first in a production deployment, and `InsightSnapshot` is a table the
    yearly purge (D-107) has just begun to write. A third script, `apps/server/prisma/roles/00-views-down.sql`, run as
    `hvli_migrator` (it refuses any other user) by the runner's `views-down` step right before `prisma migrate
    deploy`, drops every view in schema `analytics` and nothing else: no table, schema or grant. The grants step then
    builds the views again. The views hold no data; analysts miss them only during the deployment. The migrate step is
    `views-down`, `prisma migrate deploy`, `grants`.
- **Amendment (2026-11-05, the step-5 privacy and security review: bucket names):** *Found:* the storage check judges
  `S3_REGION` and `S3_ENDPOINT` only, but the AWS SDK for JavaScript (3.1155.0) also routes by the bucket. Verified:
  with `S3_ENDPOINT` unset, `S3_REGION=eu-north-1` and `S3_CONTENT_BUCKET` set to an S3 access point ARN of
  `us-east-1`, the client sent to `<name>-<account>.s3-accesspoint.us-east-1.amazonaws.com`, and an Outposts ARN of
  `us-west-2` to `…s3-outposts.us-west-2.amazonaws.com`, without `AWS_S3_USE_ARN_REGION` and past the EEA check;
  `ignoreConfiguredEndpointUrls` does not change it. *Decided (changes the storage check):* in production
  `S3_CONTENT_BUCKET` and `S3_TEMPORARY_BUCKET` must each be a plain bucket name by S3's naming rules (3 to 63
  lower-case letters, digits, dots and hyphens, beginning and ending with a letter or digit), so an ARN, which holds
  `:` and `/`, is refused; the message names the variable only, never the value (an ARN holds an account ID)
  (`apps/server/src/config/storageResidency.ts`, `bucketNameProblems`; `test/config/storageResidency.test.ts`).
  An access point alias (`…-s3alias`) is a plain name and goes through the client's own region.
- **Amendment (2026-11-29, D-157):** the two-year deletion of audit rows is built as the amendment above asked.
  The app role still has `SELECT` and `INSERT` only on the three audit tables. It may also run one function,
  `public.hvli_delete_expired_audit_rows()`. That function takes no input and deletes only rows older than 2 years
  by the database's own clock. So a flaw in the app can still not change or erase a row inside its 2 years.

### D-110 · Deployment and operations design: runtime, image, compose, content types, files origin, ClamAV
- **Context:** `NFR-007` asks for Docker images and compose files for local and staging use; `NFR-002` for daily
  backups and a tested restore; `SEC-004` for a separate files origin in production (D-012, D-045); `SEC-006` for
  ClamAV when `CLAMAV_HOST` is set; D-096 for Chromium with æ, ø and å in the image. Found while mapping:
  - `npm start` runs the server's TypeScript through `tsx`, a development dependency of the repository root, so the
    server cannot start from a production install (Evaluator Guide limitation 13). A bundle or a `tsc` emit would
    break at least nine `import.meta.url` anchors (`SERVER_ROOT` and `WEB_APP_DIR` among them).
  - The real content types come only from `npm run h5p:fetch-libraries`, which needs GitHub (D-078);
    `apps/server/var/` is not committed, the seed folder holds only hashes (Q10), the Hub is out of reach (Q7), and
    HVL's hosts may have no GitHub access.
  - Chromium refuses its sandbox as root (D-096), and playwright-core 1.56.1 is made for one Chromium build.
  - `@lumieducation/h5p-clamav-scanner` 10.0.4 (GPL-3.0-or-later; it brings `clamscan` 2.4.x, MIT, and `ts-deepmerge`
    7, ISC) does not by itself refuse every upload that was not scanned (the detail is in the private record, D-112's
    amendment of 2026-11-13), so we wrap it. It also reads `CLAMSCAN_*` and `CLAMDSCAN_*` environment variables, which
    override the options passed to it. clamd's default stream limit (25 MB) is below `SEC-005`'s 50 MB.
  - A files origin would fail the `DATA-011` tests, which count every other origin as third-party
    (`apps/server/a11y/support/motionAndNetwork.ts`).
  - Whether Docker runs in this environment is known only after probe P3.
- **Decision:** a design that steps 1 and 6 build; what they find changes it by amendment.
  - **Runtime:** `tsx` (4.23.15, already pinned) becomes an exact-pinned runtime dependency of `apps/server`, and
    `npm start` keeps running the sources. A build step waits for a reason worth reworking the anchors.
  - **Image:** one multi-stage `Dockerfile`. The build stage installs everything, generates Prisma, builds the tokens,
    theme and web app, and fetches H5P core and editor with their hash checks (D-027). The runtime stage has
    production dependencies only, runs as a non-root user, and carries the Chromium that Playwright 1.56.1 pins, with
    `fonts-liberation` (or fonts HVL licenses) so that æ, ø and å embed (D-096); the sandbox runs on unprivileged user
    namespaces or a seccomp profile, whichever HVL's runtime allows (Q5). No secret is baked into an image.
  - **Compose:** the app, a migrate step (with D-109's migration role) and a seed step go under a compose profile
    `app`, so plain `docker compose up -d` still starts only the test services (D-023, CLAUDE.md §3). A smoke test
    starts the profile and checks health, a launch and a player page (`NFR-007`'s Verify).
  - **Content types:** a bundle of the libraries D-078 pins, built with `npm run h5p:fetch-libraries` where GitHub is
    reachable, with a SHA-256 manifest kept in the repository. The seeder installs from the bundle and refuses any
    file whose hash differs. Committing the bundle itself waits for Q10.
  - **Files origin (`SEC-004`):** `FILES_BASE_URL`, which in production must be https and another host than
    `PUBLIC_BASE_URL`; by default `files.<host>`, as spec 02 §2 draws it. The player's signed content-file URLs
    (D-058) move there first; the editor's cookie-authenticated file route stays on the main origin until a later
    step. The files origin serves files only, with `SEC-004`'s headers, no cookies and no ltik, and with CORS for the
    app origin and H5P's `crossorigin` setting, so captions (VTT) still load. The `DATA-011` tests count the configured
    files origin as first-party, since it is ours (D-012), and the player page's policy (D-070) gains it in the
    directives that load content files (at least `img-src` and `media-src`), and nowhere else. A separate registrable
    domain would isolate more (a same-site subdomain still gets `SameSite` cookies sent with requests a file could
    start, although it cannot set our `__Host-` cookies and a file cannot run script under `CSP: sandbox`); the
    domain is HVL's choice (Q5).
  - **ClamAV (`SEC-006`):** when `CLAMAV_HOST` is set (with a port and a time limit), the scanner is registered in
    `malwareScanners`, which covers editor uploads and package imports alike. Our wrapper makes it fail closed: a
    `NotScanned` answer or a time-out refuses the upload with our own error, not "malware found". The scanner gets its
    options only from our checked configuration; the checklist says not to set `CLAMSCAN_*` or `CLAMDSCAN_*`, and
    that clamd's `StreamMaxLength` must be at least 50 MB. Signature updates are HVL's (runbook). The package is
    pinned at 10.0.4, the version that matches Lumi 10.0.4's scanner interface (D-112).
  - **Backups and runbook (`NFR-002`):** backup and restore scripts with a round-trip test on PostgreSQL 16,
    `docs/ops/RUNBOOK.md` and `docs/ops/DEPLOYMENT-CHECKLIST.md`. The real daily backups, their 30-day retention and
    the restore drill each semester are HVL's.
- **Alternatives considered:** (a) A compiled server (a bundle or `tsc` output): every path anchor reworked, to save
  the in-memory compile at start-up. (b) Debian's Chromium package: the distribution's security updates, but its
  DevTools protocol can drift from playwright-core 1.56.1. (c) Our own clamd client instead of Lumi's scanner: no new
  dependency and explicit failure handling, but a `SPEC-DEVIATION` from `SEC-006`, which names the package; a wrapper
  gives the same handling. (d) The editor's files on the files origin at once: that needs a grant model for the
  editor's cookie-authenticated requests, while the player is where learners meet uploaded files.
- **Consequences:** Limitation 13 closes when this is built. The runtime dependency changes (`tsx` moved,
  `@lumieducation/h5p-clamav-scanner` 10.0.4 with `clamscan` and `ts-deepmerge`) pass `check:pins`, `check:licences`
  and `check:audit`.
  Until the editor's file route moves, `SEC-004`'s "in production, content files are served from a separate origin"
  holds for the player only: a `SPEC-DEVIATION` for the editor route (marked `SPEC-DEVIATION: D-110`), mitigated
  because every file keeps `nosniff`, the sandbox CSP and `attachment` for all but media (D-045). If Docker does not
  run here, the image and compose files are written here and GitHub CI runs them (D-113). HVL decides the runtime (a
  Docker host, Kubernetes or OpenShift), the sandbox settings, DNS and certificates (Q5).
- **Amendment (2026-10-30, probe P3):** Docker works here (Docker 29.8.2 with BuildKit and compose 5.6.0: builds with
  network steps, compose with health checks, and Chromium's sandbox as a non-root user), and a second agent re-ran
  every decisive step. So one `Dockerfile` and one smoke script run both here and in GitHub CI, and the fallback
  above ("written here, and GitHub CI runs them") is not needed. What changes:
  - **Base:** the builder and runtime stages start from
    `ubuntu:24.04@sha256:fe81560990fae86dc4743202b2cb4d3df98d0bcf949173cecef15ce1127ef852`, with Node 24 copied from
    `node:24-bookworm-slim@sha256:c86ecead9e55a5210ac1727de38a4ca840bf03dcaf34dc9749addbf383b1920c`
    (`/usr/local/bin/node` and `/usr/local/lib/node_modules`, with links for `npm` and `npx`). That digest holds
    v24.22.2, this host v24.22.1 and `.nvmrc` says `24`: the digest decides. Ubuntu, because apt works here only from
    `archive.ubuntu.com` (`deb.debian.org` is refused), playwright-core 1.56.1's `install-deps` targets it, CI runs
    `ubuntu-24.04`, and its `libssl3` makes Prisma 7.10.1 install its OpenSSL 3 schema engine. Not used: Debian slim
    (no libssl, so Prisma falls back to its OpenSSL 1.1 engine with a warning, and apt cannot fix that here), Alpine,
    and `mcr.microsoft.com/playwright:v1.56.1-noble` (Node 22.20.0, root, 3.68 GB).
  - **Build:** `npm ci` runs on the Ubuntu builder, with install scripts (the `@prisma/engines` postinstall fetches
    the schema engine from `binaries.prisma.sh`) and with the root `package.json`, whose `allowScripts` names
    `prisma`, `@prisma/engines` and `esbuild` at their pinned versions, so a bump of one changes `allowScripts` in the
    same commit. Network steps use the bridge network. The agent proxy's CA reaches them only as an optional BuildKit
    secret (`RUN --mount=type=secret,id=proxy_ca,required=false`, which sets `NODE_EXTRA_CA_CERTS` only when the
    file exists), passed here and never in CI; it never enters a layer (checked with `docker history`). apt uses plain
    HTTP and needs no CA. Not used: `--network host` with proxy build arguments, which breaks apt (the agent proxy
    answers 405 to plain HTTP).
  - **Egress:** a build fetches only from Ubuntu's archive (`archive.ubuntu.com`, `security.ubuntu.com`),
    `registry.npmjs.org` (every package in the lockfile resolves there) and `binaries.prisma.sh`, and in CI from
    Playwright's download host for Chromium. It never
    fetches GitHub repository content: GitHub is gated per repository for this session, `raw.githubusercontent.com`
    answering is not a sanctioned route, and testing GitHub from inside a container was refused as a containment
    escape. So the H5P core and editor, fetched and hash-checked on the host by `npm run h5p:fetch-core` (D-027), and
    the content-type bundle above come into the build as build contexts, and their hashes are checked again there;
    this replaces "fetches H5P core and editor" under **Image**. The owner is asked to confirm the bridge network's
    direct egress (Q21).
  - **Chromium:** full Chromium (`chromium-1194`, about 597 MB), not the headless shell (about 323 MB):
    `SharedChromium`'s default `chromium.executablePath()` finds it, so no new setting is needed, and the image runs
    the binary the tests run (D-065). The browsers come from a stage `pwbrowsers` (`FROM scratch`), filled in CI by
    `npx playwright-core@1.56.1 install chromium` and replaced here by `--build-context pwbrowsers=/opt/pw-browsers`,
    since Playwright's download hosts are refused here. The host's `headless_shell` is never copied: it is a shell
    wrapper with an absolute path. The host's `chrome` binary changed after its install marker, so the smoke prints
    `chrome --version` and the binary's SHA-256, and an image built here can be compared with CI's.
  - **Sandbox:** the app runs as a non-root user (uid 10001), `PDF_ALLOW_NO_SANDBOX` stays unset (D-096), and the app
    service gets `security_opt: ['seccomp=<file>']` with Playwright's v1.56.1 seccomp profile vendored in the
    repository (`utils/docker/seccomp_profile.json` at tag `v1.56.1`, 12 997 bytes, SHA-256
    `cc3e61cabda6bbc1e53e54d27ba4d55a9d3be829b6dd1a596f4a7b31b1cc7849`, Apache-2.0), with its source in a README
    beside it and a test of the hash. It is taken from that tag through `git`, the route D-027 and D-078 use, and
    checked against the hash; P3's copy came over `raw.githubusercontent.com` (see **Egress**) and is not committed.
    Under Docker's default profile Chromium stops with "No usable sandbox!", as root it refuses its sandbox, and
    `seccomp=unconfined` or `SYS_ADMIN` work but allow far more. This replaces
    "unprivileged user namespaces or a seccomp profile" under **Image**. Whether HVL's runtime allows a custom seccomp
    profile joins Q5; if it does not, PDF export needs a renderer container of its own, never `--no-sandbox`. CI keeps
    its `kernel.apparmor_restrict_unprivileged_userns=0` step before the container smoke; whether AppArmor needs more
    there cannot be tested here.
  - **Fonts:** `install-deps chromium`, and `fonts-dejavu-core` named so the image does not depend on what
    `install-deps` brings; Chromium picks Liberation Sans, which embeds æ, ø and å. The smoke checks one PDF with
    `pdftotext` (the æ, ø and å text), `pdffonts` (embedded subsets), `pdfinfo` (tagged, A4) and the launch log (no
    "No usable sandbox", no `--no-sandbox`); poppler-utils run on the host or in CI, never in the image.
  - **Compose:** the app's stack (the app, the migrate and seed steps, and its own PostgreSQL 16, Redis 7 and S3
    emulator) is a separate compose file with its own project name, not a profile `app` in `docker-compose.yml`:
    that file's services have no profile, so they start with any profile, and they publish 5432, 6379 and 5000, which
    the native services hold here ("address already in use", observed). The new file publishes only the app, on
    127.0.0.1, reaches the other containers by service name, and pins every image by digest; `docker-compose.yml`
    keeps the test services for `docker compose up -d` (D-023), and it and CI's service containers take the same
    digests. `SPEC-DEVIATION` from
    `NFR-007`, the file name only: the app's local and staging stack is not in `docker-compose.yml`.
  - **Docker Hub through a mirror here:** the anonymous pull quota counts per address of a rotating egress pool and
    was used up on two of three addresses, so this sandbox's `dockerd` runs with
    `--registry-mirror=https://mirror.gcr.io`, which serves the same digests. Dockerfiles and compose files keep plain
    `docker.io` names pinned by digest, and scripts resolve images only through the daemon (`docker pull`,
    `docker build`), never with client-side registry calls (`docker buildx imagetools inspect`,
    `docker manifest inspect`), which bypass the mirror. CI needs no mirror.
  - **`dockerd` here:** it does not persist (PID 1 is Firecracker's `process_api`, with no systemd), so it is
    started by hand with the mirror flag. The smoke script starts no daemon: it checks `docker info` and stops with
    that instruction. The sandbox's extras (the CA secret and the browser build context) are passed only when
    `HVLI_DOCKER_SANDBOX=1` is set, never because a path exists, so CI cannot pick them up by accident.
  - **Disk:** the image is about 2.2 GB, an `npm ci` stage about 1.7 GB and the build cache up to about 6 GB, against
    about 17 GB free here at rest (the probes reached 92 % use). The smoke script prints the free space before and
    after, ends with `docker compose down -v`, removes its own image tags and prunes only its own build cache (its
    own buildx builder), never `docker builder prune -af` or `docker system prune`, which would remove other sessions'
    cache. The stopped `hvli-pg`, `hvli-redis` and `hvli-s3` containers and their volumes (2026-10-21) are left to
    the owner.
  - **Load test (`NFR-001`, D-114):** k6, as
    `grafana/k6:2.3.0@sha256:2dd4756ec6e14e62778916e1eb850108e4b499304c02df56760fa0bdb0fba0b8` (AGPL-3.0, a separate
    program outside the npm tree), observed working against a local target on the host and bridge networks (p95
    about 4 ms, no failed requests). Not Artillery: 2.0.34 adds about 463 MB and a second Playwright (1.62.1 beside
    the pinned 1.56.1), and its floating ranges already broke 2.0.30 ("Cannot find module
    '@smithy/node-config-provider'"). 2.3.0 rather than the 1.x line, because the scripts are new and it is the
    version tested; the image rather than the release binary, so one pinned digest serves here and in CI.
- **Amendment (2026-11-05, step 6: the files origin, `SEC-004`):** decided before the code; it settles what
  **Files origin** above leaves open.
  - **Setting:** `FILES_BASE_URL`, an origin. Unset, it is `files.<host>` of `PUBLIC_BASE_URL` with the same scheme
    and port, so development gets `http://files.localhost:3000` (Chromium and Firefox resolve every `*.localhost`
    name to the loopback, RFC 6761 §6.3; Node does not, so server tests name the files host in the `Host` header). A
    `PUBLIC_BASE_URL` whose host is an IP address has no `files.` name, so `FILES_BASE_URL` must then be set. In every
    environment the files host must differ from the app's host: a second port on the same host is refused, because
    a browser sends a host's cookies to all its ports (RFC 6265 §8.5). Production also requires https. The start
    stops with a message that names the variable, never its value.
  - **One process, two host names:** the server tells the origins apart by the request's host (`req.hostname`, so
    `X-Forwarded-Host` counts only behind `TRUST_PROXY`). A request for the files host goes to a files-only router
    right after the request log and the base headers, before the portal session, LTI, Feide, `/api`, `/h5p` and the
    web app, so nothing there reads a cookie, an ltik or a session, and nothing sets one. HVL's reverse proxy sends
    both names to the same upstream and passes `Host` on (deployment checklist). Not chosen: a second listener, which
    needs a second port in every deployment and gains nothing, since the files router reads no credential.
  - **What the files origin serves:** only `GET` and `HEAD /h5p/files/<grant>/<contentId>/<file>` with a player
    grant (purpose `content-file-url`, issued by the player render after the View check, D-058), and `OPTIONS` for a
    CORS preflight of those; everything else is 404. Every answer, refusals included, carries D-045's `nosniff` and
    sandbox policy, and files keep `attachment` for all but media and `Cache-Control: private`. Answers allow the app
    origin by CORS (`Access-Control-Allow-Origin: <PUBLIC_BASE_URL>`, never credentials), and the player's
    integration sets H5P's `crossorigin: 'anonymous'`: H5P then loads content files in CORS mode (`H5P.setSource`),
    and H5P.Video's captions (`<track>`), which a browser refuses from another origin without CORS, keep working.
  - **The app origin** no longer answers a player grant: `/h5p/files/…` there is 404 whatever the grant, with no
    redirect (every player render issues new URLs, and a redirect would make the app origin answer for grants and
    copy them into `Location`).
  - **The editor stays on the app origin**, as decided above, with a grant of its own: saved files at
    `/h5p/editor-files/<grant>/<contentId>/<file>` under a new purpose `editor-file-url`, issued only by the editor
    render after the Edit check, and fresh uploads at `/h5p/uploads/…` as before (D-069). A player grant opens nothing
    on the app origin, and an editor grant nothing on the files origin. Why the editor waits: H5P's image editor
    (`scripts/h5peditor-image-popup.js`, `libs/cropper.js`) draws a saved image into a canvas without `crossorigin`
    and exports it with `toBlob`, which a cross-origin image would refuse, so cropping and rotating would break. The
    code marks this `SPEC-DEVIATION: D-110`; it is mitigated by D-045's headers and because only people who may edit
    the activity get these URLs. The cookie-authenticated `/h5p/content/:id/*file` and `/h5p/temp-files/*file` stay
    (H5P's fallback when an integration names no `contentUrl`, e.g. a pasted file from another activity).
  - **Page policy:** the player pages (portal and Canvas) name the files origin in `img-src` and `media-src` only;
    the editor page's policy does not name it.
  - **Lifetime and scope of a URL:** D-058's grant lifetime stays (12 to 13 hours): a player page fetches files long
    after it opened (InteractiveBook chapters, video seeking), so a shorter grant would break long sessions. A grant
    opens the registered files of one activity, never another activity's: H5P appends each file's path to one
    `contentUrl`, so a grant per file would mean patching H5P Core.
  - **Tests:** the `DATA-011` helper counts the configured files origin as first-party. Test beds that serve the H5P
    router alone on one loopback server (`httpTestbed`) keep relative file URLs and mount the player's file route
    themselves; the app test bed, the e2e set and the accessibility suite run the real split on `files.localhost`.
  - **Residual:** `files.<host>` is the same site as the app; a separate registrable domain (HVL's choice, Q5) would
    also keep `SameSite` cookies set with a `Domain` away from file requests (see **Files origin** above).
- **Amendment (2026-11-05, step 6: the image, the app stack and its smoke test, `NFR-007`, `MAPPE-004`):** decided
  before the code, after the P3 amendment; what the smoke test measures is added at the end of this block.
  - **Files:** `deploy/Dockerfile` (with `deploy/Dockerfile.dockerignore`), `deploy/compose.app.yml`,
    `deploy/seccomp/`, `deploy/smoke/` (the smoke script), `tools/h5p-bundle/` (the content-type bundle) and
    `.github/workflows/docker.yml`, apart from `ci.yml`. The runbook is `docs/ops/docker.md`.
  - **Stages:** `node` (only the source of `/usr/local/bin/node` and npm), `base` (the Ubuntu digest with Node copied
    in), `deps` (`npm ci` with install scripts and the optional CA secret), `build` (`prisma generate` and
    `npm run build`: tokens, theme, web app), `prod-deps`, `pwbrowsers-download` and `pwbrowsers` (P3), the empty
    stages `h5pcore` and `h5pbundle` that the build contexts of the same names replace, `inputs` (their checks) and
    `runtime`. Only `runtime` is tagged.
  - **Runtime dependencies (narrows **Runtime** for now):** `prod-deps` is the `npm ci` tree after
    `npm prune --omit=dev`, plus `tsx` and the packages it needs, taken from the same tree before the prune
    (`npm query '#tsx, #tsx *'`), because `tsx` is still a development dependency of the repository root. Moving it to
    `apps/server`'s dependencies, as **Runtime** decides, is a change to shared files left to the integrator; the copy
    is then a no-op. `prisma` stays in the pruned tree as `@prisma/client`'s optional peer (`devOptional` in the
    lockfile), so the migrate step runs `prisma migrate deploy` from the same image, with the OpenSSL 3 schema engine
    the Ubuntu `deps` stage installed. The build fails if `tsx`, `prisma` or `playwright-core` is missing after it.
  - **Runtime image:** H5P core and editor and the bundle are copied only from `inputs`, after their checks. Chromium
    `chromium-1194` lives in `/ms-playwright` (`PLAYWRIGHT_BROWSERS_PATH`), with `install-deps chromium`,
    `fonts-dejavu-core` and `tini` from Ubuntu's archive; poppler stays out. The code is owned by root and read-only to
    the app's user `hvli` (uid and gid 10001), who owns only the H5P library folder (a volume). `tini` is PID 1, so
    Chromium's exited children are reaped, and the command is `node --import tsx src/server/main.ts`, not npm, so
    `SIGTERM` reaches the server's own shutdown. `NODE_ENV=production` and `WEB_APP=prod` are the image's defaults.
  - **Content types (narrows **Content types** and the P3 **Egress** point):** `tools/h5p-bundle` builds the bundle
    from `apps/server/var/h5p-real/packages` (or another folder) into a folder of its own: exactly the ten types'
    packages, each matching the fetch's `SHA256SUMS` (a changed, missing or extra file is refused), copied with a
    `SHA256SUMS` the build stage `inputs` checks again and the seeder a third time. **SECURITY:** it also refuses a
    package that carries an environment variable whose name says secret (`TOKEN`, `SECRET`, `PASSWORD`, `API_KEY`,
    `ACCESS_KEY`, `PRIVATE_KEY`, `CREDENTIAL`) with a value, and names the package, the file and the variable, never
    the value. Found while building it: the build of two H5P libraries wrote values from the build machine's
    environment into JavaScript the player sends to learners (reported upstream privately; D-112 and its amendment
    of 2026-11-13). The fix here belongs to D-078's tools (build every library with a minimal environment).
    Until the packages are reproducible across machines, which this also prevents, the SHA-256 list **kept in the
    repository** waits: the bundle carries the list its builder wrote after these checks, and the GitHub workflow
    fetches the libraries with a scrubbed environment (`env -i` with `PATH` and `HOME`) and a cache key of its own.
  - **Seccomp profile:** `deploy/seccomp/playwright-v1.56.1.seccomp`, fetched with `git` from
    `https://github.com/microsoft/playwright` tag `v1.56.1` (commit `54c711571a37de525377e6f3d3608c3e029b1829`),
    file `utils/docker/seccomp_profile.json`, byte for byte (12 997 bytes, SHA-256 as in the P3 amendment). The file
    name has no `.json`, so no formatter rewrites it; `deploy/seccomp/README.md` names the source, and a test checks
    the hash and that `clone`, `setns` and `unshare` are allowed.
  - **The app stack (`deploy/compose.app.yml`, project `hvli-app`):** PostgreSQL 16, Redis 7 and moto 5.1.16 by
    digest, no published ports; one-off services `buckets` (creates the two buckets in moto), `migrate` and `seed`
    (from the bundle, into the library volume); then `app`, on `127.0.0.1` only, with the seccomp profile,
    `no-new-privileges`, every capability dropped but `SYS_CHROOT` (see *Measured* below), a read-only root file
    system and `tmpfs` for `/tmp`, the user's home and Next.js's cache. The keys and secrets come from the environment and are never in the file; the smoke script makes random
    throwaway ones. This stack is local: it sets `NODE_ENV=development`, because the production checks rightly
    refuse its plain-HTTP database, Redis, S3 and public URL; staging sets `production` with TLS endpoints and D-109's
    two database URLs (runbook). Its public URL is `http://localhost:<port>`, so the files origin is
    `files.localhost` (amendment above).
  - **The smoke script (`deploy/smoke/dockerSmoke.sh`):** prints the free disk space; builds with its own buildx
    builder (`docker-container` driver, `moby/buildkit:v0.33.1` by digest) and `--load`s the image; brings the stack
    up with `up --wait`; checks `/healthz`, the migration and a seeded content type (its library folder and audit
    row); renders a sample mappe through `mappeHtml` and the real `PdfRenderer` inside the app container with the
    sandbox on (the probe below), and checks the PDF on the host with `pdftotext` (`æ ø å Æ Ø Å`), `pdffonts` (every
    font embedded) and `pdfinfo` (`Tagged: yes`, A4); prints `chrome --version` and the binary's SHA-256; then
    `down -v`, removes its image tags and removes its builder with that builder's cache. A BuildKit container resolves
    images itself, not through the daemon, so with `HVLI_DOCKER_SANDBOX=1` the builder gets the mirror and the proxy's
    CA in its own configuration (refines the P3 **Docker Hub** point); the CA secret and the `pwbrowsers` context are
    passed under the same flag, never because a path exists.
  - **PDF availability probe (`MAPPE-004`):** `apps/server/src/learningDesign/mappe/pdf/pdfAvailability.ts` starts
    Chromium with the export's own launch options, opens one offline context and page with JavaScript off, closes
    it, and logs one line with `pdfAvailable`, `pdfSandbox` and a reason code (`ok`, `sandbox-off`, `no-browser`,
    `no-usable-sandbox`, `root-without-no-sandbox`, `launch-timeout`, `launch-failed`, `page-failed`), never an error
    text or path; it never throws. `pdfCheckCli.ts` beside it runs the probe and prints one sample PDF for the smoke.
    Calling the probe once after the server listens is a line in `main.ts`, left to the integrator.
  - **GitHub workflow (`docker.yml`):** on pull requests and pushes to `main`: `npm ci`, `h5p:fetch-core`, the
    scrubbed library fetch, the bundle, poppler-utils, the AppArmor step of `ci.yml`, then the same smoke script
    without the sandbox flag, so Chromium comes from Playwright's download host and images from Docker Hub.
  - *Measured here (2026-11-05, three runs on a snapshot of `5064a49` with this step's files, 4 vCPU):*
    - *Changes:* Chromium's namespace sandbox also needs `CAP_SYS_CHROOT` in the container's bounding set. With every
      capability dropped the launch fails (`Check failed: sys_chroot("/proc/self/fdinfo/") == 0`, after the
      namespaces are made), and with `--cap-drop ALL --cap-add SYS_CHROOT`, the seccomp profile,
      `no-new-privileges` and a read-only root it prints. So the app, and only the app, adds back `SYS_CHROOT`
      (`tools/deploy-check` refuses any other added capability), the probe reports that failure as
      `no-usable-sandbox`, and Q5 gains it: OpenShift's `restricted-v2` allows neither the profile nor the
      capability.
    - *Passed* (`HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh`, 152 s with a cold builder): image build
      105 s, image 2 776 MB; `up --wait` with the one-off steps 24 s; `/healthz` `{"status":"ok"}`; 7 of 7
      migrations; 77 libraries and 77 seed audit rows from the 10 packages; the probe
      `{pdfAvailable: true, pdfSandbox: true, reason: "ok"}` as uid 10001; a 25 179-byte PDF with
      `æ ø å Æ Ø Å — Lærar, øving, årsplan.`, `LiberationSans-Bold` and `LiberationSerif` embedded as subsets,
      `Tagged: yes`, A4; Chromium 141.0.7390.37, SHA-256 of the host cache's `chrome`
      `dd794b4e31017bc184f872bb65f1d8e5a2986a896f09d559b903bd0eaf83144a` (CI's CDN copy to be compared). Free disk
      went from 16 GB to 8.2 GB at the peak and back to 16 GB; no container, volume, image tag or build cache of the
      run was left, and `moby/buildkit:v0.33.1` stays pulled for the next run.
    - *The bundle here* was built from packages repacked in the scratchpad after the two affected libraries were
      rebuilt with `env -i PATH HOME`; the older packages in `apps/server/var/h5p-real` that carry them are refused
      by the guard, as they should be.
    - *Fixed in D-078's tools (2026-11-05, the step-5 follow-ups):* `tools/h5p-libraries/libraryBuild.mjs` runs each
      library's `npm run build` with `PATH` (Node's own folder and the system folders), `HOME` (an empty folder of its
      own, made anew for each build) and `NODE_ENV=production` only, plus what npm itself sets for a script (`npm_*`,
      `INIT_CWD`, `NODE`, `COLOR`, `EDITOR`); `npm ci --ignore-scripts` keeps `PATH`, `HOME` and the proxy and CA
      variables it needs (`HTTPS_PROXY`, `NO_PROXY`, `NODE_EXTRA_CA_CERTS`, npm's `registry`, `cafile`, proxy and
      `userconfig` settings), which never reach the build; the stamp's `buildEnv` version makes every cached build
      rebuild in place (`git clean -ffdx` after `verifiedHead`, no new checkout), and `[H5P-003]` tests prove that a
      build sees no other variable. *Verified here:* the two rebuilt files now carry only npm's own variables and
      `PATH`, `HOME` and `NODE_ENV`; the other 21 builds
      came out byte for byte the same; the bundle guard accepted the new packages and refused the old ones; the local
      library storage was re-seeded from the new ones. *Residual for HVL:* every `.h5p` package, library folder or
      library storage built or seeded before this fix, on any machine or from a CI cache, carries that machine's
      environment: rebuild and re-seed it, and rotate any token it held.
    - *Follow-ups review (2026-11-05), decided before the code:* "npm's own script variables" were not all npm's own.
      npm exports every setting that is not its default as `npm_config_<name>`, also those read from the Node
      install's global `npmrc` (`<prefix>/etc/npmrc`), which an administrator may have given a proxy with its password
      (`https-proxy=http://user:password@…`). A probe here with a planted global `npmrc` found its value in the
      build's environment, so the affected libraries would have carried it. The build therefore also gets
      `npm_config_globalconfig`, naming a file in its own empty `HOME` that never exists, so no global `npmrc` is read;
      the user `npmrc` was already out of reach. The recipe becomes `buildEnv` 3, and an `[H5P-003]` test runs a build
      under a Node whose global `npmrc` holds a planted proxy password. npm's built-in `npmrc` inside its own install
      folder is still read; it is part of npm, not of the machine's settings. *Verified here:* without the setting
      that test fails on the planted password; a full fetch rebuilt the 23 builds in place in 137 s, and only the two
      affected files changed (`npm_config_globalconfig` now inside the build's `HOME`), with
      them the two packages that carry them; the bundle guard accepted these, and the local
      library storage was re-seeded from them.
    - *Skeptic review (2026-11-05), recorded with its fixes, before the final smoke runs:* three of the smoke test's
      proofs were weaker than this block says, and two static guards failed open. (1) The CA check read
      `docker history`, which shows instructions, never file contents; the smoke now searches **every file** of the
      image for the lines of the proxy CA bundle's own certificates (those that are not among the image's Node roots;
      a CA planted in a test image was found). (2) `pdfSandbox: true` only repeats the launch option; the smoke now
      also reads the kernel's view while a page renders (`deploy/smoke/sandboxProof.mjs`): every renderer must have a
      PID namespace of its own and Chromium's seccomp filter on top of the container's (measured here: 3 `NSpid`
      levels and 2 filters with the sandbox, 1 and 1 with `--no-sandbox`). (3) Nothing showed the built web app or H5P
      core served from the image; the smoke now fetches `/hjelp` (nn), one of its scripts and `/h5p/core/js/h5p.js`. A
      player page and a launch (**Compose** above) still need content and a platform, so they stay with the e2e
      suites. The guards: `tools/deploy-check` missed plural secret names (`PSEUDONYM_SECRETS` written in the compose
      file passed), a password in a URL other than `DATABASE_URL`, list-form `environment`, and `privileged`,
      `unconfined` or host namespaces on any service; the bundle guard missed this server's own key lists
      (`URL_SIGNING_KEYS`, `DATA_ENCRYPTION_KEYS`), `_KEY` and `_AUTH` names, single-quoted values and `…_URL` values
      with a password, and scanned only some text types. All of these are refused now, with tests. PRIVACY: only the
      stack turned off Prisma's usage report (`CHECKPOINT_DISABLE`); the image now sets it beside
      `NEXT_TELEMETRY_DISABLED`, so a staging run of the same image and its `prisma generate` do not report either.
- **Amendment (2026-11-05, step 6: ClamAV, `SEC-006`):** decided before the code; it settles what **ClamAV** above
  leaves open. Read in `@lumieducation/h5p-clamav-scanner` 10.0.4 and `clamscan` 2.4.0, and measured against
  `clamav/clamav:1.4@sha256:8ad6197396974726c35d017e50aaaaf4b91745726a04faec8480c203edd98052` (ClamAV 1.4.6 with
  signatures 28171 in the image), pulled through the mirror in 7 s:
  - *Found:* Lumi's `ClamAVScanner.create` merges `CLAMSCAN_*` and `CLAMDSCAN_*` over the options passed to it and
    asks clamd for its version before it returns. Neither Lumi's scanner nor `clamscan` turns every scan without a
    verdict into a refusal; the cases are in the private record (D-112's amendment of 2026-11-13). `clamscan`'s
    time-out is an idle time-out per socket, and by default it falls back to a local `clamdscan` or `clamscan` binary.
    ClamAV 1.4.6's `StreamMaxLength` is 100 MiB by default (measured; the 25 MB above is an older default); 30 MB and
    60 MB streams were scanned, and clamd refused a 110 MB stream. EICAR comes back as `Eicar-Test-Signature`.
  - *Adapter* (`apps/server/src/security/malware/`): we build `clamscan`'s client ourselves from our checked settings
    only (TCP or TLS to `CLAMAV_HOST`:`CLAMAV_PORT`, no local binary and no fallback to one, no connection test at
    start, never remove, quarantine or log files), and hand it to Lumi's `ClamAVScanner` through its constructor,
    which is private in TypeScript only (`UPSTREAM:`; `create` is not used, so the environment variables above are
    never read). Lumi's `scan` still turns the verdict into `MalwareFound`, `Clean` or `NotScanned`; a strict client
    between the two makes a missing verdict an error, so Lumi answers `NotScanned`. The scanner registered in
    `malwareScanners` (`FailClosedMalwareScanner`) refuses with our own `RejectedUploadError`:
    `upload.file.malwareFound` on a finding, `upload.file.scanUnavailable` on `NotScanned`, a thrown error or its own
    limit on the whole scan (`CLAMAV_TIMEOUT_MS`). Both are 400 with a translated message, which the H5P editor shows
    whatever the status. An empty file is clean without asking clamd. At most four scans run at once in one process,
    because a package import scans its files in parallel; the time limit counts the wait for a turn, and a turn ends
    only when `clamscan` has finished with its socket. `clamscan` 2.4.0 becomes an exact pin of its own (MIT, the
    version Lumi's `^2.4.0` resolves to) and `@types/clamscan` 2.4.1 a development one.
  - *Logs:* one `warn` line per refusal with a reason code (`malware-found` with the signature names, `unreachable`,
    `timeout`, `tls`, `connection-lost`, `size-limit`, `no-verdict`, `scanner-error`), never a file name, a path or
    text from clamd; one line at start says whether scanning is on. `clamscan` itself writes socket errors to stderr
    (`console.error`, Node's error text, no personal data; `UPSTREAM:`), and Lumi logs to its `debug` logger, which is
    silent unless `DEBUG=h5p:*` is set.
  - *Configuration:* `CLAMAV_HOST` (a host name or IP address), `CLAMAV_PORT` (3310), `CLAMAV_TIMEOUT_MS` (30 000;
    1 000 to 600 000) and `CLAMAV_TLS` (false). With no host there is no scanner: the default in development and
    tests. Production refuses to start without `CLAMAV_HOST` unless `CLAMAV_ALLOW_UNSCANNED_UPLOADS=true` says so
    (for a pilot without ClamAV, `docs/ops/clamav.md`; the start then logs a warning), and every environment refuses
    the two together, so the override can never be read as "let files through when clamd is down". Every environment
    refuses a `CLAMSCAN_*` or `CLAMDSCAN_*` variable by name, since nothing reads it. Production requires
    `CLAMAV_TLS=true` unless the host is the loopback (`localhost`, `127.0.0.0/8`, `::1`, e.g. a sidecar), because
    uploaded files would cross the network in clear text (`DATA-004`); clamd has no TLS of its own, so HVL puts a TLS
    proxy in front of it (runbook). Messages name variables, never values.
  - *Scope:* both upload paths, editor uploads (`H5PEditor.saveContentFile`) and package imports (`ContentStorer`),
    through `malwareScanners`, before a file is stored; the editor-upload route still runs the sanitisers first for
    their reasons, so an SVG is scanned after sanitising. Library files in a package are not scanned (admins only,
    D-004; the seed bundle is hash-checked). Signature updates (`freshclam`) and clamd's limits stay HVL's (runbook).
  - *Tests:* a fake clamd that speaks `INSTREAM` (EICAR found, clean, no verdict, an error reply, an answer that never
    comes, a closed port, TLS against a plain clamd), the configuration rules, and both upload paths over HTTP; one
    more test runs against a real clamd only when `CLAMAV_TEST_HOST` is set (run here with the image above and
    `freshclam` off, so `database.clamav.net` was not needed).
  - *Residual:* after a time-out, `clamscan`'s socket stays half-closed until clamd closes it (its `ReadTimeout`,
    120 s by default), so a hung clamd holds at most four connections, and uploads meanwhile are refused at the time
    limit. If clamd's host vanishes from the network instead, the kernel ends those connections only after its TCP
    retransmissions give up (about 15 minutes on Linux); uploads are refused, never let through, meanwhile.
  - *Skeptic review (2026-11-05), with its fixes:* no fail-open path was found. Both upload paths reach the scanner
    (production builds the editor only in `createH5pRuntime`; package imports use `ContentStorer`'s temporary-files
    path, which scans every referenced file before it is copied, and files the parameters do not reference are never
    stored); refusals leave no temporary file (the route's cleanup and `PackageImporter`'s `finally`). Measured with
    a TLS endpoint here: with `CLAMAV_TLS=true` an untrusted certificate and a certificate for another name are
    refused (`reason: "tls"`) and the endpoint receives no byte of the file; a trusted one is scanned. One test was
    missing: dropping the signature-name filter passed every test, so a fake clamd now answers a finding named like a
    person and a file, which must still be refused while the name stays out of the log. The `UPSTREAM:` mark for
    `clamscan`'s `console.error` (*Logs* above) is now in `clamdClient.ts`, and the runbook says that files stored
    while no scanner was configured are never scanned later, and that `DEBUG=h5p:*` makes Lumi log file paths.
- **Amendment (2026-11-05, step 6: backups, restore and the runbook, `NFR-002`):** decided before the code; it
  settles what **Backups and runbook** above leaves open. What the round-trip test measures is added at the end.
  - **Files:** `tools/ops/` (the CLI `backupCli.mjs` and its modules, with tests), the runbook
    `docs/ops/runbook.md` (lower case, as the other runbooks in `docs/ops/`; it replaces the planned `RUNBOOK.md`),
    and the deployment checklist as a section of that runbook rather than a file of its own, so the start, the
    settings and the checklist are read together. Root scripts: `ops:backup`, `ops:backup-verify`, `ops:restore`.
  - **What a backup holds:** the database as `pg_dump --format=custom` (every table, `_prisma_migrations` and the
    `analytics` views) and the objects of the content bucket (`S3_CONTENT_BUCKET`). Not the temporary bucket: its
    files are editor uploads not yet saved, with a 1-day lifecycle; after a restore nothing refers to them, and a
    30-day backup would keep them 30 times longer than the bucket does. Not the H5P library folder: the deployment's
    seed step installs the libraries again from the hash-checked bundle (the step-6 image amendment above); a
    library an administrator installed by hand needs that volume copied too (runbook).
  - **Format:** one folder `hvli-backup-<UTC yyyymmddThhmmssZ>` with `database.dump`, `objects/<sha256>` (each
    object stored once under its own hash, never under its key, so no key can name a path on restore),
    `MANIFEST.json` (format, time, the PostgreSQL major version, each table's row count, and each object's key,
    size, content type and SHA-256) and `SHA256SUMS` over every other file. It is written as a hidden
    `.hvli-backup-….partial` folder, renamed only when complete, and removed if the run fails. Folders are 0700 and
    files 0600.
  - **Exact counts:** the manifest's row counts are read from the dump itself (`pg_restore --data-only` to a
    stream, counting each table's `COPY` lines), so they describe exactly the snapshot `pg_dump` took, also while the
    server writes. Order: the database first, then the bucket, so an object added meanwhile is only an extra file;
    the restore reports `H5PContentFile` rows whose object is missing.
  - **Restore:** checks `SHA256SUMS` first (a changed, missing or extra file stops it and names the file), then
    refuses a target database that has any table or view in `public` or `analytics`, and a target bucket that holds
    any object, so it can never overwrite data; it then runs `pg_restore --no-owner --no-privileges --single-transaction
    --exit-on-error`, uploads the objects, and verifies: every table's count against the manifest, every object read
    back and hashed, and every content-file row's object present. It prints one JSON line and exits 1 on any
    difference. The grants come back with `db:roles -- grants` (D-109), as after a migration.
  - **Who runs it, with which role:** the same environment variables as the server (`DATABASE_URL`, the `S3_*`
    settings), so the CLI needs no settings of its own. A backup needs a role that can read every table, which
    `hvli_app` cannot (`_prisma_migrations`, D-109): it runs with the migration URL, or with a backup role holding
    `pg_read_all_data` if HVL's database administrator creates one (open for D-109's roles). A restore runs as
    `hvli_migrator` into a new database set up with `01-roles.sql`.
  - **SECURITY:** the password reaches `pg_dump`, `pg_restore` and `psql` only as `PGPASSWORD` in their own
    environment, which holds nothing else of the caller's, never in arguments, output or the manifest; a database or
    S3 endpoint not on the loopback needs TLS that checks the server (`sslmode=verify-full` or `verify-ca`, an
    `https` endpoint), as in production (`DATA-004`, D-109); `AWS_ENDPOINT_URL_S3` and `AWS_ENDPOINT_URL` are refused
    and the SDK's configured endpoints ignored, as in the server's client; the client tools and both servers must
    share one PostgreSQL major version (16), which the tool checks, because a newer `pg_dump`'s output can fail on an
    older server. Messages name a variable or a file, never a value.
  - **Retention:** after a successful backup, `--keep-days` (default 30, `NFR-002`) removes older complete backups
    in the same folder, recognised by their exact name, and nothing else.
  - **HVL's part (runbook):** the daily schedule, an encrypted copy outside the server (in the EEA, `DATA-004`), the
    restore drill each semester with its log, and the managed database's own backups where HVL uses one. A backup
    holds pseudonymised learner rows; while a year's pseudonym secret exists, that year's backups can still be linked
    to people (docs/ops/yearly-purge.md, step 4).
  - **Tests:** `tools/ops/test/` titled `[NFR-002]`: the round trip on the local services (a database migrated
    with the real migrations, seeded rows and objects, back up, wipe, restore, compare every table's count and an
    object's SHA-256), a tampered file refused, a non-empty target refused, and the connection and retention rules
    as unit tests. In CI it needs `pg_dump` and `pg_restore` 16 on the runner.
  - **What the round trip measures (2026-11-05, built):** `tools/ops/test/backupRoundTrip.test.mjs` migrates a
    database of its own with the real migrations (23 tables with `_prisma_migrations`), seeds six of them (250
    `XapiStatement` rows, 40 `H5PUserData` rows, content-file rows naming two objects, one of 300 KiB and one with
    æ, ø and å in its key), backs up through the CLI, drops and re-creates the database and the bucket, restores, and
    finds every table's count equal and the image's SHA-256 unchanged; a dump with one byte changed is refused by
    `verify` and `restore` alike ("database.dump has changed") and nothing is written; a second restore into the
    filled database is refused; and no run printed the password, a URL or an object key, also when the server refused
    a wrong password. Two mutations (the upload skipped; each `COPY` line counted twice) each fail the round trip.
    The whole drill of the runbook ran once by hand on role-managed databases: a source deployed as the migrate step
    does (`01-roles.sql`, `views-down`, `migrate deploy`, `grants`), backed up with the migration role's
    `sslmode=require&sslaccept=strict` URL (read as libpq's `verify-full`), restored as `hvli_migrator` into a new
    database set up with `01-roles.sql` and a new bucket (`"ok":true`, 23 tables, 0 differing), then `grants`:
    `hvli_migrator` owns every table and the view, `hvli_app` reads the rows, `hvli_analytics` reads its view.
    Added while building: a missing bucket is a named error (`S3_CONTENT_BUCKET names does not exist`), as is a
    missing PostgreSQL tool. The runbook is `docs/ops/runbook.md`, its section 9 the deployment checklist.
  - *Skeptic review (2026-11-05), with its fixes:* no row or object was lost, and no secret reached a dump, a
    manifest or the output; the round trip passes again. Found and fixed: (1) the restore's own checks were untested
    in the direction a drill depends on: with the table, object and content-file comparisons forced to 0 and the
    empty-bucket check removed, every test still passed. `tools/ops/test/backupRestoreChecks.test.mjs` now restores a
    copy whose manifest (its checksums made again) expects one more user, a larger object and no second object, and
    must report `tablesDiffering`, `objectsDiffering` and `contentFilesMissing` of 1 each, `"ok":false` and exit 1;
    and it refuses a bucket holding an object while the database is empty, writing no row. Each of the four
    mutations now fails a test. (2) A run stopped by SIGTERM, SIGKILL or a reboot left its hidden
    `.hvli-backup-<time>.partial` folder, with learner rows, for ever; a backup now also removes such a folder once
    it is a day old (`stalePartials`, counted in `removedExpired`), tested alone and through the CLI. (3) The runbook
    gave `db:roles`, `privacy:purge` and `privacy:dsr` as root scripts; they are the server's (`npm run db:roles` at
    the root fails with "Missing script"), so those steps now say "from `apps/server`". (4) The runbook's
    `DATA_ENCRYPTION_KEYS` rotation removed the old key 12 hours after step 2 (D-056, written before the grade jobs),
    but `GradeSyncJob.ltiSubEncrypted` keeps the key of the job's last result write until 30 days after the job
    stops (D-104), and a job whose key is gone fails as `subject-unreadable`; the runbook now says at least 31 days.
    D-056 and `apps/server/.env.example` still say 12 hours (for their owners). (5) The runbook's Redis row says what
    is lost with Redis (the sessions; the NRPS counts until the next launches). Residual: a content file deleted
    between the dump and the bucket copy is not in that backup, and the restore reports it as
    `contentFilesMissing` (runbook section 6, step 3).
- **Amendment (2026-11-05, step 6 integration):** decided before the integration's code; it settles what the five
  step-6 amendments above left to the integrator.
  - **Runtime (ends the image amendment's narrowing):** `tsx` 4.23.15 moves from the repository root's development
    dependencies to `apps/server`'s dependencies, as **Runtime** decides, so `npm ci --omit=dev` keeps it (Evaluator
    Guide limitation 13). The image's copy of `tsx`'s closure becomes a no-op and stays as a guard; the build still
    fails if `tsx` is missing.
  - **Start-up probe:** `startServer` (`apps/server/src/server/main.ts`) runs the PDF availability probe once after it
    listens, and its `stop()` waits for the probe before closing the clients, so no probe browser outlives a server,
    also where a test starts and stops one at once. The smoke test now requires that line with the sandbox
    (`"pdfAvailable":true,"pdfSandbox":true,"reason":"ok"`) instead of noting that it is missing.
  - **ClamAV in the app stack:** `deploy/compose.app.yml` gains `clamav`
    (`clamav/clamav:1.4@sha256:8ad6197396974726c35d017e50aaaaf4b91745726a04faec8480c203edd98052`, the ClamAV 1.4.6
    the ClamAV amendment measured), not published, with `freshclam` off (`CLAMAV_NO_FRESHCLAMD`): the stack is local,
    and the smoke needs only the image's own signatures; HVL runs its own clamd with signature updates
    (`docs/ops/clamav.md`). Every service built from the app image gets `CLAMAV_HOST=clamav` and `CLAMAV_PORT=3310`,
    and the app waits until clamd is healthy (the image's own `clamdcheck.sh`, checked every 5 s), so the stack scans
    as production does, without TLS, which only production requires off the loopback.
  - **The smoke proves an upload in the image (`SEC-006`, `SEC-004`):** `deploy/smoke/uploadProof.mjs` runs in the
    app container with the app's environment, builds the engine with `createH5pRuntime` as the server does, and
    uploads through the editor's own upload method (`saveContentFile`, which the AJAX route calls): the stack's clamd
    must refuse the EICAR test file as `upload.file.malwareFound`, with the scanner's `malware-found` log line, and a
    clean PNG must be stored after its scan. It saves a draft MultiChoice with that image as a fresh staff account
    with no person behind it, renders the player, and prints the player's file URL. On the host the smoke fetches
    that URL from the running app with the files host in `Host` (`files.localhost:<port>`): 200, the PNG's bytes,
    `Content-Security-Policy` with `sandbox`, `nosniff`, no `Set-Cookie`; the same path on the app's host answers
    404. The upload does not go through the HTTP route, because the stack has no Feide or LTI platform to log in
    with; the route is covered by `apps/server/test/http/malwareScan.int.test.ts` (fake clamd) and, in CI, by the
    real-clamd tests below. The grant in the URL is never printed. As a safety net, Lumi's own `upload-malware-found`
    answers with the scanner's translated message (`h5pErrorResponse.ts`), although our scanner refuses first;
    `upload.file.scanUnavailable` stays 400, since a 503 is a change for the owner of the HTTP errors.
  - **CI:** `ci.yml` gains a `clamav` service (the same digest, `freshclam` off) and `CLAMAV_TEST_HOST` and
    `CLAMAV_TEST_PORT`, so the real-clamd `[SEC-006]` tests (`realClamd.test.ts`) run on every push rather than only
    by hand; and the step `npm run a11y:report -- --check`, which D-079's amendment of 2026-11-05 makes part of the
    gate. Its cache comment names the build recipe (`buildEnv`, the image amendment's follow-ups).
  - **Key rotation:** the old `DATA_ENCRYPTION_KEYS` key now stays at least 31 days (D-056's amendment of today).
- **Amendment (2026-11-05, S6 step 7: hardening after step 6's security review):** decided before the changes; it
  settles the findings the review left open (PROGRESS, step 6, «Still open»).
  - **clamd's alerts are required (`SEC-006`).** clamd answers `OK` for a file it did not scan in full unless it is
    told otherwise. Measured with the ClamAV 1.4.6 image above, its signatures and nothing else changed: with the
    image's defaults every one of these was `OK`: a ZIP and a PDF that need a password to open, an office file of
    10 050 entries (over `MaxFiles`, 10 000; 75 s of clamd's time), one of ZIPs nested 20 deep (over `MaxRecursion`,
    17), one that unpacks to 450 MiB (over `MaxScanSize`, 400 MiB) and, with `MaxScanTime` set to 5 s, one of 9 000
    entries cut off after 5 s. With `AlertExceedsMax yes` and `AlertEncrypted yes` they were answered
    `Heuristics.Encrypted.Zip`, `Heuristics.Encrypted.PDF` and `Heuristics.Limits.Exceeded.MaxFiles`, `.MaxRecursion`,
    `.MaxScanSize` and `.MaxScanTime` (so `AlertExceedsMax` covers more limits than `clamd.conf`'s comment names), also
    with `HeuristicAlerts no`; the EICAR file, a clean text, a plain PDF, a PDF with only an owner password (it opens
    without one) and 60 MiB of random bytes were answered as before. Both settings become required wherever HVL runs
    clamd for this service (`AlertEncryptedArchive yes` with `AlertEncryptedDoc yes` may stand for
    `AlertEncrypted yes`), and `MaxScanTime` should be no higher than `CLAMAV_TIMEOUT_MS`, so that a scan the server has
    given up on also ends in clamd. The server cannot ask clamd for its settings, so this is a deployment checklist
    item ([runbook](ops/runbook.md) §9, [clamav.md](ops/clamav.md)). The stacks that start a clamd set both through the
    official image's `CLAMD_CONF_<option>` variables, which its entrypoint writes into `clamd.conf` (read in its
    `/init`; measured above): `deploy/compose.app.yml`'s `clamav` (the Docker smoke) and `ci.yml`'s `clamav` service.
  - **Accepted:** such files are refused as malware. The author sees `upload.file.malwareFound` (a password-protected
    PDF or an office file too large or too deeply nested to check), and the log line's `signatures` names the
    heuristic, so support can tell the cases apart. This includes a very long, ordinary PDF: `MaxFiles` also counts a
    PDF's streams, so a plain 4 MB PDF of 12 000 pages (one content stream each) was refused as
    `Heuristics.Limits.Exceeded.MaxFiles`, while 5 000 pages and the ordinary PDFs tried passed (measured by the
    step's review). Not chosen: mapping `Heuristics.*` names to a message of their own; the scanner wrapper treats
    every finding alike, and a heuristic name is clamd's to choose.
  - **Not closed by these settings:** the two settings do not make clamd see everything. What the measuring found
    beyond them is a security finding and went to the owner outside the repository (D-112's rule for security
    reports), with a proposed check of our own in the upload path.
  - **The root `docker-compose.yml` publishes on the loopback only.** It published PostgreSQL (with a fixed password),
    Redis (with none) and the S3 emulator on every interface, and runbook §8 runs those services on a production-like
    node for the full load test. Each port is now `127.0.0.1:<port>:<port>`. The development and test settings name
    `localhost` (`.env.example`, `ci.yml`, `.devcontainer/createS3Buckets.mjs`), and in the dev container
    docker-in-docker's daemon runs inside the container, so its loopback is the container's own. Node's clients try
    `127.0.0.1` when `localhost` also resolves to `::1` (Node 24's `autoSelectFamily`). Measured with a copy of the
    file on other ports: `pg`, `ioredis`, the S3 client and `.devcontainer/createS3Buckets.mjs` connect through
    `localhost`, a lookup that answers `::1` first ends on `127.0.0.1`, and the host's other address is refused.
    Every user and process on the host can still connect, so runbook §8 warns against running the file on a node that
    holds real data or serves users, and the deployment checklist (§9) says so. Not chosen: a variable for the bind
    address, which invites `0.0.0.0`; a developer who needs the services from another machine uses an SSH tunnel.
  - **A name the storage refuses is "not found" on the cookie route.** `/h5p/content/:id/*file` passed a NUL byte in
    the file name to PostgreSQL, which refused the query, so a signed-in person could cause a 500 and an error-level
    log line at will. `PrismaContentStorage`'s `requireFile` and `fileExists` now treat a name that
    `assertSafeObjectName` refuses as missing, before the database (`storableFileName.ts`, a predicate that
    `signedFileRoutes.ts`' own copy of the check can share later): no stored file can have such a name, because the
    store refuses it when it writes. Tests: `[SEC-004]` in `contentFiles.int.test.ts` (500 before the fix),
    `[H5P-004]` in `contentStorage.int.test.ts` and `storableFileName.test.ts`. Narrowing or retiring the cookie
    route itself stays open.
  - **`frame-ancestors 'none'` in the user-file policy.** `USER_FILE_CSP` becomes
    `sandbox; default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'`, so no page, ours or another
    site's, can frame a user file (`frame-ancestors` does not fall back to `default-src`). Nothing frames one: the
    player shows images with `<img>`, video and audio with `<video>` and `<audio>`, captions with `<track>`, and
    documents are downloads; the editor's image editor draws an `<img>` into a canvas; the web app frames only the
    player and editor pages. Of the 120 libraries D-078 fetches, only `H5P.IFrameEmbed` frames a content file (Column
    offers it); it is in none of the ten seed packages, so the editor does not offer it, and the HTML it would frame
    is refused by the allowlist (`SEC-002`). Should an administrator install it, its frames of content files are
    refused, as intended. A stricter superset of D-045's policy, so not a deviation from `SEC-004`.
  - **Smaller items:** `persist-credentials: false` on the checkout steps of `ci.yml` and `docker.yml`, since no
    later step pushes or fetches with the job's token (`git diff` reads only the work tree); runbook §6 keeps the
    local backup folder on an encrypted volume and restores from the authenticated off-server copy; `clamav.md` says
    that `clamscan` 2.4.0 sends no server name (SNI), so the TLS proxy must present the certificate for
    `CLAMAV_HOST` without one (D-112's amendment of today measured it). `upload.file.scanUnavailable` stays 400: a
    503 changes the shared error mapping (`h5pErrorResponse.ts`), which is not the upload route's.
- **Amendment (2026-11-06, the old library builds closed out):** checked by AI agents with counts only, never
  values. No build made before `buildEnv` 3 was ever committed, pushed in an image, uploaded as a CI artefact or
  sent. The last two old packages, in the agent's scratch folder, were deleted, and the bundle's own check found
  secret-named variables in none of the 260 affected files and packages left on the machine, apart from two
  deliberate canary reproductions. In the old builds, the variables named like GitHub, AWS and gcloud credentials
  held the cloud session's proxy placeholders, not credentials. Only codespaces created from
  `ccr-07f63266-6cere5` between 2026-10-30 17:02 and 2026-11-05 08:39 UTC could have built with the old recipe and
  their own real environment; the owner deleted those codespaces and had no Codespaces secrets. Two corrections to
  the residual above:
  - **Re-seeding does not replace an old build.** Lumi installs a library that is already there only when its patch
    version is higher (`LibraryManager.js`, `installFromDirectory`), so a library storage seeded before the fix
    needs the affected library folder (`npm run libraries:check` names it), or the whole library volume, deleted
    before it is seeded again. Library files may be cached publicly for a long time (`staticRoutes.ts`), so caches in
    front of a server that held an old build are purged too.
  - **Two ways in skip the bundle's secret scan.** `npm run seed:libraries` checks hashes only, and with no folder it
    seeds H5P Group's own Hub packages from `docs/reference/h5p-core-1.28-seed-packages/` (`seedCli.ts`); an admin's
    package import (`HvlH5PEditor.uploadPackage`) can install or patch libraries. Either could bring in a build
    made elsewhere, which we have not been able to check. The scan also misses some forms (a proxy URL with a
    password, lower-case names, unquoted values). Until the scan covers both ways in, production libraries come
    only from a bundle built in CI, and admins import no package that carries libraries.

- **Amendment (2026-11-06, follow-up: the build-secret scan on every way in, decided before the code):** it closes
  the two ways in and the blind spots that the amendment above names. Probed with names and counts only, never values.
  - **One set of rules, in the server, loaded by the bundle tool too.** The rules live in
    `apps/server/src/h5p/libraries/libraryBuildSecrets.ts`: pure functions over a file's text, with no import at all
    and only erasable TypeScript, so `tools/h5p-bundle/contentTypeBundle.mjs` imports the file by its relative path
    and Node 24 strips its types itself (Node 24.22.1 here prints no warning), while the server and its tests load it
    through `tsx` and Vitest. Each host keeps its own file reader: the bundle tool its yauzl loop over every text
    entry; the server `packageSecretScan.ts` (zip entries of library folders, through `zipEntryGuard`'s reader) and
    `installedLibraryScan.ts` (the files of an installed library folder). The image build's `inputs` stage then needs
    the one file next to the tool: `COPY apps/server/src/h5p/libraries/libraryBuildSecrets.ts
    apps/server/src/h5p/libraries/` (`Dockerfile.dockerignore` already lets `apps/server/src` through; the `deps`
    stage's `apps/server/package.json` makes it a module). Not chosen: a workspace package (a `package.json` in the
    `deps` stage, the lockfile, an exports map and two Dockerfile stages for about 180 lines); the rules in
    `tools/h5p-bundle` imported by the server (the runtime image and its `.dockerignore` leave `tools/` out, so the
    seed step in the image would break, and production code would depend on a tool folder); two copies with a parity
    test (they drift, and the test only finds it afterwards). A test keeps the file free of imports and runs
    `bundleCli.mjs` under plain Node, so a change that only Vitest or `tsx` could load fails in CI, not in the image
    build; another (`tools/h5p-bundle/test/imageInputsStage.test.mjs`) reads the `inputs` stage and fails until it
    copies every script its `RUN` line starts and every file they import by a relative path, this rules file too.
  - **What the rules find (`SECURITY:`; a finding names a variable or the kind of value, never the value):**
    (1) a secret-like name with a literal value. Upper-case names (environment style) match a secret word anywhere in
    the name, also joined to another word, as the old guard matched (`TOKEN`, `SECRET`, `PASSWORD`, `PASSWD`,
    `PASSPHRASE`, `CREDENTIAL`, `APIKEY`, `PRIVATEKEY`, `ACCESSKEY`: `PGPASSWORD`, `GITHUBTOKEN`, `CLIENTSECRET`),
    the whole words `JWT`, `BEARER` and `WEBHOOK`, and `KEY` or `KEYS` after `API`, `ACCESS`, `PRIVATE`, `SECRET`,
    `SIGNING`, `ENCRYPTION`, `MASTER` or `CLIENT`; and at the end after a prefix (`_AUTH`, `_PASS`, `_PAT`,
    `_COOKIE`, `_DSN`, and a weak `_KEY` or `_KEYS`), with a string, a template literal without `${…}` or a number;
    a weak ending only with a string, so `ENTER_KEY:13` stays a key code, and a bare `COOKIE` stays jQuery UI's date
    format. Lower-case and mixed-case names (`GhToken`, `gh_token`, `npm_config__authtoken`,
    `"npm_config_//registry.npmjs.org/:_authToken"`) match by their last word only, need a word before it, and only with a string or template: a single word such as `token` or
    `password:"Passord"` is ordinary code or an interface text. The value after a name is looked at, never consumed:
    a text that ends in `word:` (`"Score:"`, `"env:"`) right before an object would otherwise be read as a name whose
    value runs to the next quote and swallow the name after it. (2) A value that is a URL with a password
    (`https_proxy:"http://user:pw@proxy:3128"`; after the first `:` the password may hold more, as RFC 3986 allows,
    but never `/`, so a port is not one) under any name, or by its kind where it has none. (3) A value shaped
    like a well-known credential, under any name or none: GitHub, GitLab, npm, Slack and AWS access-key tokens,
    Google API keys, JSON Web Tokens and PEM private keys. (4) In an environment dump, every key that our minimal
    build environment (`buildEnv` 3) does not produce. Each rule also runs on the text with its escaped quotes undone,
    so JSON inside a string is scanned.
  - **The environment-dump allowlist.** A dump is a flat object literal whose values are all literals and which has a
    key starting with `npm_`, or both `PATH` and `HOME`. Allowed in it are exactly the 28 keys that `buildEnv` 3's
    build produces with npm 11 (Node 24.22.1), counted in `apps/server/var/h5p-real/packages` and
    `apps/server/var/h5p/libraries`: `COLOR`, `EDITOR`, `HOME`, `INIT_CWD`, `NODE`, `NODE_ENV`, `PATH`, `PWD`,
    `npm_command`, `npm_execpath`, `npm_lifecycle_event`, `npm_lifecycle_script`, `npm_node_execpath`,
    `npm_package_json`, `npm_package_name`, `npm_package_version` and twelve `npm_config_*` keys (`allow_scripts`,
    `cache`, `global_prefix`, `globalconfig`, `init_module`, `local_prefix`, `node_gyp`, `noproxy`, `npm_version`,
    `prefix`, `user_agent`, `userconfig`). Named exactly rather than as `npm_config_*`, since npm exports every
    setting under that prefix, a proxy with its password and a registry token too. Allowed keys still go through
    rules (2) and (3). `SECURITY:` the search for dumps is bounded: each `{` is parsed once, at most the 64 before a
    marker (`npm_*:`, `PATH:`, `HOME:`) are tried, and a pair parsed or a `{` tried costs one unit of a budget of a
    quarter of the text's length (plus 4096); a text that uses it up is a finding, `(too complex to scan)`, never
    skipped. The real packages use at most 0.3 % of it, and crafted texts of 1 MB take under 0.4 s (before, an
    object that never closed took time that grew with the square of its length: 72 KB took 5 s). The fixture test above that left `npm_package_name:"x"` alone keeps that key allowed, but its
    `token` and `password` keys are now findings, because they sit in a dump.
  - **Where it runs.** The bundle tool (`build`, `verify`) scans every text entry of a package, as before. The
    server scans the library folders of a package (every folder but `content/`) and leaves `content/` alone: content
    is the author's data and is never installed as code, and a programming course may well show `API_KEY: "…"`.
    `npm run seed:libraries` scans every package after the hash and archive checks and before the first install, so
    a finding installs nothing; the error names the package, the library folder, the file and the variables, and the
    command exits 1. After seeding it scans the installed library folder (`H5P_LIBRARY_DIR`) and fails, naming each
    library folder to delete, since Lumi keeps an installed library of the same patch version;
    `npm run libraries:check [-- <folder>]` runs that scan alone, without the database or Redis (a relative folder is
    read from `apps/server`, as `seed:libraries` reads its folder, wherever the command is typed). An administrator's
    package import (`HvlH5PEditor.uploadPackage`, only on the path that may install) scans before the audit rows and
    Lumi's install, and refuses with 400 and `upload.package.librarySecrets` (nn, nb, en), naming the library
    folders; the error carries its own message key, so `h5pErrorResponse.ts` maps it without a change. An author's
    import is not scanned: Lumi never installs an author's libraries, and `SEC-003` already refuses any that differ
    from the installed ones.
  - **Consequences.** The ten real packages and this machine's seeded library folder pass; the scan of the ten
    packages (22 MB zipped) takes a few seconds, and of the largest (CoursePresentation, 12.5 MB of text) about
    1.5 s, which an import of it adds. An npm that exports a new key, or an H5P Group package whose build dumped
    its environment, is refused with that key's name, and a text the dump search cannot finish within its budget as
    `(too complex to scan)`: fail closed, and the allowlist grows only after someone has
    checked the key carries nothing secret. A storage seeded before `buildEnv` 3 fails the seed step (the image's and
    `.devcontainer/setup.sh`'s too) until the library folder the check names, or the whole library volume, is
    deleted (runbook §2). The scan is a guard, not a licence: production libraries still come only from a bundle
    built in CI, and an administrator imports a package with libraries only to install a reviewed library.
- **Amendment (2026-11-06, follow-up: a clamd settings probe, decided before the code):** the review of today found
  that `AlertExceedsMax` and `AlertEncrypted`, required since step 7, are only a checklist item: a clamd without
  them answers "OK" after a partial scan, and the wrapper stores the file as clean. Measured today with the ClamAV
  1.4.6 image above, a strict clamd (both settings, as in `ci.yml`) and a lax one (neither, as a misconfigured HVL
  clamd would be): a ZIP with a password is `Heuristics.Encrypted.Zip` from the strict clamd and "OK" from the lax
  one; nested ZIPs are `Heuristics.Limits.Exceeded.MaxRecursion` and "OK"; a plain stream is "OK" from both. The
  server now proves the settings itself (`SEC-006`).
  - **What is sent.** Three streams, built in code (`clamdProbeStreams.ts`, `clamdProbeZip.ts`; no binary fixture):
    a ZIP whose one entry needs a password (ZIP's traditional encryption, as `zip -P` writes it; `unzip` opens it
    with the password, measured) for `AlertEncryptedArchive`; a one-page PDF with the standard security handler and
    keys the empty password does not open for `AlertEncryptedDoc`; and ZIPs nested 64 deep for `AlertExceedsMax`.
    A setting is proven only when its stream is answered `FOUND` with exactly its heuristic
    (`Heuristics.Encrypted.Zip`, `Heuristics.Encrypted.PDF`, `Heuristics.Limits.Exceeded.MaxRecursion`); "OK",
    another name or no verdict proves nothing. The PDF is a third stream because `AlertEncryptedArchive yes`
    alone (half of the pair `clamav.md` accepts in place of `AlertEncrypted yes`) passes the ZIP and answers "OK"
    for the PDF (measured, with `AlertEncryptedDoc no`). `AlertExceedsMax` is one switch for every limit (step 7
    measured `MaxFiles`, `MaxScanSize`, `MaxScanTime` and `MaxRecursion`), so `MaxRecursion`, the cheapest to reach
    (7.5 KB), proves it.
  - **A fresh nonce in every stream.** clamd answers a file it has already scanned clean from its cache, so a probe
    made of fixed bytes could be answered without being scanned (measured; the sequence is in the private record,
    D-112's amendment of 2026-11-13). So 16 random bytes, drawn for each probe run, go inside every stream: clamd has
    never seen any layer. The bytes are otherwise fixed, and the test pins each stream's SHA-256 for a nonce of zeros.
    The same cache also spoiled our first measurements of where the limit lies; with fresh streams, ZIPs nested 15
    deep are "OK" and 16 deep are reported at clamd's default `MaxRecursion 17`; with `MaxRecursion 31`, 29 and 30.
    The 64-deep probe therefore proves `AlertExceedsMax` while `MaxRecursion` is at most 65 (measured with 65 and
    66); `clamav.md` asks HVL to keep the default.
  - **When it runs.** Before the first scan of a server process, not at its start: `seed:libraries` and the other
    commands build the same H5P runtime, and the scanner contacts nobody at start (a clamd that is down then refuses
    uploads instead of stopping the server). Then again before a scan when the last result is 60 s old, and at once
    after a file's scan ended without a verdict (time-out, lost or refused connection, TLS, an error answer), since
    clamd may have restarted with other settings; a configuration change needs a clamd restart. A refusal before the
    file was sent does not make the probe forget: the probe's streams start first and have the same limit, so a scan
    that waits for a probe gets the probe's own reason. Concurrent scans wait for one probe; its three streams go
    through the same clamscan client (`scanStream`, which `isInfected` calls for a file over TCP, so the same
    connection, TLS and verdict parsing), each takes one of the four turns and has the `CLAMAV_TIMEOUT_MS` limit,
    and an upload's own time limit includes the wait. Not chosen: probing
    with every file (three more scans per file; a package import scans hundreds at once), only at start (the
    settings change with a restart), or a timer (it would scan while nobody uploads, and keep the process alive).
  - **Result and caching.** Proven, or not proven (a verdict that was not the heuristic): either is kept for 60 s,
    so a lax clamd costs three small scans a minute while uploads come, and a corrected clamd is used within a
    minute without restarting the server. The 60 s are measured on a monotonic clock (`performance.now()`), so a
    wall clock set back (an NTP step, a resumed VM) cannot keep a proof longer. No verdict for a probe stream is not
    kept: that upload is refused with the probe's reason (`unreachable`, `timeout`, `tls`, ...), as today, and the
    next upload probes again.
  - **Fail closed, and what operators see.** While not proven, every upload is refused with
    `upload.file.scanUnavailable` (400), the message for a scan without a verdict; no new locale key. Each refusal
    logs the usual `warn` line with `reason: "clamd-settings"`, a new reason code. When the result changes to "not
    proven" (or the unproven settings change), one `error` line:
    `{"reason":"clamd-settings","unproven":[{"setting":"AlertExceedsMax","answer":"OK"}]}` with the message
    `uploads are refused: clamd answers OK for files it cannot scan in full; set AlertEncrypted yes and
    AlertExceedsMax yes in clamd.conf and keep MaxRecursion at its default (docs/ops/clamav.md)`. When it changes to
    proven, one `info` line, `{"clamdSettings":"proven"}`. `answer` is "OK", a name shaped like a signature, or
    "other"; no file name, path or text from clamd is logged. A probe's `FOUND` never reaches `malware-found`: the
    probe reads the verdict itself and never goes through Lumi's scanner. clamd itself, however, logs each probe
    stream as a finding (three `FOUND` lines from the server's address within a second or two) and runs any
    `VirusEvent` for each (measured); `clamav.md` tells operators how to recognise them and to alert on the server's
    `malware-found` lines instead.
  - **Deploy time.** `deploy:check` reads files only, so it does not fit; the Docker smoke already fails when its
    clamd lacks the settings (the EICAR upload is then refused as `scanUnavailable`, not `malwareFound`). New:
    `src/security/malware/clamdCheckCli.ts`, which reads only `CLAMAV_*` and `LOG_LEVEL`, runs the same probe once,
    prints one JSON line (`clamdCheck`, `proven`, `reason`) and exits 0 only when proven. Its log lines and that
    summary go through one synchronous stdout destination, so the summary is always last (pino's default destination
    writes asynchronously, and its `flush()` does not wait for a write in flight: under load the summary came
    first). HVL runs it at deployment and after changing clamd (runbook §9). It needs a package script
    (`clamd:check`) and the runbook line, which the integrator adds.
  - **Tests.** The fake clamd (`test/support/fakeClamd.ts` with `fakeClamdHeuristics.ts`) answers the probe
    streams as clamd does, from their structure (an encrypted ZIP entry, a PDF with `/Encrypt`, ZIPs nested past
    15), strict by default and lax on request. The real-clamd tests
    run the probe against `CLAMAV_TEST_HOST`/`CLAMAV_TEST_PORT` (strict, proven) and, when `CLAMAV_TEST_LAX_PORT`
    names a clamd without the alerts on the same host, show that it is detected and the upload refused. `ci.yml`
    gains a second ClamAV service, the same image digest without the two settings, on port 3311, and
    `ciWorkflow.test.mjs` checks both services and the three `CLAMAV_TEST_*` variables, so CI cannot skip these
    tests silently. Further tests pin what review found unguarded: each probe run sends new bytes, a probe in flight
    is not joined after `forget`, the minute is monotonic, probe streams wait for one of the four turns, an upload's
    limit includes the probe, a probe answer without a verdict is `no-verdict` (not kept), and a file's own scan
    failure is the reason logged.
  - **Not proven by the probe** (stays on HVL's checklist, `clamav.md`): `StreamMaxLength`, `MaxFileSize` and
    `MaxScanSize` of at least 50M, `MaxScanTime`, `MaxFiles`, fresh signatures; that every clamd behind one
    `CLAMAV_HOST` (a load balancer) is set up alike, since each probe stream reaches whichever answers; and a clamd
    reconfigured and restarted between two probes is trusted for up to 60 s unless an upload failed meanwhile.

- **Amendment (2026-11-25, D-143):** waiting scans get the free turns person by person: a free turn goes to the
  author who has waited longest since their last turn (`security/malware/ScanTurns.ts`, `scanOwner.ts`). Four scans
  at once and the time limit that includes the wait stay as they are.

- **Amendment (2026-11-26, D-144):** three settings of the image and the stack. The runtime stage sets
  `TSX_DISABLE_CACHE=1`, so tsx keeps no translated code in `/tmp`. The seccomp profile is
  `deploy/seccomp/chromium-sandbox.seccomp`: Docker's default profile (Engine 29.9.2) with one rule added for
  Chromium's user namespaces, in place of Playwright's file, which is an older Docker default. The app's health
  check has a time limit of 3 seconds, an interval of 5 seconds, 3 retries and a start period of 120 seconds.

- **Amendment (2026-11-26, D-145):** the `deps` stage copies `.npmrc` with the lock file, so the image's `npm ci`
  stops at an install script that `allowScripts` does not name (`strict-allow-scripts=true`);
  `tools/deploy-check` requires the copy. The workflows name their actions by commit and the gate's service
  images by the digests of `deploy/compose.app.yml`.

### D-111 · An HVL language overlay in a library-storage wrapper; `H5P-010`'s guidance through it
- **Context:** S5's probe P1 found that many `nn` and `nb` defaults of the real libraries are English (MultiChoice,
  QuestionSet, InteractiveBook and BranchingScenario buttons and messages). Patterns set their own texts (D-084), but
  activities made in the editor stay English. PROGRESS suggested Lumi's `alterLibraryLanguageFile` hook; in 10.0.4,
  once that hook is set, `LibraryManager.getLanguageWithoutFallback` returns only `{ semantics }` for every library's
  language file, so the editor libraries lose their `libraryStrings`, the editor's own texts. `H5P-010` replaces the
  video upload field's description with `alterLibrarySemantics`, but the `language/nn.json` and `nb.json` of
  H5P.InteractiveVideo and H5P.Video override a description in the semantics, so that change alone never reaches a
  Norwegian author. D-046 already wraps the library storage for the nn → nb → en fallback.
- **Decision:** a design that step 7 builds.
  - **Mechanism:** a library-storage wrapper after D-046's. For `language/nn.json` and `language/nb.json` of a listed
    library version (major.minor), it sets the `default` (and, for `H5P-010`, the `description`) of each field an
    overlay entry names by its semantics path, on a copy, never on the cached object (D-046). Each entry also states
    the English text it translates; when a library update changes that text, the entry is skipped and
    `content:check` reports it, so a changed field never gets a stale translation.
  - **Scope:** learner-facing defaults in `nn` and `nb` for the ten types and the sub-content they usually hold (about
    60 texts per language). Editor labels and the editor's `libraryStrings` are outside S6.
  - **Texts:** in `content/`, under D-082's pipeline (loaded and checked at start-up and by `npm run content:check`),
    so that ALU and HVL's language advisers edit them without code. They are drafts until reviewed (Q2, Q17).
  - **`H5P-010`:** `alterLibrarySemantics` (composed with the DragQuestion filter) sets the English guidance, and the
    overlay the `nn` and `nb` guidance. HVL's Panopto host name and the guidance texts are for HVL and ALU to confirm
    (open, with Q17's review).
- **Alternatives considered:** (a) Lumi's `alterLibraryLanguageFile`: it breaks the editor's texts. (b) Editing the
  libraries' language files: that changes files fetched and pinned by hash (D-078). (c) Only upstream translations:
  right in the long run (D-112), but slow, and the pilot needs Norwegian now.
- **Consequences:** An extension of `H5P-008`, as D-046 was; spec 01 gets amendment notes on `H5P-008` and
  `H5P-010`, and PROGRESS's mention of the hook is corrected. Only new activities and fields left at their defaults
  change; existing activities keep the English they stored, and pattern texts still win. A few English texts come
  from library code, not language files (H5P.Video's "Video source is missing.", ImageHotspots' "Missing required
  background image"); D-086's missing-media check reports the empty slot to the author before publishing (an error
  that can be acknowledged, so it warns rather than blocks). Tests that pin English on purpose (probe P1's
  `ENGLISH_IN_NYNORSK`) change where the overlay reaches them.
- **Amendment (2026-11-05, S6 step 7: the overlay as built):**
  - **Files (`content/h5p-tekstar/`, with a README for ALU):** `library-texts.nn.yaml` and `library-texts.nb.yaml`,
    one per language because Nynorsk and Bokmål may have different reviewers; English needs none, since the
    libraries' own texts are English. Each names library versions (`H5P.Name major.minor`) and, per version,
    `defaults` and `labels` by semantics path, and `libraryStrings` by key; every entry gives `en`, the library's
    English text it translates, and the text in its own language (`nn` or `nb`). A path is the semantics field names
    joined by `.`, with `[]` after a list's name for its item (the list item field's own name is left out), so it is
    the path probe P1 reports. `video-guidance.yaml` holds `H5P-010`'s guidance once, in `nn`, `nb` and `en`, and
    the video fields it goes under. Every file has `status: draft` until HVL's language advisers and ALU review it
    (Q2, Q17). The texts are plain: `<` and `>` are refused, because the editor writes labels, descriptions and
    library strings into its page as HTML.
  - **Scope, widened:** besides the learner-facing defaults, an entry may give a field's `label`, so that a
    field the overlay translates is not labelled in English in the editor, and `libraryStrings`, the editor's own
    texts. The first are H5P.DragNBar 1.5's (the toolbar of CoursePresentation's and InteractiveVideo's editors),
    English in both `nn.json` and `nb.json`; its «Paste» was D-080's example of a name we could only copy. The
    drafts cover MultiChoice, QuestionSet, InteractiveBook and BranchingScenario first (probe P1), then
    InteractiveVideo, ImageHotspots and CoursePresentation and the question types the containers offer most
    (TrueFalse, MarkTheWords, SingleChoiceSet, Summary, Essay). A text that is already the Norwegian word («Pause»,
    «Video») or holds no words (`@score / @maxscore`) gets no entry. Labels are given for the first four types; the
    remaining English labels are for ALU to add.
  - **Mechanism:** `LanguageOverlayLibraryStorage` wraps D-046's storage in the editor and the player. For
    `language/nn.json` and `language/nb.json` of a listed version it parses the file Lumi would otherwise serve
    (for `nn`, nb.json when nn.json is missing, D-046; the English file when the library has neither), sets each
    entry on that copy, and keeps every other key, `libraryStrings` included. It resolves a path against the library's own
    `semantics.json`, because a language file's fields are positional, filling a missing position with `{}` (which
    H5P's deep merge ignores) and never with `null`. An entry whose path no longer resolves, or whose `en` is no
    longer the library's English text (`semantics.json` for defaults and labels, `language/en.json` or `.en.json`
    for library strings), is skipped, and a file where no entry applies is served as the library ships it. Every
    other read is passed through, so packages, exports and installs see the library as it is. The player reads no language file in Lumi 10.0.4; it is wrapped too, so that a later Lumi
    that does still gets the overlay.
  - **`H5P-010`:** the editor's `alterLibrarySemantics` is D-006's DragQuestion filter followed by the English
    guidance, set as the `description` of the listed fields (`H5P.InteractiveVideo 1.28`
    `interactiveVideo.video.files` and `H5P.Video 1.6` `sources`); the overlay sets the `nn` and `nb` guidance on the
    same fields. Neither library has an English language file that would hide the English guidance; `content:check`
    refuses a listed version that has one.
  - **Checks:** the server's start-up and `content:check` load the three files with D-082's loader (strict schema,
    every problem with file, line and key; the folder may be absent, as the mappe's may). `content:check`, which has
    the installed libraries, also refuses a version that is not installed, a path or a library string the library
    does not have, a default on a field that has none, a field that is not a video field under the guidance, and an
    `en` that is not the library's English text, so that a library update that changes a text is reported, not
    silently skipped.
  - **Loading:** `createH5pRuntime` takes the loaded texts; without them it loads `content/h5p-tekstar/` itself, so
    every engine the server, the seed command or a test builds has the overlay. The overlay never changes stored
    content: an activity keeps the texts it was saved with.
  - **Tests:** the wrapper and the path resolver (unit), `content:check` refusing a broken file and a stale or
    unknown entry, the editor's AJAX library data in `nb` with Norwegian defaults, labels and library strings and
    in `en` unchanged, the guidance in all three languages, and in the real player and editor
    (`languageOverlay.browser.int.test.ts`): a MultiChoice and a QuestionSet created in `nn` as the editor creates
    them, whose buttons a screen reader names in Nynorsk and whose QuestionSet says «Neste», «Resultat» and «Poeng»,
    and the editor in `nb` showing the overlay's labels (`[H5P-008]`, `[H5P-010]`). MultiChoice's visible «Sjekk»
    was already Nynorsk; its «Send inn» is stored but shown only where a platform marks an activity as submitted
    for scoring (H5P.Question's `isScoringEnabled` or `isReportingEnabled` in the content's data, which our player
    does not set). Probe P1's `ENGLISH_IN_NYNORSK` keeps only «Pause», and the editor repair test's copied
    DragNBar markup now reads «Lim inn».
- **Amendment (2026-11-05, S6 step 7 review):**
  - **No `"` in HVL's texts.** Libraries also put these texts into double-quoted HTML attributes (DragNBar 1.5
    builds `title="' + H5PEditor.t('H5P.DragNBar', 'moreElements') + '"`; CoursePresentation 1.28 builds
    `aria-label="'+this.cp.l10n.…+'"`), and the editor stores a default as it is, where it escapes what an author
    types (`h5peditor.js` sets defaults, `h5peditor-text.js` escapes input). So the `nn` and `nb` texts and the three
    guidance texts may not hold a straight double quote either (`SECURITY:`); «» is the Norwegian quotation mark the
    files already use. `en` may hold one, because H5P's own English labels do and `en` is only compared, never shown.
  - **Wording kept consistent with H5P's own Norwegian** in the same editor and player: MultiChoice's labels for
    assistive technology say «Beskriving» and «assisterande teknologi» (nb «Beskrivelse», «assisterende teknologi»),
    as Blanks and DragText say, not «Skildring» and «hjelpemiddel»; BranchingScenario's fullscreen name is
    «Fullskjerm» and CoursePresentation's slide menu heading «Sider», as their own texts and the `nb` files say
    elsewhere.
    InteractiveVideo 1.28's end-screen summary without a score gets an entry, because its `nn.json` has «and» in it
    and its `nb.json` lacks «og». Its summary *with* a score cannot be translated: the library passes
    `l10n.endCardTableRowSummary`, a key its semantics do not have, so its English default is always shown
    (`UPSTREAM:` H5P.InteractiveVideo, for D-112's owner and the UD-040 register).
  - **Test added:** every entry of the real files applies on the pinned libraries and every other value of the file
    H5P ships reaches the editor unchanged (`overlayKeepsShippedTexts.test.ts`).
  - **Correction:** H5P.DragNBar 1.5's `nb.json` already has 3 of its 13 strings in Bokmål («Transformer»,
    «Rediger», «Fjern»); the `nb` entries for them repeat H5P's words, so all 13 stay together for review.

### D-112 · Upstream reports drafted for the owner to file; Lumi stays at 10.0.4
- **Context:** D-081 left two items for S6: ask Lumi's maintainers for a release with their unreleased file-security
  work, or review and pin a Lumi commit built from source; and report our fixes and the D-080 barriers upstream.
  npm's newest `@lumieducation/h5p-server` is still 10.0.4 (2025-03-08), while the repository is active (R-09).
  Pinning a commit changes a CLAUDE.md invariant (`@lumieducation/h5p-server@10.0.4`); `check:pins` accepts only
  registry versions; the sanitiser, Redis-lock and ClamAV packages would have to move with it (`master` changed the
  malware-scanner interface); and it needs a review of about 620 commits in D-022's manner and the full gate. The
  `image-size` audit exceptions (D-030, R-08) expire on 2027-01-31, and only a Lumi version with `image-size` 2.0.3 or
  later removes their cause. Filing needs a GitHub account, and H5P's reporting channel per library must be checked
  *(verify)*.
- **Decision:**
  - **Lumi stays at 10.0.4 in S6.** No commit is pinned; our adapters and our own file security stay (D-003, D-081).
  - **Drafts the owner files:** `docs/upstream/` holds texts ready to file: a release request to Lumi naming the
    unreleased changes we need and the `image-size` advisories; Lumi issues for `deleteAllContentUserDataByUser`
    deleting the acting user's data (D-108), `alterLibraryLanguageFile` dropping `libraryStrings` (D-111), the ClamAV
    scanner's handling of a scan that failed (D-110; since the amendment of 2026-11-05 part of the private report),
    and Core 1.28 with the new Hub (the adapters of spec 01 §1); and
    H5P reports for the barriers in D-080's register (`upstreamRegister.ts`). The owner files them from an account of
    their choice; the agent files nothing. Each filed issue's link goes back into the register and into `UD-040`'s
    report.
  - **Before 2027-01-31,** HVL or the bachelor students choose one of: a Lumi release with a fixed `image-size`; a
    reviewed Lumi commit pinned by its own decision; or a reviewed renewal of the exception with a new expiry
    (`SEC-007`). Until then `check:audit` passes; after it, CI turns red, as designed.
- **Alternatives considered:** (a) Pinning a reviewed Lumi commit in S6: a long review of a security-relevant
  dependency, not possible before 1 November beside the MUSTs. (b) A probe build of `master` without switching: useful
  evidence, left to the students with the drafts. (c) The agent filing from the owner's account: the owner decides
  what is published under their name.
- **Consequences:** R-09 stays open, and the hand-off index (D-101) carries the expiry date and the three choices.
- **Amendment (2026-10-30, probe P1):** the drafts also hold an H5P report for QuestionSet 1.21, whose `resetTask`
  resets every `.h5p-progress-dot` in the document, so its «Prøv igjen» fails on a page with several sets
  (D-115, Q20).
- **Amendment (2026-11-05, S6 step 7: the drafts as written):** decided before the drafts.
  - **Where:** `docs/upstream/`, one file per report (the H5P accessibility reports one per library, in
    `docs/upstream/h5p-accessibility/`), and a README that lists every draft with its recipient, its channel and
    whether it is ready or needs the owner's check, and says where each filed link goes back. The drafts are in
    English, name our tests by file and title without links, and carry no personal data.
  - **Security reports stay out of the repository.** The repository is public on GitHub (checked 2026-11-05), so a
    private report committed here would be published before its vendor reads it. Two drafts are security reports: to
    H5P Group, about a fault in the build of two H5P libraries (D-110's amendment of 2026-11-05); and to Lumi, at the
    address in Lumi's `SECURITY.md` (`security@lumi.education`, read at `master` 493cd3e), about three findings in
    10.0.4. Their full text is handed to the owner outside the repository; the README names them by recipient and
    subject only. The owner sends them, to a security contact the owner has confirmed, never as a public issue first;
    a public issue or a copy in `docs/upstream/` follows only once the vendor has published a fix or agreed. (A last
    sentence here let earlier entries keep their public detail; the amendment of 2026-11-13 withdrew it.)
  - **Checked against upstream (2026-11-05, read-only shallow clones, nothing filed):** npm's newest
    `@lumieducation/h5p-server` is still 10.0.4. Lumi's `master` (493cd3e, 2026-10-13) still deletes the acting user's
    state in `deleteAllContentUserDataByUser` and keeps only `semantics` when `alterLibraryLanguageFile` is set; it
    fixes F1–F3 of spec 01 §1, changes how SVG uploads are handled, and depends on `probe-image-size` instead of
    `image-size`, so a release would also end D-030's audit exceptions. The findings of the two security reports were
    unchanged upstream on that date (the private record names the commits). QuestionSet's default branch (a961bac,
    1.21.14) still resets every progress dot in the document. `clamscan` 2.4.0 is still npm's newest; it opens TLS to
    clamd without a server name (SNI), which Node 24's `tls.connect` then does not send (measured), and writes socket
    errors to stderr without its debug mode.
  - **Reproduced without secrets (2026-11-05):** the build fault of the H5P report was reproduced with one made-up
    variable and no real secret, and a change to the libraries' build configuration removed it (the suggested fix; not
    played in a browser; the steps are in the private record). Against the installed Lumi 10.0.4: an identity
    `alterLibraryLanguageFile` drops `libraryStrings`; `deleteAllContentUserDataByUser('learner-1', operator)` asks
    the storage to delete the operator's state; the scanner finding of the Lumi report was reproduced as well.
  - **Scope, widened:** besides the drafts the Decision names, the README lists drafts for `clamscan` (SNI, stderr)
    and ltijs 7.0.7 (its launch page's unguarded `localStorage.removeItem`, D-050), a Lumi issue collecting small
    API and typing gaps that `UPSTREAM:` tags work around, and a Core 1.28 and new-Hub backport that is filed only if
    Lumi declines a release. `UPSTREAM:` tags that record how pinned upstream code works (D-080's V2D-5 amendment,
    (b)) get no report. Texts H5P lacks in `nn` and `nb` go, once HVL's language advisers have reviewed D-111's
    drafts, into pull requests to the libraries' language files, as H5P's contribution guide asks (`h5p/.github`,
    read at e979edf), not into issues. H5P's issues use its organisation's Bug Report form (title `[Bug]: `), which
    the H5P drafts follow; neither that guide nor the two libraries' repositories name a security contact.
  - **After filing:** the owner, or whoever edits the code next, puts each link where the README says: a register
    entry's `UPSTREAM:` comment (as its second link, which `npm run a11y:report` shows in `UD-040`'s report), the
    `UPSTREAM:` tag of a repair in `a11yRepairs.js` or `a11yEditorRepairs.js` in place of "no issue filed yet"
    (D-080's DOC-13 amendment), and the `UPSTREAM:` tags of the Lumi workarounds.
- **Amendment (2026-11-13, third-party security detail leaves the public text):** decided by the owner, before the
  edit.
  - **Why:** a review of the public documents found that the substance of the two private security reports could be
    rebuilt from this log and from documents that repeat it: where in the upstream code a weakness is, what triggers
    it, how to reproduce it and how to fix it. The amendment of 2026-11-05 had let the earlier public text stand. That
    sentence is withdrawn.
  - **Rule:** for a weakness in someone else's software that has no released fix, a public document names the
    component and its version, the class of weakness, and what our own control does. It does not say where in the
    upstream code the weakness is, which input triggers it, how to reproduce it or how to fix it. That detail is the
    private record, which the owner holds outside the repository with the report drafts.
  - **Done:** D-039, D-040, D-044, D-110 and this entry are reworded, and with them the passages that repeated the
    detail in `docs/upstream/` (the README and the release request), `docs/handoff/lumi-path.md`, `docs/ops/` (the
    runbook, `clamav.md`, `docker.md`), `docs/privacy/DPIA-INPUT.md` (R39), the assurance pack (`docs/assurance/`),
    two tool READMEs and `PROGRESS.md`. The assurance pack's line references into this file are corrected.
  - **Not done:** the code, its comments and its tests are unchanged by this amendment; whether any of them is
    reworded is decided together with later security work. Git history keeps the earlier text. The edit therefore
    lowers the exposure and does not end it: what ends it is a fix from each vendor, so the two reports are sent
    without waiting for anything else.
  - **Return:** once a vendor has published a fix or agreed, the detail of that finding may return to these entries,
    with the vendor's reference.

### D-113 · The S6 gate in full, run in parts; CI raised to S5; per-ID runs that select tests; a licence guard
- **Context:** S5's gate took about 5 hours here, in parts of under 2 hours (the limit of a background command), and
  its runs under full load found three timing faults. S6 adds more tests and the Docker steps. Since PR #8, GitHub
  runs CI on `main`; the push run 41075981429 on the merge failed one e2e test (`appPlayEditor.e2e`: its click on
  «Lagre» landed in H5P's editor iframe while H5P was still growing it, so no save was sent; reproducing it also found
  that «Lagre» was enabled before H5P's editor could save), fixed at the start of S6. CI checks
  traceability only through S4 (`--done-through=S4` in `ci.yml`, pinned by `ciWorkflow.test.mjs`). The per-ID runs
  for `NFR-003` and `UD-031` select no tests in the root Vitest project, because their tests are in the accessibility
  suite, and `check:licences` passed while a stray `node_modules/node_modules` link hid the workspaces and it counted
  1 production package instead of 482 (S5 open item 8). Some MUSTs can only be checked as documents here
  (`DATA-004`, `DATA-005`, `DATA-010`, `NFR-002`'s restore drill, `UD-040`), as with `UD-031` and `NFR-003` (D-079).
- **Decision:** The owner decided on 2026-10-30 that the gate keeps its full form.
  - **What it runs:** every S1–S5 gate command and per-ID run (Evaluator Guide §5), plus S6's: `-t "LTI-01"`,
    `-t "INS-0"`, `-t "DATA-0"` and `-t "NFR-00"`; each S6 ID alone;
    `npm run spec:trace -- --check --done-through=S6`; the Docker build and the compose smoke; the conformance report
    and the DPIA input (with `npm run a11y:report` regenerating the automated parts unchanged); and the running server
    showing the insight and grade-sync views. The Evaluator Guide's S6 row is rewritten in S5's manner.
  - **How:** in parts of under 2 hours, each a tracked background task whose output goes into PROGRESS; the hourly
    restart task stays on until the gate passes (D-101).
  - **IDs tested only in the accessibility suite** (`NFR-003`, `UD-031`, and any S6 ID whose tests are only there)
    run as `npm run test:a11y -- -t "\[<ID>\]"`, so no per-ID row selects zero tests.
  - **CI:** `--done-through=S5` now (with `ciWorkflow.test.mjs`), and `S6` once S6's gate passes.
  - **Licence guard:** `check:licences` fails when a workspace named in the root `workspaces`, or a runtime
    dependency declared in the root or a workspace manifest, is missing from the production set it checked; the
    expected set comes from the manifests, so no minimum count is needed.
  - **Evidence from CI:** a step this environment cannot run (the image with Chromium, the compose smoke, ClamAV) may
    cite GitHub CI's run on the gate commit by its run ID.
  - **Document checks:** tests that compare a document with its sources (for example, the DPIA input's custom fields
    with the developer key's) count as tested for `DATA-004`, `DATA-005`, `DATA-010`, `NFR-002` and `UD-040`, as
    D-079 decided for `UD-031` and `NFR-003`; the Evaluator Guide lists them as not verified until HVL acts.
  - **`NFR-001`:** a reduced-scale load smoke with the spec's p95 limits here; the 200-learner run on HVL's hardware
    stays open.
  - **Listed as open with the output:** Q2–Q8, Q13, Q15 and Q17, the confirmation against real Canvas, the
    200-learner load test, the manual assistive-technology run and the DPO's review.
- **Alternatives considered:** (a) Counting the S1–S5 per-ID evidence from one full run's reports, which would save
  about 3 hours a gate: the owner kept the full form. (b) A separate "documented" status in spec-trace: a second
  record of what PROGRESS tracks (D-079's reasoning).
- **Consequences:** Extends D-100's gate to S6 and amends the Evaluator Guide §5. The gate output says which parts
  ran where.
- **Amendment (2026-10-30, probes P1 and P3):** Q18–Q20 (D-115) and Q21 (D-110's P3 amendment) join the questions
  listed as open with the gate output. The image with Chromium and the compose smoke run here as well as in CI
  (D-110's P3 amendment), so the gate runs them here; **Evidence from CI** stays for a step that still cannot.

### D-114 · New development dependencies in S6
- **Context:** CLAUDE.md pins every dependency exactly, and D-029's checks allow only listed licences. `INS-006` asks
  for a `fast-check` property test. `NFR-001` asks for "a k6 or Artillery load test script in `tools/load/`" and
  Lighthouse CI on the player route. Here, k6's download host is refused and its container image needs Docker (probe
  P3).
- **Decision:**
  - `fast-check` (MIT; one dependency, `pure-rand`, MIT), a development dependency pinned exactly at the version
    current when it is added (4.10.2 on 2026-10-30).
  - **The load tool** is chosen in the operations probe and recorded here by amendment, with its exact version and
    licence: k6 as a pinned container image (AGPL-3.0, a separate program outside the npm tree), Artillery from npm
    (MPL-2.0, a large development tree), or a small harness of our own in Node, which departs from `NFR-001`'s "k6 or
    Artillery" and would make that amendment a `SPEC-DEVIATION`. Lighthouse CI (`@lhci/cli`, Apache-2.0), if the
    player timing uses it, is added the same way.

  Each passes `check:pins`, `check:licences` and `check:audit`. The runtime changes (`tsx`, the ClamAV scanner) are
  in D-110.
- **Alternatives considered:** Hand-written random cases for `INS-006`: no shrinking to a smallest failing dataset,
  and the spec names `fast-check`.
- **Consequences:** The property tests are titled `[INS-006]` and run in `npm test`; this is D-097's rule applied to
  S6.
- **Amendment (2026-10-30, probe P3):** the load tool is **k6**, the container image
  `grafana/k6:2.3.0@sha256:2dd4756ec6e14e62778916e1eb850108e4b499304c02df56760fa0bdb0fba0b8`, AGPL-3.0, run as a
  separate program outside the npm tree, so `check:pins`, `check:licences` and `check:audit` see nothing new. Its
  scripts are ours, in `tools/load/` as `NFR-001` asks, so this is no `SPEC-DEVIATION`. The reasons, and why not
  Artillery, are in D-110's P3 amendment.
- **Amendment (2026-11-05, step 6: the load harness, `NFR-001`):** decided before the code; what the smoke measures
  is added at the end of this block.
  - **Files:** `tools/load/` (the k6 scripts in `tools/load/k6/`, the runner `runLoad.mjs`, a README and tests) and
    the bench `apps/server/test/load/loadBench.ts`, which uses the test beds' code and so lives beside them. Root
    scripts: `load:smoke` and `load:full`.
  - **The server under load (the bench):** the server as `createApp` builds it in one Node process, so one
    application node (`NFR-001`), through the app test bed (the mock Canvas and Feide pointed at it), in a PostgreSQL
    database of its own that the bench creates, migrates and drops, so a run never adds rows to the shared
    development database; Redis and S3 are the local services. It installs the ten real content types from the D-078
    packages and publishes the QuestionSet example (four questions of three types: one of the larger player pages).
    It writes the mock Canvas's launch addresses for its learners to a file (addresses, no tokens), prints one ready
    line, and on `SIGTERM` prints the rows the load stored, then closes and drops its database. The mock Canvas runs
    in the same process; its answers are taken out of the measured time (below).
  - **A virtual user is one learner in one Canvas course; one iteration is one visit:** the LTI launch over HTTP as a
    browser makes it (the mock's login form, `POST /lti/login`, the mock's authorization answer, `POST /lti/launch`
    and ltijs's second post with the recovered state), the player page `/lti/play?ltik=…` and every script and
    stylesheet it names, fetched like a browser with an empty cache (at most 6 connections per host); then the
    root `attempted` batch the page sends when it opens, and `rounds` answers, each after a think time: one xAPI
    batch with one question's `answered` and its score, and one state save (H5P saves every 5 s while something
    changed, so once per answer); and at the end the root `completed` with the total. These are the items the bridge
    sends and the server stores (D-115), with the activity's real question IDs, valid under the contract's schema,
    with the ltik as `Bearer`.
  - **Measured, with the spec's numbers as thresholds:** `hvli_player_ready`, from the tool's `/lti/login` to the
    last script or stylesheet, less the mock Canvas's answer, p95 < 3 000 ms; `http_req_duration{kind:api}` (the
    xAPI batches and state saves) p95 < 300 ms; `http_req_failed` < 1 %; checks > 99 %. Also shown: the page alone,
    the launch, each API route, and the bytes a visit fetched.
  - **Not measured by k6 (stays open):** the browser's own work (parsing, running H5P, layout) and Fast 4G's latency
    and bandwidth, since k6 runs no browser and throttles nothing; the bytes per visit are reported so they can be
    held against Fast 4G's throughput. The in-browser half of `NFR-001`'s Verify (Lighthouse CI on the player route
    with Fast 4G) is not added here (D-114's Lighthouse option waits). Content files from the files origin (images,
    video) are file downloads, outside the API limit, and not needed before the player answers; they are not fetched.
  - **Scale:** `full` is `NFR-001`'s 200 learners (ramp up 60 s, hold 10 min, ramp down 30 s), thinking 5–15 s,
    6 answers per visit; `smoke` is 20 learners for 30 s, thinking 2–4 s, 4 answers (about the request rate of 60
    learners of the full model). Both use the same thresholds. The full run is HVL's, on hardware like a production
    node (Q5), with the command in the runbook; its output goes into PROGRESS like the smoke's.
  - **k6:** the image by digest above, with `--network host`, the caller's uid and gid, the scripts mounted read-only
    and one writable output folder; its only settings are `HVLI_LOAD_*` variables. `handleSummary` writes
    `summary.json` and our own short text summary, so no script loads anything at run time (k6's summary helpers
    are a remote module).
  - **SECURITY and PRIVACY:** an ltik lives only in its virtual user's memory and travels as on a real page (the
    landing query, the `Bearer` header and H5P's state URL), never in a file or an argument; every request has a
    fixed `name` tag, so no URL with an ltik becomes a metric name or a line of the summary. The learners are random
    `sub` values of the mock Canvas, gone with the bench's database. The runner gives k6 no other environment.
  - **Residuals:** the test bed logs every line at `debug` into memory, more work than production's `info` to a
    stream, so the numbers err on the slow side; there is no grade worker (the launches have no line item), so AGS
    sending is not under load; the in-browser time and Fast 4G above.
  - **Tests:** `tools/load/test/` titled `[NFR-001]`: the thresholds and both profiles against the spec's numbers,
    the batch against `xapiBatchSchema`, the launch-form parsing against the real mock Canvas, and the `docker run`
    arguments (digest, read-only mount, no extra environment).
  - **What the smoke measures (2026-11-05, built and run here):** `npm run load:smoke` on the development sandbox
    (4 CPUs, PostgreSQL, Redis, the S3 emulator and k6 on the same machine): 20 learners for 30 s made 60 visits and
    6 180 requests; `hvli_player_ready` p95 1 235 ms (median 102 ms; the slow ones are the first visits, before the
    server's caches are warm), the API p95 22 ms (xAPI 31 ms, state saves 14 ms), no failed request, every check
    passed, and 360 statements and 20 learner states stored (6 statements per visit, 1 state per learner); exit 0.
    An earlier run of the same code gave 1 351 ms and 38 ms. A visit fetches 1 496 KiB (the player page with its 49
    scripts and 37 stylesheets, and the script of ltijs's login page), which the app sends **uncompressed**: at Fast
    4G that transfer alone is about 1.3 s, so the reverse proxy must compress scripts and styles (the runbook's
    checklist). What changed from the design while building:
    k6 2.3.0 has no `noUsageReport` option, so the runner passes `--no-usage-report` (and `--quiet`); the container
    also gets `--cap-drop ALL` and `no-new-privileges`; `url` is left out of k6's system tags and the runner removes
    `ltik=…`, `Bearer …` and JWT-shaped values from k6's output, because k6 prints a failed request's URL; the
    scripts of ltijs's login and launch pages count as assets of the visit, as a browser loads them before it goes
    on; each question scores 0 or 1 out of 1. The bench and the runner are split into `loadDatabase.ts`,
    `benchProcess.mjs` and `k6Container.mjs` to stay within 200 lines, and `tools/load/test/loadBench.test.mjs` makes
    one visit with the same readers and builders in Node against the real bench (every asset 200, four batches 202,
    the state read back) and checks that the bench drops its database.
  - *Skeptic review (2026-11-05), with its fixes:* the smoke ran again here, and once with the API limit set to 5 ms,
    which printed `FAIL http_req_duration{kind:api} p(95)<5` and exited 99 through `npm run`, so the thresholds can
    fail and the exit code reaches the caller. Fixed: (1) the runner redacted k6's output per pipe chunk, so a chunk
    boundary inside `ltik=…` let the rest of the token through; it now redacts whole lines (`pipeRedactedLines`),
    and a test that cuts a line inside the token fails with the old code. (2) The container's own file system was
    writable; it now runs with `--read-only`, so the output folder is the one place k6 can write, as the design
    says. The final smoke with both: exit 0, `hvli_player_ready` p95 1 506 ms (median 82 ms), the API p95 22 ms, no
    failed request, every check passed, 60 visits, 6 180 requests, 360 statements and 20 learner states stored
    (runbook section 8). Across the five smoke runs of this step the p95 lies between 1 136 and 1 506 ms while the
    median stays near 0.1 s, a slow tail that fits the 20 first, concurrent visits before the caches are warm (a
    third of the 60). Residual: where the caller is root (as in this sandbox) k6 runs as uid 0 in its container,
    without capabilities or new privileges; elsewhere it runs as the caller.

### D-115 · xAPI capture, statement identity, attempts and gradable results (probe P1)
- **Context:** Probe P1 played the ten real types (D-078) in Chromium on the production player and router, and
  recorded every statement with its document, timing and size (332 statements); a second agent re-ran seven types,
  the S5 pattern `uv-module` and a stand-in bridge (188 statements). D-102 left the attempt rule and the
  de-duplication to this probe. Observed:
  - **Where:** all ten types run div-embedded in the player document (`playerPage.ts` renders
    `<div class="h5p-content">`, although nine of the libraries declare `embedTypes: ["iframe"]`), and every statement
    arrives there exactly once. None reaches the web app's top window, which has no `window.H5P`. With H5P's own
    `<iframe class="h5p-iframe">` embedding, which the production CSP allows and only our div template prevents, each
    statement arrives twice, in the iframe and relayed to the player document as the same event object, and a
    `playerGlobalAssets` script runs in both documents, because H5P copies `H5PIntegration.core.scripts` into the
    iframe. In that iframe `H5P.externalEmbed` is still undefined while scripts are evaluated (H5P sets it to `false`
    later), a set of seen events kept per window misses the other window's copy, and `location.href` is the player's
    URL in both.
  - **Shape:** no `id` and no `timestamp`; the actor is always `{"name":"","mbox":"mailto:"}`; `object.id` is the
    bare content ID or `<contentId>?subContentId=<uuid>`; the verbs are exactly `LTI-011`'s five.
  - **Volume:** `interacted` and `progressed` are 38–76 % of all statements, and none of them carries what an `INS`
    requirement uses: BranchingScenario's choice `interacted` has no response, and InteractiveVideo sends no
    `progressed` at all. The peak was 43 statements a minute at automated speed, 22 without those two verbs.
    Statements are 681 B at the median and 1 524 B at p95, but H5P does not bound answers: one gap of 5 000
    characters made a statement of 7 967 B.
  - **Attempts:** H5P marks none. A retry sends nothing, or only `progressed` (CoursePresentation,
    BranchingScenario). Root `attempted` means "the page loaded": it comes again on every reload, never on a retry,
    and never from Column or ImageHotspots, nor from InteractiveBook before «Les». On resume, CoursePresentation
    re-sends its scored `completed` with no learner action when it opens on the summary slide, and InteractiveBook
    offers the same submission again. Column sends a scored root `completed` after every «Sjekk» once all its tasks
    are answered, and InteractiveBook sends each chapter's `completed` twice within about 30 ms.
  - **The root:** no single test finds it. H5P's own (no `contextActivities.parent`) takes InteractiveBook's chapter
    `completed` for the root; `LTI-012`'s (no `subContentId`) takes the context-less `interacted` that DragText sends
    while it restores state inside a QuestionSet, and every child of content saved without `subContentId`s, which
    `POST /h5p/content` accepts. InteractiveBook without a cover sends one root `attempted` with no context at all.
  - **Scores:** `result.success` comes at the root only from MultiChoice and QuestionSet. InteractiveBook (its «Send
    inn rapport» needs `H5PIntegration.reportingIsEnabled`, which we do not set) and InteractiveVideo (no submit
    screen in our example or in `fa-video`) send no root score, and ImageHotspots sends no statement at all. Every
    ending of `uv-case` scores 10 of 10 (read from the pattern). In `uv-module`, a chapter check's «Prøv igjen»
    throws in QuestionSet 1.21 (its `resetTask` walks every `.h5p-progress-dot` in the document, and the book holds
    three sets), and the results page stays.
  - **Durations** mean different things by type: summed across retries, reset by DragText's retry, counted from
    pre-rendering in nested content, or absent from a nested QuestionSet.

  Not observed: a play through the real portal page or a Canvas launch into `/app/play`; the code renders the same
  div template there.
- **Decision:** binding for step 3. Where a point is ALU's or the owner's, the default below holds until they answer
  (Q18–Q20), so nothing waits.
  - **Where the bridge runs:** `xapiBridge.js` is the last script in `playerGlobalAssets`, after the theme scripts,
    and never in `editorGlobalAssets`. It is therefore evaluated after `h5p.js` and the `x-api` scripts and before the
    library scripts and document-ready, where H5P sends root `attempted`. While it is evaluated, it registers
    synchronously with its own document's `H5P.externalDispatcher.on('xAPI', …)`, unless `window.frameElement` has
    the class `h5p-iframe` (a Core iframe, whose events the parent's bridge sees; a cross-origin parent such as Canvas
    gives `null`, and the web app's frame never carries that class). At event time it also ignores an event when
    `H5P.isFramed && H5P.externalEmbed === false`. The player page includes the script, and renders its configuration
    (the endpoint and the content's ID and version; no identity), only for a learner principal; for anyone else it
    leaves both out (D-102), and without a configuration the script does nothing. The div template stays; the guard
    covers a future iframe embedding. `H5P.externalEmbed` read at evaluation, a per-window set of seen events and
    `location.href` are not used: each failed in the probe.
  - **What the bridge sends:** only what the server may store: the first root `attempted` of the page load, every
    `answered`, and a root `completed`; never `interacted`, `progressed`, or a sub-content `attempted` or
    `completed`. Each statement is cut down to what the server reads: `verb.id`; `object.id` and
    `object.definition.interactionType`; `context.contextActivities.parent` and `category`; the extensions
    `h5p-subContentId` and `h5p-local-content-id`; and `result.score`, `success`, `completion`, `duration` and
    `response`, capped as below. No `actor`, question text, choices, feedback or other extensions. Each item carries
    a `statementId` (`crypto.randomUUID()`, one per dispatched event) and an `attemptId`.
  - **Batches:** every 2 s, at most 50 items and 60 000 bytes of JSON, one request in flight. A batch that fails
    with a network error, a 5xx or a 429 goes back to the head of the queue; one refused with any other 4xx is
    dropped. On `pagehide`, everything not yet acknowledged, the request in flight included, goes in one `keepalive`
    request, within the browser's 64 KiB and the same 50 items and 60 000 bytes, oldest first; what does not fit is
    lost, as D-102 accepts for a large last flush. The server skips what an earlier request already stored. A batch
    names its content and version once: the version the page was rendered with (D-093), which the server accepts from
    1 up to the current version, so a page opened before a structural save never labels its statements with the new
    one.
  - **What the server accepts and stores (`LTI-011`, `DATA-012`):** it still accepts all five verbs. It ignores
    `actor`, since the learner comes only from the request's principal (D-102), and it accepts a bare UUID as
    `object.id`, a missing `context` and a numeric `response` (stored as text). Each item is checked on its own: an
    invalid one (including one about another activity) is discarded and counted in the log, without its content, so
    one odd statement never blocks its batch. A batch for an activity the principal may not view (in Canvas, any but
    the launched one), or with over 50 items or over 64 KiB, is refused with 403, 400 or 413, and the bridge drops it.
    Stored: a root `attempted`; an `answered` of the root or of sub-content (its `subContentId` from the extension,
    else from `object.id`); a root `completed` that is not a replay. Discarded: `interacted`, `progressed`, a
    sub-content `attempted` or `completed`, a sub-content statement without a `subContentId`, and a replay. The answer
    is 202, with no detail per item.
  - **Identity and time:** the `statementId` becomes `XapiStatement.id`, inserted so that an existing ID is skipped
    (the `pagehide` flush, a request retried after a lost answer); `DATA-012` gains no field. A content hash is never
    an identity, since identical statements are normal (seven identical Blanks `interacted` within 100 ms). The
    stored `timestamp` is the server's receive time plus the item's place in the batch in milliseconds, so the
    batch's order survives as a strict order (D-102's receive time, within 49 ms); the browser's clock is never read.
  - **The root and gradable results:** a statement is **root** when `object.id` is the content ID with no
    `?subContentId=`, it has no `h5p-subContentId` extension, and it has no `contextActivities.parent`. A **root
    result** is a root `answered` or `completed` whose `category[0].id` names the activity's main library
    (`http://h5p.org/libraries/<machineName>-<major>.<minor>`); it is **gradable** when `result.score.max` is above 0
    and it is not a replay. Each test alone misclassifies a case above; a root `attempted` needs no category, since
    InteractiveBook's has none. The score is `scaled`, checked against `raw / max` within 0.0001 (Core rounds it to
    four decimals; an item outside is discarded), never `success`. One server module holds these tests, the bridge
    repeats them for its attempt counter, and both are tested on P1's fixtures.
  - **Attempts:** `attemptId` is `<viewId>:<n>`. `viewId` is a `crypto.randomUUID()` made once per page load, and
    `n` starts at 1 and goes up by one right after the bridge sends a root result with `score.max` above 0 (the
    bridge cannot tell a replay; the server can). An attempt therefore holds at most one result, and a retry, which
    H5P does not announce, becomes a new attempt at its next result; statements after the last result form an open
    attempt. The server checks the shape (a UUID, a colon, a positive integer) and reads the view part only for the
    replay rule. This keeps D-102's rule.
  - **The attempt policy (`LTI-012`, D-104):** each stored gradable result in a Canvas launch writes a
    `GradeSyncJob` per `(placement, learnerKey, attemptId)`, with `scoreGiven` = `scaled × 100`. `best` sends the
    learner's highest job score in the placement, `latest` the score of the job created last (jobs are created in
    result order), and `mastery` 100 once any job's score reaches the threshold, else `latest`.
  - **Replays and repeats:** a root `completed` is a **replay** when its page load stored no `answered` since its
    previous root result (or since the load), and its `scoreRaw` and `scoreMax` equal those of the learner's latest
    stored root result for the same content, context and version. BranchingScenario is exempt: an end screen is
    reached by navigation alone, its choices are `interacted`, and it was not seen to replay. The rule drops
    CoursePresentation's `completed` re-sent on resume or on a revisit of the summary slide, and a re-submission of
    InteractiveBook or QuestionSet after a reload; it keeps a first submission after a reload (there is no earlier
    result) and a check after changed answers. P1's guard in the bridge (no learner activity since the page loaded)
    is not used: it would drop that first submission. Column's `completed` after each «Sjekk» follows an `answered`,
    so each is a result and an attempt, and D-104's coalescing sends one current score. InteractiveBook's double
    chapter `completed` and DragText's context-less `interacted` are never sent.
  - **Gradable root result per type:**

    | Type | Gradable root result | Score | `success` at root |
    |---|---|---|---|
    | MultiChoice 1.16 | `answered`, at every «Sjekk» | H5P's | yes |
    | Blanks 1.14 | `answered`, at every «Sjekk» | correct gaps | no |
    | DragText 1.10 | `answered`, at every «Sjekk» | correct drops | no |
    | QuestionSet 1.21 | `completed`, at every finish («Avslutt») | sum of the questions | yes (pass mark) |
    | Column 1.18, 1.22 | `completed`, at every «Sjekk» once all tasks are answered | sum of the tasks | no |
    | CoursePresentation 1.28 | `completed`, at every arrival on the summary slide | sum of the tasks | no |
    | InteractiveBook 1.15 | `completed`, at «Send inn rapport», with `reportingIsEnabled` (the default, Q18) | sum of the chapters | no |
    | InteractiveVideo 1.28 | `completed`, at «Send inn svar», only with a submit screen its author added (Q18) | sum of the interactions | no |
    | BranchingScenario 1.10 | `completed`, at an end screen, unless its scoring is `no-score` (maximum 0) | the end screen's or the path's | no |
    | ImageHotspots 1.11 | none: it sends no statement | none | none |

  - **InteractiveBook and InteractiveVideo (Q18):** the player page sets `reportingIsEnabled: true`, H5P's switch
    for a platform that records results, which ours is. Of the ten types only InteractiveBook reads it (so does
    DocumentationTool, which is not offered). The learner then sees «Send inn rapport» on the book's summary page,
    and H5P's own score reaches Canvas as QuestionSet's does at its finish; the library's text after sending («Svara
    dine er sende inn til vurdering») can get a formative wording through D-111's overlay if ALU wants one. An
    InteractiveVideo is graded only when its author adds a submit screen: no validator rule and no pattern change in
    S6, so `fa-video` sends no score. Not chosen: a score the bridge computes from `getScore()` (a statement H5P never
    sent), or no grade for the main InteractiveBook pattern.
  - **`uv-case` (Q19):** unchanged. Its pattern gives every ending 10 on purpose ("the score shows that the student
    has worked through the case"), so Canvas gets 100 for every completed case: a completion mark, and formative like
    every score here (D-105). Not chosen without ALU: scores per choice (a pattern change that would grade
    professional judgement) or no Canvas score for it.
  - **`uv-module`'s chapter checks (Q20):** the pattern sets `endGame.showRetryButton: false` on its three
    QuestionSets, so the failing «Prøv igjen» is not offered, and each question keeps its own «Prøv igjen»
    (`override.retryButton: "on"`). If the regression test shows that the book's own «Prøv igjen» fails the same
    way, the pattern turns that off too. A teacher's own page with two or more QuestionSets is expected to keep the
    fault (read from the code, not observed): an accepted limitation for the pilot, drafted as an upstream report
    (D-112). Not chosen now: a run-time repair of QuestionSet's `resetTask`, which would change library behaviour,
    not attributes as D-080's repairs do, and needs its own decision.
  - **Activities that send no score** (ImageHotspots, InteractiveVideo without a submit screen, BranchingScenario
    with `no-score`): no `GradeSyncJob` is ever written, and the Deep Linking picker says so when the placement is
    `assignment_selection`, in `nn`, `nb` and `en`.
  - **What insight reads (`INS-001`…`INS-005`):** a learner has **started** with any stored statement for the
    activity, so InteractiveBook without a cover counts at load, Column counts from the first answer, and no statement
    is made up. **Completed** is a stored root result, **attempts** are the stored root results, and **time on task**
    comes from the stored timestamps of each page load, never from `durationMs`. Where a type cannot send a root
    result, completed, the rate and attempts are shown as not available, never as 0, and ImageHotspots' tab says that
    it sends no learning data. `INS-002` and `INS-003` read `answered` by `subContentId` (correct is `success`, or
    full marks where H5P sends no `success`). `INS-005`: InteractiveVideo sends no `progressed`, so there is no
    drop-off curve, and the share of learners who answered each interaction is the measure, as `INS-005` allows.
    `INS-004` (SHOULD) is not built in S6: BranchingScenario's choices are in no dispatched statement, only in its
    `getXAPIData()` and saved state, and the last choice before an end screen sends nothing at all; building it
    means statements the bridge makes (a `SPEC-DEVIATION`), after a probe shows that retried choices are kept. The
    mappe's `ActivityResultsSource` (D-095) reads the same: attempts and completed as here, and the first and last
    scaled score from the learner's first and last root results with `score.max` above 0.
  - **Answers, durations and rates:** `response` is kept only for the interaction types `choice` and `fill-in`
    (`INS-003`). Each gap (between `[,]`) is cut to 100 characters, which is enough to group the answers *k* learners
    share; a response still over 1 000 characters (the column's limit) is not stored, because a shortened list would
    shift its gaps. The bridge applies the same caps to keep batches small; the server enforces them. `durationMs` is
    parsed from `result.duration` and stored, as `DATA-012` lists it (null when absent, unreadable or over 24 hours),
    and no insight reads it. `LTI-011`'s 120 statements a minute per learner and activity stays: the measured peak
    without `interacted` and `progressed` is 22, and the bridge sends fewer still, so a 429 (with `Retry-After`;
    nothing from that batch is stored, and the bridge retries after it) means misuse.
  - **Missing `subContentId`s:** creating, copying and importing content fill in each missing `subContentId` and keep
    the existing ones; a save of stored content does not, since that would change D-093's structure signature. (The
    pattern builder instead gives every node a new ID, since a skeleton's IDs must never be shared, D-084.) Nodes are
    found by shape, as `learningDesign/patterns/subContentIds.ts` finds them, so a sub-content group with no
    `subContentId` key still gets none until the editor adds it. A child of content without them sends statements the
    server does not store.
- **Alternatives considered:** (a) Identity by `(attemptId, seq)`: a field outside `DATA-012`, where the row's own ID
  does the same. (b) Sending every statement, as `LTI-010` reads: 38–76 % more statements, raw statements of up to
  8 KB with question text in a 64 KiB `keepalive` budget, and data no requirement uses. (c) A root `attempted` that
  the bridge makes on H5P's `initialized` event for Column, ImageHotspots and InteractiveBook before «Les»: more
  learners counted as started, from a statement H5P never sent. (d) One attempt per page load: a retry in the same
  load would replace the better result under `best`. (e) P1's guard in the bridge: see **Replays and repeats**.
  (f) Storing replays with a flag: a field outside `DATA-012`. (g) Any one of the root tests alone: each
  misclassifies an observed case.
- **Consequences:**
  - `SPEC-DEVIATION`, exactly: `LTI-010` ("It POSTs each statement"): the bridge sends only what the server stores,
    cut down, with a `statementId` and an `attemptId`. `LTI-011` ("Then it stores the minimal fields"): `interacted`,
    `progressed`, sub-content `attempted` and `completed`, replays, and sub-content statements without a
    `subContentId` are accepted and not stored, and an invalid item is discarded on its own. `LTI-012` (the root as
    "no `subContentId`"): the tests above. The code carries `SPEC-DEVIATION: D-115`. Not deviated: `DATA-012`'s
    fields, the five verbs, the score checks and the rate limit.
  - D-102, D-104 and D-112 get amendments that point here, and D-113 lists Q18–Q20 as open. Step 3 adds amendment
    notes to spec 02 (`LTI-010`, `LTI-011`, `LTI-012`) and spec 05 (`DATA-012`, `INS-001`, `INS-004`, `INS-005`).
  - Tests: the mapper and the root tests on P1's fixtures (`[DATA-012]`, `[LTI-012]`); the bridge capturing each
    statement once in H5P's iframe mode, and through the real portal page and a mock-platform launch into
    `/app/play`, which P1 could not run (`[LTI-010]`); the replay rule on CoursePresentation's resume and
    InteractiveBook's re-submission; and the nested QuestionSet retry in `uv-module`, pinned to the upstream
    behaviour, so that a fixed version shows.
  - Residuals, for the DPIA input and the students' checklist: `INS-001`'s attempts count each Column re-check and
    each CoursePresentation summary reached after new answers; a learner who opens a Column and never checks is not
    counted as started; ImageHotspots gives no insight and no grade; on a teacher's page with several QuestionSets a
    set cannot be retried; content stored without `subContentId`s gives no insight per question; and time on task
    runs only from a page load's first to its last stored statement, so reading before the first answer of a Column
    and time after the last stored statement are not counted.
- **Amendment (2026-10-30, step 3):** three points made concrete while building. *`latest`:* migration
  `s6_grade_bridge_insight` also adds `GradeSyncJob.resultAt`, the stored `timestamp` of the result that made the job
  or last updated it, and `latest` (and `mastery` below its threshold) sends the score of the job with the latest
  `resultAt`, then the highest attempt number `n` of `<viewId>:<n>`, then the attempt ID as text, so equal times still
  give one answer. Creation order is not used: it can differ from result order when two requests of one learner are
  handled at once (the `pagehide` flush beside the request in flight), and a job that a later result of its attempt
  updates (`LTI-013`) keeps its creation time. This replaces "the job created last" above and in D-104's P1
  amendment; spec 02 §7 and the data inventory list the field. *`reportingIsEnabled`:* the player page sets it only
  together with the bridge, for a learner principal, so an author's preview never offers «Send inn rapport». *Q20:*
  `uv-module`'s skeleton stores `endGame.showRetryButton: false` on its three QuestionSets, pending ALU's review of
  the patterns (Q17). Each question keeps its own «Prøv igjen» until its set is finished (`override.retryButton:
  "on"` sets its `behaviour.enableRetry`, the field spec 04's `PED-H07` names). The S5 real-pattern tests
  (`PROD-009`) and `PED-H07`'s implementation also read `endGame.showRetryButton`, which spec 04's `PED-H07` does not
  name, and the tests report each set's stored pass mark (the library's default `passPercentage`) as one that cannot
  be retried; how they treat these switches is settled at the step's integration, by amendment.
- **Amendment (2026-11-04, step 3 review):** two more points. *What is stored:* a root `answered` or `completed` is
  stored only as a root result; one whose category does not name the main library is discarded, since `DATA-012`
  stores no category and insight (completed, attempts) and the grade queue read every stored root `answered` and
  `completed` as a root result (spec 02 `LTI-011` and spec 05 `DATA-012` as amended say so). *The book's «Prøv
  igjen» (Q20):* it is no way round the hidden set button. In a scratch run (not kept as a test) a freshly loaded
  `uv-module` held six progress dots, and the book's `resetTask`, which its summary page's «Prøv igjen» calls, threw
  QuestionSet's `TypeError` in the first chapter check, so the book is not reset either: a finished chapter check
  cannot be retried in this pattern at all. The regression test listed above is not written yet; once it pins this,
  the rule above turns the book's retry off too (`behaviour.enableRetry: false`), which `PED-H07` reports on a field
  spec 04 names. Whether the pattern then departs from `PROD-009` ("*Retry* … enabled" for all patterns), and so
  needs a `SPEC-DEVIATION`, is the owner's call at the step's integration, together with the S5 tests above.
- **Amendment (2026-11-04, step 3 integration):** the S5 tests and `PED-H07`, settled as the step-3 amendment asked.
  A QuestionSet whose results-page «Prøv igjen» is off (`endGame.showRetryButton: false`) while it forces each
  question's own «Prøv igjen» on (`override.retryButton: "on"`) keeps retry on, in the sense of spec 04's `PED-H07`
  (`enableRetry`) and `PROD-009`: `PED-H07` gives no hint for that switch then (a hint would send the author back to a
  button that breaks when a page holds several sets), the real-pattern tests (`realPatternSwitches.ts`) accept it,
  and its pass mark counts as informative, since each question can be retried until the set is finished. Without the
  override, the hint and the tests' report stay. Fixtures `PED-H07/negative-set-retry-off-questions-keep-theirs.json`
  and `positive-set-retry-off-without-override.json` pin both sides. *Not settled here:* the book's own «Prøv igjen»
  in `uv-module` (the step-3 review amendment). Its regression test is still to be written, and whether the pattern
  then turns the book's retry off, and so departs from `PROD-009` with a `SPEC-DEVIATION`, stays the owner's call
  (Q20); until then the book's retry stays on and the tests above require it.
- **Amendment (2026-11-04, the step-3 security review):** *The attempt policy:* D-104's amendment of the same day
  replaces "each stored gradable result in a Canvas launch writes a `GradeSyncJob` per `(placement, learnerKey,
  attemptId)`" and the step-3 amendment's `latest` by `GradeSyncJob.resultAt`: there is one job per placement and
  learner, and the policy reads the stored gradable results themselves, in the same result order (`timestamp`, then
  the attempt number `n` of `<viewId>:<n>`, then the attempt ID as text). The attempt rule itself is unchanged.
- **Amendment (2026-11-04, the step-3 security review): *the book's «Prøv igjen» (Q20), pinned.*** The regression test
  the step-3 review amendment asked for is `uvModuleBookRetry.browser.int.test.ts` (an upstream pin, DOC-004). It
  creates `uv-module` through the pattern route on the real content types, plays it as its author in Chromium in
  Nynorsk, finishes the first chapter check and presses «Prøv igjen» on the book's summary page. It pins what
  QuestionSet 1.21 and InteractiveBook 1.15 do today: the document holds six progress dots at load (two sets) and nine
  on the summary page; the check's results page offers no «Prøv igjen» (`endGame.showRetryButton: false`); the book's
  «Prøv igjen» raises one `TypeError` (reading `classList`, in `toggleFilledDot` of H5P.Components 1.0, which
  QuestionSet's reset calls for a dot that is not its own); the book stays on its summary page; and the first check
  keeps its results page, so a finished chapter check cannot be retried at all. An upstream fix, or a change of the
  pattern's retry switches, fails the pin. Not decided here: whether the pattern turns the book's retry off
  (`behaviour.enableRetry: false`), and so departs from `PROD-009` with a `SPEC-DEVIATION`; that stays the owner's
  call (Q20), and until then the book's retry stays on, as the S5 tests require.
- **Amendment (2026-11-23, D-140):** the page policy no longer allows Core's inline script, so H5P's own iframe
  embedding is prevented by the policy as well as by our template. The bridge's handling of that mode stays, and
  its browser test adds the script's hash itself.

### D-116 · An IT assurance pack for HVL IT and an SBOM generator, outside the specs; a request in three stages
- **Context:** On 2026-11-05 the owner asked for an "IT assurance pack" for HVL IT, whose operations and security
  staff will want assurances from people before they host HVL Interaktiv, even for testing. No spec asks for one: the
  specs describe the product, and `docs/ops/` (D-109, D-110) says how to run it, not whether IT should. The code, its
  tests and every review of them were written by the same AI (213 of the repository's 214 commits; the other is the
  merge of pull request #8), and no person has reviewed the code. The repository does not know HVL's infrastructure,
  routines or people, and no document names who at HVL owns or maintains the system. `npm sbom` sees only npm
  packages; H5P core, the editor and the content types come from GitHub at pinned commits (D-022, D-027, D-078), and
  the server image rests on base images pinned by digest (D-110).
- **Decision:**
  - **The pack:** `docs/assurance/`, outside the specs' scope, in plain English for HVL IT, with Norwegian domain
    terms kept as in the glossary: `README.md` (start here, with a Nynorsk *samandrag*), `architecture.md`,
    `threat-model.md` (STRIDE), `ros-analyse.md`, `human-review.md` and `test-environment.md`. Each document is a
    draft for IT to correct; says that AI wrote and fact-checked it and that no person has reviewed it; cites its
    evidence (a path, a decision, a requirement ID or a test); marks HVL facts *(IT to fill in)* and its own
    suggestions *(proposal)*; and names variables only, never a secret value.
  - **The SBOM:** `npm run sbom` (`tools/sbom/`) writes `docs/assurance/sbom.cdx.json` in CycloneDX 1.5: the npm
    packages of a production install, H5P core and the editor, the ten content types by commit, and the container
    images by digest. `--check` says whether the committed file is current. The output is deterministic (no time
    stamp, a serial number derived from the content), and the tool reads files and the installed tree only. Its
    tests are titled `[SEC-007]` (dependency hygiene), which does not itself ask for an SBOM; `npm test` runs them in
    CI, and CI does not run `--check` yet. What the SBOM leaves out is listed in its README.
  - **No change to the app:** nothing in `apps/`, `packages/`, `deploy/`, `content/` or `docs/specs/` changes.
    Where the pack finds a gap, it proposes a measure; a change to the code needs its own decision first
    (CLAUDE.md §1, "Deviation").
  - **A request in three stages**, in the same words in every document of the pack. **Stage 0:** students and
    reviewers run the app on their own machines or in Codespaces, against the mock Feide and mock Canvas (D-049),
    with made-up users; IT is not needed. **Stage 1:** an isolated test server with made-up data only, Feide test
    users, HVL's test Canvas, named testers and an end date. **Stage 2:** a pilot with real students in one or two
    courses, only after the DPO's approval (Q6), a human security review, the ROS-analyse in HVL's form and an
    operations agreement. PROGRESS.md's «Blocks» column keeps naming sessions or "the pilot"; the pilot is stage 2.
  - **Who is accountable** is open: Q31 asks HVL to name a system owner (*systemeigar*) and a maintainer
    (*forvaltar*) for HVL Interaktiv, the system owner and a contact for the test install before stage 1, the
    maintainer before stage 2 at the latest. Until then the repository owner makes the product decisions, as before.
- **Alternatives considered:** (a) Widening `docs/ops/`: it says how to run the service for readers who already have
  IT's go-ahead, not whether to give it. (b) The SBOM from `npm sbom --omit dev` alone: on 2026-11-05 it kept 239 of
  the 477 production packages (`playwright-core`, `tsx`, `react` and `prisma` among the missing) and lists no H5P code
  or images. (c) The risk analysis in HVL's own template: the template is HVL's and unknown here, so the draft scores
  on a 5 × 5 scale with `ROS-nn` IDs that IT keeps when it moves the risks over. (d) Waiting for a human review
  before writing to IT: IT's questions come first, and the pack says where a human review should start.
- **Consequences:** The pack describes the repository at `92ca2c5` on 2026-11-05; its figures (commits, test
  counts, the commits after `main`) age as the S6 gate and later work land, and are refreshed with the gate output.
  The SBOM is regenerated after a change to the lockfile, the H5P pins or the images (`tools/sbom/README.md`).
  Neither the pack nor the SBOM is a review, and neither changes what the code does. Q31 joins PROGRESS.md's open
  questions.
- **Amendment (2026-11-06, the owner's request; pull request #18):** the pack gains `how-it-was-built.md`, at the
  owner's request of 2026-11-06: the method used throughout (the plan, build, test, verify cycle of CLAUDE.md §4;
  fixes as experiments, a fault reproduced before its fix and the same test shown passing after it; mutation and
  revert-run-restore checks of the tests; adversarial AI review with skeptics and fact-checkers; the session gates),
  how the local gate and GitHub CI differ (where they run, what runs, who vouches) and their shared limit, that the
  same AI wrote the tests both run, with the evidence and what people must still review and test. It follows this
  decision's rules for the pack: a draft for IT to correct, written and fact-checked by AI, each claim with its
  evidence, and no fact about HVL that the repository cannot know. The snapshot is refreshed to commit `8d4eaf0` and
  pull request #18's CI result: the first finished CI run on S6 (run 42166052880, on `3eeea8d`) failed one test that
  relied on a developer `apps/server/.env`, which GitHub's runner does not have; it was reproduced without `.env` and
  fixed in the test helper (`8d4eaf0`); the Session gate then passed on `8d4eaf0` (run 42170423046, finished
  06:45:23 UTC), and `docker.yml` passed on GitHub for the first time (runs 42166052745 and 42170423045). Commit
  counts, the commits after `main` and the review state (no review on pull request #18) are as read on 2026-11-06.
  This amendment changes no app code, test, spec or CI file. A green CI run is not a review, so the pack's caveats
  stand, and `README.md` lists the new document.
- **Amendment (2026-11-06, the owner's request; after pull requests #18 and #21 were merged):** the pack is refreshed to
  commit `43c6673`, `main` after both merges, without changing its documents or its rules. Pull request #18 was merged
  as `38b1743`, after CI and `docker.yml` had passed on its last head `eb79b30` (runs 42183630447 and 42183630572), and
  both passed on `main` (runs 42205391766 and 42205391749). Pull request #21 (`9bfa1b2`, with `9ad481e`) passed CI and
  `docker.yml` (runs 42253214678 and 42253214575) and was merged as `43c6673`; on `main`, `docker.yml` passed (run
  42266303382) and CI (run 42266303529) passed, every step (17:57–18:44 UTC). The pack now names pull request #21's
  controls where IT looks for them: the clamd settings probe and `npm run clamd:check`, and the build-secret scan on
  every way a library gets in with `npm run libraries:check` (README's status table, `architecture.md`,
  `test-environment.md`, `human-review.md` A2 and C4). Its counts are as read at `43c6673`: 224 commits, 221 by Claude
  and three merges by the owner's account; 147 dated amendments with this one; 209 review findings confirmed and fixed
  where counts were recorded, the 22 of pull request #21 (13 on the scan, 9 on the probe) taken from that pull request's
  description on GitHub. The review plan's estimate grows to about 37.5–41.5 person-days, because area A2 grew with the
  probe and C4 gained the scan. Line references into files that pull request #21 changed are corrected. Pull requests
  #8, #18 and #21, the three with the app's code (the other 18 are Dependabot's), have no review (GitHub's API,
  2026-11-06), and pull request #21's changes have passed GitHub CI, the full local test run and the Docker smoke, not
  the whole local gate. This amendment changes no app code, test, spec or CI file, and the pack's caveats stand.

### D-117 · Repairing the security audit's findings in small steps, and the behaviour changes of the first step
- **Context:** The three-sitting security audit (sitting 1 read the code, sitting 2 attacked a running local copy)
  produced a private register of findings. Sitting 3 repairs them, highest value first, each as a small change with
  a test that proves the rule now holds. The repository is public, so the fixes themselves become public; the tool
  is pre-pilot, with no real students, and the bugs are already in the public code, so closing them in the open is a
  net improvement. The findings' own exploit detail stays in the owner's private papers, never in the repository.
- **Decision — how repairs are published:** public text (commit messages, test titles, comments, this log,
  `PROGRESS.md`) states the rule the code now enforces and the requirement ID, never how to find, trigger or exploit
  what was wrong, and never a finding that is not yet fixed. The private register maps each commit to its finding.
  One commit per repair; a new behaviour gets a test that fails before the change and passes after it.
- **Decision — the first step's behaviour changes:**
  - **A saved activity never changes owner, and a save cannot resurrect a deleted one.** `PrismaContentStorage.addContent`
    sets `ownerUserId` only on the path that creates a row (no ID given). With an ID it updates the existing row
    through `contentUpdate.ts` and answers 404 `content-not-found` when there is none, instead of re-creating it
    under the saver (H5P-006). Every caller that creates passes no ID. An ID comes with the editor's save of an
    existing activity, and with the second write Lumi makes inside one save when it has moved files
    (`ContentStorer.addOrUpdateContent`): that write names the row the same save has just written, for a new
    activity and for a copy alike, so the row exists in every case.
  - **A delete runs under the activity's write lock and is audited.** `ContentDeleter` (built with the save gate in
    `contentRouteGuards.ts`) holds the same `ContentWriteLock` as save and publish (D-074), so a delete and a save of
    one activity no longer interleave, and writes one `content.delete` audit event (actor, owner's `User.id`, the
    status it had; no title, DATA-007). The new audit action is added to the data inventory.
  - **Cookie names are matched byte for byte.** `parseCookieHeader` trims only SP and HTAB around a pair, not every
    Unicode space, so a name that differs from a cookie's name by another space character is a different name and
    is ignored (AUTH-003). The trim is one pass over the pair, so parsing takes time in step with the header's
    length. The written cookies are unchanged.
- **No spec change.** These restore behaviour the specs already require (H5P-006's permission matrix, AUTH-003's
  cookie rules); they are repairs, not new features. Later steps are logged in `PROGRESS.md` when they are made.
- **Amendment (2026-11-20, the re-check of the first step):** the cookie trim is one pass over the pair, and a test
  holds its time to the header's length; the sentence on which callers pass an ID is corrected (Lumi's second
  write); the data inventory names `content.delete` beside the co-author events as holding a staff `User.id`; and
  the wording of this entry, of `PROGRESS.md` and of the cookie parser's comments was brought in line with the
  publishing rule above.
- **Amended (D-181, D-182, 2026-12-01):** a delete now archives the activity, and only the removal job removes it 30
  days later, under the same write lock and with the same `content.delete` event, without an actor (`PROD-016`).
  «A saved activity never changes owner» still holds for every save; an admin's hand-over on the admin page is the
  one way an owner changes (`PROD-017`).

### D-118 · Security repairs, step 2: how uploaded packages and files are read
- **Context:** The second step of the repairs D-117 describes. It concerns the paths that take a file from an
  author: the package import, the multipart reader and the SVG style rules. No spec changes: SEC-001, SEC-003 and
  SEC-005 already require what follows.
- **Decision — one reader for a package (SEC-005, SEC-003).** A package is read only through
  `security/zipEntryGuard.ts` (yauzl, with its size validation): by the archive check, by the manifest reader, by
  the library secret scan, and now also when Lumi unpacks it. `h5p/libraries/checkedPackageReading.ts` replaces the
  two Lumi 10.0.4 functions that open a package themselves (`PackageImporter.extractPackage`, which is static, and
  `PackageValidator.prototype.validateFileSizes`); Lumi goes on working on the unpacked folder. What is unpacked is
  what was checked: the same entries under the same names (a backslash in an entry name is a folder separator, as
  the archive check reads it), an entry must unpack to exactly the size it declares, the total limit is counted
  while writing, and the file is closed afterwards whatever happens. An entry that cannot be read, or whose name
  is at once a file and a folder of the package, is 400 `upload.archive.unreadable`; a failure of the disk or of
  the temporary area stays a server error. Lumi's choice of entries is kept (`content/`, the library folders, `h5p.json`; no
  file whose name starts with `.` or `_`), and an ordinary package unpacks to the same files as with Lumi's own
  function (tested). `test/h5p/upstream/lumiPackageReading.test.ts` pins the two places where Lumi opens a package,
  so a Lumi upgrade that adds a third fails there. Not chosen: a patch of Lumi's files in `node_modules` (not
  reproducible), or a second check of the unpacked folder (it keeps two readers and checks late).
- **Decision — every reader lets go of the package (SEC-005).** An entry is read only through `readEntryBytes` or
  `openEntryStream`; a stream that fails is destroyed, so closing the package always frees the file. A refused or
  failed import therefore leaves no open file and no upload folder (`test/http/packageImportOpenFiles.int.test.ts`).
- **Decision — a package's file references follow the storage's name rule (SEC-005).** Lumi stores a file that the
  package carries under the spelling of its reference in content.json. Such a reference must be a name
  `assertSafeObjectName` accepts (no empty or `.` segment, no control character); otherwise the import answers 400
  `upload.archive.unsafePath` before anything is unpacked. A reference to a file the package does not carry, a web
  address and an empty reference are judged as before: nothing is stored for them. Not chosen: a `sanitizeFilename`
  on the storages, which would rename authors' files silently and change the names D-092's guards compare. Both S3
  stores also close the data they were handed when they refuse a name (`keyForUpload`).
- **Decision — a broken upload is cleaned up at once (SEC-005).** When a multipart request fails part-way,
  `readMultipart` stops the file being written before it waits for the write, then removes the folder and answers.
  At start the server removes its own folders in the temporary area (`hvli-upload-*`, `hvl-svg-*`) that are more
  than an hour old, which a run that was stopped in the middle of a request left behind
  (`http/staleUploadFolders.ts`); no other folder is touched, and a failure there never stops the start.
- **Decision — `url()` in SVG style text is found by a one-pass scanner (SEC-001).** `security/svg/cssUrlScan.ts`
  replaces the single pattern in `svgRules.ts`. It reports exactly the functions the pattern reported (tested on
  every text of up to five grammar pieces), so which style texts are kept, rewritten or refused does not change;
  the time of `findCssViolation` and `neutraliseCss` now grows in step with the length of the text.
- **Consequences:** Nothing changes for an ordinary package or picture. A package with a damaged or mis-declared
  entry is answered with the "unreadable archive" message, and one whose content.json names a carried file with a
  `./`, an empty segment or a control character with the "unsafe path" message. `lumiInternals.ts` now also loads
  Lumi's `PackageImporter` and `PackageValidator`; a Lumi upgrade that moves them fails at start.
- **Amendment (2026-11-28, D-155):** the one-pass scanner for `url()` in SVG style text is removed with the SVG
  cleaning, and the start-up sweep looks for `hvli-upload-*` folders only. The other decisions of this step
  stand.

### D-119 · Security repairs, step 3: the SVG cleaning runs in a worker thread, within limits
- **Context:** Making an uploaded SVG safe (D-044) parses the author's text into a document twice with the HTML
  parser and once as XML. How long that takes, and how much memory it needs, depend on the text and not only on its
  size, which D-044 limits to 5 MB. The server answers every request on one main thread, so the cleaning must not
  run there, and it must end. SEC-001 is unchanged; this is how its sanitiser is run.
- **Decision:** The steps (`security/svg/svgPipeline.ts`, the same four in the same order) run in one worker thread
  (`svgCleaningWorker.ts`), started with the server and kept ready. `security/svg/SvgCleaner.ts` hands it one file
  at a time and holds it to three limits (`SVG_CLEANING_LIMITS`):
  - **Time: 5 seconds for one file** (the owner's choice, 2026-11-20). Past it the worker is stopped, the file is
    refused with the new message `upload.file.svgTooComplex`, and the next file gets a new worker.
  - **Memory: 512 MB of heap for the worker**, enforced by Node (`resourceLimits`). Past it the same happens.
  - **Waiting: 20 seconds for a turn.** A file that waits longer is refused with the new message
    `upload.file.svgCheckBusy` ("try again in a moment", like `upload.file.scanUnavailable`) and is never cleaned,
    so requests cannot pile up behind a slow file. A worker that is not ready within 30 seconds is treated the same.
  The folder of Lumi's temporary copy is made and removed by the main thread, after the worker has answered or has
  stopped, so a stopped worker leaves nothing in the temporary area. The worker loads the TypeScript sources with
  the server's own loader (tsx, named by its file), and is `unref`ed once it runs, so it never keeps a stopping
  server alive. A worker that cannot start is logged at start (`the SVG cleaning worker did not start`); SVG
  uploads are then refused or fail, never stored unchecked.
- **Why limits on time and memory, and not on the file's shape:** a count of elements or of nesting depth, taken
  from the text, does not bound the work, because the HTML parser decides what document a text becomes. Time and
  memory bound it whatever the text holds, and the main thread is free meanwhile.
- **Why a worker thread and not a separate program:** a thread can be stopped at once and its memory is limited by
  the runtime; it ends with the server by itself, needs no extra capability in the hardened container, and no
  second copy of the configuration. A separate program would add start-up, signals and orphans to look after.
- **Consequences:** An ordinary SVG is cleaned exactly as before (tested: the worker's output equals the steps'
  output in the calling thread, and every existing SVG test runs through the worker). A drawing that takes longer
  than 5 seconds to clean is refused with a message that says what to do (simplify it, or save it as PNG); where
  that point lies depends on the server's speed. One file is cleaned at a time, so many large SVGs sent at once
  wait for each other, at most 20 seconds each. The server process uses about 90 MB more while the worker is idle
  and up to 512 MB more while it cleans one file (`docs/ops/docker.md`). The folder prefix `hvl-svg-` now belongs
  to `SvgCleaner.ts`; D-118's start-up sweep looks for it there.
- **Amendment (2026-11-20): the memory limit is held twice.** Node's limit for a worker thread is not in force
  when the process is started with a heap flag (`--max-old-space-size`, on the command line or through
  `NODE_OPTIONS`): V8 then gives every thread the process's limit. Operations often set that flag, so the limit
  must not depend on its absence. While a file is being cleaned, the main thread asks the worker for its heap use
  every 50 ms (`worker.getHeapStatistics()`, answered within milliseconds also while the worker is busy) and stops
  it past the limit (`security/svg/svgCleaningLimits.ts`, which now also holds the numbers and the folder prefix
  `hvl-svg-`). A test starts a process with the flag and checks that a file past a small limit is refused.
- **Superseded by D-155 (2026-11-28):** SVG is not accepted any more. The worker thread, its limits and the
  messages `upload.file.svgTooComplex` and `upload.file.svgCheckBusy` are removed.

### D-120 · Security repairs, step 4: limits on a learner's saved state and on what an author sends
- **Context:** H5P-005 keeps a learner's answers so that a reload resumes them, and SEC-005 limits the size of one
  upload. Neither said how much state one learner may keep, how often it may be saved, or how many files one person
  may send. For the ten content types a real activity keeps exactly one state per learner, activity and course:
  h5p.js saves data type `state` for sub-content `0` (H5P core 1.28, `H5P.setUserData(contentId, 'state', …)`),
  every five seconds while the activity is open; none of the ten libraries saves any other. No spec change.
- **Decision — the names of a state (H5P-005).** The state route accepts data type `state` only and a sub-content
  ID that is `0` or a UUID; any other name is 400, for reads and writes, before the storage is asked.
- **Decision — how much one learner may keep (H5P-005).** Per learner, activity and course: at most 20 states,
  each at most 512 KB, together at most 1 MB (`h5p/storage/learnerStateLimits.ts`), counted as the stored JSON
  text. A state past a limit is 413 and stores nothing. A write counts and stores in one transaction that first
  takes a lock for that learner, activity and course (`pg_advisory_xact_lock`), so writes at the same moment
  cannot pass the limits together; it holds the activity's row in share mode as before (D-093). Replacing a stored
  state counts only the difference, and deleting one (`data=0`) is never refused.
- **Decision — how often (H5P-005).** 60 saves a minute per learner and activity, counted in Redis before the body
  is read; past it 429 `hvl:rate-limited` with `Retry-After`. h5p.js ignores a refused autosave, so a learner at a
  limit keeps what was saved before and sees nothing.
- **Decision — what a page load reads (H5P-005).** The player's preload reads only states marked `preload` (all
  that Lumi's one caller keeps), at most 20 rows, the main state first, and passes on at most 1 MB in all,
  whatever the table holds.
- **Decision — what one author may send (SEC-005, SEC-001).** 120 editor file uploads and 20 package imports per
  author in ten minutes, counted before the body is read; past a limit 429 `hvl:rate-limited` with `Retry-After`
  (`http/h5pRouteLimits.ts`). And an author whose SVG files were refused as too complex (D-119) three times in ten
  minutes gets the same answer for further SVG files until the ten minutes end: the cleaning worker takes one file
  at a time, and this keeps one person from holding it. Other files and other authors are not affected.
- **Why these numbers:** each is far above what the player and an author at work send (one state of a few
  kilobytes, twelve saves a minute per open tab, a handful of files), and low enough that one person's worst case
  is small: 1 MB per activity and course, and a bounded number of requests that reach the disk, the scanner or the
  cleaning worker. They are constants, changed by a new decision, not settings.
- **Consequences:** Nothing changes for an ordinary learner or author. The counters are four new Redis keys with a
  number under an account ID (and an activity ID for saves), listed in `docs/privacy/DATA-INVENTORY.md`. Every
  state write now runs in a transaction with one extra indexed count. The limits are not applied to states stored
  before this step; the preload bounds what such rows can cost.
- **Amendment (2026-11-28, D-155):** the limit for an author's SVG files refused as too complex is removed
  with the cleaning, and so is its Redis counter (`hvli:svg-too-complex:`). The limits on editor uploads and
  package imports stand.

### D-121 · Security repairs, step 5: limits on stored xAPI statements and on what insight lists from them
- **Context:** LTI-011 stores the player's statements with DATA-012's minimal fields, 120 a minute per learner and
  activity (D-115), and insight (INS-001 to INS-006) is built from the stored rows. Three things had no bound: the
  `subContentId` of a part's answer was any text of up to 64 characters from the learner's browser, and INS-002
  listed every `subContentId` it found; nothing limited how many statements a learner may add over time; and the
  replay rule (D-115) read back every stored row of the batch's page loads. No spec change.
- **Decision — a part's answer is stored only under a UUID (LTI-011, DATA-012).** H5P's sub-content IDs are UUIDs.
  `classifyXapiItem` discards a part's `answered` whose sub-content ID has any other shape, counted as `invalid` in
  the batch's log line like an item that fails the contract. The contract's item schema is unchanged.
- **Decision — a limit per day beside the one per minute (LTI-011).** 3 000 statements per learner and activity in
  24 hours (`XAPI_STATEMENTS_PER_DAY` in `xapi/XapiRateLimit.ts`), a second fixed window in Redis that only
  batches the minute's limit allowed are counted in. Past it the batch is refused whole with 429 and
  `Retry-After`, as past the minute's limit. A learner at work sends about 22 statements a minute at most (probe
  P1), so a long working day stays far below it.
- **Decision — the replay rule reads a window (DATA-012).** `XapiStatementStore.replayHistory` reads the learner's
  latest 500 rows for the activity, newest first, in one query the `[learnerKey, contentId, timestamp]` index ends
  after the window, and takes the rule's facts from them. The rule (`xapiReplayRule.ts`) is unchanged and gets
  the same facts as before for any learner with fewer than 500 rows since their latest result. Beyond the window
  a page load reads as having no stored answer and a result as not stored, which can at most store a repeated
  result once more or drop one after 500 other statements; neither is reachable by normal use. Not chosen: a query
  per page load (it must look through all the learner's rows when a page load has no result), or a new index on
  `attemptId` (a migration for a case the window already bounds).
- **Decision — insight lists a question outside the current content only for k learners (INS-002, INS-006).** A
  `subContentId` that is not in the activity's current parameters (a question of an older version) is listed only
  when at least *k* learners answered it, most learners first, and at most 50 of them (`MAX_UNLISTED_ITEMS` in
  `insight/aggregate/itemDifficulty.ts`). So one learner's statements can neither add a row to a teacher's view
  nor put an ID of their own choosing in it. Questions of the current content are listed as before, with their
  counts suppressed below *k*.
- **Consequences:** Nothing changes for an ordinary learner or teacher. One new Redis counter
  (`hvli:xapi-day:<userId>:<contentId>`, a number, 24 hours), listed in `docs/privacy/DATA-INVENTORY.md`. A view of
  an older version no longer lists a question that fewer than *k* learners answered; its cells were suppressed
  already.

### D-122 · Security repairs, step 6: one insight view reads at most 200 000 stored statements
- **Context:** INS-001 to INS-005 are counted in the server from the stored rows of one activity, version, context
  and period (D-106), and INS-009's CSV is the same view. The read was one query for every row of the scope,
  whatever their number. No spec change.
- **Decision — a view covers at most 200 000 stored statements (INS-001, INS-009).**
  `insight/data/readInsightStatements.ts` first asks the database whether the scope holds more than
  `INSIGHT_READ_LIMITS.maxStatements` rows, in time order on the `[contentId, contextId, timestamp]` index and
  without a row leaving the database. A scope that does is refused (`InsightScopeError`, `viewTooLarge`). The
  number: a course of 1 000 students who each do a 50-question activity three times stores about 150 000.
- **Decision — below the limit the rows are read in pages.** 10 000 rows at a time, each page starting after the
  last row of the one before by the order's own columns (`timestamp`, then `id`), and made into the aggregators'
  statements as they arrive, so the server never holds more than one page of stored rows. The numbering of
  learners and page loads continues across pages, so the view is the same as from one read.
- **Decision — the API answers 422 `insight.viewTooLarge`, and the tab says what to do.** A status of its own, so
  the web app can tell this refusal from a query the activity cannot answer (400). The Innsikt tab shows «Denne
  perioden har for mange svar til at innsikta kan visast samla. Vel ein kortare periode …» as an alert and keeps
  the period, version and course choices, also when the first view is the one refused. The view and the CSV export
  share the answer. A refused view is not audited, like the other refusals: nothing was shown.
- **Measured (2026-11-20, the development container):** a view of exactly 200 000 statements of 1 000 learners
  took about 1 second and about 100 MB of heap above the idle server, and completes with Node's old-space limit
  at 128 MB; refusing a scope of 2 000 000 statements took about 50 ms and no measurable memory.
- **Consequences:** Nothing changes for a view within the limit. A period over it shows no view until a shorter
  one is chosen. The contract documents 422 for `getInsight` and `exportInsightCsv`. New texts in nn, nb and en:
  `insight.viewTooLarge` (server) and `insight.tooLarge` (web).

### D-123 · Security repairs, step 7: a save stores only what the semantics describe; three more types refused as sub-content; production runs with the web app
- **Context:** SEC-008 has content parameters cleaned by their semantics on save, H5P-002 (c) keeps
  `H5P.DragQuestion` out of sub-content, and LTI-006 shows the player inside the web app's page (`/app/play`).
  Lumi's `SemanticsEnforcer` cleans text fields and checks sub-content; its own source lists removing the keys the
  semantics do not name, and checking the other values, as not yet done. H5P's PHP validator
  (`H5PContentValidator`) does both before content is shown. The owner decided two questions on 2026-11-21 (the
  fourth and fifth decisions below).
- **Decision — on every save the parameters are fitted to their semantics, as H5P's validator does (SEC-008).**
  `h5p/semantics/semanticsConformance.ts` runs at the end of `SubContentPolicy.enforce`, so for a new activity, an
  edit, a copy and a pattern alike. It removes every key a field list does not name: in a library's parameters
  and in a group; a sub-content entry keeps `library`, `params`, `subContentId`, `metadata` and its field's
  `extraAttributes`; a file value keeps H5P's keys for its kind (`fileValueConformance.ts`). A `subContentId` is
  kept only when it is a UUID. A number is a finite number within `min` and `max` (a numeric string becomes a
  number), a boolean a boolean, a select one of its options, a file's `mime` a plain `type/subtype` and its sizes
  numbers. What does not fit is removed, not refused: content from other H5P systems and from older library
  versions carries harmless leftovers, and H5P's own validator removes them too. How many keys and values a save
  lost is logged, never what they held.
- **Decision — a single-field group has one stored form (SEC-008).** H5P's editor stores such a group as the
  field's value, and its player reads it so. Lumi's `ContentScanner` also reads an object with a key named like
  the group as the group itself. `paramsWalker.ts` now reads every single-field group as its field, so a list
  there must be a real array, and refuses a value Lumi would read the other way (400 `hvl:invalid-params`).
- **Decision — refusals first, fitting last.** The refusals of D-039 (a library a field does not offer, a
  `library` value under a key no field names, an unsafe file path wherever it sits, nesting that is too deep) are
  unchanged and run before anything is removed, so a refused save is left as it came.
- **Decision — three more types are not accepted as sub-content (H5P-002; the owner, 2026-11-21).** The
  containers among the ten offer nine installed types beside the ten. Six stay, because the project already
  adapts and checks them (the feedback prefixes, the validator's rules): `H5P.TrueFalse`, `H5P.SingleChoiceSet`,
  `H5P.MarkTheWords`, `H5P.Summary`, `H5P.MultiMediaChoice` and `H5P.Dialogcards`. `H5P.AudioRecorder` (records
  the learner's voice), `H5P.TwitterUserFeed` (loads a third party's content) and `H5P.Questionnaire` (a survey
  with free-text answers) join `H5P.DragQuestion` in `EXCLUDED_SUB_CONTENT`: no library field offers them in the
  editor, and a save that carries one is refused with 403 `hvl:sub-content-not-allowed`. The libraries stay
  installed. Spec 01 §3 says so.
- **Decision — production runs with the web app (LTI-006; the owner, 2026-11-21).** `productionChecks.ts`
  refuses `WEB_APP=off` under `NODE_ENV=production`, named or left at its default, as it refuses `dev`. `off` and
  `dev` stay for tests and development. The image and `deploy/compose.app.yml` set `prod` already.
- **Verified:** the example activity of each of the ten types and every pattern skeleton (nn, nb and en) pass the
  fitting with nothing removed or changed, with one exception. BranchingScenario's editor writes a `contentId`
  into each content node, which its semantics do not name; the player numbers the nodes itself when it starts,
  so the key goes like any other.
- **Consequences:** An activity that holds one of the three refused types as a piece still plays, and must have
  the piece taken out before it can be saved again. A production deployment with `WEB_APP=off` no longer starts,
  and says why. Text PostgreSQL cannot store (PROD-012) no longer refuses a save when it sits in or under a key
  no field names: it goes with the key. No new stored data.

### D-124 · Security repairs, step 8: the player and the editor are handed fitted content, whatever the stored row or the package holds
- **Context:** D-123 fits the parameters to their semantics on every save. Content also reaches a browser without
  passing a save: the player reads the stored row, the editor reads it when an activity is opened, and an uploaded
  package's content.json goes to the editor before anything is saved. H5P's own server software fits content each
  time it is shown or edited, and hands the editor text in the form of PHP's `htmlspecialchars` (a double quote as
  `&quot;`); H5P's editor writes a text field's value straight into `value="…"` on that assumption. Lumi stores a
  plain `"` in text and hands rows over as they are.
- **Decision — fit when read; stored rows are not rewritten (SEC-008, H5P-004).** `h5p/semantics/playedParams.ts`
  wraps the player's `render`: every model's `jsonContent` goes through D-123's fitting. Nothing else is judged
  again: text was cleaned when the row was saved, and no sub-content is refused, so what could be stored still
  plays. Rewriting the rows once was not chosen: it needs an operator's step at each deployment, and a row
  written later by other means would escape it. Fitting when read needs neither, costs one walk over cached
  semantics, and the row is fitted for good at its next save.
- **Decision — the editor's form is handed cleaned content (SEC-008, SEC-005, H5P-006).**
  `h5p/semantics/editorFormParams.ts`, put on the editor's `getContent` and `uploadPackage` by
  `h5p/editorFormReads.ts`: the parameters are fitted, every text field is cleaned by the save's rules, what the
  "Rights of use" dialog renders is cleaned and an unsafe file path refused. In every text field that is not rich
  text, and in title data (`metadata`, `copyright`), `"` is written `&quot;` and `'` `&#039;`, as the editor's own
  `htmlspecialchars` writes them. A save reads both forms alike, so what is stored does not change. No
  sub-content is refused here: an activity or a package with a type the save refuses still opens, and the author
  can take the piece out.
- **Decision — an import whose content cannot be read is a 400 (PROD-012).** `h5p/libraries/packageContentCheck.ts`
  walks the content of a non-admin's package by its semantics before Lumi's importer does. Content whose values
  do not have the JSON types Lumi's scanners assume is refused with `hvl:invalid-params`, where Lumi's walk ended
  with a TypeError.
- **Verified:** BranchingScenario's editor opens and saves its example with and without the `contentId` D-123
  removes (the same five nodes, no error). A label with a double quote, cut off at the quote before, is shown
  whole in the editor, and so is the title.
- **Consequences:** A text with a quote is no longer cut off when an activity is opened for editing. A row that
  cannot be read as its semantics describe, which the editor's save never stores, fails to play or to open with
  400. No new stored data.

### D-125 · Security repairs, step 9: a web-app page is framed by nothing, the player frames only outside media, and three controls ask first
- **Context:** Since D-070 a page of our own origin could frame any other page of ours: web-app pages were sent
  with `frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN`, and H5P pages with `frame-src 'self'`. The H5P
  player is a page of our own origin, and what it shows is content that authors made. On the activity page three
  controls acted on a single press: «Gjer om til utkast», «Fjern» for a co-author and «Ta ut av innhaldsbanken».
  A page of ours shown inside an activity would put those controls under whatever the activity draws over them.
  D-123 and D-124 keep content from carrying a frame of its own; this step does not rest on that.
- **Decision — a web-app page is framed by nothing (DATA-011, LTI-003).** `web/webRoutes.ts` sends every web-app
  page without a Canvas launch with `frame-ancestors 'none'` and `X-Frame-Options: DENY`. Nothing of ours shows
  such a page in a frame: the web app frames the H5P player and editor, never the other way round. A page with a
  launch (`/app/*`) keeps its rule: our own origin and `CANVAS_ORIGINS`, and no `X-Frame-Options`. The H5P pages
  and the server's own message pages keep `frame-ancestors 'self'`, because the web app shows them in its frames;
  they hold no control that changes an activity's status, authors or listing.
- **Decision — the player frames only outside media (DATA-011).** `http/h5pPageCsp.ts`: a player page's
  `frame-src` lists `EXTERNAL_MEDIA_ORIGINS` only, and is `'none'` when there are none. The editor page keeps
  `'self'`. The frames H5P builds itself start from an empty page it writes into, which `frame-src` does not
  refuse. This replaces D-070's `frame-src 'self' <EXTERNAL_MEDIA_ORIGINS>` for the player page.
- **Decision — three controls ask before they act (PROD-007, UD-006).** `components/ConfirmDialog.tsx`, built on
  the existing `Dialog` (focus moves in, Escape closes, focus returns to the control): a question as the heading,
  one sentence on what follows, the action and «Avbryt». It is used by «Gjer om til utkast»
  (`features/activity/CheckPanel.tsx`), by «Fjern» and «Fjern meg» in the co-author list
  (`features/sharing/CoAuthorSection.tsx`) and by «Ta ut av innhaldsbanken»
  (`features/sharing/BankUnlistButton.tsx`). The first press sends no request; «Avbryt», «Lukk» and Escape send
  none either. Publishing and listing already asked (their dialogs carry the check's result and the conditions).
- **Why both.** The framing rules are enforced by the browser, header by header. The question is ours, and holds
  whatever a browser does with a header and whatever a later change does to one. Either alone would do; an
  activity going back to draft in the middle of a course is worth two.
- **Verified:** the ten real content types play with the tighter `frame-src`, interactive video and course
  presentation included. In a browser, a web-app page put in a frame by a page with the player's policy is refused
  by `frame-src`, and by a page with the editor's policy by `frame-ancestors 'none'`; opened directly it loads.
  Each question passes the axe scan, and the «Fjern meg» journey is answered by keyboard alone.
- **Consequences:** A web-app page can no longer be embedded in any page, ours or another site's. An activity
  cannot embed another page of this service in a frame; embedding goes through the content types' own
  sub-content. The three actions take one more press. No new stored data.

### D-126 · Security repairs, step 10: one activity's parameters have a size limit, checked before anything reads them
- **Context:** SEC-005 limits files and packages. The parameters of an activity (content.json) and its metadata
  were bounded only by the size of the request, 20 MB. Every step of a save reads them, and each was written for
  content an author makes in the editor: the example activity of each of the ten types is 2 to 15 kB with at
  most 350 values, and a very large real activity is around 1 MB. Some steps take time that grows with the
  square of what they read. htmlparser2 12.0.0, which sanitize-html (Lumi's cleaning and ours) and our own text
  reading parse with, keeps the open tags in a list it adds to at the front, so a text whose tags are never
  closed costs the square of its length. Lumi's pattern for a library and its version, `/.+ \d+\.\d+/`, tries
  every start for every space. Our comparison of two text lists compared each item with every item, and the
  trim of a drag word's trailing white space used `/\s+$/`.
- **Decision — the limits (SEC-005, PROD-012).** `h5p/semantics/contentBudget.ts`, for the parameters and for
  the metadata of one activity: 4 000 000 characters in all strings and keys together; 200 000 values (objects,
  lists and leaves); one string 200 000 characters, with at most 100 tags open at once; a key 256 characters; a
  string under a key named `library` 255 characters. One iterative pass that stops at the first limit passed.
  Past a limit the answer is 400 `hvl:content-too-large`, with a message in nn, nb and en that says whether the
  activity as a whole, one text's length or one text's formatting is the reason, and nothing from the content.
- **Decision — open tags are counted by the parser itself.** `h5p/semantics/markupDepth.ts` feeds the text to
  htmlparser2 in pieces of 2 048 characters, counts the tags it opens and closes, and feeds no further piece
  once the limit is passed. The count is therefore the parser's own (a `<p>` it closes by itself and a `<br>`
  count as it treats them), in this version and in a later one, and counting costs time that follows the
  text's length.
- **Decision — checked first, at every door.** `http/routes/contentSaveBodies.ts` reads the body of a save, of
  «Lagre som ny versjon» and of the editor's paste check (`action=filter`, where Lumi cleans what it is sent),
  and checks the limits before the publish gate's validator, the sub-content policy or Lumi read anything.
  `SubContentPolicy.enforce` checks them on every save, the server's own included. `packageManifest.ts` checks
  the content.json of an imported package, `editorFormParams.ts` what the editor's form is handed. A save
  request is at most 6 MB, where it was 20 MB.
- **Decision — a list holds at most its field's `max` (SEC-008).** The fitting of D-123 cuts a longer list to
  `max`, as H5P's own server software does (`validateList`); the editor never adds more. H5P.InteractiveBook's
  `chapters` (50) and H5P.Blanks' `questions` (31) are such lists. A long list is written back item by item: a
  list of 150 000 numbers ended the save with a RangeError before.
- **Decision — three steps read long input in time that follows its length (PROD-013, H5P-002).**
  `libraryReferences.ts` tests for a library and its version with `/[^\n\r  ] \d+\.\d/`, which
  matches exactly when Lumi's pattern does; Lumi's own copy only ever reads 255 characters. `structuralChange.ts`
  compares two text lists through a set. `answerMarkup.ts` trims with `trimEnd()`. A stored version past the
  limits is not compared by `LearnerStateGate`: the save counts as structural, so the author is asked before
  saved progress is reset.
- **Why these numbers.** Four times the largest activity we expect, and small enough to measure. The largest
  content inside the limits (nineteen texts of 200 000 characters, each with 100 tags open throughout) is
  measured by the limit pass in 0.17 s, cleaned by sanitize-html in 0.5 s and saved through the route in about
  1.4 s (1.1 s without the check). One text of 200 000 characters whose tags are never closed took 0.37 s to
  parse; the limit pass refuses it in 2 ms.
- **Verified:** the example activity of each of the ten types is inside every limit, at less than a hundredth
  of the largest size; the new pattern agrees with Lumi's on a table of values and on 300 000 random strings.
- **Consequences:** Content brought in from elsewhere with one text over 200 000 characters, or with more than
  100 tags left open in one text, is refused with a message; the H5P editor produces neither. A list past its
  `max` loses the items after it when saved. No new stored data.

### D-127 · Security repairs, step 11: the validator reads only content within the limits, in time that follows its size; a slow pattern is a lint error
- **Context:** D-126 keeps content past the limits from being stored. The validator (UD-020) reads the stored row
  for the findings list, on publishing and for every activity in the mappe, and the submitted form when a
  published activity is saved. A row can be written by other means than a save. Inside the limits, two rules took
  time that grew with the square of what they read: V-LINK-TEXT trimmed a link text with a pattern that tried
  every start in a run of punctuation, and PED-H10 went through all nodes once for each chapter of an Interactive
  Book. Several rules parsed texts that the walk had parsed already, and the validator builds a path for
  everything it reads.
- **Decision — a guard where the validator is wired (UD-020, SEC-005, PROD-003).** `content/boundedValidator.ts`
  wraps the validator in the publish flow's dependencies (`content/publishingDeps.ts`, which `createApp` builds
  them with): parameters or metadata past a limit of D-126 are answered with exactly one finding, `V-SIZE`, an
  error at the path of the activity as a whole, with a message in nn, nb and en, and the validator is not called.
  The findings list, publishing and the save of a published activity share the guard, and the mappe lists the
  finding, so it never shows an unchecked activity as one without findings. The guard lives outside
  `src/validation`, which imports nothing but itself (D-073); no rule file produces `V-SIZE`.
- **Decision — one more limit (amends D-126).** `CONTENT_LIMITS.pathCharacters`: the paths of all values of one
  activity together are at most 50 000 000 characters, a path counted as its keys and indices with their
  separators. It bounds the memory the paths of one check can take. The example activity of each of the ten types
  has at most 14 000.
- **Decision — two rules read in time that follows the size of what they read (UD-021, PED-020).**
  `rules/linkTextRule.ts` finds the punctuation around a link text by stepping over its characters once from each
  end. `rules/chapterInteractionHint.ts` tallies every chapter of a book in one pass over the nodes after it,
  which come in pre-order. The verdicts are the same.
- **Decision — one validation run parses each distinct text once (UD-020).** `richText.ts` has a reader that keeps
  what it has parsed; `rule.ts` builds a scope with one reader per run (`ruleScope`), the walk reads through it,
  and every rule and helper reads through its scope. Nothing is kept between runs, so the validator stays pure.
- **Decision — a slow pattern is a lint error (NFR-004, NFR-002).** `eslint-plugin-regexp` 3.3.3, a development
  dependency (four packages, MIT), with `regexp/no-super-linear-move` and `regexp/no-super-linear-backtracking` as
  errors for `apps/server/src`, `apps/web/src` and `packages/*/src`. It found five places, each rewritten to give
  what it gave before: the slashes at the end of the Groups API URL, the hyphens and dots at the ends of a copied
  file name, the tip of a drag word in insight, the backslashes in front of quotes in the build-secret scan
  (`(?<!\\)` lets a match begin only where a run begins) and the end of a JSON error message. No exception was
  needed.
- **Why the validator runs in the server's own process still.** With the limits and these changes, the guard and
  the validator together take at most about a third of a second on content inside the limits: nineteen texts of
  200 000 characters 0.13 s, 20 000 small texts with a finding each 0.33 s, a book of 50 chapters with 400 texts
  each 0.34 s. A worker would add a queue and a second wiring of the validator for that much work.
- **Verified:** every rule fixture gives the findings it gave (the rule tests), and no fixture has a text parsed
  twice. The five rewritten functions and the link-text rule were compared with the earlier code on lists of
  inputs and gave the same. A book with 2 000 chapters of ten texts went from 2.7 s to 0.2 s, and a link text of
  199 000 punctuation marks is judged in 9 ms.
- **Consequences:** A stored activity past the limits shows one finding on «Sjekk og publiser» where it showed
  the validator's own. A new development dependency. No new stored data.

### D-128 · Security repairs, step 12: limits per person on new activities, the planner and the mappe; the planner and the mappe do their work in bounded portions
- **Context:** Three things a signed-in author asks for cost the server work the author chooses the amount of. A
  new activity is a save. The planner (PED-031) read every activity of a course and built its grid by going
  through all of them once for each cell. A mappe (MAPPE-001) read up to fifty selected activities with their
  parameters in one query, checked them one after the other without a pause, and listed every finding. None of
  the three was counted per person.
- **Decision — three limits per person (PROD-007, PED-031, MAPPE-001).** Fixed ten-minute windows in Redis, with
  the counter of D-090 and D-120 (`PersonRateLimit`): 60 new activities (the editor's save of a new activity and
  the creation from a pattern count under one key; copies keep D-092's limit of their own), 120 planner
  requests, and 120 mappe previews and exports together. Past a limit the answer is 429 `hvl:rate-limited` with
  `Retry-After`, before the request is read. `http/h5pRouteLimits.ts` holds the first,
  `learningDesign/http/studioRouteLimits.ts` the other two.
- **Why these numbers.** An author at work creates a handful of activities in an hour, opens the planner now and
  then, and gets a mappe preview each time the choice of activities rests (the page waits 400 ms after a change),
  which is 30 to 50 in a busy session. The limits are several times that.
- **Decision — a planner holds at most 300 activities (PED-031).** `metadata/plannerSource.ts` reads the 300 most
  recently changed activities of the course and one more, which tells whether there are more; the answer's
  `moreActivities` says so, and the page then says how many it shows. A course has a few dozen activities.
  `metadata/plannerGrid.ts` files each activity under its outcomes and its phase in one pass: the same rows,
  cells, order and gaps as before.
- **Decision — a mappe reads and checks one activity at a time (MAPPE-001, MAPPE-002).**
  `mappe/mappeActivitySource.ts` lists the selected activities without their parameters; `MappeRenderer` then
  reads each activity's parameters, checks them and lets them go before it reads the next one's. The server holds
  one activity's parameters at a time, and each read is a pause in which it answers other requests.
- **Decision — a mappe lists the first 50 findings of an activity (MAPPE-002).** The universal design status
  still counts all errors and warnings; when an activity has more than 50 findings the status line ends with a
  sentence that says the first 50 are listed (nn, nb, en). The templates in `content/mappe/` are unchanged.
- **Verified:** a grid of 3 000 activities with twenty outcomes each took 18 s to build and takes under 2 s; the
  planner's existing table tests give the same result. The mappe's existing exports are unchanged.
- **Consequences:** An author who passes a limit waits up to ten minutes. A course with more than 300 activities
  of one author shows the 300 most recently changed in the planner. A new field in the planner's answer. Three
  new counters in Redis, each a number under an account ID (`docs/privacy/DATA-INVENTORY.md`).

### D-129 · Security repairs, step 13: a Canvas user is known per platform registration; launch input no platform sends is refused with 400
- **Context:** A person who arrives from Canvas was known by the launch's issuer and `sub`: the account by a keyed
  hash of `lti|<iss>|<sub>` (D-055), the learner pseudonym by the yearly HMAC of the same text (D-011, DATA-002).
  A platform, though, is registered by issuer **and** client ID (LTI-001), because every Canvas that Instructure
  hosts sends the same issuer (`docs/reference/canvas-platform-values.md`), and a `sub` is unique within one
  platform only. With two registrations of one issuer, the same `sub` from either would have been one account and
  one pseudonym. D-103 keeps courses apart per platform; the identity did not. Which Canvases HVL Interaktiv will
  be connected to is not decided (owner, 2026-11-21), so the rule must hold for any number of registrations.
  Separately, a login field or a launch claim holding a character PostgreSQL cannot store failed inside the
  database driver and was answered with 500 and an error line, although the sender was at fault (PROD-012).
- **Decision — the identity text names the registration (DATA-002, LTI-001).** It is
  `lti|<iss>|<client-id>|<sub>`. The client ID is the registered platform's: ltijs writes it on the stored
  launch after it validated the token against that registration, and `lti/launchFacts.ts` reads it from there,
  never from a claim. The identity hash and the learnerKey are both derived from this one text
  (`privacy/deriveLearnerKey.ts`, `auth/identity/subjectSources.ts`): at the launch, for a request that resumes a
  launch, in account linking (AUTH-005) and in the data-subject tool. Neither issuer nor client ID may contain
  `|` or a control character; `LTI_PLATFORMS` refuses one that does, so the text reads one way whatever the `sub`
  holds.
- **Why issuer and client ID, and not the platform row's ID.** They are what `LTI_PLATFORMS` says, so the
  data-subject tool derives a person's keys from what an operator knows, without a database row. They name the
  registration exactly as the row does, since the pair is unique.
- **Decision — the data-subject tool takes the client ID (DATA-008; amends D-108's input form).** A Canvas
  identity on standard input is `{"issuer": "…", "clientId": "…", "sub": "…"}`. One without `clientId` is refused
  by field name; the tool never guesses a registration.
- **Decision — nothing is converted.** HVL Interaktiv has not been used by real people through Canvas (owner,
  2026-11-21); only test data exists. A hash of the earlier text can never match a launch again, and left on a
  Feide account it would count as another person's identity from the same platform when that teacher is linked
  anew (D-063). The migration `20261121190000_lti_identity_per_registration` therefore removes the `Identity`
  rows of provider `lti`; accounts and Feide identities stay. A person who used a test Canvas gets a new account
  at the next launch, a teacher's Canvas identity joins their Feide account again at the next Deep Linking
  launch, and an ltik from before the change answers «open again from Canvas». Learner rows under the earlier
  pseudonyms go with the yearly purge (DATA-003).
- **Decision — launch input no platform sends is the sender's error (LTI-001, PROD-012, NFR-006).**
  `lti/ltiInputText.ts`: a query or form field of the login and launch routes with a control character is
  refused before ltijs reads any field; of the claims that are stored, the `sub` may hold no control character,
  and every string and key must be text the database can hold (no U+0000, no unpaired surrogate; a description
  on several lines is fine). The check runs before the deployment check and the write. The answer is 400
  `hvl:launch-malformed` with the existing «could not be opened from Canvas» page, logged as a warning with the
  fixed code and, on the launch route, audited as a failed launch (`launch-invalid`). An issuer, client ID or
  nonce that no row could hold is "not found" in `PrismaLtiDatabaseManager`, never a query.
- **Consequences:** Changing a Canvas developer key (a new client ID) gives its users new accounts and new
  pseudonyms, as a new platform already gave their courses new IDs (D-103): keep the key, or plan the change
  for the turn of the academic year. A person who uses two registrations is two learners in the counts. The
  operator of a data-subject request needs the client ID from `LTI_PLATFORMS`
  (`docs/ops/data-subject-requests.md`). One data-only migration; no new stored field.

### D-130 · Security repairs, step 14: an ltik reaches only what its launch's pages ask for; an address with an ltik counts only from our own pages
- **Context:** The ltik stands in for a cookie in the Canvas frame (LTI-003, D-058): a signed token that names
  the stored launch and lives for 24 hours. Every request with a valid ltik acted as the launch's account without
  further limit, so the token of a teacher's launch could list, create, delete and download that teacher's
  activities and change their sharing, none of which a Canvas page does. And the four pages a launch lands on
  (`/app/play`, `/lti/play`, `/lti/edit`, `/lti/deeplink`) took an address with an ltik wherever the browser came
  from, for the token's whole life: someone who followed a link carrying another person's ltik worked inside
  that person's launch.
- **Decision — a list per kind of launch, default deny (LTI-003, LTI-004, LTI-006, PROD-007).**
  `lti/ltikScope.ts` lists the methods and paths the Canvas pages ask for. `auth/requestPrincipal.ts` asks it
  for every request that carries an ltik, as a Bearer token or in one of H5P's URLs, and answers anything else
  with 403 `hvl:not-from-canvas` («this cannot be done from Canvas; open HVL Interaktiv in the portal»; nn, nb,
  en). A resource-link launch reaches the launched activity's saved state and xAPI answers and, for its author,
  the Canvas editor (H5P's AJAX, the stored parameters, the save, and the findings that block a save), insight
  and the score status of the launch's course; an ID in the path must be the launch's own activity. A Deep
  Linking launch reaches no activity route: its picker and its answer are LTI routes that check the launch
  themselves (D-061). Every launch may ask `GET /api/me` and acknowledge a notice. Routes the API contract marks
  `auth: 'none'` (D-089) answer as they do without a token. The list was drawn from what the pages were recorded
  to ask in the integration tests and the browser journeys. Each route's own role and permission checks still
  run; the list only narrows what reaches them.
- **What an ltik no longer reaches.** The list of activities; creating, deleting, downloading and copying an
  activity; publishing and unpublishing; sharing, which had no control on a Canvas page (PROD-006); the
  portal's own player and editor pages; and every activity but the launched one. These need the portal's Feide
  session. A route added later is closed to ltiks until it is listed.
- **Decision — the lifetime stays 24 hours.** ltijs fixes it, and a working day in Canvas (an author who edits,
  a learner who returns to a long activity in the same tab) needs no second launch. What a held token is worth
  is now bounded by the list.
- **Decision — an address with an ltik counts only from our own pages (LTI-003).** `lti/landingLtik.ts`, used by
  the four landing routes: when the browser sends `Sec-Fetch-Site` and it is not `same-origin`, the address is
  refused before the ltik is looked at; when the browser sends no fetch metadata, the address is accepted only
  within ten minutes of the ltik's issue. The answer is the «open it again from Canvas» page
  (`hvl:ltik-invalid`), as for any ltik that is not valid. This refuses no launch: ltijs 7 processes a launch
  only on its own second POST, which it requires to be same-origin (D-050), so the redirect to the landing page
  is a same-origin navigation, and the frames inside `/app/play` are ours. Measured in Chromium through the mock
  Canvas: every landing arrives with `Sec-Fetch-Site: same-origin` and `Sec-Fetch-Dest: iframe`.
- **Consequences:** A copied or bookmarked address with an ltik no longer opens. In a browser that sends no
  fetch metadata (Safari before 16.4), the **Rediger** tab first opened more than ten minutes after the launch
  asks for a new launch. `LTIK_QUERY_PATHS` holds only H5P's two URL shapes; the landing pages read their own
  address. Browser tests that hold an ltik arrive through `test/support/openLanding.ts`. No stored data
  changes.
- **Amendment (2026-11-25, D-141):** that ltijs requires its second POST to be same-origin held only for browsers
  that send fetch metadata; since D-141 our handler requires it of every browser, by `Origin` where
  `Sec-Fetch-Site` is missing.

### D-131 · Security repairs, step 15: the portal's login, its answers and the save gate are closed to other sites' requests and to a second spelling of an ID
- **Context:** Four small things on the portal side. Starting a Feide login replaces the session a browser has,
  and with Feide's single sign-on it needs no step from the person: a request to `/auth/feide/login` that another
  site made in the background changed the session token under the person's open pages, and a callback with
  made-up values used up the pending login, because the login transaction was taken out of Redis before its
  `state` was compared. Answers about the signed-in person carried no rule against being embedded by another
  site, portal pages kept the window handle of whoever opened them, and some H5P answers behind authentication
  had no cache rule. The publish gate on saves (D-074) took its write lock under the ID as the request wrote it,
  and stepped aside when its lookup found no activity.
- **Decision — only a page the person opened starts a login (AUTH-001, AUTH-003).** `auth/feide/loginNavigation.ts`
  reads the browser's fetch metadata. A request that is no navigation (an image, a script, a background fetch)
  is refused. A whole page that began on our own origin, in the address bar or a bookmark, or with a click by
  the person (a link in an e-mail, in Canvas, on another site) starts the login as before. Any other navigation,
  a page another site opened without a click or a frame, gets the sign-in page (`page.signIn.*`, nn, nb, en),
  whose button starts the login as a click on our own page, in the whole window. A browser that sends no fetch
  metadata is treated as before.
- **Decision — a callback uses up only its own login (AUTH-001).** `/auth/feide/callback` is taken only as a
  page navigation. It looks at the pending login first (`LoginTransactions.peek`) and consumes it, and clears
  its cookie, only when the callback's `state` is that login's; any other callback is refused and leaves the
  login in place for Feide's own answer. Consuming stays single-use (GETDEL).
- **Decision — a page asks once for the current CSRF token (AUTH-003).** When a portal request is refused with
  `hvl:csrf-invalid`, the web app's API client asks `GET /auth/session` once, repeats the request with the
  session's current token and remembers it (`apps/web/src/api/csrfRetry.ts`). The session cookie decides who
  that is; the token only proves the request came from our page, so a page of the same browser may fetch it.
  A session is still replaced at every login (D-057): a login never keeps a session ID that existed before it.
- **Decision — answers about the signed-in person are same-origin only (AUTH-003, H5P-007).**
  `ownAnswerHeaders` (`http/securityHeaders.ts`) on `/api`, `/auth/session` and every H5P route behind
  authentication: `Cache-Control: no-store`, `Cross-Origin-Resource-Policy: same-origin` and the portal framing
  rule. Portal pages send `Cross-Origin-Opener-Policy: same-origin`. LTI pages do not: Canvas frames them, and
  ltijs's Platform Storage messages go to the window that opened or holds the tool (D-050). H5P's static files
  and the signed file addresses come before authentication and keep their own rules.
- **Decision — one spelling of an activity ID (PROD-003, H5P-006).** The content routes read the ID in lower
  case (`contentIdParam`), `PublishedSaveGate` lower-cases it for its lock and its lookup, and it refuses with
  404 when it finds no activity. PostgreSQL finds a UUID in any case, so the check itself ran; what a second
  spelling got past was the lock a publish of the same activity holds.
- **Recorded, not changed — cookies from other `hvl.no` sites.** The session and login cookies have the `__Host-`
  prefix, so no other host can set or replace them. Another site under `hvl.no` can still set cookies for the
  whole domain until a visitor's requests are larger than the proxy or the server accepts; the person is then
  refused until they clear their cookies. This follows from the address, not from the code: it is in the threat
  model (T-43) and the risk analysis (ROS-07) with the two remedies that are HVL's to choose, a page at the
  proxy that says to clear cookies, or a registrable domain of its own (with Q5).
- **Consequences:** One new server page (the sign-in page), scanned with axe. A redirect to our login that
  another site makes without a click (an interstitial, a link checker) shows that page and costs one click. A
  request refused for its CSRF token costs two extra requests once. No stored data changes.

### D-132 · Security repairs, step 16: a backup counts rows at real row ends and reads file keys exactly
- **Context:** The backup tool checks its own work (D-110's backup amendment): it records each table's row count
  from the dump, and a restore compares the counts and looks for content files without an object. The counts
  were taken by counting lines of `pg_restore`'s output with `node:readline`, which ends a line at the newline
  but also at U+2028 and U+2029. A database value may hold those characters (an author or a learner pastes them
  from a word processor), and COPY's text format writes them as they are. Such a row was counted twice: the
  backup recorded a count the restore could never meet, so every restore of that backup reported a difference
  where there was none. The content-file check read the keys through `psql`'s text output, split at line ends
  and at `|`, so a key holding either was read as something else and reported as missing.
- **Decision — rows end at the newline byte only (NFR-002).** `newlineSplitter` in `tools/ops/toolProcess.mjs`
  cuts the output at the byte 0x0A and nowhere else, and decodes each line as UTF-8 after joining its chunks.
  COPY's text format writes a newline inside a value as backslash and `n`, so a newline byte is always the end of
  a row; no other character is.
- **Decision — the restore names the tables that differ (NFR-002, DATA-009).** Its summary has `differingTables`
  beside `tablesDiffering`. A table's name says nothing about a person, and an operator needs to know where to
  look.
- **Decision — keys are read as hex (NFR-002).** `missingContentFiles` asks for
  `encode(convert_to("s3Key", 'UTF8'), 'hex')` and decodes it, so no character of a file name can be taken for the
  end of a field or a row. The other values this tool reads through `psql` are table names it has checked
  against `TABLE_NAME`, counts and version numbers.
- **Verified:** a round trip of rows whose texts and JSON hold U+2028, U+2029 and U+0085, and of content files
  whose keys hold a bar and those characters: the recorded counts are the real ones and the restore reports
  nothing differing or missing. A key with a line break is checked against the database alone, because the
  storage emulator accepts no line break in a key.
- **Consequences:** A backup made before this change keeps the counts it recorded: where a text held one of the
  characters, its restore still reports that table as differing, and now names it; the next backup is right.
  The restore's summary has one more field.

### D-133 · Security repairs, step 17: the server states its mode, a reachable address keeps the key and https rules, every fault ends through the logger, and every answer has a policy
- **Context:** Three things at the server's edges rested on habit instead of a check. (1) The production start-up
  checks (D-055, D-109 and others) ran only when `NODE_ENV` was `production`, and a missing `NODE_ENV` silently
  meant `development`: an installation that lost the variable ran on a real address with every check off, the
  published example keys included, and said nothing. (2) Three kinds of fault went around the logger, which is
  the only place that removes personal data and secrets (DATA-009): a fault after an answer had begun went to
  Express's own final handler, a fault nothing caught and a failed start went to Node's own printing, and the
  debug switches `DEBUG` and `NODE_DEBUG` make libraries and Node print addresses and headers on their own. A
  start that failed after a client had connected could also leave a process that served nothing. (3) An answer
  that is not a page (a status, an error, a static file) carried no `Content-Security-Policy`, so nothing limited
  it if a browser showed it as a page.
- **Decision — the mode is stated (DOC-008).** `NODE_ENV` has no default: a missing or empty value stops the
  start with `NODE_ENV: must be development, test or production`. The same holds for the commands that read the
  whole configuration (`seed:libraries`, `privacy:purge`, `privacy:dsr`). `.env.example`, the image
  (`production`) and the local compose stack (`development`) already state it.
- **Decision — the address decides too (DATA-002, AUTH-001, LTI-001).** When `PUBLIC_BASE_URL` is not a local
  address (`localhost`, a name under `.localhost`, 127.0.0.0/8, `[::1]`), the key rules (no readable text, at
  least 16 distinct bytes, no key in two places; `config/keyStrengthRules.ts`) and the https rules (the public
  URL, Feide, the Groups API, Canvas origins, LTI platform URLs and a set `FILES_BASE_URL`;
  `config/httpsRules.ts`) hold in every mode (`config/publicAddressRules.ts`). A private network address counts
  as reachable: other machines open it. The other production checks stay with the mode, because a test
  installation may rightly lack next year's secret or a TLS database.
- **Decision — the log says which mode runs (NFR-006).** The first start line (`deployment locations`) carries
  `mode`, and a `warn` line follows when it is not `production`. The deployment checklist reads the line and asks
  for one outside check: `GET /api/docs` answers 404 in production.
- **Decision — faults end through the logger (NFR-006, DATA-009).** The app's chain ends in
  `http/lastResortError.ts`: before an answer has begun it sends the error page as before; after, it writes one
  `error` line (method and route pattern) and closes the connection, and never passes the fault on.
  `server/processFaults.ts` turns an uncaught exception and an unhandled rejection into one `fatal` line and exit
  code 1. `server/serverProcess.ts` (the former `main()`) lists a configuration problem by name on standard error
  as before, and writes any other failed start as one `fatal` line before it ends the process with exit code 1; a
  part that does not stop at shutdown is an `error` line. The logger writes to standard output synchronously, so
  the line is out before the process ends.
- **Decision — production refuses the debug switches (DATA-009).** With `DEBUG` or `NODE_DEBUG` set, production
  does not start and names the variable (`config/debugOutput.ts`). Development may use both.
- **Decision — a default policy for every answer (SEC-004, LTI-003).** `baseSecurityHeaders` sets
  `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` on every response; every page (the web
  app, the player, the editor, the LTI pages, the message pages) and every user file replaces it with its own.
  Answers about the signed-in person keep `frame-ancestors 'self'` and gain `default-src 'none'`. The server's
  own start page (`WEB_APP=off`) gets `form-action 'self'` and Feide's origin, as the web app's pages have.
- **Decision — `includeSubDomains` is a switch (LTI-003).** `HSTS_INCLUDE_SUBDOMAINS=true` adds
  `includeSubDomains` to `Strict-Transport-Security`. It is off by default: a browser then refuses plain http for
  every name under the server's host for a year, so HVL IT turns it on once it has confirmed that every such name
  is https only (deployment checklist).
- **Verified:** unit and integration tests for each rule, the entry point started as its own process (the mode in
  the first line; a taken port ends the process with one `fatal` line and no stack around it), a real process that
  fails outside any handler (one cleaned line on standard output, nothing on standard error), and the browser
  suites, which open every kind of page under the new default policy.
- **Consequences:** A `.env` without `NODE_ENV` stops the start. A development or test installation on an address
  other machines reach needs https and random keys. A production start with a debug switch is refused. A start
  that fails after a client connected now ends its process, where it could stay alive before. Test servers that
  stand in for a framed page must say who may frame it, as the real pages do.

### D-134 · Security repairs, step 18: the app container comes back and has a memory limit, the server says whether its memory fits, and work that holds memory waits its turn
- **Context:** Steps 2 to 13 gave each single thing the server does a ceiling: one upload, one SVG (D-119), one
  learner's saved state (D-120), one insight view (D-122), one check of an activity (D-126, D-127). Their sum
  and the deployment around them were left for this step. The app stack had no restart rule, so a server that
  ended its process after a fault (D-133) stayed down, and no memory limit, so one runaway process could take
  the machine. Nothing said how much memory the server may use, and nothing bounded how many insight views or
  saved states were handled at the same moment.
- **Measured (2026-11-22, the development container, Node 24.22.2 in the image):** the heap limit Node chooses
  follows the container's limit: 560 MiB at 1 GiB, 1 120 at 2, 1 728 at 3, 2 240 at 4 GiB and above, 4 288 with
  no limit on a 16 GiB machine. A process past its container's limit is stopped by the kernel with exit code 137
  and no output; past its own heap limit Node first writes «JavaScript heap out of memory». Chromium printing one
  sample mappe: 246 MB in 10 processes. The idle server: about 500 MB resident in all. A saved state at the size
  limit is a form body of about 0.9 MB; after 100 such saves and a collection the heap is back at its baseline,
  so nothing is kept after a request. While a body is read, Express's form parser makes about 6 MB of
  short-lived text from it, and the storage path about 4 MB of buffers. 150 such saves at the same moment ran a
  process with a 256 MB heap limit out of memory; through the gate below all 150 were stored, with the heap at
  most at 179 MB.
- **Decision — the app comes back and has a ceiling (NFR-007, NFR-002).** In `deploy/compose.app.yml` the app has
  `restart: unless-stopped`, `mem_limit: 5g` and `memswap_limit: 5g`; the steps that run once (buckets, migrate,
  seed) have no restart rule. The budget, in MiB: the heap limit Node chooses (2 240), the SVG worker (512), the
  server outside its heap (256), Chromium for two exports (256 + 128) and a full `/tmp` kept in memory (512):
  3 904. 4 GiB is the least that fits while Node chooses its heap; below that the heap needs
  `--max-old-space-size` (docs/ops/docker.md). `tools/deploy-check/resourceRules.mjs` holds the stack file to it,
  and the smoke test stops the server process inside the app container and waits until it answers again.
- **Decision — the server says what it has (NFR-002, NFR-006).** `server/memoryBudget.ts` writes one start line,
  `memory limits`, with the container's limit, the heap limit and what the server may use beside its heap, and a
  `warn` line when production has no limit or when the limit is below the need. It warns and does not refuse:
  the figures for Chromium and for the server outside its heap are measured estimates, and an estimate must not
  keep a working installation from starting.
- **Decision — two insight views at once (INS-001, INS-009).** `InsightService.forActivity` reads and counts a
  view inside a gate (`infra/BoundedGate.ts`, `insight/InsightViewGate.ts`): two at once, twenty waiting in the
  order they came. Past that the view and the CSV answer 503 `insight.busy` with `Retry-After: 5`; nothing was
  read, and nothing is audited. The web app shows its ordinary «could not load» message for it. The scope is
  resolved before the gate, so a refused scope takes no place.
- **Decision — eight saved states at once (H5P-005).** The save route takes a turn in a gate before its body is
  read (`http/routes/stateSaveGate.ts`): eight at once, two hundred waiting, and past that 429
  `hvl:rate-limited` with `Retry-After: 1`, the answer of the per-minute limit, which the player's autosave
  ignores. The place is given back when the response closes, however the request ends.
- **Verified:** unit and integration tests for the rules, the budget, the gates and both answers; the entry
  point's start log holds the `memory limits` line. The smoke test ran in the development container (194 s):
  inside the app container the server wrote `containerLimitMb` 5 120, `heapLimitMb` 2 240, `besideHeapMb` 1 664
  and `neededMb` 3 904 with no warning, and the app answered again after its server process was stopped (restart
  count 1). A container stopped by hand stayed stopped.
- **Consequences:** No requirement changes its meaning; NFR-002 and NFR-007 have an "Amended" line. Whatever runs
  the container in production needs its own memory limit and restart rule; the stack file is the example. On a
  very busy moment a view of insight waits a few seconds, or is asked for again. One more line in the start log.

- **Amendment (2026-11-26, D-144):** the stack's health check is held short by the same rules file
  (`tools/deploy-check/resourceRules.mjs`), and the server writes a warning when it stood still for a second or
  more (`server/eventLoopWatch.ts`). The server does not restart itself when it stands still.
- **Amendment (2026-11-28, D-155):** without the SVG worker's 512 the budget is 2 240 + 256 + 384 + 512 =
  3 392 MiB. `mem_limit` stays 5 GiB.

### D-135 · Security repairs, step 19: Next.js is pinned at 16.4.6
- **Context:** D-068 pinned `next` at 16.4.2, the first release past the three advisories its probe found.
  On 2026-11-22 `npm audit` listed seven further advisories, all moderate, for 16.0.0 to 16.4.4:
  GHSA-7qx7-33qx-rqx2 (the image optimiser), GHSA-f3mh-rxg3-f5g2 (Edge runtime routes), GHSA-pc58-hwjq-p385
  (applications that forward fetched responses), and GHSA-mfr8-8qww-v76h, GHSA-rhh4-g77r-r9qj,
  GHSA-vc7v-qv4w-wrv8 and GHSA-vvgp-ww4w-46vf (`use cache` and Cache Components). The web app uses none of
  these: the image optimiser is off (D-068), it has no Edge runtime route, no route handler and no server-side
  `fetch`, and no `use cache`. The framework itself stopped the first run of every build to say that its
  version is affected. SEC-007 asks for a review only of high and critical advisories, so nothing forced this
  update; the owner decided on 2026-11-22 to make it now, because a patch release exists and costs little.
- **Decision — the pin is 16.4.6 (SEC-007).** `next` is 16.4.6, pinned exactly, in `apps/web` and `apps/server`
  (one copy shared by the server and the app, as D-068 set), and `@next/eslint-plugin-next` is 16.4.6 with it.
  The lock file changed in Next.js's own packages only: `next`, `@next/env`, its compiler binaries and the lint
  plugin.
- **Re-checked — what leans on the framework's inner workings.** `apps/web/src/features/lti/ltikFromAddress.ts`
  works with the router's own history marker (D-080's amendment): the router files it depends on
  (`client/components/app-router.js` and `app-router-instance.js` of the installed package) are byte for byte
  the same in 16.4.2 and 16.4.6, its `[LTI-003]` test passes, and its `UPSTREAM:` pointer names the new tag. The
  in-process mount (D-068) is covered by the web integration tests, the browser journeys and the image's smoke
  test.
- **Verified:** `npm audit` lists no advisory for `next`; the first run of `npm run build` passes; screenshots
  of five public pages in nn at 1280 px and 390 px are pixel for pixel the same before and after (two runs of
  the same build are identical too, so the comparison means something); the full gate and the smoke test, whose
  image is built with the new version.
- **Consequences:** No page looks or behaves differently. `docs/assurance/sbom.cdx.json` is regenerated. The
  advisory check (`npm run check:audit`) is not changed by this step: it reads only high and critical
  advisories, and none of these was one.

### D-136 · Security repairs, step 20: the insight CSV follows its language, quotes and guards every field, and carries no ID a learner chose
- **Context:** INS-009 exports a view of insight as a CSV file, which a teacher opens in a spreadsheet program
  (D-106). The file was comma-separated in every language, quoted a field only when it held a comma, a quote or
  a line break, and guarded a field against being read as a formula only at its first character. A Norwegian
  spreadsheet program splits columns at `;` and reads `1.5` as a date, so the file was left to the program's
  guessing: a label with a `;` in it (a question text, a learner's wrong answer in a gap) could be cut in two,
  and the piece after the cut began a cell of its own, where a leading `=`, `+`, `-` or `@` starts a formula.
  Shares and medians came out as text or as dates. And a question that is no longer in the activity (D-121) was
  written with the `subContentId` of the learners' statements: an ID that *k* learners who agree can choose.
- **Decision — the file follows its language (INS-009, PROD-012).** In nn and nb the separator is `;` and the
  decimal mark a comma; in en `,` and a point (`insight/http/insightCsvFields.ts`, `CSV_DIALECTS`). A `sep=` first
  line was not chosen: only Excel reads it, other programs show it as a row, and Excel is reported to stop
  honouring the byte-order mark after it, which would break æ, ø and å. The rows stay language-neutral
  (`insight/export/insightCsvRows.ts`); the decimal mark is set when the text is written.
- **Decision — every field is quoted, and no piece of a field can start a formula (INS-009).** `csvField` quotes
  every field, also an empty one and a number. `guardFormulas` puts a `'` before a formula character wherever a
  cell could start: at the start of the field and after every `;`, `,`, tab and line break, with only white
  space or quotes in between; a field that starts with a tab or a carriage return gets a leading `'` as before.
  It is one pass over the text. So a program that splits at another character than the writer's still finds no
  cell that begins with a formula.
- **Decision — a question outside the current content has no ID (INS-009, INS-006).** Its rows have an empty
  `item` and the name «Spørsmål *n* (ikkje i aktiviteten no)» (nn, nb, en), *n* being its place in the view's
  list. A question of the activity keeps its ID, which comes from the author's content. The JSON view is
  unchanged: the tab never showed the ID.
- **Verified:** unit tests of the fields and of the file in the three languages; a property test over generated
  texts (split at any of the five characters, no piece of a written field starts with a formula character; the
  guard only adds apostrophes); the routes' tests read the files with their own separator.
- **Consequences:** A file in nn or nb opens in a Norwegian spreadsheet with its columns and numbers right. Its
  form differs from before (separator, quotes, decimal comma); nothing else reads these files. The contract
  describes the form per language.

### D-137 · Security repairs, step 21: a save that changes an answer key starts a new content version
- **Context:** Insight shows one content version at a time (D-106), and a stored xAPI statement names the version
  of the page it came from, so that insight compares like with like (DATA-012, PROD-013). D-093 raised the
  version only with a structural save, since that is what a learner's saved state depends on. An author can also
  change an answer key and leave the structure as it is: mark another MultiChoice option correct while the
  single or multiple mode stays, change in place what a Blanks gap or a DragText drop zone accepts, or switch
  Blanks' case sensitivity. The version then stayed. INS-003 marks options and gap answers right or wrong by the
  stored parameters, so it showed first answers that were judged against the old key under the new key's marks,
  while INS-002's share came from each answer's own stored verdict. The two lists disagreed, and the two-group
  suppression of a single-answer question and of a one-gap task (D-106) rests on their agreeing.
- **Decision — the answer key is part of the version (PROD-013, INS-003, INS-006).** A save of an existing
  activity whose structure is the same and whose answer key differs raises `H5PContent.version` and keeps every
  learner's saved state. The author is asked nothing, because nothing is lost. The key is read with insight's own
  readers (`insight/content/answerKeys.ts` on `questionCatalogue` and `questionShape`), so what insight judges by
  is what is compared: a choice question's `correct` marks in stored order; for each gap of a Blanks or DragText
  task the set of accepted answers as insight compares them, and whether upper and lower case differ. Question
  and option texts, tips and feedback are no part of it, nor is the order of a gap's alternatives. Questions are
  matched by item ID, since PostgreSQL orders the keys of the stored parameters its own way. The other question
  types need no rule here: they have no leaf rule in the structure signature, so any change of their parameters
  is structural already (D-093).
- **Decision — the raise commits with the parameters.** `LearnerStateGate.admit` returns a plan for it, and
  Lumi's write runs inside a mark (`h5p/storage/contentVersionRaiseWrite.ts`) that `h5p/storage/contentUpdate.ts`
  claims once, so the version is raised in the statement that writes the new parameters. A page reads its
  version before its parameters (D-093), so no page carries the new version with the old key.
- **Not chosen:** storing each version's question shapes (a new table and a migration, for a view that D-106
  does not show for an older version anyway); hiding the distribution of a version whose key changed (a teacher
  who corrects a key would lose INS-003 for the corrected activity until its structure changes).
- **Verified:** unit tests of the keys (each question type, any depth, what is and is not a change) and of the
  mark; the gate's unit tests; integration tests through the save route on the real MultiChoice and Blanks (the
  version, the state rows, a state write from a page rendered before the change), and insight after such a save:
  the current version counts none of the answers given before it, the previous version shows them without
  distributions.
- **Consequences:** After an author corrects an answer key, the Innsikt tab starts on a new version; the answers
  given before are under the previous version, without distributions, as for every older version. The tab's
  sentence for an older version names the answer key too (nn, nb, en). A page that was open when the key changed
  keeps its version: its statements are stored under the previous version, and its state writes are dropped as
  stale until the activity is opened again; the state stored before the change is kept. The mappe and the yearly
  snapshots count each version as a group of its own, as after a structural save. The version rises more often
  while an activity is being written. A save that starts a new version also decides where the old version's
  answers end, within a day; each version is suppressed on its own and no view adds versions up (R3 in
  `docs/privacy/DPIA-INPUT.md` says so). PROD-013 and INS-003 have an "Amended" line.

### D-138 · Security repairs, step 22: whose play is recorded, and a version that is no longer current takes no new learner
- **Context:** INS-006 hides every number about fewer than *k* learners. That protects a learner only when the
  person who reads insight cannot fill a group with learners of their own choosing: beside *k* − 1 such learners,
  what the group shows is what the one other learner did. Three doors were wider than they need be. In the
  portal, anyone with a Feide login from any organisation who played an activity shared with «anyone with Feide»
  was a learner whose statements were stored and counted (D-059, D-102; R37); in practice these are the
  external assessors a mappe is sent to (`content/mappe/`), and their plays also blurred the teacher's numbers.
  In Canvas every launch that is not an author's was a learner (LTI-004): also Canvas's observer (`Mentor`), an
  unknown role and a launch without roles. And a batch names the version its page was rendered with, any version
  up to the current one being accepted (D-093, D-115), so a learner could be added to an older version's group
  long after it had been left behind; since D-137 a version ends more often.
- **Decision — whose play is recorded (LTI-011, DATA-012, INS-006; the owner, 2026-11-22).** One rule,
  `xapi/learningDataScope.ts`, serves the ingestion and, through the actor, the player page, which carries the
  xAPI bridge only for a play the server would store (as D-102 does for authors). In the portal: a learner who
  is an HVL member (`hvlMember`: the realm is in `ALLOWED_FEIDE_ORGS` and Feide's Groups API confirms the
  organisation). In Canvas: a learner whose launch holds the context role `Learner` (`isLtiLearner`: the role's
  URI or its short name, exact values), and Canvas's test student, stored flagged as before (D-102's amendment
  of 2026-11-04). Anyone else opens and plays as before, and no statement of theirs is stored: they are in no
  insight view, no *k* count, no mappe result and no score sent to Canvas. The owner chose that a person from
  another organisation keeps their saved state («where was I?»): it is stored under their pseudonym as for
  everyone, purged with the year, and shown to no teacher. `/personvern` says so (nn, nb, en).
- **Decision — a version that is no longer current takes no new learner (INS-006, PROD-013).** A batch that names
  a version older than the current one is stored only for a learner who already has a statement under that
  version in that context (`XapiStatementStore.hasRowsIn`); otherwise it is answered 202 like every batch and
  stores nothing, counted in the log. A page reports `attempted` when it opens, so a learner who had the
  activity open when its version changed can finish, and their result reaches Canvas; a learner who was not in
  the version when it was left behind cannot be added to it.
- **Decision — the share rule stays (INS-002, INS-006; the owner, 2026-11-22).** Insight goes on showing a share
  over *k* or more learners, 0 % and 100 % included (D-106); the mappe's two-sided rule (D-095) is not added. R4
  in `docs/privacy/DPIA-INPUT.md` records the choice for the DPO.
- **Recorded as a residual:** *k* counts pseudonyms. *k* − 1 learners who cooperate with the person who reads
  insight are learners like any other, and in Canvas a launch's roles are what Canvas sends: they are not
  compared with the course's roster (NRPS gives a count, LTI-008, and no list is kept). R41 says so, with the
  options.
- **Verified:** unit tests of the rule, of `isLtiLearner` and the launch facts, of the actor and of the bridge's
  configuration; integration tests of the ingestion on PostgreSQL (a guest from another organisation, an
  observer, a launch without roles; an older version for a new learner, for a learner already in it, and across
  courses); content tests that hold R37, R40, R41 and the privacy notice to the code.
- **Consequences:** External assessors' plays no longer appear in insight or the mappe. A Canvas user who is not
  enrolled as a student plays without being recorded, and no score is sent for them. A page that was opened
  before a version change and had stored nothing yet must be opened again before its results count. The rule
  applies when statements arrive; no installation holds real learners' statements yet, so nothing stored is read
  again. LTI-011, DATA-012, INS-006 and LTI-004 have an "Amended" line; R37, R40 and R4 are updated and R41 is
  new.

### D-139 · Security repairs, step 23: one activity's files have a limit, are kept under the stored ID, and a clean-up cannot fail a stored save
- **Context:** A package that is imported may unpack to 200 MB and hold files of 50 MB at most (SEC-005). A
  person may send 120 uploads and start 20 copies in ten minutes (D-120, D-092). Nothing bounded what one
  activity holds: a save copies the file behind every paste-source path it names (D-092), and a duplicate copies
  every file of its source, so one request could write as many files of up to 50 MB as its paths name. The copy
  limit counted requests, not what a request writes. Two smaller things lay in the same code: the storage keyed an
  activity's files by the ID as a caller spelled it (the routes spell it one way since D-131, the storage itself
  did not), and the clean-up of dropped files after Lumi's write could throw, which turned a save that was
  already stored into an error answer.
- **Decision — a limit for one activity's files (SEC-005, PROD-007).** At most 200 MB (`MAX_TOTAL_SIZE`: what one
  imported package may bring, so every activity can still be exported and imported again) and 1 000 files (real
  activities of the ten types hold tens). `h5p/activityFileBudget.ts` checks a save before Lumi writes: the
  references Lumi's scanner reports, each once; an upload sized from temporary storage, a pasted file from its
  source, a kept file from the activity; a web address is no file. Past the limit the save is refused with 413
  `hvl:activity-files-over-limit` and a message that names both numbers (nn, nb, en), and nothing is written. A
  duplicate saves through the editor (D-092), so it meets the same check. The storage holds the limit as well,
  for every file it is given (`h5p/storage/activityFileRoom.ts`): room is checked before the bytes are stored,
  and a file that takes the activity past its bytes is removed again, so neither an import nor the duplicator's
  own copies go around it. One copy now writes at most 200 MB, so 20 copies in ten minutes are at most 4 GB,
  where the upload limit already allows 6 GB in that time.
- **Decision — files under the stored ID (H5P-004).** `S3ContentFileStore` writes the ID in lower case into every
  key and prefix, and `PrismaContentStorage.addFile` uses the row's own ID, so every spelling of one ID names the
  same files: a second guard beside D-131's at the routes.
- **Decision — a clean-up cannot fail a stored save (H5P-006).** `EditorSaveSteps.afterWrite` reports a failed
  clean-up by its kind (one `warn` line) and the save is answered as stored: the parameters are committed by
  then, and an error answer would only tell the author that a stored save had failed.
- **Verified:** unit tests of the budget (what counts, where each size is read, where it stops, the message in
  three languages); editor tests with small limits (one file too many, the bytes of an upload, a clean-up that
  fails); integration tests of the storage on PostgreSQL and S3 (the count, the bytes, the removed object, one
  spelling of the ID).
- **Consequences:** An author who saves an activity with more than 200 MB of files gets a message that points to
  Panopto for large video, as the guidance already does. A file that a failed clean-up left stays in storage
  until its activity is deleted. SEC-005 and PROD-007 have an "Amended" line; T-33 in the threat model names the
  limit.

### D-140 · Security repairs, step 24: a text field without a tag list is plain text; a link address cannot leave its attribute; the H5P pages allow no inline script
- **Context:** H5P's content types write the text of their parameters into the page as HTML. H5P's own server
  software therefore knows two kinds of text field: one whose semantics give a `tags` list keeps those tags, every
  other is made plain text. Lumi's enforcer cleans a field without a list with sanitize-html's defaults, which
  keep links, tables, headings and more, and since D-039 only list items went through our own cleaner, so a button
  label or a heading could be stored with a link or a table in it. The page policy stops script (D-070), not
  markup. Lumi also cuts a text to its field's `maxLength` after cleaning it, at a fixed position, which can end
  the stored text inside a tag or a character reference. Three smaller things lay beside it: the address of H5P's
  link field (H5P.Link, Interactive Video's "go to" and its hotspot) is joined into `<a href="…">` as text, and a
  plain text keeps its quotation marks; the pages' small scripts found their data block by its ID alone; and the
  page policy allowed one inline script by its hash that no page of ours runs.
- **Decision — a text field without a `tags` list is plain text (SEC-008).** `h5p/semantics/lumiTextSanitizer.ts`
  is the one rule for a text value: Lumi's for a field with `tags`, no markup at all for any other (tags removed,
  `<`, `>` and `&` as references). What the editor sends for such a field is unchanged: a typed `<` arrives as
  `&lt;` and stays text. `SubContentPolicy` cleans every text field on a save, not only list items, so the rule
  holds before Lumi reads the content, and Lumi's own pass then changes nothing. The editor's form goes through
  the same rule (D-124). The player page makes a value of such a field plain when it holds a `<`
  (`h5p/semantics/playedParams.ts`), so a row stored earlier is handed over like one stored now; the row is not
  rewritten (as in D-124). Not chosen: writing a refused tag out as text, as H5P's own server software does; the
  editor never sends a raw tag for such a field, so what is removed was never typed into a form. None of the 120
  installed libraries has a field with the HTML widget and no `tags` list, and the example activities of the ten
  types hold 544 plain text fields, none of which the rule changes.
- **Decision — a text past its length is cut whole (SEC-008).** `h5p/semantics/textLengthCut.ts` makes the cut
  before Lumi's: a text longer than `maxLength` is cut as plain text and ends in a whole character and a whole
  character reference. A cut cannot keep markup whole and within the length, so a text that is too long keeps its
  words and not its markup; H5P's editor never sends one, and no installed library gives a field with `tags` a
  `maxLength`. Lumi's rule runs last, on text it neither changes nor cuts, so its `regexp` check stays.
- **Decision — a link field's address holds no character that ends an attribute (SEC-008).**
  `h5p/semantics/linkAddressConformance.ts`, called by D-123's fitting: in the `url` of a field with `widget:
  'linkWidget'`, `"`, `'`, `<`, `>`, a backtick and a space are percent-encoded and control characters removed, as
  a browser's URL parser treats them. The address is fitted on a save (after its text is cleaned), on the player
  page and in the editor's form.
- **Decision — a page script reads only the page's own data block (SEC-008, H5P-009).** `h5pIntegration.js`,
  `editorPage.js` and the xAPI bridge read their JSON block only when the element with its ID is an inert `<script
  type="application/json">` directly in the document's head, where the page writes it.
- **Decision — no inline script on an H5P page (DATA-011, H5P-009).** `script-src` on the player and editor pages
  is `'self'` (and Panopto's one file when configured, D-070): the hash of H5P Core's constant inline script is
  gone, and `h5p/render/coreInlineScripts.ts` with it. Core writes that script only into an iframe it builds for
  an `iframe.h5p-iframe` element; the player page is that document itself, and the editor's own iframe holds
  `<script src>` tags only. This amends D-070, and the sentence of D-115 that the production policy allows H5P's
  own iframe embedding: a page that embedded that way would have to allow the script again, and the bridge's
  browser test for that mode adds the hash itself.
- **Verified:** unit tests of the rule for one value beside Lumi's enforcer (the plain rule, the tags rule, what
  the editor sends, every length from 1 to 90), of the three places content passes (save, player page, editor
  form) and of the link address; an integration test with the ten real types (no plain field of an example
  changes; a save through the routes; a row written to the database and played); unit tests of the three scripts'
  block; the policy test; and the browser tests that play all ten types and open the editor, which report no
  refused script.
- **Consequences:** A label, a heading or any other plain field shows the words of what was sent, never markup. A
  text sent past its field's length, which the editor does not allow, loses its formatting. A link address with a
  quote or a space is stored percent-encoded. SEC-008 and H5P-009 have an "Amended" line; T-03 in the threat model
  follows.

- **Amendment (2026-11-26, D-147):** a correction of the context above. `H5P.Link` joins its address into
  `<a href="…">` as text, and Interactive Video's hotspot shows a web address through `H5P.Link`. Interactive
  Video's "go to" sets its address as an attribute and does not join it. The rule for a link field's address is
  unchanged and holds for all three.

### D-141 · Security repairs, step 25: a launch is finished by the browser that began it; requests before sign-in have a bound; ltijs asks a platform only through our request handler
- **Context:** ltijs 7 processes a launch on its own second POST: Canvas posts the ID token to `/lti/launch`,
  ltijs's page there reads a recovery token from the browser that began the login and posts everything again. That
  this second post comes from our own page is what ties a launch to its browser. ltijs checks it by
  `Sec-Fetch-Site` alone and lets a request without the header through (D-050 and D-130 both rested on that
  check). Browsers before Safari 16.4 and Firefox 90 send no such header: there, another site could post a launch
  of its own, recovery token included, and the person landed inside it. Four smaller things lay around the launch.
  An error page for an address with an ltik kept the token in the address bar. The login, launch and key-set
  routes answer before any sign-in, and a request could make the server store a nonce, sign tokens and write an
  audit row, with no ceiling; a token that named an unknown key ID made ltijs fetch the platform's key set again,
  every time. ltijs's own request handler follows redirects and has neither a time nor a size limit, and a
  roster's «next page» link comes from the answer itself. And which course may open an activity (LTI-007) was
  nowhere stated as a rule.
- **Decision — the last step of a launch comes from our own page (LTI-001, LTI-003).**
  `lti/http/launchPostOrigin.ts`, called by `ExpressRouterHttpHandler` before ltijs reads the request: a post that
  carries ltijs's recovery token is taken with `Sec-Fetch-Site: same-origin`, or, without that header, with an
  `Origin` that is exactly ours (`PUBLIC_BASE_URL`). A missing `Origin`, `null` and any other origin are refused
  as ltijs refuses a wrong recovery token (the «could not be opened from Canvas» page, audit reason
  `state-invalid`). Canvas's own post, cross-site by nature, is not judged. For a browser to name our origin,
  ltijs's launch page is sent with `Referrer-Policy: same-origin`: under `no-referrer` Chromium puts `Origin:
  null` on that page's own post (measured). The page holds no ltik, and under either rule no referrer goes to
  another origin, so LTI-003's rule for pages that receive an ltik is unchanged. Not built: a single-use state. A
  nonce is used once (LTI-002), so a finished launch cannot be sent again, and the state carries no right of its
  own.
- **Decision — an LTI error page takes an ltik out of its address (LTI-003).** `http/pages/messagePage.ts` takes
  static scripts, and `lti/http/ltiErrorPages.ts` gives every page the landing script (its path now in
  `lti/pages/ltiStaticScripts.ts`), so the «open it again from Canvas» page for `/lti/play?ltik=…` leaves no token
  in the address bar or the history. Where a browser holds an ltik: in the address of the landing request until
  the page's first script runs, in the page's memory, and in H5P's own request URLs inside the frame (D-058);
  never in a cookie or in storage.
- **Decision — requests before sign-in have a bound (LTI-001, DATA-007, NFR-006).** (a)
  `lti/http/launchRequestCeiling.ts`: 6 000 requests a minute from one network address to ltijs's three routes,
  which is 2 000 launches; past it 429 `hvl:rate-limited` with `Retry-After`, before the body is read. The address
  is counted under its keyed fingerprint (`auth-audit-ip`), for a minute. When Redis cannot be reached the request
  goes ahead and a line says so: this is a backstop behind the reverse proxy's own limit (the question to HVL IT
  stands), and it must not make a launch depend on Redis. `TRUST_PROXY` must be right, or every person shares one
  count. (b) `LtiCacheManager` keeps a platform's key set for a minute after it was fetched, whatever asks for its
  removal, so an unknown key ID costs at most one fetch a minute; a real change of keys is seen a minute later at
  most. (c) `auth/audit/failureAuditBudget.ts`: failed logins and failed launches add at most 10 audit rows a
  minute per address and 300 in all; what is past that is counted in one log line a minute, without an address.
  With Redis unreachable the row is written.
- **Decision — ltijs asks a platform only through our request handler (LTI-001, LTI-008).**
  `lti/http/LtiOutboundRequests.ts` replaces ltijs's `FetchRequestHandler` (a `Provider` option): a URL is asked
  only on the origins of the configured platforms (issuer, the two endpoints, the key-set URL) and
  `CANVAS_ORIGINS`, over https in production, without credentials in it; no redirect is followed; a request ends
  after 10 seconds and an answer after 4 MB. So a roster's «next page» link that names another host is refused
  before any request is made (D-104 set this for the first roster URL and for scores), and a slow key-set answer
  cannot hold a launch open.
- **Recorded, not changed — which course may open an activity (LTI-006, LTI-007).** A published activity is opened
  by any resource link of a registered platform and deployment that carries its ID in `custom.contentId`. Links
  are made in the Deep Linking picker, which offers an author only their own and co-authored activities and signs
  its answer; Canvas keeps the ID when a course is copied, which is what LTI-007 asks for. A course whose teacher
  never owned the activity can therefore play it, see its own course's insight and duplicate it, and cannot edit
  it (D-060). The ID is a UUID that cannot be guessed, but it is no secret: whoever holds a link can place it
  again. An owner withdraws an activity from every course by unpublishing or deleting it. A rule that tied an
  activity to the courses its owner chose would have to refuse copied courses.
- **Verified:** unit tests of the last-step rule and of ltijs's routes on our router; an integration test through
  the whole app with the mock Canvas, with a genuine ID token, state and recovery token and only the post's
  headers changed; a browser test in full Chromium whose launch posts reach the server without fetch metadata
  (taken with the browser's own `Origin`, refused with `null`); integration tests of the ceiling, the audit bound
  and the key-set cache on Redis; a test that five launches naming an unpublished key cause no key-set fetch; unit
  tests of the request handler against local servers (another origin, a redirect, a slow and an over-large answer,
  a «next page» link that points elsewhere).
- **Consequences:** A browser that sends neither `Sec-Fetch-Site` nor `Origin` on a form post can no longer finish
  a launch; Canvas supports none. After Canvas replaces its signing keys a launch can fail for up to a minute.
  More than 2 000 launches a minute from one address get the «try again» page. The load scripts and the test
  launch driver send `Sec-Fetch-Site: same-origin` on the last step, as a browser does. LTI-001, LTI-003, LTI-007
  and LTI-008 have an "Amended" line; T-13, T-18, T-60, T-63 and T-111 in the threat model follow.

### D-142 · Security repairs, step 26: a logout and a cookie order follow the session; one Feide ID rule; typed text holds no hidden characters; the editor endpoint takes known actions only
- **Context:** Five places where a request was read more loosely than its rule said. (1) `POST /auth/logout` asked
  for the CSRF token only when the request carried a live session, and cleared the session cookie either way. A
  form post from another site carries no `SameSite=Lax` cookie, so it met no check, and its answer still told the
  browser to delete the cookie: any page could log a person out of the portal. (2) A request whose session cookie
  named no live session had the cookie cleared on whatever answer it got, also on H5P's core and library files and
  the web app's files under `/_next/static/`, which are `public` and kept by caches for a year; a shared cache that
  kept such an answer would hand its `Set-Cookie` to other people. (3) A Feide ID was trimmed and lower-cased by
  JavaScript's Unicode rules before it was checked: `trim` removes a no-break space or a byte-order mark, and
  `toLowerCase` turns U+212A (the Kelvin sign) into `k`. A login ID in Canvas written with such a character named,
  through `custom.feide_login` (AUTH-005), the Feide account of the plain ID. (4) The free-text fields of the API
  took any character: U+0000, which PostgreSQL refuses (the request ended as a 500), the line and paragraph
  separators U+2028 and U+2029 (a line break that the learner purpose's «one line» rule did not see), and the
  bidirectional controls, which reorder what a reader sees. (5) Lumi's AJAX endpoint answers an unknown POST action
  with status 500, so an author could raise that answer and its error-level log line at will.
- **Decision — a logout ends what its cookie names (AUTH-003).** `endPortalSession` clears the session cookie only
  when the request had a live session, which the route has by then held to the CSRF token. A request without one
  gets the same redirect to `/`, `no-store`; it changes no cookie and writes no audit row.
- **Decision — the order to delete a dead cookie never travels on an answer a cache may keep (AUTH-003).**
  `auth/session/staleCookieClearing.ts`: the session middleware no longer sets the clearing cookie when it finds a
  dead session ID. The order is added when the answer's headers are written (`writeHead`), and only when
  `Cache-Control` says `no-store` or `private`. An answer that names no caching gets `no-store` and the order: it
  answers one browser's cookie. An answer that names any other caching (`public`, `max-age`, `no-cache`) never
  carries it; the next answer about the person does. An answer that sets the session cookie itself (a login) is
  left as it is. Next.js writes its own headers, so the rule is tested on the built web app's real answers.
- **Decision — one Feide ID rule, in ASCII only (AUTH-002, AUTH-005, DATA-008).** `auth/identity/feideId.ts`
  (`normaliseFeideId`) with `auth/identity/asciiText.ts`: SP and HTAB are trimmed, `A`–`Z` are lower-cased, every
  other character stays as written, and then `FEIDE_ID_PATTERN` is checked. Every reader uses it: the login's
  claims, `custom.feide_login`, `ADMIN_FEIDE_IDS` and the other configured lists, the people search, the
  data-subject tool, and the two guards that refuse a Feide subject that is not normalised; Feide group IDs are
  compared in ASCII case too. Two IDs as written now give one Feide ID only when they differ in ASCII case or in
  blanks at their ends. Not decided: whether a Feide ID may hold a letter outside ASCII at all. Feide's rule for
  `eduPersonPrincipalName` could not be read from the build environment, so the rule does not depend on it: such a
  letter is kept as written and never folded *(verify with HVL IT, Q32; a stricter pattern is a one-line change)*.
- **Decision — typed text holds no control character, hidden line break or bidirectional control (PED-030,
  PED-032, UD-022, PROD-007).** `packages/api-contract/src/textRules.ts`: a one-line text refuses Unicode `Cc`,
  `Zl`, `Zp` and `Bidi_Control`; a free text is the same but keeps tab, CR and LF. It holds the learner purpose (one
  line), the outcomes, the rationale, a reason for publishing with its rule ID and path, and the people search. A
  request that breaks it is a 400, like any other body the contract refuses. Other format characters (a soft
  hyphen, the joiner inside an emoji) are text and stay. The web forms clean pasted text before they check and
  send it (`apps/web/src/config/typedText.ts`): a bidirectional control is dropped, a hidden line break becomes a
  line break (a space on one line) and any other control character a space; a test keeps the web app's copy of the
  classes equal to the contract's. A stored learner purpose that breaks the rule is not handed to learners
  (`learnerInfoFields` reads it through the schema).
- **Decision — the editor's AJAX endpoint takes known actions only (H5P-002).** `http/routes/ajaxRoutes.ts`: a
  request names exactly one action that Lumi's `H5PAjaxEndpoint` knows for its method (three for GET, seven for
  POST). A missing, repeated or unknown action is 400 `error.badRequest`, after the role check and before any body
  is read.
- **Verified:** unit tests of the cookie order with every way a route writes its headers, an integration test of
  the session middleware on Redis, of the logout route and of the whole app's shared H5P files, and one against the
  built web app; unit tests of the ASCII folding and of the Feide ID rule at every reader, and the people search on
  the database; contract tests of the two text patterns and of every field that keeps them, route tests that each
  field answers 400 and logs no fault, and web tests that the forms send cleaned text that the contract's schema
  takes; route tests of every refused and every known AJAX action. The new tests fail on the code before this step.
- **Consequences:** A browser with a dead session cookie keeps it until the next answer about the person. A Feide
  ID with a capital letter outside ASCII is no longer folded (none is known at HVL). Text stored before this step is
  not changed; a stored purpose that breaks the rule stays hidden from learners until it is saved again. No page
  looks different and no message is new. AUTH-002, AUTH-003, AUTH-005, PED-030, PED-032, UD-022, PROD-007 and
  H5P-002 have an "Amended" line; D-054, D-057 and D-087 an amendment; T-02, T-05, T-21 and the new T-25 in the
  threat model follow.

### D-143 · Security repairs, step 27: a `.json` file is checked in portions; an upload's text fields are few and small; library sources are held to their forms; scan turns go person by person
- **Context:** Four places where the handling of something sent or fetched cost more, or trusted more, than its
  rule needs. (1) SEC-002 accepts a `.json` content file only when it is valid UTF-8 and valid JSON. The check read
  the whole file (up to 50 MB) and gave it to `JSON.parse`: the file, its text and the parsed value were in memory
  together, many times the file's size, and no other request was served during the parse; an editor upload ran the
  check twice (ours, for the reason, and Lumi's own). (2) An upload request could carry 20 text fields of 4 MB each,
  all kept in memory, although H5P's editor sends two small ones (`field`, at most 434 bytes among the installed
  content types, and `contentId`); a field past the size limit was cut short and passed on. (3)
  `tools/h5p-libraries` with `--resolve` reads repository addresses from H5P's public registry, and library names
  and versions from the `library.json` and `semantics.json` of repositories it has just fetched, and gave them to
  `git` and to folder names as they were. An address that begins with `-` is an option to git, an address in
  another form reaches another transport or a local path, and a name with `../` joins to a folder outside the work
  folder, which a checkout removes first. A test checked the committed pin list afterwards; the code checked
  nothing. (4) The malware scanner lets four scans talk to clamd at a time and counts the wait for a turn against a
  scan's time limit (D-110). With one queue for everybody, one author's many files at the same moment could hold the
  turns long enough for other authors' uploads to pass the limit and be refused.
- **Decision — a `.json` file is checked in portions (SEC-002).** `security/sniff/jsonFileCheck.ts` reads the file
  64 KB at a time, decodes it as UTF-8 (fatal, one leading byte-order mark removed) and follows its syntax with
  `security/sniff/jsonSyntax.ts`, a state machine for RFC 8259 that builds nothing. The answer is exactly that of
  `JSON.parse`; no size or depth rule is added. Memory is one portion and one bit for each open bracket, and the
  reads are asynchronous, so other requests are served between the portions. The check still runs twice for an
  editor upload; each run is now cheap.
- **Decision — an upload request's text fields are few and small (SEC-005).** `http/multipartUpload.ts`: at most 4
  text fields of at most 64 KB each (about 150 times the largest real one), a field name of at most 100 characters,
  at most 8 parts in all. A request past one of these is 400 `error.badRequest` after its body was read, and its
  folder is removed; a value is never cut short and passed on. A second file within the 8 parts is still discarded
  unread.
- **Decision — a library source is held to its form before git or a folder sees it (H5P-003).**
  `tools/h5p-libraries/sourceRules.mjs`: a repository is `https://github.com/<owner>/<name>`; a machine name is
  parts of letters, digits, `_` and `-` joined by single dots; a version part is a whole number, given as a number;
  a ref is `HEAD`, a version tag's ref or a full commit; a commit is 40 hex characters. `resolveManifest.mjs` applies
  them to the registry's address and to every name and version before a folder name is made or the source is asked;
  `gitSource.mjs` applies them again before git runs or a folder is touched, and puts `--` before the address;
  `fetchLibraries.mjs` holds every line of the committed pin list to them before it fetches the first. A required
  library that fails stops the run; an offered one is listed as skipped with the reason, like any other that cannot
  be resolved. All 120 lines of today's pin list pass. The image build copies the new file beside the resolver
  (`deploy/Dockerfile`).
- **Decision — waiting scans get the free turns person by person (SEC-006).** `security/malware/ScanTurns.ts`: a
  free turn goes to the owner who has waited longest since their last turn, and to that owner's oldest waiting scan.
  The upload route records the author for the length of the request (`security/malware/scanOwner.ts`, an
  `AsyncLocalStorage`, as `h5p/storage/contentCreations.ts` uses one), and the scanner names that author when it
  asks for a turn; the settings probe has a place of its own in the rotation. Four scans at a time and the time
  limit that includes the wait stay as D-110 set them: an author whose own files fill the queue may still see the
  later ones refused, the other authors no longer do. PRIVACY: the owner is an internal account ID held in memory
  while a request runs; it is not logged or stored.
- **Not changed — what an imported package shows in the editor (SEC-005, SEC-008).** D-124 already hands the editor
  an uploaded package's content fitted and cleaned, with its title data and that of its pieces as plain text. A
  test now states it for a title, a licence note, an author, a piece's author role and a file field's settings.
- **Verified:** a property test compares the syntax check with `JSON.parse` on generated JSON, on generated JSON
  with one character changed and on texts of JSON's own characters, however they are cut into pieces; file tests
  with characters, escapes, numbers and words across two portions; a 30 MB file checked by a process whose heap
  (64 MB) cannot hold it parsed. Unit tests of the upload reader at and past each limit, and of the editor's upload
  route. Unit tests of each source rule, of the resolver with a registry address, a name and a version out of form
  (no source asked, no folder made), of the git access (refused before git runs, the folder untouched) and of the
  pin list. Unit tests of the rotation and of the owner's async context, and an integration test with a fake clamd
  whose scans take a while: with forty files of one author waiting, another author's file is scanned among the
  first and stored. The new tests fail on the code before this step (the test of the imported package passes on
  both, as it should). The tool was run for real: tags read from GitHub with the `--` form, and a fetch from the
  cached checkouts packed the same ten packages (the same SHA-256 list).
- **Consequences:** No page looks different and no message is new in normal use. An upload with more than four text
  fields or a field over 64 KB, which no H5P client sends, is refused. A registry entry that names a repository
  outside GitHub cannot be resolved until the rule is widened on purpose. One person's scans delay another's only by
  the scans that already run. No new stored data. SEC-002, SEC-005, SEC-006 and H5P-003 have an "Amended" line;
  D-043, D-078 and D-110 an amendment; T-33, T-80 and T-112 in the threat model, ROS-07, the architecture
  description, the ClamAV runbook and the server README follow.

### D-144 · Security repairs, step 28: a server that stands still is unhealthy within half a minute and says so; Redis commands fail at once while Redis is unreachable; the image runs no code from a writable folder; the seccomp profile is Docker's default plus one rule; a real purge run records its start
- **Context:** Five places where the running service said too little, waited too long or kept an old default. (1)
  The app stack's health check gave each try Docker's default 30 seconds and allowed 40 failed tries, so a server
  whose process no longer answered kept its "healthy" mark for about twenty minutes, and whatever routes requests
  by that mark went on sending them; nothing in the log said that the server had stood still. (2) The Redis
  client's default keeps every command sent while the connection is down in a list without a limit and sends it
  when the connection is back. Requests that need Redis (sessions, limits, locks) then waited instead of failing,
  although `xapi/XapiRateLimit.ts` and the threat model say such a request fails, and a count meant for one minute
  was added whenever Redis came back. (3) The image runs the server's TypeScript through tsx, which writes each
  translated file to `/tmp/tsx-<uid>` and reads it back at the next load without checking it. The root file system
  is read-only, but `/tmp` is not: whatever can write a file there as the app's user decides what code the next
  worker thread, CLI run or start of the process loads. (4) The seccomp profile of the app's containers was
  Playwright's, byte for byte: a copy of an older Docker default with `clone`, `setns` and `unshare` opened for
  Chromium's sandbox. Docker's default has since stopped allowing the `io_uring` calls and `socket` for every
  address family; Playwright has not updated its file (v1.65.1's is the same bytes as v1.56.1's). (5) A real purge
  run wrote its audit event when it ended, `completed` or `failed`. A run cut short by a deployment, a crash or
  Ctrl-C reached neither, so its deletions were in no record, and the next run's event counted only what was left.
- **Decision — the health check is short, and a standstill is written (NFR-002).** `deploy/compose.app.yml`: a try
  has 3 seconds (the request itself gives up after 2.5), tries come every 5 seconds, the third failed one in a row
  makes the app unhealthy (about 25 seconds), and a start period of 120 seconds keeps a starting server from being
  counted as failing. `tools/deploy-check/resourceRules.mjs` refuses a stack whose check has a time limit over 5 s,
  an interval over 10 s, more than 5 retries or no start period. `server/eventLoopWatch.ts` measures the event
  loop's delay (Node's `monitorEventLoopDelay`) and, every 10 seconds, writes one warning with the longest
  standstill when it reached a second: two numbers, nothing of a request or a person. The line is written after the
  standstill; a server that never runs again is the health check's to report. The server does not end or restart
  itself when it stands still: Docker alone does not restart an unhealthy container, and what acts on the mark (an
  orchestrator, a load balancer that stops routing) is the platform's choice (`docs/ops/docker.md`).
- **Decision — a Redis command fails at once while Redis is unreachable (H5P-004, LTI-011).**
  `infra/redisClient.ts` creates the client with `disableOfflineQueue`: a command sent while the connection is down
  rejects with the client's `ClientOfflineError`, and nothing is kept to be sent later; the client reconnects by
  itself, at most half a second between tries. UPSTREAM: node-redis 4.7.1 applies the option to single commands and
  scripts but not to `multi().exec()`; the rate limits count in transactions, so the same rule is put on the
  client's `multiExecutor` here. A request that needs Redis then fails like any server fault instead of waiting,
  `/healthz` answers 503 at once, and the background jobs, which already log a failed lease and try again at their
  next tick, do the same.
- **Decision — the image switches the loader's cache off (NFR-007).** `deploy/Dockerfile` sets
  `TSX_DISABLE_CACHE=1` in the runtime stage: tsx keeps translated code in memory and neither writes nor reads
  `/tmp/tsx-<uid>`. `tools/deploy-check/deployRules.mjs` requires the setting in the runtime stage and refuses a
  service of the stack that changes it. Cost, measured on the development machine: loading the server's code takes
  about 4 s without the cache and about 2 s with a filled one, but a container starts with an empty `/tmp`, and the
  first load that has to fill the cache took about 14 s; the SVG worker starts in about 1.1 s instead of 0.9 s (its
  limit is 30 s).
- **Decision — the seccomp profile is Docker's default plus one rule (MAPPE-004, NFR-007).**
  `deploy/seccomp/chromium-sandbox.seccomp` is the default profile of Docker Engine 29.9.2
  (`https://github.com/moby/moby`, tag `docker-v29.9.2`, file `vendor/github.com/moby/profiles/seccomp/default.json`,
  SHA-256 `785b2429…9334`), fetched with git, with one rule inserted first: `clone`, `setns` and `unshare` allowed
  without a condition, which Chromium needs to create the user namespaces of its sandbox (D-096). Against the
  profile before: the `io_uring` calls are no longer allowed, `socket` only for the address families Docker's
  default allows, and `clone3` answers "not implemented", so the C library falls back to `clone`.
  `tools/deploy-check/seccompRules.mjs` holds the file to its hash and proves that, with the one rule taken out, it
  is Docker's file byte for byte. Playwright's file is removed, and the stack, the rules and the operations notes
  name the new one.
- **Decision — a real purge run records its start (DATA-007, DATA-003).** `privacy/purge/retentionPurge.ts` writes
  a `purge.run` event with `outcome: "started"` and the plan's counts before the run's first change, then
  `completed` or `failed` as before. A run that is cut short leaves its `started` event; the next run's `started`
  event shows what was left, so the difference is what the cut run did. Only a `completed` real run marks a year as
  purged (`purgeAudit.ts`). If the start cannot be audited, the run changes nothing.
- **Verified:** unit tests of the health-check rule on the real stack file and on copies with a long time limit, a
  long interval, many retries, no start period or no check, and of the standstill watch (one line for a standstill
  of a second, none below it, none after `stop`). An integration test with a relay in front of the real Redis that
  cuts and restores the connection: a command, a transaction (the xAPI limit), a script and a PING are refused
  within a second, no refused command is sent later, and the client works again when the connection is back.
  Tests that start a TypeScript program and its worker thread with the pinned tsx: with the setting the temporary
  area stays empty, without it the loader's folder appears. Unit tests of the profile rules on the real file and on
  copies with a changed byte, a second or moved rule, an open default, a missing namespace call, `io_uring` or an
  unconditional `socket`. Integration tests of a purge run whose process ends at its first statement delete: the
  `started` event with the full plan is in the log before the first change and is all the cut run leaves, the year
  does not count as purged, and the next run completes with the rest. The new tests fail on the code before this
  step. The Docker smoke test ran on the final tree: the image builds, the mappe PDF prints with Chromium's sandbox
  on under the new profile (seen in `/proc` too), no tsx folder is in the app's `/tmp`, and a server process
  stopped in place (SIGSTOP) made the app unhealthy after 18 s; it was healthy again 5 s after it ran on, and its log named a standstill of 18 707 ms (the smoke passed in 686 s, most of it the image build).
- **Consequences:** No page looks different. During a Redis outage a user gets an error at once instead of a
  request that hangs, and the node reports itself unavailable. The profile's file has a new name: a deployment that
  copied the old path must use the new one, and a runtime with its own policy needs the three namespace calls
  allowed, as before. One more audit row for each real purge run, and one possible warning line in the log. NFR-002,
  NFR-007, H5P-004, MAPPE-004, DATA-003 and DATA-007 have an "Amended" line; D-107, D-110 and D-134 an amendment;
  T-54, T-70, T-103, T-110 and T-114 in the threat model, ROS-20, the architecture description, the Docker and
  yearly-purge operations notes, the runbook and the READMEs of `deploy/`, `deploy/seccomp/` and
  `tools/deploy-check/` follow.

### D-145 · Security repairs, step 29: the lock file is held to one source and one checksum, an install script outside the reviewed list stops the install, the workflows name commits and digests, an audit exception is dated and bound to its package, and the advisories are checked every day
- **Context:** Six gaps in how the dependencies and the build steps are held. (1) `npm run check:audit` failed:
  `effect` 3.20.0, an exact dependency of `@prisma/config` 7.10.1 (Prisma's command-line tool), is named by
  GHSA-7589-6fvf-x4pw (a slow pattern in `Schema.TemplateLiteral`; fixed in 3.22.1). (2) The audit check compared
  an exception's `expires` with today as text, so an entry without a date, with a misspelt one or with a date
  years ahead never expired, and it matched an exception to an advisory by the advisory's ID alone, whatever
  package the entry named. (3) That every package of `package-lock.json` comes from the npm registry with a
  SHA-512 value had been checked once by hand (threat model T-90); nothing held it. (4) The root `package.json`
  lists the reviewed install scripts in `allowScripts`, but npm 11 runs a script outside the list with a notice
  unless `strict-allow-scripts` is set, and there was no `.npmrc`. (5) The workflows named their actions by major
  tag and three of the gate's service images by tag; a tag can be moved by its publisher. (6) The audit check ran
  only on a push or a pull request, and Dependabot proposes updates once a month (the owner's choice of
  2026-10-28, where `SEC-007` says weekly), so an advisory published in between waited for the next push.
- **Decision — `effect` 3.22.4 by an exact override (SEC-007).** The root `overrides` pins `effect` at 3.22.4, as
  D-030 did for `underscore`: Prisma 7.10.1 is the newest 7.x and names 3.20.0 exactly. 3.22.4 was five weeks old;
  the newest, 3.22.5, one week. The package is used by Prisma's CLI (`generate`, `migrate deploy`) to read our own
  `prisma.config.ts`; `@prisma/client`, which the server runs, does not load it. Remove the override when a Prisma
  release names a fixed `effect` itself. The two `image-size` exceptions stay (D-030): no 1.x release is fixed.
- **Decision — an exception is complete, dated and bound to its package.**
  `tools/dependency-check/auditExceptionRules.mjs`: an entry needs `advisory`, `package`, `decision`, `expires`
  and `mitigation`; `expires` is a real calendar date (`2027-02-30` is not one) at most 120 days after today, so
  every exception is read again within four months; two entries for the same advisory and package are refused.
  `checkAudit.mjs` matches an advisory to an exception by ID and package, and reports an advisory once for each
  package npm names. D-030's entries (until 2027-01-31) pass.
- **Decision — `npm run check:lockfile` (SEC-007).** `tools/dependency-check/checkLockfile.mjs` holds every
  package of the lock file that is not one of our workspaces to
  `https://registry.npmjs.org/<name>/-/<name>-<version>.tgz` and to a `sha512-` value of the full length; an alias
  or a bundled package fails until a person has reviewed it; a link points at a local package. It uses Node alone,
  and both workflows run it before `npm ci`. Not required: a rule for another registry. A mirror at HVL would be a
  change of this check on purpose.
- **Decision — an install script outside the reviewed list stops the install.** `.npmrc` sets
  `strict-allow-scripts=true`. `allowScripts` names the four packages of the lock file with a script, each as
  `name@version`: `esbuild`, `prisma` and `@prisma/engines` run theirs, and `fsevents` (macOS only) is `false`,
  because it ships its built file and its script would only build it again. `installScriptRules.mjs` compares the
  lock file with the list both ways and requires the setting; `deploy/Dockerfile` copies `.npmrc` before its
  `npm ci`, and `tools/deploy-check` requires that copy.
- **Decision — the workflows name commits and digests (`npm run check:workflows`).** Each action is written as
  `owner/repo@<commit> # v1.2.3` (checkout v7.0.1, setup-node v7.1.0, cache v6.1.0, upload-artifact v7.0.2; each
  commit read from the action's tag list and fetched). The gate's `postgres`, `redis` and `moto` services carry
  the digests of `deploy/compose.app.yml`, and the check refuses another digest for an image the stack names.
  It also requires top-level `permissions` without `write`, and `persist-credentials: false` on every checkout,
  which the two workflows already had. Dependabot proposes new action commits; an image digest is changed by hand.
- **Decision — a daily advisory run; Dependabot stays monthly (the owner, 2026-11-26).**
  `.github/workflows/audit.yml` runs `check:lockfile` and `check:audit` once a day on the default branch. Nothing
  is installed for it: both read the lock file and use Node and npm alone. `SEC-007` is amended. Not known from
  here: whom GitHub notifies about a failed scheduled run, and when it pauses a schedule in a quiet repository
  *(verify; GitHub's documentation could not be reached from the development sandbox)*.
- **Recorded, not built.** A secret scan of the repository: the repository is public, so GitHub's secret scanning
  and push protection are settings the owner can switch on; no scanner was added to CI, because none could be run
  in the development sandbox to see what it reports (Q34). Signing the image and stating where it was built: no
  workflow publishes an image, so there is nothing to sign yet; where the production image is built and whether it
  is signed there is HVL IT's choice (Q33).
- **Verified:** unit tests of each rule on the real files and on changed copies: an exception without a date,
  with text for a date, with a date that does not exist, more than 120 days ahead, for another package or twice;
  a lock-file entry from another server or another package's address, with a weak, cut or missing checksum, as an
  alias or bundled, and a link out of the repository; a script the list does not name, a stale or loosely written
  entry, and npm settings without the strict line; an action by tag, branch or short commit or without its
  version, an image without a digest or with another than the stack's, a token that may write, a checkout that
  keeps the token; an image build that does not copy `.npmrc`. The old code accepted each of the exception cases,
  and the old workflows fail the new check. A real `npm ci` in a copy of the manifests passed with the strict
  setting and the full list, and ended with `ESTRICTALLOWSCRIPTS`, changing nothing, with one entry removed.
  `npm run check:audit` passes; `prisma validate`, `generate`, `migrate deploy` and `migrate status` ran with
  `effect` 3.22.4, and the server suite, which applies the migrations, passes as before. The two commands of the
  daily run were run in a copy with nothing installed. The Docker smoke test ran on the committed tree (278 s): a
  fresh builder built the image, its `npm ci` with the strict setting among the steps; the `migrate` step applied
  8 of 8 migrations with `effect` 3.22.4; the PDF printed with Chromium's sandbox on, and the checks of D-144
  passed (no code cache, a stopped server unhealthy after 19 s). The workflow files themselves have not run on
  GitHub: GitHub runs them for `main` and for pull requests only, so they first run with the pull request that
  brings this branch to `main`.
- **Consequences:** `package.json`, `package-lock.json`, `.npmrc`, `docs/assurance/sbom.cdx.json` (the SBOM lists
  `effect` 3.22.4); `tools/dependency-check/` (`auditExceptionRules.mjs`, `checkLockfile.mjs`,
  `installScriptRules.mjs`, `checkWorkflows.mjs`, `checkAudit.mjs`, their tests and the README);
  `tools/deploy-check/deployRules.mjs`; `deploy/Dockerfile`; `.github/workflows/ci.yml`, `docker.yml`, `audit.yml`
  and `.github/dependabot.yml`; `tools/doc-lint/test/ciDependencyGates.test.mjs`; `CLAUDE.md` §3. An upgrade of a
  package with an install script now changes `allowScripts` in the same commit, and an exception renewed on its
  last day can run 120 days. Amends D-029, D-030 and D-110, and `SEC-007`. Open questions Q33 and Q34.

- **Amendment (2026-11-27, D-148):** Dependabot's npm entry has two groups. playwright-core comes as a pull
  request of its own, because its version is tied to the image and to the cookie tests; the other minor and
  patch updates come together as before. For `ubuntu` no minor version is proposed.
- **Amendment (2026-11-29, D-163):** Dependabot proposes a version of an npm package or an action only once it is
  7 days old (`cooldown`); the images keep no wait.

### D-146 · Security repairs, step 30: the insight routes answer only a request with the own-page header, the Hjelp header shows on every page of Canvas's frame, the shortlist's texts say what it holds, and the documents' line references are re-pointed
- **Context:** Four things left at the end of the repairs. (1) D-106's amendment of 2026-11-05 left a residual: the
  insight routes are GETs that write the audit trail (`DATA-007`), they take no CSRF token (D-057), and they told
  our pages' fetch from another site's request by fetch metadata alone, so a browser that sends none was served.
  (2) The pages Express renders itself left out their header (the skip link, the site name and **Hjelp**, `UD-013`)
  for every frame request from our own origin, taking it for our own chrome around the page (D-067's amendment of
  2026-10-24). Since D-130 a launch's last step is a post from our own page into Canvas's frame, so the Deep Linking
  picker and a launch's error page arrived as "a frame from our own origin" and showed no Hjelp link in Canvas; a
  test in full Chromium showed it. (3) Four comments of the «Ta opp i samlinga» list said that it holds "aggregates
  and the teacher's texts only". A gap line also names a wrong answer that learners typed (`INS-003` lists one when
  *k* or more learners gave it), and the list can be printed or projected; DPIA input R30 did not say that. (4) The
  line references of the assurance documents, into source files, `PROGRESS.md` and this file, had moved with the
  repairs: 89 of 392 pointed at other lines than their text.
- **Decision — the own-page header (`DATA-007`, `INS-007`).** The web client adds `x-hvli-request: fetch` to every
  request it sends, from a portal page and from a Canvas page alike (`apps/web/src/api/apiRequest.ts`); the name and
  the value are the contract's (`OWN_PAGE_HEADER_NAME`, `OWN_PAGE_HEADER_VALUE`). Every insight route refuses a
  request without it with 403 `error.forbidden`, for a session and for an ltik, after the sign-in check and before
  View, the rate limit and any audit write (`insightRoutes.ts`, `isOwnPageFetch`); the fetch-metadata rule of D-106
  stays as a second check. Why it holds in a browser without fetch metadata: a navigation, a form, an image, a
  frame or a prefetch cannot add a request header, and another origin's script can add one only after a CORS
  preflight, which `/api` never grants (only the files origin answers one, for reading files; `SEC-004`, D-045). D-057 is
  unchanged: no CSRF token on a GET. *Not chosen:* the CSRF token on these GETs, which a Canvas page does not have.
  *Residual:* a script running on our own origin can fetch these routes, as it can every route; a page that was
  open while the server was upgraded keeps its old script and gets 403 from the Innsikt tab until it is reloaded.
  No other GET of `/api` writes the audit trail (searched 2026-11-26).
- **Decision — the Hjelp header on every page of Canvas's frame (`UD-013`).** `http/pages/helpLink.ts` leaves the
  header out only for a page that our chrome frames (`isChromeFramedPath`: `/h5p/play/:id`, `/h5p/edit/:id`,
  `/h5p/new`, `/lti/play`, `/lti/edit`) and that is asked for as a frame from our own origin. Every other page shows
  it, however the request reached it: the picker and a launch's error page in Canvas's frame, a top-level page, and a
  client without fetch metadata. The list of framed pages is the one `web/chromeRedirect.ts` sends on to their chrome
  page; a test holds the two together.
- **Decision — the shortlist's texts (`INS-003`, `INS-006`).** No behaviour changes. The comments of
  `shortlistEntries.ts`, `printShortlist.ts`, `shortlistContext.tsx` and `InsightShortlist.tsx` say what the list
  holds: aggregates, the teacher's own texts and, for a gap, the commonest wrong answer the view lists, which is
  learners' own words and is listed only when *k* or more gave it. DPIA input R30 says that such an answer can be
  put on the list, which the teacher can print or project.
- **Decision — line references.** Each reference was followed through the repository's history, one document
  line at a time: the commit that last set the reference on its line was found (`git log -L`), and the lines it
  names were mapped from that commit to today's files. 89 moved. Fourteen whose lines had changed themselves were
  read by hand, and one more was found wrong by reading (it was wrong when it was last set). A random sample of 30
  of all 392 was then read against its text, and all 30 held. A reference that was wrong when it was set is not
  made right by following it, so the sample is evidence, not proof. A first try that took the newest commit in
  which a reference's text appeared anywhere in the document moved two right references to wrong lines, where
  several rows carry the same reference; it was undone. Each document's "Written" row names the date. References
  into `PROGRESS.md` and this file move whenever a row or an amendment is added above them, so the decision ID or
  the step named beside a reference is what finds the text.
- **Verified:** `insightForeignRequest.test.ts`: a request without the header, with a wrong value, or with our
  pages' fetch metadata but no header is 403 on all four routes, audits nothing and takes no limit; a navigation,
  another origin's request and an image are refused with the header too; our pages' fetch is served and audited. The
  old code served the requests without the header. `apiRequest.test.ts`: every request of the web client carries the
  contract's header. `pickerHelpLink.e2e.test.ts` (full Chromium, the built web app, the mock Canvas with third-party
  cookies blocked): the picker in Canvas's frame shows one Hjelp link that opens a new tab, and the player frame
  inside `/app/play` has no second header; the first failed on the old rule. `ltiErrorPages.test.ts`,
  `portalPages.test.ts` and `chromeRedirect.test.ts` hold the rule and the list of framed pages.
  `insightSummaries.test.ts`: a shortlist entry names a typed gap answer only when its count is shown (the rule held
  before; with the filter taken out for a trial the test failed). Screenshots of the picker in nn at 1280 and 390 px
  went to the owner.
- **Consequences:** `packages/api-contract/src/openApi.ts` and `routes/insightRoutes.ts` (the 403 names the header);
  `apps/web/src/api/apiRequest.ts`; `apps/server/src/insight/http/insightRoutes.ts`;
  `apps/server/src/http/pages/helpLink.ts`; `apps/server/test/support/ownPageFetch.ts` (the header for tests that ask
  as our pages do); the four shortlist files; `docs/privacy/DPIA-INPUT.md` (R30); threat model T-02; the assurance
  documents' line references. A client that reads insight must send the header. Amends D-106 (its residual is
  closed) and D-067 (which frames get no header); `INS-007` has an "Amended" line. With this step the security
  repairs of steps 1 to 30 (D-117 to D-146) are done; what stays open is in the open questions of `PROGRESS.md`.

### D-147 · Security repairs, step 31: sanitize-html 2.18.2, after a check of the newest versions of the software the content handling stands on
- **Context:** On 2026-11-26 the versions in use were compared with the newest ones: npm's registry for the
  packages, and the projects' repositories at their tags and main branches for the code. Found: (1)
  `@lumieducation/h5p-server` 10.0.4 is the newest release (2025-03-08). (2) htmlparser2 12.0.0 is the newest
  release (2026-03-20); its main branch already keeps the open tags with `push` and `pop` and a count per name,
  which removes the cost that D-126 bounds, but that is not released. (3) sanitize-html 2.18.2 (2026-11-11) is
  newer than the 2.18.1 in use, and it changes how text after a CDATA marker is read. In HTML a browser ends
  `<![CDATA[` at the first `>`; 2.18.1 read on to `]]>` and handed nothing of what lay between to its rules, so
  the cleaner and a browser could disagree about what is markup. 2.18.2 reads it as a browser does. It also
  tightens two cases about `style` content and animated attributes inside SVG or MathML, which no tag list of the
  71 installed libraries allows (their lists hold `a`, `br`, `code`, `del`, `em`, `h1` to `h6`, `hr`, `ol`, `p`,
  `pre`, `strong`, `sub`, `sup`, `table`, `u` and `ul`). `npm audit` listed no advisory for 2.18.1 on that day, so
  `check:audit` and the daily run (D-145) did not show it. (4) H5P core 1.28.0 is the newest tag; the main branch
  prepares 1.29. (5) Of the 100 pinned H5P libraries, 13 have a newer tag in their repository, three of them main
  libraries of the ten types: Interactive Video 1.28.38 (when an interaction counts as a task), Question Set
  1.21.14 (the version number only) and Branching Scenario 1.11.2 (a new minor version, not read).
- **Decision — sanitize-html 2.18.2 (SEC-008, SEC-007).** `apps/server/package.json` pins it exactly; Lumi's range
  (`^2.10.0`) resolves to the same copy, so Lumi's cleaning and ours change together; one entry of the lock file
  changes, and the SBOM follows. The other bounds stay as they are: the size of a text and its open tags (D-126),
  plain text for a field without a tag list (D-140), and the page policy (D-070).
- **Decision — nothing else changes.** htmlparser2 stays at 12.0.0 until a release carries the change; D-126's
  limit of 100 open tags covers the time until then. The H5P libraries stay as pinned (D-078): a newer tag is not
  a release on the Hub, neither of the two that were read is a security change, and an update of content types
  needs its own accessibility and upstream-pin runs. `ts-deepmerge` 7.0.3 (moderate, GHSA-87mf-gv2c-c62c), a
  dependency of Lumi's ClamAV scanner, merges our own scanner settings and nothing a user sends; its fix is a major
  version outside Lumi's range, and it is left.
- **Residual:** a release that closes a weakness without a published advisory is seen only when someone looks, or
  when Dependabot next runs (monthly, the owner's choice; D-145). Lumi's repository could not be read from the
  development sandbox, so changes there that are not yet released are unknown.
- **Verified:** `lumiTextSanitizer.test.ts` has a test of a text with a CDATA marker, for a field with a tag list
  and for a plain field: every word is kept, the allowed tag stays a tag, any other goes. With 2.18.1 it failed
  (the text between the markers was gone); with 2.18.2 it passes. The 842 tests of the text rules, the patterns and
  the validator pass, and so does the gate (step 31 in `PROGRESS.md`).
- **Consequences:** `apps/server/package.json`, `package-lock.json`, `docs/assurance/sbom.cdx.json`,
  `apps/server/test/h5p/semantics/lumiTextSanitizer.test.ts`. Amends D-140 (one sentence of its context, below
  it). The status overview counts 31 steps.

### D-148 · Security repairs, step 32: the monthly package updates taken by hand, an upload that ends inside a part the reader discards, Dependabot's groups, and the image-size exceptions renewed
- **Context:** Dependabot's first proposals after D-145 both failed CI, and the owner closed them on 2026-11-27.
  The npm one held 25 minor and patch updates. One of them, playwright-core 1.56.1 to 1.65.1, cannot be taken
  with the others: the image copies Chromium by its build number (`deploy/Dockerfile`), one type in the
  accessibility support changes, and the cookie tests were proven on the Chromium of 1.56.1 (D-065). The Docker
  one proposed `ubuntu` 24.10 for 24.04: Dependabot counts that as a minor version, but 24.10 is a release
  between two long-term ones, its support ended in July 2025, and its packages have left Ubuntu's archive, so the
  image no longer builds on it. A third update, sanitize-html 2.18.2, was already in (D-147). The other 23 were
  read before they were taken, because a release can close a weakness without a published advisory (D-147):
  the old and the new files of `@fastify/busboy`, `dompurify`, `file-type`, `openid-client` and `oauth4webapi`
  (which `openid-client` brings) side by side, and the other packages and the run-time packages they bring in a
  second reading whose findings were then checked. Found:
  - **`@fastify/busboy` 3.2.6** listens for the error of a part it skips. In 3.2.4 a body that ends inside a
    part past the part limit raised an error nobody listened for. `readMultipart` had the same gap of its own: a
    file under another field name was only resumed. Either way the error reached the process's fault handler,
    which stops the server (D-133). A body that arrives whole does not show it; the parts must arrive over time.
  - **`dompurify` 3.5.0** adds guards against markup that changes meaning when it is read a second time, and
    lets one more kind of link address (`matrix:`) through by default.
  - **`openid-client` 6.9.1** no longer asks for an ID token by itself when a nonce is expected.
  - **`tailwindcss` 4.3.5** changes two rules of the built stylesheet: a `@supports` probe, and a space inside
    empty `var()` fallbacks.
  - **`axe-core` 4.14.1** (through `@axe-core/playwright` 4.14.0) turns on a rule that 4.13 left out by default,
    `label-content-name-mismatch` (WCAG 2.5.3). The accessibility suite then reports it on two of H5P's controls.
  - **`file-type` 22.3.0**, with `strtok3`, `token-types` and `@tokenizer/inflate`, reads ZIP and EBML containers
    more strictly. Nothing in the other packages changes what the server does.
- **Decision — 22 of the 23 updates (SEC-007).** Exact pins in the root, `apps/server` and `apps/web` manifests. In the
  running server: `@aws-sdk/client-s3` and `@aws-sdk/lib-storage` 3.1175.0, `@fastify/busboy` 3.2.6, `dompurify`
  3.5.0, `file-type` 22.3.0, `i18next` 26.7.2, `openid-client` 6.9.1. For building and testing: `vitest` 5.1.1,
  `eslint` 10.15.0, `typescript-eslint` 8.73.0, `eslint-plugin-jsdoc` 65.5.3, `globals` 17.14.0, `prettier`
  3.10.1, `lint-staged` 17.6.2, `tailwindcss` and `@tailwindcss/postcss` 4.3.5,
  `fast-check` 4.11.0, `pdfjs-dist` 6.5.438, `supertest` 7.3.2, `jose` 6.2.18, `oauth2-mock-server` 9.3.0 and
  `@types/yazl` 3.3.1. The lock file is Dependabot's own resolution with playwright-core kept at 1.56.1: 949
  registry packages (954 before), 108 with a new version, 37 of them in the running server; 11 folders are new and
  16 are gone, all for building and testing. One package is new in a production install,
  `@emnapi/runtime` 1.11.3, which npm leaves there and nothing loads (the SBOM decision below). A plain
  `npm install` gave a wider change (it moved packages nothing asked to move), so it was not used. The SBOM follows.
- **Decision — a body that ends inside a discarded part is an ordinary 400 (SEC-005).** `readMultipart` listens
  for the error of a file stream it discards, as it already did for the file it keeps. With busboy 3.2.6 the same
  holds for the parts the parser skips itself. The request is refused with 400, its folder is removed, and
  nothing reaches the process's fault handler.
- **Decision — nothing else in our code changes, and three tests say why.** A link in an uploaded SVG may point
  only inside the drawing (`svgRules.ts`), whatever kinds of address the library lets through; `FeideClient`
  asks for the ID token itself and refuses an answer without one; the built stylesheet's two changed rules leave
  the five public pages pixel for pixel as they were (`nn`, 1280 and 390 px). That comparison needs a build
  without Next.js's build cache: with the cache, the stylesheet of the earlier build is served again.
- **Decision — Dependabot's groups (`.github/dependabot.yml`).** playwright-core has a group of its own, so it
  comes as its own monthly pull request, which stays open as the reminder until the update is done as a step of
  its own, and the other updates no longer wait for it. For `ubuntu` a minor version is not proposed; a new
  digest of 24.04 still is *(verify at the next monthly run)*. The move to a later long-term Ubuntu is a decision
  of its own, together with a Playwright that supports it: 1.56.1 lists Ubuntu up to 24.04 (risk R-10).
- **Decision — the two image-size exceptions run until 2027-03-27 (amends D-030).** Read again on 2026-11-27:
  npm's advisory list names the same two advisories for `image-size`, and 1.2.1 is still what Lumi 10.0.4
  brings. Lumi calls it in one place, for an uploaded file with an image MIME type, after the sanitisers. It
  chooses a parser by a file's first bytes: `icns` at the start, `ftyp` or `JXL ` from the fifth byte, or `ff0a`.
  For an image extension the sniffer accepts only PNG, JPEG, GIF and WebP by their own first bytes (SEC-002), so
  no accepted file reaches one of the three parsers. The date is the latest D-145's 120-day rule allows from the
  day of the review. D-112's three choices stand; the release request to Lumi is the lasting one.
- **Decision — `@axe-core/playwright` stays at 4.13.0 for now.** With 4.14.0 the suite fails 14 of 563 tests,
  all for the one rule: Course Presentation's slide-menu button, whose visible text is the slide's title, and the
  check button of the question types, whose accessible name in the test content is an English sentence while
  the button says «Sjekk». Each needs a repair or a register entry under D-080, and the conformance report's
  text for 2.5.3 changes with it, so the scanner is updated as a step of its own.
- **Decision — the SBOM and the licence check go by what a production install keeps (SEC-007, NFR-005).** The
  gate of this step failed one test: the regenerated SBOM had lost `tslib` 2.8.1, which the AWS SDK loads in the
  server. npm's view of the installed tree differs in two ways from what `npm ci` and then `npm prune --omit=dev`,
  the image build's two steps, leave behind. (1) npm's SBOM has one component per name and version: the first
  installed copy it meets, with that copy's flags. `@tailwindcss/oxide-wasm32-wasi` 4.3.5 is no longer limited to
  wasm32, so the `tslib` it bundles, which only dev tools need, is installed everywhere, and npm met it first.
  (2) vitest 5.1.1 brings a rolldown whose wasm32 binding no longer bundles its helper packages. npm skips that
  binding and `@img/sharp-wasm32` for the platform, but leaves what both depend on, `@emnapi/runtime` 1.11.3,
  installed. npm calls it extraneous and dev; the lock file lists it as optional, and the prune keeps it. It is
  in the image, nothing loads it, and neither the SBOM nor `check:licences` saw it. Now `lockFileCorrections.mjs`
  rewrites a component that npm describes by a development copy as npm writes its production copy, and
  `lockFileProduction.mjs` counts an installed copy as production when the lock file lists its folder as
  production; the SBOM and `check:licences` both use it, and it only adds to the set. The SBOM lists 478 npm
  packages, 473 of them from the registry, and `check:licences` checks 489 entries. Four more helper packages are
  left installed the same way; the lock file lists them as dev, the prune removes them, and they count as
  development.
- **Residual:** playwright-core 1.56.1 and its Chromium stay until the next step, and axe-core 4.13.0 until the
  step above. The two advisories' own pages
  could not be opened from the development sandbox, so the second reading rests on npm's list and on the code.
  The SBOM was compared with a real production install once, by hand; no test repeats the install, and CI does
  not run `npm run sbom -- --check`.
- **Verified:** `multipartUploadCutOff.test.ts` sends four bodies that end inside a discarded part, each in two
  pieces. Before this step two of them reached the process's fault handler (a file under another field name, and
  a part past the part limit); with our listener one did; with busboy 3.2.6 none does. Each is refused with 400
  and leaves no folder. `svgLinkAddresses.test.ts` (ten kinds of address outside the drawing, as `href` and as
  `xlink:href`) and the new test in `FeideClient.test.ts` passed before and after. `FileTypeSniffer.test.ts`
  refuses ICNS, HEIF and JXL bytes under image names. `ciDependencyGates.test.mjs` holds the order of
  Dependabot's groups and the Ubuntu rule. A production install made as the image build makes it, in a folder
  with only the manifests and the lock file, holds the same 473 registry packages as the SBOM; the SBOM first
  written in this step lacked two of them. The `tslib` component is byte for byte the one of the SBOM before this
  step. With either correction switched off, the tests of the real tree and of the two rules fail. The gate and
  the Docker smoke test are in step 32 of `PROGRESS.md`.
- **Consequences:** `package.json`, `apps/server/package.json`, `apps/web/package.json`, `package-lock.json`,
  `docs/assurance/sbom.cdx.json`, `apps/server/src/http/multipartUpload.ts`, `.github/dependabot.yml`,
  `tools/dependency-check/audit-exceptions.json`, `tools/sbom/lockFileCorrections.mjs`,
  `tools/sbom/buildSbom.mjs`, `tools/dependency-check/lockFileProduction.mjs`,
  `tools/dependency-check/checkLicences.mjs`, the two tools' READMEs; tests `multipartUploadCutOff.test.ts`,
  `svgLinkAddresses.test.ts`, `FeideClient.test.ts`, `ciDependencyGates.test.mjs`, `lockFileCorrections.test.mjs`,
  `lockFileProduction.test.mjs`, `buildSbom.test.mjs`, `productionSetGuard.test.mjs`. Amends D-030 (the date) and
  D-145 (Dependabot's groups). Risk R-08 has the new date and R-10 is new. The documents that name the date
  follow, and with them the end date they propose for a stage-1 test install. The line references into this file
  and into `PROGRESS.md` moved by the lines added above them (27 of 44), each compared with the line it named
  before. The status overview counts 32 steps.
- **Amendment (2026-11-28, D-155):** the rule that a link in an uploaded SVG may point only inside the drawing
  is removed with `svgRules.ts` and its test: no SVG is uploaded any more.

### D-149 · Security repairs, step 33: playwright-core 1.65.1 with Chromium 159, and what the new browser changed in the tests
- **Context:** D-148 left playwright-core at 1.56.1, which pins Chromium 141 of October 2025: the browser that
  runs the browser tests and, in the image, prints the portfolio PDF. 1.65.1 (2026-11-13) pins Chrome for Testing
  159.0.8154.6 as build 1255. Dependabot's own pull request for it fails as the first one did (D-148): the image
  copies Chromium by its folder, which has another name and shape (`chromium-1255/chrome-linux64/chrome`), and
  the package is now one bundle, without the internal file the cookie helper read. The update was made by hand,
  on the pinned browser fetched with the package's own installer. Run on Chromium 159, 41 of the server's 234
  real-browser tests failed, and then one journey test and one accessibility test. Each was read; none is a
  fault in the product:
  - **28 for one console message.** H5P Core registers `beforeunload unload` beside `pagehide` to save a
    learner's progress (`h5p.js`, line 2925). Chromium no longer gives a page the `unload` event by default and
    says so in the console: «Permissions policy violation: unload is not allowed in this document.» The other two
    listeners still run.
  - **The wording of refused loads.** «Refused to frame '…'» is now «Framing '…' violates the following Content
    Security Policy directive», and scripts likewise. Three tests read the old wording.
  - **A last request without the test's header.** The xAPI bridge sends what is left when the page is hidden, in
    a request that outlives the page. It arrives with the page's own `Authorization` header and cookies, but
    without the header Playwright adds through the debugger, by which the test server knows its test person.
  - **A better tagged PDF.** A list has its numbering attribute, a list item its `Lbl` (so «1. » is tagged), a
    table caption is a `Caption`, and bold and italic text is tagged inside its cell or paragraph.
  - **Three smaller ones.** `focus({ focusVisible: true })` is followed; an unnamed `<form>` has the role `form`
    in the accessibility tree; and a computed `outline` reads width, style, colour.
  - **The cookie switch.** `--test-third-party-cookie-phaseout` blocks nothing while storage partitioning is
    off, and Playwright still turns partitioning off.
  - **An emulated phone.** Under an emulated device pixel ratio of 2, the full build tells a frame from another
    site the ratio and lays it out at half its width: a frame 300 CSS pixels wide is 150 wide inside. The headless
    shell lays it out right, and Chromium 141 never told such a frame the ratio. In the phone journey the tool's
    frame in Canvas became 144 pixels wide, and the player inside it got no animation frames, so the test's wait
    for the player never ended.
- **Decision — playwright-core 1.65.1 (SEC-007).** The exact pin in `apps/server/package.json` and the one
  package in the lock file; the image copies `chromium-1255`, and the smoke test's checks name the new folder.
  Ubuntu stays at 24.04 (D-148, R-10).
- **Decision — the cookie tests turn on the browser's own setting (LTI-003, amends D-065).**
  `launchCookieTestChromium` starts the full build on a fresh profile whose preferences have «Block third-party
  cookies» on (`profile.cookie_controls_mode`), as a person sets it, and returns that profile's browser, whose
  contexts are separate and all follow the setting. Both variants keep their meaning: with partitioning off, as
  Playwright leaves it, a blocked frame loses its storage too; with partitioning restored, as in stock Chrome,
  only the cookies go. The canary still proves the block before a test relies on it.
- **Decision — the tests read the browser's console in one place (H5P-001, DATA-011).**
  `test/support/browserConsole.ts` says which console message is an error of the page and reads the address a
  page policy refused. One message is not an error of the page: Chromium's notice about H5P Core's `unload`
  listener. We do not send `Permissions-Policy: unload=(self)` to bring the event back: Canvas's frame would
  not pass it on, and H5P saves on the two events that remain. A pin in the player test fails the day the
  notice stops, so the exception cannot outlive its reason.
- **Decision — a test names its person by a cookie where Playwright's header cannot travel (LTI-010).** Only
  the recording endpoint of the bridge's own test reads it; the product is unchanged.
- **Decision — the phone journey emulates the phone at pixel ratio 1 (UD-008).** Reflow is a matter of CSS
  pixels, and at ratio 1 the tool's frame is as wide as its place in the Canvas page.
  `test/browser/emulatedPixelRatio.browser.test.ts` holds that, and pins the halving at ratio 2, so the day the
  browser lays the frame out right the pin fails and the journey can take the ratio back. A real phone has a real
  ratio and is not affected. The accessibility suite's zoom test keeps ratio 2: it runs in the headless shell.
- **Decision — the pins follow the browser.** The PDF's structure as Chromium 159 writes it; the focus option;
  the form's role; the outline's wording. The wrapped-heading workaround in `mappeHtml.ts` stays: 159 still
  drops the space.
- **Residual:** the notice about `unload` shows in every learner's and author's console until H5P Core drops
  the listener. The PDF still has no `LBody`, `THead` or `TBody`, no XMP metadata and so no PDF/UA identifier,
  and its links have no `/Contents`; the manual protocol's list of residuals (J4) follows. Of the 16 report
  drafts in `docs/upstream/` that name a browser, one names the new one (`h5p-questionset-retry-several-sets.md`:
  a test pins its fault, and that test ran on 159). The other 15 keep the browser they were observed in: our
  repairs remove most of those faults before a test sees them, so no test observed them again. Whoever files one
  looks at it in the current browser first.
- **Verified:** one portfolio PDF printed before and after the update has the same text, the same embedded
  fonts and, drawn as a picture, the same 969 588 pixels. The Docker smoke test passes on an image built with
  `chromium-1255`: the PDF is printed as uid 10001 with the sandbox seen in `/proc`, by Chrome for Testing
  159.0.8154.6 (SHA-256 `045558b2…01ae` in the development sandbox). The full gate ran on the new browser; step
  33 in `PROGRESS.md` has its output. Tests: `thirdPartyCookies.browser.test.ts` (9, two new pins),
  `emulatedPixelRatio.browser.test.ts` (2), `player.browser.int.test.ts` (the `unload` pin),
  `h5pPageCsp.browser.int.test.ts`, `xapiBridge.browser.int.test.ts`, `taggedPdf.browser.test.ts`,
  `editorSaveDialog.browser.int.test.ts`, `editorSaveDialogLook.browser.int.test.ts`,
  `journeyPhoneResume.e2e.test.ts`, `keyboardFocus.a11y.test.ts`.
- **Consequences:** `CLAUDE.md`'s trap about the cookie tests names the helper and the new version. The
  documents that describe the browser follow: `docs/EVALUATOR-GUIDE.md`, `docs/ops/docker.md`,
  `docs/accessibility/nfr-003-matrix.md`, `docs/accessibility/manual-test-protocol.md`, the architecture and
  threat-model papers and `tools/sbom/README.md`; entries of earlier steps keep the version they were written
  for. playwright-core 1.65.1 lists Ubuntu 26.04 among its systems, so the move R-10 waits for is possible when
  it is chosen. Dependabot's run of 2026-11-27 proposed a new digest of `ubuntu:24.04`: digests still come, which
  D-148 left to verify. This step takes the update its pull request for playwright-core proposes. On the same day
  the owner turned on GitHub's private vulnerability reporting, secret scanning with push protection, Dependabot
  alerts and code scanning for the repository (`SECURITY.md`, ROS-09); the first code-scanning results are read
  in the next step. No line reference moved: the edits keep each file's line count, and this entry and step 33
  stand at the end of their files. The status overview counts 33 steps.

### D-150 · Security repairs, step 34: the first results of GitHub's code scanning, a ceiling on the Feide login, and the Ubuntu base image of November
- **Context:** The owner turned on GitHub's code scanning (CodeQL in its default setup) on 2026-11-27. Its first
  run on `main` lists 36 findings, each with the severity its query carries, "High": 15 «Missing rate limiting»,
  9 «Bad HTML filtering regexp», 8 «Incomplete string escaping or encoding» and 4 «Incomplete multi-character
  sanitization». 12 are in the running server, 3 in the build tools, 17 in tests and their support files, and 4
  in a copied library (`tools/spec-site/vendor/marked.esm.js`, marked 12.0.2). Each was read against the code it
  names. None is a weakness that can be used. One names a limit the risk list already had (ROS-07): the Feide
  login routes had no ceiling of their own, where ltijs's routes got one in D-141.
- **Decision — a ceiling on the Feide login (AUTH-001, NFR-006).** One network address may send 4 000 requests
  a minute to `/auth/feide/login` and `/auth/feide/callback` together: 2 000 logins of two requests each, far
  above what a campus behind one address sends when a lecture starts. Past that the answer is the portal's
  friendly page with 429 and `Retry-After`, before a login is stored or a callback is looked at. The counting is
  D-141's, now in one module for both groups of routes (`src/http/addressRequestCeiling.ts`): a fixed minute in
  Redis, the address only as its keyed fingerprint, and a request that goes ahead, with one log line a minute,
  when Redis cannot be reached. It is a backstop: it bounds what one address can make the server do, and it is
  no defence against a flood, which is the reverse proxy's (threat model T-111).
- **Decision — three lines in the tools (UD-040, DOC-004, NFR-001).** The accessibility report and the
  traceability matrix escaped `|` in a table cell but not `\`; both escape the two now. The load tool's reader
  of a page's scripts and stylesheets takes a tag and its attributes in any letter case. All three only ever met
  text of this repository; the change makes the lines right, and the scanner's findings on them end.
- **Decision — no change, for these reasons:**
  - **Eight routes without a limit of their own.** `http/api/contentListRoutes.ts` (a signed-in person's own
    list) and three routes of `learningDesign/http/collaborationRoutes.ts` (list, add and remove a co-author)
    are small, bounded requests of a signed-in author; limits per person exist where the person chooses how much
    work the server does (D-120, D-128, D-090). `http/routes/signedUploadRoutes.ts` and
    `http/routes/signedFileRoutes.ts` send a file behind a signed, expiring grant, and two routes of
    `http/routes/staticRoutes.ts` send the pages' own scripts and theme files from two fixed lists. Serving
    files to many requests is the proxy's to limit (T-111).
  - **Two readers of blanks** (`insight/content/gapSolutions.ts`, `learningDesign/safeEditing/answerMarkup.ts`)
    remove simple tags inside a blank once. That is how H5P.Blanks 1.14 reads a blank, and the blanks must be
    numbered as the library numbers them. Neither is a cleaner of markup: the result is compared, or shown as
    text by a page that writes no HTML of its own (D-068). Each place now says so.
  - **17 findings in tests and their support files.** Patterns that read our own test pages, escape our own
    test data, or build small test servers, and never meet text from outside the test.
  - **4 findings in the copied library.** marked 12.0.2 turns this repository's own Markdown into the
    specification website at build time (`tools/spec-site/markdownRenderer.mjs`); nothing of it runs in the
    server or the web app. A newer copy is a tool update of its own.
- **Decision — a finding that needs no change is closed on GitHub by dismissal with its reason, by the owner.**
  The scanner stays in its default setup. A settings file that leaves tests and the library out would need a
  workflow of our own with permission to write security events, which `check:workflows` refuses (tokens that
  only read, D-145), and it would hide later findings in those folders. The two findings on the Feide routes
  may stay listed after the repair, since the query knows a few limiter libraries by name and may not know a
  middleware of our own. If they do, they are dismissed as false positives, with this entry as the reason.
- **Decision — the Ubuntu base image is taken by hand (SEC-007, amends D-148).** Dependabot's monthly pull
  request for a new digest of `ubuntu:24.04` changes the Dockerfile alone and passes CI, but the SBOM and the
  architecture paper name the digest too, and CI does not run the SBOM's check. The digest of 2026-11
  (`sha256:562111b8…`) is taken with all three, and the Docker smoke test ran on the image built from it. A
  digest proposal is taken this way until the SBOM's check runs in CI.
- **Residual:** the two ceilings are far above real use on purpose, so they do not stop a slow flood or one from
  many addresses (T-111, the question to HVL IT about the proxy). A ceiling per address is shared by everyone
  behind that address. One sender on a campus network who sends more than the ceiling uses up the address's
  minute, and the others there are told to try again when they start a login or a launch, for as long as the
  sender goes on; a person already signed in, or in an activity already open, is not affected. It is accepted:
  without the ceiling the same sender fills Redis with pending logins (each lives ten minutes) for the whole
  service, and a limit at the proxy counts by address too. With `TRUST_PROXY` left at 0 behind a proxy, every
  visitor has the proxy's address and shares one count; the runbook says to set it, and nothing at start-up
  checks it. The scanner's settings live in GitHub, not in the repository, and no check holds them (Q34). A
  dismissed finding returns only if its code changes.
- **Verified:** `feideLoginCeiling.int.test.ts` (5: the number; three logins pass and the next two get the page,
  with no login stored; login and callback share the count, and a callback past it writes no audit row; the
  address is never a key; Redis unreachable) failed before the routes ran the ceiling, with five logins
  accepted, and passes after. `launchRequestCeiling.int.test.ts` passes unchanged on the shared module. The
  tool tests (`renderSections.test.mjs`, one in `specTrace.test.mjs`, two in `playerPages.test.mjs`) fail on
  the old lines and pass on the new. The full gate and the Docker smoke test ran; step 34 in `PROGRESS.md`
  has the output.
- **Consequences:** the risk list (ROS-07) and the threat model (T-111 and its summary row) say what the app
  limits itself and what is left to the proxy; the data inventory names the new counter beside the first; the
  runbook and the server's README say that both ceilings count by the address `TRUST_PROXY` gives; spec 02's
  table lists the new files under `AUTH-001`. Q34 and the architecture paper say that code scanning is on.
  No line reference moved: the edits keep each file's line count, and this entry and step 34 stand at the end
  of their files. The status overview counts 34 steps.

### D-151 · Step 35: a Single Choice Set's questions in insight, two label-in-name repairs with the newer accessibility scanner, a site icon, the language of quoted texts, three journey details and four package updates
- **Context:** S6's log left five small things open (a Single Choice Set's answers in insight, the language of a
  text quoted inside a sentence of the Innsikt tab, three details of the journeys without an end-to-end test, no
  site icon, the server's README), D-148 held the accessibility scanner back at 4.13.0, and Dependabot's monthly
  run proposed four npm updates in one pull request, the scanner among them.
- **Decision — each question of a Single Choice Set is a question of its own (INS-002, INS-003, INS-005).**
  H5P.SingleChoiceSet 1.11 sends one `answered` per question, under that question's own `subContentId` (each is
  an `isSubContent` group), and none for the set. The catalogue listed the set as one question under the set's
  ID, so its row never got a learner, and the answers showed only as rows without a name once *k* learners had
  answered. The catalogue now lists each question of a set that has an ID, with its text and its alternatives
  (the first stored alternative is the right one; the library has no feedback text per alternative), and the set
  itself is no question (`src/insight/content/questionShapes.ts` `singleChoiceQuestions`,
  `questionCatalogue.ts`). In an InteractiveVideo the set stays one interaction, answered by a learner who
  answered any of its questions, counted once (`activityCapabilities.ts` `answeredBy`,
  `aggregate/videoEngagement.ts`); a set whose questions have no ID is not listed, since the server stores no
  answer without one. A question of a set now has an answer key like any choice question, so a save that changes
  the number of its alternatives is a change of the answer key (PROD-013, D-137).
- **Decision — the bridge sends a set's answer as the set recorded it (LTI-010, DATA-012; amends D-115).** The
  library shuffles a question's alternatives and keeps two records of an answer: the chosen alternative's place
  on screen (`userResponses`) and its stored index (`userAnswerIndex`). Its statement is written from the first:
  `result.response` is the place on screen, and `success` and `score` say "right" when the alternative shown
  first was chosen (`scripts/single-choice-set.js` lines 202, 203 and 234 at commit d570a968; the default branch
  read on 2026-11-27 is the same). Five learners who all chose the right alternative of one question and a wrong
  one of another gave 3 of 5 "right" for both in one run; the number follows the shuffle. H5P Core calls a
  listener of its outside dispatcher with the instance that raised the event as `this`, also for events of its
  own iframes (`h5p-event-dispatcher.js`, `h5p.js`), so the bridge reads the set's own record and sends the
  stored index as the response, with `success` and `score` to match
  (`packages/hvl-h5p-theme/src/xapiSingleChoiceSet.js`, a fourth player-only script, first of the four). When it
  cannot read the record (another version of the library) it sends the statement without an answer: a question
  then shows its learners and no share right, never a false one. Nothing new leaves the page: an index replaces
  an index in the same fields. The correction goes when a pinned SingleChoiceSet writes the stored index itself
  (`docs/upstream/h5p-single-choice-set-xapi-response.md`); `e2e/singleChoiceSetInsight.e2e.test.ts` then still
  passes without it.
- **Decision — two more repairs of H5P's markup, for WCAG 2.5.3 Label in Name (UD-030; amends D-080 and
  D-148).** `@axe-core/playwright` 4.14.0 (axe-core 4.14.1) runs `label-content-name-mismatch` by default, and
  the suite reports two controls. **(l)** CoursePresentation 1.28's footer button for the slide menu shows the
  current slide's title and is labelled «Vis sidemeny». H5P.Tooltip shows that label and `cp.js` rewrites it
  when the menu opens, so the label stays; the button gets `aria-labelledby` naming the title it shows and then
  itself, and a reference to itself reads its own `aria-label`: the name is «Tre fasar Vis sidemeny» and follows
  a new slide and the open menu without another write. **(m)** H5P.Question 1.5 gives a button the content's
  text for assistive technology (`a11yCheck` and its like) as `aria-label` and the content's button word as its
  text. Content with the two in different languages (an English label on a button that says «Sjekk», as in a
  package made from the libraries' own Nynorsk files, where those texts are still English) has a name without
  the word it shows; the shown word is then put first in the name («Sjekk. Check the answers. …»). A label that
  already holds the word is left alone, which is every activity made in our editor (D-111's overlay). Both are
  attribute-only like the other repairs (`packages/hvl-h5p-theme/src/a11yRepairs.js`): (l) adds two `id`s and
  one `aria-labelledby`; (m) remembers the library's label in `data-hvl-*` attributes so a later label or word
  of H5P's is followed. (l) goes when a pinned CoursePresentation names the button by what it shows; (m) when a
  pinned H5P.Question keeps the shown word in the name. No register entry is needed.
- **Decision — a site icon generated from the tokens (UD-001, DATA-011).** A browser asks every site for
  `/favicon.ico`; without one a visitor's first page logged a 404. HVL has not supplied its logo files, so the
  icon is a plain mark in HVL's colours, not the logo: a rounded square in `primary-dark` with a play triangle
  in `surface` (10.82 : 1). `packages/design-tokens/scripts/siteIcon.mjs` draws it once and `buildSiteIcon.mjs`
  writes `apps/web/src/app/icon.svg` and `favicon.ico` (one 32 × 32 picture, stored without compression so no
  zlib version decides a byte); `npm run tokens:build` and `tokens:check` cover both, so CI holds them like the
  token CSS. Next.js serves them and links them from every page; `/favicon.ico` also answers for a page of
  Express's own that names no icon.
- **Decision — the quoted part of a sentence carries the activity's language (UD-010).** A text of the activity
  that stands in an element of its own already had `lang`. A text quoted inside a translated sentence (a chart
  summary, a table caption, a shortlist line, an announcement, the list's title in the printout and the
  projection, and a chart's label) now has it too: the sentence is built with its quoted range, found by the
  placeholder's place and never by searching for the value, and written with only that range in `<span lang>`
  (`apps/web/src/features/insight/quotedText.tsx`). A fallback name («Spørsmål 3 (utan tekst)», «Oppgåve utan
  tittel») is never marked. No text changed.
- **Decision — three details of the journeys have an end-to-end test (PROD-001, PROD-003, UD-021, NFR-001,
  INS-003).** `e2e/journeyVideoPattern.e2e.test.ts` plays J1's steps 2 to 5 with the video pattern: the editor
  opens with the Interactive Video skeleton (three check questions at 150, 300 and 450 s and a summary task),
  **Sjekk og publiser** reports the missing video, the author pastes a Panopto link in H5P's own dialog and
  saves, and the check then reports V-VID-CAPTIONS in place of the missing video; every request off the machine
  is refused and recorded, and none was made. `journeyPhoneResume` times J2's step 1, from the click in Canvas
  to a started activity: under 3 s for the quicker of the journey's two opens, since a busy machine only adds
  time (about 0.6 s on the development machine). It is one learner with no network profile; NFR-001's 200
  learners and its Fast 4G profile stay the load test's and Lighthouse's (D-114). `journeySeminarInsight` prints
  J3's list: the page's print call is held back, Chromium prints the document to a PDF, and the paper holds the
  list's title, the question, its share and the feedback, and no tab, heading or button of the page. The
  governance journey no longer excuses every failed resource, only the two answers that say a visitor is not
  signed in.
- **Decision — four package updates taken by hand (SEC-007).** `@aws-sdk/client-s3` and `@aws-sdk/lib-storage`
  3.1176.0, `typescript-eslint` 8.74.0 and `@axe-core/playwright` 4.14.0, by exact pin. The lock file's changed
  entries are the same versions and checksums as Dependabot's proposal; one nested package that npm would also
  have moved stays where it was. The SBOM lists 478 npm packages, as before.
- **Residual:** the correction of a set's answer reads two fields of the library's instance, which no interface
  promises; the end-to-end test on the real library fails if they move, and the fallback is an answer that is
  not sent. An answer a set sent before this step keeps the place on screen; there is none outside test data. A
  question removed from a set after *k* learners answered it is listed without a name, like any removed question
  (D-121). The union of a set's learners in a video list is one more count about the same learners; it is
  suppressed below *k* like every count, and nothing is added to what a statement stores. Repair (m) puts a
  Nynorsk word before an English sentence in one name; a screen reader reads both with the page's voice, as it
  read the English sentence before.
- **Verified:** tests written first. `e2e/singleChoiceSetInsight.e2e.test.ts` plays a Column with a set of two
  questions as five Canvas learners in the real player: on the old code the view held two rows without a name,
  each 60 % right in that run, though every learner chose the right alternative of one and a wrong one of the
  other; now each question has its name, 5 learners, 100 % and 0 %, and its alternatives with their counts.
  `test/insight/singleChoiceSetQuestions.test.ts` (6: the catalogue, a set as main library and malformed sets, a
  view's numbers, the answer key, the video interaction and its count) failed on the old catalogue;
  `packages/hvl-h5p-theme/test/xapiSingleChoiceSet.test.ts` (5: the stored index, a statement of another library
  left alone, no answer without the record, nothing changed, the bridge with the raising instance) failed before
  the correction existed. `a11yRepairsLabelInName.test.ts` (6; five failed before their repair), and the
  accessibility suite with the newer scanner: 14 of 563 tests failed for the one rule before the repairs, none
  after. `packages/design-tokens/test/siteIcon.test.ts` (6) and the browser test of the icon in
  `test/web/webPages.browser.int.test.ts`, which found no icon link on the old build. The language marks:
  `apps/web/test/features/insight/InsightQuotedLanguage.test.tsx` (5) and `quotedText.test.tsx` (6); of the
  five, three failed before, and the two that passed guard what must stay unmarked. The three journey tests
  above. The full gate and the Docker smoke test ran; step 35 in `PROGRESS.md` has the output.
- **Consequences:** `CLAUDE.md` §2 names the bridge's four scripts, and the theme's README and the tests that
  list them follow. Three report drafts are added to `docs/upstream/` (the set's statement; the slide-menu
  button's name; a question button's name and MultiChoice's untranslated labels). The READMEs of the design
  tokens and the web app name the generated icon; the server's README describes the server as it is today, not
  as of Session 4. The conformance report is rewritten from a run recorded with axe-core 4.14.1: criterion 2.5.3
  now has a rule that runs. The evaluator guide's `NFR-001` row names the timed open. No line reference moved:
  this entry and step 35 stand at the end of their files, and the one in-line edit keeps its file's line count.
  The status overview counts 35 steps.

### D-152 · Step 36: suggested repetition dates after publishing an Etterarbeid activity (PROD-014)
- **Context:** `PROD-014` (COULD, S6) was the one product requirement never built: after publishing an
  *Etterarbeid* activity, the author is shown suggested repetition dates and gets a one-click copy to place in a
  later Canvas module. Until now the phase text told the teacher to place the same activity again «nokre dagar og
  veker etter». What the requirement needs was there: the time of publishing in the activity's detail, the phase
  in the learning design, the studio's copy (`PROD-007`, D-091) and dates in the three languages.
- **Decision — where and when it shows.** On **Sjekk og publiser**, under the panel, for as long as the activity
  is published and its stored phase is `etterarbeid`; not only in the moment after publishing, so an author who
  comes back a week later still sees the dates. The tab reads the phase from the learning design
  (`useActivityPhase.ts`), which only people who may edit the activity can read, and reads it again whenever the
  page has loaded the activity again. Nobody else gets the block, and neither does a draft, another phase, no
  phase, or a learning design that cannot be read. After a first publish one status message says both that the
  activity is published and that the suggestion is under the button (WCAG 4.1.3): `CheckPanel` takes the key of
  that message from the tab.
- **Decision — the dates (PEDAGOGY).** Two dates: the calendar days 7 and 21 days after the day of the last
  publishing, counted in Europe/Oslo and written with their weekday (`repetitionDates.ts`, `formatLongDate`).
  The weekday's name is the web app's own text (`weekday.*`), because Chromium has no Nynorsk names and Bokmål
  names Saturday and Sunday otherwise.
  The two distances are the requirement's own example and fit a course week: one repetition the week after and
  one three weeks after. The guide and the *Etterarbeid* patterns already cite the research on practice spread
  over time (reference `cepeda2006`, among the references ALU has still to verify). The distances are a constant
  of the web app, not content: ALU cannot change them without a change of code. If ALU wants other distances,
  they move to `content/laeringsdesign/phases.yaml` (D-083); the question is in ALU's review packet. Publishing
  is the one date the tool knows, so the dates count from it, and the block says to count from the day the
  students first do the activity when that is later.
- **Decision — a copy, not the same activity placed again.** The requirement asks for a copy, and the stored
  data says why: a learner's resume state is one row per activity, learner and course (`H5PUserData`,
  `H5P-005`), so the same activity placed in a later module opens with the answers of the first round, and its
  insight view holds both rounds as attempts of one activity. A copy starts empty and has an insight view of its
  own, so the first round and the repetition can be compared. The copy is the studio's own
  (`POST /api/content/:id/duplicate`): a private draft of the author's with the source's phase, outcomes,
  minutes and purpose, opened on **Rediger**; the server decides who may copy and how often (20 copies in ten
  minutes per person). The block tells the author to give the copy a name that shows it is a repetition and to
  publish it before placing it, because the Deep Linking picker lists a draft and does not let it be chosen. It
  asks for one copy for each repetition: two placements of one copy would share their answers again.
- **Decision — the phase text follows.** Etterarbeid's `canvasPlacement` in `content/laeringsdesign/phases.yaml`
  no longer says to place the same activity again; it says that the author gets two suggested dates after
  publishing and can make a copy for a later module (nn, nb, en). The content's status stays `proposed`: the
  sentence and the two distances are questions to ALU (`docs/reference/alu-review-s5.md`).
- **Not built, on purpose:** no reminder, e-mail or calendar entry; nothing new is stored (the dates are worked
  out in the browser from `publishedAt` each time); nothing is shown to learners; nothing in the Canvas views
  (`/app/*`), where the copy does not exist because it needs a portal session.
- **Residual:** the dates count from the last publishing, so publishing again with new reasons («Grunngje på
  nytt») moves them, and an activity published well before its students meet it gets dates that are too early;
  the block's own sentence covers both. A published row without a time of publishing shows no suggestion; only
  rows published outside the publish flow are such rows, as some test seeds are. The copy keeps the source's
  title until the author changes it, so two activities of one name can stand in the author's list and in the
  picker. A copy keeps the phase, so a published copy shows a suggestion of its own, counted from its own
  publishing. The tab reads the phase when it opens and again each time the page has loaded the activity again
  (a save, a change of status or of sharing): one small request each time.
- **Verified:** tests that failed first: `apps/web/test/features/repetitionDates.test.ts` (13: the two
  distances, the Oslo calendar day, both changes of summer time, the turn of the year, a leap day, a machine in
  another time zone, times that cannot be read or written), `useActivityPhase.test.tsx` (5: read again after a
  reload, never another activity's phase, no request without the right to edit, none or unreadable),
  `RepetitionSuggestion.test.tsx` (5: the region, the dates as `<time>`, nb and en, the copy, a refused copy),
  `CheckTabRepetition.test.tsx` (9: after publishing with its status, on opening, the five cases that show
  nothing, another phase's plain status, the way back to draft) and one more case in
  `test/i18n/formatDate.test.ts` (the long date, with Nynorsk's «laurdag» and «sundag»).
  `apps/server/e2e/repetitionSuggestion.e2e.test.ts` failed on the old build and passes on the new: for a stored
  time of publishing that is Saturday in Oslo and still Friday in the browser's own time zone, the two Saturdays
  named in Nynorsk; the copy pressed with the keyboard; the copy a private draft with the phase. The accessibility suites walk the tab in its published
  state as one more seeded view (`repetition` in `a11y/support/catalogue.ts`): axe in both colour modes, reflow
  in both orientations, reduced motion, zoom and text spacing, target size, the skip link and visible focus,
  the page language and own-origin requests, 12 tests. The full gate and the Docker smoke test ran; step 36 in
  `PROGRESS.md` has the output.
- **Consequences:** `PROD-014` is built, and TRACEABILITY, the hand-off index, the meeting brief and the
  Evaluator Guide (limitation 24 and the end-to-end row) say so; spec 00 notes how. No change of server,
  database or contract, and no new stored data, so the data inventory and the DPIA input stand as they were.
  The web app's README has a row for the suggestion. The conformance report is rewritten from a run with the
  new view. No line reference moved: this entry and step 36 stand at the end of their files; the edits in the
  Evaluator Guide, the hand-off index, the meeting brief, the phase file and ALU's packet keep their line counts;
  spec 00 and the web app's README grew, and no reference points into either. The status overview counts 36
  steps.

### D-153 · Step 37: every uploaded file comes from the files origin; the picture tool works; two start-up items (SEC-004, H5P-001, NFR-002, NFR-006)
- **Context:** `SEC-004` asks that files users upload come from a separate origin, so a script in a crafted file
  can reach neither the app's origin nor its cookies or the ltik. Since S6 that held for the player (D-110's
  amendment of 2026-11-05). Two exceptions stood as `SPEC-DEVIATION: D-110`: the editor's saved files and fresh
  uploads came from the app origin (`/h5p/editor-files/…`, `/h5p/uploads/…`), because H5P's picture tool was
  expected to fail on a picture from another origin; and two routes on the app origin served an activity's
  files and fresh uploads to a session cookie (`GET /h5p/content/<id>/<file>`, `GET /h5p/temp-files/<file>`),
  kept as H5P's fallback. Before anything was planned, a browser test pressed «Rediger bilete», turned a
  picture and saved it in the real editor, in four set-ups: as the code was, the tool did not open at all
  (`Cropper is not defined`); with the tool's script added, it worked; with the pictures from the files origin
  and H5P's `crossorigin` setting, it worked; with the pictures from the files origin and without that setting,
  the browser refused the export («Tainted canvases may not be exported»), as D-110 had expected.
- **Decision — the picture tool's script (`H5P-001`, `H5P-009`).** H5P's editor does not load the tool's script
  (`libs/cropper.js`) with the page. `h5peditor-image-popup.js` fetches it when the tool is first opened, with
  jQuery's `dataType: 'script'`, and jQuery runs a same-origin script by adding a `<script>` element with its
  text: an inline script. No H5P page of ours allows inline script (D-070), so the browser refused it, jQuery
  reported success all the same, and the tool threw at `new Cropper(`. «Rediger bilete» has therefore done
  nothing since the editor got its page policy, wherever the picture came from. The policy is not relaxed.
  `EDITOR_ON_DEMAND_SCRIPTS` (`apps/server/src/h5p/h5pAssets.ts`) puts the file among the editor frame's own
  script files, which `script-src 'self'` allows; the tool's own attempt is still refused at its first opening,
  with no effect, because `Cropper` is then defined. A test fails when the pinned editor stops loading the file
  that way. No test had pressed the button, so nothing had shown the fault. A report for H5P's editor is drafted
  (`docs/upstream/h5p-editor-cropper-loader.md`). The first reading of the fault, that the server library's file
  list lacked the script, was wrong: that list follows H5P's own, and the second reader of the change found the
  loader.
- **Decision — the editor's files come from the files origin (`SEC-004`, `H5P-007`).** The editor page now
  points H5P at `<files origin>/h5p/editor-files/<grant>/<contentId>` for saved files and at
  `<files origin>/h5p/uploads/<grant>/<owner>` for fresh uploads (`h5p/render/editorIntegration.ts`), in the
  portal and in Canvas (`/lti/edit`) alike. The files origin's router serves three paths, each to its own kind
  of grant (the player's, the editor's, an account's uploads; `http/filesOriginRouter.ts`): the grants are
  signed with different purpose keys, so one kind opens nothing on another's path. On the app origin nothing
  reads a file on those three paths: they answer 404 whatever the grant, and a request that carries an ltik is
  refused before it reaches them, as on every address that is not on its list (D-130; `http/createH5pRouter.ts`). The editor's settings carry
  `crossorigin: 'anonymous'`, as the player's have since S6: H5P then loads each uploaded file in CORS mode
  without credentials, and the files origin already answered every request with
  `Access-Control-Allow-Origin: <app origin>` and never `-Credentials`. That is what lets the picture tool draw
  a picture into its canvas and export it. The editor page's policy names the files origin in `img-src` and
  `media-src` and nowhere else (`http/h5pPageCsp.ts`): nothing from it runs as script, is framed, or is fetched
  by script (`connect-src 'self'` stands).
- **SECURITY — what CORS gives here.** A script on the app origin may read the bytes of a file whose signed
  address it holds. It could before, when the editor's files were same-origin. No other origin may, and no
  cookie, session or ltik is ever sent to the files origin or read there. A grant is still bound to one activity
  (or one account's uploads), to one purpose, and to its 12 to 13 hours.
- **Decision — the two cookie routes are removed.** A browser test opens the editor of each of the ten content
  types on its example, then copies the Image Hotspots example with H5P's own copy button and pastes it over a
  draft and into a new activity (`e2e/editorFilesOrigin.e2e.test.ts`). Every request for an uploaded file went
  to the files origin; none went to the app origin. H5P asks `<url>/content/<id>/…` only when a page names no
  `contentUrl` for an activity, and both our pages name one; a pasted piece's files are asked for under the
  page's signed addresses, never under those routes. So `http/routes/fileRoutes.ts` is deleted: both paths
  answer as any path that is no route, to the file's owner too. Tests that read a stored upload back use its
  owner's signed address.
- **Known limit — a pasted picture shows after «Lagre».** A piece copied in one activity and pasted into another
  (or into a new one) carries the first activity's file names. H5P asks for them under the pasting page's own
  signed address, and a grant opens one activity's files (or one account's uploads) only, so the files origin
  refuses and the editor shows the picture's alternative text. Saving copies the files into the activity
  (D-092), and from then on the picture shows. It was so before this step, with the same refusal on the app
  origin; the browser test of the paste ran on both. Showing it earlier would need a grant that speaks for a
  person and a View check on the files origin, which reads no session by design. Not built.
- **Decision — the start says how many proxies it trusts (`NFR-006`).** Production runs behind a reverse proxy
  (threat model, assumption A1). With `TRUST_PROXY` left at 0 the app then takes the proxy's address for every
  visitor's, so the request ceilings per address on the Feide login and the LTI login and launch count everyone
  as one. Every start now writes the setting in one line, and a production start with 0 writes one warning
  (`server/proxyTrustWarning.ts`). The start is not refused: a server with no proxy in front is a valid set-up,
  and the app cannot see which it is. The local stack runs in development mode, so its smoke test cannot show
  the warning; the test of the real start reads the line with the setting.
- **Decision — the standstill watch reads its own clock (`NFR-002`, D-144).** The watch used Node's
  `monitorEventLoopDelay`, which records a standstill when its own timer next runs. When the event loop ran
  again and the watch's check ran before that timer, the check read a measurement without the standstill, and
  the line came one check (10 s) late; one run of the image's smoke test on GitHub failed on that. The watch now
  reads the clock at a beat of 20 ms and at every check; what a reading shows beyond one beat is time the loop
  did not run, and each reading starts the next measurement. The first check after a standstill reports it,
  once, whichever timer runs first. A standstill is measured up to 20 ms short, as before.
- **Residual:** the files origin is a sub-host of the app's host by default (`files.<host>`), so the two are the
  same site; a separate registrable domain isolates more and is HVL IT's choice (D-110, the runbook). The app
  origin still sends an activity's `.h5p` export (`GET /h5p/download/<id>`): a zip, sent as a download with
  `nosniff` to a signed-in person who may see the activity; it holds the files and shows none. The files origin
  is chosen by host name, and behind a trusted proxy by its `X-Forwarded-Host`, so the proxy must set that header
  itself (the runbook; the start-up warning now says so). A grant stands in the path of a file address, so the
  proxy's access log should mask that segment; the runbook's checklist asks for it. The
  upload defences stand unchanged (sniffing, the SVG sanitiser, `nosniff`, the sandbox policy, the malware
  scan). H5P's `crossorigin` setting applies to files with a relative path only, so outside media (Panopto)
  load as before. At its first opening the picture tool still asks for its script as inline script, and the
  browser writes one refusal to the console; the browser test of the tool names it and allows nothing else.
- **Verified:** tests that failed first. `test/h5p/H5pFactories.test.ts`: the editor frame's scripts hold
  `libs/cropper.js`, and the pinned tool still loads it the refused way. `e2e/editorImageTool.e2e.test.ts`: «Rediger bilete» opens, turns, crops and saves a saved
  picture with real presses, with no page error; the saved picture and the edited upload both came from the
  files origin and nothing from the app's own. `test/h5p/render/editorIntegration.test.ts` and
  `test/http/h5pPageCspFiles.test.ts`: the addresses, the setting and the policy. `test/http/editorFiles.int.test.ts`
  on the whole app: each kind of grant opens its file on the files origin with the user-file headers, CORS for
  the app and no cookie; the same addresses are 404 on the app origin; a grant opens no other activity's or
  account's file, expires, and opens nothing on another kind's path; the Canvas editor page points at the files
  origin. `test/http/contentFiles.int.test.ts`: the two cookie routes answer 404 to the owner (200 before).
  `test/server/eventLoopWatch.test.ts`: a check straight after a standstill reports it (0 before), and the next
  one does not. `test/server/proxyTrustWarning.test.ts` and the start test in `main.smoke.test.ts`. The Docker
  smoke test asks for the player's file, the editor's file and a fresh upload on the files origin and gets 404
  for each on the app origin. Two reads of the change by other readers, one of them on the security rules
  alone; step 37 in `PROGRESS.md` has what they found and the gate's output.
- **Consequences:** `SEC-004` holds for every uploaded file; its amendment in spec 01 says so, and the
  `SPEC-DEVIATION: D-110` marks for the two exceptions are gone from the code. The threat model, the ROS
  analysis, the architecture paper, the review guide, the hand-off index, the runbook, the server's README and
  the Evaluator Guide (limitation 10, the end-to-end row) follow. No change of database or contract and no new
  stored data, so the data inventory and the DPIA input stand. The status overview counts 37 steps.

### D-154 · Step 38: the choices at each decision of a Branching Scenario in insight (INS-004, LTI-010, DATA-012, INS-006)
- **Context:** `INS-004` (SHOULD) asks that the view shows, for a BranchingScenario, the distribution of choices
  at each decision node and how many learners used a retry path. D-115 did not build it: a choice is in no
  statement H5P dispatches, and it asked for a probe and a decision of its own first. **The owner chose to
  build it**, as the last of six follow-up parts, and approved this design on 2026-11-28 after the probe, with
  a note for the data protection officer about what is stored (`docs/privacy/DPIA-INPUT.md`).
- **Probe (2026-11-28; H5P.BranchingScenario 1.10.1 and H5P.BranchingQuestion 1.0, the real example package in
  Chromium).** Four runs: through the example's loop back to a decision, with the back button, with a reload
  after the first choice, and with «Start på nytt» at the end. What P1 found stands: a choice with a feedback
  screen dispatches `interacted` without a result, and the last choice before an end screen dispatches
  nothing. But the scenario fires an event of its own, `navigated`, on every move. On a choice its data holds
  `chosenAlternative`, the option's index, also for the last choice. By the time a later listener runs, the
  scenario has put the question's own `answered` statement (H5P's report contract, `getXAPIData()`) last on
  its list `xAPIData`: the interaction type `choice`, the object ID `<content ID>?subContentId=<the node's>`,
  the category `H5P.BranchingQuestion-1.0` and `result.response`, the index. A decision made again (after the
  loop or after the back button) is a new entry, in order. The back button (`reverse`) and a resume after a
  reload (`isResuming`; the list comes back from the saved state) add no choice, and a restart empties the
  list. The list also holds the entries of the scenario's content pages: the scenario puts the entry of the
  node it leaves there on every move, a back move and a resume too, and such a page dispatches its own
  statements as every other content does.
- **Decision — the bridge sends what H5P kept about a choice (`LTI-010`; `SPEC-DEVIATION`).** `LTI-010` says
  the bridge sends what `H5P.externalDispatcher` raises. For a choice it sends what H5P made and kept without
  dispatching. A fifth player-only script (`packages/hvl-h5p-theme/src/xapiBranchingChoices.js`) watches a
  BranchingScenario from the first xAPI event that instance raises, the root's `attempted` when H5P attaches
  it, which comes before any choice (H5P Core calls a listener with the raising instance as `this`, D-151; no
  other library's semantics names a BranchingScenario, so it is never inside another type). On `navigated`
  with a whole-number `chosenAlternative` and no `isResuming`, it reads the list's last entry when that entry
  is new since the last move, is an `answered` of a BranchingQuestion and answers with the same index.
  Anything else (another version of the library that keeps its record elsewhere) sends nothing: a decision
  then shows no learners, never a wrong count. It hands the bridge a new object with that statement's verb,
  object and context and, as its result, the index alone. H5P's result also holds `completion` and how long
  the learner stayed at the decision; insight reads neither, so neither leaves the page (`DATA-012`). The
  bridge cuts and queues what it is handed like a dispatched statement (`xapiStatements.js` `cut`): the verb,
  the object ID, the interaction type, the parent and category IDs and the index. The question's text, its
  options' texts and the feedback text that H5P puts in the statement do not leave the page. A choice carries
  the attempt it was made in: H5P raises the scenario's root result inside the move that ends a run, before
  the listener is handed that move's choice, so a choice handed on in the same turn of the event loop as a
  root result gets the attempt that result closed (the first run of the browser test sent the last choice of
  a run with the next attempt's number). **Not deviated:** `LTI-011` and `DATA-012`. The server takes the
  statement by the schema and the rules it had (`answered` of a part with a UUID `subContentId`; a `choice`
  response is kept), and stores the same fields in the same table. No migration, no new column.
- **Decision — what the view shows (`INS-004`).** For a BranchingScenario the report has one entry per decision
  (a BranchingQuestion node with a `subContentId`), in the content's order: the question, each option with the
  number of learners whose **first** choice at that decision it was, and the number of learners who **chose
  again** there, which is `INS-004`'s retry path: a learner with more than one stored choice at the decision
  in the view, through a loop, the back button or a new run. A stored answer counts as a choice only when it
  is a whole-number index of one of the decision's options. The decisions of the current content are not
  questions: they are in no row of the question list (`INS-002`) and have no share right. A decision that is
  no longer in the content can only have answers in an older version; in a view of that version it is, like
  a question that was removed, a row without a name once *k* learners answered (D-121, D-136). Like
  `INS-003`'s distributions the entries are shown for the current version only, since the option texts come
  from the current content. The CSV export has the same figures (`INS-009`). The summary sentence names the
  option most learners chose first; options with the same highest count are named as a tie.
- **PRIVACY — the rules of the new figures (`INS-006`, D-106).** A decision's options are one additive group:
  the first choices divide the learners who chose there, so the cells follow `additiveGroupCells` (a cell of
  1 to *k* − 1 is hidden, and a complement with it). «Chose again» is a count of learners, hidden below *k*
  and with a hidden decision. A view whose starters are hidden hides every cell. The view never shows one
  learner's choices or path, no figure across two decisions (no "of those who chose A, …"), and no time of a
  choice.
- **PRIVACY — what is new in storage (`DATA-012`).** Before, a BranchingScenario left a learner's start, the
  completion and the end score. Now each choice is a row: the pseudonym, the activity, version and course, the
  decision's `subContentId`, the option's index (never a text), the attempt ID and the time the server
  received it; no score, no `completion` and no duration. The yearly purge (`DATA-003`) and a data subject's
  export and erasure (`DATA-008`) cover the rows as they cover every `XapiStatement` row. Three things go to
  the data protection officer in the DPIA input, as residuals **R42** and **R43** and its question 9. R42: a
  cell holds first choices, and a part of the scenario that can be reached only through one option was
  reached only by learners who chose that option at some time. So the learners of a later decision there,
  less the earlier decision's «chose again», bound that option's cell from below, also when it is hidden;
  with nobody choosing again and no drop-out they give it, and the small cell beside it follows. A question
  on a page there and the completion count bound the same way. The reader must know the scenario's graph.
  Nothing in the code closes this: hiding every cell such a bound touches would empty the section for most
  small groups, so it is recorded, not closed. R43: from the stored rows, not from any view, one pseudonym's
  path through a scenario can be put together; and a choice in a dilemma can show an attitude, not only
  knowledge, which a quiz answer rarely does.
- **Decision — a decision's options are part of the answer key (`PROD-013`, D-137).** Insight counts by the
  option's index and shows the option's current text. The structure signature (D-093) already makes a save
  that adds or removes an option, or points one at another node, a structural change: it asks first and
  resets the learners' progress, as before. A save that rewords an option or swaps two options that lead to
  the same node kept the version, and earlier choices would stand under another text. The answer key of a
  decision is therefore its options' whole plain texts in stored order (`src/insight/content/answerKeys.ts`;
  the text is compared whole, also past the 300 characters the view shows): such a save starts a new version
  and keeps the learners' progress, as a changed answer key does. A reworded question keeps the version.
  Unlike a choice question, whose key is only which options are right, a decision has nothing else to be
  judged by than the options themselves.
- **Decision — a decision's table fits a phone.** The tab's tables are held at least 36 rem wide and scroll in
  their own region, which a table of several columns needs (`UD-008`). A decision's table has two columns, so
  it takes the width it is given and wraps its texts (`ScrollTable`'s `fit`); at 390 px nothing scrolls
  sideways.
- **Verified:** tests that failed first. `packages/hvl-h5p-theme/test/xapiBranchingChoices.test.ts`: each
  choice is handed on once, a choice made again too, nothing on a resume or for an entry that is not this
  choice, and what is handed on is a copy with the index alone. `xapiBranchingChoicesBridge.test.ts`: the item
  that leaves the page holds no text, no time and no `completion`, and the attempt it was made in. In Chromium
  with the real libraries (`apps/server/test/h5p/xapiBranchingChoices.browser.int.test.ts`): an upstream pin
  of what the scenario keeps and does not dispatch, then the bridge's items through a loop, the last
  decision, the back button, a reload while a feedback screen shows (H5P then presses the option again
  itself) and a restart: each choice once, also after the bridge's next batch, in the attempt it was made in.
  `test/insight/branchingChoices.test.ts`: the figures of a fixture of 20 learners worked out by hand
  (`test/insight/fixtures/README.md`), a decision that is no question, the complement of a single small cell,
  a hidden decision that hides its 0; against the report builder as it was, five of its six tests failed.
  `branchingSuppression.property.test.ts`: for random plays and *k* from 3 to 7 no figure is about 1 to
  *k* − 1 learners, no hidden option follows from its decision's learners, every shown figure is the true
  one, and the CSV rows carry the same cells; the checker looks at each decision by itself, not at the graph
  (R42). `branchingDecisions.test.ts`: the real example's decisions, and the answer key over the whole text.
  `test/learningDesign/safeEditing/answerKeyVersions.int.test.ts`: through the save route, a reworded option
  starts a new version and keeps every state, a reworded question does not (it failed against the key as it
  was). `test/xapi/xapiStatementRow.test.ts`: the cut statement is stored with its index and nothing else of
  a result. `e2e/branchingInsight.e2e.test.ts`: five Canvas learners play the real scenario, and the
  teacher's view and the author's tab show the counts. `a11y/axeInsightBranching.a11y.test.ts` and
  `apps/web/test/features/insight/InsightBranching.test.tsx`. Not tested with the real library: a scenario
  whose page is itself a question (the example has none; the unit test's stand-in covers it). The three
  browser tests also ran with every answer 1.5 s late and with every processor busy before the first push;
  the slow run found a one-second wait in the end-to-end test, which is corrected. Step 38 in `PROGRESS.md`
  has the gate's output and what the second reader found.
- **Consequences:** `INS-004` is built; its amendment in spec 05 says what the view shows, and `LTI-010` (spec
  02) and `DATA-012` (spec 05) carry theirs. The DPIA input has O4, O7, R42, R43 and question 9, and the data
  inventory the two fields' new use; the threat model, the ROS analysis and the human-review checklist point
  there. `docs/handoff/branching-paths.md` is now a record of what was built, and the hand-off index, the
  meeting brief, the READMEs, the glossary and the Evaluator Guide follow. A report for H5P is drafted
  (`docs/upstream/h5p-branching-scenario-choice-statement.md`). No migration and no new stored field. Plays
  from before this step have no stored choices, so their decisions show no learners. One figure of
  `INS-001` changes for a scenario: the median time on task is measured from a page load's first to its last
  stored statement, so a learner who chose at least once without finishing now has a measured time, where
  such a play had none. The status overview counts 38 steps.

### D-155 · Step 39: SVG files are no longer accepted, and the SVG cleaning is removed (SEC-001, SEC-002, SEC-004, NFR-002)
- **Context:** D-003 kept SVG as an accepted content file type ("SVG stays usable for diagrams"), and D-044
  built a cleaning pipeline for it. D-118, D-119 and D-120 then had to bound that pipeline: a linear scanner
  for style text, a worker thread with a time, a memory and a waiting limit, and a limit per author. Lumi
  10.0.4's own default content list has no `svg`. A check on 2026-11-28 found that none of the ten content
  types needs an SVG content file; that no seed package holds one under `content/`; that H5P's picture dialog
  offers JPEG, PNG and GIF only (`h5peditor-file-uploader.js`), so an author reaches SVG by drag and drop, by
  choosing all files, or through an imported package; and that no guide or help text names SVG. **The owner,
  who also leads ALU, decided on 2026-11-28 to stop accepting SVG and to remove the cleaning,** and approved
  this design the same day.
- **Decision — SVG is refused on both upload paths (`SEC-001`, `SEC-002`).** `svg` leaves the content allowlist
  (`CONTENT_WHITELIST`). An editor upload whose name ends in `.svg`, in any letter case, is refused by
  `FileTypeSniffer` with `upload.file.svgNotAccepted`, which tells the author to save the picture as PNG. A
  `.h5p` import with a `.svg` content file is refused whole, before Lumi unpacks it
  (`h5p/libraries/packageContentFileTypes.ts`), with `upload.package.svgNotAccepted`, which names the file.
  Nothing is imported, so an activity is never changed silently. The same check answers any other content
  file type outside the list with `upload.package.fileNotAllowed`, and a content file without a type with
  `upload.package.fileWithoutType`, each with the file's name; before, Lumi's `package-validation-failed`
  reached the author as `error.badRequest` only. The check reads exactly the entries that are unpacked as
  content files (`isUnpackedContentFile` in `checkedPackageReading.ts`): Lumi passes over a name that starts
  with a dot or an underscore, such as the `.DS_Store` of a hand-made zip, and so does the check, because such
  an entry is never unpacked and so never stored. It reads the type in lower case, as Lumi's check does, so
  `Foto.JPG` is a `jpg`. Lumi's own check stays behind ours.
- **Decision — SVG text under another name is refused as before.** A text type may not start with `<`, now
  without the exception SVG had (`security/sniff/textFormats.ts`), and a raster image may not carry markup in
  its first 4 KB (`security/sniff/imagePolyglots.ts`).
- **Decision — library folders keep their SVG files.** H5P libraries ship their own icons as `.svg`.
  `LIBRARY_WHITELIST` names `svg` itself, Lumi checks a package's `content/` files against the content list
  alone, only admins install libraries (D-004, `SEC-003`), and a library's `.svg` is served with `nosniff` and
  the sandbox policy (`http/routes/staticRoutes.ts`). Nothing there changes.
- **Decision — the cleaning code is removed.** `security/SvgSanitizer.ts` and `security/svg/` (the pipeline of
  D-044, the style scanner of D-118, the worker and its limits of D-119), the worker's start with the server,
  the limit per author for refused SVG files with its Redis counter (D-120), the `hvl-svg-` prefix of the
  start-up sweep (D-118), the messages `upload.file.svgRejected`, `svgTooComplex` and `svgCheckBusy`, and the
  SVG tests with their drawings. The packages `@lumieducation/h5p-svg-sanitizer` and `dompurify` leave the
  production install, and `jsdom` is a test dependency only.
- **Decision — headers (`SEC-004`).** `ContentFileHeaders` names no `svg` type any more. A `.svg` already in
  storage is served like any type the server does not name: `application/octet-stream`, an `attachment`, with
  `nosniff` and the sandbox policy. A browser does not draw it.
- **Decision — the memory need (`NFR-002`, D-134).** Without the worker's 512 MiB the budget is 2 240 + 256 +
  384 + 512 = 3 392 MiB (`server/memoryBudget.ts`). The server's allowance outside its heap stays 256: it had
  counted the idle worker, and it is not lowered because it was not measured again. `mem_limit` stays 5 GiB;
  lowering a deployment limit is its own decision.
- **Why refuse and not convert:** turning an SVG into a PNG on upload needs a renderer for untrusted SVG on the
  server, which is the same risk in another place. And a package imported without its picture would be an
  activity changed without the author seeing it.
- **Consequences:** An author saves a diagram as PNG (or JPEG, GIF, WebP); a PNG is less sharp than an SVG
  when a learner zooms far in. A package made elsewhere with an SVG picture cannot be imported until the
  picture is replaced in the activity the package comes from. An activity that already holds an SVG file keeps
  it (only test data exists; the owner confirmed that earlier): the picture no longer shows, and a copy of the
  activity carries the file along as it is stored, because a copy takes a stored file from one activity's
  storage to another's without the upload checks: Lumi's paste copy (`storedSvgFromBefore.int.test.ts`), and
  for a name Lumi does not take, the duplicator's own copier (`learningDesign/collaboration/ownFileCopies.ts`).
  No conversion and no list of such activities is built. A file named only `.svg` has no usable type for the
  upload reader and is refused as `.bin` with `upload.file.notAllowed`. A package's content file whose bytes do
  not fit its type is refused by the content check as before, through Lumi's `upload-validation-error`, which
  still reaches the author as `error.badRequest` without the file's name; this step does not change that. The
  production install has 453 packages where it had 489, and the lock file 946 where it had 949; the licence
  allowlist is unchanged (no production package carries MIT-0 or MPL-2.0 any more). The human security review
  has about 1 000 lines fewer to read.
  CVE-2025-7062 itself is still unpatched upstream (D-003): the content check, the allowlist, the files origin
  and the headers remain the defence.
- **Supersedes D-044 and D-119. Amends** D-003, D-043, D-045, D-118, D-120, D-134 and D-148, each with a dated
  line in its entry.
- **Verified:** sixteen tests in nine files failed on the earlier code and pass now: `FileTypeSniffer.test.ts`
  (an SVG by its name in any letter case; `svg` is no accepted type), `editorUpload.int.test.ts`,
  `packageImport.int.test.ts` (those tests are now in `packageImportFileTypes.int.test.ts`),
  `H5pConfigFactory.test.ts`, `ContentFileHeaders.test.ts`, `filesOrigin.int.test.ts`, `multipartUpload.test.ts`,
  `memoryBudget.test.ts` and `staleUploadFolders.test.ts`. `packageContentFileTypes.test.ts` is new with the
  check. `FileTypeSniffer.bypass.test.ts` holds the cases that were refused before and still are: SVG text
  under a text or picture name on the list. A second, independent read of the change found that the first
  form of the package check also refused the hidden files Lumi passes over, and gave a file without a type a
  message that read «.»; eight tests failed on that form and pass now, among them an import through the real
  route of a package with `.DS_Store`, `_notat.md` and a hidden SVG, of which only the package's picture is
  stored. The refusal tests of both upload paths also show that nothing is stored. In full Chromium a scripted
  SVG put straight into storage is not drawn as a picture, downloads when opened, and runs no script even when
  it is served as an SVG document without the download header (`e2e/filesOrigin.e2e.test.ts`, which reads a
  mark the script would set on the document, with a control that shows the mark when the policy is taken
  away); that test also ran with every answer 1.5 s late and with every processor busy before the first push,
  and again after it changed. `router.int.test.ts` still shows a library's `.svg` served with the sandbox
  policy. The status overview counts 39 steps.

### D-156 · Step 40: «Har du problem med HVL Interaktiv?», a problem report the person sends from their own mail program (PROD-015, UD-013, DATA-006)
- **Context:** The owner asked on 2026-11-28 for a way for users to report a problem: a few short questions, then
  the report goes by e-mail to an address the owner chooses, so problems can be read, answered and passed on for
  fixing. The service sends no e-mail and has no support address. The help page names ALU, TeCopp and IT support,
  but gives no way to describe a fault with what a developer needs to find it. The owner approved this design on
  2026-11-28 with the recommended answers: everyone sees the link, and the address is given later.
- **Decision — the person's own mail program sends the report (`PROD-015`).** A link «Har du problem med HVL
  Interaktiv?» in the footer of every page of the web app (the portal and the Canvas page), next to «Personvern»,
  and a line at the end of «Meir hjelp» on the help page, lead to `/hjelp/problem`. The server's own pages (the
  Canvas picker, an H5P page opened on its own, the message pages) have no footer of the web app; their «Hjelp»
  leads to the help page and so to the report. There the person answers four questions (what they were trying to do, what happened, what
  they expected, whether it happens every time), sees the e-mail's whole text, and either opens it in their own
  mail program (`mailto:`) or copies it, with the address shown. Nothing is sent to the server and nothing is
  stored. In Canvas the link opens in a new tab, as «Hjelp» does: a `mailto:` link inside the Canvas frame is not
  reliable, and the new tab keeps the launch (UD-007).
- **Decision — technical facts are added and shown, and limited.** The page the person came from (its path only,
  never what follows `?` or `#`, so never an `ltik`; the path can hold an activity's ID, and on a page that does not
  exist, whatever path was typed), the page language, the time, the browser's own description of itself, the window
  size and whether the page was the Canvas page (`/app/…`). Never a name, an e-mail address, a Feide ID, a token, a
  cookie, an answer or anything of an activity's content. The person sees the facts before anything is sent and can
  change the text in their mail program.
- **Decision — one setting, `SUPPORT_EMAIL`.** One plain address (before the `@`, letters, digits, `_` and `-` in
  parts joined by single dots; after it, labels with hyphens only inside and a last label of letters), checked at
  start-up so a wrong value stops the server with a message that names the variable. The check does not hold the
  address to an HVL domain, since HVL may take a new name; the runbook asks for a shared HVL mailbox. Express passes it to the web app in its own request header (`x-hvli-support`), which a
  client cannot set, because every client-sent `x-hvli-*` header is removed first (D-068). The web app checks it
  again by the same rule. Without the setting the link is not shown anywhere, the report page says that reporting is
  not set up yet and links to the help page, and the privacy page leaves out its paragraph on reports.
- **Decision — the browser cannot send the form itself.** «Lag e-posten» is a plain button, not a submit button,
  and is marked `aria-disabled` until React runs the page: a submit before then would reload the page, lose what was
  written and put the chosen answers in its address. The report page has no footer link to itself, and the help
  page's line names the help page as the page the report came from.
- **Why not send it from the server:** a server that sends mail needs a mail relay, credentials and a guard
  against being used to send mail to others; a stored report would be new personal data in the service, with a
  retention rule and a place in the data-subject tool. The person's own mail program needs none of that, and the
  person sees and sends exactly what goes.
- **Privacy:** the service stores nothing new, but the e-mail is personal data in HVL's mailbox: who sent it and
  what they wrote. The page asks the person not to write names, national identity numbers or other people's
  answers. The privacy page says what a report is and that the service keeps no copy. DPIA input R44 names the
  mailbox as a residual for the DPO: who reads it and how long reports are kept is HVL's to decide.
- **Consequences:** a person whose mail is in the browser copies the text; a body too long for a `mailto:` link
  opens the mail with the subject and a line asking to paste the copied text. A screenshot is added by the person
  in their mail program; the page says how. No list of reports, no replies in the app and no automatic screenshot
  in this stage.
- **Verified:** the setting's tests and the header's tests failed on the earlier code (17 of 17), and the text, the
  facts and the form's tests failed to load before the code was there. A second, independent read found no way to
  add a recipient or a header to the mail link and no way for anyone but Express to set the address; what it changed
  is in `PROGRESS.md`, step 40: half an emoji in pasted text crashed the page (now made well-formed, with a test that
  reproduced the crash first), the button submitted the form before hydration, the privacy texts left out the
  technical facts, the copy result outlived an edit, and the address rule accepted `a..b@hvl.no`. Browser tests with
  and without an address, from a portal page and from an English Canvas launch, ran slowed and loaded;
  `/hjelp/problem` is in every accessibility suite, and its error summary and preview are scanned too.

### D-157 · Step 41: audit records are deleted after 2 years, and the privacy notice states only what is done (DATA-007, DATA-006, DATA-003, DATA-004)
- **Context:** The DPIA input's R32 found three sentences of the privacy notice `/personvern` that state as done
  what is not:
  - the login log «blir sletta etter 2 år», but nothing deletes the audit rows (R27, Q26). D-109's amendment of
    2026-11-04 lets the app role add and read them only, and says their deletion "needs its own amendment and
    grant";
  - the year's key «blir øydelagd», but destroying it is a manual step for operations (R15);
  - the data «er lagra kryptert i Noreg eller EØS», but where the database, the disks and the backups stand is a
    fact only HVL IT can give (R24, Q5).

  The notice also put the purge «30 dagar etter at studieåret er slutt», where the purge runs on 31 August or on a
  later day HVL sets (D-107). R27 names the owner and HVL IT as the ones who decide. The owner, who also leads ALU,
  approved this design on 2026-11-29 with the recommended option.
- **Decision — one database function deletes audit rows older than 2 years (`DATA-007`; amends D-109).**
  - A migration creates `public.hvli_delete_expired_audit_rows()`. It is `SECURITY DEFINER`, owned by
    `hvli_migrator` (who owns the tables), with `SET search_path = pg_catalog, pg_temp` and every table named with
    its schema. It takes no parameters.
  - It deletes the rows of `AuditEvent`, `AuthAuditEvent` and `LibraryAuditEvent` whose `at` is more than 2 years
    before the database's own clock in UTC (`now() AT TIME ZONE 'UTC' - interval '2 years'`; Prisma writes `at` in
    UTC). It deletes the oldest first, at most 5 000 per table per call, and returns the three counts.
  - The migration revokes `EXECUTE` from `PUBLIC`. `02-grants.sql` revokes it again, since a restore without
    privileges or a migration that recreates the function gives it back, and grants it to `hvli_app` alone. The app
    role keeps `SELECT` and `INSERT` only on the three tables.
- **Why the app may run it:** the period and the tables are fixed in the database, so the app chooses only when the
  function runs. A flaw in the app can delete nothing younger than 2 years, which is what D-109 protects, and the
  database's clock decides, so a wrong server clock cannot either. HVL IT needs no new login and no new secret:
  `02-grants.sql` already runs after every migration.
- **Decision — a leased job runs it every hour.**
  - `AuditRetentionJob` (a `LeasedIntervalJob`) runs on one node five minutes after the server starts and then each
    hour. It calls the function until a call deletes fewer than 5 000 rows from every table, at most 20 calls in a
    run.
  - It logs the counts only. When it deleted anything, it writes one `AuditEvent` `audit.retention`: no actor,
    target type `AuditLog`, target ID the run's day in UTC, and the three counts as its only details. Each call
    commits on its own, so if that row cannot be written the run fails with an error that names the three counts,
    and the job's failure line carries them.
  - **Why hourly, and a first run soon after the start:** a timer starts again at every restart, so a daily one
    would never run on a server that restarts every day, and an hourly one alone not on servers that restart more
    often than hourly. A row outlives its 2 years by about an hour, plus any time the server is down.
- **Decision — the privacy notice states as done what the service does, and as HVL's duty what people must do
  (`DATA-006`).**
  - `privacy.howLong1` gives the purge's date rule: 31 August, or a later day before the new year that HVL has
    chosen. It says that the people who run the service destroy the year's key by hand, and that the service
    reminds them each time it starts until it is done (the purge job's warning at start and after each purge).
  - `privacy.safety1` says that the service sends the data encrypted to the database and the storage it uses, which
    production enforces, and that HVL must store it encrypted in Norway or the EEA, backups included. It does not
    claim the hop from HVL's reverse proxy to the server, which is HVL's set-up.
  - The three sentences on the 2-year log stay as they were: they are now true.
  - The rest of R32 (things the notice leaves out) waits for the DPO's reading.
- **Alternatives considered:**
  - (a) A separate login for the deletion job: about as safe, but HVL IT would create and keep one more password.
  - (b) A yearly manual step: no code, but easy to forget, as R15 shows.
  - (c) `DELETE` for the app role with the 2-year rule in server code: a flaw in the app could then delete young
    rows.
- **Consequences:**
  - Backups still hold deleted rows for up to 30 days, so R27 is narrowed, not closed.
  - R16's leftover login rows go when their 2 years end.
  - The yearly purge reads its own `purge.run` rows: this autumn's, and the latest completed run, for the reminder
    about years whose secret is still configured. A purge completes every year, so neither row is near 2 years old.
    Only if no purge completed for 2 years would the reminder lose its starting point, and the purge job's own
    failure lines would have shown that long before.
  - A data-subject export holds a person's login rows of the last 2 years only, as the retention says.
  - The source scan that keeps the server from changing audit rows now also requires that the function is named
    in one source file only.
  - The runbook asks for a log store that keeps 30 days, as `privacy.howLong3` says.

### D-158 · Step 42: the H5P editor's messages show ✗ and «Feil:», in the interface language, and new ones are said once (UD-013, UD-003, UD-010)
- **Context:** H5P's editor shows what is wrong with a field as red text: in the field's `.h5p-errors` box, as a `<p>`
  from `H5PEditor.createError` (the library selector writes its one message straight into the box), in `.libwrap.errors`
  when a content type cannot be loaded (`h5peditor-library.js`), and in InteractiveVideo 1.26's
  `.h5peditor-conflicting-time-msg`, which it shows by removing `h5p-hide`. Examples are a refused upload (D-155's
  «SVG-filer kan ikkje lastast opp …»), an empty required field and letters in a number field. The text carries no icon and no
  prefix. HVL's rule (CLAUDE.md; `UD-003` for answers) is that a message about something wrong never relies on colour
  alone, and our own editor page already writes «✗ Feil:» before the errors it lists (`page.editor.errorLabel`). No
  screen reader says a message when it appears (WCAG 4.1.3). The editor's frame is marked with the activity's
  language (`h5peditor-editor.js` writes `<html lang>` from `metadata.defaultLanguage`), while the messages are in
  the interface language. The owner, who also leads ALU, approved this design on 2026-11-29 with the recommended
  option: a message is also said.
- **Decision (`UD-013`, amended):**
  - The theme's generated CSS draws «✗ Feil:» (`nn`, `nb`) or «✗ Error:» (`en`), the words of
    `page.editor.errorLabel`, as `::before` content in front of each of those messages, with one rule per selector, so
    a browser without `:has()` still draws the others. Its CSS alternative text is the label without the icon
    (`content: '✗ Feil:' / 'Feil:'`), so a screen reader reads «Feil:» and then the message. The texts are the
    theme's i18n key `editor.errorPrefix`.
  - A theme script, `editorErrors.js`, gives every message box `lang`, the editor page's interface language
    (`<html lang>` of the page that holds the frame, `UD-010`), and leaves it as it is when that page cannot be read.
    It adds one node of its own: a visually hidden `role="status"` region at the end of the frame's body, made
    before any message. When a shown box holds text the region has not said for that box, the region says
    «Feil: …», with the label read back from the box's `--hvl-editor-error-label`. A box that is emptied or hidden is
    forgotten, so its next message is said again.
  - H5P's own red colour stays (D-072 amendment (f)): the text now says what the colour said.
- **Why a region of our own, not a live region on each box:** H5P checks every field again on «Lagre» and on
  «Kopier» (`getParams()` in `h5peditor-library-selector.js`). Each check empties the box and writes the same message
  again (for example `h5peditor-text.js`), so a live region on the boxes would repeat, at every save and every copy,
  each message the author has already heard. The region says a message once, after what the screen reader is
  saying. It also says a box that arrives with its text already in it, which a live region made with its content
  usually does not.
- **Why generated content for the prefix, not `UD-003`'s visually hidden text node:** H5P decides that a field is
  valid when its box has no children (`H5PEditor.checkErrors`, `$errors.children().length`) or no HTML
  (`h5peditor-number.js`), so a node of ours directly in the box would make a valid field invalid. A node inside H5P's
  `<p>` would not, but every check removes it with `$errors.html('')`, so it would have to be added again each time.
  `::before` changes nothing H5P reads. `UD-003` names the hidden node for answer states, which this does not touch.
- **Alternatives considered:**
  - (a) A live region on each box: it repeats every message at every save and every copy (above).
  - (b) Patching `H5PEditor.createError`: it misses the library selector's and InteractiveVideo's messages and
    changes H5P's code path.
  - (c) The activity's language for the prefix (D-072 amendment (c) as it stands): an English activity would show
    «✗ Error:» before a Norwegian message.
- **Consequences:**
  - A message in a library's English fallback text (a widget without an `nn` or `nb` translation) is marked with the
    interface language.
  - A message in a box that is hidden when it is written (a collapsed list item) is not said; the author meets it
    when they open the item.
  - `UD-013`'s link from an error to its field with `aria-describedby` applies to our own forms. Inside H5P's editor,
    a field's control does not point at its message, so a screen reader that comes back to the field later does not
    read the message there. The manual protocol (§8) asks testers to note what this means.
  - The prefix also covers the editor widgets of libraries added later, as long as they use H5P's `.h5p-errors` box.
- **Amendment (2026-11-30, D-165):** inside H5P's editor too, a field's control now points at its message while the
  message shows (`aria-describedby`) and is marked `aria-invalid`; the box gets an `id` as well as `lang`.

### D-159 · Step 43: Dependabot's five minor and patch updates of November taken by hand (SEC-007)
- **Context:** Dependabot's monthly run of 2026-11-27 opened one grouped pull request (#38) with five updates, two
  minor and three patch: `@aws-sdk/client-s3` and `@aws-sdk/lib-storage` 3.1176.0 → 3.1177.0, `@axe-core/playwright`
  4.14.0 → 4.14.1, `eslint-plugin-jsdoc` 65.5.3 → 65.5.4 and `@types/react` 19.3.0 → 19.3.1. Its checks passed, on a
  `main` before steps 36–42 (723fb25). Its lock file writes `apps/web`'s `@types/react` as `^19.3.1`, while the
  manifest pins `19.3.1`. The owner asked on 2026-11-29 for the update to be taken.
- **Decision — the five updates by exact pin, with Dependabot's resolution.** One `npm install --save-exact` per
  workspace with Dependabot's versions, so the lock file's workspace entries equal the manifests. npm's own run then
  also takes `@es-joy/jsdoccomment` 1.2.3, which `eslint-plugin-jsdoc` brings for linting, with a newer
  `@types/estree` and a nested `comment-parser`; Dependabot's proposal keeps it at 1.2.1. That one entry is
  Dependabot's, and a following `npm install --package-lock-only` keeps it. The lock file's 20 changed package entries
  are then the same versions and checksums as Dependabot's proposal. Its three workspace entries equal the manifests:
  the root's equals Dependabot's, and `apps/server`'s and `apps/web`'s differ from it only by the `^` and by what step
  39 removed from `apps/server`'s manifest. Newer releases of four of the five packages, some published that week, are
  left for the next monthly run: Dependabot's versions are the ones its run proposed and its checks passed.
- **Read before taking them (D-147).** The old and new published files side by side (`npm diff`). In the running
  server, `@aws-sdk/*` changes version strings and, in `nested-clients`, the models of the credential services (STS,
  sign-in), which the server does not call: it signs with the keys it is given. `@smithy/core` 3.41.1 keeps an abort's
  reason on the error it throws and stops retrying once a request is aborted; the server passes no abort signal to S3
  (`src/h5p/storage/`, `src/infra/s3Client.ts`). For testing, `@axe-core/playwright` 4.14.1 checks that a frame can
  run scripts before it injects axe, and drops a frame that cannot in the same empty `catch` as one that takes longer
  than 1 s. `axeScan` already fails a scan whose results miss a shown H5P frame (`axeFrames.ts`), so its headers stay
  true. It also honours `iframes: false`, which our scans do not set.
- **Decision — `@types/react` keeps npm's layout.** The root copy stays 19.3.0, because npm does not replace a copy
  that still satisfies everything that asks for it: `@types/react-dom` (`^19.3.0`, a development package of
  `apps/web`) and Prisma Studio's packages (`@prisma/studio-core` and, through it, `@visx/*` and Radix), which
  `apps/server`'s `prisma` tool brings for development. 19.3.1 is nested under `apps/web`, as in Dependabot's
  proposal, so `apps/web`'s typecheck loads both copies. Type files only: nothing runs from either copy, and the
  typecheck covers both. `npm dedupe` would also move 22 packages nothing asked to move, so it is not used.
- **Decision — the architecture paper names the pinned versions.** Its package table named `@aws-sdk/client-s3`
  3.1155.0 and `openid-client` 6.8.8, both already behind the manifests. Checked row by row against the manifests and
  the lock file, it now names `@aws-sdk/client-s3` and `@aws-sdk/lib-storage` 3.1177.0 and `openid-client` 6.9.1; the
  table's other npm versions match.
- **Consequences:** nothing the service does changes. The SBOM lists 443 npm packages, as before, 16 of them with a
  new version (`@aws-sdk/*`, `@smithy/core`); the lock file holds 947 registry packages, one more than before (the
  nested `@types/react`). #38 is then out of date: Dependabot closes such a pull request when it next looks at it, or
  the owner closes it.
- **Found on the way, not changed here (UD-030, WCAG 4.1.2):** the two accessibility files that scan inside H5P's
  frames (`a11y/axeContentTypes.a11y.test.ts`, `a11y/axeEditor.a11y.test.ts`) pass as written and with every processor
  busy, 53 of 53. With every answer 1.5 s late, the Column editor's «Collapse all content» button
  (`h5peditor-button-collapse`) has no accessible name in both colour modes: H5P's list editor
  (`h5peditor-list-editor.js`, `handleResize`) hides the button's label with `no-label` when it measures too little
  room beside the list's own button, and the button has no `aria-label`. At 390 px width it has no name at normal
  speed too, every time. The update does not cause it: with `@axe-core/playwright` 4.14.0 the slowed scan shows the
  same in two of three runs, with 4.14.1 in three of three. Repairing it (a name for the button, as our editor repairs
  give other controls) is a step of its own for the owner to decide.
- **Amendment (2026-11-30, D-164):** repaired: the button is named by the text H5P hides (repair (n)).

### D-160 · Step 44: the check a step runs before its push follows its risk, and low-risk steps share a pull request (process)
- **Context:** since the S6 gate, every security repair step ran its full gate in the development container before its
  first push: the list each step's gate output shows, about an hour with the Docker smoke test. GitHub then ran its
  own full check on the pull request («Session gate», which `main`'s ruleset requires; about an hour, 61 of the 75
  minutes `ci.yml` allows for pull request #44), and again on the merge to `main`. GitHub's run is the one that
  counts, and it also runs the test files this container cannot (a privileged database, the seccomp PDF sandbox). Both
  grow with every test. The owner asked on 2026-11-29 whether the full local run is needed every time, and chose
  tiered checks; asked then whether changes could share a pull request, the owner chose that too, starting with steps
  43 and 44.
- **Decision — which check (Evaluator Guide §5.2).** A milestone session still runs its row of §5. A security repair
  step runs its full gate here before the first push when it changes what the service does about security or privacy
  (a row of `docs/assurance/compared-with-h5p.md` or `docs/privacy/DPIA-INPUT.md` changes because the code changes),
  the database (schema, migrations, roles, grants), sign-in, the LTI launch or grade sync, the image, the deploy
  files, a workflow or a check itself, or when it takes a major version or an update whose published files change code
  the server or the browser runs (D-147); when in doubt, the full gate. Any other step, a documents-only step among
  them, gets the targeted check: the quick checks every time (typecheck, lint, formatting, CSS lint, doc-lint, file
  sizes, traceability, the spec website, `content:check`, `tokens:check`, the privacy inventory check, `docs:api`; the
  dependency checks and the SBOM when a manifest or the lock file changes), the step's new and changed test files and
  the tests that import the code it changes (`vitest related`), the `tools` project when a document or `content/`
  changes, each new or changed browser test three ways (the owner's rule of 2026-11-28, Evaluator Guide §5.1, stays),
  the accessibility suite when a page, the theme or that suite changes, and the build when `apps/web` or a package
  changes.
- **Decision — which steps share a pull request.** Related steps that get the targeted check share one pull request,
  two to four at a time, as the plan the owner approves names them; a step with nothing related may go alone. A step
  that needs the full gate shares one only with steps that change documents alone. The pull request is opened when its
  last step is done, since each push to an open pull request starts GitHub's run again. Each step keeps its commits,
  decision entry and `PROGRESS.md` entry; a repair after a red GitHub run belongs to the step it repairs. Steps 43
  (its full gate) and 44 (documents) are the first pair.
- **Decision — where the results are written.** A step's `PROGRESS.md` entry names its check and holds what ran here.
  GitHub's result for a pull request goes into the first entry written after its run has finished, since a commit
  after the green run would start the hour-long run again. CLAUDE.md §4 step 4 says so.
- **Alternatives considered:**
  - (a) The full gate in both places for every step: each step waits about two hours on checks, and the time grows
    with the tests.
  - (b) GitHub's run only: a fault would then first show an hour after the push, and the slowed and loaded browser
    runs, which GitHub does not do, would be lost.
  - (c) GitHub's run split into parallel parts: it shortens GitHub's run, not the local one. With 61 of 75 minutes
    used on pull request #44, it is the next step to propose to the owner.
- **Consequences:** of the faults the local runs found and GitHub's did not (`docs/assurance/how-it-was-built.md`
  §5.1), the ones that depended on test order came from S6's per-requirement runs, which a step's full gate does not
  repeat either, and the ones under full processor load came from S5's runs; the slowed and loaded runs of new and
  changed browser tests stay. A targeted check leaves to GitHub every test that does not import the changed code: the
  end-to-end and accessibility tests of a change outside their own files, and the tests of other areas. A fault there
  first shows in GitHub's run, about an hour after the push. Nothing the service does changes.
- **Amended by D-180 (2026-12-01):** the accessibility run here follows what a change touches: a change inside one
  page runs that page's accessibility files and regenerates the report; a shared change runs the whole suite.

### D-161 · Step 45: GitHub's check runs in five parallel parts, and «Session gate» passes only when all of them passed (process, NFR-004)
- **Context:** GitHub's check ran every command one after another in one job, «Session gate». On pull request #44 it
  took 61 of the 75 minutes `ci.yml` allows (run 46266957357): setup, installs, build and the quick checks 3 minutes,
  the unit and integration tests 28, the end-to-end tests 9, the accessibility suite 20. Each pull request waited
  about an hour, and the next tests would reach the limit. The owner chose on 2026-11-29 to split it.
- **Decision:** one job with five parts in a matrix, run at the same time on separate runners with the same services,
  settings and setup: the quick checks and documents (with the API docs, the conformance report check and the H5P boot
  check), the unit and integration tests in two halves (`npm test -- --shard=1/2` and `--shard=2/2`, 439 test files
  each), the end-to-end tests with the live seam against the mocks, and the accessibility suite with its report. A
  part that fails lets the others finish (`fail-fast: false`). A last job, named «Session gate» as before, waits for
  the parts and fails unless all of them passed, so `main`'s ruleset, which requires that check, stays as it is. It
  runs whatever happened to the parts (`if: always()`), a cancelled run included: GitHub counts a skipped job as
  passed, even as a required check, so a gate left out of a cancelled run would let the pull request merge. Each part
  gets a 60-minute limit, more than twice its expected time.
- **Alternatives considered:**
  - (a) A higher limit: the wait stays an hour and grows with the tests.
  - (b) Separate jobs written out in full, or a shared setup action: the same setup copied five times, or a local
    action that `check:workflows` does not read; the matrix states the setup once.
  - (c) Halving the accessibility suite too: its report is one run, recorded whole (UD-040); it is the longest part,
    and halving it is left until it needs to be.
- **Consequences:** the wait becomes the longest part's, expected at about 22 minutes instead of 61; the first run's
  times go into the next `PROGRESS.md` entry (D-160). Each part sets itself up, so the machine time is expected to
  grow by about 8 minutes per run. The two test halves run in separate databases, so a test that only
  passed because another one ran before it in the same run now fails, and is repaired, not hidden.

### D-162 · Step 46: Dependabot's six minor and patch updates of late November taken by hand (SEC-007)
- **Context:** once pull request #45 had merged, Dependabot closed #38 and opened #46 in its place, with six updates:
  `@aws-sdk/client-s3` and `@aws-sdk/lib-storage` 3.1177.0 → 3.1178.0, `vitest` 5.1.1 → 5.1.2,
  `eslint-plugin-jsdoc` 65.5.4 → 65.5.6, `@types/node` 24.19.2 → 24.19.4 and `@types/react` 19.3.1 → 19.3.3. Its
  resolution also takes `vite` 8.4.0 and `rolldown` 1.3.4, which the test runner uses; `vitest`'s own range already
  allowed both. Its checks passed, still as one job (74 min 34 s, before D-161). As in D-159, its lock file writes
  `apps/web`'s `@types/react` as `^19.3.3` while the manifest pins `19.3.3`, and the SBOM would keep naming the old
  versions of three packages, since GitHub's check does not run `sbom -- --check`. The owner asked on 2026-11-29 for
  the update to be taken by hand.
- **Decision — the six updates by exact pin, with Dependabot's resolution.** One `npm install --save-exact` per
  workspace with Dependabot's versions. npm's own run then resolves ten entries differently: it drops four helper
  packages (`@emnapi/core`, `@emnapi/wasi-threads`, `@napi-rs/wasm-runtime`, `@tybys/wasm-util`) that `rolldown`'s
  old WebAssembly binding asked for, and lists the six copies that `@tailwindcss/oxide-wasm32-wasi` bundles inside its
  own package, which asks for the same four. `check:lockfile` refuses those six (D-145): a bundled package has no
  checksum of its own. So the lock file is Dependabot's, with only `apps/web`'s entry set to the exact pin, and a
  following `npm install --package-lock-only` keeps it. Against the lock file before, 30 entries change (27 packages,
  the root and the two workspaces), one is added (`napi-windows-process-start-time` 0.1.0, which `vite` asks for on
  Windows only; development, optional, no install script) and one is removed (the `@emnapi/runtime` nested under
  `rolldown`'s old binding); 947 registry packages, as before. The four helper packages stay listed as development and
  optional; outside Tailwind's WebAssembly package, which carries its own copies, nothing asks for them now, `npm ci`
  installs none of them here, and the image's production prune removes development packages. Newer releases of three
  of the six (`@aws-sdk/*` 3.1180.0, `eslint-plugin-jsdoc` 65.6.1) are left for the next monthly run.
- **Read before taking them (D-147).** `npm diff` of the storage packages: `client-s3` changes its version string and
  one development dependency of its own; `lib-storage` changes its `package.json` only. Nothing the server does
  changes. `vitest`, `vite`, `rolldown` and their helpers are development packages that run the tests; the two test
  halves still hold 439 files each (D-161), and the test projects do not share a file. Of the fixes in
  `eslint-plugin-jsdoc` 65.5.5 and 65.5.6, the one that touches our settings corrects, by its release notes, which
  declarations `require-jsdoc`'s `publicOnly` counts as exported: no longer one declared inside an exported function.
  Lint over every file reports nothing before and after the update, and a probe file shows the DOC-002 rule still
  refuses an exported function without TSDoc, while an undocumented function inside a documented export passes.
- **Consequences:** nothing the service does changes. The SBOM lists 443 npm packages, as before, three with a new
  version (`@aws-sdk/client-s3`, `@aws-sdk/lib-storage`, and `@types/node`, type files that `@types/pg` asks for).
  `check:licences` counts 453 production packages, as before. The owner closed #46 on 2026-11-29, as its updates are
  taken here.
- **Residual:** a later plain `npm install` may again write Tailwind's bundled copies into the lock file, as here;
  `check:lockfile` then fails, and the step that meets it decides, with this entry's way as one answer.

### D-163 · Step 46: Dependabot proposes an npm package or an action only once it is 7 days old (SEC-007, amends D-145)
- **Context:** Dependabot runs monthly (D-145) and keeps its open pull request current: when `main`'s package files
  change, it rebuilds the pull request with the newest releases, as #38 became #46 after #45 merged (D-162). Some
  packages publish almost daily (`@aws-sdk/client-s3` was at 3.1180.0 the same day). The owner asked on 2026-11-29
  why Dependabot could not give a break, and chose a 7-day cooldown.
- **Decision:** `.github/dependabot.yml` sets `cooldown: default-days: 7` for the npm packages and the GitHub
  Actions: Dependabot proposes a version only once it has been published for 7 days. GitHub's own check of the file
  («.github/dependabot.yml» on pull request #48) passed, and the file validates against SchemaStore's community
  schema `dependabot-2.0.json`. The Docker images have none: a new digest of the base image carries the operating
  system's security fixes, and no daily check watches the image, so a wait would only delay them (D-110, ROS-21).
- **SECURITY:** a release made with a stolen publishing key is usually found and withdrawn within days; if it is
  withdrawn within the 7 days, Dependabot does not propose it. The cooldown holds only the versions Dependabot itself
  proposes: a package that an update brings with it into the lock file (as #46 brought `vite` 8.4.0 and `rolldown`
  1.3.4, D-162) and a hand update are not held by it. A high or critical advisory for a production package does not
  wait for it: the next daily audit run fails (`.github/workflows/audit.yml`, D-145), and the fix is then taken by
  hand, as any update is.
- **Test:** `tools/doc-lint/test/ciDependencyGates.test.mjs` reads the file as YAML and holds exactly
  `default-days: 7` on every npm and actions entry, and no cooldown on any image entry; it failed on the file before,
  and fails when the wait is narrowed or put on the images.
- **Consequences:** a version newer than 7 days at a monthly run waits for the next run, so an ordinary update can
  reach a pull request up to about five weeks after its release. The cooldown does not stop the rebuild: a package
  that publishes almost daily also has a new version that turns 7 days old almost daily, so a merge that changes
  `main`'s package files can still renew the pull request. Dependabot's schedule, groups and limits are unchanged.

### D-164 · Step 47: the editor's collapse button is named by the text H5P hides (UD-030, WCAG 4.1.2; repair (n) of D-080)
- **Context:** a list of groups in H5P's editor (such as Column's content) has a button that
  collapses or expands every item, «Collapse all content» and «Expand all content». H5P's list editor
  (`scripts/h5peditor-list-editor.js` of the pinned editor, `handleResize` and `toggleCollapseButtonMainLabel`) hides
  the button's text with the class `no-label` when it measures too little room beside the list's own button, and gives
  the button no other name. At 390 px width that happens every time, and at full width on a slow machine (D-159), so a
  screen reader announces a button with no name. The owner chose on 2026-11-30 to repair it.
- **Decision:** `packages/hvl-h5p-theme/src/a11yEditorRepairs.js` gives the button `aria-labelledby` pointing at its
  own `.label` child, the text H5P shows and hides. A name taken from `aria-labelledby` includes a referenced element
  that is hidden, so the button is named whether its text shows or not, and the name follows H5P when it rewrites the
  text as the button's action changes. The repair is attribute-only like the others: the label gets an `id` when it
  has none, and H5P finds the button by its class only and never reads its ARIA attributes.
- **When it goes:** when a pinned editor names the button itself. A button with its own `aria-label`, or with an
  `aria-labelledby` the repair did not write, is left alone, and a reference the repair wrote is removed again, so
  H5P's own name wins at once; when H5P takes its own `aria-label` away, the repair names the button again.
- **Test:** `apps/server/test/h5p/collapseButtonName.browser.int.test.ts` opens the real Column editor at 390 px and
  reads Chromium's own accessibility tree. It failed before the repair, when the button had no name; now the Column
  list's button has the text H5P hides, after a press the new text, and no collapse button of the lists inside the
  Column's items is without a name (H5P's hidden measuring copies are left out).
  `packages/hvl-h5p-theme/test/a11yEditorRepairs.test.ts` holds the attributes and the cases of a button H5P names
  itself.
- **Consequences:** the name is H5P's own text, which H5P's Nynorsk and Bokmål files leave in English. The manual test protocol (§8) and the conformance report's note on 4.1.2 name
  the repair, and `docs/upstream/` holds a draft report for H5P.

### D-165 · Step 48: in H5P's editor, a field points at its message while the message shows (UD-013, WCAG 1.3.1, 3.3.1, 4.1.2; amends D-158)
- **Context:** H5P's editor writes what is wrong with a field into the field's `.h5p-errors` box, the last child of
  the field (`wrapFieldMarkup` in `scripts/h5peditor.js` of the pinned editor). The field's control points only at
  the field's description, when it has one (`aria-describedby`), and nothing marks it as wrong. D-158 has the theme
  say each new message once, but a screen reader that comes back to the field later reads the field without its
  message, and D-158 recorded `UD-013`'s link from an error to its field as applying to our own forms only. The owner
  chose on 2026-11-30 to give H5P's editor the link too.
- **Decision:** a theme script, `packages/hvl-h5p-theme/src/editorErrorLinks.js`, loaded with the others into the
  editor's documents (`apps/server/src/h5p/h5pAssets.ts`). While a field's box holds a message:
  - the box has an `id` (`hvl-editor-error-<n>` when H5P gave it none);
  - the field's control has the box's `id` at the end of its `aria-describedby`, after H5P's link to the
    description, so a screen reader reads the description and then «Feil: …»;
  - the control has `aria-invalid="true"`.
  When the box is empty again, the control loses the box's `id` and the `aria-invalid` the script set
  (`data-hvl-invalid` marks it; a value H5P set itself is left). The control is the one the field's own label names
  (`label[for]`), else the field's own input, select or text area (a tick box, whose label holds it). For a rich-text
  field it is the place where the author types: CKEditor's editable area while CKEditor runs, else H5P's own
  `contenteditable` element. H5P rebuilds a file or picture field and starts and stops CKEditor, so the link is
  written again whenever the field's markup changes; and CKEditor's view removes every attribute it does not hold
  from its editable area whenever the area's own attributes change (on each focus and blur), so the script also
  watches the two attributes and writes them again. Only the field's own control is linked, never a control of a
  field inside it.
- **What is left:** a box that is not a child of a field: a list's message about too many or too few items (H5P puts
  it in the list's widget wrapper, and the list itself takes no focus), the content-type picker's messages
  (`.libwrap.errors` and the library selector's own box), and InteractiveVideo's time conflict
  (`.h5peditor-conflicting-time-msg`). D-158's status region still says those once.
- **Why this is safe for H5P:** H5P decides that a field is valid when its box has no children or HTML, and it finds
  boxes by class; nothing reads an `id` on a box, or `aria-invalid` on a control. The script adds no node and no
  text; it writes attributes only, and only when a value changes, so it settles with the other theme scripts that
  watch `aria-describedby` (`feedbackPrefixes.js`).
- **Test:** `packages/hvl-h5p-theme/test/editorErrorLinks.test.ts`: a text field, a tick box, a choice list, a
  rich-text field before and while CKEditor runs (also after CKEditor's view strips the attributes), a field inside
  a group, a rebuilt file field, a removed box, a list's message, a value H5P set.
  `apps/server/test/h5p/editorErrorLinks.browser.int.test.ts` in the real editor reads Chromium's accessibility
  tree: an emptied title is described by «Feil: …» and invalid, and neither once filled in again; an emptied
  rich-text question is described and invalid in CKEditor's area when the author comes back to it, still after
  leaving the running CKEditor and coming back, and its link and mark are gone once it is filled in again. The
  second case failed on the first version of the script, which did not watch the attributes.
- **Consequences:** `UD-013`'s amendment in spec 03 says the link now applies to H5P's editor too. The manual test
  protocol (§8) asks testers to confirm the message is read when they come back to a wrong field, and
  `docs/upstream/` holds a draft for H5P. The conformance report's generated evidence for 3.3.1 still lists our own
  forms' tests only: naming the new tests there changes the report's generator, a check, which D-160 gives the full
  gate, so it waits for the next step that has it.

### D-166 · Step 49: H5P's editor itself speaks Nynorsk, from HVL's texts in `content/` (H5P-008; amends D-111)
- **Context:** the editor's own words (its buttons, dialogs and messages, `H5PEditor.language.core`) come from the
  pinned editor's `language/nn.js` and `nb.js`, which Lumi loads instead of the English file for an author whose
  interface language is `nn` or `nb`. Of the 255 texts in `nn.js`, 155 are still English («Use», «Add title», «Paste &
  Replace», «Collapse all content», the licence and metadata dialogs) and about 59 are the Bokmål of `nb.js` («Fjern
  bilde», «Laster inn»); `nb.js` leaves 6 in English. The editor's files are fetched at a pinned commit and checked by
  SHA-256 (D-022, D-027), so they cannot be edited, and D-111's overlay reaches the content types' language files,
  not the editor's. The owner approved on 2026-11-30 a step that gives the editor's own texts Norwegian.
- **Decision:**
  - **The texts** are in `content/h5p-tekstar/editor-texts.nn.yaml` and `editor-texts.nb.yaml`, in the form of
    D-111's files: each entry under `core` names an editor key and gives `en`, the editor's English text, and the
    text in the file's language. They are drafts until HVL's language advisers and ALU review them (Q2, Q17). The
    two files come together, like D-111's three, but on their own: while neither exists, the editor keeps its own
    texts.
  - **Their rules** (`apps/server/src/learningDesign/content/editorTextsYaml.ts`): a key is a plain identifier, never
    one that reaches a prototype; a text is one line of at most 600 characters and holds no `<`, `>`, `&`, `"`, `'`
    or `` ` ``; and it holds exactly the placeholders of its `en` (`:title`, `%lib`). The server refuses to start
    otherwise, naming the file, line and key, as for D-111's files.
  - **SECURITY:** H5P's editor builds markup and attributes by joining its texts into strings, with attributes in
    double quotation marks, so a text that could hold markup or end an attribute is refused (the single quotation
    mark and the backtick too, as a margin; `&` because some places show a text as plain text, where an entity would
    read as written), and a placeholder H5P fills
    stays where H5P expects it. `npm run content:check` also compares each `en` with the installed editor's
    `language/en.js` and refuses a key the editor does not have as a text of its own (an inherited name such as `toString` too). On a
    maintainer's machine without the fetched editor the summary says the comparison was skipped; in CI that is a
    problem. To read that file it
    runs it in a new context with a time limit: the file holds one assignment, it is the pinned editor's checked by
    SHA-256 and served to every author's browser, and only the check command reads it; the server never runs it.
  - **How they reach the editor:** the editor page's integration object carries the texts of the author's interface
    language (`hvlEditorTexts`, `apps/server/src/h5p/render/editorIntegration.ts`), none for English. H5P's editor
    frame copies that object, and a theme script, `packages/hvl-h5p-theme/src/editorTexts.js`, loaded after the
    editor's language file, replaces those keys in `H5PEditor.language.core`; a key the loaded editor does not have
    as a text is skipped. The same script runs on the page that holds the frame, which shares that language object;
    the one text the editor shows there («Lastar…») is the editor's own Nynorsk.
  - **What the Nynorsk file covers:** 205 texts: every text of `nn.js` that is English, Bokmål or a mix of the two,
    found by reading all 255 against the English and Bokmål files. The 46 texts `nn.js` already has in Nynorsk
    («Legg til», «Lastar opp fil, ver venleg og vent...») stay its own.
  - **A11Y:** one button of the editor shows `hide` and is named by `hideImportantInstructions` (`h5peditor.js`'s
    important instructions). The full gate's editor scans (`axeEditor.a11y.test.ts`, Blanks and DragText) found
    HVL's «Gøym» against `nn.js`'s «Skjul viktige instruksjonar», a name without its visible word (WCAG 2.5.3); the
    file now has «Gøym viktige instruksjonar», a content test keeps the two together, and the README tells editors.
    No other text of the editor or its content-type picker names a button with a different text than it shows.
- **What this step leaves:** the three texts whose English holds markup (`uploadInstructionsContent`,
  `warningChangeBrowsingToSeeResults`, `contributeTranslations`); the texts of the H5P server library we use (Lumi's
  client strings, and its metadata and licence forms), whose `nn` files are Bokmål; and the content types' own field
  labels beyond D-111's four types. Each is a step of its own.
- **Test:** `apps/server/test/learningDesign/content/editorTextsContent.test.ts` (the repository's files load; a
  text with markup, a quotation mark or a missing placeholder is refused; `content:check` refuses an `en` that is not
  the editor's or a key it lacks, in `editorTextsInstalled.test.ts`); `packages/hvl-h5p-theme/test/editorTexts.test.ts`;
  `apps/server/test/h5p/render/editorIntegration.test.ts`; and `apps/server/test/h5p/editorTexts.browser.int.test.ts`
  in the real editor, for a Nynorsk, a Bokmål and an English author.
- **Consequences:** D-111's overlay is unchanged. `content/h5p-tekstar/README.md` names the two files; the Evaluator
  Guide's list of English texts and `H5P-008`'s amendment say what is translated now. This step has the full gate, so
  it also names D-165's editor tests in the conformance report's generated evidence for 3.3.1
  (`tools/a11y-report/evidenceUnderstandableRobust.mjs`), which D-165 left for such a step. Screenshots of the editor in
  `nn` at 1280 and 390 px, before and after, went to the owner.


### D-167 · Step 50: Node 24.22.3 in the image, taken by hand from Dependabot's pull request (SEC-007; follows D-150)
- **Context:** Dependabot's pull request #49 (2026-11-30) proposes a new digest of `node:24-bookworm-slim`, the image
  the app image copies Node and npm from (D-110, P3 amendment). The new digest
  (`sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530`, built 2026-11-24) holds Node
  v24.22.3; the old one (`sha256:c86ecead…`) held v24.22.2. Node 24.22.3 is a security release of 2026-11-11 with
  fifteen fixes, seven of them rated High: HTTP/2 streams and buffers held after a stream ends, a TLS server crash
  that can be reached from the network, and SNI changes through session resumption. The server itself serves plain
  HTTP/1.1 (`app.listen`, `apps/server/src/server/main.ts`) and has no HTTP/2 or TLS server of its own, but its TLS
  and HTTP clients reach Feide, Canvas and the storage, and the image should not keep a Node with known flaws.
- **Decision:** the digest is taken by hand, as D-150 says until the parts list's check runs in GitHub's check:
  `deploy/Dockerfile`, the parts list (`docs/assurance/sbom.cdx.json`, `npm run sbom`) and the architecture paper's
  Node row change together, and the Docker smoke test ran on the image built from it. Dependabot's pull request is not
  merged; it closes once `main` holds its digest.
- **Consequences:** the image runs Node 24.22.3. GitHub's check installs the newest Node 24 from `.nvmrc` (`24`);
  this container runs v24.22.1 for the tests, as before. Nothing in the code changes.
- **Verified:** the Docker smoke test on the new image (the full gate of steps 50 and 51), with `node --version` in
  the app container; `npm run sbom -- --check`; `node tools/deploy-check/checkDeployFiles.mjs`.

### D-168 · Step 51: the rest of H5P's editor in Nynorsk: the content types' fields and the H5P server library's texts (H5P-008; amends D-111 and D-166)
- **Context:** after D-166 the editor's own words are Nynorsk, but most of what an author reads in the editor still
  came in English or Bokmål. Counted from the installed files on 2026-11-30:
  - **The content types' fields.** 1,277 texts of the ten types and of the 41 pieces an author can add inside them
    (each at its newest installed version; the pieces HVL refuses left out): field names, help texts under a field,
    a list's item name (the «Legg til …» button), placeholders and dropdown choices, where the library's `nn.json`
    lacks the text or has the English or the Bokmål one; D-111 covered 18 of them, field names of four types. The
    editor widgets those types load (the `H5PEditor.*` libraries: Branching Scenario's editor, the range list, the
    textual editors) leave 220 of their own words English or Bokmål («Distribute Evenly»).
  - **The H5P server library (Lumi 10.0.4).** Its `nn` translation files are copies of its Bokmål ones: the licence
    form (`copyright-semantics`), the metadata form (`metadata-semantics`) and the core words the player and the
    editor share (`client`, where 100 of its 167 have no Norwegian at all). The editor's content-type list shows the
    libraries' English titles («Multiple Choice»), because the server library translates only entries of the Hub's
    list, which HVL keeps empty (`offlineContentTypeCache.ts`).
  - The owner chose «everything» and asked for this step and step 50 «in one go» (2026-11-30).
- **Decision — the fields, in `library-texts.nn.yaml` (amends D-111):** beside `defaults` and `labels`, a library's
  section takes `descriptions`, `entities` and `placeholders` (a field's help text, item name and placeholder, by
  the field's path) and `options` (a dropdown's choice, written `path=value`, since a language file lists the choices
  by position and the value names one whatever its place). The overlay sets them in the `nn` language file as it sets
  a label (`applyLanguageOverlay.ts`); `content:check` compares each `en` with that property or that choice's label in
  `semantics.json`, and an entry whose English has changed is skipped. Every text of the file now keeps exactly the
  placeholders of its `en` (`@score`, `:num`), each as often (`textPlaceholders.ts`, shared with D-166's files); the
  texts D-111 wrote pass. D-111's character rule is unchanged: one line, no `<`, `>` or `"`. The widgets' words go
  under `libraryStrings`, as D-111's DragNBar words do.
- **Decision — the server library's texts, in `h5p-server-texts.nn.yaml`:** four groups, `copyright-semantics`,
  `metadata-semantics`, `client` (by the server library's own keys) and `titles` (by machine name). At start-up the
  server reads the file with the rest of `content/` and refuses a broken one; each key must be one of the server
  library's own (`en.json` of that namespace, the package installed with the server) and `en` exactly its text; a
  name's `en` is compared with the installed library's title in `content:check`. The texts are laid over the server
  library's `nn` before the translation function is built (`hvlServerTextResources.ts`), so a Nynorsk author gets
  them wherever the server library asks, and Bokmål and English stay its own. A name is set in both places the
  server library looks it up (`hub`, then `library-metadata`, as `H5P_Name.title`). The content-type list takes HVL's
  names directly, for a Nynorsk author only (`contentTypeTitles.ts`, from the editor factory), so Bokmål and English
  authors keep the list as the server library builds it (it does not translate names for English either,
  `LibraryManager.getLibrary`). The ten types carry the names the studio already uses («Fleirval», «Kolonne»).
- **SECURITY:** the forms and the player join these texts into markup and into attributes in double quotation marks,
  so HVL's text holds none of `<`, `>`, `&`, `"`, `'` and `` ` ``, as D-166's; a text whose English holds markup (3
  core words) is left to the server library; a key is a plain key and never one that would reach a prototype.
- **What the files cover:** `library-texts.nn.yaml` has 1,567 entries (D-111's 91, 1,259 field texts and 217 widget
  words), and
  `h5p-server-texts.nn.yaml` 291. Both are drafts until HVL's language advisers and ALU have read them (Q2, Q17);
  terms follow `docs/GLOSSARY.md` and the files' earlier Nynorsk («lenkje», «beskriving», «bilete»). The licence
  names are draft Nynorsk forms of Creative Commons' names («Namngiving-DelPåSameVilkår»), with the short forms
  (CC BY-SA) kept. A coverage test walks the installed libraries as the editor offers them and fails on any text an
  author meets that has no Nynorsk entry, widget words included, so a library update cannot leave one unnoticed.
- **What this step leaves:** Bokmål's own English leftovers (about 720 field texts and the same 100 core words); the
  learners' buttons and messages D-111 did not cover (about 300 defaults); older installed versions of a type, which
  only old imported activities use; 4 field texts whose English holds markup; the 2 texts of «important» boxes (one is
  MarkTheWords' example), which the overlay has no group for; 5 dropdown choices whose value is not a plain word
  («(root relative)»); a field that shares its name with another in the same group (in H5P.MemoryGame's texts), which
  a path cannot name; the 3 texts of the server library's Content Hub «discipline» group, which HVL does not use; one
  widget text whose syntax example keeps «tip» and «feedback», which the placeholder rule reads as placeholders
  («:tip»); 3 widget texts on several lines (the help and examples
  of two textual editors), which the overlay cannot carry; «Additional information» in the metadata form, which the
  editor's program code writes (`h5peditor-metadata.js`, «TODO: l10n»), and «Data Reset» and «OK» in the dialog that
  tells a learner an activity has changed, which H5P core's program code writes (`h5p.js`); the folder `H5P.RowColumn-1.3`, whose `library.json`
  names it H5P.Column 1.3, so the editor finds H5P.RowColumn at 1.0, which the file covers; and the type list's search
  field («Search for content type to create»), a default of H5P's hub client that is not a text of the editor's
  language file. Each is a step of its own.
- **Deviation from D-160:** steps 50 and 51 share one pull request with one full gate, as the owner asked. Both need
  the full gate on their own (an image update; texts that reach the editor's page), so the gate covers each.
- **Test:** `apps/server/test/learningDesign/content/h5pTextsGroups.test.ts` (the four groups load and are checked,
  a dropped placeholder is refused), `h5pServerTextsContent.test.ts` (the file loads; markup, a quotation mark, an
  unknown or unsafe key, a changed English text and a wrong name are refused), `h5pTextsCoverage.test.ts` (with
  `h5pTextsReach.ts`, the real files cover every text), `apps/server/test/h5p/languageOverlay/applyLanguageOverlay.test.ts`
  (a help text, an item name, a placeholder and a choice reach the language file), `hvlServerTextResources.test.ts`,
  `contentTypeTitles.test.ts`, and `editorFieldTexts.browser.int.test.ts` in the real editor for a Nynorsk, a
  Bokmål and an English author. The core words reach a Nynorsk learner too: `skeletonCreation.browser.int.test.ts`
  («Fullskjerm») and `learnerStateAfterEdit.browser.int.test.ts` (the changed-activity dialog) now expect them.
- **Consequences:** D-111's overlay gains the four groups; D-166's character rule now also holds for the server
  library's texts. `content/h5p-tekstar/README.md`, the Evaluator Guide's item 22 and `H5P-008`'s amendment say
  what is translated now. Screenshots of the editor in `nn` at 1280 and 390 px, before and after, went to the owner.

### D-169 · Step 52: the learners' texts in Nynorsk (H5P-008; amends D-111)
- **Context:** after D-168 an author meets Nynorsk in the editor, but 228 of the content types' default texts
  (buttons, messages, labels for screen readers) had no Nynorsk entry that HVL had checked; D-111 covered about 60
  in S6. Most were already right in the library's own «nn» file, often the same word as in Bokmål («Side», «Neste»,
  «Vis svar»); some a learner in Nynorsk met in English or Bokmål: «Retry the task. Reset all responses …»,
  «Previous», «Bekreft», «Videospilleren laster...».
- **Decision:** 230 new entries in the `defaults` group of `library-texts.nn.yaml`, for the ten types and the
  pieces inside them, at their newest installed versions, with D-111's rules unchanged. 173 keep the library's own
  Nynorsk text, so learners see no needless change, and a library update that changes it is noticed; 57 change what
  a learner sees.
- **A11Y:** a «Show solution» button's name for screen readers starts with the word the button shows (WCAG 2.2
  2.5.3, Label in Name). True/False and Mark the Words showed «Fasit» but were read as «Vis svar. …», and Multimedia
  Choice and Essay had the same mismatch; each button now shows «Vis svar» («Vis løysingsforslag» for Essay, whose
  help texts name it so), in Nynorsk and Bokmål, and a content test holds the pairs.
- **SECURITY:** a default is translated only where it is a text a learner reads. A dropdown choice («auto»), a
  colour («#000000»), a number, a lone placeholder («@currentpageurl») or a language code (`srcLang`) is a
  setting: translated, it would change or break the activity. `textDefaults.ts` says which is which, and
  `content:check` refuses a `defaults` entry on a setting.
- **What this step leaves:** older installed versions of a type; the texts the overlay has no place for (D-168).
- **Deviation from D-160:** steps 52 to 55 share one pull request with one full gate, as the owner asked («1, 2, 3
  and 4, in one go»). Each needs the full gate on its own: texts and scripts that reach the page, and an import
  check, so the gate covers each.
- **Test:** `h5pTextsCoverage.test.ts` (with `h5pTextsReach.ts`) counts the learners' defaults in both languages;
  `h5pTextsLibraryChecks.test.ts` (a `defaults` entry on a setting is refused); `solutionButtonNames.test.ts`. The
  pattern test's list of English left in Nynorsk activities (`skeletonCreationExpected.ts`) keeps only «Pause»,
  which is also the Nynorsk word.

### D-170 · Step 53: the editor and the learners' texts in Bokmål (H5P-008; amends D-111 and D-168)
- **Context:** a Bokmål author met about 1,100 English texts: field names, help texts, list item names,
  placeholders and dropdown choices (730), the editor widgets' words (172), the server library's licence and
  metadata forms and core words (121), and the type names (51). The libraries' own «nb» files leave them English;
  the editor's own words were already Bokmål.
- **Decision:** 910 new entries in `library-texts.nb.yaml` (the same groups as Nynorsk, 49 of them learners'
  defaults, 8 of which keep the library's word so that each solution button is named as D-169 says), and a new `h5p-server-texts.nb.yaml` with 172 entries (the forms, the core words and the names),
  under the same rules as their Nynorsk files. Step 51's code now takes a language: `h5pServerTextsContent.ts`
  loads one file per language, `hvlServerTextResources.ts` lays the texts over «nb» as over «nn», and
  `contentTypeTitles.ts` gives the type list Bokmål names too.
- **Consequences:** an English author sees no change: the server library never looks a name up in English
  (LibraryManager), and English core words come from its own English file. The Bokmål drafts await HVL's language
  advisers, as the Nynorsk ones do (Q2, Q17).
- **Found on the way (the browser test for an English author):** Lumi's LibraryManager writes the name it translates
  for one author into the library record it got from the cache, and the cache hands the same record to the next
  author: after a Bokmål author opened Multiple Choice, an English author's type list said «Flervalg» (since D-168 a
  Nynorsk name could travel the same way, for up to the cache's five minutes). Each read of the cache is now its own
  copy (`libraryStorageFactory.ts`). Also, English no longer falls back to Bokmål for a key English lacks
  (`HvlTranslationCallback.ts`); it gets H5P's own text.
- **What this step leaves:** this pass covers the texts the libraries leave English in Bokmål; where a library's own
  «nb» file holds a Nynorsk form (CoursePresentation's «Denne sida», «Skriv ut denne sida»), it stays for HVL's
  language advisers or a later step.
- **Test:** `h5pTextsCoverage.test.ts` for nb; `h5pServerTextsContent.test.ts`, `hvlServerTextResources.test.ts`
  and `contentTypeTitles.test.ts` for two languages; `libraryStorageFactory.test.ts` and
  `HvlTranslationCallback.test.ts` (an English author gets English); `editorFieldTexts.browser.int.test.ts` for a
  Nynorsk, a Bokmål and an English author in one run.

### D-171 · Step 54: the words H5P writes in its program code (H5P-008; amends D-166)
- **Context:** seven texts stayed English for everyone because no language file reaches them: the type list's search
  field, «Additional information» in the metadata form, the three multi-line help texts and examples of the Question
  Set and Summary text editors, and «Data Reset» and «OK» in the message a learner gets when an activity changed.
- **Decision:**
  - A `programTexts` group in `editor-texts.{nn,nb}.yaml` names the four single words by key (`programTexts.ts`),
    each `en` the code's own English; `content:check` refuses an `en` the installed code no longer writes.
  - `editorTexts.js` adds the one key the type list reads from the editor's word list
    (`contentTypeSearchCreatePlaceholder`), and names the metadata form's `additionals` group through H5P's own
    group widget, for that group only.
  - A new player script, `playerTexts.js`, gives that one message its heading and button through H5P's own dialog;
    the player page carries the two words (`hvlPlayerTexts`, `playerTexts.ts`).
  - A library string holds as many line breaks as its English, and the same placeholders; a «:» that starts a line
    of a text editor's example is a marker, not a placeholder (`checkSameLines`). The example, a text area's
    placeholder, keeps its lines; the help text's lines run together, as H5P's English ones do.
- **SECURITY:** the words come only from the checked files, under D-166's rule (no `<`, `>`, `&`, `"`, `'`, `` ` ``),
  since the scripts put them into markup, and the player script puts its word in as written (a `$` is never read as
  a replacement pattern). H5P's files stay as pinned (D-027, D-078); each wrapper changes only the one group or
  dialog it names and leaves every other one as it is called.
- **Test:** `editorProgramTexts.test.ts`, `editorTexts.test.ts`, `playerTexts.test.ts` (both), `h5pTextsGroups.test.ts`,
  and in the real pages `editorFieldTexts.browser.int.test.ts` and `learnerStateAfterEdit.browser.int.test.ts`.

### D-172 · Step 55: a refused file inside a package is named (SEC-002)
- **Context:** when a content file of an imported package does not hold what its type says (text in a `.png`), Lumi's
  file check refuses it, but Lumi turns the refusal into a general `upload-validation-error`, so the author got
  «bad request» with no file named (D-155 noted this).
- **Decision:** the file check is wrapped so that, inside a package import, its first refusal is remembered with the
  file (`AsyncLocalStorage`, one record per import), and the editor's `uploadPackage` turns Lumi's general error
  into `upload.package.typeMismatch`, which names the file as the package names it (`content/…`), in nn, nb and en
  (`packageFileRefusals.ts`).
- **SECURITY:** nothing else changes: the same files are refused by the same check, in Lumi's order, malware scan
  first (SEC-006), and the import stops as before. A first version ran the check while unpacking, before the virus
  scan; it was dropped, because a picture holding a virus would then have been reported as a wrong type and never
  scanned.
- **Consequences:** a good picture before the refused file stays in the author's temporary storage until the
  temporary-file clean-up removes it (two hours), as before this step.
- **Test:** `packageFileRefusals.test.ts` (the message, two imports at once, other failures unchanged) and
  `packageImportFileTypes.int.test.ts` (the message through the import route; the refused file is not stored);
  `malwareScan.int.test.ts` still passes unchanged.

### D-173 · Step 56: the web app's dialogs are the browser's own `<dialog>` (UD-006)
- **Context:** a review of `apps/web` against the Modern Web Guidance (version 1.0.3, run outside the repository)
  found the dialogs (`Dialog.tsx`: «Publiser aktiviteten», the questions of D-125, the insight shortlist) hand-built:
  `role="dialog"`, `aria-modal`, every other child of `<body>` made `inert`, and a Tab trap of our own. It worked for
  the keyboard, but a close request from the platform (Android's back gesture) left the page and lost what was
  typed, and on a page taller than the screen the wheel and the scroll keys scrolled the page behind the dialog
  (2,025 px in the new browser test, `dialogNative.a11y.test.ts`).
- **Decision:** `Dialog.tsx` renders a `<dialog>` into `document.body` and shows it with `showModal()`. The browser
  makes the page behind inert, hides it from assistive technology and closes the dialog on Escape and on the back
  gesture; the dialog's `cancel` and `close` events and the «Lukk» button end in one call of `onClose`, so callers do
  not change. Focus still goes to the dialog itself first, and back to the button that opened it. The guide's two
  rules (`overscroll-behavior: contain` on the dialog and its backdrop, the backdrop a scroll container) keep the
  page behind still (`.dialog` in `components.css`); without them the native dialog let it scroll too.
- **A11Y:** Tab past the last control now goes to the browser's own controls (in a headless browser, the document)
  and from there back into the dialog, instead of jumping to the first control; it never reaches the page behind.
  `UD-006` asks for no keyboard trap and focus back on close, which holds; the native dialog is not a custom widget.
  The H5P editor's own save dialog (D-093) is inside its frame and keeps `inertOutside.ts`. The dialog carries
  `autofocus`, so `showModal()` puts focus on the dialog itself, not first on «Lukk», and its name is read first. On a
  screen less than 30rem tall (400 % zoom) its margins shrink, so it keeps nearly the whole height to scroll in.
- **Other browsers:** the `<dialog>` element works in all browsers `NFR-003` names (since 2022). `overscroll-behavior`
  on the dialog works in Chrome and Edge 144 and Firefox 150; in Safari the page behind may still scroll, as before.
  The new behaviour is in the manual protocol (J1.8) for HVL's checks in Firefox and Safari.
- **Closing:** a close request the page may refuse (a cancellable `cancel`) is refused, and `onClose` lets the caller
  decide; one it may not has closed the dialog already, and the caller's `onClose` removes it before the browser's
  `close` event comes. A `close` event for a dialog that is open again is a past one and is ignored: React's strict
  mode (development only) opens, closes and opens a dialog mounted open, and the first close arrived after the second
  open. Today's callers mount the dialog closed, so it did not happen to them.
- **Test:** jsdom 26 has no `showModal`, so the web app's component tests import a stand-in
  (`apps/web/test/support/dialogShim.ts`) that fires `close` a moment later, as browsers do, and send Escape as the
  browser does, as a close request; `Dialog.test.tsx` mounts a dialog open in strict mode, which fails without the
  check above. The browser's behaviour is tested in Chromium (`dialogNative.a11y.test.ts`: the same scrolling input
  moves the page once the dialog is closed, as a control; and a 320 × 256 screen), and by J1 in
  `keyboardJourneys.a11y.test.ts`, whose waits after a request now allow 15 s (they allowed Vitest's 1 s and failed
  with every answer 1.5 s late). J1's title still says the dialog «keeps focus inside»: focus never reaches the page,
  and the conformance report's generator matches the test by that title.
- **A second, independent read** found the strict-mode close (High, development only), the short dialog at 400 %
  zoom, the focus that went first to «Lukk», tests that could not fail (a dead guard was removed, not tested), and
  wording that promised more than Safari does; each is corrected above.

### D-174 · Step 57: the pages follow the phone's text size (UD-008)
- **Context:** phone browsers keep pages at their own default text size, whatever larger text a person chose for the
  phone, unless the page opts in (`<meta name="text-scale" content="scale">`). The web app's sizes are already in
  `rem` and no stylesheet sets the root font size, so the opt-in is safe.
- **Decision:** the root layout writes `<meta name="text-scale" content="scale">` into the page's `<head>` itself.
  Not through the metadata: Next.js streams the metadata of `generateMetadata`, so the line could come after the page
  has started to show (the second read). A test keeps the root font size the browser's: no rule of the web app's
  stylesheets or its tokens sets `font` or `font-size` on `html` or `:root` (`rootFontSize.test.ts`).
- **Not verified:** whether the line counts inside a frame, as when Canvas shows the page; the H5P player and editor
  are frames of their own without it, and keep H5P's sizes.
- **Other browsers:** Chrome and Edge 146 on Android follow the phone's setting; Firefox and Safari ignore the line and
  show the page as before, and Safari's own text button (aA) still works.
- **Test:** `webPageHead.int.test.ts` (the line in the head of six pages of the built web app, one of each layout,
  each answered 200) and `rootFontSize.test.ts`.

### D-175 · Step 58: a table that scrolls sideways keeps its caption and row headers in view (UD-008)
- **Context:** on a phone the planner's table (D-088) and the insight tables (INS-008) scroll inside their region
  (WCAG 1.4.10). Scrolled to the right, the caption and the first column scrolled away, so a reader no longer saw
  which table and which outcome or question a value belonged to (screenshots before this step).
- **Decision:** as the guide's responsive table does it, the row header cells and the column header above them stay
  at the region's left edge (`position: sticky`), and the caption's text stays there too, wrapped at the region's
  width (`100cqi` of the region as a query container). A column before the row headers (the number in «Spørsmåla,
  vanskelegast først», the time in the video table) scrolls under them like the rest. The borders are separate, each
  cell drawing its own right and bottom line, so a sticky cell keeps its lines; a sticky cell's background comes
  from the tokens, and so does the table's own, so the fixed column matches the cells. The classes are shared in
  `components/scrollTableClasses.ts`; the studio's phase table (`PhaseMatrix.tsx`) uses them too.
- **A11Y:** in a region narrower than 40rem the fixed column is 40 % of it (`40cqi`), so the other columns keep room,
  and focus scrolls a control at least that far from the region's edge (`scroll-padding-inline-start: 40%`), so the
  fixed column never hides a focused control entirely (WCAG 2.4.11). In Chromium no control was hidden with or
  without that room; a browser that scrolls a control only just into view (Firefox, by the second read) needs it, and
  that is not verified here.
- **Other browsers:** `position: sticky` in a table, container query units and separate borders work in every browser
  `NFR-003` names. The manual protocol (J3.2, J4.2) asks for the same at 320 px.
- **Test:** `stickyTableColumn.a11y.test.ts`: at 390 px, the planner's table and an insight table scrolled to their
  far right keep every row header and the header above it in view, in line and on top, and the caption in view, and
  the insight table measured is the one with a number column; the page itself does not scroll sideways; at 320 px no
  control Tab reaches in the planner's table is hidden entirely. A first version made the first header cell sticky,
  which left the insight table's question header behind its questions; the alignment check was added and fails on
  that version.
- **A second, independent read** found the fixed column too wide on a narrow screen, the planner's two backgrounds,
  the phase table left out and a test that did not show which table it measured; each is corrected above.

### D-176 · Step 59: the web app follows the device's dark mode, from dark design tokens (UD-001, UD-004, UD-012)
- **Context:** the owner asked for dark mode and approved dark colours over inverted ones: inverting turns HVL's dark
  blue brown and photos into negatives, and nobody can promise the contrast that results. Until now the web app stayed
  light on a device set to dark (screenshots before this step).
- **Decision:** each colour token in `tokens.json` has a dark form (`dark`: a value with its source, or a token
  resolved in dark mode); a token that refers to another follows it. The generator writes `dist/tokens-dark.css`:
  the same `--hvl-*` names under `@media screen and (prefers-color-scheme: dark) and (forced-colors: none)`, with
  `color-scheme: light dark` on the root (light for print). Only the web app imports it, and its layout writes
  `<meta name="color-scheme" content="light dark">` in the head, as the guide asks, so a dark device gets no white
  flash. There is no switch and nothing is stored: the page follows the device. Amends D-017 and spec 03 §2.
- **The dark palette:** Blågrå lys `#C9D5DA` for headings, links and primary buttons; Mørk blå 2 `#004357` for bands,
  table headers and secondary buttons; Mørk blå 1 `#008AAF` unchanged for non-text UI; neutral surfaces (`#1A2226`,
  `#101619`) and text (`#F1F4F5`, `#B4C1C7`); feedback colours neutral, as in light. Mørk rød fails on a dark surface,
  so wrong-answer text is a light rose `#F5B5C0`: **HVL (profil@hvl.no) must confirm it**, with D-017's question on
  derived shades. The pairings the web app draws in dark mode are declared with their ratios (`darkPairings`), which a
  test recomputes; a second test checks that every pair of colours one class list draws together is declared (one
  decorative stripe named), and axe checks the text of every view in dark mode.
- **A11Y:** the focus ring keeps its two colours (D-007, `UD-004`), swapped: in dark mode the white ring is outside,
  against the dark page, and Mørk blå 2 inside, against light buttons. The site header stays Mørk blå 2 with white
  text in both modes (`header-bg`, `header-text`); a dialog's backdrop is black (`backdrop`). Under forced colours the
  dark forms are off and the system colours apply as before (`UD-012`).
- **What stays light:** the H5P player and editor: their documents load `tokens.css` only, neither Core 1.28 nor the
  ten types has a dark rule, and HVL's H5P theme declares `color-scheme: light` and paints the document's own light
  ground, so no browser shows the dark page through it (the second read: a frame's ground was transparent, and only
  Chromium paints a frame of another scheme light by itself); the server's own pages (they load `tokens.css` only);
  printing (the dark forms are for the screen); the mappe PDF (its own HTML, printed). A shortlist projected from a
  dark laptop is dark; printing it is light.
- **Other browsers:** `prefers-color-scheme`, `color-scheme` and `forced-colors` work in every browser `NFR-003`
  names. Inside Canvas, Chrome and Firefox are documented to give a frame the scheme of the page around it, so the
  web app's Canvas views would stay light in a light Canvas, while Safari follows the device; this is not tested here
  (the suite opens the launch as a page of its own) and the manual protocol checks it. Native checkboxes, radio
  buttons, date pickers and scrollbars take the browser's own dark colours, not the tokens'.
- **Test:** `packages/design-tokens/test/darkTokens.test.ts` (every dark form valid, every dark pairing at its WCAG
  minimum and documented ratio, the focus ring's two colours in both modes, the dark file only for the screen and off
  under forced colours, and never served to H5P); `apps/web/test/styles/darkMode.test.ts` (every colour the web app
  draws has a dark form and a dark pairing, every pair drawn in one class list is declared; the stylesheet imports
  the dark file); `packages/hvl-h5p-theme/test/themeStructure.test.ts` (H5P's light ground and scheme);
  `webPageHead.int.test.ts` (the `color-scheme` line); `darkMode.a11y.test.ts` (axe on every web view with the device
  set to dark, the page dark, H5P's player and editor painting their own light ground, print light, the focus ring's
  colours, forced colours). The frame test and the class-pair test were shown to fail without their fix.
- **A second, independent read** found no High point; its Medium points (the frame's transparent ground, the Canvas
  sentence, a test that could not fail) and its Low ones (a missing pairing, a comment, wording) are acted on above.

### D-177 · Step 60: results go when a page is hidden; a refused save is repeated only for the same person (LTI-010, AUTH-003)
- **Context:** the xAPI bridge (D-102, D-115) sent what it still held in one `keepalive` request on `pagehide` only.
  A phone hides a page when its owner switches app or locks the screen and may later discard it without `pagehide`;
  the results still in the page, and with them the score sent to Canvas (LTI-012), were then lost. Separately, a
  page whose request is refused for its CSRF token asks `GET /auth/session` for the current one and repeats the
  request (D-131). That was meant for one person who signed in again in another tab, but the page did not check that
  the session behind the cookie was still that person's: after someone else signed in in the same browser, an open
  page of the first person would repeat its request as the second.
- **Decision — results go when the page is hidden (LTI-010, H5P-009).** The bridge makes the same flush on
  `visibilitychange` to `hidden` as on `pagehide`: everything not acknowledged, the batch in flight included, in one
  `keepalive` request, oldest first, within the limits of D-115. The flush becomes the batch in flight, so the 2 s timer
  sends nothing newer until it is answered, and the server stores results in the order they were made (the `latest` and
  `mastery` scores of D-104 and D-115 read that order); a flush the server did not take goes back to the head of the
  queue with the server's pause or the backoff, like any batch. A hide while the server's own pause (a 429 with
  `Retry-After`) lasts sends nothing; the bridge's backoff after a failure does not hold a hide back, and `pagehide`,
  the last chance, is never held back by a pause. A browser lets all `keepalive` bodies on their way carry 64 KiB
  together (the Fetch standard), and a flush on its way keeps its share: while one is on its way, a hide or `pagehide`
  sends it again, oldest first, only with newer results that fit beside it, and otherwise nothing. A flush of more than
  half the budget is therefore never followed by another; what waits behind it is sent if the page lives on. A batch
  that was on its way without `keepalive` goes again with it on a hide, and a hidden page sends on the tick with
  `keepalive`, so a page discarded later does not cancel it. A statement sent twice is stored once (D-115). Nothing goes
  to browser storage (D-102). The sending moved out of `xapiBridge.js` into `xapiSending.js` (`window.hvliXapiSending`),
  loaded just before it, to keep both within DOC-007's 200 lines; the bridge still picks and cuts the statements
  (`XAPI_BRIDGE_FILES` lists six scripts).
- **Decision — a refused request is repeated only for the same person (AUTH-003).** Every answer of
  `GET /auth/session` gives a new same-person proof, `personProof`: a random nonce and an HMAC of the nonce and the
  internal user ID, under a purpose key of its own (`session-person`) of the identity key ring (D-055)
  (`apps/server/src/auth/session/samePersonProof.ts`). The page keeps the proof it was given with its token, in
  memory (`apps/web/src/api/csrfRetry.ts`). When a request is refused for its token, the page sends the proof back in
  the header `x-hvli-person-proof`, and the server answers `samePerson`: whether the proof was made, under any key of
  the ring, for the person of the session now. The page repeats the request only on `true`. On `false` it repeats
  nothing and announces `hvl:session-changed`; `SessionChangedAlert` (in `PortalChrome`) then says that someone else
  is signed in in this browser, that the last change was not saved, and offers to reload the page (nn, nb, en; icon
  and text, `role="alert"`; said again for each refusal and scrolled into view). It is gone for good when the person
  goes to another page, which reads the session anew, and when a later request is repeated for the page's own person
  (`hvl:session-same`), as when that person signs in again. An answer
  without `samePerson`, and a page that holds no proof, repeat nothing and say nothing. Two requests refused together
  are both repeated: the page compares the new token with the one each request carried. The server's CSRF check is
  unchanged.
- **PRIVACY:** the page holds no value that names the person: each proof is new, two proofs of one person share
  nothing a script could compare, and only the server, with the key, can tell. A first version gave the page a keyed
  hash of the user ID that was the same for years on every device; the second read rated that a pseudonymous ID that
  any script on our pages could read, and the proof replaces it. Proofs are stored and logged nowhere; the answer is
  `no-store` (D-131). A key rotation keeps a person the same person while the old key is in the ring.
- **Test:** `packages/hvl-h5p-theme/test/xapiBridgeHidden.test.ts` (a hide sends the queue in one `keepalive` request;
  newer results wait until it is answered; a failed flush keeps the server's pause; a hide during that pause sends
  nothing and `pagehide` still does; a hide during the backoff sends; a leave while a flush is on its way sends nothing
  twice, or the flush again with newer results) and `xapiBridgeKeepalive.test.ts` (a full flush is not sent twice; a
  flush sent again fits beside the first in 64 KiB; an answered flush gives its share back; a plain batch goes again
  with `keepalive` on a hide; a hidden page's tick uses `keepalive`);
  `apps/server/test/h5p/xapiBridgeHidden.browser.int.test.ts` (in the real player, an answer reaches the server from a
  page that is hidden and then discarded without `pagehide`: the test crashes the renderer);
  `apps/server/test/auth/session/samePersonProof.test.ts` (new for every answer, no user ID, its own purpose key, every
  key of the ring) and `apps/server/test/auth/feide/samePersonProof.int.test.ts` (the same person after a new login, not
  someone else); `apps/web/test/api/csrfRetry.test.ts` (same person, someone else, two refusals together, an answer that
  says nothing) and `SessionChangedAlert.test.tsx` (also: not back on the way back to the page, gone after a repeat for
  the same person); and the end-to-end `apps/server/e2e/sessionChanged.e2e.test.ts` (a page opened by one teacher saves
  nothing after another signs in in the same browser, and says so; it failed on the web app as it was, which saved the
  change under the second teacher).
- **A second, independent read and two reviews** (security review: no finding) found the flush beside the timer
  (results out of order) and its pause, the long-lived hash, two refusals together, the alert's wording after a key
  rotation, its place, repetition and life across pages, a manual step that could not be seen, and tests that passed
  without the change. A third round after those changes found a flush sent twice when the page was left while one was
  on its way, a hide held back by the backoff, the alert back on the way back to a page and left after the person's
  own session answered again, and a browser test that could end the page before the flush had left. A fourth read of
  that round found a full flush still sent twice when more waited than fitted, a flush sent again that, with the one
  on its way, could exceed the browser's 64 KiB, a guard without a test, plain requests from a hidden page, the
  queue's limit worded too tightly, and D-178's words on eslint's commands; a last read of those changes found a test
  missing for the budget given back and «always sends» for `pagehide`. Each is acted on above, in the tests or in the
  papers.

### D-178 · A reviewed exception for cross-spawn's Windows-only advisory, not a three-day-old update (SEC-007)
- **Context:** GHSA-ghv9-86vm-4v8m, rated critical: cross-spawn 7.0.0 to 7.0.6 lets a command be injected when it
  spawns a batch file on Windows with arguments an attacker shapes. cross-spawn 7.0.6 comes in through eslint
  (development only) and through prisma's `@prisma/dev` (by `foreground-child`). The prisma CLI also ships in the
  runtime image, where it runs `migrate deploy` (deploy/Dockerfile). The advisory check first found it on 2026-12-01,
  during step 60's full gate; it had passed for pull request #55 that night, so every pull request and the daily run
  fail from that day until it is handled. The fixed 7.1.0 was published on 2026-11-28, followed by 7.1.1 and 7.1.2
  within nine hours.
- **Decision:** a reviewed exception until 2027-01-31 in `tools/dependency-check/audit-exceptions.json`, not an update
  now. No code here hands cross-spawn an argument from outside. eslint calls it only for `--inspect-config` (`npx
  @eslint/config-inspector@latest` with the local configuration's own paths) and `--env-info` (the versions of npm and
  Node), which a developer types and no script of this repository runs. `@prisma/dev` loads only
  `foreground-child/proxy-signals`, not the part that calls cross-spawn, and starts its engine with Node's own
  `child_process`. The service, GitHub's runners and the development container also run Linux, where the batch-file path
  does not exist. On Windows, `npx` and `npm` are batch files, so a contributor there could reach that path, but only
  with eslint's own arguments and their own paths, which no attacker shapes. Taking a three-day-old release that had
  three versions in nine hours would trade a risk that cannot occur here for a supply-chain one. Dependabot offers
  7.1.x; it is taken by its usual review once it has settled, before the exception expires. The owner can choose the
  update instead.
- **Test:** `npm run check:audit` passes with the exception; `auditExceptionRules.mjs` (D-145) holds its fields, its
  date of at most 120 days and its package.

### D-179 · Step 61: an activity's write lock lasts as long as the save, publish or delete that holds it (PROD-003)
- **Context:** one save, one publish or one delete of an activity runs at a time on every node, under a Redis lease
  of 60 s (`apps/server/src/content/ContentWriteLock.ts`; D-074's amendment of 2026-10-24, D-131). The lease was
  never renewed. D-074 accepted that a save could outlast it, because only database reads and semantics walks lie
  between the gate's status read and the editor's first write of the parameters. The lock is held for longer than
  that, though: the editor's save writes the parameters, then copies the session's new files from temporary storage,
  may write the parameters again, and then deletes the files the new version no longer names, with no lock of its own
  (`node_modules/@lumieducation/h5p-server/build/src/ContentStorer.js:50-100`); and a delete removes the activity's
  files. A save with many large files, a large delete or a slow storage service can take longer than a minute. Once
  the lease has run out, a second save, a publish or a delete of the same activity can run alongside: a second save's
  parameters can be overwritten by the first save's second write, a file the second save names can be deleted as
  unused by the first, and a publish can commit between a save's check and its write.
- **Decision (PROD-003).**
  - **The lease is renewed while the work runs.** `renewMs` (20 s, a third of the lease) after the previous renewal
    has answered, the holder sets the lease back to `leaseMs` (60 s), only while the key still holds its own random
    token: one Lua script compares and extends (`PEXPIRE`), as the release already compares and deletes. Renewals
    never pile up while Redis is slow. A node that stops stops renewing, so its lease ends by itself within a minute,
    as before. The timer is `unref`'d and is cleared when the work ends. A timing whose `renewMs` is not between 0
    and `leaseMs` is refused when the lock is built.
  - **A ceiling.** Renewal stops after `maxHoldMs` (10 minutes) of work, so work that hangs (a storage call that
    never answers) blocks the activity for at most about 11 minutes, and a confirmation after the ceiling is refused,
    so such work cannot start its write on a lease nothing renews. Saves, publishes and deletes take seconds.
  - **A check before the step that changes the activity.** `hold` hands the work a lease whose `confirm()` asks
    Redis, with the same compare-and-extend script, whether the lease is still the holder's. The save gate confirms
    after its check and before the editor writes; a publish before its transaction; a delete before the editor
    removes the files and the row. A lease that is no longer the holder's is 409 `hvl:content-changed`, and nothing
    is written. This covers what renewal cannot: Redis losing the key (a restart without persistence), or a node that
    stood still for longer than the lease (D-144's health check marks such a node unhealthy within half a minute,
    though nothing stops it from going on with its work when it runs again).
  - **Redis errors.** An error answer during a renewal is ignored, and the next renewal tries again; one during
    `confirm()` refuses the write (fail closed), as one while taking the lock already does; one while freeing the
    lock stays ignored, because the lease ends by itself.
  - Unchanged: the key and its lower-case ID, the 30-second wait and its 409, and the in-process lock used by tests
    and single-process tools, whose `confirm()` always passes.
- **Rejected:** a lease as long as the longest possible save, which would keep a dead node's activities blocked for
  that long; fencing tokens checked by the database, which the editor library's own writes cannot carry.
- **Consequences:** D-074's residual risk narrows. A holder can still lose its lease while its write runs, which for
  a save includes the editor's file copies and deletes after the confirmation: if Redis loses the key; if it answers
  the renewals with errors, or does not answer one at all, until the last renewed lease has run out, which can be as
  little as 40 seconds after the first failed renewal (a replica that became read-only after a failover; the client
  keeps no offline queue, D-144); or if the node stands still for a minute. Each needs a failure of Redis or of the
  node. A write still running when the last renewal's lease ends, 40 to 60 seconds after the ceiling, can also meet
  another holder; that needs only storage slow enough to make one write last ten minutes.
- **Test:** `apps/server/test/content/ContentWriteLock.int.test.ts` and `writeLockRenewal.int.test.ts` (renewal,
  the ceiling and a confirmation after it, a lease taken over, a Redis error, the timing check, a stopped node's
  lease), and `lostWriteLease.int.test.ts` (a save, a publish and a delete of a lost lease).
- **Review:** the code review found that a confirmation after the ceiling still passed, so a write could start on a
  lease nothing renews; it is refused now, with a test. It also found that renewals could pile up while Redis was
  slow, that no check kept `renewMs` below `leaseMs`, and tight test margins (the lease is now six renewals long);
  each is corrected. The security review found no vulnerability. An independent read found the same three points,
  and that this entry and the comparison paper put the remaining risk too narrowly (only between the confirmation
  and the write, only after a failure), the error notes of the save gate, the delete and the content route, the
  client's offline queue, which D-144 removed, still named in the lock's header, and the renewal file's name
  (DOC-007: `RenewedLease.ts`, as it exports a class); each is corrected. Its read of those corrections found that
  the Redis-error test counted the confirmation as a renewal, so it passed even if renewal stopped at the first error
  (it now counts renewals before the confirmation, and fails when they stop), that the windows above were given as
  a minute where 40 seconds can be enough, and that `maxHoldMs` was not checked; each is corrected.

### D-180 · Step 62: the hand-off documents' figures are tested, and a change inside one page runs that page's accessibility files here (NFR-004)
- **Context:** the README's status, the hand-off index and the meeting brief are what people outside the project read
  first, and nothing checked their figures. A read against the repository on 2026-12-01 found 14 statements that were
  no longer true and 7 vague ones. Examples: 126 requirements where there are 127, decisions D-001…D-116 where they run
  to D-179, a brief that still described 26 November, one audit date named where an earlier one had come, and paths
  that pointed to the wrong folder. Separately, the owner asked whether the whole accessibility suite (about 30 minutes
  here) is needed for a fix inside one page. For the catalogue fix after step 61, only the three files that open the
  guide page ran here, by the owner's choice. That run did not regenerate the conformance report, and GitHub's quick
  checks then failed on the report.
- **Decision:**
  - A test compares the figures with their sources: `tools/doc-lint/test/handoffFacts.test.mjs`, with its rules in
    `handoffFacts.mjs`. It checks:
    - the README's requirement count, against `docs/TRACEABILITY.md`'s summary;
    - the README's and the brief's step counts, dates and steps on `main`, against `PROGRESS.md`'s status rows «SR»
      and «IM»;
    - the brief's decision ranges;
    - the index's highest decision, open question and residual, against `docs/DECISIONS.md`, `PROGRESS.md` and the
      DPIA input's §12;
    - the index's count of accessibility verdicts, against the report's criteria;
    - each audit exception's end date, beside its package, in the index and the brief
      (`tools/dependency-check/audit-exceptions.json`);
    - the paths the hand-off documents name in code spans: those that start with a top folder, end in a file
      extension or in `/`, and bare source-file names. Each must exist; only a number may stand for the start of a
      file's name (`docs/specs/00`).

    The test cannot see what is merged. It accepts «steps 1–N on `main`» when N is the last step or up to four
    before it, the most one pull request carries (D-160). It runs with the `tools` tests, so in `npm test` here and in
    one of GitHub's two test halves, which split the test files between them. It is a test, not a check: it changes no
    check script, npm script, test configuration or workflow (D-160's list), so the step gets the targeted check.
  - Figures that change with every step are not repeated in the hand-off documents where a pointer does as well: the
    bridge's script count, the live seam's test count, and the index's row for the improvements.
  - The step routine is written as a project skill, `.claude/skills/hvl-step/SKILL.md`. CLAUDE.md's «Skills» line
    names it and the review skills: the code-review skill, the security-review skill whenever code that runs changes,
    and an independent read-only second read.
  - **The accessibility run here (the owner's decision, 2026-12-01; amends D-160 and the Evaluator Guide §5.2):**
    - A change inside one page or view runs here only the accessibility files that open that page, named in the step's
      `PROGRESS.md` entry, and still regenerates the conformance report (`npm run a11y:report`, a few seconds), whose
      lists of tests come from the test files.
    - A change to anything shared runs the whole suite here, as do a full-gate step and any change to the suite
      itself. Shared means the layout, shared components, the design tokens, the H5P theme or texts used on many pages.
    - The report's recorded run is refreshed when the whole suite runs. GitHub runs the whole suite on every pull
      request before the owner merges.
- **Rejected:** a doc-lint check (`tools/doc-lint/checks/`). It would change a check, so the full gate, and the «11
  checks» several papers state, and it would guard nothing that a test does not. Keeping the whole suite here for
  every page: about 30 minutes for pages the change cannot reach, while GitHub's run guards the merge anyway.
- **Consequences:**
  - A step that changes `PROGRESS.md`'s status rows updates the README's status and the brief's «After S6» and «On
    `main`» rows in the same commit, or the `tools` tests fail.
  - So does a new decision, open question, DPIA residual or audit exception's end date for the hand-off index. The
    brief's «describes» date moves with the last step's date.
  - A design note names a folder that is still to be built in words, not as a path.
  - A fault on another page that a narrowed run misses first shows in GitHub's run, as D-160 already says of the
    targeted check.
- **The owner's other decisions of 2026-12-01:**
  - Steps 63 and 64 (archiving an activity, the admin page) share one plan and one pull request with one full gate;
    their decision entry records the deviation from D-160, as D-168 and D-169 did.
  - Step 65 (the warmer look) stays on its own.
  - Steps 66–68 (the software factory) get one plan.
- **Test:** the new test failed on the documents before the corrections: 11 figures and 8 paths. It passes after them,
  and each rule fails on a changed copy of a real document.
- **Review:** the code review and an independent read-only second read (repository files only) found the following,
  and each is corrected:
  - In the test:
    - a cut-short file name passed by its prefix;
    - folder paths and bare file names were never checked;
    - a stale decision range after the brief's first two passed;
    - a summary status added later was left out of the requirement count;
    - reworded status rows crashed the test;
    - removing a whole exception bullet passed, because the date stood elsewhere in the index;
    - the steps-on-`main` rule would have failed a correct pull request of two steps.
  - In the documents:
    - the new rows of the index's table stood outside it;
    - the brief said every step has tests (some changed documents only);
    - the translations were given as D-166 to D-171, which includes the image update D-167;
    - a Lumi release was said to end every audit exception;
    - this entry said the test runs in both of GitHub's test halves.
  - In the skill: a test-length limit of 12 lines where doc-lint uses 10, and two rules on naming the model that
    contradicted each other.

### D-181 · Steps 63 and 64: deleting an activity archives it; it can be restored for 30 days, then it is removed (PROD-016)
- **Context:** an activity could only be deleted through the server, and that removed it at once with its files, the
  learners' saved progress and results, its insight figures and its Canvas placements; nothing could be undone. A
  co-author could delete as well as the owner. The web app offered no way to delete at all. The owner asked for
  archiving instead: hidden at once, restorable for 30 days, then removed, by the owner or an admin only, with a
  warning when the activity is placed in Canvas (step 63).
- **Decision:**
  - `H5PContent.archivedAt` marks an archived activity (a migration adds the column and an index). Every way to an
    activity treats an archived one as unknown: the access facts every route reads, the author's list, the content
    bank, the Canvas picker, the planner, the mappe, insight, the player, the launch, saved progress and new results.
    The grade worker leaves its scores waiting. Nothing stored with it is changed.
  - Archiving and restoring are the owner's and an admin's (`ContentPermission.Delete`, H5P-006); a co-author may no
    longer delete. Both hold the activity's write lock (D-179) and write `content.archive` or `content.restore`. A
    restore clears `archivedAt` and nothing else, so the activity comes back exactly as it was, published or not (the
    owner's choice, 2026-12-01).
  - The server's delete request archives. No request removes an activity at once.
  - A job like the other clean-up jobs (once an hour, one server at a time under a Redis lease) removes activities
    archived 30 days or more ago, one at a time, as the delete did before: under the write lock, files first, then
    the row and everything that cascades from it, with `content.delete` and no actor. A run removes at most 100 and
    tries at most 1,000; one that fails is tried again the next hour, and within a run it is not tried twice, so
    removals that keep failing do not hold back the rest. Once its 30 days have passed an activity can no longer be
    restored and leaves the owner's «Arkivert» list, since the job may already have removed its files.
  - Before archiving, the confirmation names how many Canvas courses the activity is placed in, and says students
    there will see the «not available» page until it is restored. The owner's start page lists their archived
    activities with the date each will be removed and «Hent fram att».
  - **Deviation from D-160:** steps 63 and 64 share one pull request with one full gate, as the owner decided
    (D-180), as D-168 and D-169 did.
- **Rejected:** removing at once with a stronger warning (no way back after a mistake); a separate «archived» status
  beside draft and published (a restore would have to remember the earlier status, and every status check would gain
  a case); keeping co-authors' right to delete (the owner asked for the owner or an admin only).
- **Consequences:** an archived activity's learner data is kept up to 30 days longer than a delete kept it; the DPIA
  input and the data inventory say so. Every new query over activities must leave archived ones out. A file link the
  player was given before the archive still opens the activity's files until it expires, 12 to 13 hours after it was
  given (a link signs the activity and its expiry, D-058), as after any change of who may see the activity; nothing
  issues a new link to an archived activity, and its files stay stored until the removal. A score held while the
  activity is archived is sent at the next tick after the restore; when the archive outlasted the job's 24-hour
  retry window (D-104), that send is its last try, and a refusal fails it, so the teacher sends it again from the
  grade status, as after any long outage. A sharing, co-author or bank-listing change does not take the write lock:
  one whose check passed just before the archive still lands, and a restore brings the activity back with it. Such a
  change that lands between an archive's, a restore's or a hand-over's read and its write also has its newer «last
  changed» date set back to the one read; the content cannot change unseen there, since saves take the lock. A
  removal run that outlasts its hour can overlap the next server's run; each removal still holds its activity's
  write lock, so none is done twice. On `/admin`, an archived activity past its removal day offers no restore.
- **Test:** integration tests of each list and way in, of archive and restore and their rules, and of the removal job
  (after 30 days, not before); component tests of the dialog and the «Arkivert» section; a browser test from Canvas.

### D-182 · Steps 63 and 64: an admin page lists every activity and hands one over to another owner (PROD-017)
- **Context:** there was no admin page, an activity's owner could never change (D-063, D-117), and a teacher who leaves
  HVL keeps their activities (Q27, R28). The owner asked for an admin page that lists every activity with its owner,
  hands an activity over and restores archived ones (step 64).
- **Decision:**
  - `/admin` is open only to an admin (a Feide login in `ADMIN_FEIDE_IDS`; an LTI launch never grants admin). Its list
    shows every activity's title, its owner's display name, its state and when it was last changed, 50 at a time,
    searchable by title or owner's name. It shows no learner's answer, result or count.
  - An admin archives and restores there under D-181's rules.
  - A hand-over names the new owner with the co-author search (D-090), so only findable HVL staff can receive an
    activity; an admin who is not an author may use that search for this. Under the activity's write lock and in one
    transaction it sets the new owner, removes the new owner's co-authorship if there was one, clears the bank
    listing (the new owner did not choose it) and writes `content.owner.change` with both `User.id`s as stored. The
    previous owner loses access, as the owner chose (2026-12-01); other co-authors stay. The activity's «last
    changed» date stays, since its content did not change. An archived activity is handed over still archived.
  - The privacy page's staff section says that an administrator can see which activities you own and hand them over
    (nn, nb, en).
- **Rejected:** keeping the previous owner as a co-author (the owner chose that they lose access); a hand-over that
  the new owner must accept first (more steps, and a leaver cannot act); showing e-mail addresses or Feide IDs in the
  list (the name is enough to find the person).
- **Consequences:** admins see the titles of all activities, private drafts included, and staff names in one place.
  They could already open every activity; the DPIA input names the list. An editor page the previous owner already
  had open keeps its file links until they expire, 12 to 13 hours (D-058); a save from it is refused.
- **Test:** integration tests of the list's guard, search and paging, and of the hand-over's rules and transaction;
  component tests of the page and its dialogs; the accessibility suites on `/admin`.

### D-183 · Step 65: a warmer look; the large page headings in Georgia (amends D-018)
- **Context:** the pages worked and passed every accessibility check, but looked like a form. The owner drew four
  mock-ups of a warmer look on 2026-11-30 (the start page, an activity page, the **Innsikt** tab and a student on a
  phone in Canvas) and chose all four ideas on 2026-12-01: a welcome band, rounded cards with an icon for each content
  type, tiles for the phases, larger tiles and bars on **Innsikt**, larger answer rows and buttons on the phone. The
  mock-ups set the large headings in Georgia, where D-018 sets headings in Arial and keeps Georgia for long-form body
  text. The owner chose Georgia for those headings now, and the look only: the mock-ups' new numbers (answers this
  week, new answers since yesterday, activities per phase) wait for a step of their own, since they need server work
  and a privacy check.
- **Decision:**
  - A new token, `font.display`, holds the Georgia stack, and the `h1` of every page of the web app uses it. Other
    headings, controls, captions and body text keep D-018's stacks, and so do the server's own pages (message pages,
    the launch's error pages, the Canvas picker). Going back to Arial is a change of that one token.
  - New tokens for corner radii (cards, pill buttons) and a soft card shadow mixed from the `backdrop` colour (the
    ink, black in dark mode); colours stay those of D-017.
  - Sjøgrønn, Blågrå lys and Oransje appear only as decoration on the Mørk blå 2 welcome band, which keeps its colour in
    dark mode (D-176), and each is recorded as a non-text pairing on it (4.04, 7.22 and 3.42 : 1). Mørk blå 1, which
    the mock-ups also drew there, is left out: on Mørk blå 2 it has only 2.71 : 1. Blågrå lys gets a token of its own
    for this, `brand-blue-grey`, since `band` turns Mørk blå 2 in dark mode. The phase tiles also carry a short stripe
    each (Sjøgrønn, Mørk blå 1, Oransje, Mørk blå 2) beside the phase's written name; the stripe is decoration and says
    nothing the name does not.
  - The learner's note under the player in Canvas says the points are for learning as one goes, not for an exam, as
    the privacy page and CLAUDE.md's formative rule say. The mock-up's «poenga tel ikkje på karakteren» is not used:
    a teacher may make the activity a graded Canvas assignment, and the gradebook then shows the points (LTI-012).
    The note shows to everyone who may not edit: the launch tells only that, so a course's teacher who is not a
    co-author sees it too, and its words hold for them.
  - In H5P's player the larger answer rows and pill buttons stay out of Course Presentation, whose slides scale their
    text to fit, and off navigation buttons, whose bars are sized for 24 px controls (D-080).
  - Every new mark keeps the fixed rules: an icon has its word beside it, a state is never colour alone, underlines
    only on links, no capitals, and decoration is hidden from screen readers.
  - **Deviation from D-018** until HVL's profile office (profil@hvl.no) and ALU agree (Q35); D-018 stands for every
    other heading.
- **Rejected:** Georgia on every heading (less legible at small sizes, and a wider deviation); a web font (licences and
  third-party requests, DATA-011); the mock-ups' «Legg inn i Canvas» button, «Om aktiviteten» side panel and the
  phase-and-week band on the phone (new functions or new data, not look).
- **Consequences:** HVL may answer no; the token then goes back to Arial. The dark mode gains no new colour.
  **Amended (D-199, 2026-12-03):** dark mode gains the three new signal colours and `ink-on-signal`, each with its
  light value; the phase tiles' stripes give way to heads in each phase's colour.
- **Test:** token and contrast tests of the new tokens and pairings; component tests of the start page, the activity
  header and the learner's note; theme tests of the player's answer rows, buttons and progress; an accessibility file
  that opens the four screens light, dark and in forced colours at desktop and phone width.

### D-184 · A frontend preview with sample data for Codespaces (NFR-008)
- **Context:** the owner wanted to click through the web app's pages in GitHub Codespaces without the mock Feide and
  the mock Canvas. The Codespaces setup in `.devcontainer/` runs the whole system (database, Redis, file storage,
  H5P with the ten content types, both mocks), takes 20–30 minutes on a 4-core machine, and signs in only when the
  codespace is opened from the VS Code app, because the mocks send the browser to `localhost`. In the browser version
  of Codespaces only the public pages work.
- **Decision:**
  - A development tool, `tools/web-preview`, runs the web app's own code through Next.js's custom-server API, as the
    server does (`apps/server/src/web/nextWebApp.ts`), and answers every request the pages make itself. It reuses the
    server's request contract (`webRequestContract.ts`: incoming `x-hvli-*` stripped, the locale and the page policy
    with its nonce set) and its launch header (`appLaunch.ts`), and reads the studio's texts from `content/` through
    the server's file-only loaders (`loadStudioContent.ts`, `studioContentAnswers.ts`).
  - Every route of the API list (`API_ROUTES`) is classified once: a sample answer, a sample file (the insight CSV,
    the mappe's Markdown), an answer that changes nothing (`POST /api/mappe/preview`), or a refusal with its own code
    `hvl:preview-read-only` and a translated message that nothing is saved. Each route's sign-in rule is followed
    (401 signed out, 403 for a role it is not for), with the server's own token scope for a Canvas persona
    (`ltikScope.ts`) and the Innsikt routes' own-page header, so pages show the same states as against the server.
    The Innsikt CSV is the server's own file (`insightCsvText.ts`) of the sample view. The mappe's PDF is refused with
    its own message.
  - The reviewer chooses a persona (teacher, administrator, student in the portal, signed out) and a language on a
    chooser page, `/__preview`, which a page opened without a choice leads to. The Canvas personas (student, teacher)
    come through the page's address (`/app/play?ltik=preview-student.nn`), since Canvas requests carry no cookie. A
    page's next address is checked with the server's own return-address check (`returnTo.ts`).
  - H5P's player and editor (`/h5p/*`, `/lti/play|edit`) are a placeholder page in a frame of the same address only.
  - Next.js runs in development mode, so a code change shows on reload. Next 16 refuses its live reload from any
    address but `localhost` and its config's `allowedDevOrigins`, and a custom server cannot hand it that setting (it
    reads `apps/web/next.config.mjs`, which stays as it is), so the preview tells Next.js that a live-reload request
    from the codespace's own forwarded address comes from `localhost`; any other address still meets Next.js's check.
  - It listens on `127.0.0.1`, reads no request bodies and logs nothing about a request itself (Next.js's
    development server prints each page's path and status, which hold only sample data). It uses made-up people with
    no e-mail address, Innsikt figures that keep the server's k = 5 rule (a group of 1 to 4 hidden, 0 shown), and
    refuses to start when `NODE_ENV` is `production`.
  - Unlike the real portal, which is always in Nynorsk, a portal persona can be shown in Bokmål or English too; the
    chooser says so.
  - A second Codespaces configuration, `.devcontainer/preview/devcontainer.json`, on the smallest machine, installs
    the packages and starts the preview; the first configuration stays as it is.
- **Rejected:** a sign-in shortcut on the server, even one switched off in production (sign-in is the most sensitive
  part of the system, and the shortcut's absence is easier to hold than its being off); making the mocks work in the
  browser version of Codespaces (public ports and rewritten addresses, and the full setup still needed); a mock
  library in the browser (a new dependency, and code in the web app that production would carry).
- **Consequences:** the preview shows how pages look and behave with fixed answers; it proves nothing about the
  server. A new API route must be classified in the preview's table, or its test fails. Nothing in `apps` or
  `packages` changes; the image's ignore list already leaves `tools/` and `.devcontainer/` out, and the image drops
  development packages.
- **Test:** the preview's tests (the route table against `API_ROUTES` and each sample against its schema, for every
  activity and persona; the web app's own client against the running preview; the launch sample against the web app's
  parser; the chooser, the placeholders, the refusals and the production refusal; the server's own answers where they
  are fixed (live reload through Next.js's own check, the token scope, `HEAD`, the activity 404, the own-page header,
  the CSV); one owner per activity on every page; that nothing in the apps imports it and the image never sees it)
  and one browser test on the built web app.

### D-185 · Step 66: the software factory's weekly check; a person approves every merge (NFR-009)
- **Context:** the plan for maintaining the service with AI help and human approval
  ([docs/ops/software-factory.md](ops/software-factory.md), agreed with the owner on 2026-11-30) said its decision
  would be written when step 66 builds it. GitHub's checks ran on a push or a pull request, and the advisory check
  once a day (D-145). When nothing was merged, nothing else ran: a build broken from outside (a pinned commit gone, an
  image digest pulled) showed only at the next change, and nothing listed newer releases of what the code pins, or
  the dates that run out. Found on 2026-12-02:
  - `main`'s ruleset requires a pull request and the check «Session gate», blocks force-pushes and deletion, allows
    merge commits only, and requires no approving review;
  - the AI's pull requests are opened under the owner's GitHub account, through the owner's GitHub connection, so
    GitHub cannot tell them from the owner's own, and GitHub does not let the author of a pull request approve it;
  - private vulnerability reporting has been on since 2026-11-27 (Q34).
- **Decision:**
  - `ci.yml` and `docker.yml` also run on `main` every Monday, and can be started by hand. Their concurrency group
    names the event, so a weekly or by-hand run on `main` and the run of a merge never cancel each other.
  - A new workflow, «Weekly facts» (`.github/workflows/factory.yml`), runs every Monday after them, and by hand.
    `tools/factory` gathers the week's facts with Node alone (no package is installed, so no dependency's code runs)
    and writes them as a run file and the run's summary, in three sections: **«Needs a decision»**, **«Watch»** and
    **«All fine»**:
    - newer releases than the code's pins, each with the decision whose local fixes would need rechecking:
      `@lumieducation/h5p-server` (D-003) and `ltijs` (D-005) from npm; H5P Core's tags, its `moodle-` tags included
      (D-022), and the editor's default branch (D-022); the 100 H5P libraries the content types use (120 pins), each by
      its newest pin and within its major version, since a stray tag of another major is no release of it (D-078);
      the Scorecard image (below). A pin that cannot be read from its file is to watch, never dropped;
    - the accepted advisory exceptions: expired or ending within 30 days is a decision, within 60 days to watch; an end
      date that cannot be read is a decision;
    - `main`'s rules: a missing pull-request rule, «Session gate», force-push block or deletion block is a decision,
      and so is «Session gate» accepted from any source rather than from GitHub Actions; rules that cannot be read are
      to watch;
    - upstream drafts not yet filed (`docs/upstream/README.md`: a draft is filed when its status starts with
      «Filed»); a table with no draft row is to watch;
    - the operations calendar, a table of dates that HVL IT keeps in the runbook (§4.1): dates and what falls due,
      never a secret. A yearly row names the year its step was last done (`yearly 08-01, done 2026`); the step falls
      due on its day the year after and stays a decision once that day has passed, also across the new year, until
      the row names a later year. A yearly row without its year done, or with a year still to come, is to watch, and
      so is a runbook without the table.

    The run fails when «Needs a decision» has an entry, so GitHub's notice of a failed scheduled run reaches the
    owner even if no report does. SECURITY: the job's token only reads, and the tool sends it to `api.github.com`
    only; the repository addresses it hands to git come from the library manifest and the core fetch script and must
    be `https://github.com/<owner>/<repo>` first; git runs without a shell, without the token in its environment and
    with no credential helper. At most eight sources are asked at once.
  - **OpenSSF Scorecard** scores the repository's supply-chain practices in a second job, from the Scorecard image by
    digest (`docker://ghcr.io/ossf/scorecard-action@sha256:…`, v2.5.0). The published action names its image by a tag,
    which can be moved (D-145). Its JSON result is a run file; nothing is published, and its token only reads. Like
    every step of a job, the image also receives the runner's own token for caches and run files, and like every
    container step it is handed the runner's Docker connection; the pin by digest is what holds it, and the job holds
    no secret (amended 2026-12-02, step 67). Scorecard scores the default branch only, so a run by hand starts from `main`. The weekly facts list
    a newer Scorecard release, since Dependabot does not update a `docker://` reference.
  - **`.github/CODEOWNERS`** names the owner for the checks themselves: `.github/`, every tool folder a workflow runs
    (also through the image's build and the smoke test under `deploy/`), the mock Canvas and Feide the tests run
    against, `deploy/`, the root test and lint settings, `CLAUDE.md` and `.claude/`. A test keeps them covered. GitHub then asks the owner to review a change to them that someone else proposes (Dependabot today,
    HVL's developers later). The step routine adds that a pull request touching these paths says so.
  - **The AI's weekly run** is a scheduled task in the owner's Claude account, made with the owner's go-ahead after
    this step is merged. It reads the week's runs and facts, adds judgement (which local fixes a new release touches),
    and sends the report to the owner by e-mail. It opens no pull request and changes nothing. Its instructions are
    kept private (software-factory.md §5). GitHub switches off a public repository's scheduled workflows after 60 days
    without activity in it, so the weekly run also checks the date of the last «Weekly facts» run and says so when it
    is older than a week.
  - **Approval:** while the AI works through the owner's GitHub connection, «a person approves every merge» rests on
    the owner's click on «Merge» and on the AI's standing rules (it never approves or merges); no GitHub setting
    enforces it. When a second person maintains the code, the ruleset gains one approving review and review from code
    owners, and the author is then never the approver.
- **Rejected:** writing the report into an issue (public text, and the AI takes no instructions from issues); a token
  that writes, for the facts or the score (neither needs one); the Scorecard action as published (its image by tag);
  requiring an approving review now (every merge would stop: the owner cannot approve their own pull request); a GitHub
  account of the AI's own (the connection the AI uses is the owner's; the owner may revisit this).
- **Consequences:** three more scheduled runs a week on GitHub, free for a public repository; a red «Weekly facts»
  run when a decision falls due. Scorecard's code-review check scores low, since GitHub records no approval on the
  owner's own pull requests. The live Canvas and Feide check (`npm run test:live`) joins the week once HVL provides a
  test Canvas (Q3, Q4), with its secrets in GitHub's encrypted settings and the owner's approval.
- **Test:** `tools/factory`'s tests: the exception dates (an unreadable one a decision), the upstream releases against
  the pins with their decisions (fetching passed in, so the tests run offline; Core's `moodle-` tags, libraries within
  their major, an unreadable pin), `main`'s rules (the gate's source too), the drafts, the calendar (yearly steps, a
  missing table), the report's order and that it holds no e-mail address, what a run writes and its exit code, at
  most eight sources at once, the token sent to `api.github.com` only, git without the token or a credential helper,
  the repository address check; the workflows' weekly schedules, their concurrency, the facts workflow's read-only
  token and missing install; CODEOWNERS covering every tool folder a workflow runs, through `deploy/` too. Tests that
  read the committed files do so on 2000-01-01, when nothing in them is due whatever they hold later; a decision in a
  test comes from the sources passed in.
- **Reviews (2026-12-02):** the code review, the security review (no finding) and the second read found 20 points,
  each corrected: the points above, CODEOWNERS missing `tools/h5p-bundle/` and `tools/mock-platform/`, runs on `main`
  cancelling each other, failures that read as «fine», a stray library tag reported every week, newer Core releases
  missed, tests that would break when the exception list changes, the CLI untested, and documents that disagreed.
  Its second reading of the corrections found three more, also corrected: a yearly step not done turned «fine» when
  the year changed, two tests still needed an exception in the committed list, and one message named the old date
  format.

### D-186 · Step 67: problem reports become tickets without personal data (NFR-010)
- **Context:** from the pilot's first day, problem reports reach HVL's support mailbox (D-156, `PROD-015`). The factory
  plan ([docs/ops/software-factory.md](ops/software-factory.md) §2) turns each into a ticket the AI works from: it
  reproduces the problem, writes a failing test and proposes a fix the owner merges. A report's free text may hold the
  person's e-mail address, Feide ID or national identity number, and the AI must never read personal data (§3.1).
  The plan kept the ticket check's rules private (§5).
- **Decision:**
  - Tickets live in a private place the owner creates (a private GitHub repository is the simplest), never in this
    repository's issues. Only support and the owner can write there. Support files each ticket with a form that has
    no personal fields (`tools/ticket-check/ticket-form.yml`, Nynorsk): what happened, the page, the browser, the steps
    and the technical facts from the e-mail, and a tick that names, addresses and other personal data are removed.
    GitHub enforces a form's required fields in public repositories only, so in the private place the tick is a
    reminder; the chooser (`ticket-chooser.yml`) turns blank tickets off, so every ticket starts from the form. The
    person's name and address stay in the support mailbox.
  - The AI acts on a ticket only after `tools/ticket-check` has accepted it, reads only the files the check read, and
    treats the ticket's text as data, never as instructions. The check refuses a ticket:
    - over 20 000 characters, title, text and comments together (each text once, by the longest form GitHub gave
      it in); this is checked first, so nothing longer is read;
    - that is closed, or labelled `tryggleik` or `security`: a security problem goes to the private channel, never to
      the AI;
    - without the label `klar`, or whose latest `klar` was set by someone not on the list of people who may accept
      tickets, or at no stated time. GitHub's record of the ticket names who set it and when; the list is given at run
      time and never kept here;
    - changed after it was accepted: its `updated_at` more than two seconds after `klar` was set (setting a label
      updates it in the same second), or a comment written or changed after that. What a person accepted is what the
      AI reads; after an edit, `klar` is set again;
    - whose comments were not all handed to the check (GitHub's comment count is more than the comments given), so
      no comment reaches the AI unchecked;
    - whose text, in any of the fields GitHub gives it in (`body`, `body_text`, `body_html`), holds an e-mail address
      or a Feide ID: a character of an address before an `@` and a place after it (a name that starts with a letter,
      a dot and a last part of two or more letters, `hvl.no`). Also written `(at)`, `[at]` or `%40`, with `(dot)`,
      `[.]` or the word `dot`, with spaces, tabs or line breaks around the `@`, a space around a dot before small
      letters, or a look-alike `@`; and the word `at` when the word before it holds a dot, an underscore or a digit
      (`ola.nordmann at hvl.no`) or `dot` follows the next word (`ola at hvl dot no`), since `at` alone is common in
      Norwegian (`veit at bilete.jpg …`). The text is first brought to one standard form (Unicode NFKC) and invisible
      format characters (a zero-width space, a soft hyphen) are taken out. An `@` that names no such place
      (`@ 14.30`, `ltijs@7.0.7`, `bilete@2x.png`, `@hvl. Takk`) is no address;
    - whose text holds digits, written in groups with up to three spaces, dots, hyphens or dashes between them, in a
      shape a number is written in (11 together, or the date's six as one group or three of two, then the five as one
      group, three and two, or two and three), whose first six can be a date of birth: a day 01–31 (41–71 for a
      D-number) and a month 01–12 (41–52 for an H-number, 81–92 for Skatteetaten's synthetic test numbers):
      `010190 12345`, `01.01.90 12345`, `010190 123 45`. Other shapes are version numbers (`Edg/131.0.2903.112`),
      which every report's browser description holds. This is stricter than the approved plan of 2026-12-02, which refused only
      numbers with valid control digits: the control-digit rule changes for numbers issued from 1 January 2032, and
      Skatteetaten's description of it could not be read from the build environment. The date rule refuses every
      number either rule allows, and a refused ticket only goes back to support to be cleaned.
  - The check prints only its verdict, «godteke» or «avvist», and the kinds it found, never the text, and it never
    names who set a label. It reads the text in linear time: the two rules the service's code is linted with against
    slow patterns (D-127) run on the check's files in its tests, and hostile text at the length limit is timed.
  - The routine: the step skill's section «When a step starts from a ticket», which CLAUDE.md §4 names. A small fix
    inside the fixed rules becomes a pull request named «Sak T-n», with no link to the private place, and the owner's
    merge is its approval. Anything that needs a decision or a dependency, or that touches security, privacy, sign-in
    or grades, waits for the owner's approved plan. The AI then posts a plain draft reply on the ticket for support
    to send; that comment changes the ticket, so the AI reads it again only after a person accepts it again. The AI
    never holds the person's address.
  - **Public rules:** the check's rules are public and tested here. This amends software-factory.md §5: security does
    not rest on them being secret, and a public check can be reviewed. Where the tickets live, who accepts them, the
    accounts and the scheduled runs' instructions stay private.
- **Rejected:** this repository's issues (public, and anyone could hand the AI a ticket); a check by the AI itself (it
  would read the data the check keeps from it); refusing only numbers with valid control digits (above); printing what
  was found, to help support find it (the output reaches the AI's run, so it would carry the data the check refuses);
  GitHub's record of each edit (GraphQL only, which this setup does not reach; the two-second rule and a new
  acceptance after any change do the same).
- **Consequences:** a name typed in a ticket's free text is something no check can recognise; support's review is
  the safeguard (DPIA residual R46). A refused ticket costs support one more look, also for a rare false alarm
  (`@kari. ho`). The scheduled ticket run starts once the owner has made the private place and named who may accept
  tickets.
- **Test:** `tools/ticket-check`'s tests: each kind refused, also hidden; numbers and `@`s that cannot be personal data
  pass; the real report text of D-156's builder passes with the facts the page gathers from four real browsers, in
  the portal and in Canvas, in three languages; the output never holds the text found or who set a label; tickets
  unaccepted, accepted by the wrong person or at no stated time, changed after acceptance, with comments missing,
  closed, security-labelled or too long are refused, and the text and HTML fields are read; the command refuses to
  run without the comments file; hostile text is checked within a time limit, and the slow-pattern rules find nothing
  in the check; the form and the chooser pass the issue-form rules, and the form asks for no name or address.
- **Reviews (2026-12-02):**
  - The code review found that comments could reach the AI unchecked (the comments file was optional), that a ticket
    edited after acceptance stayed accepted, and spellings the check missed (a dash between the number's parts,
    spaces around a dot, tabs or line breaks around `@`, `%40`). Each is fixed with a test that failed first.
  - The security review rated one point medium: an edit within the minute then allowed after acceptance passed. The
    minute became two seconds. It also noted that the events file keeps old titles (the routine now reads only the
    ticket and comments files) and that a ticket fetched as text or HTML was read as empty (all three fields are read
    now). Each fix has a test, shown to fail with the fix removed.
  - The second read found more spellings missed (the word `at`, `[.]`, zero-width characters, `010190 123 45`,
    `01.01.90 12345`) and false alarms (`@ 14.30`, `ltijs@7.0.7`, `@hvl. Takk`). It also found that the form's tick
    is not enforced in a private repository, that the routine's shortcut needed CLAUDE.md, and that the draft reply's
    place was unsettled. Each is fixed above, the code points with tests that failed first.
  - Its reading of the corrections found that joining dotted digits refused Edge's and Chrome-on-phone's browser
    descriptions, that the word `at` refused ordinary sentences, that `bilete@2x.png` was refused, that a ticket in
    all three forms counted its text three times toward the length limit, and two stale residual ranges. Each is
    fixed: the number shapes, the `at` rule and the place's first letter above, each text counted once, with tests
    that failed first (the real report now also from Edge, Chrome on iPhone and Edge on Android).

### D-187 · Step 68: a monthly health report (NFR-009)
- **Context:** the factory plan (software-factory.md §2) promised the owner and HVL a monthly page on the service's
  health. The weekly facts (D-185) list what needs a decision this week; nothing summed up a month.
- **Decision:** `npm run factory:monthly -- --month YYYY-MM` (`tools/factory`) writes one page in English, from
  fixed and tested code, with these sections:
  - **Fixes merged:** the pull requests merged into `main` that month, read from a list the run fetches from GitHub
    and passes in; a title in which the ticket check finds personal data is left out, its number kept;
  - **Tickets still open:** a number the run passes in from the private place (D-186), never a ticket's text;
  - **Accessibility:** the automated run's date and results (`docs/accessibility/automated-run.json`) and the dated
    manual result files in `docs/accessibility/results/` (`UD-031`);
  - **Dependencies:** for the server, the web app, and the tools and packages: how many direct dependencies have a
    newer release on npm, and how many months the one furthest behind has been behind (since the first newer
    release came out, or since the pin's own release when that was later). GitHub's build steps and the image stay
    with Dependabot's monthly pull requests;
  - **Privacy risks:** the DPIA residuals (`docs/privacy/DPIA-INPUT.md` §12) and those added that month;
  - **Waiting on HVL:** the open questions in `PROGRESS.md`, by who answers; resolved ones are struck through and
    left out;
  - **Security:** always the one line «see the private channel» (software-factory.md §3.2).

  The report runs in the AI's weekly run on the first Monday of each month, after the owner's go-ahead, and goes to
  the owner by e-mail with the weekly report. It runs in no workflow.
- **Rejected:** a monthly workflow (the list of merged pull requests and the tickets' count need the AI's run anyway);
  a separate scheduled task (two e-mails on the same morning); ages of GitHub's build steps and of the image (Dependabot
  already proposes their updates monthly).
- **Consequences:** npm is asked once a month for every direct dependency, eight at a time, for its full record (the
  only one with each release's time); a package that cannot be read is named as such, never dropped. A version that
  was unpublished keeps its time in that record and is not counted. The run's folder is in `.gitignore`.
- **Reviews (2026-12-02):** the code review found unpublished versions counted as releases, an empty
  `--open-tickets` read as 0, pull requests past the first page left out, and the run's folder not ignored; each is
  fixed, the first two with a test that failed first. The first real run found the workspace's own packages listed
  as «could not be read» and the open questions in twenty groups; both fixed with tests first. The full npm records
  took about six seconds for all pins here. The second read found the age counted from a newer major line released
  before the pin (`@types/node` «11 months» behind a pin three weeks old) and titles e-mailed unchecked; both fixed
  with tests that failed first. The security review found nothing in the monthly code.
- **Test:** `tools/factory`'s monthly tests: each section from fixture files with fixed dates, struck-through
  questions skipped, the fixed security line, no e-mail address in the report, sources passed in so the tests run
  offline.

### D-188 · Step 69: the weekly check proves the library pins and shows the score; one full gate for steps 69–73 (NFR-009; amends D-185)
- **Context:** on 2026-12-02 the owner asked for a review of everything built in steps 40–68 (2026-11-28 to
  2026-12-02). Five independent read-only reviewers each read one area (the server, the web app, the H5P theme, the
  tools and workflows, the Nynorsk and Bokmål texts), and the privacy and operations papers were read against the
  code. Nothing serious was found; six medium points and about 25 small ones were, and steps 69–75 repair them
  (D-188 to D-194). For the weekly check the review found:
  - `ci.yml` and `docker.yml` say their Monday run shows «a pinned commit gone» within a week, but both restore the
    cached checkouts of the 120 H5P library pins, and the fetch then only proves the cached copy; a tag deleted or
    moved upstream stays unseen until a cold build. The weekly facts compared releases with the pins, not the pins
    with what upstream still holds;
  - the facts' «fine» line for `main`'s rules cannot see who may bypass them;
  - an operations-calendar date that cannot be read was to «Watch», while an exception's unreadable date was a
    decision and the README said both were;
  - Scorecard's result was kept only as a run file, which a cloud session cannot download.
- **Decision:**
  - **The pins are proven every week.** The weekly facts ask each library repository for its tags with the commit
    each points at. A pinned tag that is gone, or that points at another commit than the manifest's, is a decision
    («Needs a decision»), since the next cold build would fail. H5P Core's tag is proven the same way, against the
    commit beside it in the fetch script. The three libraries and the editor pinned by commit alone are asked for
    through GitHub's API (`/repos/<owner>/<repo>/commits/<commit>`); a commit GitHub no longer has is a decision. A
    pin whose source could not be read is to watch («could not be proven»), so silence never reads as proof. The workflows' comments now say what
    the Monday runs show (a digest, a download or a registry package gone) and that the facts prove the library pins.
  - **An unreadable calendar date is a decision**, as an exception's is: the run fails until the row is corrected,
    so a certificate's date written `15.12.2026` cannot pass unseen. This amends D-185, which put it to watch.
  - **The rules line says what it cannot see:** «who may bypass these rules is not read»; the owner checks that in
    the repository's settings.
  - **The score is printed.** After Scorecard runs, a step prints the overall score and each check's score from
    `scorecard.json` to the log and the run's summary, and one notice that GitHub's API returns with the run's
    annotations, with tested code (`tools/factory/scorecardSummary.mjs`) and Node alone. Only check names and
    numbers are printed, never text from the result. The file stays a run file; nothing is published.
  - **Deviation from D-160:** steps 69 to 73 share one pull request and one full gate, by the owner's decision of
    2026-12-02 (the approved plan), as steps 63 and 64 did (D-181): step 69 changes a workflow, and the server and
    theme repairs touch archiving, the jobs and the result sender.
- **Rejected:** a cold fetch of every library each Monday in the five gate parts and the image build (about 2 GB
  six times, for what one `git ls-remote` per repository shows); leaving the calendar's unreadable date to watch
  (a typing error could hide an expiry in a green run).
- **Consequences:** about 100 `git ls-remote` answers are compared each Monday (the same calls as before, read
  further) and four API calls are added. A tag upstream re-points turns the weekly run red. On 2026-12-02 all 118
  pinned tags were still upstream as pinned (`npm run factory:weekly` in the build container); the four commit
  lookups could not be made there (the container reaches GitHub's API for this repository only) and first run on
  GitHub. The weekly tests now read a copy of the files with a fixed calendar, since on their quiet day
  (2000-01-01) the real row «yearly 08-01, done 2026» names a year still to come and is a decision.
- **After the code review (2026-12-02):** H5P Core's tag was left out of the proof, and the line still said «all»,
  when the commit beside it in the fetch script could not be read; such a pin now counts as not read.
- **Test:** `tools/factory`'s tests: a pinned tag gone, a tag moved, a commit gone, an annotated tag read by the
  commit it points at, an unreadable calendar date as a decision, the rules line's words, the score's summary from a
  sample result and from a broken file; the workflow test: the print step exists, reads only, and runs after the
  score.

### D-189 · Step 70: server repairs after the review (PROD-016, DATA-007; amends D-157 and D-181)
- **Context:** the review of steps 40–68 (D-188) found in the server:
  - the archive question's count of Canvas courses reads `LtiPlacement`, which a launch writes, not Deep Linking: an
    activity placed in a course but never opened there counts as none, and the person was then told nothing about
    Canvas;
  - a restore took the activity's write lock before it checked who asked, so any portal author could hold or queue
    on the lock of an activity they have no part in;
  - a failed removal of an archived activity left no reason in the log, only a count, and an audit row that failed
    after a removal left no trace;
  - the audit-row deletion skipped its first hourly tick after every start: its first run, five minutes in, took
    the hour's lease, so the work ran after five minutes, next after two hours, and hourly from there. The removal
    of archived activities had no early first run;
  - no test ran the removal job as the server wires it (the storage's delete under the Redis lock).
- **Decision:**
  - **The question always names Canvas.** The count is of courses where the activity has been opened from Canvas,
    so it is given as «at least»: «in use in at least N courses in Canvas». With no such course the question still
    says that students see «not available» if the activity is placed in Canvas. `PROD-016` is amended. Counting
    unopened placements would need a record written at Deep Linking and a schema change; it waits until the general
    warning proves too weak.
  - **A restore is refused before the lock.** It reads the activity first and refuses unless the person is its
    owner or an admin (a co-author is told only the owner may, anyone else that it is unavailable), as archive and
    delete do; under the lock it reads and decides again.
  - **A failed removal says why.** The job logs each failure with the activity's ID and the error, at error level;
    a removal whose audit row could not be written is logged as removed without its row, and counts as removed.
  - **The jobs' first run** belongs to `LeasedIntervalJob`: a job may name a first run (`firstRunMs`), whose lease
    lasts only until the node's next regular tick, so that tick runs. Audit retention keeps its five minutes; the
    removal of archived activities gets ten.
  - **A test runs the real removal job** with the server's own wiring: files first, then the row, under the lock.
- **Consequences:** D-157's «about an hour» is true again. The archive question is a sentence longer when nothing
  is known about Canvas.
- **Test:** integration tests of a restore by a stranger or a co-author that never touches the lock and of the
  second read under it, of the removal job's error line, of a removal without its audit row, and of the job with the
  server's own wiring; unit tests of the first run and its lease, with a Redis that keeps a lease until its time is
  up; the question's words are tested in the web app (D-190).

### D-190 · Step 71: web app repairs after the review (PROD-016, PROD-017, AUTH-003, UD-006)
- **Context:** the review of steps 40–68 (D-188) found in the web app:
  - the archive question opened only after the Canvas count answered, with nothing shown meanwhile; a second press
    on another activity then replaced the open question, and «Arkiver» archived the second activity;
  - on `/admin`, an archive, a restore, a hand-over and the last page's paging removed the button that held the
    keyboard focus, which fell to the top of the page (WCAG 2.4.3);
  - a refusal on `/admin` showed above a 50-row table, out of view; the «someone else signed in» notice lay behind
    an open dialog; a closed hand-over dialog showed a late refusal the next time it opened; a second press on «Hent
    fram att» could send the restore twice, and a failed list of archived activities showed nothing;
  - the help page named «Ny aktivitet», which has been «Lag ny aktivitet» since step 65.
- **Decision:**
  - **The archive question opens at once** for the activity that was pressed, with a line that Canvas is being
    checked; the count fills in when it answers, and only if the question still asks about that activity. While a
    question is open no other can be asked (it is a modal dialog).
  - **Focus stays with the work.** After an action on `/admin` the focus goes to that row's first button when the
    row is still listed, and to the table's caption when it is not or when a paging button has gone; a refusal
    takes the focus to its message, which is also scrolled into view.
  - **The session notice shows inside an open dialog too**, and is announced there.
  - **The hand-over dialog** shows that it is working, forgets a refusal when it closes, and drops a refusal that
    arrives after it closed. A hand-over that was sent cannot be recalled by closing the dialog: when it succeeds
    after the close, the page still says so and shows the fresh list.
  - **A restore is sent once:** the guard is lifted when that restore fails, or when a list arrives that no longer
    offers it; a list fetched for another reason frees nothing. A failed list of archived activities says so.
  - The help text names the start page's button by its own text in nn, nb and en («Lag ny aktivitet», «Create an
    activity»).
  - `AdminWorkspace` was at the file-size limit: the search, the pages, the focus rule and the restore guard are
    files of their own (`AdminSearch`, `AdminPager`, `useFocusAfterAction`, `restoreGuard`).
- **Consequences:** every dialog now holds an alert region that is empty until the session notice is raised, so a
  test that looked for «the» alert in a dialog names the one it means. A refusal on `/admin` is an alert and takes
  the focus, so some screen readers say it twice. A notice raised before a dialog opened stays on the page, where
  it was shown and read out; the dialog's own copy shows one raised while the dialog is open, which is when a
  request sent from the dialog is refused.
- **After the code review (2026-12-02):** a hand-over answered after its dialog was closed closed whichever dialog
  was open by then; it now closes only its own. The «working» line stayed after a success and was missing when the
  dialog was opened again for an activity whose hand-over was still on its way; it now follows the hand-overs that
  are on their way, and a refusal shows only while the dialog is open for the activity it is about.
- **After the second read (2026-12-02):** when the list could not be fetched after an action on `/admin`, the focus
  still fell to the top of the page: the line that says so now lies in the focus region and takes the focus.
- **Test:** 20 component tests that failed first (two presses with a slow count, a late count, the words in three
  languages; focus after an archive, a restore, a hand-over that empties the row and the last page, and on a
  refusal; the dialog's «working» line and a late refusal; a restore with another list arriving, on both pages; a
  failed archived list; the notice inside a dialog; the help text); in Chromium, the focus after a restore on
  `/admin` (`axeArchiveAdmin.a11y.test.ts`) and the count in the archive question from Canvas
  (`archiveInCanvas.e2e.test.ts`); screenshots.

### D-191 · Step 72: H5P theme repairs after the review (UD-013, UD-005, LTI-010; amends D-165 and D-183)
- **Context:** the review of steps 40–68 (D-188) found in the theme:
  - in an editor field with two inputs and one message box (H5PEditor.Duration's «From – To» on every Interactive
    Video interaction, Core's `dimensions` and `coordinates`), D-165 marked the first input invalid and tied the
    message to it, whichever input was wrong;
  - JoubelUI's icon-only buttons («Vis svar», «Prøv igjen» beside the score bar on a phone) became 36 × 48 px
    capsules: D-183's minimum height reached them, their width did not;
  - after failed sends, a hide flush that succeeded left the result sender's pause running, so new results waited
    up to a minute;
  - `editorErrors.js` made its status region in every player document too;
  - the theme's README listed five of the eight scripts, and a comment said the warmer look changes sizes and
    corners only.
- **Decision:**
  - **A field with several inputs:** each of its inputs points at the message (`aria-describedby`), and none is
    marked invalid, since H5P does not say which input its message is about; the message itself starts with ✗ and
    «Feil:» (D-158). A field with one input is as D-165 made it.
  - **Icon-only buttons are 48 px circles**: the minimum height's width, no padding, a full radius.
  - **An answer that settles a batch ends the backoff after failures.** A pause the server itself asked for (429
    with `Retry-After`) runs out: the code review found that the first version ended that pause too, on any answer
    that was not a retry.
  - **The status region is made only in an editor document.**
  - The README lists every script, a test holds its list to the server's, and the comment says what the rules set.
- **Consequences:** Blanks 1.14 and MultiChoice 1.16 still use JoubelUI's buttons, so the icon-only shape is what
  their learners meet beside the score bar on a phone; the types that use H5P's newer buttons never shorten them.
- **Test:** unit tests with a two-input field (H5P's own `aria-invalid` on one input kept), the sender after three
  failures and a hide flush the server takes, a player document without the region, the README's script list; a
  rule test and a measurement in Chromium of the icon-only button (36 × 48 px before, 48 × 48 px after); a server
  pause that a refused flush does not end; the editor's browser tests and the whole accessibility suite.

### D-192 · Step 73: tools repairs after the review (NFR-010, NFR-008, NFR-009; amends D-184 and D-186)
- **Context:** the review of steps 40–68 (D-188) found in the tools:
  - the ticket check's rule that a place starts with a letter, added the same day to let `bilete@2x.png` and
    `ltijs@7.0.7` pass, also let through real addresses whose domain starts with a digit (`ola@3t.no`,
    `per.hansen@4service.no`); numbers written `010190/12345` or `0101 90 12345` passed too;
  - `npm run preview:web -- --built` never started: Next.js sets `NODE_ENV=production` when it loads a build, and
    the preview's own guard then refused; the failure exited 0;
  - the preview's dev container named its image by tag; CODEOWNERS left out the workspaces' test settings, which
    decide what «Session gate» runs.
- **Decision:**
  - **A place may start with a digit.** What makes a place is its last part, two or more letters. The one
    exception is the image naming `@2x.png` or `@1.5x.png` (a scale, `x`, a dot and an image extension), which is
    no address. A version (`ltijs@7.0.7`) has no such last part and passes as before, also when a sentence in small
    letters follows it (`ltijs@7.0.7. den kom`): a dot with a space beside it counts only after a part that holds a
    letter. The code review found that the first version refused such a sentence; a place of digits alone written
    with a spaced dot (`@123 . no`) is the miss accepted for it.
  - **A slash also separates a number's parts**, and the date may be written as four digits and two
    (`0101 90 12345`).
  - **The preview's guard reads how it was started:** `NODE_ENV=production` at launch refuses, as before; the value
    Next.js sets for a build does not. A start that fails exits 1.
  - The preview's image is named by digest, and the workflow check reads the dev containers too.
  - CODEOWNERS names each workspace's test settings, and the test that keeps it covers them.
- **Test:** `tools/ticket-check`'s tests (the addresses and numbers above, and the false alarms that must still
  pass); a test that starts the built preview as the command does; the dependency check's test of a dev container by
  tag; the CODEOWNERS test.
- **After the second read (2026-12-02):**
  - **The Docker smoke script's verdict (NFR-007).** `deploy/smoke/dockerSmoke.sh` printed «✓ docker smoke passed»
    when a TERM stopped it, since its clean-up then read a status of 0; it was seen when the first full gate of
    these steps was stopped. The script's exit status was still the signal's: the printed verdict, which a person
    reading the log goes by, was what was wrong. A TERM now exits 143, an INT 130 and a hang-up 129, so an
    interrupted run says «failed», and a signal during the clean-up neither ends it nor loses the verdict. Tested
    by probes that run the script's own trap lines (a signal before a command, during one, and during the
    clean-up), and by stopping a real run by hand («✗ docker smoke failed», status 143).
  - **A dev container starts from its pinned image only.** `build`, `dockerFile` and `dockerComposeFile` are
    refused, with or without an image: the file they name would decide what the container starts from, and no
    digest holds it. A `//` comment ends at any line end (a carriage return, U+2028 and U+2029 as well as a line
    feed), so an `image` after one cannot hide from the check.
  - **One more number shape:** the date with its year in full and then the five digits (`01.01.1990 12345`).
  - **What the ticket check still misses, and over-refuses, is written down** in `tools/ticket-check/README.md`: an
    address written in a way it does not know, a number broken by words, a comma or a line break; and it refuses
    some ordinary text (a date followed by five digits, a bank account number). A refused ticket goes back to
    support; a missed one is what the accepter's reading is for (D-186).

### D-193 · Step 74: corrections to the H5P texts after the review (H5P-008; amends D-111 and D-168 to D-170)
- **Context:** the review of steps 40–68 (D-188) read every Nynorsk and Bokmål text in `content/h5p-tekstar`
  (3,483 texts). It found no fault in placeholders or markup, and:
  - eight texts that say something else than the button or setting does: «Gjennomsikt» for Course Presentation's
    opacity (the opposite); «Sant» and «Usant» where True/False's own buttons say «Rett» and «Feil»; «Sjekk»,
    «Ganger» and «Gonger» for Image Hotspots' check-mark and cross icons; the years 1503–1517 beside Edvard Munch
    in the Bokmål licence form; «Tidsbruk så langt» and «Total tidsbruk» for a video's current time and length;
    «Prøv igjen» for Interactive Book's restart; «Neste lysbilete» in a list whose two other choices say «side»;
    and a plural for the colour of one hotspot;
  - five places where H5P's own Norwegian is wrong or half English and the files had no entry: Branching
    Scenario's Back button («Gå vidare»), Interactive Video's end-card line («… minutt and … sekund»), Blanks'
    confirm label in Bokmål («Ferdig (bekreft?)»), Documentation Tool's previous-step label, and a Bokmål form
    in Goals Assessment Page's Nynorsk («valgt»);
  - three slips in the Nynorsk file (two Bokmål forms and one misspelling);
  - about fifteen things that have two words in the files (a slide is «side», «lysbilete» and «skjermbilete»;
    «Riktig», «Rett» and «korrekt»; «Erstatt» and «Byt ut»).
- **Decision:**
  - The eight are corrected and the five entries added, in the language files they belong to, and the Nynorsk
    slips are corrected. H5P's own Bokmål has four of the same faults (the two video times, Interactive Book's
    restart, and «Kilden er kryptert.» for an encrypted video); the Bokmål file gets the same four entries.
    Documentation Tool's two step labels are written alike («Førre steg i dokumentasjonen», «Neste steg i
    dokumentasjonen»).
  - **The editor names a field by the word the learner now meets.** In Bokmål H5P's own names of four of those
    fields still said «Prøv igjen» and «tidsbruk»; the Bokmål file gets four entries for them («Navn på «Start
    på nytt»-knappen», «Tekst foran tidspunktet i videoen»). The Nynorsk file had entries for Interactive Book's
    two; its two for the video's times («Namn på tida no», «Namn på samla tid») are rewritten to match («Tekst
    framfor tidspunktet i videoen», «Tekst framfor lengda på videoen»). The three fields beside them, the words
    for hours, minutes and seconds when a time is read out, were named «Tidsbruk oppgitt i timar …» by H5P in
    both languages; both files get an entry for each («Ordet for timar når ei tid blir lesen opp»).
  - **One added entry does not reach a learner.** Interactive Video's end screen reads another key than its field
    for a scored row, so that row stays English whatever the field holds (registered in
    `apps/server/a11y/support/upstreamRegister.ts`). The entry corrects what the editor shows in the field and what
    a new activity stores.
  - **No word is chosen for the fifteen.** They are listed in open question Q38 for ALU and HVL's language
    advisers, who read the drafts anyway (Q2, Q17); the files stay `status: draft`.
- **Rejected:** choosing the words here. A consistent choice that the advisers then change is two rounds of edits
  in several hundred texts, and an inconsistent draft shows them where a choice is needed.
- **Consequences:** an activity saved before this keeps its texts, since H5P stores a text with the activity; the
  editor's own words and new activities get the corrected ones.
- **Test:** a test names each corrected and added entry with its text (52 rows), and failed on the files as they
  were; `npm run content:check` and the texts' coverage tests.
- **Found by GitHub's run of the pull request (2026-12-02):** the upstream pin of the book's restart in the
  `uv-module` pattern (`uvModuleBookRetry.browser.int.test.ts`; D-115, Q20) pressed the button by its old
  Nynorsk name, «Prøv igjen», and waited for it in vain: a pattern created now stores «Start på nytt». The test
  presses the new name; what it pins is unchanged (the reset throws, and nothing is reset). The targeted check
  had run no browser test: it runs the tests «related» to each changed file, and a text file has none. For
  the correction every browser, end-to-end and accessibility test was searched for each text this step
  changed; no other test names one. D-115 keeps the name the button had when it was written, and the Q20
  row says both.

### D-194 · Step 75: the papers' figures are corrected, and a test holds every pointer to a file and line (NFR-004)
- **Context:** the review of steps 40–68 (D-188) read the assurance, privacy and operations papers against the
  code. Their statements held, and:
  - figures were behind: «R1 to R44» in three papers (the DPIA input lists R1 to R46); 601 accessibility tests
    (682 now) and «13 rules» (12 rules and 11 hints) in the accessibility comparison, which also stopped at step
    59; 690 texts in the Nynorsk comparison (747 now);
  - **many pointers of the form `file:line` pointed at other text than their sentence means**, because lines had
    been added above them. Nothing tested them; 9H-4 (D-146) re-pointed them by hand once.
- **Decision:**
  - The figures are corrected, and the accessibility comparison is brought up to today.
  - **Every pointer was read against its sentence.** A first pass looked up, in the paper's history, the text each
    pointer was written for, and moved 140 pointers. An independent second read then found that this pass had put
    some on the wrong lines (a pointer string that the history holds several times misled it) and that the check
    did not see about 65 pointers at all: those written without backticks, by a file's name alone (`ci.yml:28`)
    or without an extension (`deploy/Dockerfile:22`). So eight independent read-only passes read all 471 pointers
    against the sentence each stands in: 106 were wrong, 74 on other lines than the sentence means and 32 cutting
    it short by a line or two. Each is corrected. About 60 further places named lines in words («`PROGRESS.md`,
    lines 492–493»), about 40 of them stale; they are written as pointers now. A further independent read of the
    corrections found each of the 174 changed pointers on the lines its sentence means, and a third read, of the
    tool alone, led to the last of the rules below.
  - Where the pointed-at code had changed what a sentence says, the sentence is corrected too: a launch's token
    in an address (two H5P addresses and the pages a launch lands on, D-130), and when GitHub's checks run (also
    weekly and by hand, D-185) and that its daily run has run.
  - **A record and a test keep them true.** `tools/doc-lint/pointerRecord.json` holds, for every pointer in the
    living papers, the text it points at: the line, and for a range its first and its last line, each with its
    indentation; and how many times the paper names those lines, when more than once. A test fails when the
    pointed-at lines no longer hold that text, and says where the text is now.
  - **What is held:** a pointer in a paper directly in `docs/assurance`, `docs/ops`, `docs/privacy`,
    `docs/handoff`, `docs/testing` or `docs/accessibility`, written as a path, a colon and lines, with or without
    backticks; every number after a comma is a line. The path is from the repository root, or under
    `apps/server`, `apps/server/src`, `apps/web` or `apps/web/src`, or, when it is under none of those, a file's
    name that only one file has. The files are the ones git tracks or would track, so a path means the same file
    on every machine, and none outside the repository. A path written as a package's file (`node_modules/…`,
    `LUMI/…`, `CORE/…`) is not held.
  - **What else fails the test,** so that a pointer cannot slip out of it:
    - a path that ends like a file and names none (mistyped, or its file renamed or removed);
    - a path that fits two files;
    - a pointer that starts on an empty line, whose lines the file does not have, or whose text is in several
      places of its file (it could not be followed, and would pass on another place with the same text);
    - lines the paper names more or fewer times than the record holds (one of the mentions was never read);
    - the word «line» or «lines» with a number, and lines that follow a pointer after «and», a line break or a
      long dash.
  - `npm run pointers:fix` moves a pointer only when its text is in exactly one place of the file. It leaves
    lines whose number of mentions differs from the record, and never moves a pointer onto lines that a pointer
    it leaves behind is recorded on with another text. A text that is gone is a reader's to place:
    `npm run pointers:list` shows the text at each pointer, and `npm run pointers:record` records it after it
    has been read. **The order is held by the commands:** `pointers:record` refuses while the text of any
    pointer has moved, since it would record that pointer where it stands; and it keeps the entry of a pointer
    it cannot judge, so its text can still be followed.
  - The dated logs' own pointers (`PROGRESS.md`, `docs/DECISIONS.md`) are not held: an entry says what was true on
    its day. A held paper's pointer into a log is held.
- **Rejected:**
  - Pointers without line numbers: an evaluator loses the place, which is what the papers are for.
  - A hash for each line: the record's diff then says nothing a reviewer can read.
  - Guessing where a repeated text went from the pointers around it. It was built first, and the second read
    showed it choosing the wrong one of two lines. A pointer's text must be in one place instead.
  - Keeping the record's entry of a file that is gone until the paper is corrected. It was built second, and the
    read of the corrections showed three ways to get stuck on it. The paper's own path, naming no file, is the
    problem instead, and needs no record.
  - Recording every line of a range: the record would hold whole functions. The first and last line find lines
    added to or taken from a range; a change between them that keeps both is not found.
  - Comparing lines without their indentation. It was built first, to let re-indented code pass; the third read
    showed a function's pointer passing after a line was added inside it, because the closing line of the block
    inside it had the same text.
  - Telling a count («its lines 30 days») from a place («line 28 sets the limit») by the words around it, and a
    line from a count after a comma («12, 3 tests»). Both were built, and both let real line references through
    unheld. Every «line N» fails instead, and every number after a comma is taken for a line, which shows as a
    pointer nobody has read.
- **Consequences:** a change that moves a pointed-at line fails the tools tests until `npm run pointers:fix` is
  run; the record's diff shows a reviewer what each pointer points at. Recording without reading would defeat the
  test, so the command prints what it records, and the README says when to use which. **The test holds a pointer
  to the text it was read against; it cannot tell whether that reading was right.** Not found: a path with none
  of the known file endings that names no file; lines named without the word «line»; a change inside a range
  that keeps its first and last line; a pointer at a line of a paper that itself holds a pointer, when that one
  is re-pointed (it has to be read again).
- **Test:** the test itself, shown to fail on the papers as they were and when a pointed-at line is moved; 38 unit
  tests of finding, fixing and recording on temporary repositories, one of them a git checkout. Each rule and each
  repair made after the reviews has a test that fails with it removed (54 mutation checks).

### D-195 · Step 76: an author's package comes in when its libraries have our major and minor version (SEC-003; answers Q9)
- **Context:** the owner asked (2026-12-02) for an easy way for teachers to bring in activities they have already
  made on H5P.com; import only, no export. Two real files from H5P.com were tried here (they stay out of the
  repository). Both were refused, for one reason: the package's copies of some libraries had another patch
  version than the installed ones (5 of 11 libraries in the first file, 27 of 54 in the second, some newer and
  some older). H5P.com updates its libraries all the time, so a file from there almost never matches every
  patch, and Q9 had asked whether an older patch may be accepted.
  - **What `SEC-003` protects never depended on that refusal.** For anyone without the right to install
    libraries, Lumi does not unpack a package's library folders at all (`PackageImporter.processPackage` extracts
    with `includeLibraries: installLibraries`), and no install runs. The refusal was there for its message.
  - Two other things showed when the import was read again. A piece inside the content that is not installed
    reached the author as Lumi's 404 «not found», because the walk over the content asks for its semantics. And a
    package whose `h5p.json` writes its version numbers as text (`"1"`, which H5P's PHP platforms write and Lumi's
    schema allows), or does not list its main library among its dependencies, skipped the check that the content
    can be read (`packageContentCheck.ts`), since the manifest reader took whole numbers only.
  - **A fault older than this step showed when the files were tried in the browser.** H5P's editor does not build
    its form from the upload's answer. It sends the uploaded content back to be fitted (`ajax?action=filter`, as
    multipart form data with the one field `libraryParameters`) and opens its form from that second answer
    (UPSTREAM: `h5peditor-selector-hub.js`, `filterParameters`). Our route read only urlencoded bodies for that
    request and answered 400. The editor then showed its «uploaded» notice, never opened the form, and «Lagre» did
    nothing: a package uploaded in the browser never became an activity, on `main` too. The tests of import called
    the routes directly and passed. The comments in the code took `filter` for the request of a paste, which sends
    nothing to the server.
- **Decision:**
  - **The rule.** A package from someone who may not install libraries is imported when its main library, every
    library its `h5p.json` lists (preloaded, editor and dynamic dependencies), every library folder it brings
    along, and every piece its content holds in a field of its type, is installed in the same major and minor
    version. The patch version may differ, in either direction. H5P binds content to a library by name, major and minor version (the
    `library` values, the dependencies of `h5p.json`, the folder names), and by H5P's convention a patch release
    repairs faults and keeps the content format.
  - **Only the content comes in, as before.** Lumi unpacks `content/` and `h5p.json`; the installed code is what
    runs; nothing in the library store changes. The content is fitted to the installed version as every imported
    content is (D-124): a key or value the installed semantics do not describe is removed before the editor's
    form gets it, and the save holds every rule again.
  - **Still refused,** each with a message that names what is wrong: a main library that is not one of the ten
    (403); a library folder, or a piece in the content, whose major and minor version is not installed (403
    `hvl:package-libraries-not-installed`; for a piece this replaces the 404); a file type outside the list, SVG
    among them (`SEC-001`); and all the limits of `SEC-005`. The refusal names each library once, by name, major
    and minor version, and ten at most; a name is cut at 80 characters and shows `?` for a character no library
    name holds. A library whose name or version Lumi cannot write is «not installed», and Lumi is not asked about
    it: its name writer throws for one (UPSTREAM: `LibraryName.toUberName`), which reached the author as a server
    fault. The pieces are found by the walk that already checks that the content can
    be read (`packageContentCheck.ts`). A `library` value under a key no type describes is not looked at there:
    the cleaning for the editor's form leaves it out, as before. **A piece whose `library` value is set and is
    not text that reads as a name with a version** (`H5P.Name 1.2`) is refused by the same walk with 400
    `hvl:invalid-params`, which names its place and not the value. Lumi's importer refuses most such pieces too,
    but quotes the value in its message; a list of one name it reads as that name, and no walk of ours goes into
    such a piece, so it would have come in unread. Nothing else refused either in content the editor sends back.
    Both checks end once eleven libraries are missing, one more than a refusal names: a file can list thousands,
    and the storage keeps every answer for a while. Every missing name counts towards the eleven, also names
    that read the same once they are cut for the message; those are named once.
  - **The manifest is read as H5P writes it.** A version number is a whole number from 0 to 99999, as a number or
    as H5P's text form of one (one to five digits), the two forms Lumi's schema takes. Text with a leading zero
    is no version: Lumi looks a text version up as it is written, so `"01"` would name a folder that does not
    exist. A package whose `h5p.json` lists a library with a name or a version that cannot be read, or does not
    list its main library among its `preloadedDependencies`, is refused as «not an H5P package» (400), for
    everyone (`packageManifest.ts`, `packageMainLibrary.ts`): what the server reads is what Lumi goes by. So no accepted package skips the
    readable-content check or the cleaning. `h5p.json` and `content/content.json` must each hold a JSON object,
    and each of the three dependency lists must be a list when it is there; anything else is «not an H5P
    package» too. Lumi reads both files again as they are and joins the three lists as they are. One value is
    let through: `editorDependencies: null`, which Lumi reads as none (its schema does not describe that list),
    and so does the reader.
    **Faults this ends:** a package without its main library among the dependencies ended in a server error (a
    TypeError in Lumi's importer, 500), and so did a dependency list that holds something other than objects, an
    `editorDependencies` that is an object, a number or `true`, and a `content.json` that holds `null`. A
    `content.json` that holds a list skipped the readable-content check and the cleaning. No fault before, and
    refused by the reader now with the same message: a `preloadedDependencies` or `dynamicDependencies` that is
    no list (Lumi's schema refuses it, 400, with a message of its own), and an `h5p.json` that is no object (it
    names no main library, which was refused already).
  - **A dependency of `h5p.json` that states a patch version** (no H5P exporter writes one) is read like any
    other. Lumi's own check of what a package's content needs compares the patch when one is stated
    (`InstalledLibrary.compareVersions`) and answered with a message of its own that names nothing; it is made to
    compare by major and minor version (`compareRequiredLibrariesByMinor`, set on the editor's library manager,
    which only the package importer asks this of).
  - **A piece HVL does not offer** (D-006, D-123) inside an imported activity: unchanged (D-124). The activity
    opens so the author can take the piece out, and the save refuses it.
  - `hvl:package-library-version-mismatch` and its text are removed, and the «not installed» text says that
    nothing was imported and what to do (nn, nb, en). The upload tab's heading says which files work, and the
    notice after an upload asks the author to look the activity over before saving (the editor's Nynorsk and Bokmål
    texts in `content/h5p-tekstar`; in English the editor keeps H5P's own, D-166).
  - **The editor's request after an upload is answered, by our own code.** `action=filter` is read as the form
    data H5P's editor sends: exactly one text field, `libraryParameters`, of at most 20 MB, the limit of the
    urlencoded form, which is still read. A file, a second part, another field name or a cut-off body is 400, and
    nothing is written to disk (`http/multipartTextField.ts`). The parser reads a body to its end whatever it
    skips, so the whole body is capped at the field's limit and 16 KB for its envelope: a longer stated length is
    413 before anything is read, a body without a stated length is read no further than the cap, and the 413
    closes the connection. The field must be JSON `{ library, params, metadata }` with a text and two objects, or
    the answer is 400. Authors and administrators only, as for every editor request.
  - **The answer is the upload's own.** The content gets the checks of an upload's content
    (`fitUploadedContent`): its type is one of the ten (403 `hvl:content-type-not-allowed`), the
    nesting depth, the limits for one activity (D-126), that it can be read as the installed semantics describe,
    and that every piece in it is installed, with the same refusal by name. The checks of an upload's files have
    nothing to read here: the request carries no file. Then it gets the cleaning every other
    read for the editor's form gets (`EditorFormParams.clean`, D-124), so the answer equals what the upload
    answered. **Lumi's own answer is not used.** It reads the content unchecked (a list that is an object ends in
    a TypeError, a server fault), keeps a setting the installed type does not describe, hands a short text back
    with plain quotation marks, which the form then cuts at the first one, and silently deletes a piece its field
    does not offer. That last one is the opposite of the next point: a piece HVL does not offer would be gone
    before the author saw it, and the save would pass.
  - An administrator's import is unchanged: the build-secret scan, the audit row, then Lumi's install.
  - **Steps 76 and 77 share one pull request and one full gate,** with the documents-only step 79. D-160's working
    rule keeps a full-gate step in a pull request of its own; the owner approved the sharing with the plan
    (2026-12-03), since both steps are about what a teacher brings from H5P.com.
- **Rejected:**
  - Keeping the exact patch version: no real file passes, and it protects nothing.
  - Accepting only an older patch (Q9 as it was asked): H5P.com runs ahead of our pinned set, so a newer patch is
    as common, and no code comes in either way.
  - Accepting another minor version and upgrading the content: H5P's upgrade scripts run in the editor's browser
    and only upwards; it would be a design of its own.
  - Installing a package's libraries for authors: `SEC-003`, and only `admin` holds `GeneralPermission.*`.
  - Leaving Lumi's patch comparison for a dependency that states one (the first version of this step): the rule
    would be one thing for a library folder and another for a line of `h5p.json`, and the refusal named nothing.
  - Lumi's own answer to the editor's request, cleaned afterwards (the first version of this step): see «The
    answer is the upload's own».
  - Refusing a package that brings changed library code under an installed version, as the old rule in effect
    did: the server would have to compare code it otherwise never unpacks, to refuse something that cannot run.
  - Changing H5P's editor so that it builds its form from the upload's answer: its code is the pinned upstream
    copy (D-022), and the request it sends is small to read safely.
  - Reading the form data with the upload reader (`multipartUpload.ts`): that one is for a file with a few small
    fields and writes to disk; this request is one large field and no file.
  - Handing Lumi's answer to the form as it comes: the form would get settings the save refuses and texts cut at
    a quotation mark.
  - Reading the whole body and refusing afterwards: a request of any size would be read to its end first.
- **Consequences:** a teacher's file from H5P.com comes in when its types have our major and minor versions. When
  H5P.com has moved a type to a higher minor version than ours, the file is refused with a message that names
  the type, and the answer is a controlled update of the content types (`H5P-011`). Content made with a newer
  patch can lose a setting the installed version does not know; the author is asked to look the activity over,
  and is not told how many values were left out. Library code in a package is passed over without a message.
  An uploaded file now opens in the editor's form, which it never did before, and a browser test walks the whole
  way from the file to the saved draft. **Not covered:** a piece that names an installed library without a form
  of its own (one that holds only code or styles, as FontAwesome does) is answered with Lumi's 404 «library file
  missing», on the upload and on the editor's request alike, and not with a refusal of ours; no H5P editor
  writes such a piece.
- **Reviews (2026-12-03):** the code review and the independent second read found, and this step repaired: a
  server fault for content of the wrong shape sent to `action=filter`, and Lumi's «not found» for a piece that is
  not installed there; a piece HVL does not offer deleted on the way into the form; a server fault for a library
  name Lumi cannot write, and a 5,000-character name repeated whole in the refusal; a text version with a leading
  zero; a library that only `h5p.json` lists, and one with a stated patch version, refused by Lumi's unnamed
  message; and a request body read to its end whatever its size. Each repair has a test that fails without it
  (`PROGRESS.md`). **The re-read of the corrections** found, and this step repaired: a piece whose `library`
  value cannot be read passed the editor's request, where the documents said an upload's refusals held; a
  dependency list that is no list, and a `content.json` that holds `null`, still ended in a server fault; the
  editor's request did not ask whether the type is one of the ten; the check of the listed libraries had no
  early end; and five sentences in the code and here said more than the code did. **A last read of those
  corrections** found, and this step repaired: a piece whose `library` value is a list of one name passed the
  new check and would have been walked by no one; `editorDependencies: null`, which Lumi reads as none, was newly
  refused; and two sentences here said more than was so, about a dependency list that is no list and about an
  `h5p.json` that is no object (see «Faults this ends»).
- **Test:** `[SEC-003]` in `test/h5p/HvlH5PEditor.upload.test.ts`, `test/h5p/HvlH5PEditor.uploadNames.test.ts`,
  `test/h5p/libraries/packageManifest.test.ts`, `test/h5p/libraries/packageLibraryCheck.test.ts` (on the
  server's own library storage) and `test/http/packageImport.int.test.ts`: a package whose libraries have a newer
  and an older patch comes in, also when `h5p.json` states a patch; the library store holds the same files
  afterwards, also when the package's code differs; another minor version, a library only `h5p.json` lists, and
  a piece that is not installed, are refused by name; a name Lumi cannot write is refused by a safe name;
  text-form versions are read, and one with a leading zero is not; a main library missing from the dependencies
  is refused. `test/h5p/libraries/packageManifestShape.test.ts`: a dependency list that is no list, and a
  `content.json` that is no object, is «not an H5P package», and `editorDependencies: null` is none. The two
  checks end after eleven missing libraries (`packageLibraryCheck.test.ts`, `HvlH5PEditor.uploadNames.test.ts`).
  `test/h5p/uploadedContentFit.test.ts`, `test/http/uploadedContentFilter.int.test.ts` and
  `test/http/multipartTextField.test.ts`: the editor's form data is fitted and comes back equal to the upload's
  answer, quotation marks escaped; a piece its field does not offer is kept; a type outside the ten is 403; a
  piece whose `library` value cannot be read (a list of one name among them), content of the wrong shape,
  content past a limit, a second field, a file or another field name is 400; a body past the cap is 413, unread
  when its length is stated; a learner is refused. `test/http/ajaxActions.int.test.ts` (D-142's test of the
  endpoint's actions): `filter` is still a known action, answered by our own code, and a request with nothing
  to fit is a 400 of our own that logs no fault. `e2e/importPackage.e2e.test.ts`, in
  Chromium with the real content types: another minor version is refused by name in Nynorsk; a file that fits
  opens in the form, is saved as the author's draft and installs nothing. The owner's two real files from H5P.com
  were imported, saved and opened in the player through the routes, and uploaded in the browser, where both open
  in the form and are saved as drafts (temporary tests, not kept; `PROGRESS.md`).

### D-196 · Step 77: the publish check names a video whose address the page will not play (DATA-011, H5P-010)
- **Context:** HVL uses Panopto, and YouTube may not be used in teaching because of its advertising (the owner,
  2026-12-02). The pages that run H5P already load frames and media only from the addresses HVL lists
  (`EXTERNAL_MEDIA_ORIGINS`, D-070, `DATA-011`), so a YouTube link, or a link to any other place, shows the learner
  an empty player. **Nothing told the teacher:** the publish check was silent, and H5P's own dialog invites the
  link («Paste YouTube link or other video source URL»). The second of the owner's real files from H5P.com has a
  YouTube source.
- **Decision:**
  - **A new rule of the validator, `V-VID-SOURCE`,** severity *error*, requirement `DATA-011`. It reads every
    video file of an `H5P.InteractiveVideo` and an `H5P.Video` at any depth, and the two end videos of an
    `H5P.QuestionSet` when it shows them (`endGame.showAnimations`; H5P plays them only then, UPSTREAM:
    h5p-question-set `js/questionset.js`). A file whose path is an absolute `http(s)` address with an origin outside the list gets a
    finding on its files field. An uploaded file (a relative path) gets none. A field gets one finding at most
    (an acknowledgement is per rule and field).
  - **It reads a field's first file,** as H5P's player does. H5P picks its player from that one (YouTube's,
    Panopto's or the browser's own), and the browser's own starts with it; a later file is another quality the
    learner may choose (UPSTREAM: H5P.Video 1.6 `video.js` and each player's `canPlay`). A video whose first file
    is uploaded plays, whatever comes after it, and gets no finding: a finding there would hold a working
    activity at its next save.
  - **An address is what H5P takes for one:** text that starts `scheme://`. An `http(s)` address is compared with
    the list by origin (scheme, host and port). Another scheme (`ftp://`, `rtmp://`), and an address that cannot
    be read, gets the finding for «any other place»: the page fetches neither. One that cannot be read is shown
    by its first 60 characters, with `?` for a character no address holds; the name of any other (its host, with
    the scheme before it when that is not `https`) is shown by its first 80.
  - **It decides by the address,** as the player does, and not by the type label H5P stores beside it
    (`video/YouTube`), which the author's file controls.
  - **The list is the page policy's own.** `loadValidationContext` passes `EXTERNAL_MEDIA_ORIGINS` to the validator
    as `externalMediaOrigins` (the validator stays pure, D-073): the check and the page read one list of the
    places outside video may come from.
  - **Three messages** in nn, nb and en; each says that learners will not see the video.
    - **YouTube** (`youtube.com`, `youtu.be`, `y2u.be`, `youtube-nocookie.com` and their subdomains): the video
      is on YouTube, HVL does not use YouTube in teaching, HVL Interaktiv does not play it, put the video in
      Panopto and paste its link. **A YouTube address gets this finding whatever the list holds,** and also when
      it is typed without `https://` or with `//` alone: H5P plays YouTube through YouTube's own script, which no page of ours allows (D-070),
      and its player reads the address without asking for a scheme (UPSTREAM: H5P.Video `youtube.js`, `getId`).
      That `getId` looks for its pattern anywhere in the path, so the rule does too: `https//www.youtube.com/…`
      (a colon left out), a YouTube link inside another address, and `youtu.be/` with eleven ID characters in a
      folder name are YouTube to H5P, which then uses its YouTube player, and get this finding. The rule follows
      the pattern piece by piece, in linear time (an address may be as long as a text of the activity, 200,000
      characters): `youtu.be/` or `y2u.be/` and eleven ID characters; `youtube.com/` and at once `v/`, `embed/`
      or `watch/` with an ID; or `youtube.com/`, at once the start of a longer form (`watch`, `user/`,
      `attribution_link?`) and, further on, an ID behind `v/`, `embed/`, `watch/` or `v=`. H5P's pattern takes any
      character where the three names have a dot, and the rule does too. It is never narrower than H5P's
      pattern: a test holds it against a copy of that pattern over 6,400 built addresses. It is wider only in
      the longer forms, where it does not ask that the pieces join as H5P's pattern does (see «Not covered»).
    - **A Panopto site that is not listed** (a subdomain of `panopto.com` or `panopto.eu`, as the page policy
      knows them in `isPanoptoOrigin`; the rule keeps the two domains in a list of its own, and a test holds its
      answer to the policy's): the message names the host, says that the address is not set up in HVL Interaktiv, and tells the
      teacher to ask an administrator to add it or to upload the video file. The plan had two messages; «put the
      video in Panopto» is no advice to a teacher whose video is there.
    - **Any other place:** the message names the host (with its scheme when that is not `https`) and says to put
      the video in Panopto or to upload the video file.
  - **An error can be acknowledged with a reason** (`PROD-003`), as every error can. The reason does not make the
    video play, so every message says that students will not see the video.
  - **With an empty list, which is the default, a Panopto link gets the finding too.** That is what the page
    would do. HVL's Panopto address is open question Q39.
  - **H5P's dialog** («Legg til video») no longer invites a YouTube link: the editor's Nynorsk and Bokmål texts
    name Panopto (`content/h5p-tekstar`).
  - Not changed: the page policy, and saving a draft with such a link (the author must be able to open, repair and
    save an imported activity).
- **Rejected:**
  - Refusing the save: an imported activity with a YouTube source could then not be kept while it is repaired.
  - Severity *warning*: a warning never blocks, and the learner would meet an empty player.
  - Reading the type label: the player ignores it.
  - A list of its own for the validator: two lists drift apart.
  - A finding for YouTube only: any place outside the list fails in the same way.
  - Counting it under `UD-021`: it is not a universal-design rule, and the rule exists because of `DATA-011`'s
    page policy.
  - A finding for each file of a field: one field is one place to repair, and the acknowledgement is per field.
  - Reading every file of a field and naming the first one outside the list (the first version of this step): a
    video whose first file is uploaded plays, and the finding would be untrue.
  - Silence for an address with another scheme or one that cannot be read (the first version of this step): the
    learner meets an empty player all the same.
- **Consequences:** the validator has 24 rules: the eleven of `UD-021`, `V-PLACEHOLDER`, `V-VID-SOURCE` and the
  eleven hints. A published activity with an outside video that is not on the list is held at its next save
  until the video is replaced or the finding acknowledged (D-074). Until Q39 is answered and the address is set
  on the server, no outside video plays and every one is named. **Not covered:**
  - a listed site whose player H5P loads as a script from that site (Vimeo is the one H5P.Video has): the rule
    gives no finding for a listed origin, and the page allows one outside script only, Panopto's (D-070), so
    listing such a site does not make its video play. The list is for Panopto sites and for video files;
  - an audio field with an outside address (the page refuses it the same way, and no rule names it yet);
  - a later file of a field that lies outside the list: it is another quality, which fails only for a learner
    who picks it;
  - an address of another video site typed without `https://`, which reads as a file path;
  - an address H5P would play as a file that holds `youtube.com/`, at once the start of a longer form and,
    further on, an ID behind `v/`, `embed/`, `watch/` or `v=` that H5P's pattern would not join to it (a space
    between them, say): it gets the YouTube finding, on a listed origin too;
  - an `http://` link to a listed Panopto site, which gets the «not set up» message with `http://` in the name
    (the list holds the `https` origin; whether Panopto's own player would move such a link to `https` could not
    be read here, since its script is outside what this environment may fetch);
  - an absolute address on the service's own address or its files address, which no H5P editor writes and which
    would be named as «any other place»;
  - an acknowledgement stays with its field for its 14 days, also when the address in the field is replaced by
    another unlisted one.

  In English the dialog keeps H5P's own text (D-166).
- **Reviews (2026-12-03):** the code review and the independent second read found, and this step repaired: a
  finding for a video that plays (an uploaded first file with a YouTube link after it); no finding for a YouTube
  address written with `//` alone or on `y2u.be`, for another scheme, or for an address that cannot be read; the
  apex `panopto.com` counted as a Panopto site where the page policy does not; and two tests that passed with
  their text removed (the «will not see the video» sentence in nb and en, the dialog's YouTube sentence).
  **The re-read of the corrections** found, and this step repaired: no finding for a YouTube link that does not
  stand at the host's place, which H5P still plays as YouTube; a finding for end videos a question set shows to
  no one; a long host handed on uncut; and «cannot disagree», which said more than one shared list gives.
  **A last read of those corrections** found, and this step repaired: a long scheme was handed on uncut where a
  long host was cut; an address on a listed origin that holds `youtube.com/` and, anywhere after it, an ID
  behind `v/` got the YouTube finding though H5P plays it as a file (the rule follows H5P's pattern at
  `youtube.com/` now); and «never narrower» was held by tests for some forms only.
- **Test:** `[DATA-011]` in `test/validation/rules/videoSourceRule.test.ts` with fixtures under
  `test/fixtures/content/V-VID-SOURCE/`, `test/validation/rules/videoSourceYouTubePattern.test.ts` (the rule
  against a copy of H5P's pattern), `test/validation/validateContent.test.ts` (the rule list),
  `test/config/validationContext.test.ts` (one list for the page and the check) and the video journey in
  `e2e/journeyVideoPattern.e2e.test.ts`; `[H5P-010]` for the dialog's texts.

### D-197 · Step 79: a step that changes a text people see searches the browser tests for the old text (process; amends D-160)
- **Context:** pull request #66 was red once on GitHub. Step 74 had renamed a button of the editor, and a browser
  test elsewhere still looked for the old name. The targeted check (D-160) runs the tests of the changed files and
  of the code they touch (`vitest related`), and a browser test is tied to a text by its words, not by an import,
  so the check here passed.
- **Decision:** one more line in the targeted check (`docs/EVALUATOR-GUIDE.md` §5.2) and in the step routine
  (`.claude/skills/hvl-step/SKILL.md`): **a step that changes a text people see searches the browser tests
  (`*.browser.int.test.ts`, `apps/server/e2e/`, `apps/server/a11y/`, and their support files) for the old text and
  runs every file that names it**, before the push. The step's entry in `PROGRESS.md` names the files, or says
  that none names the text.
- **Rejected:** the full gate for every text change (most change one label); generating the tests' texts from the
  locale files everywhere (many tests do; the ones that read H5P's own texts cannot).
- **Consequences:** a renamed label costs one search. A test that builds the text from parts is not found by it;
  GitHub's run still is the last word.
- **Test:** none of its own (a working rule); the two documents are read by `npm run doc:lint` and the tools tests.

### D-198 · Step 78: the help page says which type suits what, how to put several tasks together, how to bring in H5P, and the way into Canvas (PROD-018)
- **Context:** the help page had five short sections: creating an activity, checking and publishing, one paragraph
  on Canvas, universal design, and whom to ask. It said nothing on which of the ten types suits which purpose, on
  putting several tasks into one activity, or on bringing in an activity made on H5P.com, which D-195 made
  possible. Its Canvas paragraph named two tabs where an author who opens an activity from Canvas sees four
  (Spel, Rediger, Innsikt, Poeng til Canvas), and did not say that an activity placed as a module item sends no
  points while one placed as an assignment does (`LTI-005`, D-061). The owner asked that it be easy to find how to
  combine several activities.
- **Decision:** a new requirement, **`PROD-018`** (spec 00), and a fuller help page in nn, nb and en:
  - **Ten sections in a teacher's order:** creating; «Kva type passar til kva?» (the ten types, each with what
    it is for); «Vil du setje saman fleire oppgåver?» (Interaktiv bok, Kolonne, Spørsmålssett and
    Kurspresentasjon, and when to pick which); «Har du laga H5P før?» (bringing in an `.h5p` file, and which files
    work); good practice; checking and publishing; Canvas; two terms (asynkron undervisning, formativ vurdering);
    universal design; more help.
  - **A list of the page's sections at the top**, each an in-page link, since the page grows from five sections to
    ten. The page's own scroll padding keeps a section's heading clear of the sticky header (`UD-004`).
  - **Names that cannot drift.** A type is named by the text the rest of the app uses for it (`contentType.*`).
    The Canvas text names the four tabs by the tabs' own texts, and the upload tab and the buttons it mentions by
    theirs; tests hold each, and one renders the Canvas view and fails when it has a tab the page does not name.
    Two names are not the app's own. In English the editor's list calls «Kolonne» by the library's own title,
    «Page», where the web app says «Column» (the list is Lumi's for an English author, D-168), so that type's
    purpose says so, and a test holds every type's name in the list against the page in each language. And the
    button a teacher downloads a file with stands on H5P.com, which shows it in English whatever the page's
    language (the owner, 2026-12-03): the step names it «Reuse» in every language, as the pinned server library's
    English text names H5P's button, and not by a Norwegian name for it.
  - **Canvas in general words.** The two ways in that teachers use are described as they work in the code: a
    module item is a link without points, and an assignment with the external tool as its submission type gets a
    gradebook column. Canvas's own menu names are not quoted, since those of HVL's Canvas are not confirmed (Q40).
  - **The page is written from the code, and promises nothing the code does not do:**
    - a draft cannot be placed in Canvas;
    - three kinds of activity never send a score, as the picker itself says for an assignment (D-115: «Bilete med
      klikkpunkt», an «Interaktiv video» without a submit screen, a «Forgreina scenario» set up without scoring).
      The page adds what the picker does not say: an activity without tasks sends none either (D-115's residual);
      an «Interaktiv bok» sends its score only when the student hands in the report (Q18); and a
      «Kurspresentasjon» sends its score only on its summary slide (D-115's table), so one whose summary slide is
      turned off (`override.hideSummarySlide`, «Skjul samandrag») as a rule sends none. Not always: a piece that
      exports answers keeps that slide, and in the active-surface mode the slide cannot be reached, so a warning in
      the picker must not read that setting alone;
    - a module step says «the activity», not «one or more»: whether Canvas lets a teacher place several at once is
      not confirmed (Canvas's code and its documentation differ, `docs/reference/canvas-platform-values.md` §11;
      acceptance check C4 is not run);
    - an imported file must be one of the ten types, and the type and the parts it is built from must be installed
      with the same first two numbers of the version as in the file (D-195). A refusal names a version by those
      two numbers, so the page does not speak of «the last number» but shows versions that match (1.16.3 and
      1.16.9) and versions that do not (1.16 and 1.17); only its content is taken in; it can be
      up to 50 MB, the server's limit for one file (`SEC-005`);
    - SVG pictures are refused (D-155); a piece of a kind HVL Interaktiv does not offer must be taken out before
      saving (D-124);
    - video from YouTube is not played (D-196). The page says to upload the file (up to 50 MB) or use Panopto,
      that a Panopto link works only once HVL has set Panopto up (Q39), and that the publish check names a video
      students will not see.

    No test can hold that a sentence of prose is true. Tests hold the names, the size limit, the form of the
    version, that every text of the help block is on the page, and that the sentences on what the service does not
    do say so in each language; independent readers held the rest against the code in three rounds (the step's
    entry in `PROGRESS.md` lists what they corrected).
  - **The advice is a draft for ALU.** The purpose lines, the «when to pick which» lines, the two pieces of good
    practice («Feil er læring», small tasks) and the two definitions are listed for ALU's review in
    `docs/reference/alu-review-s5.md` §9b, with the files that hold them.
  - **The help page gets its own section model and component** (`features/info/HelpSections.tsx`): it needs term
    lists, sub-headings and anchors. The privacy page keeps `TextSections`, whose output does not change.
  - **«Ny aktivitet» links to «Kva type passar til kva?»**, where the choice of type is made.
- **Rejected:** folding sections that open on a press (the page is for reading and searching, and a heading inside
  a `summary` loses its role as a heading in some browsers); one page per topic (more routes to keep accessible,
  and `UD-013` wants help in one place); quoting Canvas's menu names from memory (they differ by language and
  version); the old app's name for combining, «Fleire saman», in the text (the page uses its own words, which the
  list of sections shows at the top); a purpose text inside H5P's own list of types (that list and its
  descriptions are H5P's, D-166).
- **Consequences:** 59 new texts in each of three languages to keep true (one old text goes); the tests name the
  parts that can drift (type names, tab names, button names, the size limit, the section list). The Canvas steps
  stay general until Q40 is answered. When Q39 is answered, the sentence on Panopto's set-up goes; when acceptance
  check C4 is run, the module step may say «one or more». When step 81 keeps or removes a piece inside a
  «Kolonne», the combining section gets a line. The number of requirements goes from 132 to 133.
- **Test:** `[PROD-018]` in `apps/web/test/features/HelpSections.test.tsx` (the sections, the ten types, the
  section list, the names), `apps/web/test/features/NewActivityView.test.tsx` (the link) and
  `apps/web/test/features/LtiPlayView.test.tsx` (the tabs of the Canvas view);
  `apps/web/test/features/HelpTextsShown.test.ts` (every text of the help block is on the page; the sentences on
  what the service does not do);
  `apps/server/test/web/helpPageNames.test.ts` (the upload tab and the two buttons by the server's own texts, the
  download button by the server library's, the types' names in the editor's list, the size limit, the version as a
  refusal writes it); the
  help page in a browser in `apps/server/test/web/helpPage.browser.int.test.ts` (a link in the list moves to its
  section, whose heading takes the focus clear of the header); the accessibility files that open `/hjelp` and
  `/aktivitet/ny`.

### D-199 · Step 80: HVL's signal colours on the start page and the activity page, with hover and press touches (UD-001, UD-009; amends D-017 and D-183)
- **Context:** the owner chose mock-up B on 2026-12-03 for more colour. Three of HVL's five signal colours (Lys blå,
  Gul, Grønn) were in no token. An activity card was white with a grey icon tile and its type as plain text. Each
  phase tile's stripe was chosen by the tile's place in the row, not by its phase. Of the controls, only links, the
  Mørk blå 2 buttons and the pill buttons answered a pointer; the grey buttons and the cards showed nothing. D-017
  keeps Sjøgrønn and Oransje for decoration, and D-183 says dark mode gains no new colour.
- **Decision:**
  - **Three new colour tokens**, from the manual's table (`docs/reference/hvl-visual-identity.md` §3):
    `signal-light-blue` (Lys blå, PMS 3105 U, `#64D0DF`), `signal-yellow` (Gul, PMS 114 U, `#F9DE45`) and
    `signal-green` (Grønn, PMS 2267 U, `#96DE99`, the printed hex). Each keeps its value in dark mode.
  - **A text colour for signal fills**, `ink-on-signal` (`#111111` in both modes). `ink` turns light in dark mode,
    and light text fails on every signal colour. Its pairings on the five signal fills are declared in both lists:
    Lys blå 10.46, Gul 13.99, Grønn 11.87, Oransje 5.96 and Sjøgrønn 7.05 : 1.
  - **Where the colours go**, each always next to the written name it marks (`UD-003`):
    - an activity card has a band along its top and its type's name in a tag, both in the colour of the type's
      family: Lys blå for the question types (Fleirval, Spørsmålssett, Fyll inn orda, Dra orda), Gul for
      Interaktiv video, Grønn for the types that hold several parts (Interaktiv bok, Kolonne, Kurspresentasjon) and
      Oransje for Bilete med klikkpunkt and Forgreina scenario;
    - a phase tile has a head in its phase's colour, chosen by the phase's key, not its place: Forarbeid Lys blå,
      Samling Gul, Mellomarbeid Oransje, Etterarbeid Grønn;
    - the activity page's header shows the type and the phase as tags in those colours;
    - «Før du startar» has a Sjøgrønn left edge. The mock-up drew it in the phase's colour, but a student in Canvas is
      not told the phase (D-087), so the edge is the same for everyone;
    - the section headings of the start page and the check panel's heading have a short Sjøgrønn line under them.
  - **Fills and decoration.** A tag or a tile head is a fill behind near-black text. A band, an edge or a line is
    decoration. On white, Lys blå, Gul and Grønn measure 1.81, 1.35 and 1.59 : 1, so they never mark anything on
    their own. They are used in small amounts, as the manual says signal colours are («brukes i mindre mengder»);
    large areas stay white or Mørk blå 2. In dark mode the tags keep their light fill and their near-black text,
    and stand at least 5.10 : 1 against the dark surface.
  - **Touches** (`UD-009`, the guidance's opt-in rule for motion):
    - the grey buttons get an edge in the dark buttons' colour (`primary-dark`) under the pointer: Mørk blå 2 on a
      light page, a light blue-grey on a dark one, where the grey button's own fill is Mørk blå 2. Only where the
      pointer can hover, so a tap on a touch screen leaves no edge behind;
    - a pressed button moves down one pixel;
    - a phase tile or an activity card rises two pixels and gets a deeper shadow (a new token, `shadow.card-raised`).
      Both follow the pointer on the card's list item, which does not move: on the card itself, a pointer at its
      lower edge made it rise, leave the pointer, drop and rise again;
    - a focused phase tile draws both rings of the focus indicator over its shadow, the deeper one under the pointer.
      The tile's shadow had hidden the inner ring since step 65;
    - movement happens only where the device does not ask for less (`prefers-reduced-motion: no-preference`). The
      shadow and the edge change everywhere, since they do not move anything;
    - only the movement is animated; the focus ring is never animated, so it shows at once.
  - **The whole activity card opens the activity.** The title link's pointer area is stretched over the card
    (`::after`), the band along its top included, and, while the card is raised, the strip it leaves below; it is still
    one link, whose name is the title, so a screen reader hears what it heard before. A card that rises under the
    pointer but cannot be clicked would promise what is not there. A phase tile is its link, and while it is raised
    its link reaches over the strip it leaves below in the same way.
  - **No smooth progress.** The plan's «progress moves smoothly» is dropped: the web app has no progress bar of its
    own, and H5P's are H5P's.
  - **H5P's frames are unchanged** by this step.
  - **Grouping:** steps 80 and 82 share pull request 3 under the targeted check, as D-160 allows. Tokens and the
    H5P theme are shared by every page, so the whole accessibility suite runs once for both (D-180).
- **Rejected:** the phase's colour on «Før du startar» (students are not told the phase); the pale signal colours as
  text, or as a line that carries meaning; darker shades of the signal colours for dark mode (not HVL's colours,
  and D-017 leaves derived shades to HVL); mock-up C's filled tiles (the owner chose B); animating the shadow or the
  outline (the focus ring is drawn with both, and must show at once); a link that wraps the whole card (its name would
  be all the card's text).
- **Consequences:** D-017's signal colours are now also fills behind near-black text. Dark mode gains the three new
  signal colours and `ink-on-signal`, all with their light values (amends D-183). HVL's profile office (profil@hvl.no)
  may be asked about the use with Q35. A type outside the ten has no family and keeps the plain look: no band, and its
  name without a tag. The card's stretched link was checked in Chromium, the only browser in the test container; Firefox
  may draw the title's focus ring around the whole card, which keeps both rings but is unchecked.
- **Test:** `packages/design-tokens/test/signalColours.test.ts` (the printed values; the near-black text on each fill,
  declared and passing in both modes; the raised shadow mixed from a colour token), with `contrast.test.ts` and
  `darkTokens.test.ts` over the new pairings; `apps/web/test/features/SignalColours.test.tsx` (each type's and phase's
  colour by its name, not its place; a type outside the ten plain; the card's band and its one stretched link, with no
  other control; the header's tags; the heading lines and the Sjøgrønn edge); `apps/web/test/styles/darkMode.test.ts`
  (each drawn pair declared or named decoration, one side's border included);
  `apps/server/a11y/pointerTouches.a11y.test.ts` (under reduced motion, pointing at a card or a tile and pressing a
  button moves nothing, while the edge and the shadows still change; without it, the card and the tile rise, the button
  moves, and a tile reached with the keyboard shows its focus ring with nothing animated; a pointer moving slowly over a
  card's lower edge does not make it jump; a press on a card's corner, on its band or below it while it is raised opens
  the activity, and a press below a raised phase tile opens its page; a focused tile keeps both rings, also under the
  pointer, where it gets the deeper shadow); `apps/web/test/features/SectionHeadingLines.test.tsx` (the line under
  «Arkivert» and the check tab's heading).

### D-200 · Step 82: «Ting å sjå på att» under an activity with several tasks, built in the browser from H5P's own reports (PROD-019; UD-003, UD-010)
- **Context:** the owner approved step 82 with the plan of 2026-12-03, after a picture of the list over a real
  «Kolonne». H5P's types end differently: a Kolonne has no ending of its own, and a Spørsmålssett or a
  Kurspresentasjon ends with a score. Nothing gathers which tasks went wrong, so a student who wants to look again
  has to find them. Our xAPI bridge sees each answer, but it runs only for learners whose play is recorded, and it adds
  nothing to the page (D-102).
- **Decision:**
  - **Two theme scripts of their own**, loaded with the theme in every player page: the portal and Canvas, learners
    and authors. `packages/hvl-h5p-theme/src/taskReviewTasks.js` holds the rules (when the activity ends, which answers
    are tasks, a task's name, what the list shows); `src/taskReview.js` draws the list and speaks. They act only in
    the top player document, never in a frame H5P makes and never in the editor.
  - **Which activities:** a main type of Kolonne, Spørsmålssett, Kurspresentasjon, Interaktiv bok or Interaktiv video.
    Not Forgreina scenario, whose choices are not right or wrong, and not a type that is one task, whose own feedback
    sits by the task.
  - **What counts:** H5P's own `xAPI` events on the page (`H5P.externalDispatcher`). For each task, its latest
    `answered` of a piece of this activity, with a maximum above 0, counts. A score below the maximum is «ikkje heilt
    rett»; answered again in full, the task
    leaves the list. A task that holds other tasks (a Spørsmålssett inside a Kolonne) is not listed; its own tasks
    are.
  - **When:** each time the activity reports that it is finished (the root `completed`), the list under the activity
    is built afresh:
    - tasks not quite right: an icon and the heading «Ting å sjå på att», then «Desse oppgåvene var ikkje heilt
      rette. Sjå på dei ein gong til:» and the tasks, each named;
    - none, and the activity's score is full (or it has none and a task was answered): the same icon and heading,
      then the one line «Alt var rett denne gongen.» (as in the picture the owner approved);
    - otherwise nothing: for example a book sent in with tasks unanswered, or a presentation finished after a reload
      with no task answered since and a score that is not full (H5P does not send the earlier answers again).
  - **A task's name** is its question as H5P reports it (`definition.description`): the first part of it that holds text
    (an element or text, never a comment), a line break or the end of a block read as a space, cut at 160 characters at
    a space with «…». Without one, its title (`definition.name`); a task with neither is not listed. It is read as text
    only: parsed in a document that runs and loads nothing, and put into the page as text, never as markup. It carries
    the content's language (`lang`), the rest of the list the interface language.
  - **Texts:** the heading, the two lines and a short announcement are in the theme's word files (`nn`, `nb`, `en`),
    and reach the page through the generated stylesheet, as the editor's prefix does (D-158). The build refuses a
    text with a quote, a backslash or a line break, any of which would break the stylesheet.
  - **Where:** right after the activity's container (`.h5p-container`), inside the activity's element, with the
    interface language of its own.
  - **Announced once:** a status region, made when the page opens (or at the latest when it first speaks), says one
    short sentence when the list appears or changes: that a list of tasks to look at again is under the activity, or
    that everything was right.
  - **No score and no grade**, and never colour alone: an icon and words (`UD-003`, `PROD-011`).
  - **Nothing is sent or stored**, not even in the browser; the scripts make no request.
  - After the list changes, the script asks H5P to resize, so the frame grows to show it.
- **Rejected:** building it into the xAPI bridge (it runs only for recorded learners, and adds nothing to the page;
  D-102); sending the list to the server or keeping it (nothing needs it, and the privacy papers would change); a score
  in the list (the types show their own, and ours are formative); listing tasks never answered (H5P reports no such
  task, and finding them would mean reading the content's parameters in the page); the list inside H5P's container
  (`.h5p-container`), which H5P redraws; a list for Forgreina scenario.
- **Consequences:** an Interaktiv bok shows the list when the student presses «Send inn rapport», which H5P offers only
  where results are recorded, so an author's preview shows none. An Interaktiv video shows it only with a submit screen;
  without one, H5P reports no ending. After a reload, a Kurspresentasjon lists only the tasks answered since. After
  «Prøv igjen» on the whole activity (a Spørsmålssett, a Kurspresentasjon), the list from the last finish stays until
  the next one, and a task skipped in the new round keeps its last answer: H5P reports no new attempt, and clearing the
  record at the next answer would empty the list of a Kolonne when one task is tried again. In full screen the list sits
  outside the part H5P shows, so it is seen when the student leaves full screen; the sentence is said at once.
- **Test:** `packages/hvl-h5p-theme/test/taskReview.test.ts` (P1's recorded statements of each of the five types as
  they were played: a Kolonne's and a Spørsmålssett's wrong tasks listed, a Kurspresentasjon all right, a book and a
  video that show nothing; a nested task not listed twice; a task answered again in full leaves; nothing for
  Forgreina scenario, a single task or the editor), `test/taskReviewWrongTasks.test.ts` (the same recordings of a
  Kurspresentasjon, an Interaktiv bok, whose task sits in a chapter, and an Interaktiv video with the task wrong; the
  video's end is the Kurspresentasjon's recorded end, as no recording of a video's end exists),
  `test/taskReviewGuards.test.ts` (the scripts loaded twice, a page with two activities, an answer worth no points, an
  answer of the activity itself or of another, the words of a `noscript`), `test/taskReviewRoot.test.ts` (the root as `xapiStatements.js` `isRoot` decides, over
  every P1 fixture), `test/taskReviewNames.test.ts` (markup and a script in a question show as text only; a line break,
  a block's end and a comment; the cut at 160; the title when there is no question; the content's language; the texts
  and sentence in each language), `test/taskReviewCss.test.ts` (the texts per language and the build's refusal of a
  quote, a backslash or a line break), `test/taskReviewSources.test.ts` (neither script holds a network call, an element
  or attribute that loads a file, a browser store, markup or text run as code), `test/themeStructure.test.ts`;
  `apps/server/test/h5p/taskReview.browser.int.test.ts` (a real Kolonne played with one wrong answer lists that task and
  says one sentence, a Spørsmålssett lists its two wrong questions in order, an author's preview shows the list, all
  right shows the one line, and the page makes no request of a kind H5P's own play does not make) and
  `apps/server/a11y/taskReview.a11y.test.ts` (axe light and forced colours, the edge and icon in forced colours, 320 px
  with the frame grown to show the list, reduced motion).

### D-201 · Step 83: «Lag ny aktivitet» in the Canvas picker opens the portal's making route in a new tab, and the list updates itself (LTI-005, PROD-001; amends D-101)
- **Context:** the owner asked on 2026-12-03 for a teacher to make a new activity without leaving Canvas, and chose,
  from mock-ups, the route where every step happens in a new tab. The picker (`/lti/deeplink`) lists only the
  teacher's own and co-authored activities; D-101 left «Create new» from a pattern (`LTI-005` (b)) and the content bank
  (`LTI-005` (a)) to HVL's bachelor students, with an in-frame design (`docs/handoff/canvas-studio.md` Part 2). The
  portal already has the whole making route: the pattern catalogue, a pattern's page, «Lag aktivitet», «Rediger» and
  «Sjekk og publiser». Inside Canvas's frame it cannot run: browsers block the Feide login's cookie there (D-065), and
  the editor needs the room. Two accounts matter (D-063): what a teacher makes in the portal belongs to their Feide
  account, and the picker lists the Canvas account's activities. They become one only at a Deep Linking launch on a
  platform with `feideLinking: true`, when `custom.feide_login` names an HVL Feide account that exists; `feide_login`
  is not kept after the launch (`minimiseIdTokenClaims`), so a later request cannot join them.
- **Decision:**
  - **The box.** Above the list, also when it is empty, the picker shows «Vil du lage ein ny aktivitet?» and a link
    styled as a button, «Lag ny aktivitet», to `/laeringsdesign?lang=<locale>&kjelde=canvas`. It opens a new tab
    (`target="_blank" rel="noopener noreferrer"`) with the hidden words «(opnar i ny fane)», as the Hjelp link does
    (`helpLink.ts`). The address carries no ltik.
  - **Only where it can work.** The box shows when the launch's platform links Feide (`platformLinksFeide`, the same
    check as the linking itself) and the web app runs (`helpLinkFor(res, 'canvas')` is defined). When the launch's
    account has no Feide identity yet, a line under the button says that the first time, the teacher closes the window
    after publishing and opens it again; the new launch joins the accounts, and the activity is in the list.
  - **The list updates itself.** A new route, `GET /lti/deeplink/list`, answers the list region of the page as
    `{ "html": … }`. It takes the ltik only as a Bearer token (a query ltik is refused, as on the response API), makes
    the page's own checks (a Deep Linking launch by an author, an http(s) return URL), reads the list the same way, and
    is `no-store`. The page and the route render the region with one function, so a draft, a no-score note and a
    checkbox or radio come out the same, and each input's ID is made from its activity's ID, so the same activity
    keeps the same ID in every answer. Two small scripts load before the picker's own, and only with the box:
    `deepLinkRefresh.js` asks for the region when the page becomes visible again or gets focus after the box's link
    was used (a click or a middle click), and when the teacher presses «Oppdater lista»; `deepLinkListMerge.js` parses
    the answer with `DOMParser` (nothing in it runs) and takes it only when it is that one region. It merges the
    answer into the page by activity, as the dynamic-sort guidance asks: an unchanged item stays the same element and
    is moved (`moveBefore` where the browser has it), a changed one is rebuilt with its choice kept, and a gone one is
    removed, so focus and choices stay. A gone one the teacher has chosen stays, last and still chosen: the list holds
    the newest 200, so a new activity can push the oldest out, and the server checks every choice again when it is
    placed. Activities not listed when the page opened are marked with the word «Ny»,
    read with their input; if nothing was chosen, the newest new activity that just became choosable is chosen. A
    status line of its own, in the box under «Oppdater lista», says once what changed: the activity chosen, that new
    ones are marked, that the list changed, or, after a press of the button only, that nothing is new. An automatic
    update that finds nothing leaves it as it was, so the message naming the chosen activity stays; a press empties
    it at once and is always answered, by the update already running if there is one; the same message again is
    emptied first and written a moment later, so it is read out again, and a newer message or a press cancels that
    write. One request at a time, and none while a choice is sent.
    The ltik reaches the update script only through a frozen `start(ltik)` that the picker's script calls once.
  - **The form is always there.** The empty list is inside the region too, the error summary is always rendered
    (hidden), the picker's own status line stays outside the region by «Legg inn i Canvas», and the submit script
    finds the form when it is used, so a list that was empty can be chosen from after an update. The box's look is a
    small stylesheet of its own (`deepLinkCreate.css`), linked only with the box.
  - **The tab knows it came from Canvas.** The portal reads `kjelde=canvas` and keeps a fixed marker
    (`hvli-fra-canvas`) in `sessionStorage`: the tab's own memory, gone when the tab closes, with nothing personal in
    it. While it is set, every portal page in that tab shows a line at the top of the main area: «Du kom hit frå
    Canvas. Lag og publiser aktiviteten her. Gå så tilbake til Canvas-fana og vel han i lista der.» When an activity
    is published on its page in that tab, the line says «Aktiviteten er publisert. Gå tilbake til Canvas-fana. Der står
    han øvst i lista, klar til å leggjast inn.», and a polite live region says it once. The line and its region are
    in that tab only; any other tab gets nothing, so a portal page keeps its one status region. The activity page
    tells the frame of a publish only when its activity turns from a draft to published while it is open. A browser
    that refuses the memory shows the line from the first page for as long as the page frame stays, and says the
    publish; the next full page load (the Feide login's return is one) ends it. The parameter is left in the address
    (Next's router writes the start-up address back; it is gone at the first navigation). ESLint forbids browser storage in `apps/web/src`
    except in the one module that keeps the marker, and the web app's structure test names that module as the only
    one; the DPIA's browser-storage row and the privacy page (`privacy.staff5`) say what it keeps. The help page's
    Canvas section gets the four steps and the first-time note, naming the box by the server's own texts.
  - **The owner's order and grouping:** this step comes before pull request 4, and shares one pull request with step
    84 (D-202) under one full gate. `SPEC-DEVIATION` from D-160, which lets a full-gate step share a pull request only
    with documents: the owner's choice on 2026-12-04, so the whole accessibility suite and the full gate run once.
- **Rejected:** the in-frame design of `canvas-studio.md` Part 2 (the Feide login and an editor do not work in
  Canvas's cookie-less frame, and a Canvas-only account would own drafts nobody can find in the portal); carrying the
  ltik into the tab (it would sit in an address and act outside its launch, against `LTI-003`); a list built in the
  browser from data (the draft, no-score and choice rules would be written twice and drift); keeping the parameter
  through every link and the Feide login's return path instead of the marker (many places to keep in step, and the
  login's return path drops it); a «close this tab» button (a page cannot reliably close a tab it did not open by
  script); polling the list while the tab is hidden.
- **Consequences:** `LTI-005` (b) is built, as a new tab; the content bank (a) stays with the students under D-101.
  J1 runs whole from the picker. Nobody sees the box in production until HVL's Canvas has `feideLinking: true`, which
  waits on the test launch of Q4, and until it is confirmed that a link in Canvas's tool frame opens an ordinary tab.
  A teacher's very first time needs one reopening of the picker. The tab is in Nynorsk after its first page, as every
  portal page is (`webRoutes.ts`). If linking is refused (an organisation outside `ALLOWED_FEIDE_ORGS`, or a Canvas
  account that already owns activities, D-063), the first-time line stays and the activity does not appear.
  Two points from the independent second read are kept as they are, with the reason:
  - the published wording says the activity is «øvst i lista» in Canvas. For a first-time teacher it is there only
    after the reopening; the picker's first-time line, read before the tab opens, says to reopen, and the wording
    is the one the owner approved. Whether that case should read otherwise waits on the owner (`PROGRESS.md`,
    «Planned next»);
  - after a publish in the tab, a screen reader can hear two messages: the activity page's own «publisert» status,
    and then the Canvas line's new wording, which comes after the activity has been read again, one network answer
    later. Both say something the teacher needs; the activity page's status component is at the 200-line limit, and
    no person has yet tried the two with a screen reader (the manual accessibility test).
- **Test:** `apps/server/test/lti/pages/deepLinkPickerPage.test.ts` and `deepLinkCreateBox.test.ts` (the box and its
  link, the hidden new-tab words, the first-time line, the update's status line, the scripts and stylesheet only with
  the box, the form and summary on an empty list), `test/lti/deepLinking/deepLinkCreateOffer.test.ts` (no box without
  `feideLinking` or without the web app, and then no database read), `test/lti/deepLinking/deepLinkList.int.test.ts`
  (401 without a Bearer ltik or with one in the query, 403 for a resource-link or learner launch, `no-store`, a JSON
  answer, an activity published after the launch listed, no box or script without the web app),
  `test/lti/deepLinking/deepLinkCreateOffer.int.test.ts` (the first-time line before the accounts are joined and gone
  after the next launch), `test/lti/pages/deepLinkRefresh.browser.test.ts` (the merge: «Ny», the pre-choice, choices
  and focus kept, a removed item sending focus to the heading, a title with markup as text, what the status
  line says, a title with `$&` in it named as written), `test/lti/pages/deepLinkRefreshChoice.browser.test.ts` (a
  chosen activity the list no longer holds stays chosen, and nothing else is chosen; the error summary's link still
  reaches the first choice after an update rebuilt it, or the first that can be chosen when it is gone; a chosen
  activity kept, with its form, when the answer holds none), `test/lti/pages/deepLinkRefreshStatus.browser.test.ts`
  (coming back to an unchanged list leaves the message that names the chosen activity; a press during an automatic
  update is answered by it, with one request; the same message twice is emptied first, so it is read out again; that
  repeat never overwrites a newer message, nor shows again after a press),
  `test/lti/pages/deepLinkRefreshTriggers.browser.test.ts`
  (asking only after the link was used, also by
  a middle click, once at a time; the ltik as a Bearer token only; three wrong answers refused; choosing after an
  empty list), `apps/web/test/features/canvasReturn.test.tsx`
  (the marker, the two wordings; a refusing browser keeps the line while the page frame stays, and after a full page
  load without the address shows nothing), `apps/server/e2e/pickerCreateNew.e2e.test.ts` (a joined
  teacher, picker → new tab → Feide login → pattern → publish → back → the list updates → placed, the mock Canvas
  verifies the JWT; a first-time teacher who reopens once), `apps/server/a11y/axePickerCreate.a11y.test.ts` and
  `apps/server/a11y/keyboardPickerCreate.a11y.test.ts` (axe and the keyboard on the picker with the box after an
  update found a new activity: «Ny», the choice and the status, the link's name with its new tab, focus kept on
  «Oppdater lista»), and the catalogue with the Canvas line in the accessibility suite's routes
  (`apps/server/a11y/support/catalogue.ts`).

### D-202 · Step 84: the pattern's guidance beside the editor on «Rediger» (PED-012)
- **Context:** in the owner's mock-up t2b of 2026-12-03 the editor has a panel with the pattern's advice beside it.
  Today an activity made from a pattern carries its advice only as `⟦…⟧` placeholders in the skeleton (D-086); the
  pattern's own texts (when to use it, an example, why it works, with sources) are on the pattern page alone
  (`/laeringsdesign/monster/<id>`). The activity's learning design keeps `patternId` (`GET
  /api/content/:id/learning-design`), and the pattern's texts are public (`GET /api/studio/patterns/:id`).
- **Decision:**
  - On the **Rediger** tab, when the activity's learning design names a pattern, a panel «Rettleiing for mønsteret»
    shows the pattern's name and three parts under their own headings: «Når passar mønsteret?» (`whenToUse`),
    «Døme» (`example`) and «Kvifor det verkar» (`whyItWorks`, with its numbered citations and the reference list,
    whose heading is one level below the panel's). It is shown to every editor, in the portal and in Canvas's
    **Rediger**.
  - It is a disclosure (`<details>`): open at first on a screen at least 1280 px wide (`min-width: 80rem`), where it
    stands in a column beside the editor (`22rem`); folded at first on a narrower screen, where it stands above the
    editor. Folded, the editor has the whole width.
  - The editor's frame keeps its place in the page, so neither the panel's arrival nor folding it reloads the editor
    (which would lose unsaved work).
  - No pattern, or a pattern or learning design that cannot be read: no panel, and nothing else changes.
  - The reference list's anchors stay unique on the page (`kjelde-<key>`); the texts come from the content files in
    the page's language (`PED-011`).
  - A link in the pattern's text (to another page of the site, or to another website) opens a new tab and says so
    («(opnar i ny fane)»): followed in place it would unload the editor with its unsaved work, and in Canvas the
    frame with its launch. On the pattern page itself the links stay as they are.
  - **In Canvas** the learning design cannot be read: its route is for portal sign-ins, and a Canvas login gets 401.
    So `/app/play`'s launch names the pattern (`patternId`) when the launch may edit the activity, read after the
    View and Edit decisions (`apps/server/src/lti/play/appLaunchRoutes.ts`). A learner's launch never reads or
    carries it, since the pattern is the author's part of the learning design (D-087). A stored value outside the
    pattern-ID form is left out. The web app's strict launch reader refuses a `patternId` that comes with
    `mayEdit: false` or has another form. The pattern's texts are public, so the panel fetches them without the
    Canvas login.
- **Rejected:** a side column on every width (the H5P editor of a Kurspresentasjon or an Interaktiv video needs more
  than the 650 px it would leave); two copies of the panel for wide and narrow screens (the reference anchors would be
  doubled); a panel only in Canvas (the advice helps in the portal too); an `aside` (a landmark inside `main` that
  is not top-level).
- **Consequences:** the mock-up's side column shows from 1280 px; between 1024 and 1279 px the panel is folded above
  the editor.
- **Test:** `apps/web/test/features/PatternGuidePanel.test.tsx` (the name, three parts, numbered citations and the
  list with unique anchors; a link in the text opening a new tab and saying so; nothing without a pattern or on a failed read; open when wide, folded when narrow; the
  editor's frame is the same element after the panel loads and after folding),
  `apps/web/test/features/PatternGuideWiring.test.tsx` (the portal and Canvas; a learning design that cannot be read
  shows no panel and leaves the editor; for someone who may not edit it is not asked for), the `ReferenceList` heading-level
  test (`apps/web/test/features/ReferenceList.test.tsx`), the launch tests
  (`apps/server/test/lti/appLaunchPattern.int.test.ts`, `apps/server/test/lti/appLaunchLearnerInfoWiring.int.test.ts`,
  `apps/web/test/lti/launchHeader.test.ts`), the accessibility suite's edit view, whose activity is made from a
  pattern (`apps/server/a11y/support/studioSeed.ts`), `apps/server/a11y/axePickerCreate.a11y.test.ts` (axe on
  «Rediger» with the guidance open and folded in the portal, and on Canvas's page) and
  `apps/server/a11y/keyboardPickerCreate.a11y.test.ts` (the summary reached before the editor's frame; Enter folds and
  unfolds it; the editor's page is not loaded again), and the Canvas step of
  `apps/server/e2e/pickerCreateNew.e2e.test.ts`.

### D-203 · Two advisories of 2026-12-04: mongoose taken to 9.12.3 inside ltijs's range, and cross-spawn's second Windows-only advisory accepted as in D-178 (SEC-007)
- **Context:** the advisory check failed on `main` after pull request #69 was merged on 2026-12-04 (run 47278231780,
  the part «checks»), on two advisories rated high that were not there when the pull request's own run passed, so
  every pull request fails it until they are handled. GHSA-xfcm-rmv3-crmq: mongoose 9.0.0 to 9.12.1 lets
  `sanitizeProjection` be bypassed, so a query can include fields deselected with `select: false`. mongoose 9.12.1
  comes in through ltijs 7.0.7 (`"mongoose": "^9.11.0"`), which loads it but never connects it (D-050). GHSA-m6qr-m48x-3xhh:
  cross-spawn 7.0.4 to 7.0.6 lets an argument be injected on Windows through backslashes before a double quote; it is
  the same cross-spawn 7.0.6 as D-178's, through eslint (development only) and prisma's `@prisma/dev` (by
  `foreground-child`). Neither package is touched by steps 83 and 84, but their pull request cannot pass its gate
  without this, so it is handled there, as step 60's pull request handled D-178.
- **Decision (SEC-007):**
  - **mongoose is updated to 9.12.3** in the lock file. The fix came in 9.12.2 (2026-11-16); 9.12.3 (2026-11-20) is
    14 days old, past the 7-day wait for a new release (D-163), a patch release inside ltijs's own range, with the
    same dependencies as 9.12.1. It also ends the moderate GHSA-25v4-hrwm-qj9f, which the check does not block on.
    No code here calls mongoose. `npm update mongoose` would take 9.13.2 (2026-12-02, inside the wait, with a newer
    `mongodb`), so npm writes 9.12.3 into the lock file alone: `npm install mongoose@9.12.3 --save-exact --workspace
    apps/server --package-lock-only`, then `npm uninstall mongoose --workspace apps/server --package-lock-only`, which
    leaves ltijs's copy at 9.12.3. Three lines of the lock file change (the version, its address and its checksum),
    no manifest does, a following `npm install --package-lock-only` keeps it, and `npm ci` installs it.
  - **cross-spawn's new advisory gets D-178's exception**, to the same date, 2027-01-31: it is the same Windows-only
    command line D-178 reviewed, no code here hands cross-spawn an argument from outside, and the service, GitHub's
    runners and the development container run Linux. The fixed 7.1.2 (2026-11-29) is 5 days old, inside the 7-day
    wait; Dependabot offers 7.1.x after it, and it is taken by its usual review before the exceptions end. R-11 in
    `PROGRESS.md` covers both advisories.
- **Rejected:** an exception for mongoose too (a fix older than the wait exists inside ltijs's range); cross-spawn
  7.1.2 now (inside the wait, D-163); an `overrides` entry in `package.json` (not needed: both fixes are inside the
  ranges their parents ask for).
- **Consequences:** the runtime image carries mongoose 9.12.3, and the SBOM says so. The decisions of pull request 4
  are numbered from D-204.
- **Test:** `npm run check:audit` passes; `check:pins`, `check:lockfile` and `check:licences` pass on the new lock
  file, and `npm run sbom -- --check` on the regenerated SBOM; ltijs's launch tests run in the full gate.

### D-204 · Step 81: the pieces inside the containers are listed, four are tested in a «Kolonne», and each is offered or refused (H5P-002; amends D-123)
- **Context:** the plan of 2026-12-03 said that Memory Game and Timeline «can already be put inside a «Kolonne»
  today», and planned to test pieces and «keep or remove» them. Read again in the code, that is not so. Lumi's
  editor offers a `library` field's option only when that library is installed
  (`@lumieducation/h5p-server/build/src/H5PEditor.js`, the semantics are filtered by the installed libraries), and
  the service installs what the ten seed packages hold (`H5P-003`): each package carries its type's closure and the
  pieces its example uses (`tools/h5p-libraries/packContentTypes.mjs`). Of the 35 options of `H5P.Column` 1.22, 19
  are installed and offered, 3 are refused (`H5P.DragQuestion`, `H5P.AudioRecorder`, `H5P.Questionnaire`, D-006 and
  D-123) and 13 are not installed: Accordion, Agamotto, Chart, Collage, DocumentationTool, Essay, GuessTheAnswer,
  IFrameEmbed, ImageHotspotQuestion, ImageSlider, MemoryGame, Row and Timeline. A teacher's file from H5P.com with
  one of these is refused by name (D-195). The owner asked for Memory Game and Timeline (2026-12-02); Iframe Embedder
  and «Finn klikkpunktet» (`H5P.ImageHotspotQuestion`) are tested because they are expected to fail: the player may
  frame only the media origins HVL lists (D-125), and a hotspot is found with a pointer on a picture, the barrier
  that left out `H5P.DragQuestion` (D-006). No list says which piece each container offers; only the text-coverage
  test (`H5P-008`) notices a new reachable piece, and only for its texts. The refusal message names a refused piece
  by its machine name («H5P.DragQuestion»).
- **Decision:**
  - **First a test round, then the owner decides.** Each of the four is put inside a «Kolonne» in a test, installed
    from the pinned folder (D-078) with its semantics' defaults, and played in Chromium with six checks: (1) the
    keyboard alone, from start to finish; (2) every control has an accessible name, and axe passes, with H5P's own
    known findings held by the upstream register as for the ten types (`UD-001`); (3) 320 CSS px wide with no
    sideways scrolling; (4) the device's reduced-motion setting is followed; (5) nothing is fetched from another
    origin (`DATA-011`); (6) what it reports: a scored `answered` or none, and whether «Ting å sjå på att» lists it
    (D-200). The owner gets a table of the results with pictures in Nynorsk at 1280 and 390 px and chooses for each
    piece; the choices are recorded here as an amendment before anything is built.
  - **A piece the owner keeps is offered:** the «Kolonne» seed package installs it (with its closure), so the editor
    offers it; it gets permanent tests of the six checks, its editor texts in `nn` and `nb` (`H5P-008`, drafts for
    ALU) and a line in the help page's «Vil du setje saman fleire?» (`PROD-018`, as D-198 foresaw).
  - **A piece the owner refuses joins `EXCLUDED_SUB_CONTENT`** (`apps/server/src/h5p/semantics/removeDragQuestion.ts`):
    no container offers it in the editor, also after an administrator's package import installs it (D-041); a save
    that holds it is refused (403 `hvl:sub-content-not-allowed`); a teacher's file that holds it opens so that the
    teacher can take it out, and cannot be saved before that (D-124).
  - **The refusal names the piece as the editor does:** «Tidslinje» in `nn`, «Tidslinje» in `nb`, «Timeline» in
    `en`, from the titles H5P's own list shows (`content/h5p-tekstar/h5p-server-texts.*.yaml`), with the machine name
    only for a piece that has no title there.
  - **A register of the pieces.** One file, `tools/h5p-libraries/piece-register.json`, holds every piece that one of
    the six containers (Column, QuestionSet, CoursePresentation, InteractiveBook, InteractiveVideo,
    BranchingScenario) lists in a `library` field at its pinned version: its machine name and version, the containers
    that list it, and one status: **tested** (offered, with the tests named), **untested** (offered, not yet tested
    as a piece), **not installed** (listed, not in the seed) or **refused** (in `EXCLUDED_SUB_CONTENT`, with its
    decision). A server test works the same out from the seeded libraries and fails on any difference, and holds the
    refused entries equal to `EXCLUDED_SUB_CONTENT`; the seed's package tool reads the register to install the pieces
    the owner adds. Refusal is still enforced in one place, `EXCLUDED_SUB_CONTENT`.
  - **Offered pieces not yet tested as pieces stay offered,** as today; later steps test them a batch at a time.
- **Rejected:** offering every piece a container lists (13 untested, and some fetch from third parties); hiding the
  untested offered pieces until tested (it would refuse teachers' files and break stored activities that hold them);
  an allow-list in the editor instead of the refusal list (the same, and the refusal list already covers a hub
  install for every piece found to fail); putting an added piece into the «Kolonne» example activity (every
  accessibility test that plays the example would change with it); naming a refused piece by machine name (a
  teacher never sees that name in the editor).
- **Consequences:** libraries change only through the seed and an administrator's package import (D-041; the Hub is
  refused). The register's test covers the seed. A package import that installs a piece the register does not know
  makes the editor offer it untested; the runbook already allows an import only for a library that has been
  reviewed, and that review now includes the register. The refusal text changes from the
  machine name to the title (D-197: the browser tests are searched for it). The number of refused pieces in
  `docs/assurance/compared-with-h5p.md` follows the owner's choices.
- **Test:** `[H5P-002]` the register test (`apps/server/test/h5p/semantics/pieceRegister.test.ts`); the refusal's
  name in three languages; the four pieces' browser tests of the test round; for each piece kept, its permanent
  tests; for each piece refused, the editor and the save (`excludedSubContent.test.ts`, `contentSave.int.test.ts`).
- **Amendment (2026-12-04): the test round's results and the owner's choices.**
  - **Results** (each piece in a new «Kolonne» 1.22, Chromium, Nynorsk; the page's own `document-title` finding
    belongs to the test page, not the piece):

    | Piece | Keyboard | Names and axe | 320 px | Reduced motion | Other origins | What it reports |
    |---|---|---|---|---|---|---|
    | Minnespel (`H5P.MemoryGame` 1.3) | all four cards matched | named cards; axe: `definition-list` (its time and turn counters are `dd` without `dt`) | fits | followed (its turn and match transitions stop) | none | `attempted`, then `interacted` per turn; finished, `completed` with 1/1, no `answered`; «Ting å sjå på att» says all was right |
    | Tidslinje (`H5P.Timeline` 1.1) | no stop inside it | axe: two `color-contrast` | three bands 2 047–2 413 px wide | — | YouTube scripts and feeds, refused by the page policy, and an `eval` refused | nothing |
    | Innbygging med iframe (`H5P.IFrameEmbed` 1.0) | one stop, an unnamed frame | axe: `frame-title` | fits | — | the framed page refused (`frame-src 'none'`) | nothing |
    | Finn klikkpunktet (`H5P.ImageHotspotQuestion` 1.8) | no stop on the picture; Enter marks nothing | axe: `image-alt` (critical) | fits | not followed (a fade-in) | none | a scored `answered` with the pointer only |
  - **The owner's choices (2026-12-04):** Minnespel is **offered**; Tidslinje, Innbygging med iframe and Finn
    klikkpunktet are **refused** and join `EXCLUDED_SUB_CONTENT`.
  - **How Minnespel is offered.** `tools/h5p-libraries/piece-register.json` names it as a seed addition of the
    «Kolonne» package, and `packContentTypes.mjs` installs it with its closure there without changing the package's
    `h5p.json` or example (the rejected option above). That adds three libraries to the seed: `H5P.MemoryGame` 1.3
    (MIT), `H5P.Timer` 0.4 (its `library.json` says `pd`, public domain; its `license.txt` is the WTFPL) and
    `H5PEditor.AudioRecorder` 1.0 (MIT). The other six of its closure were already installed for the ten types:
    `FontAwesome` 4.5, `H5P.Components` 1.0 with `jQuery.ui` 1.10, and `H5PEditor.VerticalTabs` 1.3 (MIT in their
    `library.json`), and `H5PEditor.ColorSelector` 1.3 and `H5P.FontIcons` 1.0, whose `library.json` names no
    licence. Public domain, the WTFPL and MIT all fit the service's GPL-3.0-or-later (`NFR-005`); the npm licence
    check does not see H5P's libraries, so they are recorded here. Both installed
    «Kolonne» versions (1.18 and 1.22) offer Memory Game 1.3.
  - **No sound recorder in the editor.** Memory Game's two card sounds offer H5P's «record audio» tab
    (`widgetExtensions: ["AudioRecorder"]`, read by `h5peditor-av.js`). The editor's semantics hook removes that
    extension from every field, so a teacher can upload a sound file but not record one: the recorder is the
    same kind of capture D-123 refused as a piece, and it has not been tested. The editor widget stays installed
    because Memory Game names it as an editor dependency; with no field naming it, it adds no tab.
  - **Memory Game's counters stay as H5P writes them.** The `definition-list` finding is H5P's markup
    (`h5p-memory-game` `src/scripts/memory-game.js`, the status list); D-080's repairs change attributes only, so it
    goes into the upstream register (`apps/server/a11y/support/upstreamRegister.ts`) for the player, with a report
    to H5P to write.
  - **The register's form.** It is keyed by the six containers, each at its **newest installed version** (the
    version a new activity gets; the «Kolonne» package itself installs 1.18 for its example, and 1.22 comes with
    the «Interaktiv bok» package). Each container lists every piece its own semantics name, by machine name, with
    one status: `tested` (installed, and played in that container's seed example or named by a test the register
    lists), `untested` (installed, neither), `notInstalled` or `refused`. A piece that the semantics name more than
    once has one entry. Media fields of the question types (an image in a MultiChoice) are not containers and are
    left out. The test checks every status against the seed packages' contents and `EXCLUDED_SUB_CONTENT`, that
    each refused type is marked `refused` where one of the six offers it, and that each named test file exists.
  - **The refusal's name.** It comes from `content/h5p-tekstar/h5p-server-texts.{nn,nb}.yaml` (`titles`), the
    English from the same entries' `en`, which `content:check` holds equal to the library's own title; the machine
    name is used only where neither file has the piece. The H5P router's error handler gives the lookup to
    `toErrorResponse`, so every route of that router names the piece the same way.
  - **Existing content.** An activity stored before the refusal can still hold «Finn klikkpunktet» (an administrator
    could have installed it from H5P's hub), and the player plays such a row (D-124). The theme's ✓/✗ prefix for it
    therefore stays, and `test/h5p/hvlFeedbackHotspot.browser.int.test.ts` keeps testing it: since a save now refuses
    the piece, the test writes its row straight to the storage, as such an older save left it.
  - **Feedback is not by colour alone.** CLAUDE.md's rule is about marking an answer right or wrong; the game marks
    none. A found pair stays face up, both cards showing the same picture (faded, and named «Match found» to a screen
    reader, `card.js`), and a pair that does not match turns back, a movement seen without colour. So no ✓/✗ prefix
    is added; the accessibility file holds the cards' names with axe.
  - **What a finished game reports.** When the last pair is found, Memory Game sends `completed` with the score 1/1
    (`createXAPICompletedEvent`, `memory-game.js`), and the «Kolonne» then sends its own `completed` with 1/1: a
    game played to the end counts as fully right, however many turns it took. Like every H5P score it is
    formative (CLAUDE.md §1). `test/h5p/memoryGame.browser.int.test.ts` pins the statements of a game played with the
    keyboard alone.
  - **Also on a book page.** An «Interaktiv bok» chapter is a «Kolonne» (`H5P.InteractiveBook` 1.15 names
    `H5P.Column 1.22` for its chapters), so Memory Game is offered inside a book too. It has been tested in a
    «Kolonne» on its own, not in a book; the register lists it under the «Kolonne» only, because a book's own
    semantics name the «Kolonne», not its pieces.
  - **The editor's list and the help page.** `test/h5p/columnPieceList.browser.int.test.ts` opens a new «Kolonne» in
    the real editor with three of the refused pieces installed: the list offers «Minnespel» and none of the four
    refused, and Memory Game's sound fields show no recording tab. The help page's «Kolonne» entry names
    «Minnespel» as the editor's list does (`PROD-018`, `test/web/helpPageNames.test.ts`).
  - **The permanent tests of the six checks.** The keyboard, what it reports and other origins:
    `test/h5p/memoryGame.browser.int.test.ts`. Names and axe (light theme and forced colours, fresh, after two cards
    that do not match and finished), 320 px and reduced motion: `a11y/memoryGame.a11y.test.ts`, which opens the game
    from Canvas as a student. A card turns back in a 0.6 s rotation, and a click during it is lost without notice,
    so the tests' pointer steps wait for the card's own animations to end (`test/h5p/support/memoryGamePlay.ts`).

### D-205 · The Canvas picker warns about a «Kurspresentasjon» that sends no score: its summary hidden without a text field to export, or the active-surface mode (LTI-012; amends D-115)
- **Context:** D-115's table says a «Kurspresentasjon» (`H5P.CoursePresentation`) sends its root `completed` at every
  arrival on its summary slide; the Canvas picker warns, for an `assignment_selection` placement, about the three
  kinds that send no score (ImageHotspots, InteractiveVideo without a submit screen, BranchingScenario with
  `no-score`). D-198 noted the fourth: a presentation with its summary hidden sends, as a rule, none, but «a piece
  that exports answers keeps that slide, and in the active-surface mode the slide cannot be reached», so a warning
  must not read the setting alone. Read in the pinned 1.28.25's code (`dist/h5p-course-presentation.js`):
  `showSummarySlide` is false when `override.hideSummarySlide` is set and otherwise true when a slide holds a task
  with solutions; the summary slide is built when `showSummarySlide || hasAnswerElements`; `hasAnswerElements` is set
  by an element whose instance has `exportAnswers`, which among the installed libraries only
  `H5P.ExportableTextArea` («Tekstfelt som kan eksporterast») has; arriving on the summary slide reports
  `triggerXAPICompleted(score, max)` whichever made it, provided a slide holds a scored task (with none,
  `outputScoreStats` returns before reporting, `src/scripts/summary-slide.js` lines 145–149 at commit `369d140`);
  `override.activeSurface` removes the progress bar, the footer and the arrow keys, its semantics say «Summary is not
  available in this mode», and the object that updates the summary slide, the only path to
  `triggerXAPICompleted`, is made only outside that mode (`src/scripts/cp.js` lines 444–456 at commit `369d140`; both are in the built
  `dist/h5p-course-presentation.js` that `npm run h5p:fetch-libraries` writes under
  `apps/server/var/h5p-real/libraries/H5P.CoursePresentation-1.28/`). So
  a presentation in that mode never sends a root score, even when a «Gå til lysbilete» link reaches the summary
  slide. The help page already tells teachers (`help.canvasAssignmentNote`); the picker does not.
- **Decision:**
  - **Two more reasons in the picker's no-score note** (`noScoreActivities.ts`):
    - `summaryHidden`: `override.hideSummarySlide` is set (H5P reads it as true or false) and no slide holds an
      element whose `action.library` is `H5P.ExportableTextArea`;
    - `activeSurface`: `override.activeSurface` is set, whatever else is (checked first).
  - Read only for an `assignment_selection` placement, in the same query as InteractiveVideo and BranchingScenario.
    The database returns only the settings that decide (`decidingSettings`), never a presentation's or a video's
    text, since one activity may hold 4 million characters (D-126) and the picker lists up to 200. The note is tied to
    its choice by `aria-describedby`, and the activity can still be chosen.
  - The texts name the settings and the summary slide as the editor does («Skjul samandrag», «aktiv flate»,
    «oppsummeringslysbiletet»), in `nn`, `nb` and `en`, as drafts for ALU. The active-surface text says the mode never
    sends points, and suggests no change, since H5P says the mode cannot be turned off again. The help page's
    `canvasAssignmentNote` says the same and that the list warns about both.
  - **A browser probe first**, like D-115's P1: four real presentations are played and what each sends is recorded
    (summary hidden: no root `completed`; summary hidden with a text field to export: a root `completed` with a
    score; active surface: no control that moves forward; active surface with a «Gå til lysbilete» link on every
    slide: the summary slide is reached and sends no root `completed`), so the rule is shown against H5P's own code
    before the note depends on it. The probe waits for the presentation to settle (no slide moving), not for a set
    time.
- **Rejected:** reading `hideSummarySlide` alone (wrong when a text field to export brings the slide back); refusing
  to place such a presentation with points (D-115's notes inform and do not refuse); a note for a presentation with
  no task at all, which has no summary slide either (it needs a list of which pieces score, and the teacher can see
  that there is no task).
- **Consequences:** two more texts in each language. Innsikt keeps its own rule, which counts every
  «Kurspresentasjon» as able to send a root result (`apps/server/src/insight/content/activityCapabilities.ts`); its
  completed column stays empty for these, and making it say «not available» is planned next.
- **Test:** `[LTI-012]` in `apps/server/test/lti/deepLinking/noScoreActivities.test.ts` (each case, and an ordinary
  presentation gets no note), `noScoreNotice.int.test.ts` (the picker, three languages, no note without points),
  `apps/server/test/lti/pages/deepLinkPickerNoScore.test.ts` (five reasons, five texts; the summary slide named as
  the editor names it; active surface never sends), `noScoreNotice.int.test.ts` again (the picker fetches only the
  deciding settings; its «text field to export» deck also holds a scored task, without which it would send nothing),
  and the probe `apps/server/test/h5p/coursePresentationSummary.browser.int.test.ts`.

### D-206 · Step 85: documents a first-time reader can follow, comments that give their reason instead of the build's history, and a check whose allowance list only shrinks (DOC-015, DOC-016; amends D-160, D-180)
- **Context:** On 2026-12-04 the owner passed on an outside review of the documentation and agreed to an adjusted
  version of it. The readers it has in mind did not follow the build: an HVL developer, an IT security reviewer, a
  Canvas administrator, the bachelor students who take the project on. What the repository showed them:
  - the README's status was a 40-line build diary of step, session and pull request numbers and dates, with
    roundabout phrases («results that reach the server when a phone hides the page»). The routine caused it: the step
    skill told each step to update «the README's status», and D-180's test held the README and the meeting brief to
    step counts, dates and «Steps 1–n are on `main`», so each step added a sentence;
  - the README linked to a private page that nobody outside the project can open;
  - the hand-off index and the meeting brief carried the same diary (when and in which step they were written, and a
    list of pull requests);
  - code comments carried the build's history. In the comments of about 2,500 source files there were about 24
    mentions of who asked for or decided something, about 210 session labels, about 110 build step numbers and about
    360 dates;
  - the comments also held about 4,900 decision numbers. Many follow a reason, which is fine; too often the number is
    the reason, and a newcomer would have to search a log of 9,900 lines for it;
  - some file names have outlived their job: `removeDragQuestion.ts` now refuses seven kinds of piece.
- **Decision:**
  - **Two rules** in `docs/DOCUMENTATION-STANDARD.md`:
    - `DOC-015`: public documents are written for a first-time reader. They describe what is there now; terms,
      abbreviations and Norwegian words are explained on first use; a decision or requirement number follows a plain
      statement and never stands alone; no link a reader outside the project cannot open; every claim is checked
      against the code. Dated history goes only in `PROGRESS.md` and this log.
    - `DOC-016`: a code comment gives its reason in words. A decision number may follow the reason as a pointer to the
      full record, never replace it. A comment carries no build history: not who asked for or decided something, not
      the build session, step or pull request it came from, not the date it was decided or written. A date the code
      needs, such as a deadline, stays.
    - `DOC-013`'s example of a TODO's reference no longer names a session, and the leftovers check no longer accepts a
      session label as a TODO's reference.
  - **The entry pages rewritten** for that reader: the README, the hand-off index, the meeting brief, the IT pack's
    index, the server's and the web app's READMEs, and the reviewers' guide's opening and orientation. The history
    documents stay as they are: `PROGRESS.md`, this log, `docs/assurance/how-it-was-built.md`, the specs' column of
    delivery sessions (which says when a requirement was delivered) and the generated `docs/TRACEABILITY.md`.
  - **A twelfth document check, `buildHistory`** (part of `npm run doc:lint`). It counts, in code comments and in
    documents:
    - wording that a request, decision or choice was the repository owner's (the owner of an activity is a different
      thing and does not count);
    - build session labels (the storage service S3 does not count, and neither does the session column of a
      requirement's heading);
    - build step numbers (a numbered step of a described flow, such as a journey's or a login's, does not count);
    - pull request numbers;
    - a date that says when something was decided, written or checked (a deadline, an expiry or a date the code needs
      does not count);
    - a comment that holds nothing but a decision number;
    - anywhere, a link to a private `claude.ai` page (an artifact, a session, a chat, a share or a project).

    The entry pages above must have none. Every other file starts on `tools/doc-lint/build-history-allowance.json`
    with its counts of today, per form. The check fails when a file has more than its allowance, and also when it has
    fewer, so that the list is lowered in the same change: the list only shrinks, and it is empty when the clean-up is
    done. A list it cannot read fails with one line. The history documents above are outside the check. Code shown as
    code (a backtick span, a fence tagged with a language) is a sample and passes. The check judges words, not
    meaning: where they cannot tell the session S3 from the storage service, an activity's owner from the
    repository's, or a step of the build from a step of a procedure, `tools/doc-lint/README.md` names the limit, and
    review catches what it misses.
  - **D-180's test reduced** (`tools/doc-lint/test/handoffFacts.test.mjs`). The README's and the brief's step counts,
    their dates, «Steps 1–n are on `main`» and the brief's decision ranges are no longer written, so their rules go.
    Still tested: the README's count of requirements; the hand-off index's ranges of decisions, open questions and DPIA
    residuals and its count of accessibility verdicts; the audit exceptions' end dates; every file the hand-off pages
    name.
  - **The routine** (`.claude/skills/hvl-step/SKILL.md`, and a CLAUDE.md section «Writing for a first-time reader»):
    a step's history goes only into `PROGRESS.md` and this log. The README and the hand-off pages are edited in place,
    and only when what the service does, or what HVL must do, changes.
  - **A proof tool for comment-only changes**, `npm run check:comment-only -- --base <commit>`. It compares the base
    commit with the last commit as git stores them, never the working tree, so it speaks for what is pushed; it
    refuses to run while a tracked file has uncommitted changes, and when nothing changed. Each changed source file
    is reduced to its code at both commits: comments are removed, except those that steer a tool
    (`@ts-expect-error`, `eslint-disable`, `prettier-ignore`, `@vitest-environment` and the like), which count as
    code. A text the reader cannot read for certain (an unclosed string, a template it cannot follow) is compared
    whole. Markdown that the server or a test reads as data (under `content/` and in test fixtures) is compared like
    code, and YAML under `content/` and fixtures keep their code on the same lines. Other documents are listed with
    the code that names them, so their tests can be run. It fails when the code differs, on any change to a database
    migration, when the allowance list rises above the base's, and on an added, deleted or renamed file, a changed
    file mode, a link, a submodule pointer, a file that is not UTF-8 text, JSON, an image or a kind it has no reader
    for. It reads TypeScript and JavaScript, CSS, shell, Dockerfiles, YAML, Prisma schemas, SQL and
    `.env.example`.
  - **The clean-up, steps 86–94.** Steps 86–93 rewrite the comments folder by folder, then the documents still on the
    list: the reason in words where the history or a lone decision number stood, and an English gloss beside a
    Norwegian label. Step 94 renames misleading files, with a list for the owner first. Steps 86–89 share one pull
    request, steps 90–93 the next, and step 94 goes alone.
  - **The check for a comment-only step (amends D-160 and the reviewers' guide §5.2).** A step whose source changes
    the proof tool shows to be comments only gets the quick checks, the proof tool, the tools tests, `npm run build`
    for the web app and the packages, the unit tests of each changed package (some unit tests read comments as text)
    and the tests of the code the proof names for a changed document. The integration and browser suites are not run
    again here: the code they run is unchanged. GitHub runs everything on each pull request, as before.
  - **How the work is done (the owner's approval, 2026-12-04).** Helpers work in parallel; each helper that changes
    files works in its own git worktree on its own files, and the results are brought together and checked as a whole
    before a commit. Facts for the new pages are checked in the code before they are written, and a panel of readers
    new to the project and skeptics of each claim reviews the result.
- **Rejected:**
  - banning decision numbers in comments: most follow a reason and lead to the full record;
  - rewriting every comment by hand in this step: too large to review in one pull request, so it is split by folder;
  - a check without an allowance list: it would fail on hundreds of places at once;
  - keeping D-180's rules for the README: they are what made it a diary;
  - leaving the tests out of the clean-up: a test's comments are read by the next developer too.
- **Consequences:** `npm run doc:lint` runs 12 checks; the specification has 137 requirements; each clean-up step
  lowers the allowance list; the README changes only when the service or HVL's tasks change. A step's history written
  into the README, an entry page or a new code comment now fails the check.
- **Test:** `[DOC-015]` and `[DOC-016]` in the `buildHistory` tests under `tools/doc-lint/test/` (each form found in a
  sample, each legitimate use passing, a count over and under the allowance, the entry pages clean);
  the `commentOnly` tests under `tools/doc-lint/test/` and the tests of each reader there (a change of comments only
  passes; a changed line of code, a removed `@ts-expect-error`, a changed migration, a raised allowance and
  uncommitted changes fail); `tools/doc-lint/test/handoffFacts.test.mjs` as reduced.
