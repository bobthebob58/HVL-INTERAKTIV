# apps/server

## Purpose

The back end of HVL Interaktiv. It runs the H5P engine (Lumi's `@lumieducation/h5p-server` 11.0.40, an H5P server
for Node.js, with H5P Core API 1.28) for authoring and playing the ten content types, stores activities and learner
progress, signs people in through Feide (the portal) and through LTI 1.3 (Learning Tools Interoperability) launches
from Canvas, runs the pre-publish validator and the publish flow, serves the web app (`apps/web`) in its own
process, and builds teacher insight. It holds no learner names or e-mail
addresses: learners are yearly pseudonyms (`DATA-002`).

**What the server has.** `npm start` runs `src/server/main.ts`. It has:

- **Feide login** for the portal: OpenID Connect (OIDC) code flow with PKCE (Proof Key for Code Exchange), roles
  from the Feide Groups API, Redis sessions with a CSRF (cross-site request forgery) token, logout through Feide's
  end-session endpoint.
- **LTI 1.3 for Canvas** on ltijs 7 (an LTI library for Node.js): resource-link launches (a person opening an
  activity placed in a Canvas course) that land on the web app's Canvas page `/app/play` (on the H5P player
  `/lti/play` with `WEB_APP=off`), the editor inside Canvas (`/lti/edit`), the Deep Linking picker where a teacher
  chooses activities to place (`/lti/deeplink`), deployment checks, and ltijs storage on PostgreSQL. The ltik (the
  signed launch token ltijs issues) never sits in a cookie or in storage, and it is accepted only where its kind of
  launch needs it: the activity it opened, or the picker. Listing, creating, deleting, copying, downloading,
  publishing and sharing need a Feide session (D-130).
- **One `Principal`** for both entry points: who is asking (the account, the learner pseudonym, the roles, and for a
  Canvas launch the course and the activity it opened), built from a Feide session or an ltik. The H5P routes and
  the `/api` routes (me and notices, the content list, findings, publish and unpublish, sharing, archiving and
  restoring, the admin page's list and hand-over, the studio's areas, the xAPI (Experience API) ingestion, grade
  sync, insight, and `/api/docs` outside production) authenticate with it. Content files and editor uploads load
  through signed URLs from the separate files origin, which reads and sets no cookie.
- **The H5P player and editor pages** (`/h5p/play/:id`, `/h5p/edit/:id`, `/h5p/new`, and in Canvas `/lti/play`,
  `/lti/edit`) under a strict script policy (D-070). HVL's H5P theme goes into every document H5P renders, with
  the answer prefixes «✓ Riktig:» and «✗ Feil:» («✓ Correct:» and «✗ Incorrect:» in English), so feedback never
  rests on colour alone (D-072), and in-page repairs of accessibility barriers in H5P's own markup (D-080). HVL's
  language overlay replaces English texts the content types ship in their Nynorsk and Bokmål files (D-111). The real
  content types are built from their GitHub repositories at pinned commits (D-078). Every uploaded file, in the
  player and the editor, comes from a separate files origin (`SEC-004`, D-153), and uploads are scanned by ClamAV
  when `CLAMAV_HOST` is set (`SEC-006`).
- **The pre-publish validator and the publish flow** (D-073, D-074). Publishing runs the validator again on the
  server. An error blocks it unless the author acknowledges the error with a reason, which covers the same finding
  for 14 days. A save of a published activity that adds an unacknowledged error is refused (the save gate). A Redis
  write lock keeps two changes to one activity (a save, a publish, an archive or restore, a hand-over) from running
  at the same time.
- **The web app** (`apps/web`, Next.js) in the same process when `WEB_APP` is `dev` or `prod` (D-068; production
  accepts only `prod`): Express hands it every GET and HEAD request it does not answer itself, without cookies,
  tokens or the ltik, so the web app's server side never holds a credential (its pages in the browser send the ltik as
  `Authorization: Bearer` to the server's API, as every page opened from Canvas does). Its Content Security Policy allows script files from
  the server's own origin and inline scripts only with the answer's own nonce (a random value made for each answer);
  in development it also allows `eval`, which React's development tools need.
- **The læringsdesign (learning design) studio** (`src/learningDesign/`): the studio content from `content/`
  (phases, guide, patterns), creating an activity from a pattern, learning-design metadata and the planner,
  co-authors, the content bank and duplicating, and the **pedagogisk mappe** (teaching portfolio) as Markdown and as
  a PDF printed by the server's Chromium. `src/server/studioServices.ts` builds the services the studio's routes
  share. Safe editing (`PROD-013`: a change that would reset learners' saved progress is saved only after the
  teacher confirms it, or as a copy, so no learner loses work without the teacher knowing) runs as a step of the H5P
  editor's save (`src/h5p/editorSaveSteps.ts`).
- **The xAPI ingestion and the grade sync worker**: `POST /api/h5p/xapi` stores a learner's statements under the
  pseudonym (`src/xapi/`), and a background worker sends the scores of graded placements to Canvas with our own
  AGS (Assignment and Grade Services) client, with a status and retry API for authors (`src/grades/`, D-104).
- **Insight** (`src/insight/`): participation against the learner count from NRPS (Names and Role Provisioning
  Services), item difficulty, misconceptions and video engagement for one activity, version, context and period; a
  value about 1 to *k* − 1 learners is suppressed, so a teacher cannot single a learner out (`MIN_GROUP_SIZE`,
  `INS-006`), and every view and CSV download is audited.
- **Privacy operations**: the yearly purge (`src/privacy/purge/`), as a job from `PURGE_RUN_DATE` and as
  `npm run privacy:purge`; data-subject export and erasure (`src/privacy/dsr/`, `npm run privacy:dsr`); the deletion
  of audit rows older than 2 years (`src/privacy/auditRetention/`); and the database roles
  (`src/infra/databaseRolesCli.ts`, which runs `prisma/roles/`, `npm run db:roles`).
- **Limits** on requests and stored data: per person, in Redis windows shared by every node (saved states, uploads,
  new activities, copies, people search, added co-authors, planner, mappe, xAPI statements, insight views,
  grade-sync retries); per IP address on ltijs's routes and the Feide login (D-141, D-150); on what one learner's saved state, one activity's
  parameters and files and one insight view may hold; and on how much memory-heavy work runs at once (insight
  views, saved states, PDF exports, malware scans).
- **Account linking** of an author's Canvas and Feide identities, an authentication audit, a health check
  (`/healthz`), and start-up lines that give the mode and where the data lives, the memory limits (with a warning
  when they do not fit, D-134), how many reverse proxies are trusted (with a warning when production trusts none,
  D-153) and whether the PDF export works. An event-loop stall of a second or more logs a warning (D-144), and an
  uncaught exception or unhandled rejection is logged as `fatal` and ends the process with exit code 1 (D-133).

The Deep Linking picker and the friendly error pages stay server-rendered by Express, styled with the design tokens
and, when the web app runs, with the **Hjelp** (Help) header (D-067). With `WEB_APP=off`, as in the integration
tests, `/` is a server-rendered start page and launches land on `/lti/play`.

## How to run

```bash
# once
npm ci                                       # from the repository root; installs exactly what the lock file names
cp apps/server/.env.example apps/server/.env # local settings; matches docker-compose.yml
docker compose up -d                         # PostgreSQL 16, Redis 7, S3 emulator
node .devcontainer/createS3Buckets.mjs       # the server's two S3 buckets; again after every emulator restart (below)
npm run h5p:fetch-core                       # H5P core 1.28.0 + pinned editor, verified (D-027)
npm run db:generate --workspace apps/server  # Prisma client into src/generated/
npm run db:migrate                           # apply prisma/migrations
npm run h5p:fetch-libraries                  # the ten real content types from GitHub at pinned commits (D-078), into
                                             # apps/server/var/h5p-real/; a cached checkout is reused only while its
                                             # HEAD is the pinned commit
npm run seed:libraries -- var/h5p-real/packages  # install them (what the editor and the a11y suite use); the path is
                                             # relative to apps/server, where the script runs
npx playwright-core install chromium         # full Chromium for browser and e2e tests; never --only-shell: the headless
                                             # shell ignores the cookie blocking the Canvas tests rely on (D-065)

# every day
npm run boot-check --workspace apps/server   # proves the H5P engine would start (logs core 1.28 + Hub host);
                                             # needs only the fetched H5P files, no services or .env
npx vitest run --project server              # unit + integration + browser tests (need the services, Chromium)
npm run test:e2e                             # Chromium flows (D-065): cookie-less Canvas iframe launch → play →
                                             # resume, Deep Linking, portal sharing + logout, the editor in the
                                             # Canvas iframe; on the built web app with the real types: publishing
                                             # with a reason, the Canvas page /app/play with Rediger (Edit),
                                             # pattern → publish, bank copy, mappe downloads, safe-edit reset;
                                             # the full list is under "End-to-end flows" below
npm run build && npm run test:a11y           # accessibility suite (UD-030, D-079): axe WCAG 2.2 AA, keyboard, reflow, motion,
                                             # target size, lang, first-party requests; needs the built web app, the real H5P
                                             # packages and Chromium; run it on its own (about 15 min)
npm run typecheck
npm run docs:api                             # browsable API docs into docs/api/ (TypeDoc)
npm run content:check                        # the studio content in content/ loads (PED-001, D-082); no services;
                                             # with the real types installed it also checks the H5P texts (D-111)
npm run test:live                            # the live-contract seam (live/): skipped unless LIVE_* is set;
                                             # LIVE_TARGET=mock runs it against the mocks, as CI does (D-101)
NODE_USE_ENV_PROXY=1 npm run hub:check       # Hub registration and versions, on demand only (needs the Hub)

# deployment checks (runbooks in docs/ops/)
npm run libraries:check                      # the installed library folder holds no build secrets (D-110's amendment)
npm run clamd:check                          # clamd's settings, proved with the same probe as before scans
npm run pdf:check --workspace apps/server    # the PDF export's start-up probe and a sample PDF

# operations: HVL's operations staff run these where the server runs (runbooks in docs/ops/)
cd apps/server
npm run --silent privacy:purge -- --dry-run  # the yearly purge's plan (DATA-003, D-107): counts, years and dates only;
                                             # --execute from PURGE_RUN_DATE
npm run --silent --logs-max=0 privacy:dsr -- export --operator <your-feide-id> > <file>  # one learner's stored data
                                             # as JSON (DATA-008, D-108); the data subject on standard input; refused
                                             # when the output is the terminal
DATABASE_URL='<administrator URL>' npm run --silent db:roles -- roles       # the roles, once per database
DATABASE_URL='<hvli_migrator URL>' npm run --silent db:roles -- views-down  # before every prisma migrate deploy
DATABASE_URL='<hvli_migrator URL>' npm run --silent db:roles -- grants      # after it (DATA-010, D-109); each run
                                             # prints the script and the database user it ran as
cd ../..

# the whole server against the mock Feide and the mock Canvas (tools/mock-platform, D-049)
npm run mock:platform                        # terminal 1: mock Canvas on http://127.0.0.1:4100, mock Feide on
                                             # http://localhost:4200; prints the .env lines; Ctrl+C stops it
npm start                                    # terminal 2: tsx src/server/main.ts (no build step), port PORT (3000)
curl http://localhost:3000/healthz           # {"status":"ok"}, or 503 {"status":"unavailable","failing":[…]}
```

**Why the S3 buckets need a step.** The server never creates its buckets (`S3_CONTENT_BUCKET` and
`S3_TEMPORARY_BUCKET`: `hvli-content` and `hvli-temporary` in `.env.example`); its storage only reads and writes
objects, and the test beds create buckets of their own. `docker-compose.yml`'s S3 emulator (moto) keeps everything
in memory, so whenever its container starts again (after a stop, a restart or a reboot) the buckets are gone: file
uploads fail, and so does anything that reads or writes an activity's files, while `/healthz` still answers ok (it
checks only PostgreSQL and Redis). So run `node .devcontainer/createS3Buckets.mjs` from the repository root after
every `docker compose up -d` that started the emulator. It reads `apps/server/.env`, creates the buckets that are
missing, leaves the others as they are, and refuses any `S3_ENDPOINT` that is not on `localhost` or `127.0.0.1`. The
dev container runs it on every start (`.devcontainer/services.sh`; see
[.devcontainer/README.md](../../.devcontainer/README.md)).

**Pointing `.env` at the mock.** `.env.example` already holds the mock's values for the fixed ports of
`npm run mock:platform` (mock Feide client ID, mock Canvas client and deployment IDs). The mock also prints six
lines (`FEIDE_ISSUER`, `FEIDE_GROUPS_API_URL`, `FEIDE_CLIENT_ID`, `FEIDE_CLIENT_SECRET`, `CANVAS_ORIGINS`,
`LTI_PLATFORMS` as single-quoted JSON); paste them into `apps/server/.env` only if you changed ports or IDs, since
the mock checks the client IDs. Then start the server (it registers the mock Canvas from `LTI_PLATFORMS` at
start-up) and open:

- `http://127.0.0.1:4100/`: the mock Canvas home page, with a resource-link launch for a `contentId` and the
  three Deep Linking placements. The course page frames the tool cross-site, as Canvas does.
- `http://localhost:3000/`: the start page with Feide login. The mock logs in `author` unless you choose another
  user first with `http://localhost:4200/__mock/next-login?user=<key>` (users are listed in
  [`tools/mock-platform/README.md`](../../tools/mock-platform/README.md)).

Use `localhost` for the tool, not `127.0.0.1`: the tool is then on the same site as the mock Feide and on another
site than the mock Canvas, and Chromium stores the `__Host-` cookies on `http://localhost` (pinned in
`test/browser/thirdPartyCookies.browser.test.ts`).

Integration tests (`*.int.test.ts`) and the e2e tests are skipped with a warning that names the missing variables
when one of the variables listed in `test/support/services.ts` is not set (`DATABASE_URL`, `REDIS_URL`, the S3
credentials, `PSEUDONYM_SECRETS`, `FEIDE_CLIENT_ID`, `FEIDE_CLIENT_SECRET` and the three key rings); in CI
(continuous integration, `CI=true`) a missing variable fails the run instead (D-023). They start the mock platform
in-process (`test/support/appTestbed.ts`), so `npm run mock:platform` is not needed for them. The e2e tests use the
shared test database one file at a time.

## Folder structure

