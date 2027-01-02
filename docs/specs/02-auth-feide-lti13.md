# Spec 02 — Identity: Feide OIDC Portal, Canvas LTI 1.3 Advantage and the Grade Bridge

| | |
|---|---|
| **Status** | Approved for build (v1.0, 2026-10-16) |
| **Load in sessions** | S3: §1–§4, §7, §8 · S6: §4–§8 (launches and Deep Linking, NRPS, grade bridge, data, S3 code map; widened by D-101) |
| **Owns requirement IDs** | `AUTH-*`, `LTI-*` |
| **Code location** | `apps/server/src/auth/`, `apps/server/src/lti/`, `apps/server/src/web/`, `apps/server/src/grades/`, `apps/web/src/api/`, `apps/web/src/features/lti/` |

---

## 1. Verified facts this spec relies on (checked 2026-10-16)

| Fact | Value | Consequence |
|---|---|---|
| Latest `ltijs` | **7.0.7**, Apache-2.0. A full TypeScript rewrite with a `Provider` class (`onResourceLink`, `onDeepLinking`, `LaunchContext`). | The v5 API in the plan (`lti.setup(…, { ltiaas: true })`, `lti.redirect`, `lti.DeepLinking…`) is obsolete. Use v7. (D-005) |
| ltijs 7 engine requirement | `node >= 24` | The runtime is **Node.js 24 LTS**, not 22. (D-001) |
| ltijs 7 storage | Pluggable `DatabaseManager` interface with 14 methods. Ships only MongoDB implementations. Redis cache via `RedisCacheManager`. | We write `PrismaLtiDatabaseManager` for PostgreSQL rather than add MongoDB. `ltijs-postgresql` and `ltijs-sequelize` target v5 and have not been updated since 2022. (D-005) |
| ltijs 7 launch tokens | Each launch yields a signed **ltik** (24 h lifetime). `LaunchContext.redirect()` appends it to the URL. `Provider.getLaunchContext(ltik)` resumes the launch. No session cookie is needed. | This solves the third-party-cookie problem in Canvas iframes by design. |
| ltijs 7 services on `LaunchContext` | `deepLinking.createDeepLinkingForm(items, options)`, `grading.submitScore(lineItemId, score)`, Names & Roles, Dynamic Registration | These are the APIs used below. *Amended:* Deep Linking signs with `createDeepLinkingMessage` and our own form (D-061). `SPEC-DEVIATION` D-104 (2026-10-30): `grading.submitScore` is not used, because it works only from a live ltik; the grade worker has its own AGS client (`LTI-012`). Names & Roles still runs through ltijs during a launch. |
| `openid-client` | **6.x** (ESM-only, functional API: `discovery()`, `buildAuthorizationUrl()`, `authorizationCodeGrant()`) | Older `Issuer`/`Client` class examples do not apply. |
| Canvas platform values (checked 2026-10-21) | `iss` `https://canvas.instructure.com`; OIDC auth `https://sso.canvaslms.com/api/lti/authorize_redirect`; JWKS `https://sso.canvaslms.com/api/lti/security/jwks`; token `https://sso.canvaslms.com/login/oauth2/token` (or `https://<institution-domain>/login/oauth2/token`); `privacy_level` values `anonymous`, `name_only`, `email_only`, `public` | Recorded with Canvas doc and source citations in [`docs/reference/canvas-platform-values.md`](../reference/canvas-platform-values.md); paste-ready key in [`canvas-lti13-developer-key.json`](../reference/canvas-lti13-developer-key.json). |
| Feide OIDC provider (checked 2026-10-16) | Issuer `https://auth.dataporten.no`; endpoints `/oauth/authorization`, `/oauth/token`, `/openid/userinfo`, `/openid/jwks`, `/openid/endsession`; PKCE `S256`; ID tokens `RS256`; Groups API `https://groups-api.dataporten.no/groups` | Recorded with evidence in [`docs/reference/feide-oidc-config.example.json`](../reference/feide-oidc-config.example.json) and [`feide-values.md`](../reference/feide-values.md). Assembled from Feide's documentation and public code; HVL's own client values still come from the Customer Portal. |

Values still marked *(verify)* below must be confirmed from HVL's own exports (Feide Customer Portal,
Canvas Developer Key) or with TeCopp before Session 3 writes code that depends on them. Public values are
recorded with evidence in `docs/reference/` ([reference README](../reference/README.md)).

---

## 2. Two ways in, one identity model

```
                    ┌────────────────────── interaktiv.hvl.no (one public origin) ──────────────────────┐
 Browser (top-level)│  /            → apps/web  (Next.js App Router)                                    │
  Feide portal      │  /api, /h5p   → apps/server (Express)          principal = Feide session (cookie)  │
                    │  /auth/feide/* → OIDC RP (openid-client)                                           │
                    │                                                                                    │
 Canvas iframe      │  /lti/login, /lti/launch, /lti/keys → ltijs Provider                               │
  (3rd-party ctx)   │  → redirect to /app/…?ltik=…  → web stores ltik in memory → Authorization: Bearer   │
                    └────────────────────────────────────────────────────────────────────────────────────┘
 files.interaktiv.hvl.no  → user-uploaded H5P content files only (SEC-004), no cookies, no ltik
```

