# Design note: the Canvas side of the studio

| | |
|---|---|
| **Status** | Part 2 is built (D-201), as a new tab of the portal rather than in Canvas's frame, with the pattern's guidance on **Rediger** («Edit», D-202). Parts 1 and 3 (the bank in the picker, duplicating in Canvas) are not built. They belong to the Canvas side of the studio, which D-098 scheduled after the portal's own studio and D-101 passes to you |
| **Requirements** | `LTI-005` (MUST: (a) the bank in the picker, not built; (b) "new from a pattern", built as a new tab, with its "E2e in J1"), `LTI-007` (SHOULD: duplicate in Canvas), `PROD-001`, `PROD-007`, `PED-012` |
| **Decisions to read first** | D-061, D-062, D-063 (account linking), D-085 (creating from a pattern), D-089 (studio access), D-090 and D-091 (staff names and the bank), D-092 (duplicating), D-093 (safe editing), D-098, D-101, D-201 («Lag ny aktivitet»), D-202 (the guidance beside the editor) |
| **Code to read first** | `apps/server/src/lti/deepLinking/` (the picker, the box's offer and the list route), `src/lti/pages/client/deepLinkRefresh.js` and `deepLinkListMerge.js` (the list's update), `src/lti/play/` (`/app/play`, `/lti/edit`), `src/learningDesign/http/studioPrincipal.ts`, `src/learningDesign/patterns/PatternCreator.ts`, `src/learningDesign/collaboration/` (bank, duplicate, staff eligibility), `apps/web/src/features/lti/LtiPlayView.tsx`, `apps/web/src/features/canvasReturn/` (the line in the new tab) |

## What exists

- **The Deep Linking picker** (`/lti/deeplink`, server-rendered, D-048 and D-067) lists the author's own and
  co-authored activities, refuses drafts with 409 and returns `ltiResourceLink` items, with a `lineItem` for
  `assignment_selection` only (D-061, D-105).
- **«Lag ny aktivitet»** («Make a new activity», D-201): where the platform links Feide accounts, a box above the picker's list opens the
  portal's making route in a new tab, and the list updates itself when the teacher comes back (Part 2).
- **`/app/play`** shows **Spel** (Play) to everyone, and **Rediger**, **Innsikt** (Insight) and **Poeng til Canvas** (scores to Canvas) to a launch that may
  edit (the owner and co-authors), because the launch tells the page only `mayEdit` (D-106's amendment). A teacher of
  a copied course may play but not edit (D-060); the insight API admits them for their own course, but the page shows
  them no **Innsikt** tab yet.
- **The studio's routes are portal-only.** `requirePortalAuthor` answers 401 to an ltik, the LTI launch token (patterns, learning design,
  collaboration, mappe (teaching portfolio)), so nothing in Canvas can reach the bank, the patterns or duplicating today. The publish route
  (`POST /api/content/:contentId/publish`) is `auth: 'either'`, so an LTI author can already publish through the API.
- **Who an LTI author is:** a Canvas-side account, unless the platform has `"feideLinking": true` and the teacher's
  `feide_login` matched an HVL Feide account (D-063, Q4). An LTI principal is never an HVL member (`hvlMember` is
  false): Canvas does not say whether a teaching assistant is staff or a student (Q30).

## Part 1: the content bank in the picker

**The constraint.** The bank shows colleagues' names and is for HVL staff only (D-090, D-091): staff eligibility is a
Feide login with a staff affiliation in the last 13 months (`staffEligibility.ts`). A Canvas launch cannot prove that.

| Option | For | Against |
|---|---|---|
| **A. Only for a linked account** (recommended): the picker shows a «Frå innhaldsbanken» list when the launch's account is a linked Feide account that is staff-eligible now; otherwise a short notice and a link that opens the portal's bank in a new tab | Reuses D-091's rule unchanged; no staff names reach an unlinked Canvas user | Needs `feideLinking` on (Q4) to be useful in Canvas |
| B. Any Canvas author in HVL's Canvas | Works at once | Student TAs would see staff names (Q30); a privacy change for the DPO |
| C. The bank without names in Canvas | No names leak | A second bank view to maintain; the attribution rules of D-092 still name the source author |

Choosing an activity from the bank in the picker means copying it first (D-091: the bank lists, a copy is placed),
then returning the copy's link. The copy goes through `ContentDuplicator` with the picker's account as owner.

## Part 2: "new from a pattern" in the picker (J1): built, as a new tab

J1 in spec 00 §3 is the whole story: picker → pattern → editor → **Sjekk og publiser** → returned as a graded link.
Doing it all inside Canvas's frame with the Deep Linking launch's ltik is rejected (D-201):
browsers block the Feide login's cookie in the frame (D-065), the editor needs the room, and a Canvas-only account
would own drafts nobody finds in the portal. It is built with the portal's own making route in a new tab instead:

1. **The box.** Above the list, also when it is empty, the picker shows «Vil du lage ein ny aktivitet?» and the link
   «Lag ny aktivitet», whose name says it opens a new tab. It shows only when the launch's platform links Feide
   accounts (`"feideLinking": true`, the same check as the linking) and the web app runs
   (`src/lti/deepLinking/deepLinkCreateOffer.ts`, `src/lti/pages/deepLinkCreateBox.ts`).
2. **The new tab** opens `/laeringsdesign?lang=<locale>&kjelde=canvas`, with no ltik. The teacher signs in with Feide
   there and uses the catalogue, a pattern's page, «Lag aktivitet», **Rediger** and **Sjekk og publiser**, as in the
   portal (`PROD-001`).
3. **The line in the tab.** The tab keeps a fixed marker in `sessionStorage` (nothing personal; the browser deletes
   it when the tab closes, and a duplicated or restored tab keeps a copy), and every portal page in it says the
   teacher came from Canvas; after publishing, it says to go back to the Canvas tab
   (`apps/web/src/features/canvasReturn/`). The DPIA's browser-storage row says what it keeps.
4. **Back in Canvas**, the picker asks `GET /lti/deeplink/list` for its list region when its tab is shown again after
   the link was used, or when the teacher presses «Oppdater lista». The route takes the ltik as a Bearer token only and
   makes the page's own checks (`src/lti/deepLinking/deepLinkListRoute.ts`). The answer is merged by activity, so
   choices and focus stay; new activities are marked «Ny», and the newest is chosen when nothing was.
5. **The first time.** What the teacher makes belongs to their Feide account; the picker lists the Canvas account's
   activities. A launch joins the two (D-063), so a teacher whose accounts are not joined yet is told to close the
   window after publishing and open it again once; after that, new activities appear at once.
6. **The guidance on Rediger** (D-202, `PED-012`): an activity made from a pattern shows the panel «Rettleiing for
   mønsteret» beside the editor, in the portal and in `/app/play`.

What is still open:

- **Nobody sees the box in production yet.** HVL's Canvas needs `"feideLinking": true`, which waits on Q4 (the user's
  login ID is the Feide ID) and on confirming that a link in Canvas's tool frame opens an ordinary tab: step C6 of
  the [acceptance checklist](canvas-acceptance.md).
- **A Canvas-only author** gets no box where linking is off. Where linking is refused (an organisation outside
  `ALLOWED_FEIDE_ORGS`, or a Canvas account that already owns or co-authors activities, D-063), the first-time line stays and the
  activity does not appear in the picker. Whether such authors may create from patterns at all is still to decide.
- **How long the picker may stay open** while the teacher writes in the other tab: its ltik lives 24 hours with its
  stored launch (`ID_TOKEN_LIFETIME_MS` in `src/lti/storage/ltiRecordLifetimes.ts`, D-052); Canvas's modal has no
  documented limit *(verify)*.

## Part 3: duplicate in `/app/play` (`LTI-007`)

A teacher in a copied course may play the original but not edit it. `LTI-007` lets them **duplicate** it into their
own library, and also says they "view insight for their own context": the API allows that today, but `/app/play`
shows the **Innsikt** tab only to a launch that may edit, so the page needs to learn more than `mayEdit` (a launch
fact such as "author role in this course") before such a teacher sees the tab. The hard part is what happens to the Canvas link afterwards: it still names the original's
`custom.contentId`, and LTI gives the tool no way to change a placed link.

| Option | For | Against |
|---|---|---|
| **1. Duplicate, then place the copy again** (recommended first): the copy is made (D-092's rules), and `/app/play` tells the teacher to replace the module item through Deep Linking | No new server concept; grades, insight and learner state stay attached to what was played | The teacher does two steps; a graded copy gets a new gradebook column |
| 2. Re-point the placement: a stored override per `LtiPlacement` so the existing link plays the copy | One step; the gradebook column stays | A new indirection in every launch (`LTI-006`); students' saved progress, insight and the grade bridge's history are keyed by `contentId` and split mid-term; who may set it, and should the original's owner know? Needs its own decision and a privacy review |

Whatever is chosen: the copy belongs to the launch's account; source attribution must not show a staff member's name
to an unlinked Canvas account (D-090); the copy is rate-limited as in the portal (D-092's per-person limit).

## Tests it needs

- Integration tests through the mock Canvas: the bank shown only to a linked, eligible account and refused otherwise;
  a duplicate in a copied course (`LTI-007`). Part 2's are there: `test/lti/deepLinking/deepLinkList.int.test.ts`,
  `deepLinkCreateOffer.int.test.ts` and `test/lti/pages/deepLinkRefresh.browser.test.ts`.
- J1 runs whole from the picker in full Chromium (`apps/server/e2e/pickerCreateNew.e2e.test.ts`, D-065, D-201), so the
  `SPEC-DEVIATION` for "new from a pattern" in J1 has ended. The one for the bank stays (D-101's amendment on the journey tests and the
  Canvas half of the studio; `tools/doc-lint/test/journeyDeviations.test.mjs` holds it).
- The accessibility suite for every new view (`apps/server/a11y/`), in `nn`, `nb` and `en`.
- The acceptance checklist's steps C and G against ALU's test Canvas, C6 included.