| Path | Responsibility |
|---|---|
| `src/server/main.ts` | `npm start`: configuration and studio content, the start-up lines (mode and where the data lives, a warning outside production, the memory limits, the trusted proxies), stale upload folders removed, clients, H5P engine, app, LTI platform sync and key re-encryption, the background jobs (cleanup jobs; the grade worker and its cleanup of `sub`, the user's ID at Canvas that an LTI launch carries; the yearly purge; audit retention; the removal of archived activities; the event-loop watch), then listen on `PORT`, then one line on whether the PDF export works with its sandbox (`pdfAvailability.ts`); `stop` waits for that probe |
| `src/server/serverProcess.ts`, `processFaults.ts` | The process around `startServer` (D-133): bad configuration or content prints its list of problems and exits with code 1; any other failed start is one `fatal` line and exit code 1; SIGTERM/SIGINT stop the server once, with exit code 0 (1 when a part did not stop); an uncaught exception or unhandled promise rejection is one `fatal` line through the logger, then exit code 1 |
| `src/server/memoryBudget.ts` | The `memory limits` start-up line (`NFR-002`, D-134): Node's heap limit, what the server may use beside it (Chromium for `PDF_MAX_CONCURRENCY` exports, a temporary folder kept in memory) and the container's limit, with a warning when the container has no limit in production or a limit below the need; numbers only |
| `src/server/proxyTrustWarning.ts` | The `reverse proxies trusted` start-up line with `trustProxy` (`NFR-006`, D-153), and a warning when production has `TRUST_PROXY=0`: behind a proxy every visitor then shares the proxy's address and one rate limit; the start is never refused for it |
| `src/server/createApp.ts` | Builds the Express app in the mount order the security rules need (see Key flows) |
| `src/server/studioServices.ts` | The læringsdesign studio's services, built once from the start-up content, the editor and createApp's shared instances: the content, the `ContentDuplicator` and the other studio services (pattern creation, learning-design metadata, people search, the mappe's Markdown and PDF); `closeStudioServices` releases those that hold a resource at shutdown |
| `src/server/gradeBridgeApi.ts` | The services behind the grade bridge's `/api` routes (the xAPI ingestion with its store, limit and stored-rows listener, and the grade-sync retry limit), built alike for the app and the test beds, since the contract's registry lists the routes (DOC-012) |
| `src/server/feideLoginWiring.ts` | The Feide login routes built from the configuration (client, transactions, account resolver, role policy) |
| `src/server/healthRoutes.ts` | `GET /healthz`: 200 when PostgreSQL and Redis answer within 2 s, else 503 with the names of the failing dependencies only |
| `src/server/eventLoopWatch.ts` | One warning line when the event loop did not run for a second or more (the whole server stood still, for example behind one long synchronous piece of work): the watch reads its own clock every 20 ms and at each check, every 10 s, so the first check after such a pause reports it once; the line holds two numbers and nothing else: how long the loop stood still and the interval it was measured within (`standstillMs`, `withinMs`) (`NFR-002`, D-144, D-153) |
| `src/config/env.ts`, `envParsers.ts` | The zod schema of every environment variable (lists, origins, key rings, `LTI_PLATFORMS` JSON); startup fails with the variable's name |
| `src/config/productionChecks.ts` | Extra startup rules for `NODE_ENV=production`: a current-year pseudonym secret exists; no pseudonym secret or ring key is readable text, low in distinct bytes or used twice; every public, Feide, Canvas and LTI platform URL is https; `WEB_APP` is `prod` (D-123); `PDF_ALLOW_NO_SANDBOX` is not `true` (D-096); no `DEBUG` or `NODE_DEBUG` (D-133); encrypted database, Redis and S3 connections, storage on the EEA (European Economic Area) list, neither `AWS_ENDPOINT_URL_S3` nor `AWS_ENDPOINT_URL`, and plain bucket names, not ARNs (Amazon Resource Names) (D-109 and its amendments) |
| `src/config/publicAddressRules.ts`, `keyStrengthRules.ts`, `httpsRules.ts`, `debugOutput.ts` | The key rules and the https rules, which production applies and which every other mode applies too when `PUBLIC_BASE_URL` is not a local address (`localhost`, a `.localhost` name, 127.0.0.0/8, `[::1]`; D-133); the debug switches production refuses |
| `src/config/connectionEncryption.ts`, `storageResidency.ts` | The production checks of D-109 (`DATA-004`): `DATABASE_URL` with `sslmode=verify-full` (or `require`, `verify-ca`), `rediss://`, an https `S3_ENDPOINT`; an AWS region or endpoint host on the EEA list in code, `hvl.no` or `sikt.no` *(verify, open question Q5 in PROGRESS.md, where every Q-number is listed)*; `deploymentLocations` (hosts and region only) for main.ts's start-up line |
| `src/config/filesOrigin.ts` | The files origin (`SEC-004`, D-110's amendment): `FILES_BASE_URL`, or `files.<host>` of `PUBLIC_BASE_URL` with its scheme and port; refused when it is the app's own host, when the app host is an IP address and `FILES_BASE_URL` is unset, and when a set `FILES_BASE_URL` is not https in production |
| `src/config/malwareScanConfig.ts` | The ClamAV rules at start-up (`SEC-006`, D-110's amendment): `CLAMAV_HOST` required in production unless `CLAMAV_ALLOW_UNSCANNED_UPLOADS`, never both; `CLAMAV_TLS` off the loopback in production (`DATA-004`); `CLAMSCAN_*` and `CLAMDSCAN_*` refused by name everywhere; `clamdSettings` for the scanner |
| `src/security/malware/` | Upload scanning (`SEC-006`): `createMalwareScanners.ts` (none without `CLAMAV_HOST`), `clamdClient.ts` (clamscan's client from our checked settings only: TCP or TLS, no local binary, no start-up test; a missing verdict is an error), `FailClosedMalwareScanner.ts` (Lumi's scanner wrapped so only `Clean` passes: `upload.file.malwareFound` or `upload.file.scanUnavailable`, both 400 and translated; a time limit for the whole scan), `ScanTurns.ts` (at most 4 scans at once per process, the free turns handed out author by author, D-143), `scanOwner.ts` (tells the scanner whose upload it scans, from the request's async context), `scanFailureReason.ts` (reason codes for the one `warn` line, never a file name or clamd's text), `ClamdSettingsProbe.ts` (proves clamd's `AlertEncrypted` and `AlertExceedsMax` before scans and keeps the result 60 s on a monotonic clock; uploads refused while not proven, D-110's amendment on the clamd settings probe), `clamdProbeStreams.ts` and `clamdProbeZip.ts` (the three probe streams, built in code around a fresh nonce), `clamdCheckCli.ts` (`npm run clamd:check`, the same probe once at deployment) |
| `src/security/keys/` | Key rings with HKDF purpose keys (D-055, D-056, D-058): stable identity hashes with rotation, AES-256-GCM encryption of secrets at rest |
| `src/auth/Principal.ts`, `principalLocals.ts` | The one `Principal` of a portal or LTI request (D-053); `sealPrincipal` refuses an LTI admin; routes read the principal from `res.locals` only |
| `src/auth/requestPrincipal.ts` | The authentication middleware of `/api` and `/h5p`: an ltik (Bearer, or the query only on the paths of `LTIK_QUERY_PATHS`: `/h5p/ajax` and `/h5p/contentUserData/…`, D-058, D-069; the pages a launch lands on read it from the query themselves), held to what its launch's pages ask for (`src/lti/ltikScope.ts`, else 403 `hvl:not-from-canvas`, D-130), or the portal session with its CSRF token |
| `src/auth/principalToH5pActor.ts` | The one mapping from a `Principal` to the H5P actor: highest role, learnerKey, Canvas course, launched activity, URL token |
| `src/auth/returnTo.ts` | Reduces an untrusted "after login" target to a local path or `/`, so login is never an open redirect |
| `src/auth/feide/` | The Feide relying party (openid-client 6, PKCE S256, `client_secret_post`), login transactions, Groups API call, role mapping, Feide ID and author profile from the claims, login completion, and the `/auth/*` routes; only a page the person opened starts a login (`loginNavigation.ts`, D-131), and the login and callback run behind a per-IP rate limit (`loginRequestCeiling.ts`, D-150) |
| `src/auth/session/` | Portal sessions in Redis behind `__Host-hvli_sid` (idle 2 h, absolute 12 h), the two cookies, opaque IDs, the synchronizer CSRF token (D-057); only a login and a logout set the session cookie: no other answer deletes the cookie of a session that is over, because an answer that arrives after a new login would delete the new session's cookie (D-249) |
| `src/auth/identity/` | Accounts found by keyed identity hash with key rotation (D-055), the one subject text for hashes and learnerKey, the one Feide ID rule with ASCII-only folding (`feideId.ts`, `asciiText.ts`, D-142), Canvas–Feide account linking for platforms with `feideLinking` (AUTH-005, D-063) |
| `src/auth/audit/` | `AuthAuditRecorder`: login, logout, author-launch and link events from fixed lists; logins, logouts and failed launches carry a keyed IP hash (D-064); `failureAuditBudget.ts` bounds the rows that failed logins and launches add (D-141) |
| `src/lti/LtiProviderFactory.ts`, `ltiRoutes.ts` | The ltijs 7 `Provider` on our router, storage, cache and logger (D-050), and the `/lti` router: ltijs routes, launch handlers, player, picker, LTI error pages |
| `src/lti/http/` | `ExpressRouterHttpHandler` (ltijs's routes on an Express router, `listen` never called), `launchPostOrigin.ts` (the last step of a launch only from our own page), `launchRequestCeiling.ts` (a per-IP rate limit on ltijs's routes) and `LtiOutboundRequests.ts` (what ltijs may ask a platform, and how; D-141), the LTI page headers (no-store, no-referrer, `frame-ancestors` from `CANVAS_ORIGINS`, plus `'self'` for `/lti/play` and `/lti/edit` and their error pages, which `/app/play` frames), the friendly LTI error pages, and `ltiErrorLog.ts` (their log line: the route pattern, status, request ID and a fixed code, never the path, the body or a client's error text; `NFR-006`) |
| `src/lti/storage/` | ltijs's `DatabaseManager` on PostgreSQL (deployment check and claim allowlist in `saveIdToken`, encrypted private keys and access tokens), the node-redis `LtiCacheManager`, record lifetimes, `LtiRecordCleanupJob` (D-052) |
| `src/lti/platforms/` | `syncLtiPlatforms` (`LTI_PLATFORMS` at start-up), `LtiDeploymentGuard`, `reencryptPlatformKeys` (D-051, D-056) |
| `src/lti/launch/` | `onResourceLink` and `onDeepLinking`, and `LtiAccounts`: the account and learnerKey of a launch (created only at a launch) |
| `src/lti/placements/` | `LtiPlacementRecorder`: one `LtiPlacement` per platform, course and resource link, with the launch's course label only when it is a course code with a digit (`courseLabel.ts`, PED-030, D-087), else null |
| `src/lti/deepLinking/` | The picker and response routes, the activities an author may place, and the content items (D-061); `formativeLabel.ts` labels a graded item's line item by `AGS_LABEL_MODE` (`LTI-013`, D-105), and `noScoreActivities.ts` says on a graded placement which activities can send no score as they are set up: it fetches the settings that decide and asks the rule in `src/h5p/scores/` (D-115, D-241); `deepLinkListRoute.ts` (`GET /lti/deeplink/list`: the picker's list region again, for an author's Deep Linking ltik in the header only, never cached), `deepLinkCreateOffer.ts` (whether «Lag ny aktivitet» (Create a new activity) shows, and whether the account is joined) and `deepLinkRequest.ts` (D-201) |
| `src/lti/play/` | `/lti/play` (the H5P player inside Canvas), `/lti/edit` (the editor inside Canvas, LTI-006 **Rediger** (Edit)) and the static page scripts under `/static/lti` |
| `src/web/` | The web app (`apps/web`, Next.js) in the server's process: loader, nonce policy, and the request contract that removes cookies, tokens and the `ltik` query before Next.js sees a request or a development-server WebSocket upgrade (D-068, D-070) |
| `src/lti/pages/` | The picker HTML, with its list region (`deepLinkPickerList.ts`, one renderer for the page and the list route) and the «Lag ny aktivitet» box (`deepLinkCreateBox.ts`, D-201); `ltiStaticScripts.ts` (where the page scripts are served). `client/`: the static page scripts `ltikLanding.js` (removes the ltik from the address bar), `deepLinkPicker.js`, `deepLinkRefresh.js` and `deepLinkListMerge.js` (the list updated in place, choices and focus kept; D-201; the picker loads these three in its head, so they run before the page is drawn and its buttons work from the moment they show, D-218), `ltijsStorageGuard.js` and `h5pStorageGuard.js` (D-050); ESLint forbids storage APIs and cookies there |
| `src/lti/ltikPrincipal.ts` | ltik → `Principal`, with the platform-active, deployment and account checks ltijs does not make (D-050, D-051) |
| `src/lti/ltikScope.ts`, `landingLtik.ts` | What a request with an ltik may reach, by its launch's kind: its own activity or the picker, and no listing, creating, deleting, downloading, copying, publishing or sharing (D-130); the ltik in a landing page's address counts only when the browser came from our own pages or just after the launch |
| `src/lti/LtiRoleMapper.ts`, `launchFacts.ts`, `ltiLocale.ts`, `ltijsLogger.ts` | LTI roles → `learner` or `author`, never `admin` (D-059); `isLtiTestUser`: Canvas's Student View test student (the `TestUser` role) is a learner whose launch facts and principal say `testUser`, so its statements are stored flagged (D-102's amendment); the launch facts (course = `launch.context.id`); UI language; ltijs's log calls through pino |
| `src/logging/` | pino logger with key-based redaction (sensitive keys, endings and Feide attributes) and pattern-based redaction of credentials and e-mail addresses in free text; an error is written by a fixed list of its fields (`errorSummary.ts`: class name, identifiers and statuses, the storage's number for the request, the places of the stack, which `stackPlaces.ts` cuts from the message), its message only when our own code wrote it, and a Prisma error by name and code only, in `err` and in `msg` (D-229). Names in free text cannot be detected, so callers never put them in messages, nor an error's message in another field |
| `src/privacy/` | Academic-year boundary, pseudonym secrets, `deriveLearnerKey` (HMAC-SHA256), `minimumGroupSize` (*k* and the mappe's two-sided suppression of aggregates, D-095; insight's own cell rules are in `src/insight/suppression/`, D-106) |
| `src/privacy/purge/` | The yearly purge (`DATA-003`, `DATA-007`, D-107 and its amendments): `RetentionPurgeJob` (hourly, on one node, lease `hvli:privacy:retention-purge`, from midnight in Oslo on `PURGE_RUN_DATE`), `purgeCalendar.ts`, `retentionPurge.ts` (plan, snapshots, deletes), `yearSnapshots.ts` with `yearSnapshotInputs.ts` (the mappe's *k*-suppressed figures per ended year, activity, course and version, written once under an advisory lock), `purgeTables.ts` (batches of 1 000 by stored `academicYear`, each delete repeating its page's filter), `purgeAudit.ts` (`purge.run`: a real run's `started` before its first change, then `completed` or `failed`; counts and years only, D-144), `purgeCli.ts` (`npm run privacy:purge -- --dry-run|--execute`); runbook `docs/ops/yearly-purge.md` |
| `src/privacy/auditRetention/` | The deletion of audit rows past 2 years (`DATA-007`, D-157): `AuditRetentionJob` (hourly, on one node, lease `hvli:privacy:audit-retention`) and `auditRetention.ts`, which calls the one database function that may delete audit rows (`prisma/migrations/20261129120000_audit_retention/`), at most 5 000 per table per call, and writes `audit.retention` with the counts only |
| `src/privacy/dsr/` | Data-subject requests (`DATA-008`, D-108 and its amendments), run by HVL operations: `dsrCli.ts` (`npm run privacy:dsr -- export|erase …`, the data subject on standard input, signals held until the audit is written), `dataSubjectRequest.ts` (one request: the operator check, the keys, then the export, the dry run's counts or the erasure, and the audit), `dataSubject.ts`, `subjectInput.ts`, `subjectKeys.ts` (every year's key and identity hash), `subjectRows.ts`, `subjectExport.ts`, `subjectErasure.ts` (learner state through our storage, not Lumi's manager), `dsrOperator.ts`, `dsrAudit.ts` (`dataSubject.export`, `dataSubject.erase`, a random request ID), `dsrFailure.ts`, `holdSignals.ts`; runbook `docs/ops/data-subject-requests.md` |
| `src/i18n/` | Server messages in `nn` (default), `nb`, `en`, and the typed `t()` lookup |
| `src/infra/` | Clients: Prisma (PostgreSQL), Redis (a command sent while the connection is down is refused at once and none is kept to send later, D-144; the client speaks protocol version 2 and tries to reconnect at most half a second apart, D-221), S3 (the endpoint only from `S3_ENDPOINT` or `S3_REGION`; the SDK's own endpoint settings are ignored, D-109; the number of connections to the storage is the named value `STORAGE_CONNECTIONS`, D-228); `LeaseRenewal.ts`, the two scripts and the renewal timer of a lease in Redis that only its holder deletes or extends, shared by the activity write lock and the library-install lock (D-222); `databaseRolesCli.ts`, the runner of `prisma/roles/` (`npm run db:roles -- roles|views-down|grants`, `DATA-010`), which refuses a database off the local host without `sslmode` `require`, `verify-ca` or `verify-full` (`DATA-004`); `BoundedGate.ts`, a few pieces of work at once per process with a short line behind them and a refusal past it (insight views, saved states; D-134) |
| `src/jobs/LeasedIntervalJob.ts`, `jobClock.ts` | A timer that does its work on one node per interval under a Redis lease (H5P temporary files, ltijs records, the grade worker and its `sub` cleanup); each tick reads the injectable clock once, and `runOnce(now)` runs one tick at a moment a test names (D-104, D-107); a job may name a first run a few minutes after the start, whose lease ends before the first regular tick (audit retention after 5 minutes, the removal of archived activities after 10; D-189) |
| `src/xapi/` | The xAPI ingestion (`LTI-011`, `DATA-012`, D-102, D-115): `xapiRoutes.ts` (`POST /api/h5p/xapi`: nobody signed in is 401 before the body is read, 64 KiB, 202), `XapiIngest` (the activity, version and launch checks of `xapiTarget.ts`, the limits of `XapiRateLimit.ts`, 120 statements a minute and 3 000 a day per person and activity (D-121), the learners `learningDataScope.ts` names (D-138), then the stored-rows listener), `xapiBatchPlan.ts` with `xapiStatementRow.ts`, `xapiRootRules.ts` (the root and gradable-result rules, also `isGradableResult` for the grade queue), `xapiReplayRule.ts`, `xapiDuration.ts`; `XapiStatementStore` (insert that skips stored IDs, the replay history); `platformContextKey.ts`, the one module that builds and parses D-103's `<platformId>:<contextId>` |
| `src/grades/` | The grade bridge to Canvas (`LTI-012`, D-104, SPEC-DEVIATION from `submitScore`): `GradeJobEnqueuer` (one `GradeSyncJob` per placement and learner for a stored gradable result in a graded Canvas placement, reopened by each new result; the `sub` only encrypted; D-104's amendment on the queue) with `gradeJobUpsert.ts`; `storedResultScores.ts` (the policy's score read at send time from the learner's stored gradable results) and `attemptPolicyScore.ts` (`best`, `latest`, `mastery` in D-115's result order); `gradeJobSend.ts` (one learner's send); `gradeJobReconcile.ts` (each run reopens a stopped job whose learner stored a newer result 15 to 1 minutes earlier); `lineItemUrlPolicy.ts` (a line item URL only on `CANVAS_ORIGINS` or the platform's own origins, https in production, no credentials; checked by the placement recorder and the worker); our AGS client (`agsClientAssertion.ts`, `AgsAccessTokens`, `AgsScoreClient`, `agsSendOutcome.ts`, `agsVocabulary.ts`); `GradeSyncWorker` with `gradeJobClaims.ts` (`FOR UPDATE SKIP LOCKED`, a 30-minute claim, one place per learner a run; a job changed during its send is due again) and `gradeSyncRun.ts`, `gradeRetrySchedule.ts` (8 attempts in 24 hours); `GradeSubjectCleanupJob` (the encrypted `sub` cleared 30 days after a job stopped, `DATA-002`) |
| `src/grades/status/` | The grade-sync status and retry API for authors (`LTI-012`, D-106): `gradeSyncRoutes.ts` (`GET /api/content/:contentId/grade-sync`, `POST …/grade-sync/retry`), `gradeSyncAccess.ts` and `gradeSyncScope.ts` (owner or co-author sees every placement, a Canvas author only the launch's course), `gradeSyncStatus.ts` (counts only, never a learner), `gradeSyncRetry.ts`, `GradeSyncRetryRateLimit.ts` |
| `src/insight/` | Teacher insight (`INS-001`…`INS-003`, `INS-005`, `INS-006`, `PROD-010`, `PROD-013`, D-106, D-115; `INS-004`, D-154): `InsightService` (one activity, version, context and fixed period: `forActivity`, and `contexts` for the picker), `buildInsightReport.ts` (the pure builder), `insightReport.ts` (the report's shape); `scope/` (`insightScope.ts`, `insightPeriod.ts`: 7, 14, 30 days or the semester from Oslo midnight, `SPEC-DEVIATION: D-106`; `activityContexts.ts`); `InsightViewGate.ts` (two views at once per process, twenty waiting, then 503 `insight.busy`, D-134); `data/insightStatements.ts` (one ordered read of `XapiStatement`; learner keys become numbers and never leave it) with `data/readInsightStatements.ts` (pages, and at most 200 000 stored statements a view, D-122); `content/` (read from the stored parameters: `questionCatalogue.ts`, every question at any depth by `subContentId`; `questionShapes.ts`, a question's text, options with the teacher's feedback, or gaps; `gapSolutions.ts`, a Blanks or DragText task's accepted answers per gap; `activityCapabilities.ts`, what the activity can send as it is set up, by the rule in `src/h5p/scores/`; `branchingDecisions.ts`, a Branching Scenario's decisions and their options, `INS-004`); `aggregate/` (`learnerAnswers.ts`, each learner's first and latest answer per question, from which `participation.ts`, `itemDifficulty.ts`, `choiceDistribution.ts`, `gapMisconceptions.ts` and `videoEngagement.ts` count; `branchingChoices.ts`, per decision the learners' first choices and how many chose again, D-154); `suppression/` (`insightCells.ts`: a value about 1 to *k* − 1 learners is `{ suppressed: true }`, a 0 is shown; `additiveGroupCells.ts`: complements in groups with a shown total, D-106's amendment on suppression); `export/insightCsvRows.ts` (the CSV's rows from the suppressed report) |
| `src/insight/http/` | The insight API (`INS-007`, `INS-009`, `INS-010`, `DATA-007`): `insightRoutes.ts` (`GET /api/content/:contentId/insight`, `…/contexts`, `…/export` as CSV, `…/findings`; sign-in, View, the reader, then a limit of 60 a minute per person in `InsightRateLimit.ts`), `insightAccess.ts` (owner and co-authors every context; a Canvas author the launch's course only, where the activity is placed; learners and admins none), `insightView.ts` (the strict query), `insightAudit.ts` (`insight.view`, `insight.export`, before the answer), `insightCsvText.ts` (RFC 4180, a formula guard, the formative notice), `insightFindingsAnswer.ts`; `insightApi.ts` builds the services, which createApp passes to `apiRouter` |
| `src/lti/nrps/` | The NRPS learner count (`LTI-008`, `INS-001`): `NrpsLearnerCounter` (after a launch's redirect, in the background, at most once per course and hour; only the number is kept), `nrpsRosterRead.ts` (the full Learner role URI, pages of 50, one new token after a 401), `activeLearners.ts`, `NrpsLearnerCountStore.ts` (the count under D-103's key, the fresh mark), `nrpsTokenCache.ts`, `nrpsServiceUrl.ts` (the roster URL must pass D-104's origin rule: `CANVAS_ORIGINS` or the platform's own, https in production; a refused URL asks for no token, D-106's amendment), and `nrpsServices.ts`, which main.ts wires to the launch with those rules |
| `src/h5p/H5pConfigFactory.ts` | H5P config: Core 1.28, hub-api.h5p.org, 50 MB / 200 MB limits, allowlist (no `svg`, D-155), finished data off, 5 s state saves; only harmless stored settings survive loading |
| `src/h5p/createH5pRuntime.ts` | Builds the whole engine once: config check, storages, permission system, the file-type sniffer as the one file check, URL generator, editor, player, guard |
| `src/h5p/H5pEditorFactory.ts`, `H5pPlayerFactory.ts`, `h5pAssets.ts` | Every engine option HVL depends on: F1, a local ID for the Hub made from the site UUID, so that it follows the installation once that is known, and F3, the two Core 1.28 scripts that h5p-server leaves out of its editor list (spec 01 §1 explains F1 to F3; Lumi lists every core style itself, and a file named twice would load twice); the picture tool's script `libs/cropper.js` loaded as a file, since the page policy refuses H5P's on-demand load of it (D-153); language fallback and HVL's language overlay; renderers; the editor's `alterLibrarySemantics`, which removes Drag and Drop (`H5P.DragQuestion`) because its free dragging on a picture is a barrier for keyboard, switch and screen-reader users (D-006), then `H5P-010`'s English video guidance. The player refuses render options that skip the View check |
| `src/h5p/HvlUrlGenerator.ts`, `contentFileGrants.ts` | H5P URLs with the request's ltik or CSRF token (URL-encoded), and signed content-file grants (`URL_SIGNING_KEYS`, 12–13 h) in the player's `contentUrl`, on the files origin (D-058, D-110's amendment); the editor's saved files and an author's fresh uploads have their own grant purposes (`editor-file-url`, `temporary-file-url`) and are on the files origin too, at `/h5p/editor-files/…` and `/h5p/uploads/…` (D-153) |
| `src/h5p/HvlH5PEditor.ts`, `HvlTop10ContentTypeFilter.ts`, `saveAdmission.ts`, `editorSaveSteps.ts`, `wholeSave.ts`, `permissionCheckedExporter.ts`, `semantics/` | A straight quote in a title shown as ” in the player (`semantics/titleQuotes.ts`, D-232); the empty list of submit screens left out of a video in a played «Kolonne» (Column), so that the Kolonne sends the score of its other tasks (`semantics/emptySubmitScreens.ts`, D-241); the ten types, the excluded pieces and the sound recorder taken out of the editor's choices (`semantics/excludedEditorChoices.ts`), sub-content policy, save order (`editorSaveSteps.ts`, with the learner-state step of PROD-013), the save that stores an activity with all its files or changes nothing (`wholeSave.ts`; `saveLease.ts` lets its last write confirm the lease; `SaveNotStoredError.ts` is its fault in the log, D-230), the list of pieces a stored save left without their file (`lostFiles.ts` finds them, `lostFileMessages.ts` names them for the author, D-237), package import rules, the Download-checked exporter, which opens each file of a package when the archive reads it and closes every file it opened (`packageFiles.ts`, `packageFileStream.ts`; `PackageFailedError.ts` is the fault of a package that could not be completed, with one word for the log that says why, D-227; `faultReason.ts` finds that word for both errors) |
| `src/h5p/scores/` | Which activities can send no score as they are set up, and why (`LTI-012`, `INS-001`): `noScoreReason.ts` (one answer per type), `columnScore.ts` (a «Kolonne» needs one piece that can report a score; the types are those of the installed Column library), `coursePresentationScore.ts` (summary slide hidden, or active-surface mode, D-205) and `videoSubmitScreen.ts` (D-241). Used by the Canvas picker and by Insight |
| `src/h5p/savedFilePathGuard.ts`, `pasteSourcePaths.ts` | Before Lumi writes a save: a `../<id>/<file>` path needs a source the saver may duplicate (403), and every file path must be one the storage accepts (400) (D-092). The path of a pasted piece that was copied and pasted again, `../<id>/../<other id>/<file>`, is first rewritten to the innermost activity, the one Lumi copies from (D-248) |
| `src/h5p/HvlPermissionSystem.ts`, `permissions/`, `permissionSystemGuard.ts`, `HvlH5pUser.ts` | Who may do what (`H5P-006`, with D-060 for launched activities), the actor's account and state views (D-036), and the start-up check that every Lumi component uses it |
| `src/h5p/HvlTranslationCallback.ts`, `h5pTranslationResources.ts` | Lumi's strings in nn → nb → en (`H5P-008`) |
| `src/h5p/languageOverlay/`, `storage/LanguageOverlayLibraryStorage.ts`, `semantics/editorSemanticsHook.ts` | HVL's language overlay (`H5P-008`, `H5P-010`, D-111): `languageOverlay.ts` (the edits per library version and language, as the content loader builds them), `semanticsPath.ts` (a path such as `steps[].proceed` against the library's own `semantics.json`; a language file's fields are positional), `applyLanguageOverlay.ts` (sets defaults, labels, descriptions and `libraryStrings` on a copy; an entry whose `en` no longer matches is skipped; gaps filled with `{}`, never `null`), `overlaidLanguageFile.ts` (the base file Lumi would serve: nn → nb → en → `{}`); `LanguageOverlayLibraryStorage` wraps the language-fallback library storage (nn → nb → en, D-046) in the editor and the player and answers only `language/nn.json` and `nb.json` of a listed version, everything else passed through (`UPSTREAM:` Lumi's `alterLibraryLanguageFile` drops `libraryStrings`); `editorSemanticsHook.ts` is the editor's one `alterLibrarySemantics` hook: it takes the excluded pieces and the sound recorder out of every form, then sets the English Panopto guidance on the listed video fields. The texts are in `content/h5p-tekstar/`, drafts until HVL's language advisers and ALU (HVL's unit for the development of learning and teaching) review them (open questions Q2 and Q17); activities keep the texts they were saved with |
| `src/h5p/libraries/` | Package manifest and version checks, library audit, the offline seeder (`seed:libraries`; `seedOrder.ts` installs each package after the ones that carry the libraries it needs, and refuses the folder before the first install when no such order exists, D-232); the build-secret scan (`libraryBuildSecrets.ts`, the rules the bundle tool loads too; `librarySecretFindings.ts`; `packageSecretScan.ts` for a package's library folders on the seed and admin-import paths; `installedLibraryScan.ts` and `libraryStorageCheckCli.ts`, `npm run libraries:check`, for an installed library folder; D-110's amendment on the build-secret scan); `packageContentFileTypes.ts`, which refuses an imported package whole, with the file's name, when a file under `content/` is an SVG or of a type outside the list (`SEC-001`, `SEC-002`, D-155); `contentFileReferences.ts`, which refuses content that points outside `content/` or uses a folder as a file; `lumiContentCheck.ts`, which sets aside Lumi's own answer that a file's first bytes do not match its name, for text files only, because our check runs straight after it and reads more of the file (D-232); `packageLibraryCheck.ts`, which refuses an author's package when a library it needs is not installed, and an administrator's when a library its `h5p.json` lists is neither in the package nor installed |
| `src/h5p/render/` | `editorIntegration.ts` (the editor's file URLs with their grants on the files origin, and `crossorigin` `anonymous` as on the player page, D-153); our player page with script-safe JSON in an inert data block read by `client/h5pIntegration.js` (D-040, D-070); `xapiBridgeConfig.ts` gives a learner's page, and only a learner's, the xAPI bridge's scripts, its inert configuration block `#hvl-xapi-bridge` and `reportingIsEnabled` (D-102, D-115); the LTI player puts its two page scripts first; the editor page's boot scripts in `client/`: `editorFieldReveal.js` and `editorFields.js` («Gå til feltet» (Go to the field), titles included), `editorSaveRequests.js` (load, save, copy), `editorDialog.js` (the modal question both save dialogs are built with), `editorSaveChoice.js` (the question when a save would reset learners' progress, `PROD-013`, D-093), `editorOutdated.js` (the question when somebody has saved since the form was opened, D-248), `editorSaveAnswers.js` (asks what a refused save asks and sends it again with the answers), `editorUnsaved.js` (knows whether the form holds unsaved work, so that the browser asks before the page is left, D-248), `editorFormValues.js` (reads the form's values and says whether two readings hold the same work), `editorLostFiles.js` (the notice about files that no longer exist, D-237), `editorErrorList.js` (the list of errors after a refused save), `editorStatus.js` (the status line and the link to sign in: what a refused save said stays until the next save, D-249), `editorSession.js` (lets the same person save the open form after a new login, and says who is signed in when a save is refused for it, D-249), `editorTypeRequests.js` (follows H5P's requests for content types: one that is refused is sent again after the same person's new login, and a save always ends, D-249), `editorTypeChoices.js` (an answer with a content type acts only for the author's newest choice in its place, D-249), `editorStart.js` (starts H5P's editor and says when it can save: «Lagre» (Save) stays disabled, with «Opnar aktiviteten …» (Opening the activity …) in the status, until H5P has built the form) and `editorPage.js` |
| `src/h5p/hubCheck.ts` | `hub:check`: registration and Hub versions, on demand only (D-041) |
| `src/http/` | `createH5pRouter`: public client files, then 404 on the paths of the grant-checked files (only the files origin serves them, D-153), then `h5pAuthenticate`, the AJAX, state, content, player and editor-page routes (`/h5p/edit/:id`, `/h5p/new`), and the translated error handler; `editorView.ts` (the Edit check, then the editor page with grants, shared by portal and Canvas); `securityHeaders.ts` (headers of every response), `h5pPageCsp.ts` (the strict policy of the pages that run H5P, D-070), `authErrors.ts` (one status and message per refusal code), `refusalDetails.ts` (what a refusal carries beside its code: findings, missing files, or the fingerprint of the stored activity); `sendStream.ts` (sends an uploaded file or a content type's file and closes it, also when the reader has left, D-226; `src/h5p/libraryFileStreams.ts` gives a content type's file that is opened to be sent an error listener from its opening); `routes/packageDownloadRoutes.ts` (an activity as a `.h5p` package, written to a stream of its own and sent with `sendStream.ts`, D-227) |
| `src/http/filesOriginRouter.ts` | The files origin's own router (`SEC-004`): mounted by `createApp` right after the request log and the base headers, before the session, LTI, Feide, `/api` and `/h5p`; for the files host it serves only `GET`/`HEAD` of `/h5p/files/<grant>/<contentId>/<file>` (the player's), `/h5p/editor-files/<grant>/<contentId>/<file>` (the editor's) and `/h5p/uploads/<grant>/<owner>/<file>` (fresh uploads), each to its own kind of grant (`grantedFileRoutes`), and the CORS preflight for the app origin (no credentials); every answer with the sandbox policy and `nosniff`, no cookie read or set, everything else 404; the app origin answers those paths (`GRANTED_FILE_PATHS`) with 404 (D-153) |
| `src/http/h5pRouteLimits.ts`, `addressRequestCeiling.ts`, `requestBodies.ts`, `routes/stateSaveGate.ts` | The request limits of the H5P routes: per person in Redis (state saves per activity, uploads and packages, new activities; D-120, D-128), 429 `hvl:rate-limited` with `Retry-After` before the body is read; the shared per-IP rate limit that the LTI and Feide login routes use, keyed by the address's keyed fingerprint (D-141, D-150); the body parsers' sizes; eight state saves at once per process, two hundred waiting (D-134) |
| `src/http/requestLog.ts` | The request log (`NFR-006`, D-109's amendment): mounted first, an `X-Request-Id` on every response (a UUID or 32 hex digits from the proxy, else a new UUID) and one `request` line per response with the route pattern, never the URL, query, headers, user or IP |
| `src/http/pages/` | Server-rendered pages with an escaping `markup` template, the friendly message page, the server's own start page `/` (only with `WEB_APP=off`) and the HTML 404 page (D-048, D-066), all with a first-party policy (`portalPageCsp`, DATA-011); `helpLink.ts` gives them the header with **Hjelp** when the web app runs (UD-013, D-067) |
| `src/http/api/` | The `/api` router (`apiRouter.ts`): `GET /api/me`, `PUT /api/me/notices/:noticeId`, the content list and detail, findings, publish and unpublish, sharing, the studio's areas (`studioRouter.ts`), archiving and restoring (`contentArchiveRoutes.ts`: `GET /api/archived-content`, `GET /api/content/:contentId/canvas-courses`, `POST …/archive`, `POST …/restore`), the admin page (`adminRoutes.ts`: `GET /api/admin/content`, `POST /api/admin/content/:contentId/owner`, `GET /api/admin/people`), and `/api/docs` outside production; the xAPI, grade-sync and insight routes come from their own folders; bodies are checked with `@hvl-interaktiv/api-contract` (DOC-012, D-074, D-075, D-077) |
| `src/content/` | The publish flow: acknowledgement coverage (14 days), stored-content validation, `ContentPublisher` (one conditional transaction with audit), `PublishedSaveGate` (the gate on saves under the write lock; the version is raised by the editor's structural saves, D-093), `contentFingerprint.ts` and `ContentOutdatedError.ts` (a form that is older than the stored activity is refused with 409 `hvl:content-outdated` until the author has chosen, `PROD-013`, D-248), access from the H5P-006 matrix, content summaries (D-074) with the minutes and purpose learners see (PED-032); `ContentWriteLock.ts` (the Redis lease every change to one activity holds: a save, a publish, an archive or restore, a removal or a hand-over; renewed while the work runs, D-179); archiving instead of deleting (`PROD-016`, D-181): `ContentArchiver.ts` (the owner or an admin archives an activity, which hides it everywhere at once and keeps everything stored with it, or restores it within 30 days), `archivedContent.ts` (the owner's «Arkivert» (Archived) list and the number of Canvas courses an activity was opened in), `ArchivedContentRemovalJob.ts` (removes activities archived 30 days or more ago: ten minutes after the start, then hourly, on one node) and `ContentDeleter.ts` (one removal under the write lock, audited) |
| `src/admin/` | The admin page (`PROD-017`, D-182), so that a teacher who leaves HVL does not keep their activities: `adminPrincipal.ts` (only a portal session with the admin role: nobody signed in is 401, a portal session without the role 403; an ltik never reaches it, because no admin route is on the list of routes an ltik may reach (`src/lti/ltikScope.ts`), so it gets 403 `hvl:not-from-canvas`), `adminContentList.ts` (every activity, live or archived, with its owner's display name, 50 a page, searchable by title or owner) and `ContentHandOver.ts` (an admin hands an activity to a colleague the co-author search can find, under the write lock, in one audited transaction) |
| `src/validation/` | The pure pre-publish validator (UD-020, D-073): shape-based walk (`contentWalker.ts`), htmlparser2 rich text (`richText.ts`), one rule per file in `rules/` (11 V-* UD-021 rules, V-PLACEHOLDER for pattern guidance and missing media (PROD-001, D-086), V-VID-SOURCE for a video whose first file lies where the page will not play it from (DATA-011, D-196; `videoSources.ts` finds the video fields), 11 PED-H* hints), messages in `locales/`, `validateContent` / `createContentValidator`, `activityLanguage` |
| `src/config/validationContext.ts` | Loads `content/laeringsdesign/hint-thresholds.yaml` (zod) and `CAPTIONED_MEDIA_ORIGINS` once at start-up; a bad key stops the server |
| `src/learningDesign/collaboration/` | Collaboration (PROD-007, D-090–D-092): `staffEligibility.ts` (the one rule for HVL staff authors: who may be found, added, read the bank and copy through it, and the 13-month `coAuthorSearchableAt`), `PeopleDirectory.ts` with `PeopleSearchRateLimit.ts` (name search with escaped wildcards, exact Feide-ID lookup by the login hash, 30 searches a minute per person), `PersonRateLimit.ts` (the Redis window the per-person limits count in) and `CopyRateLimit.ts` (20 copies in ten minutes per person, built with the H5P runtime and counted by the duplicator), `coAuthorRequests.ts` and `coAuthorChanges.ts` (who may list, add and remove co-authors; the change and its audit, at most 20 on one activity; an owner's adds are counted, at most 120 in ten minutes over all their activities, D-231), `contentBank.ts`, `bankListingWrites.ts` and `bankEntries.ts` (the owner's listing with the consent version, the clearing on unpublish and private, the bank list), `sourceAttributionReader.ts` (a copy's source and author for its editors), `duplicateRules.ts` (the pure "may copy" table), `ContentDuplicator` (`duplicate` and «Lagre som ny versjon» (Save as new version)'s `saveAsCopy` with `copyLibraryChoice.ts` and `copyFormFiles.ts`, which looks for the form's files first and refuses the copy with `FilesGoneError.ts` when one is gone everywhere, D-237: paste-source rewrite, own copies of names Lumi will not copy, a check of the stored copy, removal of anything half-made, then attribution, learning-design data and audit in one transaction) |
| `src/learningDesign/safeEditing/` | Safe editing (PROD-013, D-093): `structureSignature.ts` (pre-order walk of the sub-content nodes) with `nodeShapes.ts`, `leafShapes.ts`, `containerShapes.ts`, `answerMarkup.ts` and `statelessLibraries.ts`; `structuralChange.ts` compares two signatures; `LearnerStateGate` (the editor's step: 409 `hvl:learner-state-reset-needed` before Lumi's save, and asked again just before the parameters are written; the reset and version raise commit with that one write through `h5p/storage/learnerStateResetWrite.ts`, else `PrismaLearnerStateStore` right after it); `contentVersionOnPages.ts` (the version in every player page's state URL); `saveChoiceMessages.ts` (the save dialog's texts, in the editor page's config, with what the status region says while a reset or a copy runs); `saveOutdatedMessages.ts` (the texts of the dialog for a form that is older than the stored activity, D-248); `resetNeededWording.ts` (the 409 in Canvas's words: reset or cancel, D-098) |
| `src/learningDesign/http/` | The studio's `/api` areas, one router each, mounted by `studioRouter.ts` from the same `StudioRouteDeps`: `studioContentRoutes.ts` (public: `GET /api/studio`, `/api/studio/guide/:locale`, `/api/studio/patterns/:patternId`, shaped by `studioContentAnswers.ts`), `patternRoutes.ts`, `learningDesignRoutes.ts` (portal authors: `GET`/`PUT /api/content/:contentId/learning-design` after the Edit decision, `GET /api/learning-design/course-codes`, `/outcomes?courseCode=`, `/planner?courseCode=`), `collaborationRoutes.ts` (portal authors: `GET /api/people?q=`, `GET`/`POST /api/content/:contentId/coauthors`, `DELETE …/coauthors/:userId`, `GET`/`PUT`/`DELETE …/bank`, `GET /api/bank`, `POST …/duplicate`), `mappeRoutes.ts` (portal authors: `GET /api/mappe/activities`, `/api/mappe/criteria-sets`, `POST /api/mappe/preview`, `/api/mappe/export?format=md|pdf`, the file answers in `mappeAnswers.ts`); an area registers routes only, with its middleware on each route; `studioPrincipal.ts` (`requirePortalAuthor`: the portal-only areas refuse a signed-out request and a Canvas ltik with 401, a portal learner with 403) |
| `src/learningDesign/content/` | The studio content loader (PED-001, D-082): `loadStudioContent` reads `content/` once at start-up (phases, references, and the guide, pattern and mappe sections), strict zod, frozen; `yamlContentFile.ts` is the YAML reader with file, line and key in every problem (also used by `validationContext.ts`); `contentCheckCli.ts` is `npm run content:check`, which also checks the pattern skeletons against the pinned libraries (`installedLibraries.ts`); the patterns (PED-010, PED-011, D-084): `patternContent.ts` loads `patterns/<id>/` through `patternFolder.ts` (`pattern.yaml` in `patternYaml.ts`, skeletons in `skeletonFile.ts`), with `patternTokenChecks.ts`, `patternCitations.ts` and `skeletonLibraryChecks.ts` (versions, keys the semantics do not define, and field limits, along `skeletonFieldWalk.ts`); `patternAccessors.ts` gives the routes cards, pages and skeletons; the guide (PED-002, D-083): `guideContent.ts` loads `guide.{nn,nb,en}.md` (optional until written; parity and markers in `guideParity.ts`) into a closed node tree with `guideMarkdownTree.ts` (markdown-it tokens only, `guideMarkdownParser.ts`, `guideBlockNodes.ts`, `guideInlineNodes.ts`), which also builds each pattern's `whyItWorks` (`patternProse.ts`) |
| `src/learningDesign/metadata/` | Learning-design metadata and the planner (PED-030, PED-031, D-087, D-088): `LearningDesignStore` (read; full replace with the `updatedAt` precondition, 409 when stale, `patternId` kept; the author's course codes and outcomes; the planner), `learningDesignRecord.ts` (rows ↔ contract), `outcomeIdentity.ts` (D-087's identity and the category order), `authorScope.ts` (own and co-authored), `authorCourses.ts`, `plannerSource.ts` and the pure `plannerGrid.ts` (rows, cells, the two gap rules, untagged), `learnerInfoFields.ts` (the minutes and purpose learners see, PED-032) |
| `src/learningDesign/content/h5pTexts*.ts` | The H5P texts' part of the content (`H5P-008`, `H5P-010`, D-111): `h5pTextsYaml.ts` (the strict schema of `content/h5p-tekstar/`: plain text, no `<`, `>` or straight `"` in HVL's texts, no prototype keys), `h5pTextsContent.ts` (loads the three files or none, builds the overlay; `loadLanguageOverlay()` for engines built without the start-up's content), `h5pTextsLibraryChecks.ts` (`content:check` against the installed libraries: version installed, path or string exists, `en` still the library's English, guidance only on video fields of a library without an English language file; `installedLibraries.ts` gives `languageFileOf`) |
| `src/learningDesign/content/mappe*.ts` | The pedagogisk mappe's content (MAPPE-002, D-094): `mappeContent.ts` (all six files or none: no portfolio yet), `mappeTemplateSource.ts` (front matter and comments removed with their lines kept; raw HTML and images refused), `mappeTemplateSegments.ts` (cut at the marker lines), `mappeTemplateTags.ts` (Mustache's spans read, never changed, against the allowlist), `mappeValuePlaces.ts` (no value in code, a link address, straight after `\`, `<` or `]`, or after a table line), `mappeTemplateParity.ts`, `mappeCriteriaFile.ts` and `mappeCriteria.ts` (the sets merged across nn, nb and en) |
| `src/learningDesign/mappe/` | Making the pedagogisk mappe (MAPPE-001–003, D-094, D-095): `mappeVariables.ts` (the names a template may use), `MappeService` (the service: picker list, criteria sets, render), `mappeActivitySource.ts` (own and co-authored rows only), `mappeFindings.ts` (UD-021 findings with the reasons given), `activityResults.ts` (`ActivityResultsSource` and the aggregates), `storedActivityResults.ts` (the real source: the stored learning data), `learnerSummaries.ts` (only groups of at least *k* learners per course, version and semester, D-095's amendment on the stored results) and `resultSemesters.ts`, `mappeView.ts` and `mappeActivityView.ts` (every key, text only, placeholders), `mappeFormat.ts`, `mappeBlocks.ts` (reader's guide, references), `mappeRender.ts` (Mustache with `markdownEscape.ts`, two renders), `mappeWordCount.ts` |
| `src/learningDesign/mappe/pdf/` | The PDF (MAPPE-004, D-096): `mappeHtml.ts` (semantic HTML, header scopes, no images, token style; headings keep their space where they wrap, so the outline reads as the heading), `SharedChromium.ts` (lazy shared browser, D-096 launch options, restart after a crash, `discard` of a stalled browser), `PdfSlots.ts` (per process and one per person), `PdfRenderer` (isolated context per export, one time limit from opening the context, a late context closed, a bounded context close so a hung browser frees its slot, a browser that does not open or close a context in time replaced, 503s, `close()` at shutdown), `pdfAvailability.ts` (the start-up probe: one line with `pdfAvailable`, `pdfSandbox` and a reason code, D-110's amendment) and `pdfCheckCli.ts` (`npm run pdf:check`: the probe and a sample PDF, for the image's smoke test) |
| `src/learningDesign/patterns/` | Creating an activity from a pattern (PROD-001, D-085): `PatternCreator` (choice, build, save through HvlH5PEditor, metadata, clean-up, and `availability` for the catalogue: a skeleton that cannot be built is unavailable, logged once by `patternBuildFailures.ts`), `patternActivityBuild.ts` (tokens, localised `semanticDefaults.ts`, fresh `subContentIds.ts`), `patternLibraries.ts` (every library the result names is installed, else 409), `skeletonTokens.ts` (`{{token}}`s, shared with the content check) |
| `src/http/pages/assets/`, `pageAssetRoutes.ts` | The server pages' stylesheets at `/static/pages/` (token CSS, D-067): `serverPages.css` (also on the editor's outer page), `serverChrome.css` (skip link and Hjelp header) and `editorSaveChoice.css` (the editor's two save dialogs and their backdrop) |
| `src/h5p/coreVersionCheck.ts`, `h5pServerInit.ts`, `bootCheck.ts` | Refuse to start when the fetched core files are not API 1.28 |
| `src/h5p/h5pStorage.ts` | Builds every storage adapter from the clients (the `H5P-004` table) |
| `src/h5p/storage/` | The adapters: content (PostgreSQL + S3; a file name the store would refuse to write, such as one with a NUL byte, is "not found" before the database, `storableFileName.ts`, D-110's amendment), temporary files (in S3), settings (Redis), libraries (a shared folder, with what was read kept in memory for five minutes and in at most 10 000 entries, `libraryStorageFactory.ts`; `ReinstallableLibraryStorage.ts` counts a folder without `library.json`, which an install that was cut off can leave, as no library, names it in the log once, and removes it just before the same library is installed, D-232, D-238; an activity that needs a missing library is refused by `src/h5p/libraries/neededLibraries.ts`; with the nn → nb fallback, and HVL's language overlay over it, D-111), learner state (PostgreSQL, by pseudonym; `learnerStateYear.ts` carries the key's academic year from the state route into the write, D-107's amendment), and `RedisLeaseLock.ts`, the lock Lumi takes around a library install: a caller that cannot get it is refused and its work never runs, the lease is renewed while the work runs, and trouble with Redis is an error the caller gets (D-222); `storedFilePieces.ts` and `piecewiseStream.ts` read a stored file from S3 in pieces, the next one only when its reader has taken the one before, so a reader who waits keeps no connection to the storage, and every piece must be of the first piece's version, or the read ends with `StoredFileChangedError.ts` (D-228); `newActivityRemoval.ts` removes a new activity whose first save failed, also when the file storage is what failed (D-230) |
| `src/h5p/jobs/` | `TemporaryFileCleanupJob`: every 5 minutes, once per interval across all nodes, deletes uploads older than twelve hours (`UPLOAD_LIFETIME_MS`, D-230), also those a save has copied, because an open form can name an upload again at its next save (D-233). `RemovedFileCleanupJob`: ten minutes after the start and then every hour, on one node, deletes the files saves have removed from their activities 25 hours ago or more, under each activity's write lock; an activity that fails is logged with its ID and tried again at the next run (D-235) |
| `src/security/zipEntryGuard.ts` | Rejects zip-slip, absolute paths, symlinks and oversize packages before extraction |
| `src/security/FileTypeSniffer.ts`, `sniff/` | Refuses files whose bytes do not match their extension (`SEC-002`); a `.json` file is checked in portions by `sniff/jsonFileCheck.ts` and `sniff/jsonSyntax.ts`, with the answer of `JSON.parse` and nothing parsed into memory (D-143) |
| `src/security/ContentFileHeaders.ts` | Content-Type, `nosniff`, a sandbox Content Security Policy (CSP) and disposition for every user file (`SEC-004`, D-045), the second defence behind the files origin |
| `prisma/schema/*.prisma` | Database schema, one file per domain; described field by field in `docs/privacy/DATA-INVENTORY.md` |
| `prisma/migrations/` | Generated SQL migrations, with hand-written parts commented in their files: CHECK constraints Prisma cannot express (in `20261021195646_init` and `20261030194004_s6_grade_bridge_insight`), steps that fill or remove existing rows, and the audit-retention function (`20261129120000_audit_retention`); `20261030194004_s6_grade_bridge_insight` adds the grade bridge's and insight's columns (`orphaned`, `nextAttemptAt`, `attemptId`, `resultAt`, `terminalAt`, `academicYear`, `InsightSnapshot.contentVersion`) and the platform-scoped context checks (D-103, D-107), proved by `test/db/s6Schema.int.test.ts`; `20261104220000_s6_test_user_statements` adds `XapiStatement.testUser` (D-102's amendment) |
| `prisma/roles/` | D-109's database roles as plain SQL (`DATA-010`): `01-roles.sql` (the administrator, once per database), `00-views-down.sql` and `02-grants.sql` (`hvli_migrator`, around every `prisma migrate deploy`): the app reads and writes rows and only appends to the audit tables; analytics reads the view `analytics.insight_snapshot` only; runbook `docs/ops/database-roles.md`. For migration authors: the view reads `InsightSnapshot.*` and `H5PContent.mainLibrary`, so a migration that retypes or drops one of them runs in a deployment only after the migrate step's `views-down`, and `grants` builds the view again |
| `h5p/core`, `h5p/editor` | H5P client files, fetched and verified; not in git |
| `src/generated/` | Generated Prisma client; not in git |
| `test/` | Vitest tests (`vitest.config.ts`, the root run's `server` project, one file at a time); titles start with the requirement ID, e.g. `[DATA-002] …` |
| `test/fixtures/` | Files tests read as input, some faulty on purpose (tiny H5P libraries, validator content, studio content, recorded xAPI statements); see [test/fixtures/README.md](test/fixtures/README.md) |
| `test/load/` | The load bench of `NFR-001` (`loadBench.ts`, in a database of its own from `loadDatabase.ts`), which `tools/load` drives with k6 |
| `test/lint/` | The proof of the lint rule against slow patterns (`slowPatterns.test.ts`, D-127) |
| `live/` | The live-contract seam (D-101's amendments): the facts the mock Canvas and mock Feide assume, as checks that run against ALU's test Canvas and real Feide, or with `LIVE_TARGET=mock` against the mocks (CI); outside the root Vitest projects, run with `npm run test:live`; see [live/README.md](live/README.md) and the students' [hand-off index](../../docs/handoff/README.md) |
| `test/support/appTestbed.ts`, `ltiLaunchDriver.ts`, `gradeBridgeInputs.ts` | The whole app on a real port with the mock platform pointed at it (with the grade enqueuer as main.ts wires it, and the NRPS counter when asked), and an LTI launch through the real ltijs routes without a browser |
| `test/support/roleDatabase.ts`, `freshDeployment.ts`, `serverCli.ts` | A throwaway database with D-109's roles (local PostgreSQL only); one deployed through the runbook's own commands; and the operations CLIs run as `npm run` scripts in a child process (`test/privacy/operationsClis.int.test.ts`) |
| `test/support/statementsToYesterday.ts` | Moves a test's stored statements to yesterday, with their academic year, because a view holds the data up to and including yesterday (D-106's amendment) |
| `vitest.e2e.config.ts`, `e2e/` | The Chromium flows of `npm run test:e2e` (D-065), listed under "End-to-end flows" after this table; `e2e/support/` holds their frame and save helpers, and `test/support/webAppTexts.ts` the web app's locale texts, which they and the accessibility suite read the same way |
| `vitest.a11y.config.ts`, `a11y/` | The accessibility suite of `npm run test:a11y` (UD-030); `a11y/support/upstreamRegister.ts` lists the H5P upstream violations it reports but cannot repair; `a11y/support/catalogue.ts` lists every view every check walks, the studio's among them, which `a11y/support/studioSeed.ts` fills (learning design with gaps, colleagues, bank listings, a copy) and `studioViews.ts` opens; `a11y/support/staffActivities.ts` writes findable colleagues and their activities, also one with the run author as co-author for «Fjern meg» (Remove me); `axeStudioViews`, `keyboardStudioJourneys` and the save choice's inert-page check (`axeSaveChoice`) cover the studio's own states; `axeSaveOutdated` covers the question about a form that is older than the stored activity, in the portal and in Canvas; `axeEditorLostFiles` covers the editor page's notice about files that no longer exist; `axeGradeSync` and `axeInsight` cover the **Poeng til Canvas** (Scores to Canvas) and **Innsikt** (Insight) tabs in the portal and on a teacher's Canvas page, and `axeInsightBranching` a Branching Scenario's decisions on the **Innsikt** tab in light and forced colours and at phone width (D-154) (`a11y/support/gradeSyncViews.ts` writes jobs in every state; `insightViews.ts` answers the insight API by routing with the fixed, already suppressed view of `insightFixture.ts`, or of `insightBranchingFixture.ts`; `dataTabViews.ts` opens both tabs for the suites that walk every web view), `noScoreActivity.ts` gives the Deep Linking picker its no-score note, and `nynorskActivities.ts` adds a MultiChoice and a QuestionSet made in Nynorsk with HVL's language overlay for the player and editor scans |
| `test/support/scoredPieces.ts`, `scoredPiecePlay.ts` | The scored pieces a «Kolonne» can hold, saved as an activity, and a learner's answers to them, for the tests of its points (D-240) |
| `test/support/realWebApp.ts` | The whole server with the built web app, the ten real H5P types, a signed-in Feide author and LTI launches, for the browser suites |
| [`../../tools/mock-platform/`](../../tools/mock-platform/README.md) | The mock Feide and mock Canvas that the tests and `npm run mock:platform` use (D-049) |

### End-to-end flows (`e2e/`)

The flows drive Chromium (D-065). The Canvas flows run in full Chromium, in the mock Canvas's cross-site frame with
third-party cookies blocked. Most flows run on the built web app with the ten real content types
(`test/support/realWebApp.ts`). `ltiIframe`, `ltiLaunchOwnPage`, `deepLinking`, `ltiEditor` and `portalSharing` run
on the app test bed (`test/support/appTestbed.ts`) without the web app; `journeyGovernance` runs on it with the built
web app and no content types; `testbedCleanup` checks both test beds; and `flowRecord` needs neither.

- **Canvas and sign-in.**
  - A Canvas launch in a cookie-less frame: launch → play → answer → reopen, and the answer is still there
    (`ltiIframe.e2e.test.ts`); a launch's last step from our own page in a browser that sends no fetch metadata
    (`ltiLaunchOwnPage.e2e.test.ts`, D-141). Every flow that launches through the mock Canvas holds the launch's
    request until the browser driver is ready for the frame's next page (`openCourse` in `e2e/support/launchHop.ts`),
    because Playwright 1.66.1 can lose a frame that changes site twice in quick succession (D-224, D-246).
  - The Deep Linking round trip (`deepLinking.e2e.test.ts`), the **Hjelp** header in Canvas's picker frame
    (`pickerHelpLink.e2e.test.ts`, D-146), and user journey J1 (spec 00 §3: a teacher makes an activity from a pattern
    and places it in Canvas) whole from the picker's «Lag ny aktivitet» (Create a new activity): the portal
    opens in a new tab, the teacher makes and publishes an activity there, and the picker's list updates itself
    (`pickerCreateNew.e2e.test.ts`, D-201).
  - The editor inside the Canvas frame (`ltiEditor.e2e.test.ts`) and the web app's Canvas page `/app/play` with its
    **Spel** (Play) and **Rediger** tabs (`appPlayEditor.e2e.test.ts`).
  - Archiving an activity that is placed in Canvas and restoring it, with the student's saved progress kept
    (`archiveInCanvas.e2e.test.ts`, D-181).
  - In the portal: Feide login, sharing an activity and logout (`portalSharing.e2e.test.ts`); a page one teacher left
    open after another teacher signs in, whose save is refused and not repeated (`sessionChanged.e2e.test.ts`, D-177); and a form that was open when the
    login ended, saved after the same person has signed in again (`editorNewLogin.e2e.test.ts`, D-249).
- **Making and publishing.**
  - J1's portal part from the filtered catalogue through a pattern, a filled placeholder, the learning design and
    publishing with reasons (`patternToPublish.e2e.test.ts`); publishing despite a validator error, with a reason
    (`publishWithReason.e2e.test.ts`); the repetition suggestion after an *Etterarbeid* (post-work) activity is
    published (`repetitionSuggestion.e2e.test.ts`, D-152).
  - A colleague's copy from the content bank (`bankDuplicate.e2e.test.ts`, a second staff author from
    `e2e/support/runColleague.ts`), the mappe's Markdown and PDF downloads with nothing stored
    (`mappeDownloads.e2e.test.ts`) and a confirmed reset of a student's saved progress (`safeEditReset.e2e.test.ts`).
  - A teacher's `.h5p` file on «Ny aktivitet» (New activity): another version refused by name, a file that fits
    opened in the form, saved as a draft and nothing installed (`importPackage.e2e.test.ts`, D-195).
  - Uploaded files only from the files origin: the player's files with no cookie or ltik, and a crafted SVG still in
    storage that never runs (`filesOrigin.e2e.test.ts`); «Rediger bilete» (Edit image) turning, cropping and saving
    a saved picture from the files origin (`editorImageTool.e2e.test.ts`, D-153); the editors of the ten types and a
    pasted piece asking for every uploaded file on the files origin only (`editorFilesOrigin.e2e.test.ts`,
    `e2e/support/userFileRequests.ts`, D-153).
- **Learning data, grades and insight.**
  - The grade bridge from a Canvas student's right answer through the xAPI bridge, storage, the grade queue and the
    worker to the mock Canvas's gradebook and the teacher's «Poeng til Canvas» (Scores to Canvas)
    (`xapiToCanvas.e2e.test.ts`, `e2e/support/gradeBridgeFlow.ts`); the xAPI bridge in the portal, which stores a
    learner's statements with no course and queues no grade, and a portal author's preview that stores nothing
    (`xapiPortal.e2e.test.ts`).
  - The score of a «Kolonne» (H5P.Column) in the mock Canvas's gradebook: one that ends with a Summary, one group right
    and one wrong, gives 66.67 once; one whose tasks are done in two launches gives its score after the second; one
    with a video without a submit screen, which the student leaves alone, gives the 100 of its other task
    (`columnScoreToCanvas.e2e.test.ts`, `test/support/scoredPieces.ts`, `scoredPiecePlay.ts`,
    `test/h5p/support/videoActivities.ts`, D-240, D-241).
  - Insight in Canvas: six learners of one course (two in the real player, four through the ingestion route,
    `test/support/insightLearners.ts`) shown on the teacher's **Innsikt** (Insight) tab, two of another course shown
    as «< 5», a learner refused and another course's teacher kept to their own course (`insightInCanvas.e2e.test.ts`,
    `e2e/support/insightFlow.ts`).
  - Each question of a Single Choice Set as its own row in the insight that a teacher's Canvas launch reads from the
    API (`singleChoiceSetInsight.e2e.test.ts`, D-151), and five Canvas learners through a Branching Scenario's loop
    with the per-decision choices in the teacher's API and on the author's **Innsikt** tab
    (`branchingInsight.e2e.test.ts`, D-154).
- **The five user journeys of spec 00 §3.**
  - J1's Canvas half: a portal activity placed as a graded assignment through Deep Linking, a student's right answer
    in the gradebook and the teacher's **Rediger**, **Innsikt** and **Poeng til Canvas**
    (`journeyPlaceInCanvas.e2e.test.ts`; the content bank in the picker passes to HVL's bachelor students,
    `SPEC-DEVIATION: D-101`).
  - J1's video pattern in the portal, with a pasted Panopto link, the captions error and the finding that the page
    will not play a video from an address that is not listed (`journeyVideoPattern.e2e.test.ts`, D-151, D-196).
  - J2 on a phone 320 px wide, opened in under 3 s and resumed in a new browser (`journeyPhoneResume.e2e.test.ts`).
  - J3 a course of 13 on the portal's **Innsikt** tab, «Ta opp i samlinga» (Bring to the session) and the printed
    list (`journeySeminarInsight.e2e.test.ts`, `e2e/support/seminarCohort.ts`).
  - J4 the mappe with the results of that course only (`journeyPortfolio.e2e.test.ts`).
  - J5 a pattern's text changed through `content:check` (`journeyGovernance.e2e.test.ts`).
  - A learner's data rights and the yearly purge through the operations CLIs on a database of the test's own
    (`learnerDataRights.e2e.test.ts`, `e2e/support/learnerRightsSeed.ts`).
- **Help.** «Har du problem med HVL Interaktiv?» (Do you have a problem with HVL Interaktiv?) from a portal page and
  from a Canvas launch (`problemReport.e2e.test.ts`, D-156).
- **The test bed itself.** What a failed flow reports (`flowRecord.e2e.test.ts`), and that a closed test bed removes
  what it created and keeps an account an earlier run left (`testbedCleanup.e2e.test.ts`).

## Key flows

**H5P engine start-up (`npm run boot-check`, the seeder, and `npm start` through `createH5pRuntime`).**

```mermaid
sequenceDiagram
    participant Boot as bootCheck / server
    participant Env as config/env.ts
    participant Init as h5pServerInit
    participant Files as h5p/core, h5p/editor
    participant Log as logger
    Boot->>Env: loadEnvPart(LOG_LEVEL and H5P keys), the seeder and the server call loadEnv
    Env-->>Boot: typed config, or InvalidEnvironmentError naming each variable
    Boot->>Init: h5pServerInit(env, logger)
    Init->>Init: createH5pConfig: load stored settings, then reset all but the allowlist and apply 1.28, hub-api, limits
    Init->>Files: read $coreApi from h5p.classes.php, check editor entry script
    alt core API is not 1.28 or files missing
        Init-->>Boot: CoreVersionMismatchError → exit 1
    else
        Init->>Log: {h5pCoreApi: "1.28", hubHost: "hub-api.h5p.org"}
    end
```

**Server start (`npm start`, `src/server/main.ts`).** ltijs never listens itself (D-050), and the platforms are
in place before the first launch can arrive (D-051):

```mermaid
sequenceDiagram
    participant Main as main.ts
    participant Env as loadEnv
    participant Clients as PostgreSQL, Redis, S3
    participant App as createH5pRuntime + createApp
    participant LTI as LTI platforms
    Main->>Env: process.env (tsx reads apps/server/.env when it exists)
    Env-->>Main: Env, or the list of problems on stderr (names, never values) and exit code 1
    Main->>Main: hint thresholds, then loadStudioContent(content/): a bad file prints every problem (file, line, key), exit code 1
    Main->>Main: log the mode and where the data lives (a warning outside production), the memory limits, then remove stale upload folders
    Main->>Clients: createPrismaClient, connectRedis, createS3Client
    Main->>App: H5P engine (core 1.28 check, permission guard), then the Express app with the ltijs provider
    Main->>LTI: syncLtiPlatforms(LTI_PLATFORMS): register, update, deactivate removed, replace deployments
    Main->>LTI: reencryptPlatformKeys: private keys on an older DATA_ENCRYPTION_KEYS key get the current key
    Main->>Main: start TemporaryFileCleanupJob, RemovedFileCleanupJob, LtiRecordCleanupJob, GradeSyncWorker, GradeSubjectCleanupJob, RetentionPurgeJob, AuditRetentionJob, ArchivedContentRemovalJob and the event-loop watch, then listen on PORT
    Main->>Main: log whether the PDF export works with its sandbox
    Note over Main: SIGTERM or SIGINT (serverProcess.ts): stop the jobs, close idle connections and the server, wait for the PDF probe, close the studio's services, quit Redis, disconnect Prisma, close the web app, exit code 0
    Note over Main: Any other failed start, an uncaught exception or an unhandled promise rejection: one fatal line through the logger, exit code 1
```

**Mount order (`createApp`).** Each stage either answers or passes the request on, so the order decides which
checks a request meets:

```mermaid
flowchart TD
    In([request]) --> TP["trust proxy: TRUST_PROXY hops"]
    TP --> RL["request log: X-Request-Id, one line per response with the route pattern"]
    RL --> BH["base headers: nosniff, no-referrer, the default policy, HSTS when PUBLIC_BASE_URL is https"]
    BH --> FO["files origin: on its host only GET and HEAD of /h5p/files/…, /h5p/editor-files/… and /h5p/uploads/…, with an OPTIONS preflight on those paths, everything else 404"]
    FO --> HZ["GET /healthz"]
    HZ --> PA["page assets: /static/pages (the server pages' token CSS)"]
    PA --> CR["web app only: the Hjelp marker (offerHelpLink), then chromeRedirect (a top-level navigation to an H5P page gets a 303 to the web app's page that frames it)"]
    CR --> PS["portal session: __Host-hvli_sid → session in res.locals, or none"]
    PS --> LTI["LTI router: ltijs /lti/login, /lti/launch, /lti/keys → /static/lti, /lti/play → /app/play (web app only) → /lti/edit → /lti/deeplink, /lti/deeplink/response → LTI error pages"]
    LTI --> FE["Feide routes: /auth/feide/login, /auth/feide/callback, /auth/logout, /auth/session, /auth/logged-out"]
    FE --> HOME["GET / (the server's start page, only with WEB_APP=off)"]
    HOME --> API["/api: requestPrincipal → me and notices, content list, findings, publish and unpublish, sharing, archiving and restoring, the admin page, the studio's areas, xAPI, grade sync, insight, /api/docs outside production → JSON 404 and errors"]
    API --> H5P["/h5p: requestPrincipal → createH5pRouter (client files, then 404 on the signed-file and upload paths, which only the files origin serves, then h5pAuthenticate, the H5P routes, and the player and editor pages)"]
    H5P --> WEB["web app only: Next.js for GET and HEAD, with a nonce policy, without cookies, tokens or the ltik"]
    WEB --> NF["HTML 404 page"]
    NF --> ERR["last-resort error handler: ends every fault itself (D-133)"]
```

**Who is making the request (`requestPrincipal`, on `/api` and `/h5p`).** An ltik wins over a session cookie,
so inside Canvas a portal cookie never changes who a request acts as:

```mermaid
sequenceDiagram
    participant Req as request
    participant RP as requestPrincipal
    participant LT as resolveLtik
    participant PS as portal session
    Req->>RP: ?ltik=, Authorization header, __Host-hvli_sid cookie
    alt ?ltik= is not one string, or is on a path other than /h5p/ajax, /h5p/contentUserData/…
        RP-->>Req: 401 hvl:ltik-invalid
    else a Bearer ltik and ?ltik= that differ
        RP-->>Req: 401 hvl:ltik-invalid
    else an ltik (Bearer, else the allowed query)
        RP->>LT: ltik
        LT->>LT: ltijs getLaunchContext (signature, 24 h), platform active, deployment in LtiDeployment, account exists (no write)
        LT-->>RP: LTI principal: learner or author from the LTI roles (never admin), course, launched activity
        RP->>RP: ltikScope: a method and path its launch's pages do not ask for → 403 hvl:not-from-canvas (D-130)
        Note over RP: urlToken = the ltik. Any failure to resolve it is the same 401 hvl:ltik-invalid.
    else an Authorization header that is not a Bearer ltik
        RP-->>Req: 401 hvl:ltik-invalid
    else a live portal session
        RP->>PS: the session portalSessionMiddleware loaded
        RP->>RP: CSRF token (X-CSRF-Token, ?csrf= or csrf field) on unsafe methods and on every /h5p/ajax and /h5p/contentUserData request, else 401 hvl:csrf-invalid
        Note over RP: portal principal with the roles fixed at login, urlToken = the CSRF token
    else nobody signed in
        Note over RP: no principal. Routes that need one answer 401 (under /h5p a stale session cookie gives hvl:session-expired), and the player and editor pages redirect to Feide login with returnTo.
    end
```

**Feide login (`AUTH-001`…`AUTH-004`).** The login-transaction cookie binds the callback to the browser that
started the login (D-057). Every refusal is audited as `login.feide.failed` with a fixed reason (D-064):

```mermaid
sequenceDiagram
    participant B as Browser
    participant R as feideLoginRoutes
    participant TX as LoginTransactions (Redis)
    participant F as Feide
    participant C as completeFeideLogin
    participant G as Groups API
    participant AR as AccountResolver
    participant S as SessionStore (Redis)
    B->>R: GET /auth/feide/login?returnTo=/h5p/play/{id}
    Note over B,R: Login and callback: past the per-IP rate limit, 429 (D-150). Only a page the person opened starts a login: a background request is refused, and a page another site opened without a click gets the sign-in page with its button (D-131).
    R->>TX: begin(safeReturnTo(returnTo))
    TX-->>R: txId + new state, nonce, PKCE verifier (32 random bytes each), kept 10 min under SHA-256(txId)
    R-->>B: 302 to Feide (FEIDE_SCOPE, state, nonce, S256 challenge) + Set-Cookie __Host-hvli_login=txId, Max-Age=600
    B->>F: log in
    F-->>B: 302 /auth/feide/callback?code=…&state=…
    B->>R: GET /auth/feide/callback with the login cookie
    R->>TX: peek(txId): not a page navigation, or a state that is not the pending login's → 400 page, the login left in place (D-131)
    R->>TX: consume(txId): GETDEL, single use (the login cookie is cleared)
    alt no transaction (another browser, a replay, older than 10 min)
        R-->>B: 400 page (reason state-invalid)
    else
        R->>C: callback URL on PUBLIC_BASE_URL + state, nonce, verifier
        C->>F: code + PKCE verifier (client_secret_post)
        F-->>C: ID token + access token
        Note over C: openid-client checks state, iss, aud, nonce, exp and the signature (Feide JWKS). Failure → 400 page.
        Note over C: Feide ID from eduPersonPrincipalName (else userid_sec feide:…), A–Z lower-cased. None → 403 page.
        C->>G: GET /groups/me/groups (Bearer access token, 5 s)
        G-->>C: groups. Any failure → 503 page, the login fails closed (D-054)
        C->>C: FeideRoleMapper: fc:org realm in ALLOWED_FEIDE_ORGS, affiliation, AUTHOR_COURSE_GROUPS, ADMIN_FEIDE_IDS (HVL members only)
        C->>AR: keyed hash of "feide|feide-id", tried under every IDENTITY_HASH_KEYS key
        AR-->>C: account (found and re-hashed with the current key, or created), name kept for authors and admins only, no e-mail
        C-->>R: roles, learnerKey, ID token (audit login.feide)
        R->>S: destroy the old session, create a new one: new session ID, new CSRF token, ID token encrypted
        R-->>B: 303 to safeReturnTo(returnTo) + Set-Cookie __Host-hvli_sid (HttpOnly, Secure, SameSite=Lax)
    end
```

**LTI resource-link launch in a cookie-less Canvas iframe (`LTI-001`, `LTI-003`, `LTI-006`).** ltijs's
short-lived recovery token (the login state ltijs would otherwise keep in a cookie, which a Canvas frame may not be
allowed to keep) may sit in the frame's `localStorage` or in Canvas's Platform Storage (an LTI feature in which Canvas
keeps values for the tool, reached with `postMessage`); the ltik never does (D-050):

```mermaid
sequenceDiagram
    participant B as Browser (tool iframe in Canvas)
    participant CV as Canvas
    participant LJ as ltijs routes
    participant DB as PrismaLtiDatabaseManager
    participant RL as onResourceLink
    participant P as /lti/play
    participant H as /h5p routes
    B->>LJ: POST /lti/login (iss, client_id, login_hint, lti_message_hint, target_link_uri, lti_storage_target)
    Note over B,LJ: Every ltijs route: past the per-IP rate limit, 429 as an LTI error page (D-141)
    LJ->>DB: platform by iss + client_id (unknown or inactive → our error page)
    LJ-->>B: login page (ltijsStorageGuard.js first, CSP with script hashes): signed state + recovery token
    alt frame localStorage works (stock Chrome partitions it)
        B->>B: localStorage.setItem(recovery token)
    else storage blocked and lti_storage_target sent
        B->>CV: postMessage lti.put_data to the Platform Storage frame
    end
    B->>CV: GET authEndpoint (state, nonce, redirect_uri /lti/launch)
    CV-->>B: form_post page
    B->>LJ: POST /lti/launch (id_token, state)
    LJ-->>B: launch page: reads the recovery token back (localStorage, else lti.get_data)
    B->>LJ: POST /lti/launch (id_token, state, ltijs_recovered_state)
    Note over LJ: Sec-Fetch-Site same-origin, or without it an Origin that is exactly ours (D-141), recovered state matches, ID token signed by the platform JWKS (cached in Redis), aud, nonce used once, iat at most LTI_TOKEN_MAX_AGE_SECONDS old
    LJ->>DB: saveIdToken(claims)
    DB->>DB: deployment in LtiDeployment, else 403 page and no record (so no ltik), then store the claim allowlist for 24 h
    LJ->>RL: launch context + ltik (RS256, 24 h, names the record)
    RL->>RL: account by keyed hash of iss + client ID + sub, learnerKey, roles (never admin), audit launch.lti.author for authors
    RL->>RL: View check on custom.contentId (unknown, draft or invisible → the one 404 page), record LtiPlacement
    RL-->>B: 302 /app/play?ltik=… when the web app runs, else 302 /lti/play?ltik=… (context.redirect)
    Note over B,P: With the web app, the LTI router resolves the ltik of /app/play (View check, launch facts in x-hvli-launch). The Next.js page takes the ltik from the address bar, keeps it in memory and frames /lti/play?ltik=… on the same origin
    B->>P: GET /lti/play?ltik=…
    P->>P: resolveLtik, then render the player as the launch's actor (View check, signed contentUrl)
    P-->>B: player page: ltikLanding.js, h5pStorageGuard.js, then H5P Core (no-store, no-referrer, strict script CSP, frame-ancestors self + CANVAS_ORIGINS)
    B->>B: ltikLanding.js removes the ltik from the address bar (history.replaceState)
    B->>H: GET and POST /h5p/contentUserData/…?ltik=… and /h5p/ajax?ltik=… (H5P cannot send a header)
    B->>H: GET /h5p/files/:grant/:contentId/*file (the grant authorises, no token)
    Note over B,H: Everywhere else the ltik travels only as Authorization: Bearer. With storage blocked and no lti_storage_target, ltijs cannot recover its state and the launch ends on our error page (D-050).
```

**Deep Linking (`LTI-005`, `PROD-005`, `AUTH-005`).** The teacher picks activities in Canvas, and the tool returns
a signed `LtiDeepLinkingResponse` (D-061):

```mermaid
sequenceDiagram
    participant B as Browser (picker in Canvas)
    participant CV as Canvas
    participant LJ as ltijs
    participant DL as onDeepLinking
    participant LK as accountLinker
    participant PK as deepLinkRoutes
    Note over B,LJ: Login initiation and the two launch POSTs as in the resource-link launch, message type LtiDeepLinkingRequest
    LJ->>DL: launch context + ltik
    DL->>DL: LTI roles give author? Otherwise 403 page, and no account is created
    DL->>LK: custom.feide_login from the in-memory claims (authors only, "$…" ignored, never stored)
    LK->>LK: D-063, only for a platform with feideLinking true and a Feide ID in ALLOWED_FEIDE_ORGS. The LTI identity joins the existing Feide account of a non-learner (audit link.feide-lti), or moves there only when its account owns and co-authors nothing. A learner's Feide account, a Feide account that already holds another person's identity from this platform, or a Canvas account that owns content is refused (link.conflict) and nothing changes. No Feide account, no link
    LK-->>DL: the outcome (linking records nothing itself)
    DL->>DL: account for iss + client ID + sub, audit launch.lti.author, then the outcome: a refusal on the claimant's own account, a link on the account the launch now uses (the Feide account), and without an actor if the launch fails after linking
    DL-->>B: 302 /lti/deeplink?ltik=…
    B->>PK: GET /lti/deeplink?ltik=…
    PK->>PK: resolveLtik, then: a Deep Linking ltik of an author, deep_link_return_url absolute http(s) (else 403)
    PK-->>B: picker: own and co-authored activities, drafts listed but disabled (CSP form-action self + the return URL's origin)
    B->>B: deepLinkPicker.js, loaded in the page's head, removes the ltik from the address bar before the page is drawn and keeps it in a closure
    B->>PK: POST /lti/deeplink/response, Authorization: Bearer ltik, {contentIds}
    PK->>PK: chosenActivities: not own or co-authored → 404, a draft → 409
    PK->>PK: buildDeepLinkItems: ltiResourceLink, url PUBLIC_BASE_URL/lti/launch, custom.contentId, lineItem only for assignment_selection, accept_types and accept_multiple respected (else 400)
    PK->>LJ: context.deepLinking.createDeepLinkingMessage(items)
    LJ-->>PK: JWT signed with the tool's key for this platform (public key at /lti/keys)
    PK-->>B: {returnUrl, jwt} (no-store, no-referrer)
    B->>CV: form POST of the JWT to deep_link_return_url (only an http(s) URL)
    CV->>CV: verifies the JWT against /lti/keys and adds the links
```

**An H5P request (`createH5pRouter`).** Public client files are served first, and every grant-checked file (the
player's, the editor's, fresh uploads) only on the files origin (`files.<host>`, whose router `createApp` mounts before the session, D-110's
amendment, D-153); every other route needs the actor that `h5pAuthenticate` builds from the principal, and Lumi asks HVL's
permission system before it acts:

```mermaid
sequenceDiagram
    participant B as Browser (editor or player)
    participant FO as filesOriginRouter (files.<host>)
    participant RP as requestPrincipal (/h5p)
    participant R as createH5pRouter
    participant A as h5pAuthenticate
    participant L as Lumi (HvlH5PEditor / H5PPlayer)
    participant P as HvlPermissionSystem
    B->>RP: GET /h5p/core/js/h5p.js
    RP->>R: no token needed
    R-->>B: 200, nosniff, cached for a year (no actor needed)
    B->>FO: GET https://files.<host>/h5p/files/:grant/:contentId/*file (no cookie, no token)
    FO-->>B: grant valid → the file with the SEC-004 headers and CORS for the app origin, else 403 hvl:file-grant-invalid
    Note over B,FO: the same for the editor's files (/h5p/editor-files/:grant/…) and fresh uploads (/h5p/uploads/:grant/…), and each path on the app's own origin is 404
    B->>RP: POST /h5p/contentUserData/:id/state/0?ltik=… (Canvas) or ?csrf=… (portal), &contentVersion=…
    RP->>R: res.locals.principal (from the ltik, or the session after the CSRF check)
    R->>A: who is this?
    A-->>R: res.locals.h5pActor = principalToH5pActor(principal, urlToken), or none → 401
    R->>L: createOrUpdateContentUserData(…, asStateUser(actor), actor.contextId)
    L->>P: checkForUserData(EditState, id, learnerKey)
    P-->>L: allow only for the actor's own pseudonym and a viewable activity
    L-->>R: stored under learnerKey + course, only while the activity has contentVersion (else dropped, D-093)
    R-->>B: {success: true}, and any error → translated JSON, never an internal message
```

**Where H5P data is stored (`H5P-004`).**

```mermaid
flowchart LR
    Editor[HvlH5PEditor / H5PPlayer] --> CS[PrismaContentStorage]
    CS -->|metadata, parameters, file list| PG[(PostgreSQL)]
    CS --> FS[S3ContentFileStore] -->|media files, read in pieces| S3[(S3 content bucket)]
    Editor --> TS[S3TemporaryFileStorage] -->|uploads, for twelve hours, read in pieces| S3T[(S3 temporary bucket)]
    Editor --> KV[RedisKeyValueStorage] -->|settings, content-type cache| R[(Redis)]
    Editor --> LK[RedisLeaseLock] --> R
    Editor --> LS[LanguageOverlay → LanguageFallback → CachedLibraryStorage → FileLibraryStorage] -->|installed libraries| VOL[(shared volume)]
    Editor --> UD[PrismaContentUserDataStorage] -->|learner state by learnerKey| PG
    Job[TemporaryFileCleanupJob] -->|lease: once per 5 min| R
    Job -->|delete expired| TS
    Removed[RemovedFileCleanupJob] -->|lease: once per hour| R
    Removed -->|delete files a save removed a day ago| FS
```

**Learner pseudonym (`DATA-002`).** A Feide login derives the learnerKey once and keeps it in the portal session. The
raw Feide ID is not stored as such; the session keeps Feide's ID token, which holds it, encrypted, only to end the
Feide session at logout. An LTI launch derives the learnerKey from the `iss`, client ID and `sub`, and so does every
later request that carries the launch's ltik, from ltijs's launch record in PostgreSQL, which keeps the `sub` for 24
hours. The `sub` is also kept encrypted in a `GradeSyncJob` until
30 days after the job stops, so that scores can be sent to Canvas. The callers are `completeFeideLogin` and
`LtiAccounts` (`src/lti/launch/ltiAccount.ts`: `atLaunch`, and `forRequest` for an ltik), and
`src/auth/identity/subjectSources.ts` builds the text for both the learnerKey and the identity hash:

```mermaid
sequenceDiagram
    participant Launch as LtiAccounts / completeFeideLogin
    participant Derive as deriveLearnerKey
    participant Year as academicYearOf
    participant Secrets as PSEUDONYM_SECRETS
    participant DB as PostgreSQL
    Launch->>Derive: {kind: 'lti', issuer, clientId, subject}, secrets, now
    Derive->>Year: now
    Year-->>Derive: 2026 (from 1 August, Oslo time)
    Derive->>Secrets: get(2026)
    alt no secret for 2026
        Secrets-->>Derive: undefined → MissingPseudonymSecretError
    else
        Secrets-->>Derive: 32+ random bytes
        Derive->>Derive: HMAC-SHA256(secret, "lti|iss|client-id|sub") → base64url
        Derive-->>Launch: learnerKey (43 characters)
        Launch->>DB: H5PUserData / XapiStatement keyed by learnerKey only
    end
    Note over Secrets,DB: Yearly purge: the job deletes the ended year's rows and keeps only k-suppressed figures. HVL operations then remove that year's secret from PSEUDONYM_SECRETS (docs/ops/yearly-purge.md), and the server warns at start-up and after each real run while it is still there. Without the secret, what is left cannot be linked to anyone.
```

**xAPI → Canvas gradebook (`LTI-010`…`LTI-012`, D-102, D-104, D-115).** Only a learner's player page carries the
bridge; the score reaches Canvas from a background worker with our own AGS client, never from the request.

```mermaid
sequenceDiagram
    participant B as xapiBridge.js (learner's player page)
    participant I as POST /api/h5p/xapi (XapiIngest)
    participant DB as PostgreSQL
    participant Q as GradeJobEnqueuer
    participant W as GradeSyncWorker (one node, every 15 s)
    participant C as Canvas (token, AGS scores)
    B->>I: batch every 2 s: Bearer ltik or X-CSRF-Token, ≤ 50 items, statementId and attemptId each
    I->>I: 401 before the body · 403 activity or launch · 400 version · 429 over 120 a minute or 3 000 a day
    I->>DB: XapiStatement rows (learnerKey, <platformId>:<contextId>, no name, IDs already stored skipped)
    I-->>B: 202, the same for anyone, and only a learner's rows are stored
    I->>Q: the new rows, the principal and (Canvas only) the launch's sub
    Q->>DB: one GradeSyncJob per placement and learner, updated by each new gradable result (attemptId, score scaled × 100, sub encrypted)
    W->>DB: claim due jobs (FOR UPDATE SKIP LOCKED), score by the placement's attempt policy
    W->>C: client-credentials token (assertion signed with the tool key), then POST <lineitem>/scores
    alt 2xx
        W->>DB: succeeded
    else 401 twice, other 4xx, 404 with the line item gone
        W->>DB: failed or orphaned
    else 5xx or 429
        W->>DB: retry later (1 min × 3ⁿ, at most 8 attempts in 24 h)
    end
    Note over DB: GradeSubjectCleanupJob clears the encrypted sub 30 days after a job stopped
```

## Configuration

Every variable is listed, with purpose, whether it is secret, its default and an example, in
[`.env.example`](.env.example) (`DOC-008`). The schema in `src/config/env.ts` is the single source; doc-lint
fails if the two disagree. Summary:

| Variable | Secret | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection (required; in production the `hvli_app` role's) |
| `REDIS_URL` | yes* | Shared cache, locks, job leases, rate-limit windows, portal sessions, login transactions, ltijs key cache (required) |
| `S3_ENDPOINT`, `S3_REGION`, `S3_FORCE_PATH_STYLE` | no | S3-compatible storage location (defaults: empty, the AWS endpoint of the region; `eu-north-1`; `true`) |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | yes | S3 credentials (required) |
| `S3_CONTENT_BUCKET`, `S3_TEMPORARY_BUCKET` | no | Buckets for activity files and editor uploads (defaults `hvli-content`, `hvli-temporary`) |
| `H5P_CORE_DIR`, `H5P_EDITOR_DIR`, `H5P_LIBRARY_DIR` | no | H5P client files and installed libraries (defaults `h5p/core`, `h5p/editor`, `var/h5p/libraries`, relative to `apps/server`) |
| `H5P_SITE_UUID` | no | Pre-registered Hub site (F2 in spec 01 §1), sent by `npm run hub:check` only; empty: each run of that command registers a new site and prints its number. The server never contacts the Hub |
| `PSEUDONYM_SECRETS` | yes | One HMAC secret per academic year (required) |
| `NODE_ENV` | no | `development`, `test` or `production`, with no default: a missing or empty mode stops the start (D-133) |
| `LOG_LEVEL` | no | The log level (default `info`) |
| `PUBLIC_BASE_URL` | no | The public origin (no path; default `http://localhost:3000`): Feide redirect URI `<origin>/auth/feide/callback`, logout return `<origin>/auth/logged-out`, Deep Linking item URLs, HSTS when https |
| `FILES_BASE_URL` | no | The separate origin every uploaded file is served from, to the player and the editor (`SEC-004`, D-110's amendment, D-153); empty: `files.<host>` of `PUBLIC_BASE_URL` with its scheme and port. Its host must differ from the app's, and it must be set when the app's host is an IP address |
| `PORT` | no | The port the server listens on (default 3000) |
| `TRUST_PROXY` | no | How many reverse proxies' `X-Forwarded-*` headers are trusted (0–5, default 0); never more than really run. The LTI and Feide login rate limits and the audit's address hash count by the client address this gives (D-141, D-150). Every start writes it in a `reverse proxies trusted` line, and a production start with 0 writes a warning (D-153) |
| `HSTS_INCLUDE_SUBDOMAINS` | no | Whether HSTS also covers every name under the server's host (`includeSubDomains`; default `false`, D-133) |
| `CANVAS_ORIGINS` | no | Origins that may frame the LTI pages (`frame-ancestors`, comma-separated); empty: no framing. Line item and roster URLs must be on one of them or on the platform's own origins (D-104, D-106) |
| `EXTERNAL_MEDIA_ORIGINS` | no | Origins H5P content may load outside media from (e.g. Panopto); never YouTube. A Panopto site (`*.panopto.com`, `*.panopto.eu`) also allows Panopto's embed API script (that one file on `developers.panopto.com`), which H5P.Video needs (D-070) |
| `CAPTIONED_MEDIA_ORIGINS` | no | Origins whose videos are captioned by policy (e.g. HVL's Panopto); V-VID-CAPTIONS accepts their videos without a text track of their own (D-073) |
| `WEB_APP` | no | `off` (default), `dev` or `prod`: whether the server also serves `apps/web` in its own process (D-068); production accepts only `prod` (D-123) |
| `LTI_PLATFORMS` | no | The Canvas platforms and their deployment IDs as JSON, synced at start-up (D-051; default `[]`); a launch from an unlisted deployment gets no ltik. `"feideLinking": true` on a platform turns on Canvas–Feide account linking for it (default off, D-063) |
| `LTI_TOKEN_MAX_AGE_SECONDS` | no | Oldest accepted LTI ID token by its `iat` (1–60 s, default 10) |
| `AGS_LABEL_MODE` | no | How a graded placement says its points are formative: `suffix` (default, «Tittel (formativ)», "Title (formative)"; the Norwegian suffix in every language) or `preserve` (the teacher's own name, the notice in the description); new placements only (`LTI-013`, D-105, Q8) |
| `NRPS_MAX_PAGES` | no | The most pages of 50 learners read from Canvas's Names and Roles service for a course's learner count (1–1000, default 100; `LTI-008`) |
| `FEIDE_ISSUER`, `FEIDE_CLIENT_ID` | no | Feide OpenID Connect issuer (discovery; default `https://auth.dataporten.no`) and this server's client ID (required) |
| `FEIDE_CLIENT_SECRET` | yes | The client secret, sent as `client_secret_post`; never logged (required) |
| `FEIDE_GROUPS_API_URL` | no | Base URL of the Feide Groups API (`/groups/me/groups`; default `https://groups-api.dataporten.no`) |
| `ALLOWED_FEIDE_ORGS` | no | Feide realms whose users are HVL members (default `hvl.no`); others are learners |
| `ADMIN_FEIDE_IDS` | no | Feide IDs that get `admin` at portal login, if they are HVL members; an LTI launch never grants it |
| `AUTHOR_COURSE_GROUPS` | no | Feide course groups whose students may author (exact or `prefix:` match, D-059) |
| `IDENTITY_HASH_KEYS` | yes | Key ring for `Identity.subjectHash` and the audit IP hash, current key first (D-055) |
| `DATA_ENCRYPTION_KEYS` | yes | Key ring for AES-256-GCM at rest: LTI private keys, LTI access tokens, the session's Feide ID token (D-056); rotate in three steps (new key second, then first, then drop the old one), see `.env.example` |
| `URL_SIGNING_KEYS` | yes | Key ring that signs content-file grants and editor upload grants (separate HKDF purposes, D-058, D-069) |
| `MIN_GROUP_SIZE` | no | The minimum group size *k* of aggregates in the mappe and in insight (integer ≥ 3, default 5; MAPPE-003, INS-006, D-095) |
| `PURGE_RUN_DATE` | no | The day of the yearly purge, `MM-DD` from `08-31` to `12-31` (default `08-31`; DATA-003, D-107) |
| `PDF_BROWSER_EXECUTABLE` | no | Absolute path of the Chromium that prints the mappe PDF; empty: playwright-core's own build (D-096) |
| `PDF_MAX_CONCURRENCY` | no | PDF exports rendered at once per process (1–8, default 2; one per person, D-096) |
| `PDF_ALLOW_NO_SANDBOX` | no | Development only: start Chromium without its sandbox when the server runs as root (default `false`); production refuses `true` (D-096) |
| `CLAMAV_HOST` | no | Host name or IP address of clamd, which scans every upload before it is stored (`SEC-006`, D-110); empty (default): no scanning. Production requires it unless `CLAMAV_ALLOW_UNSCANNED_UPLOADS` is `true`, and never both |
| `CLAMAV_PORT`, `CLAMAV_TIMEOUT_MS` | no | clamd's TCP port, or its TLS proxy's (default 3310), and the limit on one whole scan in milliseconds (1000–600000, default 30000) |
| `CLAMAV_TLS` | no | Connect to clamd through a TLS proxy (default `false`); production requires `true` unless `CLAMAV_HOST` is the loopback (`DATA-004`) |
| `CLAMAV_ALLOW_UNSCANNED_UPLOADS` | no | Production only: `true` starts without `CLAMAV_HOST`, so uploads are not scanned (default `false`); it never lets a file through when a configured clamd fails |
| `SUPPORT_EMAIL` | no | The address problem reports go to (`PROD-015`, D-156): one plain e-mail address, checked at start-up and given to every web page, which then links to «Har du problem med HVL Interaktiv?» (Do you have a problem with HVL Interaktiv?). The person sends the report from their own mail program, so nothing of it is sent to the server or stored. Empty (default): no page links to the report, and the report page says reporting is not set up. Use a shared HVL mailbox, not a person's address |

\* when the URL contains a password.

With `NODE_ENV=production`, `src/config/productionChecks.ts` also requires https for `PUBLIC_BASE_URL`, the Feide
URLs, `CANVAS_ORIGINS` and the `LTI_PLATFORMS` endpoints, and refuses ring keys that are readable text (like the
examples), low in distinct bytes or used twice, a `WEB_APP` other than `prod`, `PDF_ALLOW_NO_SANDBOX=true`, and
`DEBUG` or `NODE_DEBUG`; and, for `DATA-004` (D-109), a `DATABASE_URL` without `sslmode=verify-full` (`require` and
`verify-ca` pass), a `redis://` URL, an http `S3_ENDPOINT`, storage outside the EEA list, any `AWS_ENDPOINT_URL_S3`
or `AWS_ENDPOINT_URL`, and a bucket that is an ARN rather than a plain name. In any other mode the key rules and the
https rules still apply when `PUBLIC_BASE_URL` is not a local address (`src/config/publicAddressRules.ts`, D-133).
In every mode the files origin must name another host than the app (https in production), and
`src/config/malwareScanConfig.ts` holds the ClamAV rules and refuses `CLAMSCAN_*` and `CLAMDSCAN_*` variables. In
production `DATABASE_URL` is the `hvli_app` role's; the migrate step uses its own URL (docs/ops/database-roles.md).
`.env.example` says how to rotate each key ring.

## Implements

Some tests below are called probes and carry a P-number. A probe was written before a design was built on it, to see
how the real H5P content types, Chromium or the mock Canvas behave, and was then kept as a test; the decisions that
rest on a probe name it, and PROGRESS.md lists the probes. There are two series, each numbered from P1, so the table
always names the series with the number. Studio probes P1 to P7 cover creating an activity from a
skeleton, duplicating by paste source, learner state after an edit, the tagged PDF, the Markdown tree and Mustache,
the `⟦…⟧` marker of guidance placeholders, and the editor's `<dialog>`. Learning-data probes P1 and P2 cover what the
ten real types send as xAPI, and our AGS client's credentials against the mock Canvas.

| Requirement | Where | Tests |
|---|---|---|
| `H5P-001` Core 1.28 and the new Hub | `src/h5p/H5pConfigFactory.ts`, `coreVersionCheck.ts`, `h5pServerInit.ts`, `bootCheck.ts`, `h5pAssets.ts` (the editor's picture-tool script, D-153) | `test/h5p/H5pConfigFactory.test.ts`, `test/h5p/h5pServerInit.test.ts`, `test/h5p/H5pFactories.test.ts`, `e2e/editorImageTool.e2e.test.ts` |
| `H5P-004` Production storage adapters; a save stored whole or not at all; an upload kept for twelve hours, also after a save (D-233); a file a save removes kept for a day (D-235) | `src/h5p/h5pStorage.ts`, `src/h5p/storage/*`, `src/h5p/wholeSave.ts`, `src/h5p/libraries/neededLibraries.ts` (every library an activity needs is installed), `src/h5p/ownFileNames.ts` (a pasted file of the same activity is used, not copied, and so is its own file when an upload is over), `src/h5p/H5pConfigFactory.ts` (how long an upload is kept), `src/h5p/jobs/*`, `src/http/sendStream.ts` | `test/h5p/contentStorage.int.test.ts`, `test/h5p/sharedState.int.test.ts`, `test/h5p/S3TemporaryFileStorage.test.ts`, `test/h5p/s3Objects.test.ts`, `test/h5p/cleanupJob.test.ts`, `test/h5p/libraryStorageFactory.test.ts`, `test/h5p/storableFileName.test.ts`, `test/h5p/storage/*` (the library-install lock, D-222: a wait that runs out, Redis away, renewal, a lost lock, and an admin's import while another node holds the lock; a leftover folder without `library.json`, D-232, `unfinishedLibraryFolder.test.ts`), `test/h5p/libraries/neededLibraries.test.ts`, `test/http/unfinishedLibrary.int.test.ts`, `unfinishedLibraryOfBook.int.test.ts`, `test/lti/http/ltiLibraryMissingPage.test.ts` and `test/h5p/unfinishedLibraryEditor.browser.int.test.ts` (an activity that needs a missing library is refused when it is opened, saved, copied or downloaded, and every other activity works, D-238), `test/http/contentFiles.int.test.ts` (byte ranges, missing files and traversal paths on the signed addresses; `/h5p/content/<id>/<file>` and `/h5p/temp-files/<file>` answer 404 on the app origin, so only the signed addresses serve an activity's uploaded files, D-153), `test/http/sendStream.test.ts`, `test/http/sendStreamStorageAnswer.test.ts` and `test/http/abandonedDownloads.int.test.ts` (a file that is being sent is closed, also when the reader has left, D-226); `test/h5p/storage/piecewiseStream.test.ts`, `piecewiseStreamUnread.test.ts`, `storedFileReading.test.ts`, `storedFileFaults.test.ts`, `storedFileMemory.test.ts`, `storedFilePieces.int.test.ts`, `test/http/storedFileChanged.int.test.ts`, `test/http/storedFileBroken.int.test.ts`, `test/http/packageDownloadChangedFile.int.test.ts`, `test/http/largeFileSaves.int.test.ts`, `test/learningDesign/collaboration/duplicateChangedFile.int.test.ts` and `test/http/pausedMedia.browser.int.test.ts` (a stored file is read in pieces and in one version only, D-228); `test/h5p/wholeSave.test.ts`, `test/http/saveStorageFaults.int.test.ts`, `saveStorageFaultsPaste.int.test.ts`, `saveLastWrite.int.test.ts`, `test/h5p/editorFailedSave.browser.int.test.ts` and `test/h5p/uploadLifetime.test.ts` (a save that meets a fault changes nothing, and an upload is kept twelve hours, D-230); `test/h5p/wholeSaveUploads.test.ts` (no deletion of an upload inside a save), `test/http/pasteInSameActivity.int.test.ts`, `test/http/uploadSharedByActivities.int.test.ts`, `test/h5p/pasteThenSaveTwice.browser.int.test.ts` and `test/h5p/uploadPastedInOtherForm.browser.int.test.ts` (a pasted file and a shared upload are still there at the next save, D-233); `test/h5p/pasteOfPaste.int.test.ts`, `pasteOfPaste.browser.int.test.ts` and `test/learningDesign/collaboration/copyOfPasteOfPaste.int.test.ts` (a pasted piece can be copied and pasted again, D-248); `test/http/removedFileKept.int.test.ts`, `removedFilePastedBack.int.test.ts`, `removedFileOtherActivity.int.test.ts`, `removedFileFailedSave.int.test.ts`, `saveWaitsForDatabase.int.test.ts`, `saveLostAnswer.int.test.ts`, `test/h5p/ownFileNames.test.ts`, `test/h5p/storage/filesNamedIn.test.ts`, `removedFileVisibility.int.test.ts`, `removedFileLimit.int.test.ts`, `removedFileOrders.int.test.ts`, `test/h5p/jobs/removedFileCleanup.int.test.ts`, `removedFileCleanupRun.int.test.ts`, `test/learningDesign/collaboration/copyOfRemovedFile.int.test.ts` and `test/h5p/removedPictureKept.browser.int.test.ts` (a file a save removes is kept for a day for open forms and copied pieces, and then deleted, D-235); `test/http/lostFiles.int.test.ts`, `test/h5p/lostFilesLook.test.ts`, `lostFileMessages.test.ts`, `editorLostFiles.browser.int.test.ts` and `pasteOfEndedUpload.browser.int.test.ts` (the author is told which pieces are without their file, D-237) |
| `H5P-002`, `PROD-002`, `SEC-008` The ten types, no DragQuestion, inert markup | `src/h5p/HvlTop10ContentTypeFilter.ts`, `HvlH5PEditor.ts`, `semantics/*`, `render/*` | `test/h5p/HvlTop10ContentTypeFilter.test.ts`, `test/h5p/HvlH5PEditor*.test.ts`, `test/h5p/semantics/*`, `test/http/ajax.int.test.ts`, `test/http/contentSave.int.test.ts`, `test/http/player.int.test.ts`, `test/http/playerTitles.int.test.ts` and `test/h5p/titleQuotes.browser.int.test.ts` (a quote and an ampersand in a title, D-232, D-238), `test/h5p/semantics/emptyQuestions.test.ts` and `test/h5p/questionSetEmptyQuestion.browser.int.test.ts` (a question without a content type is left out of what the player gets, D-245) |
| `H5P-003`, `H5P-011` Offline seeding and library audit | `src/h5p/libraries/*` | `test/h5p/libraries/*` (the order of the seed packages in `seedOrder.test.ts` and `seedOrder.int.test.ts`, D-232; the build-secret scan in `libraryBuildSecrets.test.ts`, `buildEnvironmentDumps.test.ts`, `librarySecretScans.test.ts`, `seedSecretScan.int.test.ts` and `librarySecretImport.int.test.ts`), `test/http/packageImport.int.test.ts` |
| `H5P-005`, `PROD-008` Resume learner state | `src/h5p/storage/PrismaContentUserDataStorage.ts`, `learnerStateWrites.ts`, `stateWriteVersion.ts`, `src/http/routes/userDataRoutes.ts` | `test/h5p/PrismaContentUserDataStorage*.int.test.ts`, `test/http/userData.int.test.ts`, `test/http/player.browser.int.test.ts` |
| `H5P-006` Permission system | `src/h5p/HvlPermissionSystem.ts`, `permissions/*`, `permissionSystemGuard.ts`, `permissionCheckedExporter.ts` | `test/h5p/permissions/*`, `test/http/packageDownload.int.test.ts` (a learner, an author who neither owns nor co-authors the activity, and an unknown activity are refused a package download before any file is opened, D-227), `test/h5p/permissionCheckedExporter.int.test.ts`, `test/h5p/HvlPermissionSystem.test.ts`, `test/h5p/permissionSystemGuard.test.ts`, `test/http/*.int.test.ts` |
| `H5P-008` Nynorsk first, and HVL's language overlay for the libraries' English texts in `nn` and `nb` (D-111) | `src/h5p/HvlTranslationCallback.ts`, `storage/LanguageFallbackLibraryStorage.ts`, `storage/LanguageOverlayLibraryStorage.ts`, `languageOverlay/*`, `src/learningDesign/content/h5pTexts*.ts`, `content/h5p-tekstar/`; `src/server/main.ts` hands the start-up's texts to the engine | `test/h5p/HvlTranslationCallback.test.ts`, `test/h5p/LanguageFallbackLibraryStorage.test.ts`, `test/h5p/languageOverlay/*` (the path resolver, the merge, the wrapper; `overlayKeepsShippedTexts.test.ts`: every real entry on the pinned libraries in nn and nb, every other shipped value kept; `languageOverlay.int.test.ts`: the editor's AJAX library data; `languageOverlay.browser.int.test.ts`: a real nn player and nb editor, English unchanged), `test/learningDesign/content/h5pTextsContent.test.ts`, `h5pTextsLibraryChecks.test.ts`, `test/server/startupLanguageOverlay.test.ts`, studio probe P1's `skeletonCreation.browser.int.test.ts` (`ENGLISH_IN_NYNORSK` keeps only «Pause») |
| `H5P-010` Panopto guidance under the video fields, in nn, nb and en (D-111) | `src/h5p/semantics/editorSemanticsHook.ts` (English, through `alterLibrarySemantics`), the overlay (nn, nb), `content/h5p-tekstar/video-guidance.yaml` | `test/h5p/semantics/editorSemanticsHook.test.ts`, `test/h5p/languageOverlay/languageOverlay.int.test.ts`, `test/learningDesign/content/h5pTextsContent.test.ts`, `h5pTextsLibraryChecks.test.ts` |
| `SEC-001` Refuse SVG files (D-155) | `src/h5p/H5pConfigFactory.ts`, `src/security/FileTypeSniffer.ts`, `src/h5p/libraries/packageContentFileTypes.ts`, `src/security/ContentFileHeaders.ts` | `test/security/FileTypeSniffer*.test.ts`, `test/h5p/libraries/packageContentFileTypes.test.ts`, `test/http/editorUpload.int.test.ts`, `test/http/packageImportFileTypes.int.test.ts`, `test/h5p/H5pConfigFactory.test.ts`, `test/security/ContentFileHeaders.test.ts`, `test/h5p/storedSvgFromBefore.int.test.ts` |
| `SEC-002` Allowlist and type sniffing | `src/h5p/H5pConfigFactory.ts`, `src/security/FileTypeSniffer.ts`, `sniff/*`, `src/h5p/libraries/lumiContentCheck.ts` | `test/security/FileTypeSniffer*.test.ts`, `test/security/sniff/jsonSyntax.test.ts`, `test/security/sniff/jsonFileCheck.test.ts`, `test/http/editorUpload.int.test.ts`, `test/h5p/upstream/lumiContentCheck.test.ts`, `test/http/packageImportFileTypes.int.test.ts` |
| `SEC-003` Only admins install libraries; an author's import takes in content only, for libraries installed in the same major and minor version (D-195) | `src/h5p/HvlH5PEditor.ts`, `src/h5p/libraries/packageLibraryCheck.ts`, `packageMainLibrary.ts`, `packageContentCheck.ts`, `src/h5p/editorFormReads.ts` (the content the editor sends back after an upload), `permissions/contentRules.ts` | `test/h5p/HvlH5PEditor.upload.test.ts`, `test/h5p/HvlH5PEditor.uploadNames.test.ts`, `test/h5p/libraries/packageLibraryCheck.test.ts`, `test/h5p/libraries/packageManifest.test.ts`, `test/h5p/libraries/packageManifestShape.test.ts`, `test/http/packageImport.int.test.ts`, `test/h5p/uploadedContentFit.test.ts` and `test/http/uploadedContentFilter.int.test.ts` (the editor's request after an upload), `test/http/ajax.int.test.ts`, `e2e/importPackage.e2e.test.ts` |
| `SEC-004` Headers for user files, every one served from a separate files origin (D-045, D-110's amendment, D-153) | `src/security/ContentFileHeaders.ts`, `src/http/sendUserFile.ts`, `src/http/routes/signedFileRoutes.ts`, `src/http/routes/signedUploadRoutes.ts`, `src/http/securityHeaders.ts`, `src/config/filesOrigin.ts`, `src/http/filesOriginRouter.ts`, `src/http/createH5pRouter.ts` (`createFilesHostRouter`, 404 on `GRANTED_FILE_PATHS`), `src/h5p/HvlUrlGenerator.ts`, `src/h5p/render/playerPage.ts` and `editorIntegration.ts` (`crossorigin`), `src/http/h5pPageCsp.ts` | `test/security/ContentFileHeaders.test.ts`, `test/http/contentFiles.int.test.ts`, `test/http/signedFiles.int.test.ts`, `test/http/securityHeaders.test.ts`, `test/http/filesOrigin.int.test.ts`, `test/http/editorFiles.int.test.ts`, `test/http/h5pPageCspFiles.test.ts`, `test/config/filesOrigin.test.ts`, `e2e/filesOrigin.e2e.test.ts`, `e2e/editorFilesOrigin.e2e.test.ts`, `e2e/editorImageTool.e2e.test.ts`, the image's smoke test (`deploy/smoke/`) |
| `SEC-006` Malware scanning when `CLAMAV_HOST` is set, failing closed, on both upload paths (D-110's amendment) | `src/security/malware/*`, `src/config/malwareScanConfig.ts`, `src/h5p/H5pEditorFactory.ts` (`malwareScanners`), `src/h5p/createH5pRuntime.ts`, `src/http/h5pErrorResponse.ts` (Lumi's own `upload-malware-found` as a safety net) | `test/security/malware/*` (the settings probe in `ClamdSettingsProbe*.test.ts`, `FailClosedMalwareScanner.settings.test.ts`, `clamdProbeStreams.test.ts`, `clamdCheckCli.test.ts` and `laxClamdUpload.int.test.ts`; `realClamd.test.ts` and `realClamdSettings.test.ts` only with `CLAMAV_TEST_HOST`, and the lax case with `CLAMAV_TEST_LAX_PORT`, in CI against a strict and a lax clamd service), `test/http/h5pErrorResponse.test.ts`, `test/config/malwareScanConfig.test.ts`, `test/http/malwareScan.int.test.ts`, `test/http/malwareScanTurns.int.test.ts` (turns between two authors, D-143), the image's smoke test against the stack's clamd (`deploy/smoke/`) |
| `SEC-005` Size limits, archive safety and a package that brings the libraries it needs (D-232) | `src/security/zipEntryGuard.ts`, `src/h5p/libraries/contentFileReferences.ts`, `src/h5p/libraries/packageLibraryCheck.ts`, `src/http/missingPackageLibraries.ts`, `src/h5p/storage/s3Objects.ts`, `src/http/multipartUpload.ts`, `src/http/multipartTextField.ts` (the one field of the editor's request after a package upload, D-195) | `test/security/zipEntryGuard.test.ts`, `test/h5p/s3Objects.test.ts`, `test/http/multipartUpload.test.ts`, `test/http/multipartUploadFields.test.ts` (an upload's text fields, D-143), `test/http/multipartTextField.test.ts`, `test/h5p/libraries/contentFileReferences.test.ts`, `test/http/missingPackageLibraries.test.ts`, `test/http/packageImportMissingLibraries.int.test.ts` |
| `DATA-001` Data inventory | `prisma/schema/*.prisma`, `prisma.config.ts` | `tools/privacy/test/checkInventory.test.mjs`, `test/db/schema.int.test.ts` |
| `DATA-002` Pseudonymous learners | `src/privacy/*`, `src/config/productionChecks.ts`, `src/auth/identity/subjectSources.ts`, `AccountResolver.ts`, `src/lti/launch/ltiAccount.ts`, `src/lti/storage/ltiIdTokenClaims.ts`, `src/security/keys/IdentityHasher.ts`, CHECK constraint in the first migration | `test/privacy/deriveLearnerKey.test.ts`, `test/config/env.test.ts`, `test/db/schema.int.test.ts`, `test/auth/identity/subjectSources.test.ts`, `test/auth/identity/AccountResolver.int.test.ts`, `test/lti/launch/ltiAccount.int.test.ts`, `test/lti/storage/ltiIdTokenClaims.test.ts`, `test/security/keys/IdentityHasher.test.ts` |
| `DATA-009`, `NFR-006` No personal data in logs; the request log with the route pattern and a request ID only (D-109's amendment); the start line on trusted proxies (D-153) | `src/logging/*`, `src/lti/ltijsLogger.ts`, `src/http/requestLog.ts`, `src/http/h5pErrorHandler.ts`, `src/http/pages/portalPages.ts`, `src/http/lastResortError.ts`, `src/http/sendStream.ts`, `src/h5p/PackageFailedError.ts`, `src/h5p/SaveNotStoredError.ts`, `src/h5p/faultReason.ts`, `src/h5p/packageFiles.ts`, `src/http/routes/packageDownloadRoutes.ts`, `src/h5p/h5pStorage.ts`, `src/h5p/storage/StoredFileChangedError.ts`, `src/server/createApp.ts`, `src/lti/http/ltiErrorLog.ts`, `src/server/proxyTrustWarning.ts` | `test/logging/errorSummary*.test.ts` and `test/logging/stackPlaces.test.ts` (an error by its fixed list, D-229), `test/http/errorRequestId.test.ts` (the request ID on the `error` lines), `test/h5p/SaveNotStoredError.test.ts`, `test/learningDesign/mappe/pdfRendererLog.test.ts`, `test/logging/logger.test.ts`, `test/logging/loggerMessages.test.ts`, `test/logging/redactText.test.ts`, `test/logging/authRedaction.test.ts`, `test/lti/ltijsLogger.test.ts`, `test/http/requestLog.test.ts`, `test/http/requestLog.int.test.ts`, `test/http/abandonedDownloadsLog.int.test.ts` (a reader who leaves during a file is no `error` line, D-226), `test/http/packageDownloadLeaving.int.test.ts` and `test/http/packageDownloadFaults.int.test.ts` (the same for a package download, and one `error` line for a file that fails, D-227), `test/http/packageDownload.int.test.ts` (a package that fails before its first bytes is one `error` line and the ordinary answer), `test/h5p/PackageFailedError.test.ts` (the line's one word that says why holds no file name), `test/http/storedFileChanged.int.test.ts` (a stored file that changed while it was read is one `info` line without a file name, D-228), `test/http/packageDownloadChangedFile.int.test.ts` (a package download that meets it has one `error` line with the word `stored-file-changed` and no file name), `test/http/storedFileBroken.int.test.ts` (a storage that keeps failing is one `error` line), `test/lti/http/ltiErrorLog.test.ts`, `test/server/proxyTrustWarning.test.ts` |
| `PROD-012`, `DOC-009` Three languages, Nynorsk first | `src/i18n/*`, `src/lti/ltiLocale.ts` | `test/i18n/translate.test.ts`, `test/lti/ltiLocale.test.ts` |
| `DOC-008` Configuration documented | `src/config/env.ts`, `envParsers.ts`, `.env.example` | `test/config/env.test.ts`, `test/config/envParsers.test.ts`, `test/config/studioEnv.test.ts` |
| `AUTH-001` Feide login (code flow + PKCE) | `src/auth/feide/FeideClient.ts`, `loginTransactions.ts`, `completeFeideLogin.ts`, `feideLoginRoutes.ts`, `src/auth/session/sessionCookies.ts`, `src/auth/audit/AuthAuditRecorder.ts` | `test/auth/feide/FeideClient.test.ts`, `test/auth/feide/loginTransactions.int.test.ts`, `test/auth/feide/feideLogin.int.test.ts`, `test/auth/upstream/openidClientMock.test.ts`, `test/auth/audit/AuthAuditRecorder.int.test.ts`, `test/config/productionChecks.test.ts` |
| `AUTH-002` Feide affiliation → roles | `src/auth/feide/FeideRoleMapper.ts`, `feideGroups.ts`, `feideClaims.ts`, `src/auth/identity/feideId.ts`, `asciiText.ts`, `src/auth/Principal.ts` | `test/auth/feide/FeideRoleMapper*.test.ts`, `test/auth/feide/feideGroups.test.ts`, `test/auth/feide/feideClaims.test.ts`, `test/auth/feide/feideLogin.int.test.ts`, `test/auth/Principal.test.ts`, `test/config/envParsers.test.ts`, `test/auth/identity/feideId.test.ts`, `test/auth/identity/asciiText.test.ts` |
| `AUTH-003` Portal session, CSRF, logout | `src/auth/session/*`, `src/auth/requestPrincipal.ts`, `src/auth/returnTo.ts`, `src/auth/feide/feideLoginRoutes.ts`, `src/http/h5pAuthenticate.ts`, `src/http/h5pLocals.ts` | `test/auth/session/*`, `test/auth/requestPrincipal.test.ts`, `test/auth/returnTo.test.ts`, `test/auth/feide/feideLogout.int.test.ts`, `test/auth/feide/loginTransactions.int.test.ts`, `test/http/h5pAuthenticate.int.test.ts`, `test/http/ownAnswerHeaders.int.test.ts`, `test/web/webAppDeadCookie.int.test.ts`, `test/server/createApp.int.test.ts` |
| `AUTH-004` Data minimisation at login | `src/auth/feide/FeideClient.ts` (`FEIDE_SCOPE`), `feideClaims.ts`, `src/auth/identity/AccountResolver.ts` | `test/auth/feide/FeideClient.test.ts`, `test/auth/feide/feideClaims.test.ts`, `test/auth/feide/feideLogin.int.test.ts`, `test/auth/identity/AccountResolver.int.test.ts` |
| `AUTH-005` Canvas–Feide account linking | `src/auth/identity/linkDecision.ts`, `accountLinking.ts`, `identityLookup.ts`, `src/lti/launch/onDeepLinking.ts`, `src/lti/linkingPlatforms.ts` (`feideLinking`) | `test/auth/identity/linkDecision.test.ts`, `test/auth/identity/accountLinking.int.test.ts`, `test/auth/identity/accountLinkingGuards.int.test.ts`, `test/lti/linkingPlatforms.test.ts` |
| `LTI-001` LTI 1.3 tool with ltijs 7 | `src/lti/LtiProviderFactory.ts`, `ltiRoutes.ts`, `launchFacts.ts`, `http/*`, `platforms/syncLtiPlatforms.ts`, `platforms/LtiDeploymentGuard.ts`, `storage/LtiCacheManager.ts`, `src/server/main.ts` | `test/lti/ltiLaunch.int.test.ts`, `test/lti/upstream/ltijsProvider.test.ts`, `test/lti/http/ExpressRouterHttpHandler.test.ts`, `test/lti/http/ltiErrorPages.test.ts`, `test/lti/platforms/syncLtiPlatforms.int.test.ts`, `test/lti/storage/LtiDeploymentGuard.int.test.ts`, `test/lti/launchFacts.test.ts`, `test/lti/launch/ltiAccount.int.test.ts`, `test/db/ltiDeployments.int.test.ts`, `test/lti/storage/LtiCacheManager.int.test.ts` |
| `LTI-002` PostgreSQL storage for ltijs | `src/lti/storage/*`, `src/lti/platforms/reencryptPlatformKeys.ts`, `src/security/keys/DataEncryption.ts`, `src/jobs/LeasedIntervalJob.ts` | `test/lti/storage/PrismaLtiDatabaseManager.int.test.ts` (runs the `ltiDatabaseContract.ts` suite), `ltiSecretsAtRest.int.test.ts`, `ltiStorageRows.test.ts`, `ltiIdTokenClaims.test.ts`, `ltijsOnPrismaStorage.int.test.ts`, `ltijsResumedLaunch.int.test.ts`, `LtiRecordCleanupJob*.test.ts`, `test/lti/platforms/reencryptPlatformKeys.int.test.ts`, `test/security/keys/DataEncryption.test.ts`, `test/jobs/LeasedIntervalJob.test.ts` |
| `LTI-003` Cookie-less ltik transport | `src/auth/requestPrincipal.ts`, `src/lti/ltikPrincipal.ts`, `src/lti/http/ltiPageHeaders.ts`, `src/lti/play/ltiPlayRoutes.ts`, `src/lti/pages/client/*`, `src/http/securityHeaders.ts` | `test/auth/requestPrincipal.test.ts`, `test/lti/ltikPrincipal.int.test.ts`, `test/lti/http/ltiPageHeaders.test.ts`, `test/lti/pages/ltikLanding.test.ts`, `test/lti/ltiLaunch.int.test.ts`, `test/logging/authRedaction.test.ts`, `test/browser/thirdPartyCookies.browser.test.ts`, `e2e/ltiIframe.e2e.test.ts` |
| `LTI-004` LTI roles, never admin; Canvas's test student is a learner flagged `testUser` (D-102's amendment) | `src/lti/LtiRoleMapper.ts`, `launchFacts.ts`, `ltikPrincipal.ts`, `src/auth/Principal.ts` (`sealPrincipal`) | `test/lti/LtiRoleMapper.test.ts`, `test/lti/launchFacts.test.ts`, `test/xapi/xapiTestUser.int.test.ts`, `test/auth/Principal.test.ts`, `test/lti/ltikPrincipal.int.test.ts`, `test/lti/deepLinking/deepLinking.int.test.ts` |
| `LTI-005`, `PROD-005` Deep Linking picker, place activities in Canvas; «Lag ny aktivitet» and the list's update (D-201) | `src/lti/launch/onDeepLinking.ts`, `src/lti/deepLinking/*`, `src/lti/pages/deepLinkPickerPage.ts`, `deepLinkPickerList.ts`, `deepLinkCreateBox.ts`, `client/deepLinkPicker.js`, `client/deepLinkRefresh.js`, `client/deepLinkListMerge.js` | `test/lti/deepLinking/*`, `test/lti/pages/deepLinkPickerPage.test.ts`, `deepLinkCreateBox.test.ts`, `test/lti/pages/deepLinkPicker.browser.test.ts`, `deepLinkRefresh.browser.test.ts`, `deepLinkRefreshTriggers.browser.test.ts`, `deepLinkRefreshChoice.browser.test.ts`, `deepLinkRefreshStatus.browser.test.ts`, `deepLinkRefreshEnded.browser.test.ts`, `deepLinkPickerGone.browser.test.ts`, `deepLinkPickerFirstMoment.browser.test.ts`, `deepLinkPickerEarlyPress.browser.test.ts`, `deepLinkPickerMessages.test.ts`, `e2e/deepLinking.e2e.test.ts`, `e2e/pickerCreateNew.e2e.test.ts` |
| `LTI-006` Resource-link launch; the editor inside Canvas, on the **Rediger** tab of the web app's Canvas page `/app/play` (D-062: the tabs come with the pages they open) | `src/lti/launch/onResourceLink.ts`, `src/lti/placements/LtiPlacementRecorder.ts`, `src/lti/play/ltiPlayRoutes.ts`, `src/lti/play/ltiEditRoutes.ts`, `src/http/editorView.ts` | `test/lti/ltiLaunch.int.test.ts`, `test/lti/placements/LtiPlacementRecorder.int.test.ts`, `test/lti/launchFacts.test.ts`, `test/lti/ltiEdit.int.test.ts`, `e2e/ltiEditor.e2e.test.ts` |
| `LTI-007` Works after a course copy | `src/auth/principalToH5pActor.ts`, `src/h5p/permissions/contentRules.ts` (D-060), `src/lti/placements/LtiPlacementRecorder.ts` | `test/lti/ltiPlay.int.test.ts`, `test/lti/placements/LtiPlacementRecorder.int.test.ts`, `test/auth/principalToH5pActor.test.ts`, `test/h5p/permissions/contentMatrix.test.ts` |
| `H5P-007` Authenticated H5P AJAX in iframes | `src/auth/requestPrincipal.ts`, `src/auth/session/csrfToken.ts`, `src/http/h5pAuthenticate.ts`, `src/auth/principalToH5pActor.ts`, `src/h5p/HvlUrlGenerator.ts`, `contentFileGrants.ts`, `src/http/routes/signedFileRoutes.ts`, `src/h5p/render/editorIntegration.ts`, `src/http/routes/signedUploadRoutes.ts`, `src/h5p/render/client/editorStart.js` (the editor page saves only once H5P's editor can), `src/h5p/render/client/editorSession.js` (H5P's addresses get the new token after a new login), `src/h5p/render/client/editorTypeRequests.js` (a refused content type is asked for again with the new token), `src/h5p/render/client/editorTypeChoices.js` (a late answer never replaces a newer choice) | `test/http/h5pAuthenticate.int.test.ts`, `test/h5p/editorReadiness.browser.int.test.ts`, `test/h5p/render/editorStartScript.test.ts`, `test/h5p/render/editorSessionScript.test.ts`, `test/h5p/render/editorTypeRequestsScript.test.ts`, `test/h5p/render/editorTypeChoicesScript.test.ts`, `test/h5p/editorNewLogin.browser.int.test.ts`, `test/h5p/editorNewLoginUpgrade.browser.int.test.ts`, `test/h5p/editorNewestChoice.browser.int.test.ts`, `test/http/signedUploads.int.test.ts`, `test/http/editorRoutes.int.test.ts`, `test/auth/requestPrincipal.test.ts`, `test/auth/session/csrfToken.test.ts`, `test/h5p/HvlUrlGenerator.test.ts`, `test/h5p/contentFileGrants.test.ts`, `test/h5p/HvlH5pUser.test.ts`, `test/http/signedFiles.int.test.ts` |
| `PROD-004` Learners see only published activities | `src/http/authErrors.ts` (`hvl:activity-unavailable`), `src/http/routes/playerRoutes.ts`, `src/lti/launch/onResourceLink.ts`, `src/http/pages/messagePage.ts` | `test/http/player.int.test.ts`, `test/lti/ltiLaunch.int.test.ts`, `test/http/h5pAuthenticate.int.test.ts`, `test/http/pages/messagePage.test.ts`, `test/lti/http/ltiErrorPages.test.ts`, `test/server/createApp.int.test.ts` |
| `PROD-006` Share outside Canvas with Feide | `src/http/api/contentSharing.ts`, `contentSharingRoutes.ts`, `src/h5p/permissions/contentRules.ts` | `test/http/api/contentSharing.test.ts`, `test/http/api/contentSharingRoutes.int.test.ts`, `test/h5p/permissions/HvlPermissionSystem.int.test.ts`, `e2e/portalSharing.e2e.test.ts` |
| `NFR-002` Availability: the health check, a clean start and stop, the process's exit on a fault (D-133), the memory limits line and the bounded work at once (D-134), the warning when the event loop did not run for a second or more (D-144), measured by the watch's own clock readings (D-153), a file's connection to the storage let go when its reader leaves (D-226), a package download that opens its files late and closes them all (D-227), a stored file read in pieces so that a reader who waits keeps no connection to the storage, and the number of those connections as a named value (D-228); backups and the restore drill are in `tools/ops`, with the runbook `docs/ops/runbook.md` | `src/server/healthRoutes.ts`, `src/server/main.ts`, `serverProcess.ts`, `processFaults.ts`, `memoryBudget.ts`, `eventLoopWatch.ts`, `src/infra/BoundedGate.ts`, `src/http/sendStream.ts`, `src/h5p/libraryFileStreams.ts`, `src/h5p/packageFiles.ts`, `src/h5p/packageFileStream.ts`, `src/h5p/permissionCheckedExporter.ts`, `src/http/routes/packageDownloadRoutes.ts`, `src/h5p/storage/storedFilePieces.ts`, `src/h5p/storage/piecewiseStream.ts`, `src/infra/s3Client.ts` | `test/server/healthRoutes.test.ts`, `test/server/main.smoke.test.ts`, `test/server/createApp.int.test.ts`, `test/server/serverProcess.test.ts`, `processFaults.test.ts`, `memoryBudget.test.ts`, `eventLoopWatch.test.ts`, `test/infra/boundedGate.test.ts`, `test/http/abandonedDownloads.int.test.ts`, `test/http/sendStreamStorageAnswer.test.ts`, `test/h5p/libraryFileStreams.test.ts`, `test/h5p/packageFileStream.test.ts`, `test/http/packageDownload.int.test.ts`, `test/http/packageDownloadLeaving.int.test.ts`, `test/http/packageDownloadFaults.int.test.ts`, `test/http/stoppedReaders.int.test.ts`, `test/h5p/storage/storedFileReading.test.ts`, `test/h5p/storage/storedFileMemory.test.ts`, `test/h5p/storage/piecewiseStream.test.ts`, `test/h5p/storage/piecewiseStreamUnread.test.ts`, `test/http/largeFileSaves.int.test.ts`, `test/http/pausedMedia.browser.int.test.ts`, `test/infra/s3Client.test.ts`, `tools/ops/test/*` |
| `NFR-001` Performance: the load bench, one node with the mock Canvas and the ten real types, which `tools/load` drives with k6 (D-114's amendment) | `test/load/loadBench.ts`, `test/load/loadDatabase.ts` | `tools/load/test/*` (`loadBench.test.mjs` runs one real visit), `npm run load:smoke` |
| `NFR-007` The server in the Docker image: `node --import tsx src/server/main.ts` as uid 10001, `tsx` a runtime dependency (D-110 and its amendments) | `package.json` (`dependencies`), `src/server/main.ts`, `deploy/` | `deploy/smoke/dockerSmoke.sh` (here and in `.github/workflows/docker.yml`), `tools/deploy-check/test/*` |
| `PROD-003`, `UD-022` Check and publish with acknowledgements | `src/content/*`, `src/http/api/publishRoutes.ts`, `src/http/routes/contentRoutes.ts` (save gate) | `test/http/api/publishRoutes.int.test.ts`, `test/http/api/publishGuards.int.test.ts`, `test/content/*` |
| `PROD-011` Formative-use notice, dismissal remembered | `src/http/api/meRoutes.ts`, `src/lti/pages/deepLinkPickerPage.ts`, `src/lti/pages/client/deepLinkPicker.js` | `test/http/api/meRoutes.int.test.ts`, `test/lti/deepLinking/pickerNotice.int.test.ts`, `test/lti/pages/deepLinkPickerPage.test.ts`, `test/lti/pages/deepLinkPickerFirstMoment.browser.test.ts`, `e2e/deepLinking.e2e.test.ts` |
| `DOC-012` Self-describing API | `src/http/api/*`, `packages/api-contract` | `test/http/api/apiDocs.int.test.ts`, `packages/api-contract/test/*` |
| `PED-001` Phases and labels from content files (and the studio content pipeline, D-082) | `src/learningDesign/content/*`, `content/laeringsdesign/phases.yaml`, `references.yaml` | `test/learningDesign/content/*.test.ts`, fixtures in `test/fixtures/studio-content/` |
| `PED-002`, `PED-003`, `PED-011` The guide as a closed node tree, the public studio routes (overview with availability, guide, pattern detail), a pattern folder in the catalogue (D-083, D-089) | `src/learningDesign/content/guide*.ts`, `patternProse.ts`, `src/learningDesign/http/studioContentRoutes.ts`, `studioContentAnswers.ts` | `test/learningDesign/content/guideMarkdownTree.test.ts`, `guideMarkdownRefused.test.ts` (every refused construct with its line), `guideContent.test.ts` (missing language, parity, markers, citations), `realGuideContent.test.ts` (the repository's own draft guide in nn, nb and en: PED-002's order by structure, every citation resolved, the route's answer against the contract; never ALU's texts), `patternProse.test.ts`, `test/learningDesign/http/studioContentAnswers.test.ts` (a renamed label, the fixture pattern), `studioContentRoutes.int.test.ts` (signed out, Canvas and portal all 200), studio probe P5 `guideMarkdownTokens*.test.ts`, fixture in `test/fixtures/studio-content/guide-fixture/`; ALU's review of the texts is open question Q17 (`docs/reference/alu-review-s5.md`, D-100) |
| `PED-010`, `PED-011`, `PROD-001`, `PROD-009` Patterns as folders, creation from a pattern, formative defaults (D-084, D-085) | `src/learningDesign/content/pattern*.ts`, `skeleton*.ts`, `installedLibraries.ts`, `src/learningDesign/patterns/*`, `src/learningDesign/http/patternRoutes.ts`, `content/laeringsdesign/patterns/` | `test/learningDesign/content/pattern*.test.ts`, `test/learningDesign/content/realPatternContent.test.ts`, `test/learningDesign/content/skeletonUnknownKeys.test.ts`, `test/learningDesign/patterns/pattern*.test.ts`, `test/learningDesign/patterns/patternCreation*.int.test.ts`, `test/learningDesign/patterns/realPattern*.int.test.ts` (every real pattern, every type and phase, nn/nb/en: errors, metadata, IDs, formative switches per type in `realPatternSwitches.ts`), `test/learningDesign/patterns/realPatternSkeletons.test.ts` (the same formative switches and PED-H07 on the built skeletons, without services), `test/learningDesign/http/patternRoutes.int.test.ts` (who may create), `test/learningDesign/patterns/realPatternPlay.browser.int.test.ts` (every created activity starts in the player without an error, nn), `e2e/patternToPublish.e2e.test.ts` (J1's portal part), `test/learningDesign/patterns/uvModuleBookRetry.browser.int.test.ts` (the book in `uv-module` has no «Start på nytt» (Restart), a `SPEC-DEVIATION`, D-245; and an upstream pin: with the button turned on, pressing it on the summary page throws in QuestionSet 1.21's reset, so a finished chapter check cannot be retried; open question Q20), fixture in `test/fixtures/studio-content/pattern-fixture/` |
| `PED-030`, `PED-031`, `PED-032` Learning-design metadata (permission matrix, limits, 409 on a stale `updatedAt`, `patternId` kept), the author's course codes (with Canvas labels kept only when they are course codes) and outcomes, the planner (scope, order, gaps), and what learners see after the View check (D-087, D-088) | `src/learningDesign/metadata/*`, `src/learningDesign/http/learningDesignRoutes.ts`, `src/lti/placements/courseLabel.ts`, `src/content/contentSummaries.ts`, `src/lti/play/appLaunchRoutes.ts`, `src/web/appLaunch.ts` | `test/learningDesign/metadata/learningDesignRoutes.int.test.ts`, `learningDesignReplace.int.test.ts`, `courseCodeRoutes.int.test.ts`, `plannerRoutes.int.test.ts`, `plannerGrid.test.ts`, `outcomeIdentity.test.ts`, `learnerInfo.int.test.ts`, `learningDesignSession.int.test.ts`, `test/lti/placements/courseLabel.test.ts`, `placementCourseLabel.int.test.ts`, `test/lti/appLaunchLearnerInfo.int.test.ts`, `appLaunchLearnerInfoWiring.int.test.ts` |
| `MAPPE-001`, `MAPPE-002` The pedagogisk mappe: the picker's own and co-authored activities (never a stranger's), the template and criteria content (optional until written; allowlisted tags, markers, parity), the criteria set switching every criterion text and the reader's guide, the Del 1 (Part 1) word count without the guide and references, authors' text kept as text (D-094) | `src/learningDesign/content/mappe*.ts`, `src/learningDesign/mappe/*`, `src/learningDesign/http/mappeRoutes.ts`, `mappeAnswers.ts` | `test/learningDesign/content/mappeTemplateLoader.test.ts`, `mappeCriteria.test.ts`, `test/learningDesign/mappe/mappeRender.test.ts`, `mappeView.test.ts`, `mappeExport.int.test.ts`, `mappeRoutes.int.test.ts`, `mappeSession.int.test.ts` (CSRF, a real ltik, no name or title in the logs), `mappeRealContent.test.ts` and `mappeRealContent.int.test.ts` (the repository's own drafts in `content/mappe/` in nn, nb and en: structure only, never ALU's texts) |
| `MAPPE-003` Privacy in the export: the minimum group size with two-sided suppression, no learner data, nothing stored; the stored results, groups of at least *k* per course, version and semester (D-095 and its amendment on the stored results), read only up to the latest midnight in Oslo, as insight's views are, so an export holds no play of today and two exports on one day are the same (D-106's amendment that the mappe ends at midnight too) | `src/privacy/minimumGroupSize.ts`, `src/learningDesign/mappe/activityResults.ts`, `storedActivityResults.ts`, `learnerSummaries.ts`, `resultSemesters.ts`, `MappeService.ts`, `src/server/studioServices.ts` | `test/privacy/minimumGroupSize.test.ts`, `test/learningDesign/mappe/activityResults.test.ts`, `learnerSummaries.test.ts`, `resultSemesters.test.ts`, `storedActivityResults.int.test.ts`, `storedResultsBeforeToday.int.test.ts`, `mappePrivacy.int.test.ts`, `mappePdf.browser.int.test.ts` |
| `MAPPE-004` The tagged PDF from the server's Chromium: isolation, slots, 503s (D-096); the start-up probe and the PDF in the image (D-110's amendments) | `src/learningDesign/mappe/pdf/*`, `src/server/main.ts` | `test/learningDesign/mappe/mappeHtml.test.ts`, `pdfRenderer.test.ts`, `pdfRendererTimeLimit.test.ts` (a stalled browser), `pdfRendererIsolation.browser.test.ts` (no request of the document reaches a listener), `mappePdf.browser.int.test.ts`, `taggedPdf.browser.test.ts` (studio probe P4), `mappeRealContentPdf.browser.int.test.ts` (the PDF of the repository's own mappe in nn, nb and en), `e2e/mappeDownloads.e2e.test.ts` (both downloads from `/mappe`, nothing stored), `test/learningDesign/mappe/pdfAvailability.test.ts`, `test/server/main.smoke.test.ts` (the probe's line), the image's smoke test (`deploy/smoke/`: tagged A4, æ ø å embedded, the sandbox seen in `/proc`) |
| `PROD-001` V-PLACEHOLDER: pattern guidance and missing media (D-086) | `src/validation/rules/placeholderRule.ts`, `guidanceMarkers.ts`, `requiredMedia.ts` | `test/validation/rules/placeholderRule.test.ts`, fixtures in `test/fixtures/content/V-PLACEHOLDER/` |
| `PROD-007` Duplicate an activity: who may copy, what travels, paste paths (D-092) | `src/learningDesign/collaboration/*`, `src/h5p/savedFilePathGuard.ts`, `pasteSourcePaths.ts`, `storage/contentCreations.ts` | `test/learningDesign/collaboration/*`, `test/h5p/savedFilePathGuard.int.test.ts`, `test/h5p/pasteSourcePaths.test.ts`, `test/h5p/contentCreations.test.ts` |
| `PROD-007` Co-authors, the staff directory and the content bank (D-090, D-091): one eligibility rule, `coAuthorSearchableAt` at the Feide login only, rate-limited search that never logs its query, the bank cleared on unpublish and private, an owner's added co-authors limited (D-231) | `src/learningDesign/collaboration/*`, `src/learningDesign/http/collaborationRoutes.ts`, `src/learningDesign/http/studioRouteLimits.ts`, `src/auth/feide/completeFeideLogin.ts`, `src/auth/identity/AccountResolver.ts`, `src/content/ContentPublisher.ts`, `src/http/api/contentSharingRoutes.ts` | `test/learningDesign/collaboration/*.int.test.ts`, `staffEligibility.test.ts`, `test/learningDesign/http/studioRouteLimits.int.test.ts`, `test/learningDesign/http/coAuthorAddsNotCounted.int.test.ts`, `test/auth/feide/coAuthorSearchable.int.test.ts`, `e2e/bankDuplicate.e2e.test.ts` (listing with consent, a colleague's copy from the bank page) |
| `PROD-013` Safe editing: structure signature, the 409 and the confirmed reset, old pages, save as a copy (D-093); a form older than the stored activity, and the question before unsaved work is left (D-248) | `src/learningDesign/safeEditing/*`, `src/content/contentFingerprint.ts`, `src/h5p/render/client/editorUnsaved.js`, `editorFormValues.js`, `src/h5p/editorSaveSteps.ts`, `HvlH5PEditor.ts`, `storage/learnerStateResetWrite.ts` and `storage/PrismaContentStorage.ts` (the reset in the parameter write's transaction), `storage/learnerStateWrites.ts`, `storage/stateWriteVersion.ts`, `src/http/routes/contentRoutes.ts` (`confirmLearnerStateReset`, `/content/:contentId/copy`), `userDataRoutes.ts` | `test/learningDesign/safeEditing/*.test.ts` (signature and gate), `test/h5p/learnerStateResetWrite.test.ts`, `test/learningDesign/safeEditing/safeEditing.int.test.ts`, `safeEditingFailures.int.test.ts` (a failed reset and a failure while Lumi works through the save change nothing), `test/http/saveWhileLearnersAnswer.int.test.ts` (a learner who begins while the files are copied: the author is asked, D-230), `staleStateWrites.int.test.ts`, `saveAsCopy.int.test.ts`, `saveAsCopyLostFile.browser.int.test.ts` (no new version when a file is gone, D-237), `saveChoiceLostFiles.browser.int.test.ts` (the list of missing files stays through the save choice until a save is stored, D-237), `saveChoiceAccess.int.test.ts` (Canvas confirmation, a co-author's copy, a learner refused), `editorRoundTrip.browser.int.test.ts` (an unchanged save through the real editor is text-only), the dialog's real round trip `saveChoiceRoundTrip.browser.int.test.ts`, `saveChoiceKeyboard.browser.int.test.ts` and `saveChoiceCanvas.browser.int.test.ts`, `test/h5p/render/editorSave*.test.ts`, `a11y/axeSaveChoice.a11y.test.ts`; for an outdated form `test/content/outdatedSave.int.test.ts`, `test/content/outdatedSaveOthers.int.test.ts`, `outdatedRoundTrip.browser.int.test.ts`, `outdatedThenReset.browser.int.test.ts` (both questions in turn), `outdatedCanvas.browser.int.test.ts` and `a11y/axeSaveOutdated.a11y.test.ts`; for unsaved work `test/h5p/editorUnsaved*.browser.int.test.ts` and `e2e/unsavedWork.e2e.test.ts`; studio probe P3 `learnerStateAfterEdit*.browser.int.test.ts` (studio probe P7's `editorSaveDialog*.browser.int.test.ts` run a stand-in of the dialog, so they are `upstream pin:` tests of Chromium, not evidence), `e2e/safeEditReset.e2e.test.ts` (a Canvas student's saved progress reset from the portal) |
| `PROD-015` The problem report's address: `SUPPORT_EMAIL`, one plain address checked at start-up, passed to every page in `x-hvli-support`, which a client cannot set (D-156) | `src/config/env.ts`, `src/config/envParsers.ts` (`SUPPORT_ADDRESS_PATTERN`), `src/web/webRoutes.ts`, `src/server/createApp.ts` | `test/config/supportEnv.test.ts`, `test/web/webSupportAddress.int.test.ts`, `test/web/problemReportUnset.browser.int.test.ts`, `e2e/problemReport.e2e.test.ts` |
| `PROD-016` Archive instead of delete: an archived activity is hidden everywhere at once and keeps everything stored with it; the owner or an admin restores it within 30 days; then the removal job removes it (D-181, D-189) | `src/content/ContentArchiver.ts`, `archivedContent.ts`, `ArchivedContentRemovalJob.ts`, `ContentDeleter.ts`, `src/http/api/contentArchiveRoutes.ts`, `src/jobs/LeasedIntervalJob.ts` (the first run ten minutes after the start) | `test/content/archiveRepairs.int.test.ts`, `archivedHidden.int.test.ts`, `archivedContentRemoval.int.test.ts`, `deleteRace.int.test.ts`, `test/http/api/archiveRoutes.int.test.ts`, `test/grades/gradeSyncArchived.int.test.ts`, `test/jobs/leasedFirstRun.test.ts`, `e2e/archiveInCanvas.e2e.test.ts`, `a11y/axeArchiveAdmin.a11y.test.ts` |
| `PROD-017` The admin page: every activity with its owner, and the hand-over to a colleague the co-author search can find (D-182) | `src/admin/*`, `src/http/api/adminRoutes.ts` | `test/admin/handOverRace.int.test.ts`, `test/http/api/adminRoutes.int.test.ts`, `adminHandOver.int.test.ts`, `a11y/axeArchiveAdmin.a11y.test.ts` |
| `UD-020`, `UD-021`, `PED-020` Pre-publish validator and hint rules | `src/validation/*`, `src/config/validationContext.ts`, `content/laeringsdesign/hint-thresholds.yaml` | `test/validation/*`, `test/validation/rules/*`, `test/config/validationContext.test.ts` |
| `UD-003`, `UD-004`, `UD-011` HVL theme inside H5P | `src/h5p/h5pAssets.ts`, `src/http/routes/staticRoutes.ts` (`/h5p/theme`), `packages/hvl-h5p-theme` | `test/h5p/hvlTheme.browser.int.test.ts`, `test/h5p/hvlFeedback.browser.int.test.ts`, `test/h5p/hvlThemeAssets.test.ts`, `test/http/themeRoutes.int.test.ts` |
| `UD-013`, `UD-010` The H5P editor's messages: «✗ Feil:» («✗ Error:» in en) in front, the interface language on each box, and a status region that says each new message once (D-158) | `packages/hvl-h5p-theme/src/editorErrors.js`, `packages/hvl-h5p-theme/scripts/editorErrorPrefix.mjs`, `src/h5p/h5pAssets.ts` | `packages/hvl-h5p-theme/test/editorErrors.test.ts`, `packages/hvl-h5p-theme/test/editorErrorPrefixCss.test.ts`, `test/h5p/editorErrors.browser.int.test.ts`, `a11y/axeEditor.a11y.test.ts` |
| `H5P-009` In H5P's editor, removing a row of a list takes away that row only, and in a branching question a choice of next step stays with its alternative (D-234) and a removal the author cancelled is not carried out later (D-236); the keyboard's focus stays in a list of rows after a removal (`UD-006`, D-245) | `packages/hvl-h5p-theme/src/editorListRows.js`, `packages/hvl-h5p-theme/src/editorBranchingChoices.js`, `src/h5p/h5pAssets.ts` | `packages/hvl-h5p-theme/test/editorListRows.test.ts`, `packages/hvl-h5p-theme/test/editorBranchingChoices.test.ts`, `test/h5p/editorListRows.browser.int.test.ts`, `test/h5p/editorBranchingChoices.browser.int.test.ts`, `test/h5p/editorCancelledRemoval.browser.int.test.ts` |
| `LTI-010`, `H5P-009` The xAPI bridge in the learner's player page only, `reportingIsEnabled` for learners; a Branching Scenario's kept choice statements (D-102, D-115, `SPEC-DEVIATION: D-154`) | `packages/hvl-h5p-theme/src/xapi*.js` (`xapiSingleChoiceSet.js` loads with the theme's scripts in every player page, and the bridge reads it), `src/h5p/render/xapiBridgeConfig.ts`, `playerPage.ts`, `src/h5p/h5pAssets.ts` (`XAPI_BRIDGE_FILES`), `src/http/routes/playerRoutes.ts`, `src/lti/play/ltiPlayRoutes.ts` | `packages/hvl-h5p-theme/test/xapi*.test.ts`, `test/h5p/render/xapiBridgeConfig.test.ts`, `test/http/playerXapiBridge.int.test.ts`, `test/lti/ltiPlayXapiBridge.int.test.ts`, `test/h5p/xapiBridge.browser.int.test.ts`, the learning-data probe P1's `test/h5p/xapiQuestionTypes.browser.int.test.ts` and `xapiContainerTypes.browser.int.test.ts`, `test/h5p/xapiBranchingChoices.browser.int.test.ts` (D-154's probe and upstream pin), `e2e/xapiToCanvas.e2e.test.ts` |
| `LTI-011`, `DATA-012` xAPI ingestion and minimal storage: auth, launch and version checks, limits, the root rules, replays, idempotency, the test student's rows flagged (D-102's amendment, D-103, D-115) | `src/xapi/*`, `src/auth/requestPrincipal.ts` (`setLtiSubject`), `src/auth/session/portalSessionRecord.ts` (`learnerKeyYear`) | `test/xapi/*`, `test/auth/feide/completeFeideLoginYear.test.ts`, `e2e/xapiToCanvas.e2e.test.ts` |
| `LTI-012` Grades to Canvas: one job per placement and learner, the policy over stored results, fair claims, reconciling, the line item URL check, our AGS client, worker, retries, status and retry API, the `sub` cleanup (D-104 and its amendments on the queue and the line item's URL, D-106; a SPEC-DEVIATION from ltijs's `submitScore`) | `src/grades/*`, `src/grades/status/*`, `src/lti/placements/LtiPlacementRecorder.ts`, `src/jobs/jobClock.ts`, `src/server/main.ts` | `test/grades/*` (among them `gradeSyncFlood.int.test.ts`, `gradeJobReconcile.int.test.ts`, `gradeSyncRefusals.int.test.ts`, `storedResultScores.int.test.ts`, `lineItemUrlPolicy.test.ts`, `gradeSyncWindow.int.test.ts`), `test/lti/placements/LtiPlacementRecorder.int.test.ts`, `test/grades/status/*`, the learning-data probe P2 `test/grades/agsClientCredentialsProbe.int.test.ts`, `test/jobs/LeasedIntervalJob.test.ts`, `a11y/axeGradeSync.a11y.test.ts`, `e2e/xapiToCanvas.e2e.test.ts` |
| `LTI-012`, `H5P-005`, `H5P-009` The points of a «Kolonne» (H5P.Column) and of a Summary: a piece counts when the piece itself has reported, finished tasks count after a break, and a Summary opened again keeps every group's point (D-240) | `packages/hvl-h5p-theme/src/columnReportRules.js`, `columnResults.js`, `packages/hvl-h5p-theme/src/summaryRestore.js`, `src/h5p/h5pAssets.ts` | `packages/hvl-h5p-theme/test/columnResults.test.ts`, `columnResultsSaved.test.ts`, `columnResultsTasks.test.ts`, `summaryRestore.test.ts`; `test/h5p/columnResults.browser.int.test.ts`, `columnWholePieces.browser.int.test.ts`, `columnResultsResumed.browser.int.test.ts`, `summaryRestore.browser.int.test.ts`, `e2e/columnScoreToCanvas.e2e.test.ts` |
| `PROD-020` A line under each video a «Kolonne» waits for says that the answers must be sent in (D-243) | `packages/hvl-h5p-theme/src/sendAnswersLine.js`, `packages/hvl-h5p-theme/scripts/sendAnswersTexts.mjs`, `src/h5p/h5pAssets.ts` | `packages/hvl-h5p-theme/test/sendAnswersLine.test.ts`, `sendAnswersButton.test.ts`, `sendAnswersCss.test.ts`; `test/h5p/sendAnswersLine.browser.int.test.ts`, `a11y/sendAnswersLine.a11y.test.ts` |
| `LTI-013` The formative label of a line item, `AGS_LABEL_MODE` (D-105); the picker's no-score notice, and the score of a «Kolonne» with a video or a presentation (`LTI-012`, D-115, D-205, D-241, D-242, D-243) | `src/lti/deepLinking/formativeLabel.ts`, `deepLinkItems.ts`, `noScoreActivities.ts`, `src/h5p/scores/*`, `src/lti/pages/deepLinkPickerPage.ts`, `src/config/env.ts` | `test/lti/deepLinking/formativeLabel.test.ts`, `labelMode.int.test.ts`, `noScoreActivities.test.ts`, `noScoreNotice.int.test.ts`, `noScoreColumns.int.test.ts`, `test/h5p/scores/columnScore.test.ts`, `test/h5p/semantics/emptySubmitScreens*.test.ts`, `test/h5p/videoWithoutSubmitScreen.browser.int.test.ts`, `videoWithSingleChoiceSet.browser.int.test.ts`, `videoWithClosingSummary.browser.int.test.ts`, `columnWithPresentation.browser.int.test.ts`, `e2e/columnScoreToCanvas.e2e.test.ts`, `test/lti/pages/deepLinkPickerNoScore.test.ts`, `submitScreenName.test.ts`, `test/config/canvasExtrasEnv.test.ts` |
| `LTI-008` The NRPS learner count after a launch (D-103); the roster URL only on `CANVAS_ORIGINS` or the platform's own origins (D-106's amendment) | `src/lti/nrps/*` (`nrpsServiceUrl.ts`), `src/lti/launch/onResourceLink.ts`, `src/lti/ltiRoutes.ts`, `src/server/main.ts`, `test/support/gradeBridgeInputs.ts` | `test/lti/nrps/*`, `test/lti/launch/onResourceLinkNrps.test.ts` |
| `INS-001`, `INS-002`, `INS-003`, `INS-005`, `PROD-013` Insight's numbers: participation (the NRPS base), item difficulty, misconceptions (current version only, `SPEC-DEVIATION: D-106`), video engagement; one version, context and fixed period (D-106, D-115) | `src/insight/*` | `test/insight/thirtyLearners.test.ts` (the hand-calculated fixture, `test/insight/fixtures/README.md`), `videoLearners.test.ts`, `misconceptions.test.ts`, `questionCatalogue.test.ts`, `insightScope.test.ts`, `insightStatements.test.ts`, `insightService.int.test.ts`, `e2e/insightInCanvas.e2e.test.ts` |
| `INS-004` A Branching Scenario's decisions: per option the learners' first choices, and how many chose again; current version only; the options in the answer key (D-154) | `src/insight/content/branchingDecisions.ts`, `src/insight/aggregate/branchingChoices.ts`, `src/insight/buildInsightReport.ts`, `src/insight/insightReport.ts`, `src/insight/content/answerKeys.ts`, `src/insight/export/insightCsvRows.ts` | `test/insight/branchingDecisions.test.ts`, `branchingChoices.test.ts`, `branchingSuppression.property.test.ts` (the hand-calculated fixture `test/insight/fixtures/twentyDeciders.ts`, `test/insight/fixtures/README.md`), `test/h5p/xapiBranchingChoices.browser.int.test.ts`, `e2e/branchingInsight.e2e.test.ts`, `a11y/axeInsightBranching.a11y.test.ts` |
| `INS-006` Minimum group size: no value about 1 to *k* − 1 learners, complements, no per-learner route; every period ends at the latest Oslo midnight and never crosses 1 August; test students never count (D-106 and its amendments on suppression and on when a period ends) | `src/insight/suppression/*`, `src/insight/buildInsightReport.ts`, `src/insight/scope/insightPeriod.ts`, `src/insight/data/insightStatements.ts`, `src/insight/http/*` | `test/insight/insightCells.test.ts`, `additiveGroupExhaustive.test.ts`, `insightScope.test.ts`, `insightPeriodEnd.int.test.ts`, `test/xapi/xapiTestUser.int.test.ts`, `e2e/insightInCanvas.e2e.test.ts`, the `[INS-006]` property tests `insightSuppression.property.test.ts` and `test/insight/http/insightSuppressionApi.property.test.ts` (fast-check, D-114) |
| `INS-007`, `PROD-010`, `DATA-007` Who sees insight, in the portal and in `/app/play`, and the audit of each view and download (D-106) | `src/insight/http/insightAccess.ts`, `insightRoutes.ts`, `insightAudit.ts`, `insightApi.ts`, `src/server/createApp.ts` | `test/insight/http/insightPermissions.int.test.ts`, `insightAccess.test.ts`, `insightAuditFirst.test.ts`, `insightRoutes.int.test.ts`, `insightRateLimit.int.test.ts`, `insightApi.int.test.ts`, `e2e/insightInCanvas.e2e.test.ts` |
| `INS-009`, `INS-010` The CSV with the same suppression, and the validator's findings on the tab | `src/insight/export/insightCsvRows.ts`, `src/insight/http/insightCsvText.ts`, `insightFindingsAnswer.ts` | `test/insight/insightCsvRows.test.ts`, `test/insight/http/insightCsvText.test.ts`, `insightFindings.int.test.ts` |
| `DATA-003` The academic year of a learner's rows is the year of their key's secret (D-107) | `src/auth/Principal.ts` (`learnerKeyYearOf`), `src/lti/launch/ltiAccount.ts`, `src/auth/feide/completeFeideLogin.ts`, `src/auth/principalToH5pActor.ts`, `src/h5p/storage/learnerStateYear.ts`, `prisma/migrations/20261030194004_s6_grade_bridge_insight` | `test/lti/launch/ltiAccount.int.test.ts`, `test/auth/feide/completeFeideLoginYear.test.ts`, `test/db/s6Schema.int.test.ts`, `test/privacy/purge/learnerStateYear.int.test.ts` |
| `DATA-003`, `DATA-007` The yearly purge: a dry run, *k*-suppressed snapshots first, the ended years' rows and old learner accounts deleted by stored year, audited; a login that races it starts over (D-107 and its amendments) | `src/privacy/purge/*`, `src/config/env.ts` (`PURGE_RUN_DATE`), `src/server/main.ts`, `src/auth/identity/AccountResolver.ts` | `test/privacy/purge/*`, `test/config/purgeEnv.test.ts`, `test/auth/identity/accountPurgeRace.int.test.ts`, `test/privacy/operationsClis.int.test.ts` |
| `DATA-008`, `DATA-007` Data-subject requests: export and erasure by HVL operations, audited with counts only (D-108 and its amendments) | `src/privacy/dsr/*`, `package.json` (`privacy:dsr`) | `test/privacy/dsr/*`, `test/privacy/operationsClis.int.test.ts` |
| `DATA-010`, `DATA-007` Database roles: the app, migrations and analytics; audit tables append-only for the app (D-109 and its amendments) | `prisma/roles/*`, `src/infra/databaseRolesCli.ts` | `test/db/databaseRoles.int.test.ts`, `databaseRolesDeploy.int.test.ts`, `auditAppendOnly.test.ts`, `test/privacy/operationsClis.int.test.ts` |
| `DATA-007` Audit rows deleted after 2 years by one database function with the limit fixed, run hourly by the server; the app role may run it and still may not delete an audit row (D-157) | `prisma/migrations/20261129120000_audit_retention/`, `prisma/roles/02-grants.sql`, `src/privacy/auditRetention/*` | `test/privacy/auditRetention/*`, `test/db/auditRetentionGrant.int.test.ts`, `auditAppendOnly.test.ts` |
| `DATA-004` Encrypted connections and storage in the EEA, checked at start-up in production (D-109 and its amendments); the rest is the deployment checklist's (document review, D-113) | `src/config/connectionEncryption.ts`, `storageResidency.ts`, `productionChecks.ts`, `src/infra/s3Client.ts`, `src/server/main.ts` (`deployment locations`), `src/infra/databaseRolesCli.ts` (TLS for the roles runner), `src/config/malwareScanConfig.ts` (`CLAMAV_TLS`) | `test/config/connectionEncryption.test.ts`, `storageResidency.test.ts`, `productionChecks.test.ts`, `test/infra/s3Client.test.ts`, `test/server/main.smoke.test.ts`, `test/db/databaseRolesTls.test.ts`, `test/config/malwareScanConfig.test.ts` |
| `DATA-005` The DPIA (data protection impact assessment) input (document review, D-113) | `docs/privacy/DPIA-INPUT.md`, `docs/privacy/DATA-INVENTORY.md`, `docs/privacy/research-export.md` (design only, Q25) | — |
| `UD-010` Language of page and content | `src/h5p/render/playerPage.ts`, `src/validation/activityLanguage.ts`, `src/web/webRoutes.ts` | `test/h5p/render/playerPage.test.ts`, `test/http/player.int.test.ts`, `test/validation/activityLanguage.test.ts`, `test/web/webApp.browser.int.test.ts` |

## Decisions that shape the server

These decisions are in force and explain why the server is built as it is. Each is recorded in full in
[docs/DECISIONS.md](../../docs/DECISIONS.md), which also holds the others. A decision whose reason the sections above
already give beside the code that carries it out is not repeated here.

**The H5P engine and the content types**

- Our own Express 5 routes stand in front of Lumi's H5P server instead of Lumi's ready-made Express adapter,
  `@lumieducation/h5p-express`, whose Express 4 layer let a failed promise end the process, sent internal error
  messages to the browser, served content files without safe headers, left its administration routes without
  authorisation and let downloads skip the permission system (D-035).
- Lumi's `@lumieducation/h5p-server` and its virus-scanner package are pinned at 11.0.40. A newer release is taken only
  by a planned step that reads it first and runs the full gate, because Lumi publishes often and the server relies on
  details of its code (D-232, D-233). The lock around a library install is the service's own class (D-222), and no release
  removes the flaw in uploaded files, so the server's own defences stay (D-219).
- The real content types are cloned from their GitHub repositories at pinned commits and built here, because the H5P
  Hub cannot be reached from the build environment and the accessibility tests need the real types, not stand-ins
  (D-078).
- SVG files are refused on both ways in, upload and package import. h5p-server has an unfixed flaw
  (CVE-2025-7062) through which a script inside an uploaded file, such as an SVG, can run in another person's
  browser (stored cross-site scripting), and none of the ten types needs an SVG (D-155).
- Every uploaded file is served from a separate files origin with a sandbox policy, so a script in a crafted file
  reaches neither the app's origin nor its cookies or the ltik (D-153).
- A teacher's `.h5p` package is accepted when its libraries have the installed major and minor version, because
  H5P.com changes its patch versions all the time; only an admin installs libraries, so an import brings in content,
  never code (D-195).

**Sign-in, Canvas and who is asking**

- ltijs runs on our router, never through its own `listen()`, which would end the process on Ctrl-C, and the server
  makes the checks ltijs 7 leaves out: that the platform is active and that the deployment ID is one `LTI_PLATFORMS`
  lists (D-050, D-051).
- Both entry points end in one `Principal` that always has a user ID, so every route checks one shape, whether the
  person came through Feide or Canvas (D-053).
- The ltik travels as an `Authorization: Bearer` header. It is in an address only where no header can be sent: on the
  page a launch lands on, which removes it at once, and on the two H5P paths whose requests H5P builds itself. Files
  are reached through signed grants, not a token (D-058).
- An ltik reaches only what its kind of launch needs, and a launch is finished only by the browser that began it, so
  a leaked ltik can do no more than its own visit (D-130, D-141).
- An LTI launch never grants `admin`. The role comes only from a Feide login listed in `ADMIN_FEIDE_IDS`, so no
  Canvas role can install libraries or open the admin page (D-059).
- The course of learning data (xAPI statements, insight snapshots, the NRPS learner count) is stored as
  `<platformId>:<contextId>`, because a course ID is unique only within one Canvas. H5P's saved progress keeps the
  bare course ID, since changing it would reset every learner's saved progress (D-103).
- The mock Feide and mock Canvas (`tools/mock-platform`) let the whole server and its tests run without HVL's real
  services (D-049). The browser tests that must prove a flow works in Canvas's frame without third-party cookies
  start full Chromium with those cookies blocked (`launchCookieTestChromium`, D-065); the others use a plain
  Chromium.

**Pages, the web app and the studio**

- The pages that run H5P (the player and the editor) stay server-rendered by Express, and the Next.js web app frames
  them on the same origin. H5P needs its own global jQuery, styles and frames, and a Next.js page always contains
  inline scripts; kept apart, the H5P pages have a policy of their own that runs no inline script at all, only script
  files from our own origin, plus Panopto's embed script when HVL lists a Panopto site (D-067, D-070, D-140).
- YouTube is never allowed, because it loads its own scripts and tracks viewers; outside video comes only from the
  origins in `EXTERNAL_MEDIA_ORIGINS`, such as HVL's Panopto (D-070).
- Deleting archives: the activity is hidden at once and can be restored for 30 days before it is removed, because a
  delete takes learners' progress, results and Canvas placements with it and cannot be undone (D-181).
- «Lag ny aktivitet» in the Canvas picker opens the portal in a new tab, because the Feide login's cookie is blocked
  inside Canvas's frame and the editor needs the room; the picker's list then updates itself (D-201).
- The studio's content (phases, guide, patterns, mappe templates, H5P texts) is YAML and Markdown in `content/`,
  which ALU edits without code. It is checked at start-up, and a bad file stops the server with its file, line and
  key (D-082).
- The mappe's PDF is printed by the server's own Chromium, which makes a tagged PDF with language, title and outline
  from the same HTML (D-096).

**Learning data and grades**

- The xAPI bridge runs only on a learner's player page, and only learners' play is stored: HVL members in the portal
  and the Learner role in Canvas. Guests from other Feide organisations, Canvas observers, unknown roles and the
  activity's authors are left out, so it is much harder to fill an insight group with people of one's own choosing,
  which would undo the suppression of small groups (D-102, D-138).
- Scores reach Canvas from a background worker with our own AGS client, because ltijs's `submitScore` works only
  while a launch's ltik is alive (D-104).
- H5P computes scores in the learner's browser, so they are formative only: a graded placement says so in Canvas,
  and the scores are never exam evidence (D-105).

**Privacy, operations and faults**

- The yearly purge deletes learner data by its stored academic year once a year, by default on 31 August
  (`PURGE_RUN_DATE`, any day from 31 August to 31 December), so that 30 days have passed since the academic year
  ended on 31 July; if the server was down that day, the first hourly check after it starts runs the purge. The
  server cannot remove a secret from its own environment, so HVL operations remove that year's pseudonym secret
  (D-107).
- Data-subject requests are a command-line tool that operations run where the server runs, never a web route, so no
  request from the internet can reach it (D-108).
- Database roles keep the app from changing or deleting audit rows, production requires encrypted connections to the
  database, Redis and S3, and the request log names the route pattern, never the URL or the user (D-109). Audit rows
  are deleted after 2 years by one database function, the only way they leave; the app may run it, and still may not
  delete an audit row itself (D-157).
- The server must be told its mode (`NODE_ENV`), because without it a real installation could run with every
  production check off; and every fault goes through the logger, the one place that removes personal data and
  secrets (D-133).
- Work that holds much memory (insight views, saved states, PDFs, virus scans) runs a few at a time; more waits its
  turn or is refused as busy, and a start-up line says whether the memory limits fit, so a busy server answers
  instead of running out of memory (D-134).
