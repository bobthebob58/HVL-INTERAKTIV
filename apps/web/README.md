# apps/web

## Purpose

The web pages of HVL Interaktiv, built with Next.js (App Router), React and Tailwind CSS v4 on the design tokens of
HVL (Høgskulen på Vestlandet, Western Norway University of Applied Sciences). They are the application around the H5P
pages: the start page with the person's activities, the activity page with the tabs **Spel** (Play), **Rediger**
(Edit) and **Sjekk og publiser** (Check and publish), the new-activity page, the Canvas page `/app/play`, help and the
privacy notice, and the læringsdesign (learning design) studio: the public guide and pattern pages, and the planner,
the content bank and the pedagogisk mappe (teaching portfolio) for authors (D-089). In the portal, people sign in with
Feide, the national login service for Norwegian education. The H5P player and editor
themselves are server-rendered by Express under their own strict script policy (D-067); these pages frame them on the
same origin.

The app has **no server endpoints of its own**: no route handlers, server actions, middleware or API routes
(`test/appStructure.test.ts` enforces it). Every data request goes from the browser to the Express API, which checks
the portal's session cookie and cross-site request forgery (CSRF) token or, inside Canvas, the Learning Tools
Interoperability (LTI) launch token, the ltik, sent as `Authorization: Bearer`. Express runs this app inside its own
process. Before a request reaches Next.js, Express removes cookies, tokens, the `ltik` query and every `x-hvli-*`
header the browser sent, then sets its own (the page's locale, a Canvas launch, the support address), so a browser
cannot forge them (D-068, `apps/server/src/web/webRequestContract.ts`). Server components therefore render only the
shell and what these headers carry; client components fetch the data.

**Waiting for HVL.** HVL's logo files are not yet supplied (open question Q2 in `PROGRESS.md`): the header shows the
site name as text until `src/config/branding.ts` names them. HVL's data protection officer must review the privacy
notice (Q6).

**The studio.** It has the public guide with the phase matrix and the pattern catalogue, the pattern pages with
«Lag frå dette mønsteret» (Create from this pattern), the planner, the content bank and `/mappe` with its two
downloads (Markdown and PDF), and on the activity page the **Læringsdesign** (Learning design) and **Deling**
(Sharing) tabs and the editor's save choice (D-089). The studio's texts come from the repository's top-level
`content/` folder, which the server reads, and are drafts until ALU, HVL's unit for the development of learning and
teaching, confirms them (Q17). So are four groups of this app's own texts in `src/i18n/locales/`, each with its
section of `docs/reference/alu-review-s5.md`: the bank's consent text (§8), the privacy page's sentences about
colleagues (§9), the guide page's working title (§4) and the help page's advice (§9b: which content type suits what,
when to pick each of the four types that combine tasks, two tips and two definitions). The
content bank is not offered inside Canvas's Deep Linking picker, where a teacher chooses an activity to place in a
course; that part passes to HVL's bachelor students (D-101, `docs/handoff/canvas-studio.md`). Creating a new activity
from the picker is described below. The activity page's tabs come from a registry
(`src/features/activity/tabs/activityTabs.ts`), so a new tab is one file and one line.

**Scores and insight.** The activity page and the Canvas page `/app/play` have two more tabs for the activity's
authors: **Poeng til Canvas** (Scores to Canvas; `src/features/gradeSync/`: the formative scores sent to Canvas per
placement, with a retry of the failed ones) and **Innsikt** (Insight; `src/features/insight/`: aggregates to prepare the
seminar, the «Ta opp i samlinga» (Bring up at the seminar) list, a CSV download and the pre-publish check's findings).
Any value that concerns 1 to *k* − 1 learners is hidden, where *k* is the minimum group size (the server's
`MIN_GROUP_SIZE`, 5 by default). Other values may be hidden too, when showing them would give a hidden count or a
hidden total back; a count of 0 is shown unless that rule hides it (D-106). Both tabs are in the accessibility suite (`npm run test:a11y`) and the
end-to-end journeys (`npm run test:e2e`) on the built app.

**Creating and editing from Canvas.** «Lag ny aktivitet» (Create a new activity) in Canvas's picker opens
`/laeringsdesign?kjelde=canvas` (*kjelde*: source) in a new tab; every portal page in that tab says it came from Canvas, and after
publishing it tells the teacher to go back to the Canvas tab (`src/features/canvasReturn/`, D-201). **Rediger** shows
the pattern's guidance beside the editor, in the portal and on `/app/play` (`src/features/activity/patternGuide/`,
D-202).

## How to run

In the service, the server runs this app inside its own process (`WEB_APP` below). To look at the pages without the
server, run `npm run preview:web` from the repository root: sample data, nothing saved
([tools/web-preview](../../tools/web-preview/README.md)).

```bash
npm run build                         # every workspace's build: apps/web (next build) into apps/web/.next, and the
                                      # generated CSS of the design tokens and the H5P theme
WEB_APP=prod npm start                # the server, with the built app
WEB_APP=dev npm start                 # the server, with Next.js's development server (hot reload)
npm run typecheck --workspace apps/web   # next typegen, then tsc
npx vitest run --project web          # components (jsdom), API calls, translations, structure
npx vitest run apps/server/test/web   # the mount and every page of the built app in Chromium
npm run lint:css                      # Stylelint: no colour literals, rem font sizes, no capitals or justify
```

The browser tests of the built app are skipped locally when `apps/web/.next` is missing and fail in continuous
integration (CI), which builds first.

## Folder structure

| Path | What it holds |
|---|---|
| `src/app/layout.tsx` | The document: `<html lang>` from the request's locale, the title template ("<page> – HVL Interaktiv"), the skip link, the locale for client components |
| `src/app/(portal)/` | The portal pages in the portal chrome: `/`, `/aktivitet/[id]` (an activity), `/aktivitet/ny` (a new activity), `/hjelp` (help), `/hjelp/problem` (the problem report, PROD-015), `/personvern` (privacy), `/admin` (the admin page, PROD-017); the studio's `/laeringsdesign` (the guide), `/laeringsdesign/monster/[patternId]` (a pattern), `/laeringsdesign/planlegg` (the planner), `/laeringsdesign/innhaldsbank` (the content bank) and `/mappe` (the teaching portfolio); `not-found.tsx` for a portal page that calls `notFound()` |
| `src/app/app/play/page.tsx` | `/app/play`, the Canvas page: reads Express's `x-hvli-launch` header |
| `src/app/not-found.tsx` | The translated 404 page in the portal chrome |
| `src/app/icon.svg`, `src/app/favicon.ico` | Generated: the browser-tab icon, a plain mark in HVL's colours (not the logo), which Next.js serves and links from every page; written by `npm run tokens:build` from the design tokens (D-151). Do not edit |
| `src/app/globals.css`, `src/styles/components.css` | Tailwind v4 with the token theme; base rules, focus ring, reduced motion; skip link, header, buttons |
| `src/components/` | One component per file: ExternalLink, FileLink, ErrorSummary, Tabs, Dialog, ConfirmDialog (asks before an action that takes something away), FormativeUseNotice (the notice that scores are for formative use), FindingsList, PublishDialog (its texts and reason rules in `publishReasons.ts`), AcknowledgementField, LearnerInfo (time and purpose before an activity), H5pFrame, StatusBadge, ContentTypeIcon (a drawing per content type), LoginPrompt, AuthorGate (signed-out, refused or author content), TextSections, SiteHeader, StudioNav (the header's main menu), SiteFooter, ProblemReportItem (the footer's problem-report link), SessionChangedAlert (someone else is now signed in in this browser), PortalChrome, NotFoundContent; two shared class lists, `scrollTableClasses.ts` (a data table that scrolls sideways) and `signalColours.ts` (the colour of each content type and phase); `infoIcon.ts` (the information icon every note shows); and two hooks: `useAnnouncement` (a status message heard every time) and `useFocusAfterChange` (focus that waits for the commit that renders the request with the change) |
| `src/features/` | The pages' client views: `portal/` (start page), `activity/` (activity and new-activity pages; `activity/tabs/` holds one file per tab and the registry `activityTabs.ts`; `activity/patternGuide/` the pattern's guidance beside the editor on **Rediger**), `lti/` (Canvas page), `canvasReturn/` (the line in a tab opened from Canvas's picker), `admin/` (the `/admin` page), `problemReport/` (the `/hjelp/problem` form), `info/` (help and privacy sections), `studio/` (the guide page: `GuideView`, the node renderers in `guide/`, `PhaseMatrix`, the catalogue and its address-held filters in `catalogue/`; the pattern page: `PatternDetailView` and «Lag frå dette mønsteret» in `pattern/`), `learningDesign/` (the **Læringsdesign** tab's form, its fields and the publish dialog's prompt), `planner/` (`PlannerView`, the course chooser, the table, the gaps and the untagged list), `sharing/` (the **Deling** tab: visibility, co-authors with the people search, the bank listing with its consent text, «Lag ein kopi» (Make a copy)), `bank/` (the content bank's entries), `mappe/` (`MappeView`, `MappeWorkspace` with the filters, the activity picker, the criteria set and language, the word count and the downloads), `gradeSync/` and `insight/` (the **Poeng til Canvas** and **Innsikt** tabs; the two rows below) |
| `src/features/gradeSync/` | The grade sync (`LTI-012`, `LTI-013`, D-104, D-106) on the portal's **Poeng til Canvas** tab (`activity/tabs/GradeSyncTab.tsx`, `?fane=grade-sync`, *fane*: tab) and on an author's Canvas page: `GradeSyncPanel` (the formative label `FormativeScoresNote`, then one `GradeSyncPlacementSection` per placement with its course heading, score rule, `GradeSyncCounts` (sent, waiting, failed, deleted in Canvas, each with an icon and words) and the retry of its failed scores, the outcome said in a status region); `gradeSyncApi.ts` (the typed calls), `gradeSyncTexts.ts` (the headings, rules and retry outcomes that depend on the data), `gradeSyncIcons.ts` |
| `src/features/insight/` | «Innsikt før samlinga» (Insight before the seminar; `INS-001`…`INS-003`, `INS-005`, `INS-008`…`INS-010`, `PROD-010`, D-106, D-115; a Branching Scenario's decisions, `INS-004`, D-154) on the portal's **Innsikt** tab (`activity/tabs/InsightTab.tsx`, `?fane=insight`) and on an author's Canvas page. The tab: `InsightPanel` with `useInsightView.ts` (the applied period, version and context and the server's suppressed answer) and `insightApi.ts` (the `/api/content/:id/insight` routes; in Canvas no context is sent), `InsightQueryForm` (the fixed periods of `insightPeriods.ts`, the version, the portal's context picker named by `insightContextLabels.ts`), `InsightNotes` (formative, privacy and the period note «Tal til og med i går» (Figures up to and including yesterday), with a period shortened to start on 1 August). One view: `InsightReportView` (the scope line of `insightScopeText.ts`), `ParticipationSection`, `ItemDifficultySection`, `MisconceptionSection` with `ChoiceQuestion` and `GapQuestion`, `VideoEngagementSection`, and for a Branching Scenario `BranchingSection.tsx` («Val ved kvar avgjerd», Choices at each decision, `INS-004`); their parts `CellValue` («< k» with its reason for screen readers, or «Ikkje tilgjengeleg», Not available), `BarChart` (one hue, values as labels), `ScrollTable` (the captioned table in a scrolling region; `fit` for a two-column table that fits a phone), `insightSummaries.ts` (one sentence per chart) and `insightFormat.ts`; the answer's shape in `insightReportShape.ts`. The «Ta opp i samlinga» list: `ShortlistButton`, `shortlistContext.tsx`, `shortlistEntries.ts`, `InsightShortlist` with the projection dialog, `printShortlist.ts` and `insightPrint.css`. Then `InsightCsvDownload` and `InsightFindings` (`INS-009`, `INS-010`) |
| `src/api/` | Browser calls of the Express API with the right credential (`apiRequest.ts`: JSON answers, `DELETE`, and file answers for downloads with `apiFileRequest`), the portal session, typed by `@hvl-interaktiv/api-contract` |
| `src/messaging/` | Messages with the framed H5P pages: `hvli:content-saved`, `hvli:go-to-field`, the editor's questions about a save (`hvli:modal-open`/`hvli:modal-closed` make the page inert around the frame, `hvli:content-copied` opens the copy's Rediger tab, PROD-013), H5P's resize protocol |
| `src/config/` | Every address the app links to or frames (`paths.ts`, with the studio's query `?fase=&type=&tid=&emne=` (phase, content type, longest build time, course code) and the activity page's `?fane=` (tab)); reading the studio's query back (`studioFilters.ts`); the logo slot (`branding.ts`) |
| `src/i18n/` | Typed `t()`, `locales/{nn,nb,en}.json` (Nynorsk, `nn`, and Bokmål, `nb`, are the two written standards of Norwegian; Nynorsk is the reference, D-076), the request locale, page titles, the `lang` of an activity's title, dates, type names |
| `src/lti/launchHeader.ts` | Parses the launch Express resolved for `/app/play`, strictly: unknown keys or values out of bounds are no launch; the minutes and the purpose learners see (PED-032) |
| `next.config.mjs`, `postcss.config.mjs` | No image optimiser, no `X-Powered-By`, the contract package compiled; Tailwind through PostCSS |
| `test/` | Component tests (jsdom), unit tests, the structure test; `test/support/` has the fake `fetch`, cleanup and `commitOrder` (forces the order of React's commits, their effects and the fake answers) |

`next-env.d.ts` and `.next/` are generated (`next build`, `next dev`, `next typegen`) and not committed.

## Key flows

A portal page: Express hands over the request without credentials; the browser then asks the API itself.

```mermaid
sequenceDiagram
    participant B as Browser
    participant E as Express (apps/server)
    participant N as Next.js (this app, same process)
    B->>E: GET /aktivitet/<id> (session cookie)
    E->>N: request without cookie, authorization, ltik; with a nonce Content Security Policy (CSP) and x-hvli-locale
    N-->>B: the shell: header with Hjelp (Help), main#main, footer with Personvern (Privacy); scripts with the nonce
    B->>E: GET /auth/session (cookie)
    E-->>B: { roles, locale, csrfToken } or 401 (then the Feide login link)
    B->>E: GET /api/content/<id> (cookie)
    E-->>B: { title, status, mayEdit, mayPublish }
    B->>E: GET /h5p/play/<id> in a titled iframe; /h5p/edit/<id> on the Rediger tab
    Note over B: the editor posts hvli:content-saved; the page fetches the findings again
    B->>E: POST /api/content/<id>/publish (cookie, X-CSRF-Token, { updatedAt, acknowledgements })
    E-->>B: published, or 409 publish-blocked / content-changed, shown in plain language
```

The Canvas page: Express resolves the ltik before Next.js runs; the page keeps the ltik in memory only.

```mermaid
sequenceDiagram
    participant C as Canvas iframe
    participant E as Express
    participant N as Next.js
    C->>E: GET /app/play?ltik=… (after the LTI launch)
    E->>E: resolve the ltik, check View, decide mayEdit, then read the learner info (PED-032, D-087)
    E->>N: request without the ltik; x-hvli-launch = encoded { contentId, title, mayEdit, locale, language?, estimatedStudentMinutes?, learnerPurpose?, patternId? } (patternId only when mayEdit is true)
    N-->>C: the Canvas chrome; Hjelp and Personvern open in a new tab
    C->>C: read the ltik from the address bar once, history.replaceState without it (and once more for Next.js's router)
    C->>E: GET /lti/play?ltik=… (Spel) and, for authors, /lti/edit?ltik=… (Rediger)
    C->>E: GET /api/me, PUT /api/me/notices/formative-use (Authorization: Bearer <ltik>, no cookie)
```

The page language (`x-hvli-locale`) is the launch's, else a `?lang=` of `nn`, `nb` or `en` in the page's address (the
help and privacy links and the Canvas picker's «Lag ny aktivitet» link carry one), else the portal session's, else
Nynorsk. The header's **Hjelp** and the footer's **Personvern** carry the page's locale, because inside Canvas they
open in a new tab that has no launch (DATA-006).

## Configuration

The app reads no environment variables. The server's `WEB_APP` (`off`, `dev`, `prod`) decides whether it runs;
see `apps/server/.env.example`. Next.js telemetry is always off (`NEXT_TELEMETRY_DISABLED`, set by the build script
and by the server before Next.js loads). The logo files are configured in `src/config/branding.ts`.

## Implements

| Requirement | Where | Tests |
|---|---|---|
| `UD-001`, `UD-002` Token colours and typography | `src/app/globals.css`, `src/styles/components.css`, `postcss.config.mjs` | `npm run lint:css`, `apps/server/test/web/webPages.browser.int.test.ts` |
| `UD-003` Status and severity not by colour alone | `src/components/StatusBadge.tsx`, `FindingsList.tsx` | `test/components/StatusBadge.test.tsx`, `FindingsList.test.tsx` |
| `UD-004` Two-tone focus, sticky header with scroll padding | `src/app/globals.css`, `src/styles/components.css` | `apps/server/test/web/webPages.browser.int.test.ts` |
| `UD-006` Skip link, tabs, modal dialog | `src/app/layout.tsx`, `src/components/Tabs.tsx`, `Dialog.tsx` | `test/components/Tabs.test.tsx`, `Dialog.test.tsx`, `SiteHeader.test.tsx` |
| `UD-007` Honest links | `src/components/ExternalLink.tsx`, `FileLink.tsx` | `test/components/ExternalLink.test.tsx`, `FileLink.test.tsx` |
| `UD-008` Reflow at 320 px | every page; `src/messaging/useH5pResizer.ts` | `apps/server/test/web/webPages.browser.int.test.ts`, `test/messaging/useH5pResizer.test.tsx` |
| `UD-005` Target size; a whole activity card is one press target | `src/styles/pointerTouches.css` (`.card-link`), `src/features/portal/ActivityList.tsx` | `test/features/SignalColours.test.tsx`, `apps/server/a11y/pointerTouches.a11y.test.ts` |
| `UD-009`, `UD-012` Reduced motion, forced colours (the selected tab alone underlined); the pointer touches (D-199) | `src/app/globals.css`, `src/styles/components.css`, `src/styles/pointerTouches.css` | `apps/server/test/web/webChrome.browser.int.test.ts`, `apps/server/a11y/pointerTouches.a11y.test.ts`; the accessibility suite (`npm run test:a11y`) |
| `UD-010` Page language; an activity title's own `lang` | `src/app/layout.tsx`, `src/i18n/`, `src/i18n/partLanguage.ts` | `test/i18n/translate.test.ts`, `test/i18n/partLanguage.test.ts`, `apps/server/test/web/webApp.browser.int.test.ts`, `webChrome.browser.int.test.ts` |
| `UD-013` Consistent help, accessible errors, a title per page (Web Content Accessibility Guidelines (WCAG) success criterion 2.4.2) | `src/components/SiteHeader.tsx`, `ErrorSummary.tsx`, `/hjelp`, `src/i18n/pageTitle.ts`, `src/i18n/useLoadedPageTitle.ts` | `test/components/SiteHeader.test.tsx`, `ErrorSummary.test.tsx`, `test/features/HelpSections.test.tsx`, `test/i18n/pageTitle.test.ts`, `test/i18n/useLoadedPageTitle.test.tsx`, `apps/server/test/web/webChrome.browser.int.test.ts` |
| `PROD-003`, `UD-022` Check and publish; a new reason for a published activity with an error that has no reason that holds | `src/features/activity/CheckPanel.tsx`, `src/components/PublishDialog.tsx`, `FindingsList.tsx` | `test/components/PublishDialog.test.tsx`, `test/features/CheckPanel.test.tsx`, `CheckPanelTransitions.test.tsx` |
| `PROD-011` Formative-use notice | `src/components/FormativeUseNotice.tsx` | `test/components/FormativeUseNotice.test.tsx` |
| `PROD-013`, `UD-006` Before unsaved work is left: while a page holds an editor its links load the next page in full, so that the browser asks (D-248) | `src/features/activity/useFullPageLinks.ts`, `openNextPage.ts` | `test/features/useFullPageLinks.test.tsx`, `openNextPage.test.tsx` |
| `PROD-013`, `UD-006` The editor's questions about a save (learners' progress, or a form that is older than the stored activity): the page inert around the frame while it is open (the frame's holders take no focus), «Lagre som ny versjon» (Save as new version) opens the copy's Rediger tab | `src/messaging/useEditorSaveChoice.ts`, `inertOutside.ts`, `src/features/activity/useActivityEditor.ts`, `src/features/lti/LtiPlayView.tsx` | `test/features/ActivitySaveChoice.test.tsx`, `test/messaging/inertOutside.test.ts`, `test/messaging/frameMessages.test.ts` |
| `DATA-006` Privacy notice in the language of the linking page (`?lang=`), pinned to the data inventory | `/personvern`, `src/components/SiteFooter.tsx`, `src/features/info/privacySections.ts` | `test/components/TextSections.test.tsx`, `SiteFooter.test.tsx`, `test/features/privacyNotice.test.ts`, `privacyNoticeScope.test.ts`, `apps/server/test/web/webChrome.browser.int.test.ts` |
| `LTI-006`, `LTI-003` Canvas tabs, ltik in memory only | `src/app/app/play/page.tsx`, `src/features/lti/` | `test/features/LtiPlayView.test.tsx`, `test/lti/launchHeader.test.ts` |
| `DATA-011` First-party pages under a strict policy | `next.config.mjs`, `apps/server/src/web/` | `test/appStructure.test.ts`, `apps/server/test/web/webPages.browser.int.test.ts` |
| `PROD-012` Nynorsk first, nb and en | `src/i18n/` | `test/i18n/translate.test.ts` |
| `AUTH-003` No credentials or endpoints in the web app | `src/api/`, `apps/server/src/web/webRequestContract.ts` | `test/appStructure.test.ts`, `test/api/apiRequest.test.ts` |
| `UD-013`, `UD-006` The studio's main menu in the same place on every portal page; the current page marked | `src/components/StudioNav.tsx`, `SiteHeader.tsx` | `test/components/StudioNav.test.tsx`, `SiteHeader.test.tsx`, `apps/server/test/web/webPages.browser.int.test.ts` |
| `PED-003`, `PED-031` Studio filters and course in the address | `src/config/paths.ts`, `src/config/studioFilters.ts` | `test/config/paths.test.ts`, `test/config/studioFilters.test.ts` |
| `PED-002`, `PED-001` The guide page from the server's node tree: sections in order, boxes, citations into the reference list (a reference in another language with its own `lang`), external links, the draft banner, the phase matrix and the catalogue at their markers (or alone before a guide exists); phase labels from the content, read by every page through one call of `GET /api/studio` (`getStudioOverview`) | `src/features/studio/GuideView.tsx`, `guide/`, `PhaseMatrix.tsx`, `DraftBanner.tsx`, `src/api/studioApi.ts` | `test/features/GuideView.test.tsx`, `guideNodes.test.tsx`, `PhaseMatrix.test.tsx`, `studioPages.test.tsx`, `test/api/studioApi.test.ts` |
| `PED-003` The catalogue's filters read and write the address (`router.replace`), the count announced, focus kept, a no-match state | `src/features/studio/catalogue/` | `test/features/PatternCatalogue.test.tsx`, `catalogueFilter.test.ts` |
| `PED-010`, `PROD-001` A pattern's page and «Lag frå dette mønsteret» (signed out, learner, unavailable, author; pre-filled from `?fase=&emne=`; opens Rediger); shown without the overview too, with no phase named by its key and no phase choice | `src/features/studio/PatternDetailView.tsx`, `pattern/` | `test/features/PatternDetailView.test.tsx`, `PatternDetailFallback.test.tsx`, `studioPages.test.tsx` |
| `PED-030`, `UD-013`, `UD-006` The **Læringsdesign** tab: fieldsets (phase from content, course code with suggestions, outcomes with their category in the Norwegian Qualifications Framework (NKR), outcomes already used in the course), counted rationale and purpose, minutes; error summary; save with the `updatedAt` read and a plain conflict message; add and remove move focus; the publish dialog's prompt never blocks (D-087) | `src/features/learningDesign/`, `src/features/activity/tabs/LearningDesignTab.tsx`, `CheckTab.tsx`, `src/api/learningDesignApi.ts` | `test/features/LearningDesignPanel.test.tsx`, `OutcomeFields.test.tsx`, `learningDesignForm.test.ts`, `LearningDesignPrompt.test.tsx` |
| `PROD-014`, `UD-006` The repetition suggestion on **Sjekk og publiser**: for a published *Etterarbeid* (post-work, after the seminar) activity, the calendar days 7 and 21 days after the day of publishing (Oslo time, with weekday) and the studio's copy in one press; one status message after a first publish; nothing stored, no reminder (D-152) | `src/features/learningDesign/RepetitionSuggestion.tsx`, `repetitionDates.ts`, `useActivityPhase.ts`, `src/features/activity/tabs/CheckTab.tsx`, `src/i18n/formatDate.ts` | `test/features/repetitionDates.test.ts`, `RepetitionSuggestion.test.tsx`, `CheckTabRepetition.test.tsx`, `useActivityPhase.test.tsx`, `test/i18n/formatDate.test.ts`; in Chromium `apps/server/e2e/repetitionSuggestion.e2e.test.ts` |
| `PROD-015` «Har du problem med HVL Interaktiv?» (Having trouble with HVL Interaktiv?): the footer link when Express passes a support address, the four questions, the e-mail's text and `mailto:` link, the copy button; nothing sent or stored (D-156) | `src/config/supportAddress.ts`, `src/components/ProblemReportItem.tsx`, `src/components/SiteFooter.tsx`, `src/features/problemReport/`, `/hjelp/problem` | `test/config/supportAddress.test.ts`, `test/components/SiteFooter.test.tsx`, `test/features/problemReport/*`, `apps/server/test/web/webSupportAddress.int.test.ts`, `apps/server/test/web/problemReportUnset.browser.int.test.ts`, `apps/server/e2e/problemReport.e2e.test.ts` |
| `PROD-016`, `UD-006` Archiving and restoring: «Arkiver» (Archive) on **Deling** asks first, in a question that opens at once for the activity pressed, says Canvas is being checked and then «i bruk i minst N emne» (in use in at least N courses), or what happens if it is placed in Canvas; «Arkivert» (Archived) on the start page with «Hent fram att» (Restore), sent once, and a failed list said in words (D-181, D-189, D-190) | `src/features/sharing/useArchiveQuestion.tsx`, `ArchiveSection.tsx`, `restoreGuard.ts`, `src/features/portal/ArchivedList.tsx`, `PortalHome.tsx`, `src/components/ConfirmDialog.tsx`, `src/api/archiveApi.ts` | `test/features/ArchiveQuestion.test.tsx`, `ArchiveSection.test.tsx`, `ArchivedList.test.tsx`, `RestoreOnce.test.tsx` |
| `PROD-017`, `PROD-016`, `UD-006` The admin page `/admin`: the search, a captioned table of every activity 50 at a time, the pages, archive, restore and hand-over; after an action the focus goes to the row's first button or the table's caption, and a refusal takes the focus (D-182, D-190) | `src/features/admin/AdminView.tsx`, `AdminWorkspace.tsx`, `AdminSearch.tsx`, `AdminContentTable.tsx`, `AdminPager.tsx`, `HandOverDialog.tsx`, `useFocusAfterAction.ts`, `src/api/adminApi.ts` | `test/features/AdminView.test.tsx`, `AdminRestore.test.tsx`, `AdminFocus.test.tsx`, `AdminHandOver.test.tsx`, `RestoreOnce.test.tsx` |
| `PROD-018` The help page `/hjelp`: a list of its eleven sections with a link to each, the ten content types by the app's own names with what each suits, the four types that put several tasks together, bringing in an `.h5p` file, the advice on personal data, the two ways into Canvas and the tabs an author sees there; «Ny aktivitet» (New activity) links to the section on choosing a type, in a new tab (D-198) | `src/features/info/helpSections.ts`, `HelpSections.tsx`, `src/app/(portal)/hjelp/page.tsx`, `src/config/paths.ts` (`helpSectionHref`), `src/features/activity/NewActivityView.tsx` | `test/features/HelpSections.test.tsx`, `HelpTextsShown.test.ts`, `HelpPrivacyAdvice.test.tsx`, `NewActivityView.test.tsx`, `LtiPlayView.test.tsx`, `test/config/paths.test.ts`, `apps/server/test/web/helpPageNames.test.ts`, `apps/server/test/web/helpPage.browser.int.test.ts`, the accessibility files that open `/hjelp` and `/aktivitet/ny` (`apps/server/a11y/`) |
| `AUTH-003`, `UD-006` The notice that someone else is signed in in this browser (D-177), on the page, and inside an open dialog when it is raised while the dialog is open, since the page behind cannot be reached then (D-190) | `src/components/SessionChangedAlert.tsx`, `Dialog.tsx`, `PortalChrome.tsx`, `src/api/csrfRetry.ts` | `test/components/SessionChangedAlert.test.tsx`, `test/api/csrfRetry.test.ts` |
| `LTI-005`, `PROD-001`, `UD-006` The line in a tab opened from Canvas's picker: `?kjelde=canvas` sets a fixed marker in `sessionStorage` (the only module that may touch browser storage, in `try`/`catch`), every portal page in that tab shows the line, and a publish on the activity page turns it into «Aktiviteten er publisert…» (The activity is published…), said once by a polite live region; if the browser blocks `sessionStorage`, the line still shows as the teacher moves between pages, until the next full page load (D-201) | `src/features/canvasReturn/` (`canvasReturnFlag.ts`, `CanvasReturnLine.tsx`, `useCanvasPublishedSignal.ts`), `src/components/PortalChrome.tsx`, `src/features/activity/ActivityView.tsx`; `eslint.config.mjs` (storage banned elsewhere) | `test/features/canvasReturn.test.tsx`, `test/appStructure.test.ts`, `apps/server/test/lint/webStorage.test.ts`, `apps/server/e2e/pickerCreateNew.e2e.test.ts` |
| `PED-012`, `UD-006` «Rettleiing for mønsteret» (Guidance for the pattern) on **Rediger** for an activity made from a pattern, in the portal and on `/app/play` (the launch names the pattern): the pattern's name, «Når passar mønsteret?» (When does the pattern fit?), «Døme» (Example) and «Kvifor det verkar» (Why it works) with its sources, in a `<details>` beside the editor from 80 rem and folded above it below; the editor's frame keeps its place, so it is never loaded again (D-202) | `src/features/activity/patternGuide/`, `src/features/activity/tabs/EditTab.tsx`, `src/features/lti/LtiPlayView.tsx`, `src/lti/launchHeader.ts`, `src/features/studio/pattern/patternParagraphs.tsx`, `src/features/studio/guide/ReferenceList.tsx` (`headingLevel`) | `test/features/PatternGuidePanel.test.tsx`, `PatternGuideWiring.test.tsx`, `ReferenceList.test.tsx`, `test/lti/launchHeader.test.ts`, `apps/server/a11y/axePickerCreate.a11y.test.ts`, `keyboardPickerCreate.a11y.test.ts` |
| `PED-031` The planner: course chooser from the author's codes, a captioned table with `th scope` in a focusable scrolling region, «Lag frå mønster» (Create from pattern) named with phase and outcome, gaps and untagged activities with icon and text (D-088) | `src/features/planner/` | `test/features/PlannerTable.test.tsx`, `PlannerView.test.tsx`, `studioPages.test.tsx` |
| `PED-032`, `UD-010` Time and purpose before the activity on **Spel** and in Canvas, the purpose in the activity's language | `src/components/LearnerInfo.tsx`, `src/features/activity/tabs/PlayTab.tsx`, `src/features/lti/LtiPlayView.tsx`, `src/lti/launchHeader.ts` | `test/features/learnerInfoViews.test.tsx`, `test/lti/launchHeader.test.ts` |
| `PROD-007`, `PROD-006`, `UD-006` The **Deling** tab: visibility saved with a button, co-authors (the activity owner's remove buttons, «Fjern meg» (Remove me), focus after add and remove once the answer has rendered), the people search (three characters, a pause, the count announced, the 429 explained), the bank listing with the consent required, the unmet conditions in words, re-reads that never overtake a change (a late one is dropped, one asked for meanwhile is sent once the changes have answered) and focus moved only when the change took it, «Lag ein kopi» opening the copy's Rediger tab; the content bank page with a copy button named after each activity, one status region for the page, and the student author's refusal; the attribution sign on a copy's page (D-090–D-092) | `src/features/sharing/`, `src/features/bank/`, `src/features/activity/SourceAttributionNote.tsx`, `src/features/activity/tabs/SharingTab.tsx`, `src/api/collaborationApi.ts`, `src/components/useFocusAfterChange.ts` | `test/features/SharingPanel.test.tsx`, `CoAuthorSection.test.tsx`, `PeopleSearch.test.tsx`, `BankListingSection.test.tsx`, `BankListingOrder.test.tsx`, `sharingFocusRace.test.tsx`, `BankView.test.tsx`, `SourceAttributionNote.test.tsx`, `test/components/useFocusAfterChange.test.tsx` |
| `AUTH-001` Author-only studio pages: sign-in and refusal | `src/components/AuthorGate.tsx`, `src/features/planner/`, `bank/`, `mappe/` | `test/components/AuthorGate.test.tsx`, `test/features/studioPages.test.tsx` |
| `MAPPE-001`, `MAPPE-002`, `MAPPE-004`, `UD-006` The `/mappe` page: filters by course, phase (labels from content) and change dates with the count announced; the picker (a fieldset of checkboxes, «select all» and «remove all», at most 50 with the reason in text); criteria set and language; the Del 1 (Part 1, the portfolio's continuous text) word count announced politely with an icon and a text prefix; the Markdown and PDF downloads, the PDF 503s explained with a pointer to the Markdown file; the no-portfolio-yet state; the note on which of the students' results the portfolio holds (D-095, D-244) | `src/features/mappe/`, `src/api/mappeApi.ts` | `test/features/MappeView.test.tsx`, `MappeDownloads.test.tsx`, `mappeFilter.test.ts`, `studioPages.test.tsx` |
| `LTI-012`, `LTI-013`, `UD-003`, `UD-006` The grade sync of an activity on **Poeng til Canvas** (portal) and on an author's Canvas page: scores labelled formative, counts only (sent, waiting, failed, deleted in Canvas) with icon and text, never a learner; the retry of failed scores one at a time with its outcome in a status region and focus kept (D-104, D-105, D-106) | `src/features/gradeSync/`, `src/features/activity/tabs/GradeSyncTab.tsx`, `activityTabs.ts`, `src/features/lti/LtiPlayView.tsx` | `test/features/gradeSync/GradeSyncPanel.test.tsx`, `GradeSyncPanelRetry.test.tsx`, `gradeSyncTexts.test.ts`, `test/features/activityTabs.test.tsx`, `LtiPlayView.test.tsx`, `apps/server/a11y/axeGradeSync.a11y.test.ts`, `apps/server/e2e/xapiToCanvas.e2e.test.ts` |
| `INS-001`…`INS-003`, `INS-005`, `INS-008`…`INS-010`, `PROD-010`, `LTI-006`, `UD-006` «Innsikt før samlinga» on **Innsikt** (portal, for the owner and co-authors) and on an author's Canvas page (the launch's course only): one version, context and fixed period, up to and including yesterday and never across 1 August (an amendment to D-106); participation, the questions hardest first, the first answers with the teacher's feedback (current version only, `SPEC-DEVIATION: D-106`), video engagement; «< k» for a hidden value with its reason said, never colour alone; charts in one hue with a table and a summary; the shortlist, the CSV and the findings (D-101, D-106, D-115) | `src/features/insight/`, `src/features/activity/tabs/InsightTab.tsx`, `activityTabs.ts`, `src/features/lti/LtiPlayView.tsx` | `test/features/insight/*` (`InsightPanel`, `InsightQuery`, `InsightViewState`, `InsightCharts`, `InsightMisconceptions`, `InsightShortlist`, `InsightCsv`, `InsightFindings`, `InsightTabs`, `InsightPeriodNote`, `insightFormat`, `insightLabels`, `insightSummaries`), `test/features/activityTabs.test.tsx`, `LtiPlayView.test.tsx`, `apps/server/a11y/axeInsight.a11y.test.ts`, `apps/server/e2e/insightInCanvas.e2e.test.ts` |
| `INS-004`, `INS-008`, `INS-006` «Val ved kvar avgjerd» on **Innsikt** for a Branching Scenario: per decision a figure with a summary sentence, a bar chart and a two-column table that fits a phone, the learners who chose («Studentar som valde», Students who chose), their first choice per option and «Valde på nytt» (Chose again); «< k» for a hidden value; current version only; decisions are not in the question list (D-154) | `src/features/insight/BranchingSection.tsx`, `ScrollTable.tsx` (`fit`), `insightSummaries.ts`, `insightReportShape.ts`, `InsightReportView.tsx` | `test/features/insight/InsightBranching.test.tsx`, `apps/server/a11y/axeInsightBranching.a11y.test.ts`, `apps/server/e2e/branchingInsight.e2e.test.ts` |
| `MAPPE-001`, `DOC-012` File answers and `DELETE` (D-099) | `src/api/apiRequest.ts`, `src/api/contentDisposition.ts` | `test/api/apiFileRequest.test.ts`, `test/api/apiRequest.test.ts` |