*In S3 (D-048, D-058):* `apps/web` does not exist yet, so `apps/server` itself renders the start page `/`, the
player `/lti/play` and the Deep Linking picker `/lti/deeplink`; ltijs redirects to those pages with `?ltik=…`
instead of `/app/…`. `apps/web` takes over `/` and `/app/*` in S4. From S6 the player loads content files from the
files origin (`files.<host>/h5p/files/<grant>/…`, or `FILES_BASE_URL`), authorised by a signed grant rather than a
cookie or an ltik; the main origin answers that path with 404. Since D-153 the editor's files and fresh uploads
come from the files origin too, under grants of their own (D-045, D-110's amendment of 2026-11-05, D-153).

*From S4 (D-067, D-068, D-069):* when the web app runs (`WEB_APP` is not `off`), ltijs sends resource-link launches
to `/app/play`, which Next.js renders after Express has resolved the ltik and removed it from what Next.js sees. The
page keeps the ltik in memory and frames the H5P pages `/lti/play?ltik=…` (player) and `/lti/edit?ltik=…` (the
**Rediger** tab), which stay server-rendered. The Deep Linking picker stays the server-rendered page `/lti/deeplink`,
restyled with the token CSS and given the formative notice (`PROD-011`); there is no `/app/deeplink` (D-067
amendment). Without the web app, launches land on `/lti/play` as in S3.

Both entry points resolve to a single server-side **`Principal`**:

```ts
/** What every API handler receives after authentication. Defined in apps/server/src/auth/Principal.ts */
interface Principal {
  userId: string;              // internal UUID; learners have pseudonymous User rows too (D-034, D-053)
  learnerKey: string;          // HMAC pseudonym (DATA-002), always present
  roles: Array<'learner' | 'author' | 'admin'>;   // the H5P role is the highest of them
  mode: 'portal' | 'lti';
  locale: 'nn' | 'nb' | 'en';
  hvlMember: boolean;          // portal: Feide organisation in ALLOWED_FEIDE_ORGS; LTI: false
  feideAuthenticated: boolean; // portal only
  studentAuthor: boolean;      // a student allowed to author through AUTHOR_COURSE_GROUPS (D-059)
  lti?: { platformId: string; deploymentId: string; contextId: string; resourceLinkId?: string;
          contentId?: string; lineItemUrl?: string; messageType: string };
}
```

*Amended in S3 (D-053):* `userId` is always set, and the principal carries the facts the permission system
reads (D-036). `auth/principalToH5pActor.ts` maps it to the H5P actor.

Putting web and API on one origin behind a reverse proxy avoids CORS and keeps the portal session
cookie first-party.

---

## 3. Requirements — Feide portal (standalone access)

#### AUTH-001 · MUST · S3 · Feide OpenID Connect login (Authorization Code + PKCE)
The server is a confidential OIDC relying party, registered in the Feide Customer Portal
(kunde.feide.no) under HVL (realm `hvl.no` *(verify realm)*). It uses `openid-client` 6 with discovery
from issuer `https://auth.dataporten.no` (document `/.well-known/openid-configuration`), plus PKCE
(`S256`), `state` and `nonce`. ID tokens are `RS256`-signed. Scopes:
`openid profile email userid-feide groups-org groups-edu` *(without `email`: amended by D-249 below)*. All six are
valid Feide scope (attribute-group) names. **Always send the scope list explicitly**: a request with `openid` alone
releases every attribute group configured for the client. In the Customer Portal, authorise only the attribute groups
`userinfo-name`, `email` *(not authorised: amended by D-249 below)*, `userid-feide`, `groups-org` and `groups-edu`;
never `userinfo-photo` or `userid-nin`.
- **Acceptance:** The full flow works against a mock OIDC provider in tests. ID tokens with a wrong
  `iss`, `aud`, `nonce` or an expired `exp` are rejected. The client secret is read from an
  environment variable or secret store and is never logged.
- **Verify:** Integration tests with `oauth2-mock-server` (or equivalent); test names `[AUTH-001] …`.
- **Amended (D-131, 2026-11-21):** only a page the person opened starts a login: a request that is no navigation
  is refused, and a page another site opened without a click, or a frame, gets a sign-in page whose button
  starts it. A callback is taken only as a page navigation and uses the pending login up only when its `state`
  is that login's; any other callback is refused and leaves the login in place.
- **Amended (D-133, 2026-11-22):** https for the public URL, Feide, the Groups API, the Canvas origins and the LTI
  platform URLs is required in production and, in any other mode, whenever `PUBLIC_BASE_URL` is not a local address
  (`localhost`, a `.localhost` name, 127.0.0.0/8 or `[::1]`).
- **Amended (D-249):** the login asks for no e-mail address, because nothing uses one. The scope is
  `openid profile userid-feide groups-org groups-edu`, and the attribute groups to authorise are `userinfo-name`,
  `userid-feide`, `groups-org` and `groups-edu`; never `email`, `userinfo-photo` or `userid-nin`.

#### AUTH-002 · MUST · S3 · Map Feide affiliation to roles
After login, call `GET https://groups-api.dataporten.no/groups/me/groups` with the user's Feide access
token (`Authorization: Bearer`). Find the organisation group (`type: "fc:org"`, `id: "fc:org:<realm>"`,
for HVL `fc:org:hvl.no` *(verify realm)*) and read its `membership.affiliation` array. Feide's values are
`faculty`, `student`, `staff`, `alum`, `member`, `affiliate`, `employee` and `library-walk-in`. Course groups
for `AUTHOR_COURSE_GROUPS` come from `groups-edu` as FS groups, e.g. `fc:fs:fs:emne:<realm>:<course-code>:<version>`;
they require HVL's FS integration in Feide *(verify)*.

| Feide affiliation (any of) | Role in HVL Interaktiv |
|---|---|
| `employee`, `faculty`, `staff` | `author` |
| `student` **and** member of an allow-listed course group (config `AUTHOR_COURSE_GROUPS`, e.g. PPU, *Brettspel som didaktisk ressurs*) | `author` (scoped: may author; content visibility limited to the course) |
| `student`, `member`, `affiliate`, `alum`, `library-walk-in` | `learner` |
| Feide ID (claim `https://n.feide.no/claims/eduPersonPrincipalName`, e.g. `name@hvl.no`; needs `userid-feide`) in config `ADMIN_FEIDE_IDS` | adds `admin` |
| Organisation not in `ALLOWED_FEIDE_ORGS` (default `hvl.no`) | `learner` on content shared with "anyone with Feide"; otherwise denied |

- **Acceptance:** A table-driven test covers every row, including users with both `student` and `employee` (→ `author`).
- **Verify:** Unit tests of `FeideRoleMapper`.

- **Amended (D-142, 2026-11-25):** the Feide ID is normalised by one rule at every reader: SP and HTAB trimmed,
  `A`–`Z` lower-cased, every other character as written, then the pattern. Group IDs and the configured lists fold
  ASCII case the same way. Whether a Feide ID may hold letters outside ASCII is still *(verify)* (Q32).

#### AUTH-003 · MUST · S3 · Portal session
The server keeps the session in Redis and gives the browser an opaque ID in a cookie
(`__Host-hvli_sid`; `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`). The session expires after
2 h idle or 12 h absolute. State-changing requests require a CSRF token (synchronizer pattern).
Logout clears the session and redirects the browser to Feide's `end_session_endpoint`
(`https://auth.dataporten.no/openid/endsession`) with `post_logout_redirect_uri` (registered in the
Customer Portal) and `id_token_hint`. Feide requires both, so the raw ID token is kept in the
server-side session only, encrypted at rest and deleted at logout or expiry (D-021).
- **Verify:** Integration tests (expiry, CSRF rejection, logout).
- **Amended (D-131, 2026-11-21):** answers of `/api`, `/auth/session` and the signed-in H5P routes are `no-store`,
  `Cross-Origin-Resource-Policy: same-origin` and framed by our own origin only; portal pages send
  `Cross-Origin-Opener-Policy: same-origin` (LTI pages do not). A page whose request is refused for its CSRF
  token asks `/auth/session` once for the current one and repeats the request.

- **Amended (D-142, 2026-11-25):** a logout clears the session cookie only for the session it ended; a request
  without a live session changes no cookie. *(Replaced by D-249 below:)* A cookie that names no live session is
  cleared only by an answer marked `no-store` or `private`, never by a file that caches may keep.
- **Amended (D-177, 2026-12-01):** every answer of `GET /auth/session` gives a new same-person proof (a nonce and a
  keyed hash of it with the person's internal ID), which names no one. A page repeats a request refused for its CSRF
  token (D-131) only when, sent the proof it was given, the server answers that the session is still the same
  person's; otherwise it repeats nothing, and when the server says it is someone else, it says that someone else is
  signed in in this browser.
- **Amended (D-249):** the portal's editor page carries a same-person proof too, in its settings. It asks
  `GET /auth/session` when its tab is shown, when a save or a copy is refused for its token, when one of H5P's requests
  for a content type is refused because the login is over or the token is old (any 401), and when a save waits for a
  content type that was refused before. It takes the new token only for the same person, for its own requests and for
  H5P's. A refused request for a content type is sent again only then, and its answer fills in a piece only when the
  author has not chosen something else there since. The editor page in Canvas carries no proof and never asks.
- **Amended (D-249):** only a login and a logout set the session cookie. A request whose cookie names no live session
  counts as a request without one, and its answer does not order the cookie deleted: such an order names the cookie,
  not the session it was meant for, so when it arrives after a new login it would delete the new session's cookie. The
  browser keeps the dead cookie until the next login replaces it or the browser closes; its ID opens nothing. One thing
  tells the two requests apart: a refusal under `/h5p` for want of a login says `hvl:session-expired`. One rare case is
  left: when a logout's answer arrives after a whole new login in another tab, it deletes the new cookie, and the
  person logs in once more.

#### AUTH-004 · MUST · S3 · Data minimisation at login
Request only the scopes listed in `AUTH-001`. **Never** request `userid-nin` or read the claim
`https://n.feide.no/claims/nin` (national identity number), or other extended attributes. Feide releases
`name` and `email` for **every** user once those attribute groups are authorised, so the claims mapper
drops them for learners before anything is stored. Store a display name and e-mail *(no e-mail for anyone: amended by
D-090 below)* **only for authors and admins**, who need them for co-author search and attribution. Feide never verifies e-mail
addresses (`email_verified` is always `false`), so e-mail is never used as an identifier; use `sub` or
the Feide ID.
- **Verify:** Unit test asserts the scope string. Integration test asserts that no learner row has a name or e-mail.
- **Amended (D-090, 2026-10-29, S5 review):** `SPEC-DEVIATION`: the e-mail is no longer stored for anyone. Co-author
  search matches the display name or the Feide ID's hash, and the bank and copies show the name only, so a stored
  address had no use; each staff login now clears `User.email`.
- **Amended (D-249):** the login does not ask Feide for the address either (`AUTH-001`). The ID token kept in the
  session for the logout is therefore not expected to hold it, which is checked at the first real login (runbook §9).
  The name is still released for every user and dropped for learners.

#### AUTH-005 · SHOULD · S3 · Link an author's Canvas identity to their Feide identity
The aim is one personal library whether a teacher arrives through Canvas or the portal. To link
them, read the custom claim `feide_login = $Canvas.user.loginId`, configured **only on the Deep Linking
placements** (never tool-wide), so learners' resource-link launches never carry it. The server reads it
only when `LTI-004` yields `author`, ignores unresolved values that start with `$`, and never stores it
for learners. In LTI 1.3 Canvas releases custom-field substitutions whatever the `privacy_level`, so a
test launch must confirm the value and that it equals the Feide ID *(verify with TeCopp)*. If it does not,
use a one-time "Link with Feide" pop-up instead. Learner identities are **never** linked across modes.
- **Verify:** Integration test of the linking flow.

- **Amended (D-142, 2026-11-25):** `feide_login` is read by the login's own Feide ID rule (`AUTH-002`), so a login
  ID in Canvas that only looks like a Feide ID (another character that Unicode would fold or trim) names no
  account.

---

## 4. Requirements — Canvas LTI 1.3 core and Deep Linking

#### LTI-001 · MUST · S3 · LTI 1.3 tool with ltijs 7
`apps/server/src/lti/LtiProviderFactory.ts` builds the ltijs `Provider` with the routes
`/lti/login`, `/lti/launch`, `/lti/keys`, our `PrismaLtiDatabaseManager` and `RedisCacheManager`.
The Canvas platform registration values for Instructure-hosted Canvas are: issuer
`https://canvas.instructure.com`, auth `https://sso.canvaslms.com/api/lti/authorize_redirect`, token
`https://sso.canvaslms.com/login/oauth2/token`, keyset `https://sso.canvaslms.com/api/lti/security/jwks`
(Instructure's documentation and source; the documented token fallback is
`https://<institution-domain>/login/oauth2/token`). Leave ltijs's `authorizationServer` unset, so the
client-assertion `aud` equals the token URL. Beta and test instances use `canvas.{beta,test}.instructure.com`
and `sso.{beta,test}.canvaslms.com`; which one TeCopp's test Canvas is *(verify with TeCopp)*. The
`clientId` and deployment ID come from the Developer Key after the JSON in
`docs/reference/canvas-lti13-developer-key.json` is pasted. The Developer Key's **Redirect URIs** field
(set in the Canvas UI, not in the JSON) must contain exactly `https://interaktiv.hvl.no/lti/launch`.
- **Acceptance:** A full launch against a mock platform (signed with a test key) succeeds. The
  launch is rejected if the signature, `aud`, nonce or deployment ID is wrong, or if the nonce is
  replayed.
- **Verify:** Integration tests `[LTI-001] …`.
- **Amended (D-129, 2026-11-21):** a person from Canvas is known per platform registration: the account and the
  learner pseudonym are derived from issuer, client ID and `sub` (`DATA-002`), so the same `sub` from two
  registrations that send one issuer is two people. Neither issuer nor client ID may contain `|`. A login or
  launch field with a control character, or a claim the database cannot hold, is refused with 400 and the
  «could not be opened from Canvas» page, never answered as a server fault.
- **Amended (D-141, 2026-11-25):** the last step of a launch (ltijs's own second post) is taken only from our own
  page: `Sec-Fetch-Site: same-origin`, or an `Origin` that is ours from a browser that sends no fetch metadata.
  ltijs's three routes have a ceiling of 6 000 requests a minute per network address, a platform's key set is
  fetched at most once a minute, and ltijs asks a platform only on the configured platforms' origins and
  `CANVAS_ORIGINS`, without following a redirect, within 10 seconds and 4 MB.

#### LTI-002 · MUST · S3 · PostgreSQL storage for ltijs
`PrismaLtiDatabaseManager` implements all 14 methods of ltijs's `DatabaseManager`.
`consumeNonce` is atomic: a single `DELETE … RETURNING`, so a nonce can be used once even under
concurrency. ID-token records expire after 24 h and nonces after 10 min, enforced by a cleanup job.
Platform private keys are encrypted at rest with a key from the secret store.
- **Verify:** Run ltijs's contract behaviour (save/get/consume) as a shared test suite. Concurrency test for `consumeNonce`.

#### LTI-003 · MUST · S3 · Cookie-less ltik transport
1. `onResourceLink` and `onDeepLinking` call `context.redirect(res, '/app/…')`, which appends `?ltik=…`.
2. The Next.js page reads `ltik` once and keeps it **only in memory** (React context, never
   `localStorage` or `sessionStorage`). It removes it from the address bar with `history.replaceState`.
3. All API calls send `Authorization: Bearer <ltik>`. H5P iframe URLs carry it through `HvlUrlGenerator` (`H5P-007`).
4. Server middleware resolves `provider.getLaunchContext(ltik)` into a `Principal`. Invalid or expired → 401 with a "please reopen from Canvas" page.
5. Pages that receive an ltik send `Referrer-Policy: no-referrer`. The logger redacts `ltik` in query strings and headers.
6. `Content-Security-Policy: frame-ancestors` lists only the configured Canvas origins (config
   `CANVAS_ORIGINS`, e.g. `https://hvl.instructure.com`, plus TeCopp's test instance and any vanity domain). `sso.canvaslms.com` is
   not an ancestor and is not listed. `X-Frame-Options` is not sent.
- **Acceptance:** A Playwright test with third-party cookies blocked completes launch → play → resume inside a cross-origin iframe.
- **Verify:** Integration and e2e tests; header assertions.
- **Amended (D-130, 2026-11-21):** a request with an ltik (step 3) is answered only when its launch's pages ask for
  it (`lti/ltikScope.ts`): the launched activity for a resource-link launch, no activity for a Deep Linking launch,
  «who am I» and a notice for both; anything else is 403 `hvl:not-from-canvas`. An address with an ltik (step 1) is
  accepted only from a same-origin navigation, or, from a browser that sends no fetch metadata, within ten minutes
  of the launch (`lti/landingLtik.ts`); otherwise the page of step 4 answers.
- **Amended (D-133, 2026-11-22):** every response starts with `Content-Security-Policy: default-src 'none';
  frame-ancestors 'none'`, which each page replaces with its own policy (step 6 for the LTI pages).
  `Strict-Transport-Security` gains `includeSubDomains` only with `HSTS_INCLUDE_SUBDOMAINS=true`.
- **Amended (D-141, 2026-11-25):** step 5 holds for every page that receives an ltik. ltijs's launch page, which
  receives none, is sent with `Referrer-Policy: same-origin`, so that its own post names our origin. The error
  pages of the LTI routes take an ltik out of their address as step 2 does.

#### LTI-004 · MUST · S3 · Map LTI roles safely
| LTI role claim contains | Role |
|---|---|
| `membership#Instructor`, `membership/Instructor#TeachingAssistant`, `membership#ContentDeveloper` | `author` (in this context) |
| `membership#Learner` (only) | `learner` |
| `institution/person#Administrator` or any other role | `author` at most |

**An LTI launch never grants `admin`.** H5P library administration requires a Feide login and the admin allow-list (`AUTH-002`).
- **Verify:** Table-driven unit test, including a forged `Administrator` claim.
- **Amended (D-130, 2026-11-21):** an LTI launch also gives no reach beyond itself: its ltik lists, creates, deletes,
  downloads, copies, publishes and shares nothing, and reaches no activity but the launched one (`LTI-003`).
- **Amended (D-138, 2026-11-22):** the table decides what a launch may do. Whose play is recorded is narrower: of
  the learners, only a launch whose roles hold the context role `Learner` (and Canvas's test student, flagged); an
  observer (`Mentor`), an unknown role and a launch without roles play without a statement being stored (`LTI-011`).

#### LTI-005 · MUST · S3 · Deep Linking 2.0 picker
`onDeepLinking` redirects to `/app/deeplink`. There the author can (a) choose existing activities
(own, co-authored or from the content bank), or (b) create a new one from a pattern (`PROD-001`) and
return when it is published. The server builds content items of type `ltiResourceLink` with
`custom: { contentId }`, `title`, an `iframe` size hint, and, for the graded placement
`assignment_selection` only, a `lineItem` with `{ scoreMaximum: 100, label, resourceId: contentId,
tag: 'hvl-interaktiv' }`. Canvas ignores `lineItem` from `link_selection` and `editor_button`, so those
links never sync grades. It returns the items with `context.deepLinking.createDeepLinkingForm(items)`.
Multiple selection is offered only when the platform sends `accept_multiple: true` (Canvas sends `false`
for `assignment_selection`). Returned resource links always point to `https://interaktiv.hvl.no`.
- **Acceptance:** The auto-submitted form posts a signed JWT to `deep_link_return_url`. Draft activities cannot be returned.
- **Verify:** Integration test decodes and validates the returned JWT. E2e in J1.
- **Amended (D-101, 2026-11-05, S6 step 8):** `SPEC-DEVIATION`: (a) lists own and co-authored activities only, and
  (b) is not built; the content bank and *Create new* pass to HVL's bachelor students
  (`docs/handoff/canvas-studio.md`). "E2e in J1" is J1 split in two: its Canvas half is
  `e2e/journeyPlaceInCanvas.e2e.test.ts`, which places an activity made in the portal.
- **Amended (D-201, 2026-12-04, step 83):** (b) is built as a new tab. Where the platform links Feide (`AUTH-005`) and
  the web app runs, the picker offers «Lag ny aktivitet», which opens the portal's pattern catalogue in a new tab with
  no ltik in its address; the teacher makes and publishes the activity there with their Feide login. Back in the
  picker, the list updates itself (`GET /lti/deeplink/list`, the ltik as a Bearer token only, the page's own checks,
  `no-store`), marks the new activities «Ny» and chooses the newest published one if nothing was chosen. A teacher
  whose Canvas account is not yet joined to Feide reopens the picker once. "E2e in J1" is
  `e2e/pickerCreateNew.e2e.test.ts`, from the picker to the signed answer. (a), the content bank, stays with the
  students under D-101.
- **Amended (D-210):** when the list cannot be updated because the visit from Canvas has ended
  (401 or 403), the picker says so and stops asking on its own; a choice that cannot be placed for the same reason
  gets the same message. A chosen activity the author may not place now (archived or handed over after the page
  was drawn, someone else's, or unknown) is refused with `hvl:deep-link-choice-gone`: 404, the same answer whether
  the activity exists or not, and no title; the page names the activity from its own list when one is ticked.
  Where the page has «Oppdater lista» it says to update the list and choose again, after clearing the choices
  where several can be ticked; otherwise it says to close the window and open it again from Canvas.
- **Amended (D-244):** an empty list does not say that the author has made nothing, since it holds the launch's account
  only. It says that activities made outside Canvas are not lost, that the Canvas and Feide accounts may not be joined
  (`AUTH-005`), and that TeCopp can help. For an account that is joined it says only that there is nothing to choose.

#### LTI-006 · MUST · S3 · Resource-link launch
`onResourceLink` reads `contentId` from the custom claim. It records or updates an `LtiPlacement`
`(platformId, contextId, resourceLinkId, contentId, lineItemUrl)`. Learners get the player. Authors
get the player plus **Rediger** (edit, if owner or co-author) and **Innsikt** (insight) tabs.
- **Acceptance:** An unknown or draft `contentId` gives a friendly error page, not a stack trace or a redirect loop.
- **Verify:** Integration tests.
- **Amended (D-130, 2026-11-21):** the tabs act on the launched activity only: **Rediger** reads and saves that
  activity, **Innsikt** and the score status show it for the launch's course (`LTI-003`).
- **Amended (D-181, 2026-12-01):** an archived activity gives the same friendly page as an unknown one, and its
  placement is kept, so a restore makes the link work again (`PROD-016`).

#### LTI-007 · SHOULD · S3 · Works after Canvas course copy
When a Canvas course is copied, its resource links keep `custom.contentId`. Instructors of the new
course can launch, play and view insight for their own context. They can **duplicate** the activity
into their own library, but cannot edit the original unless they are co-authors.
- **Verify:** Integration test with two contexts and a shared `contentId`.
- **Amended (D-141, 2026-11-25):** stated as a rule: a published activity is opened by any resource link of a
  registered platform and deployment that carries its ID. The picker offers an author only their own and
  co-authored activities; whoever holds a link can place it again, and the owner withdraws the activity by
  unpublishing it.

---

## 5. Requirements — Names and Roles, Dynamic Registration

#### LTI-008 · SHOULD · S6 · Participation denominators via NRPS
If the launch includes the Names and Roles claim, fetch the number of active learners in the
context. Cache it for 1 hour, and use it as the denominator in insight (`INS-001`). **Only counts are
stored**, never member names or e-mail addresses. This needs the developer-key scope
`https://purl.imsglobal.org/spec/lti-nrps/scope/contextmembership.readonly`; with `privacy_level`
`anonymous`, NRPS members carry no name, e-mail or picture in any case.
- **Verify:** Integration test with a mock NRPS endpoint.
- **Amended (D-103, D-104, 2026-10-30):** the count is fetched with ltijs's `context.namesAndRoles` during a launch,
  while the launch context lives, and cached under the platform-scoped context `<platformId>:<contextId>` (D-103), so
  courses with the same ID in two of HVL's Canvas instances never share a count. NRPS paging and role filtering on
  HVL's Canvas are on the students' Canvas acceptance checklist *(verify)* (D-101).
- **Amended (D-141, 2026-11-25):** every page of the roster is asked through `lti/http/LtiOutboundRequests.ts`: a
  «next page» link that names another origin than the platform's own or `CANVAS_ORIGINS` is not followed, nor is a
  redirect.

#### LTI-009 · COULD · S6 · LTI Dynamic Registration
Support Canvas's LTI Dynamic Registration through ltijs 7, so TeCopp can install the tool from one
URL. The JSON developer key in `docs/reference/canvas-lti13-developer-key.json` remains the fallback.
- **Amended (D-101, 2026-10-30):** S6 writes the design only. Trying it needs a Canvas administrator, and a dynamic
  registration must not be undone by the start-up sync of `LTI_PLATFORMS` (D-051). The build passes to HVL's bachelor
  students through the hand-off index (`docs/handoff/README.md`).

---

## 6. Requirements — xAPI-to-AGS grade bridge

#### LTI-010 · MUST · S6 · Capture xAPI in the player
The injected client script (`packages/hvl-h5p-theme/src/xapiBridge.ts`, `H5P-009`) subscribes with
`H5P.externalDispatcher.on('xAPI', …)`. It POSTs each statement to `/api/h5p/xapi`, batched every
2 s and flushed on `pagehide`, with the ltik or CSRF token. Failed posts are retried from an
in-memory queue. They never block or slow down the activity.
- **Verify:** Unit test of the batching queue; Playwright test that statements arrive.
- **Amended (D-102, 2026-10-30):** `SPEC-DEVIATION`: the bridge is plain JavaScript,
  `packages/hvl-h5p-theme/src/xapiBridge.js`, like the theme's other client scripts (there is no browser build for
  TypeScript). It runs once in the top player document (`h5p/render/playerPage.ts`: `/h5p/play/:contentId` in the
  portal, `/lti/play` in Canvas), not inside H5P's iframes (`H5P-009` as amended), and queues each statement once,
  also one that H5P Core relays from its own iframe. The player page loads it only for a learner principal, so
  previews and teachers' plays are never sent. It makes a random `attemptId` for the root activity when the page
  loads and a new one after the root's scored `completed` or `answered` statement (probe P1 checks the real attempt
  boundaries). Credentials: in Canvas the ltik as `Authorization: Bearer` from the page's memory, in the portal the
  session cookie with the `X-CSRF-Token` header; never an ltik in the query. On `pagehide` it flushes with `fetch`
  and `keepalive: true` (not `sendBeacon`, which cannot carry those headers); nothing goes to browser storage. It adds
  no ✓/✗ text (`UD-003` as amended).
- **Amended (D-115, 2026-10-30, probe P1):** `SPEC-DEVIATION` from "It POSTs each statement": the bridge sends only
  what the server stores (`LTI-011` as amended): the page load's first root `attempted`, every `answered` and a root
  `completed`; never `interacted`, `progressed`, or a sub-content `attempted` or `completed`. Each statement is cut
  down to the fields the server reads, with no `actor`, question text, choices or feedback, and answers capped as
  `DATA-012` (as amended) stores them. Each carries a `statementId` (`crypto.randomUUID()`, one per dispatched event)
  and an `attemptId` `<viewId>:<n>`: `viewId` is made once per page load, and `n` starts at 1 and goes up by one right
  after a root result with `score.max` above 0, so a retry, which H5P does not announce, is a new attempt at its next
  result. A batch names its content and the version the page was rendered with, and holds at most 50 items and
  60 000 bytes of JSON, one request in flight; after a network error, a 5xx or a 429 it goes back to the head of the
  queue, after any other 4xx it is dropped. On `pagehide` everything not yet acknowledged, the request in flight
  included, goes in one `keepalive` request within the same limits, oldest first. The bridge is the last script in
  the player's global assets, never the editor's. It registers only in a document that is not one of Core's iframes,
  and at event time does nothing in a document that H5P marks as one (`H5P.isFramed` with `H5P.externalEmbed ===
  false`), so each statement is queued once, by the parent document's bridge, also if H5P's iframe embedding is used.
- **Amended (D-154, 2026-11-28, a probe of BranchingScenario 1.10):** `SPEC-DEVIATION` from "subscribes with
  `H5P.externalDispatcher.on('xAPI', …)`" for one statement: a choice at a decision of a BranchingScenario
  (`INS-004`). H5P dispatches no statement that names the option chosen, but makes the question's own `answered`
  statement for every choice and keeps it on the scenario's list. A fifth player-only script
  (`packages/hvl-h5p-theme/src/xapiBranchingChoices.js`) watches the scenario's `navigated` event from the first
  event the instance raises, and hands the bridge, for each choice made from then on, the kept statement's verb,
  object and context with the index as its only result (not H5P's `completion` or the time spent at the decision).
  The bridge cuts and queues it as it does a dispatched `answered`: the same cut and caps, a `statementId` of its
  own, and the `attemptId` of the attempt the choice was made in (a choice handed on in the same turn as the root
  result that ends its run takes that result's attempt). Nothing is sent for a move that is no choice, for a resume, or
  for a kept entry the script cannot read as that choice. `LTI-011` is not deviated: the server takes the
  statement by the schema and the rules it had.
- **Amended (D-177, 2026-12-01):** the flush made on `pagehide` is also made when the page becomes hidden
  (`visibilitychange`), because a phone may discard a hidden page without `pagehide`, but not while the server's
  own pause (`Retry-After`) lasts: everything not yet acknowledged goes in one `keepalive` request within the same
  limits. The flush is the batch in flight, so newer statements wait until it is answered, and one that fails goes
  back with the server's pause or the backoff. A leave while a flush is on its way sends it again only with newer
  statements that fit beside it in the 64 KiB a browser lets `keepalive` bodies on their way carry together. A hidden
  page sends on the tick with `keepalive`; a page shown again goes on sending every 2 s (`xapiSending.js`).
- **Amended (D-209):** the script that corrects a Single Choice Set's answer
  (`xapiSingleChoiceSet.js`, D-151) loads with the theme's scripts in every player page, because «Ting å sjå på
  att» reads it too (`PROD-019`). It only reads the set's record. The bridge is the five scripts after it, still
  in a learner's page only.

#### LTI-011 · MUST · S6 · Validate and store statements
`/api/h5p/xapi` validates statements with a zod schema. It accepts only verbs it uses
(`answered`, `completed`, `attempted`, `interacted`, `progressed`). It checks that the object belongs
to content the principal may view, and that `0 ≤ score.raw ≤ score.max` and `0 ≤ scaled ≤ 1`. It
rate-limits each learner and activity to 120 statements per minute. Then it stores the minimal
fields defined in `DATA-012` and drops the rest of the statement (including `actor.name` and `actor.mbox`).
- **Verify:** Unit tests for the schema; integration test for rate limiting.
- **Amended (D-102, D-103, 2026-10-30):** statements are stored only from a learner principal; anyone else's request
  stores nothing. In Canvas the content must also be the launched activity. The stored `contextId` is the
  platform-scoped `<platformId>:<contextId>` (D-103, null for a portal play), and the stored `timestamp` is when the
  server received the batch, not what the browser claims.
- **Amended (D-115, 2026-10-30, probe P1):** `SPEC-DEVIATION` from "Then it stores the minimal fields": all five verbs
  are still accepted, but not every accepted statement is stored. Stored: a root `attempted`; a root `answered` that
  is a root result (`LTI-012` as amended), and a sub-content `answered` with a `subContentId`; a root `completed`
  that is a root result and not a replay. Accepted and not stored: `interacted`, `progressed`, a sub-content
  `attempted` or `completed`, a sub-content statement without a `subContentId`, a root `answered` or `completed`
  whose category does not name the activity's main library (`DATA-012` stores no category, and insight and the grade
  queue read every stored root `answered` and `completed` as a root result), and a replay: a root `completed` after
  no stored `answered` since its page load's previous root result (or since the load), whose raw score and maximum
  equal the learner's latest stored root result for the same content, context and version (CoursePresentation
  re-sends its result on resume; BranchingScenario is exempt). A statement is root when `object.id` is the content ID
  with no `?subContentId=`, it has no `h5p-subContentId` extension and no `contextActivities.parent` (`LTI-012` as
  amended). Each item is checked on its own: an invalid one, including one about another activity or whose `scaled`
  differs from `raw / max` by more than 0.0001, is discarded and counted in the log without its content, so it never
  blocks its batch. Besides a request without a valid session and CSRF token or ltik (401) and the rate limit (429),
  a whole batch is refused only when it is about an activity the principal may not view (403; in Canvas, any but the
  launched one), is over 64 KiB (413), or is no batch envelope, holds no item or over 50, or names a version above
  the activity's current one (400; a page keeps the version it was rendered with). The schema ignores `actor` (the
  learner comes only from the principal), and accepts a bare UUID as `object.id`, a missing `context`, a numeric
  `response` (stored as text) and a score without `scaled` when its maximum is 0. The item's `statementId` becomes
  the row's ID and is inserted once, so a batch sent twice (the `pagehide` flush, a request retried after a lost
  answer) stores nothing twice; the stored `timestamp` is the receive time plus the item's place in the batch in
  milliseconds, which keeps the batch's order. A 429 carries `Retry-After`, and nothing from that batch is stored. The
  answer is 202, with no detail per item. Not deviated: the five verbs, the score checks, the View check and the rate
  limit.
- **Amended (D-103, 2026-11-04, step 3 integration):** a learner's batch from a Canvas launch whose context claim
  cannot form `<platformId>:<contextId>` (empty, over 255 characters, or with a line break) is answered 202 and stores
  nothing; the log counts it as `noCourse`. Such a play is neither a portal play (null) nor stored under a made-up
  course.
- **Amended (D-138, 2026-11-22):** "a learner principal" is narrowed to the learners whose play is recorded: in the
  portal an HVL member (a learner from another Feide organisation plays, and stores no statement), in Canvas a
  launch with the context role `Learner` or the test student. And a batch that names a version older than the
  current one is stored only for a learner who already has a statement under that version in that context; any other
  is answered 202 and stores nothing, counted in the log as `closedVersion`.

#### LTI-012 · MUST · S6 · Publish scores to the Canvas gradebook (AGS)
When a statement concerns the **root** content (no `subContentId`), has the verb `completed` or
`answered`, and carries `result.score`, the server applies the activity's attempt policy:

| Policy (author setting) | Score sent to Canvas |
|---|---|
| `best` (default) | highest scaled score so far, ×100 |
| `latest` | latest scaled score, ×100 |
| `mastery` | 100 once the scaled score ≥ threshold (default 0.8), otherwise latest ×100 |

The result goes to a durable `GradeSyncJob` queue. A worker calls
`context.grading.submitScore(lineItemUrl, { userId: sub, scoreGiven, scoreMaximum: 100,
activityProgress: 'Completed', gradingProgress: 'FullyGraded', timestamp })` with exponential
backoff (up to 8 attempts in 24 h). Jobs are idempotent per `(placement, learnerKey, attemptId)`. If
the line item no longer exists, the job is marked `orphaned` and is not retried.
The developer key needs the scopes `…/lti-ags/scope/score` and `…/lti-ags/scope/lineitem.readonly`
(the latter detects orphaned line items). ltijs's grading service works from a `LaunchContext`, which
lives as long as the ltik (24 h); a job still failing after that window stores what it needs to request
a new client-credentials token itself, or is marked failed for the author to retry from a fresh launch.
- **Acceptance:** Learning never waits for grade sync. Authors see a per-activity sync status
  (counts of sent / pending / failed) and can retry failed jobs.
- **Verify:** Integration tests with a mock AGS endpoint (success, 5xx retry, 404 orphaned, idempotency).
- **Amended (D-104, 2026-10-30):** `SPEC-DEVIATION` from the sentence "A worker calls
  `context.grading.submitScore(…)`" only: that method works only from a live ltik, which a background worker does not
  hold and must not store. `AgsScoreClient` (`apps/server/src/grades/`) requests the client-credentials token itself,
  from the first attempt, with a JWT assertion signed by the tool key ltijs stores for the platform, and posts the
  same score body to the line item's `/scores` URL. A job is written only for a learner in a Canvas launch, a root
  statement with `completed` or `answered` and a score, and a placement with a `lineItemUrl`; jobs stay idempotent per
  `(placement, learnerKey, attemptId)`, so a later scored statement of the same attempt updates its job. The worker
  (one node at a time, about every 15 s) coalesces due jobs per `(placement, learnerKey)`, applies the placement's attempt policy to that learner's attempt scores, sends one
  current score and settles the coalesced jobs together. Outcomes: 2xx succeeds; a 404 confirmed with a
  `lineitem.readonly` read marks the job `orphaned`, not retried; a 429, 5xx or network error is retried with
  exponential backoff and jitter, at most 8 attempts, the last within 24 h of the first, then `failed`; a 401 fetches
  a new token once; any other 4xx fails at once. The encrypted `sub` is removed 30 days after the job stops, whatever
  its outcome. Authors see sent, pending, failed and orphaned counts per placement on the activity page and in
  `/app/play` and retry failed jobs there. Not deviated: the score body, the policies, the retry limit, idempotency,
  `orphaned` and the developer key's scopes.
- **Amended (D-115, 2026-10-30, probe P1):** `SPEC-DEVIATION` from the root as "no `subContentId`": no single test
  finds the root (that one takes DragText's context-less `interacted` inside a QuestionSet, and every child of content
  saved without `subContentId`s; H5P's own, no `contextActivities.parent`, takes InteractiveBook's chapter
  `completed`). A statement is **root** when `object.id` is the content ID with no `?subContentId=`, it has no
  `h5p-subContentId` extension and no `contextActivities.parent`. A grade job is written only for a **gradable root
  result**: a root `answered` or `completed` whose `category[0].id` names the activity's main library
  (`http://h5p.org/libraries/<machineName>-<major>.<minor>`), with `score.max` above 0, and not a replay (`LTI-011` as
  amended). `scoreGiven` is `scaled × 100`, never `success`. An attempt holds at most one result (`LTI-010` as
  amended), so each job is one attempt; `latest`, and `mastery` below its threshold, send the score of the job whose
  result was stored last, by `GradeSyncJob.resultAt` (that result's stored `timestamp`), then by the attempt number `n`
  of `<viewId>:<n>`, then by the attempt ID as text (D-115's step-3 amendment). Which result each type sends is
  D-115's table: MultiChoice, Blanks and DragText an `answered` at every «Sjekk»; QuestionSet, Column,
  CoursePresentation and BranchingScenario a root `completed`; InteractiveBook at «Send inn rapport», which the player
  page offers a learner by setting H5P's `reportingIsEnabled` (Q18), and only a learner, never an author's preview;
  InteractiveVideo only with a submit screen its author added; BranchingScenario nothing gradable when its scoring is
  `no-score`; ImageHotspots no statement at all. An activity that sends no score never gets a job, and the Deep
  Linking picker says so for `assignment_selection`. Not deviated: the two verbs, `result.score`, the policies and
  their table.
- **Amended (D-104, two amendments of 2026-11-04, the step-3 security review):** jobs are one per
  `(placement, learnerKey)` (`idempotencyKey` `<placementId>:<learnerKey>`), so one learner can never flood the queue;
  idempotency per `(placement, learnerKey, attemptId)` holds a fortiori. Each new gradable result updates the job, and
  a stopped job is reopened with a new window of 8 attempts in 24 h. The score is computed when it is sent, by the
  placement's policy over the learner's stored gradable results of that activity in that course, in D-115's result
  order. Claiming is fair (one place per learner a run); a job that takes in a result while its score is in flight is
  due again at the next run; each run first reopens a stopped job whose learner stored a newer result 15 to 1 minutes
  earlier (the reconcile pass). The line item URL must parse, use https in production, hold no credentials and have an
  origin in `CANVAS_ORIGINS` or among the platform's own (issuer, authorisation and token endpoints); it is checked
  when a launch records the placement (refused: stored as none, the link is ungraded) and again by the worker before
  any request (refused: the job fails as `line-item-url`). Not deviated: the score body, the policies, the retry limit,
  `orphaned` and the scopes.
- **Amended (D-205, 2026-12-04):** two more kinds of «Kurspresentasjon» (`H5P.CoursePresentation`) send no score, and
  the picker says so for `assignment_selection`: one with `override.activeSurface` set (in that mode H5P never makes
  the object that sends the score from the summary slide, so no root `completed` comes even when a «Gå til
  lysbilete» link reaches that slide), and one with `override.hideSummarySlide` set while no slide holds an
  `H5P.ExportableTextArea` element (there is no summary slide; such an element brings it back, and with it the root
  `completed` when a slide holds a scored task). The picker reads both settings, never `hideSummarySlide` alone, and fetches from the database only the settings that
  decide a reason, not the whole presentation. Not deviated: D-115's table for every
  other CoursePresentation.
- **Amended (D-210):** the picker's note for a scenario set up without scoring names the
  editor's labels as the editor shows them in nn and nb, and a test holds the note to the editor's text files.
- **Amended (D-240):** a «Kolonne» (H5P.Column) sends its root `completed` when every task has reported its own result,
  with the sum of the last results, also when the tasks were done in several visits. Without the theme's scripts H5P
  sends it at the first question of a Single Choice Set or a Summary that stands last, so that one right answer of two
  could give 100, and sends none after a break. Opening a finished activity uses no saved result; only pieces that repeat
  their own result as they open are heard. A Course Presentation left on its summary slide does that, and so does a
  Multiple Choice with automatic checking (off by default), when it takes one answer only or has full score. When every
  task does, the Column sends its score again at each opening, as H5P does without the scripts. The server drops the
  repeat of a Column of presentations as a replay when it equals the latest result (D-115); it cannot tell a repeated
  answer from a new one. A task done again gives a new result. Every number is one H5P reported itself, and the Column
  adds them up.
  - *Still no score after a break:* a state saved without results; a finished Summary, or a finished set with every
    answer right or with its retry turned off, when an answer key in the activity was corrected afterwards (it has no
    button to press again; another set with a mistake can be taken again); a piece without a `subContentId`; and a finished
    video with an end summary whose clip never loads, since the video leaves the summary out of its maximum until then.
  - *A set that counts an answer twice:* a Single Choice Set left between an answer and the next question asks that
    question again when it is opened, and counts both answers. A total above its maximum (3 of 2) is not
    counted: no score comes until the set is taken again. A total within it (2 of 2 where 1 is right) cannot be told
    from a right one, and gives a score that is too high. The server's check that a score is not above its maximum
    sees only the Column's sum, so it stops neither.
  Verify: `apps/server/test/h5p/columnResults.browser.int.test.ts`,
  `apps/server/test/h5p/columnResultsResumed.browser.int.test.ts` and `apps/server/e2e/columnScoreToCanvas.e2e.test.ts`,
  which follows both faults to the mock Canvas's gradebook.
- **Amended (D-241):** a «Kolonne» (`H5P.Column`) can send a score only when at least one piece in it can report one,
  and the picker says so for `assignment_selection` when none can. The opposite does not hold: D-241 lists the known
  cases that send none and get no notice. The types that count are those the installed Column library counts, and a
  test holds the list to its file. An InteractiveVideo in it counts only when its list of submit screens holds one; a
  CoursePresentation only when it can send its own score (as amended by D-205) and `hideSummarySlide` is off. A video
  without a submit screen would still make the Column wait for a score that cannot come, because H5P asks whether the
  list exists and not whether it holds anything, so the player page of a Column leaves the empty list out (`H5P-004`
  as amended) and the Column sends the score of its other tasks. In a book and a presentation the list stays, since
  such a video's points are in their score. When a video with a submit screen counts as a task, the Column sends its
  score only after the learner has chosen «Send inn svar» (Submit Answers) there; the help page says so. A video whose
  only task is its closing Summary does not count, because H5P adds the Summary after the Column has asked, and the
  Column does not wait for it. One rule, in
  `apps/server/src/h5p/scores/`, serves the picker and Insight (`INS-001`). For a Column the database returns only
  each piece's library name and the settings that decide, and equal pieces only once, so a long Column costs the picker
  little. Tests:
  `apps/server/test/h5p/scores/columnScore.test.ts`, `apps/server/test/lti/deepLinking/noScoreColumns.int.test.ts`,
  `apps/server/test/h5p/videoWithoutSubmitScreen.browser.int.test.ts` and
  `apps/server/e2e/columnScoreToCanvas.e2e.test.ts`, which follows the score to the mock Canvas's gradebook.
- **Amended (D-242):** a video whose only scored questions are Single Choice Sets counts as a task like any other video
  with a scored question. In a Column it follows the rules above: with a submit screen the Column waits for «Send inn
  svar» there and sends the video's points too, and without one it sends the score of its other tasks. A book or a
  CoursePresentation whose only task is such a video can send its score. A presentation counts the video also when the
  learner skips it: its points stay in the maximum, so the score is lower. A Column that holds a presentation with such
  a video, or with any other task, waits until the learner has reached the presentation's summary slide. In
  active-surface mode that slide never sends a score, so the Column never sends one either. With `hideSummarySlide` on,
  the presentation is no task and the Column does not wait for it. That such a video counts is H5P's own rule from
  InteractiveVideo 1.28.38; what a book, a presentation and a Column do with a task does not depend on that release.
  InteractiveVideo 1.27, which only the older `H5P.Column` 1.18 offers, does not count a video with only Single Choice
  Sets.
  Tests: `apps/server/test/h5p/videoWithSingleChoiceSet.browser.int.test.ts` and
  `apps/server/test/h5p/videoWithClosingSummary.browser.int.test.ts`.
- **Amended (D-243):** the help page says in a paragraph of its own when a Column sends its score: when every task
  that counts is finished. It names the two types that are finished in a way that is easy to miss, and when each
  counts: a video with questions during playback, which counts only with a submit screen and is finished with «Send inn
  svar»; and a CoursePresentation with tasks, which counts only when `hideSummarySlide` is off and is finished on its
  summary slide. It also says that in active-surface mode such a presentation is never finished, so the Column never
  sends a score. The picker gives no notice about a Column that holds such a presentation beside other tasks. The
  paragraph leaves out the exception of InteractiveVideo 1.27 above, which concerns only activities made with the older
  Column.
  Tests: `apps/server/test/h5p/columnWithPresentation.browser.int.test.ts` (each sentence about a presentation, in
  H5P's player), `apps/web/test/features/HelpTextsShown.test.ts` and
  `apps/server/test/lti/pages/submitScreenName.test.ts`.

#### LTI-013 · MUST · S6 · Score integrity is honest
H5P computes scores in the browser, so a determined student can forge them. The system therefore
(a) labels AGS scores as formative in the line-item `label` suffix "(formativ)", (b) shows the
formative notice (`PROD-011`), and (c) never presents these scores as exam evidence. Server checks in
`LTI-011` reduce accidental and casual manipulation. They are not claimed to prevent deliberate
manipulation. On `assignment_selection`, Canvas uses the line-item `label` as the assignment name and
overwrites the teacher's own name. Whether "(formativ)" belongs in the assignment name, or in the
content item's description instead (with Canvas's `preserveExistingAssignmentName` extension), is a
decision for HVL and ALU *(verify)*.
- **Verify:** Review item in the evaluator guide; unit test for the label suffix.
- **Amended (D-105, 2026-10-30):** `AGS_LABEL_MODE` chooses: `suffix` (the default, as written above: the label is
  «Tittel (formativ)», the title cut when needed so the suffix is never lost) or `preserve` (the label is the title,
  the content item carries Canvas's `preserveExistingAssignmentName`, and its description says the score is
  formative). The suffix is «(formativ)» in every language. Q8 stays open; HVL and ALU's answer changes the setting,
  not the code, and a change affects new placements only. The insight views, the `INS-009` CSV and the grade-sync
  status also say that the scores are formative, computed in the browser and not exam evidence. The unit test checks
  the label in both modes.

---

## 7. Logical data owned by this module

| Entity | Key fields | Personal data? |
|---|---|---|
| `User` | `id`, `kind (staff/learner)`, `displayName?`, `email?` (kept null since S5, D-090), `createdAt` | Staff only |
| `Identity` | `userId`, `provider (feide/lti)`, `subjectHash` (HMAC of `feide\|<Feide ID>` or `lti\|<iss>\|<client-id>\|<sub>`, D-054, D-129), `subjectKeyId` (the `IDENTITY_HASH_KEYS` key that made the hash, D-055), `platformId?` | Pseudonymous |
| `LtiPlatform`, `LtiIdToken`, `LtiNonce`, `LtiAccessToken` | as required by ltijs `DatabaseManager`; `LtiPlatform.privateKeyEncrypted` and `LtiAccessToken.tokenEncrypted` are encrypted with `DATA_ENCRYPTION_KEYS` (D-056) | `LtiIdToken.claims` holds an allowlist of launch claims, including `sub` but no name, e-mail, `lis` or `feide_login` (D-052). Kept for 24 h only; nonces 10 min. |
| `LtiDeployment` | `platformId`, `deploymentId`; replaced from `LTI_PLATFORMS` at start-up (D-051) | No |
| `LtiPlacement` | `platformId`, `contextId`, `resourceLinkId`, `contentId`, `lineItemUrl?`, `attemptPolicy`, `masteryThreshold?` | No |
| `GradeSyncJob` | `placementId`, `learnerKey`, `ltiSub (encrypted)`, `scoreGiven`, `status` (with `orphaned`), `attempts`, `lastError`, `idempotencyKey`; from S6 also `attemptId`, `nextAttemptAt`, `terminalAt` (D-104), `resultAt` (when the job's result was stored; orders the attempts for `latest`, D-115) and `academicYear` (D-107) | `ltiSub` is needed for AGS; encrypted, deleted 30 days after success (amended, D-104: 30 days after `terminalAt`, whether the job succeeded, failed or was orphaned) |
| `AuthAuditEvent` | `at`, `actorUserId?`, `event`, `reason?` (a fixed code), `ipHash?`, `ipKeyId?` (the `IDENTITY_HASH_KEYS` key that made `ipHash`) (D-055, D-064) | Minimal |
| Portal session (Redis, not a table) | `userId`, `roles`, `hvlMember`, `studentAuthor`, `locale`, `learnerKey`, `learnerKeyYear` (from S6: the academic year of the secret behind `learnerKey`, D-107), `csrfToken`, `idTokenEncrypted`, `createdAt`, `lastSeenAt`, under a SHA-256 of the session ID (D-057) | The Feide ID token, encrypted (D-021, D-056). Gone at logout, 2 h idle or 12 h. |
| Login transaction (Redis, not a table) | `state`, `nonce`, `codeVerifier`, `returnTo`, `createdAt`, under a SHA-256 of the transaction ID (D-057) | No. Single use, at most 10 min. |

---

## 8. Code map (S3)

What Session 3 built for §3 and §4, and the tests that prove it. Modules are under `apps/server/src/`; tests are
under `apps/server/` (`test/…` unit and integration tests, `e2e/…` the three Chromium flows of D-065). Test
titles start with the requirement ID, so `npx vitest run -t "AUTH-003"` runs one requirement, and
`npm run test:e2e` runs the browser flows. [`docs/TRACEABILITY.md`](../TRACEABILITY.md) is the complete,
generated list.

**Request path.** `server/createApp.ts` mounts, in this order: trust proxy (`TRUST_PROXY`) → base security headers
(`http/securityHeaders.ts`) → `/healthz` → the portal session (`auth/session/portalSessionMiddleware.ts`) → the
LTI router (`lti/ltiRoutes.ts`: ltijs's `/lti/login`, `/lti/launch` and `/lti/keys` first, then `/static/lti/*`,
`/lti/play`, `/lti/deeplink`, `/lti/deeplink/response` and the LTI error pages) → the Feide routes
(`auth/feide/feideLoginRoutes.ts`: `/auth/feide/login`, `/auth/feide/callback`, `POST /auth/logout`,
`/auth/session`, `/auth/logged-out`) → the start page `/` → `/api` (`auth/requestPrincipal.ts`, then
`PATCH /api/content/:contentId/sharing`) → `/h5p` (`requestPrincipal`, then `http/createH5pRouter.ts`: client
and library files and signed content files first, then `http/h5pAuthenticate.ts` and the other H5P routes) → the HTML 404
page → the error page. `server/main.ts` (`npm start`) syncs `LTI_PLATFORMS`, re-encrypts platform private keys
(D-056) and starts the cleanup jobs before it listens.

| ID | Implemented in | Proved by | S3 scope and open items |
|---|---|---|---|
| `AUTH-001` | `auth/feide/FeideClient.ts` (discovery, `FEIDE_SCOPE`, PKCE `S256`, `client_secret_post`, ID-token signature check with `enableNonRepudiationChecks`, D-054); `auth/feide/loginTransactions.ts` (state, nonce and PKCE verifier bound to the browser by the `__Host-hvli_login` cookie, D-057); `auth/feide/feideLoginRoutes.ts`; `auth/feide/loginRequestCeiling.ts` on `http/addressRequestCeiling.ts` (4 000 requests a minute per network address to the login and the callback together, D-150); `auth/feide/completeFeideLogin.ts`; `auth/identity/AccountResolver.ts`; `auth/audit/AuthAuditRecorder.ts`; `config/httpsRules.ts` (https issuer in production and, off a local address, in every mode) | `test/auth/feide/feideLogin.int.test.ts` (full login against the mock Feide; wrong `iss`, `aud` or `nonce`, expired `exp`, a key outside Feide's JWKS, a missing login cookie); `test/auth/feide/FeideClient.test.ts`; `test/auth/feide/feideLoginCeiling.int.test.ts`; `test/auth/feide/loginTransactions.int.test.ts`; `test/auth/upstream/openidClientMock.test.ts`; `test/auth/identity/AccountResolver.int.test.ts`; `test/config/productionChecks.test.ts` | Mock Feide in `tools/mock-platform` (D-049). HVL's client ID, secret and realm are still open (Q3). |
| `AUTH-002` | `auth/feide/feideGroups.ts` (`GET <FEIDE_GROUPS_API_URL>/groups/me/groups`; any failure is a 503 page, D-054); `auth/feide/FeideRoleMapper.ts` (the role table as D-059 reads it); `auth/feide/feideClaims.ts` (the Feide ID); `auth/identity/feideId.ts` and `auth/identity/asciiText.ts` (the one Feide ID rule, ASCII folding only, D-142); `config/envParsers.ts` (`ALLOWED_FEIDE_ORGS`, `ADMIN_FEIDE_IDS`, `AUTHOR_COURSE_GROUPS`); `auth/Principal.ts` | `test/auth/feide/FeideRoleMapper.test.ts` (every row, including `student` with `employee`); `test/auth/feide/FeideRoleMapper.validity.test.ts`; `test/auth/feide/feideGroups.test.ts`; `test/auth/feide/feideClaims.test.ts`; `test/auth/feide/feideLogin.int.test.ts`; `test/auth/Principal.test.ts`; `test/config/envParsers.test.ts`; `test/auth/identity/feideId.test.ts`; `test/auth/identity/asciiText.test.ts` | D-059: `admin` only for an HVL member; a course group matches exactly or as a prefix followed by `:`, and only while the membership is valid; student authors share `private` only (Q12). Realm `hvl.no` and HVL's FS groups still *(verify)*. |
| `AUTH-003` | `auth/session/SessionStore.ts` (Redis, 2 h idle, 12 h absolute, a new ID at every login, the ID token sealed with `DATA_ENCRYPTION_KEYS`); `auth/session/portalSessionRecord.ts`; `auth/session/portalSessionMiddleware.ts`; `http/h5pLocals.ts` (a refusal under `/h5p` says when the login has run out); `auth/session/sessionCookies.ts` (`__Host-hvli_sid`); `auth/session/csrfToken.ts`; `auth/session/opaqueIds.ts`; `auth/requestPrincipal.ts` (CSRF check on portal requests); `auth/returnTo.ts`; `auth/feide/feideLoginRoutes.ts` (`POST /auth/logout` to Feide's end-session endpoint with `id_token_hint` and `post_logout_redirect_uri` = `<PUBLIC_BASE_URL>/auth/logged-out`; `GET /auth/session` gives page scripts the CSRF token and a same-person proof, and checks one a page sends); `auth/session/samePersonProof.ts` (D-177); `h5p/render/client/editorSession.js` (the open form after a new login, D-249); `h5p/render/client/editorTypeRequests.js` (H5P's refused requests for content types); `h5p/render/client/editorTypeChoices.js` (a late answer never replaces a newer choice); `security/keys/DataEncryption.ts` | `test/auth/session/SessionStore.int.test.ts` (expiry with an injected clock); `test/auth/session/SessionStore.integrity.int.test.ts`; `test/auth/session/portalSessionMiddleware.int.test.ts`; `test/auth/session/lateAnswer.int.test.ts` (late answers to older tabs); `test/web/webAppDeadCookie.int.test.ts`; `test/auth/session/sessionCookies.test.ts`; `test/auth/session/csrfToken.test.ts`; `test/auth/requestPrincipal.test.ts`; `test/auth/returnTo.test.ts`; `test/auth/feide/feideLogout.int.test.ts`; `test/auth/session/samePersonProof.test.ts`; `test/auth/feide/samePersonProof.int.test.ts`; `e2e/sessionChanged.e2e.test.ts`; `e2e/editorNewLogin.e2e.test.ts`; `test/h5p/render/editorSessionScript.test.ts`; `test/h5p/editorNewLogin.browser.int.test.ts`; `test/h5p/editorNewLoginSaves.browser.int.test.ts`; `test/h5p/render/editorTypeRequestsScript.test.ts`; `test/h5p/render/editorTypeChoicesScript.test.ts`; `test/h5p/editorNewLoginUpgrade.browser.int.test.ts`; `test/h5p/editorNewestChoice.browser.int.test.ts`; `test/http/h5pAuthenticate.int.test.ts`; `test/server/createApp.int.test.ts`; `test/logging/authRedaction.test.ts`; also exercised by `e2e/portalSharing.e2e.test.ts` | D-057: own modules, no express-session or csurf; roles are computed at login only. Logout is a POST checked against the CSRF token; without a live session it changes no cookie (D-142). Only a login and a logout set the session cookie (D-249). |
| `AUTH-004` | `auth/feide/FeideClient.ts` (`FEIDE_SCOPE`); `auth/feide/feideClaims.ts` (reads only the two Feide ID claims; the name for authors and admins only; never the e-mail address or the `nin` claim); `auth/identity/AccountResolver.ts` (a profile for staff only); `lti/launch/ltiAccount.ts` (LTI accounts carry no profile); the database `CHECK` on learner rows (first migration) | `test/auth/feide/FeideClient.test.ts` (the exact scope string); `test/auth/feide/feideClaims.test.ts`; `test/auth/feide/feideLogin.int.test.ts` (a learner row has no name or e-mail; no `nin` value is stored in plaintext or logged; the session keeps Feide's ID token only encrypted, D-021, and the token holds no e-mail address, D-249); `test/auth/identity/AccountResolver.int.test.ts` | Feide's `sub` is never stored; the Feide ID is the subject (D-054). |
| `AUTH-005` | `auth/identity/linkDecision.ts` (reads `custom.feide_login` only when `LTI-004` gives `author`, by the login's Feide ID rule in `auth/identity/feideId.ts`, ignores values starting with `$`, picks the D-063 case); `auth/identity/accountLinking.ts` (applies it only for a platform with `"feideLinking": true` in `LTI_PLATFORMS` and a Feide ID whose realm is in `ALLOWED_FEIDE_ORGS`, and only onto an existing Feide account that is not a learner's; the rival check and the write run in one transaction with the Feide account locked; the same person's simultaneous launch is no rival; returns the outcome, which `onDeepLinking` audits: `link.conflict` on the claimant's own account, `link.feide-lti` on the account the launch then uses, either without an actor if the launch fails after linking; D-063 as amended); `auth/identity/identityLookup.ts` (the same row login uses while key rings are mixed); `lti/linkingPlatforms.ts` and `config/envParsers.ts` (`feideLinking`, default false); `lti/launch/onDeepLinking.ts` (links from the in-memory claims before the account is resolved); `lti/storage/ltiIdTokenClaims.ts` (drops `feide_login` before storage, D-052) | `test/auth/identity/linkDecision.test.ts`; `test/auth/identity/feideId.test.ts` (a look-alike login ID names no account); `test/auth/identity/accountLinking.int.test.ts` (Feide first, Canvas first, move, conflict, a second Canvas user audited on their own account, unexpanded `$Canvas.user.loginId`, never stored); `test/auth/identity/accountLinkingGuards.int.test.ts` (`feideLinking` off, a realm outside `ALLOWED_FEIDE_ORGS`, no Feide account to join, a learner's Feide account, a second Canvas user naming the same Feide ID, another platform, mixed key rings); `test/auth/identity/accountLinkingRaces.int.test.ts` (two claimants at once, a double click) | Linking runs only at Deep Linking launches, and only from platforms with `feideLinking`, which is set once TeCopp has confirmed that `$Canvas.user.loginId` equals the Feide ID at HVL (Q4). A Feide identity is never created from the Canvas side. The "Link with Feide" pop-up fallback is not built. |
| `LTI-001` | `lti/LtiProviderFactory.ts` (`Provider`, routes `/lti/login`, `/lti/launch`, `/lti/keys`, `tokenMaxAge` = `LTI_TOKEN_MAX_AGE_SECONDS`); `lti/http/ExpressRouterHttpHandler.ts` (ltijs on our router, D-050); `lti/http/launchPostOrigin.ts`, `lti/http/launchRequestCeiling.ts` and `lti/http/LtiOutboundRequests.ts` (the last step from our own page, the request ceiling, what ltijs may ask a platform; D-141); `lti/ltiRoutes.ts`; `lti/platforms/syncLtiPlatforms.ts` (`LTI_PLATFORMS` → `LtiPlatform` and `LtiDeployment`, D-051); `lti/platforms/LtiDeploymentGuard.ts`; `lti/storage/LtiCacheManager.ts`; `lti/http/ltiErrorPages.ts`; `lti/launchFacts.ts`; `lti/ltijsLogger.ts`; `server/main.ts` | `test/lti/ltiLaunch.int.test.ts` (a full launch from the mock Canvas; a foreign signature, a wrong `aud`, an expired `exp`, another nonce, a replay and an unconfigured deployment are refused); `test/lti/storage/ltijsOnPrismaStorage.int.test.ts`; `test/lti/platforms/syncLtiPlatforms.int.test.ts`; `test/lti/storage/LtiDeploymentGuard.int.test.ts`; `test/lti/http/ExpressRouterHttpHandler.test.ts`; `test/lti/http/ltiErrorPages.test.ts`; `test/lti/upstream/ltijsProvider.test.ts`; `test/server/createApp.int.test.ts` (`/lti/keys`); `test/db/ltiDeployments.int.test.ts` | `SPEC-DEVIATION` D-050: our node-redis `LtiCacheManager` replaces ltijs's `RedisCacheManager`. `authorizationServer` stays unset. Client ID, deployment IDs and TeCopp's instance are still open (Q4). |
| `LTI-002` | `lti/storage/PrismaLtiDatabaseManager.ts` (all 14 methods; `consumeNonce` is one conditional `DELETE`; deployment check in `saveIdToken`); `lti/storage/ltiIdTokenClaims.ts` (claim allowlist, D-052); `lti/storage/ltiRecordLifetimes.ts`; `lti/storage/ltiPlatformRows.ts` and `lti/storage/ltiAccessTokenRows.ts` (encrypted private keys and access tokens, D-056); `lti/storage/LtiRecordCleanupJob.ts` (every 10 min on one node, through `jobs/LeasedIntervalJob.ts`); `lti/platforms/reencryptPlatformKeys.ts`; `security/keys/DataEncryption.ts`; `security/keys/keyring.ts` | `test/lti/storage/PrismaLtiDatabaseManager.int.test.ts` (runs the shared contract suite `test/lti/storage/ltiDatabaseContract.ts`; of 50 concurrent `consumeNonce` calls exactly one succeeds); `test/lti/storage/ltiSecretsAtRest.int.test.ts`; `test/lti/storage/ltiIdTokenClaims.test.ts`; `test/lti/storage/ltiStorageRows.test.ts`; `test/lti/storage/LtiRecordCleanupJob.test.ts`; `test/lti/storage/LtiRecordCleanupJob.int.test.ts`; `test/lti/storage/ltijsResumedLaunch.int.test.ts`; `test/lti/platforms/reencryptPlatformKeys.int.test.ts`; `test/jobs/LeasedIntervalJob.test.ts`; `test/security/keys/DataEncryption.test.ts`; `test/security/keys/keyring.test.ts` | The secret-store key is the `DATA_ENCRYPTION_KEYS` key ring (D-056). |
| `LTI-003` | Step 1: `lti/launch/onResourceLink.ts` and `lti/launch/onDeepLinking.ts` call `context.redirect` to `/lti/play` or `/lti/deeplink`. Step 2: `lti/pages/client/ltikLanding.js` (`history.replaceState`); the ltik stays in a script closure or the `H5PIntegration` URLs. Step 3: `auth/requestPrincipal.ts` (Bearer; a query ltik only on `/h5p/ajax`, `/h5p/contentUserData/…`, `/lti/play` and `/lti/deeplink`, D-058) and `h5p/HvlUrlGenerator.ts`. Step 4: `lti/ltikPrincipal.ts` (also checks `platform.active` and the deployment; any failure is 401 `hvl:ltik-invalid`) and `lti/http/ltiErrorPages.ts`. Steps 5 and 6: `lti/http/ltiPageHeaders.ts`, `http/securityHeaders.ts`, `logging/redactText.ts`, `logging/redactPersonalData.ts`. Also `lti/play/ltiPlayRoutes.ts` and the storage guards `lti/pages/client/ltijsStorageGuard.js` and `lti/pages/client/h5pStorageGuard.js` (D-050) | `e2e/ltiIframe.e2e.test.ts` (the acceptance test: launch → play → answer → reopen in a cross-site iframe, in full Chromium with third-party cookies blocked after a canary check, once with partitioned frame storage as in stock Chrome and once with frame storage blocked, through LTI Platform Storage); `test/browser/thirdPartyCookies.browser.test.ts`; `test/lti/ltikPrincipal.int.test.ts`; `test/lti/ltiLaunch.int.test.ts`; `test/lti/http/ltiPageHeaders.test.ts`; `test/lti/pages/ltikLanding.test.ts`; `test/auth/requestPrincipal.test.ts`; `test/http/h5pAuthenticate.int.test.ts`; `test/http/securityHeaders.test.ts`; `test/logging/authRedaction.test.ts`; `test/lti/deepLinking/deepLinking.int.test.ts` | `SPEC-DEVIATION` D-048: server-rendered pages instead of Next.js `/app/…` until S4. Where frame storage is blocked and the platform sends no `lti_storage_target`, ltijs cannot recover its state and the launch ends on our "launch failed" page; Canvas sends it (D-050). |
| `LTI-004` | `lti/LtiRoleMapper.ts` (an allowlist that yields only `learner` or `author`; `TestUser` gives `learner`, D-059); `auth/Principal.ts` (`sealPrincipal` refuses an LTI `admin`); `lti/ltikPrincipal.ts`; `lti/launch/ltiAccount.ts`; `lti/launch/onDeepLinking.ts` (a learner's Deep Linking launch is refused with 403) | `test/lti/LtiRoleMapper.test.ts` (the table and forged `Administrator` sets); `test/auth/Principal.test.ts`; `test/lti/ltikPrincipal.int.test.ts`; `test/lti/launch/ltiAccount.int.test.ts`; `test/lti/deepLinking/deepLinking.int.test.ts` | D-059: unknown roles give `learner`. |
| `LTI-005` | `lti/launch/onDeepLinking.ts` (redirect to `/lti/deeplink`); `lti/deepLinking/deepLinkRoutes.ts` (`GET /lti/deeplink`, `POST /lti/deeplink/response` with the ltik as Bearer only); `lti/deepLinking/deepLinkActivities.ts` (own and co-authored activities; drafts listed, refused with 409); `lti/deepLinking/deepLinkItems.ts` (items; `lineItem` only for `assignment_selection`; several items only when `accept_multiple` is `true`; http(s) return URL only); `lti/pages/deepLinkPickerPage.ts`; `lti/pages/client/deepLinkPicker.js`; D-201: `lti/deepLinking/deepLinkCreateOffer.ts` and `lti/pages/deepLinkCreateBox.ts` («Lag ny aktivitet»), `lti/deepLinking/deepLinkListRoute.ts` (`GET /lti/deeplink/list`), `lti/pages/deepLinkPickerList.ts` (one renderer of the list), `lti/pages/client/deepLinkRefresh.js` (when to ask) and `lti/pages/client/deepLinkListMerge.js` (the merge by activity), `http/pages/assets/deepLinkCreate.css`; `apps/web/src/features/canvasReturn/` (the line in the tab) | `test/lti/deepLinking/deepLinking.int.test.ts` (the mock Canvas verifies the returned JWT); `test/lti/deepLinking/deepLinkList.int.test.ts`; `test/lti/deepLinking/deepLinkCreateOffer.int.test.ts` and `deepLinkCreateOffer.test.ts`; `test/lti/pages/deepLinkCreateBox.test.ts`; `test/lti/pages/deepLinkRefresh.browser.test.ts` and `deepLinkRefreshTriggers.browser.test.ts`; `e2e/pickerCreateNew.e2e.test.ts` (J1 from the picker); `test/lti/deepLinking/deepLinkItems.test.ts`; `test/lti/deepLinking/deepLinkActivities.int.test.ts`; `test/lti/pages/deepLinkPickerPage.test.ts`; `e2e/deepLinking.e2e.test.ts`; also `test/lti/storage/ltijsResumedLaunch.int.test.ts` (titled `LTI-002`: a resumed launch signs a Deep Linking response from the stored settings) | `SPEC-DEVIATION` D-048: `/lti/deeplink`, not `/app/deeplink`. `SPEC-DEVIATION` D-101 (amending D-061 and D-098): the picker has no content bank, which passes to HVL's bachelor students (`docs/handoff/canvas-studio.md`); "new from a pattern" is a new tab of the portal (D-201); ltijs's `createDeepLinkingMessage` with our own form replaces `createDeepLinkingForm`; the placement comes from Canvas's `https://www.instructure.com/placement` claim *(verify)*, else the custom field `hvl_placement` (Q13). |
| `LTI-006` | `lti/launch/onResourceLink.ts` (reads `custom.contentId`, runs the View check, records the placement, redirects to `/lti/play`); `lti/launchFacts.ts`; `lti/placements/LtiPlacementRecorder.ts`; `lti/play/ltiPlayRoutes.ts`; `lti/http/ltiErrorPages.ts` | `test/lti/ltiLaunch.int.test.ts` (the placement is recorded; an unknown or draft activity, or none, gets one 404 page); `test/lti/placements/LtiPlacementRecorder.int.test.ts`; `test/lti/launchFacts.test.ts` | `SPEC-DEVIATION` D-062: both roles get the player in S3; **Rediger** comes with the editor page (S4) and **Innsikt** with insight (S6). The owner may preview their own draft (`PROD-004`). |
| `LTI-007` | `lti/placements/LtiPlacementRecorder.ts` (one placement per platform, course and resource link); `auth/principalToH5pActor.ts` (learner state per course); `h5p/permissions/contentRules.ts` (D-060: an author may View a published activity their own launch opened; Edit stays with owner and co-authors); `lti/launch/onResourceLink.ts`; `lti/play/ltiPlayRoutes.ts` | `test/lti/ltiPlay.int.test.ts` (two courses, one activity: separate placements and learner state; the copied course's teacher plays but cannot edit); `test/lti/placements/LtiPlacementRecorder.int.test.ts`; `test/h5p/permissions/contentMatrix.test.ts`; `test/auth/principalToH5pActor.test.ts` | `SPEC-DEVIATION` D-101 (amending D-062 and D-098): the **duplicate** in Canvas and a copied course's **Innsikt** tab pass to HVL's bachelor students (`docs/handoff/canvas-studio.md`); the insight API already admits that course's teacher for their own course; the portal has the duplicate from S5 (`PROD-007`). |

**Test support.** `test/support/appTestbed.ts` runs the whole app (`createApp`) on a real port with the mock Canvas
and mock Feide from `tools/mock-platform` (D-049) pointed at it. `test/support/ltiLaunchDriver.ts` plays the
browser through login initiation, the platform's authorisation endpoint and ltijs's two-step launch;
`test/support/feideTestbed.ts` does the same for a Feide login. `test/support/thirdPartyCookies.ts` starts full
Chromium with third-party cookies blocked and checks a canary first (D-065). The mock platform has its own tests
in `tools/mock-platform/test/`. To try the flows by hand, run `npm run mock:platform` (mock Canvas on
`http://127.0.0.1:4100`, mock Feide on `http://localhost:4200`, for a tool at `http://localhost:3000`) with an
`apps/server/.env` copied from `.env.example` (which already holds the mock's values), then run `npm start`.
