# Spec 00 — Product, Users and Pedagogical Intent

| | |
|---|---|
| **Status** | Approved for build (v1.0, 2026-10-16) |
| **Load in sessions** | All sessions read §1–§4. Feature details (§5) are loaded when a session implements them. |
| **Owns requirement IDs** | `PROD-*`, `NFR-*` |
| **Related** | [01 H5P core](01-h5p-core128.md) · [02 Auth/LTI](02-auth-feide-lti13.md) · [03 Universal design](03-hvl-wcag-theme.md) · [04 Læringsdesign](04-laeringsdesign-page.md) · [05 Analytics & privacy](05-analytics-privacy.md) · [Glossary](../GLOSSARY.md) |

How to read the requirements: each one has an ID, a priority (**MUST**, **SHOULD** or **COULD**, with the
RFC 2119 meanings), the session that delivers it (`S1`–`S6`), a statement, *acceptance criteria*
that can be tested, and a *verification* method. Code and tests refer back to these IDs
(see [DOCUMENTATION-STANDARD](../DOCUMENTATION-STANDARD.md)), so an evaluator can follow any ID from
spec to code to test.

---

## 1. Problem and product promise

### 1.1 The problem we are solving

Asynchronous study at HVL often means students watch a 45-minute lecture recording or read a PDF that
was uploaded to Canvas. This is passive. Research on multimedia learning and retrieval practice
(see §4) shows that students learn more from short segments with frequent low-stakes questions. They
also learn more when feedback explains *why* an answer is wrong, not just *that* it is wrong.
Teachers face three practical barriers:

1. **Authoring friction.** Interactive tools such as H5P have dozens of content types and many
   settings. Most of the settings do not help pedagogically, and several content types are not
   accessible. Teachers have little time and no guidance on which design actually works.
2. **No feedback loop.** After setting asynchronous pre-work (*forarbeid*), a teacher cannot see
   what students struggled with before meeting them. The synchronous session therefore cannot
   respond to it.
3. **Institutional obligations.** Universal design (WCAG / *forskrift om universell utforming av
   IKT*), GDPR, Canvas integration and documentation for the *pedagogisk mappe* are each solved
   separately, by hand, if at all.

### 1.2 Product promise

> **HVL Interaktiv lets a teacher take one learning outcome and turn it into a short, accessible,
> interactive activity in under 30 minutes. The teacher can place it in Canvas, and walk into the
> next seminar knowing which misconceptions to address.**

Everything in this specification serves that sentence. If a proposed feature does not shorten
the path to a *good* activity, make it more accessible, or close the feedback loop between
asynchronous and synchronous teaching, it is out of scope.

---

## 2. Users and personas

Personas are composites. They exist to make requirements concrete; they are not real people.

| Persona | Role | Context | What success looks like |
|---|---|---|---|
| **Ingrid** | Associate professor, nursing (Bergen) | Prepares students for clinical placement (*praksis*); 90 students; uses Canvas and Panopto daily; little time for tooling. | Creates a three-decision clinical case in a branching scenario. Students practise judgement before placement. In the seminar, Ingrid discusses the choice most students got wrong. |
| **Lars** | Lecturer, engineering (Haugesund) | Runs a flipped first-year course with 200 students; records short videos. | Students answer embedded questions in an 8-minute video. On Wednesday evening Lars sees that 62 % chose the same wrong option on question 2, and opens Thursday's lecture with it. |
| **Amina** | Part-time student, social education | Works days; studies on a phone in the evening; often interrupted. | Can stop halfway through a module and resume at the same place the next evening. Gets feedback that explains the misconception. |
| **Jonas** | Student, teacher education (PPU) | Blind; uses a screen reader (NVDA on Windows, VoiceOver on iPhone). | Completes every activity with keyboard and screen reader alone. Feedback is announced with text, not only colour. |
| **Kari** | Learning designer, ALU (*Avdeling for utvikling av læring og undervisning*) | Supports teachers across faculties; curates templates. | Can point teachers to the studio's patterns and planner instead of repeating the same advice in one-to-one meetings. |
| **Ola** | Platform administrator, TeCopp | Approves LTI tools for Canvas; responsible for library updates and incident response. | Only vetted H5P libraries run. Updates are controlled. Logs contain no personal data, and the accessibility statement is easy to keep current. |

Roles in the system (used throughout the specs):

| Role | Who | Can |
|---|---|---|
| `learner` | Students (Feide affiliation `student`, or LTI role `Learner`) | Play published activities; resume their own state. |
| `author` | Staff and faculty (Feide `employee`/`faculty`/`staff`), LTI `Instructor`/`TeachingAssistant`/`ContentDeveloper`, plus allow-listed student-author courses (e.g. PPU) | Create, edit, share and publish activities; view aggregated insight for activities they own or co-own; export *pedagogisk mappe*. |
| `admin` | Named platform administrators (allow-list in config, Feide login only) | Everything an author can do, plus: install and update H5P libraries, manage platforms, run data-subject requests, view audit log, and archive, restore and hand over any activity (`PROD-017`). **Never granted through an LTI launch.** |

---

## 3. Core user journeys

These journeys are the end-to-end acceptance tests of the product (Playwright, Session 6).
Each step names the requirements it exercises.

**J1 — Create from a pattern and place it in Canvas (Lars).**
1. In a Canvas module, Lars chooses *Add item → External tool → HVL Interaktiv* (Deep Linking, `LTI-005`).
2. The picker shows Lars's activities and *Create new*. Lars chooses the phase **Forarbeid** and the
   pattern *Short video with retrieval checks* (`PROD-001`, `PED-010`).
3. The H5P editor opens with an Interactive Video skeleton. It contains three question placeholders
   at 2–3 minute spacing, a summary task at the end, and guidance text in Nynorsk (`H5P-002`, `H5P-008`).
4. Lars pastes a Panopto link, writes the questions and adds feedback for each wrong option.
5. Lars clicks **Check and publish**. The quality check reports one error, a missing caption track, and
   one hint, that question 3 has no feedback for option C (`PROD-003`, `UD-020`, `PED-020`). Lars fixes both.
6. The activity is published and returned to Canvas as a graded resource link (`LTI-005`, `LTI-012`).

- **Amended (D-101, 2026-11-05, S6 step 8):** `SPEC-DEVIATION`: the picker of step 2 offers no *Create new* and no
  content bank; both pass to HVL's bachelor students (`docs/handoff/canvas-studio.md`). J1 is tested in two halves:
  steps 2–5 in the portal (`patternToPublish.e2e`, `publishWithReason.e2e`) and steps 1 and 6 in Canvas with an
  activity made in the portal (`journeyPlaceInCanvas.e2e`).
- **Amended (D-201, 2026-12-04, step 83):** step 2's *Create new* is «Lag ny aktivitet» in the picker, which opens the
  portal's pattern catalogue in a new tab; steps 2–5 happen there with the teacher's Feide login, and back in the
  picker the list shows the new activity, chosen, for step 6. J1 runs whole in `pickerCreateNew.e2e`, from the
  picker to the signed answer the mock Canvas verifies. Step 5's findings stay proved in `patternToPublish.e2e` and
  `publishWithReason.e2e`, and a learner's score reaching the gradebook in `journeyPlaceInCanvas.e2e`. The content
  bank stays with HVL's bachelor students.

**J2 — Study asynchronously on a phone and resume (Amina, Jonas).**
1. Amina opens the activity from Canvas on a phone. It loads in under 3 s (`NFR-001`) and reflows
   to 320 px width (`UD-008`).
2. Amina answers two questions. Wrong answers show **✗ Feil:** and an explanation (`UD-003`).
3. Amina closes the app and, the next evening, resumes at the same point (`PROD-008`, `H5P-005`).
4. Jonas completes the same activity with NVDA and the keyboard only (`UD-006`, verified manually per `UD-031`).

**J3 — Prepare the seminar from evidence (Lars, Ingrid).**
1. Wednesday evening Lars opens **Innsikt → Før samlinga** for the activity (`INS-001`).
2. Lars sees that 148 students started and 131 completed. Question 2 had 38 % correct on the first attempt,
   and 62 % chose option B (`INS-002`, `INS-003`). Cells with fewer than five students are hidden (`INS-006`).
3. Lars adds question 2 to the *Bring to seminar* shortlist and opens Thursday's session with it.

**J4 — Document practice for the teaching portfolio (Ingrid).**
1. Ingrid tags each activity with phase, learning outcomes and a short didactic rationale (`PED-030`).
2. Ingrid chooses **Pedagogisk mappe → Export** and receives a Markdown file and an accessible PDF.
   They contain the designs, each design's universal design status and anonymised aggregate results (`MAPPE-001`…`MAPPE-004`).

**J5 — Govern the platform (Kari, Ola).**
1. Kari edits pattern guidance text in the studio's content files and opens a pull request; no code changes are needed (`PED-011`).
2. Ola installs a new library version in staging, verifies it, then promotes it. Non-admins cannot
   install or update libraries, even through an uploaded `.h5p` file (`H5P-006`, `SEC-003`).

- **Amended (D-101, 2026-11-05, S6 step 8):** step 1 is an end-to-end test (`journeyGovernance.e2e`). Step 2 has no
  page: who may install is tested over HTTP (`packageImport.int`, `ajax.int`), and installing in staging and
  promoting is the procedure *A new content-type version* in `docs/ops/runbook.md` §2, which no test runs.

---

## 4. Design principles and the pedagogy behind them

| # | Principle | What it means in the product | Evidence base (verify citations with ALU before publishing on the studio page) |
|---|---|---|---|
| P1 | **Pedagogy before features** | Users start from a learning-design *pattern*, not from an empty list of content types. | Biggs (1996), constructive alignment, *Higher Education* 32 |
| P2 | **Short segments, frequent retrieval** | Video patterns default to 6–9 min with checks every 2–3 min. | Guo, Kim & Rubin (2014), *L@S '14*; Szpunar, Khan & Schacter (2013), *PNAS* 110(16); Roediger & Karpicke (2006), *Psychological Science* 17(3) |
| P3 | **Feedback that explains** | Wrong-option feedback is prompted, checked and highlighted in insight. | Shute (2008), *Review of Educational Research* 78(1); Hattie & Timperley (2007), *RER* 77(1); Nicol & Macfarlane-Dick (2006), *Studies in Higher Education* 31(2) |
| P4 | **Formative by default** | Retry and *Show solution* are on; no timers; scores are low-stakes. | Dunlosky et al. (2013), *Psychological Science in the Public Interest* 14(1) |
| P5 | **Close the async → sync loop** | Insight is designed for the evening before a seminar. | Novak, Patterson, Gavrin & Christian (1999), *Just-in-Time Teaching* |
| P6 | **Practise professional judgement safely** | Branching scenarios with 3–4 decision points, explanations and retry paths. | Schön (1983), *The Reflective Practitioner*; van Manen (1991), *The Tact of Teaching* |
| P7 | **Accessible by default, not by audit** | Theme, validator and patterns prevent barriers before publishing. | WCAG 2.2; Norwegian *forskrift om universell utforming av IKT-løysingar* |
| P8 | **Privacy by design** | Pseudonymous learners, aggregated insight only, yearly purge. | GDPR Art. 5 and 25 |
| P9 | **Nynorsk first** | UI and H5P strings default to `nn`, with `nb` and `en` as fallbacks. | HVL language policy; *mållova* |
| P10 | **Less is more** | Exactly ten content types; sensible defaults; settings hidden unless they help learning. | Sweller (1988), cognitive load, *Cognitive Science* 12(2) |

---

## 5. Functional requirements

#### PROD-001 · MUST · S5 · Create an activity from a learning-design pattern
An author can create a new activity by choosing a phase (*Forarbeid*, *Mellomarbeid*, *Etterarbeid*)
and then a pattern. The H5P editor opens pre-filled with a pedagogically sound skeleton and guidance.
- **Acceptance:** Every pattern in [04 §4](04-laeringsdesign-page.md#4-pattern-catalogue) can be
  instantiated. The created content passes `validateContent` with zero *errors* before the author
  edits it, apart from placeholders that are deliberately flagged as needing input. Choosing *blank
  activity* is still possible.
- **Verify:** Integration test that creates each pattern; e2e for J1.
- **Amended (D-101, 2026-11-05, S6 step 8):** `SPEC-DEVIATION`: "e2e for J1" is J1's portal half
  (`patternToPublish.e2e`, `publishWithReason.e2e`); creating from a pattern in Canvas's Deep Linking picker passes to
  HVL's bachelor students (`docs/handoff/canvas-studio.md`).
- **Amended (D-201, 2026-12-04, step 83):** creating from a pattern is reached from Canvas's picker too: «Lag ny
  aktivitet» opens this route in a new tab, and "e2e for J1" is `pickerCreateNew.e2e` with the portal-half tests.

#### PROD-002 · MUST · S2 · Exactly ten authorable content types
Authors can create only the ten content types in [01 §3](01-h5p-core128.md#3-the-ten-content-types).
- **Acceptance:** See `H5P-002`.
- **Verify:** Covered by `H5P-002` tests.

#### PROD-003 · MUST · S4 · Check-and-publish quality gate
Activities have the states `draft` and `published`. *Publish* runs the universal design validator
(`UD-020`) and the pedagogical hints (`PED-020`). Findings are listed in plain language with a
*Go to field* link.
- **Acceptance:** An *error* blocks publishing unless the author records an acknowledgement with a
  reason (e.g. "captions are being produced in Panopto"). Acknowledgements are stored, appear in
  insight and in the portfolio export, and are raised again on the next publish after 14 days.
  *Warnings* and *hints* never block.
- **Verify:** Unit tests for state transitions; e2e for J1 step 5.
- **Amended (D-131, 2026-11-21):** the gate on saves of a published activity (D-074) knows the activity by its
  ID in one spelling, so a save always waits on the lock a publish holds, and it refuses when it finds no
  activity.
- **Amended (D-179, 2026-12-01):** the lock lasts as long as the save, publish or delete that holds it: its lease is
  renewed while the work runs (for at most 10 minutes), and each of them confirms the lease is still its own just
  before it changes the activity; a lease that is no longer its own is 409 `hvl:content-changed`, and nothing is
  written.
- **Amended (D-230):** a save writes the activity's parameters after its files are copied, so it confirms its lease
  once more just before that write. A lease that is no longer its own then is the same 409: the parameters, the
  version and the learners' progress are as they were.
- **Amended (D-248):** in the editor, a save that lost its turn says that the work is still in the form and asks the
  author to wait and save again. It no longer says to reload the page, which would throw the work away.
- **Amended (D-245):** *Go to field* waits while a piece on the way to the field has a content type whose files the
  editor is still fetching, for at most the twenty seconds it waits in all, before it says that the field could not be
  opened. Test: `apps/server/test/h5p/render/editorFieldsScript.test.ts`.

#### PROD-004 · MUST · S3 · Learners only see published activities
- **Acceptance:** A learner request for a `draft` returns a friendly "not yet available" page
  (HTTP 404 to avoid revealing its existence). Authors can preview drafts.
- **Verify:** Integration test.

#### PROD-005 · MUST · S3 · Place activities in Canvas
Authors can place an activity in a Canvas module, assignment or rich-content editor through LTI Deep Linking. See `LTI-005`.

#### PROD-006 · MUST · S3 · Share outside Canvas with Feide
An author can share an activity link that works outside Canvas. Viewers log in with Feide.
Visibility is one of: *only me / co-authors*, *everyone at HVL*, or *anyone with a Feide login*.
- **Acceptance:** Visibility is enforced by the permission system (`H5P-006`). Changing visibility
  takes effect immediately.
- **Verify:** Integration tests per visibility level.
- **Amended (D-130, 2026-11-21):** visibility is changed in the portal, with the Feide session; a request with an
  ltik cannot change it (`LTI-003`).
- **Amended (D-244):** the «Deling» (Sharing) tab says that students who open the activity from Canvas can do it
  whatever is chosen there, as long as it is published.

#### PROD-007 · SHOULD · S5 · Co-authoring and an institutional content bank
Authors can add co-authors (HVL staff found by name or Feide ID) and can publish an activity to the
HVL content bank so that colleagues can *duplicate and adapt* it.
- **Acceptance:** A duplicate keeps a link to its source and the original author's attribution. It
  never copies learner data.
- **Verify:** Integration tests.
- **Amended (D-139, 2026-11-22):** a duplicate is held to the limit for one activity's files (`SEC-005`), so one
  copy writes at most 200 MB.

- **Amended (D-142, 2026-11-25):** the search text is one line of typed text (no control character, hidden line
  break or bidirectional control), and a Feide ID in it is read by the login's rule (`AUTH-002`).
- **Amended (D-231):** one owner may add at most 120 co-authors in ten minutes, over all their activities; the next
  request is 429 `hvl:rate-limited` with `Retry-After`. Removing a co-author has no limit.
- **Amended (D-237):** «Lagre som ny versjon» (Save as a new version, `PROD-013`) looks for every file the form names
  before it stores anything. An upload that is over is taken from the original when the original has the file, in use
  or removed in the last 24 hours. When a file is gone everywhere no new version is made (unless it is only the unedited
  original of a cropped picture, which is then left out): the answer is 409
  `hvl:copy-files-gone` with the pieces as `lostFiles`, and the editor page lists them as errors, with «Gå til feltet»
  (Go to the field). A form with a file path the editor never accepts is refused with the 400 of an ordinary save
  (`H5P-006`). A fault of the storage or the database stays 500 `hvl:duplicate-failed`. «Lag ein kopi» (Make a
  copy) copies the activity as it is stored.

#### PROD-008 · MUST · S2 · Resume where you left off
A learner who leaves an activity and returns on any device resumes with their previous answers and position. See `H5P-005`.

#### PROD-009 · MUST · S5 · Formative defaults
For all patterns, *Retry* and *Show solution* are enabled, there are no time limits, and pass
thresholds are informative rather than gatekeeping.
- **Acceptance:** Pattern skeletons set the relevant behaviour fields. The hint rule `PED-H07`
  flags activities where an author has turned these off.
- **Verify:** Unit tests on skeleton parameters.
- **Amended (D-245):** `SPEC-DEVIATION` for the pattern `uv-module`: its book has no «Start på nytt» (Restart), because
  H5P's button fails in a book that holds more than one Question Set. Every question keeps its own «Prøv igjen»
  (Retry) until its chapter's check is finished; a finished check cannot be retried. `PED-H07` is not given for a
  book that turns the button off and holds more than one Question Set with progress dots.

#### PROD-010 · MUST · S6 · Teacher insight before the seminar
Authors see aggregated, anonymised results per activity, designed to prepare the next synchronous session. See `INS-*` in [05](05-analytics-privacy.md).

#### PROD-011 · MUST · S4 · Formative-use notice
The editor and the Deep Linking picker show a short, dismissible notice. It says H5P activities are
scored in the browser and are meant for formative work (*undervegsvurdering*), not exams.
- **Acceptance:** Notice text exists in `nn`, `nb` and `en`. Dismissal is remembered per user.
- **Verify:** Component test.

#### PROD-012 · MUST · S1 · Three languages, Nynorsk first
All UI is available in Nynorsk (default), Bokmål and English. H5P strings fall back from `nn` to `nb` to `en`. See `H5P-008`.
- **Acceptance:** A test fails if any key is missing in a locale file.
- **Verify:** Unit test for key parity.

#### PROD-013 · SHOULD · S5 · Safe editing of a published activity
When an author edits an activity that already has learner state, the editor warns that structural
changes (adding, removing or reordering questions) reset saved progress. It offers *Save as new version*.
- **Acceptance:** Existing learner state is invalidated only when the author confirms. Insight
  separates results by version.
- **Verify:** Integration test.
- **Amended (D-137, 2026-11-22):** a save that changes an answer key (which options are correct, what a gap
  accepts, whether upper and lower case differ) and leaves the structure as it is keeps the learner state and
  starts a new version, so insight separates results by the key they were judged against.
- **Amended (D-230):** a save that fails resets nothing: the reset, or the new version, is stored together with the
  parameters, when every file is in place. An unconfirmed save that changes the structure looks for other people's
  progress once more just before that, and asks the author when somebody has begun meanwhile.
- **Amended (D-244):** the dialog says beside «Lagre som ny versjon» (Save as a new version) that a link in Canvas
  still opens the original, and that the new version must be published and added to Canvas to be used there. The editor
  inside Canvas offers no new version, so its dialog does not say it; it points to the portal, whose dialog does.
- **Amended (D-248):** a form that is older than the stored activity stores nothing until the author has chosen. The form
  carries a fingerprint of the version it was opened with; when somebody has saved since, the answer is 409
  `hvl:content-outdated`, and a dialog offers «Lagre som ny versjon» (Save as a new version, in the portal), «Lagre
  likevel» (Save anyway), which replaces the other version for good, and «Avbryt» (Cancel), which has the focus. Another
  save in between asks again. A save without a fingerprint is stored as before.
- **Amended (D-248):** the browser asks before the editor's page is closed, reloaded or left with unsaved work, in the
  portal and in Canvas. What H5P fills in by itself when the form opens does not count as work. Phones often do not ask.

#### PROD-014 · COULD · S6 · Spaced-retrieval suggestion
After publishing an *Etterarbeid* activity, the author is shown suggested repetition dates (for
example +7 and +21 days) and a one-click copy to place in a later Canvas module.
- **Verify:** Component test.
- **Amended (D-152, 2026-11-27):** built as the calendar days 7 and 21 days after the day of publishing, shown
  on **Sjekk og publiser** for as long as the activity is published, with the studio's copy (`PROD-007`) in one
  press. The suggestion advises: it sets no reminder and stores nothing.

#### PROD-015 · SHOULD · S6 · Report a problem
Every page of the web app has a link, «Har du problem med HVL Interaktiv?», to a short page where a person describes a problem
in four questions and sends it by e-mail from their own mail program to the address HVL sets (`SUPPORT_EMAIL`).
Technical facts that help to find the fault are added and shown before anything is sent: the path of the page the
person came from (never its query or fragment), the language, the time, the browser, the window size and whether it
was a Canvas page. The service sends nothing itself and stores nothing. Without an address set, the link is not
shown.
- **Acceptance:** The link is in the footer of every page of the web app, the portal and the Canvas page, when an
  address is set, and nowhere when none is; the help page leads to it too, so the server's own pages reach it
  through «Hjelp». From Canvas it opens in a new tab and keeps the language. A missing description is listed in an
  error summary linked to its field. The `mailto:` link names exactly the set address and carries the subject and
  the text; no text a person types can add a recipient or a header. The facts never hold a query string, an
  `ltik`, a name, an e-mail address or a Feide ID. A copy button copies the same text and confirms it with an icon
  and text.
- **Verify:** Unit tests of the text builder; component tests of the form and the footer; a browser test from a
  portal page and from a Canvas launch; the accessibility suites on `/hjelp/problem`.
- **Added (D-156, 2026-11-28):** at the owner's request.

#### PROD-016 · SHOULD · S6 · Archive and restore an activity
Deleting an activity archives it. An archived activity is hidden at once from every list and every way in: the
author's start page, the content bank, the Canvas picker, the planner, the mappe and insight, and a launch, a link or
the player gives the friendly «not available» page. It takes no new results or saved progress, and its scores for
Canvas wait. Nothing stored with it is removed for 30 days, and a restore in that time brings it back exactly as it
was. After 30 days it is removed with everything stored with it, as a delete removed it before. Only its owner or an
admin may archive or restore it. Before archiving, the person is told in how many Canvas courses the activity is
placed, and that students there will see the «not available» page until it is restored.
- **Acceptance:** A co-author, a learner and an LTI caller cannot archive or restore (403 or 401). An archive or a
  restore holds the activity's write lock (`PROD-003`) and writes `content.archive` or `content.restore` with IDs and
  fixed words only. The owner's start page lists their archived activities with the date each will be removed and a
  way to restore it. No request removes an activity at once.
- **Verify:** Integration tests of archiving, restoring, the removal job, and of each list and way in; component tests
  of the confirmation and the «Arkivert» section; a browser test from a Canvas launch; the accessibility suites.
- **Added (D-181, 2026-12-01):** at the owner's request.
- **Amended (D-189, 2026-12-02):** the count is of courses where the activity has been opened from Canvas, so the
  person is told «in at least N courses», and is told about Canvas also when no such course is known: a placement
  nobody has opened yet is not counted.

#### PROD-017 · SHOULD · S6 · Administration of activities
A page only admins can open lists every activity with its owner's name, its state (draft, published, or archived with
the date it will be removed) and when it was last changed, 50 at a time, searchable by title or owner. From it an
admin archives or restores an activity (`PROD-016`), and hands an activity over to another HVL staff member who can be
found as a co-author can (D-090). The previous owner then loses access, a co-author who becomes the
owner stops being a co-author, other co-authors stay, and the activity leaves the content bank until the new owner
lists it.
- **Acceptance:** A learner, an author who is not an admin and an LTI caller get no list and no action (403 or 401).
  A hand-over holds the activity's write lock, is one database transaction and writes `content.owner.change` with the
  two user IDs. The page shows no learner's answer, result or count.
- **Verify:** Integration tests of the list, the search, the paging and the hand-over; component tests of the page and
  its dialogs; the accessibility suites on `/admin`.
- **Added (D-182, 2026-12-01):** at the owner's request.

#### PROD-018 · SHOULD · S6 · Help that guides the choice
The help page (`UD-013`) says, in nn, nb and en: which of the ten content types suits which purpose; which types
put several tasks together, and when to pick which; how to bring in an activity made elsewhere as an `.h5p` file,
and which files work (`SEC-003`); two pieces of good practice for writing tasks; what *asynkron undervisning* and
*formativ vurdering* mean; and how an activity is placed in Canvas, as a module item without points or as an
assignment with points, with what the teacher and the students then see (`LTI-005`, `LTI-012`). A list of the
page's sections at its top links to each. «Ny aktivitet» links to the section on choosing a type.
- **Acceptance:** Each of the ten types is named by the text the rest of the app uses for it, once, with a
  purpose. The Canvas text names the tabs an author sees there by the tabs' own texts. The page promises nothing
  the service does not do: it says that a draft cannot be placed in Canvas, that a module item sends no points,
  which three kinds of activity send no points as an assignment either (`LTI-012`), that the points are formative
  (`PROD-011`), and that video from YouTube is not played (`DATA-011`).
- **Verify:** Component tests of the sections, the names and the section list in the three languages; a browser
  test that an in-page link moves to its section; the accessibility suites on `/hjelp` and `/aktivitet/ny`.
- **Added (D-198, 2026-12-03):** at the owner's request. Canvas's own menu names are left out until HVL's are
  confirmed (Q40); the advice texts are drafts for ALU (`docs/reference/alu-review-s5.md` §9b).
- **Amended (D-201, 2026-12-04, step 83):** the Canvas text also says that the picker's «Lag ny aktivitet» opens
  the pattern catalogue in a new tab, and that the new activity is then in the picker's list.
- **Amended (D-210):** the Canvas text says that its part on «Lag ny aktivitet» applies where
  the list in Canvas offers that choice, and that the teacher otherwise makes the activity in HVL Interaktiv first.
- **Amended (D-244),** in place of D-210's last part: where the list in Canvas does not offer «Lag ny aktivitet», the page says that Canvas is not
  joined to Feide yet, that activities made in HVL Interaktiv then do not come up in the list, and that TeCopp can
  help. The page also gives three pieces of advice on personal data, as a draft for ALU and the data protection
  officer: no tasks that make a student write names or details about people, no scenarios about the students' own
  private matters, and only pictures, sound and video of people who have agreed.

#### PROD-019 · SHOULD · S6 · «Ting å sjå på att» after an activity
When a student finishes a Kolonne, a Spørsmålssett, a Kurspresentasjon, an Interaktiv bok or an Interaktiv video, a
short list under the activity names the tasks whose latest answer was not quite right, under the heading «Ting å sjå
på att» with an icon and the words «Desse oppgåvene var ikkje heilt rette. Sjå på dei ein gong til:». When every task
was right, the same heading stands over the one line «Alt var rett denne gongen.» instead. It is built afresh each
time the activity is finished. It is
worked out in the student's browser from what H5P reports on the page: nothing is sent or stored, and it shows no
score or grade (`PROD-011`).
- **Acceptance:** A task is named by its question as plain text: no markup or script in it takes effect, and it
  carries the content's language. A task that holds other tasks is not listed; its own tasks are. A task answered
  again in full leaves the list. Forgreina scenario, a type that is one task, and the editor show no list. The texts
  are in `nn`, `nb` and `en`; the list shows an icon and words, never colour alone (`UD-003`). A screen reader hears
  one short sentence when the list appears or changes. The list fits 320 px, works in forced colours and moves
  nothing. The page makes no request of its own for it.
- **Verify:** The theme's script tests on H5P's recorded statements of each of the five types, with a wrong task in
  each (the video's end built from another type's recorded end, as no recording of it exists), and a test of the two
  scripts' source (no request, no storage, no markup); a browser test that plays a real Kolonne as a learner and as an
  author's preview and a real Spørsmålssett, and finds no request of a kind H5P's own play does not make; the
  accessibility suite on the list, which also finds the frame grown to show it.
- **Added (D-200, 2026-12-03):** at the owner's request.
- **Amended (D-209):** a question of a Single Choice Set is judged by the alternative the set
  itself stored, not by the score in its statement, which follows the place on screen of a shuffled alternative
  (D-151). Verify adds a script test of such a set and a browser test of a real Kolonne that holds one, its order
  pinned, as a learner and as an author.
- **Amended (D-240):** the list is built from what H5P reported on the open page. When a student finishes a Kolonne after a
  break, it names only the tasks answered since the page was opened again and not quite right then; a task that was
  wrong before the break is not named. When none of the later answers was wrong but the score is not full, no list is
  shown, so it never says that all was right when it was not. Verify adds a browser test of such a Kolonne
  (`apps/server/test/h5p/columnResultsResumed.browser.int.test.ts`).
- **Amended (D-241):** in a Kolonne the line «Alt var rett denne gongen.» shows only when the score the Kolonne sent
  covers every piece that has points: when the Kolonne's own maximum is above the maximum it sent, a piece was left
  out (a video without a submit screen, for one), and nothing says whether that piece was answered or right. When its
  maximum cannot be read, the sent score decides alone. Verify adds a script test
  (`packages/hvl-h5p-theme/test/taskReviewLeftOut.test.ts`) and a browser test of a real Kolonne with such a video, left
  unanswered and answered wrong (`apps/server/test/h5p/videoWithoutSubmitScreen.browser.int.test.ts`).

#### PROD-020 · SHOULD · S6 · A Kolonne says that it waits for the video's answers
A Kolonne (Column) is finished only when every piece it counts as a task is. An Interaktiv video (Interactive Video)
in it is finished only when the student has chosen «Send inn svar» (Submit Answers) in the video, behind the star in
its bar. So a line stands right under each video the Kolonne still waits for: «Hugs «Send inn svar» når du har svart på
oppgåvene i videoen. Knappen finn du bak stjerna «Oppsummering» i videoen. Aktiviteten er ikkje ferdig før du har
sendt inn svara.» (Remember to submit when you have answered; the button is behind the star, whose name for a screen
reader is «Oppsummering»; the activity is not finished until then.)
Everyone who opens the activity sees it, also an author who tries it. It promises no points and changes no score.
- **Acceptance:** The line comes when the video has loaded and made its star, and goes when the video has reported. It
  stays away when the video was sent in before a break, also while the clip loads. With two videos each has its own
  line. There is no line for a video the Kolonne does not wait for (one without a submit screen, or whose only task is
  its closing Summary), for a video whose clip cannot be loaded, for a Kolonne inside another activity, or in the
  editor. The button and the star are named as the video names them, as plain text: no markup in a name takes effect,
  and it carries the content's language, or English where the activity holds no text and H5P's default is shown. The
  star's name makes the line true for a student who cannot see its shape (WCAG 1.3.3). The sentence is in `nn`, `nb`
  and `en`. The line has an icon and words and no animation, fits 320 px and works in forced colours. It is page
  content, not a status message, so nothing is announced and no focus moves. It sends and stores nothing.
- **Verify:** The theme's script tests of when the line comes and goes, of the two names and of the script's source
  (no request, no storage, no markup); a browser test that plays real Kolonner with one and two videos, before and
  after a break, with the older versions of both types and with a clip that is missing
  (`apps/server/test/h5p/sendAnswersLine.browser.int.test.ts`); the accessibility suite on the line, which also finds
  the star and the button at 390 and 320 px (`apps/server/a11y/sendAnswersLine.a11y.test.ts`).
- **Added (D-243):** the video alone says «Send inn svar», so a student who forgets it gets no score for the whole page
  and sees no reason why.

---

## 6. Non-functional requirements

#### NFR-001 · MUST · S6 · Performance
An activity page (player plus content) becomes interactive in ≤ 3 s at p95 on a simulated "Fast 4G"
profile with 200 concurrent learners on one application node. API p95 is ≤ 300 ms excluding file downloads.
- **Verify:** k6 or Artillery load test script in `tools/load/`; Lighthouse CI on the player route.

#### NFR-002 · MUST · S6 · Availability and recoverability
99.5 % monthly availability during the semester. Database backups run daily with 30-day retention.
A documented restore is tested once per semester.
- **Verify:** Operations runbook in `docs/ops/`; restore drill log.
- **Amended (D-132, 2026-11-22):** the backup's own checks hold for any text: rows are counted at the dump's real
  row ends only, content-file keys are compared exactly, and a restore names the tables whose counts differ.
- **Amended (D-226):** a reader who leaves before or while an uploaded file or a content type's file is sent
  keeps neither a connection to the file storage nor an open file: the server closes the file it was sending,
  whatever happened to the reader.
- **Amended (D-227):** a download of an activity as a package opens each of its files when its turn comes and
  closes every file it opened, whatever happened to the person downloading; a file that fails ends that
  download alone.
- **Amended (D-228):** a reader who stays without taking an uploaded file (a paused video, a slow line) keeps
  no connection to the file storage either: the server fetches a stored file in pieces and asks for the next
  piece only when the reader has room for it. The number of connections to the storage is a named value in the
  server's own code.
- **Amended (D-134, 2026-11-22):** the app container has a restart rule, so a server that ended its process comes
  back; the server writes its memory limits at start and warns when they do not fit; and at most two insight
  views and eight saved states are handled at the same time in one process, the others waiting their turn.
- **Amended (D-144, 2026-11-26):** a server that stands still is marked unhealthy within half a minute (a health
  check try has 3 seconds, tries come every 5 seconds, and the third failed one counts), and when it runs again it
  writes how long it stood still; while Redis cannot be reached, a request that needs it fails at once.
- **Amended (D-221):** while Redis cannot be reached, the server tries to reconnect at most half a
  second apart; and it connects to a Redis that knows only version 2 of Redis's protocol.

#### NFR-003 · MUST · S4 · Mobile and assistive technology
Works on the last two versions of Chrome, Edge, Firefox and Safari, on iOS Safari and on Android
Chrome, and with NVDA, JAWS and VoiceOver. See [03](03-hvl-wcag-theme.md).

#### NFR-004 · MUST · S1 · Maintainability
Source files are ≤ 200 lines and each has a single responsibility. Every file follows
[DOCUMENTATION-STANDARD](../DOCUMENTATION-STANDARD.md). CI runs typecheck, lint, tests and the
traceability check.
- **Verify:** `npm run check:filesize`, `npm run spec:trace` in CI.

#### NFR-005 · MUST · S1 · Open source licence
The repository is licensed **GPL-3.0-or-later**. This is required because `@lumieducation/h5p-server`
is GPL-3.0-or-later. Dependencies must be GPL-3.0-compatible (for example MIT, BSD, Apache-2.0, ISC).
- **Verify:** A licence check in CI against a GPL-3.0-compatible allow-list (`npm run check:licences`, D-029).

#### NFR-006 · MUST · S6 · Observability without personal data
Logs are structured JSON with request ID, route, status and latency. They must never contain names,
e-mail addresses, Feide IDs, LTI `sub` values, ltik tokens, or answer contents. See `DATA-009`.
- **Verify:** A unit test runs the log redaction function against a fixture of sensitive fields.
- **Amended (D-133, 2026-11-22):** a fault after an answer has begun, a fault nothing caught and a failed start are
  each one `error` or `fatal` line of the same logger and end the answer or the process; nothing is printed around
  the logger. The first start line names the mode (`NODE_ENV`, which has no default), and a warning follows when
  it is not `production`.
- **Amended (D-226):** a reader who leaves while an uploaded file or a content type's file is sent is not a
  fault: the request's line carries `aborted: true` and no `error` line is written. A file storage that fails
  while such a file is sent is one `error` line, and the answer is cut.
- **Amended (D-227):** the same holds for a download of an activity as a package: a person who leaves is not a
  fault, and a file of the package that fails, or is gone when its turn comes, is one `error` line and a cut
  download.
- **Amended (D-228):** a stored file that was replaced or removed while it was read is not a fault either: it
  is one `info` line with fixed words and the name of the storage, never a file name. On the file addresses the
  answer is cut and no `error` line is written; a package download that meets it writes its one `error` line
  with the word `stored-file-changed`.
- **Amended (D-229):** an error in a log line is written by a fixed list of its fields (`DATA-009`), so the line does
  not say which file or folder failed; the `error` line of a request carries the request's ID instead.
- **Amended (D-230):** a save that stopped because one of its files could not be copied is one `error` line of the kind
  `SaveNotStoredError`, with one word that says why; any other fault of a save is logged as itself. The line of a copy
  that could not be made has such a word too.

#### NFR-007 · MUST · S6 · Deployable on HVL or Sikt infrastructure
Docker images and `docker-compose.yml` for local and staging environments. Only EEA-hosted
PostgreSQL, Redis and S3-compatible storage. No runtime calls to third-party CDNs (see `DATA-011`).
- **Verify:** `docker compose up` smoke test in CI.
- **Amended (D-134, 2026-11-22):** the app stack gives the app a memory limit (5 GiB, no swap beyond it; at least
  4 GiB) and a restart rule, and its one-off steps none; `tools/deploy-check` holds the file to it, and the smoke
  test stops the server process once and waits for it to answer again.
- **Amended (D-144, 2026-11-26):** the image runs its TypeScript without the loader's cache
  (`TSX_DISABLE_CACHE=1`), so no code is read from a writable folder; the app's containers run under Docker's
  current default seccomp profile plus the one rule Chromium's sandbox needs
  (`deploy/seccomp/chromium-sandbox.seccomp`); and the app's health check is short. `tools/deploy-check` holds the
  files to all three, and the smoke test checks them on the running stack.

#### NFR-008 · SHOULD · S6 · A preview of the web app for review
The web app's pages can be looked at with fixed sample data, without the database, H5P, Feide or Canvas, so a
reviewer can click through them in the browser version of GitHub Codespaces. The preview runs the web app's own code
and answers every request the pages make itself: each route of the API list with a sample answer, a sample file, or a
refusal that says nothing is saved. The reviewer chooses who they are (teacher, administrator, student, a student or
teacher in Canvas) and the language. It never changes the server's sign-in, and it is never part of a production
build or image.
- **Acceptance:** every route of the API list is classified, and each sample answer passes its route's response
  schema; the web app's own client reads the samples; a save is refused with a message, never stored; the preview
  refuses to start in production and listens on the local address only; nothing in the apps or packages imports it,
  and the image's build never sees it.
- **Verify:** the preview's own tests and one browser test on the built web app; the deploy files' ignore list.
- **Added (D-184, 2026-12-01):** at the owner's request.

#### NFR-009 · SHOULD · S6 · Maintenance with a weekly check and a person who decides
The service is looked after by fixed checks that run on the main branch every week, whether or not anything changed,
and by a weekly list of what needs a decision: newer releases of what the code pins, exceptions and dates that run
out, and the main branch's rules. A person merges every pull request and HVL deploys every release; the AI that helps
never merges, deploys or reads personal data ([docs/ops/software-factory.md](../ops/software-factory.md)).
- **Acceptance:** the full check, the image build and the facts run on `main` every week; the facts sort each item
  into «Needs a decision», «Watch» or «All fine»; a loosened rule on `main` or an exception that ends within 30 days is
  a decision; the job that gathers the facts only reads, and installs nothing; the checks' own files name a code owner.
- **Verify:** `tools/factory`'s tests; the workflows' schedules.
- **Added (D-185, 2026-12-02):** at the owner's request (the factory plan of 2026-11-30).
- **Amended (D-188, 2026-12-02):** the weekly facts also prove that each pinned H5P library tag and commit still
  exists upstream and still is the pinned commit (a decision when not), an operations-calendar date that cannot be
  read is a decision, and the Scorecard result's scores are printed in the run's log and summary.
- **Amended (D-187, 2026-12-02):** a monthly health report (`npm run factory:monthly`): the pull requests merged,
  the tickets still open, the automated and manual accessibility results, how far the direct dependencies are behind,
  the DPIA residuals and the questions waiting on HVL, and for security only «see the private channel». It is built
  from files and passed-in sources by tested code and holds no personal data.
- **Amended (D-215):** the weekly facts also list the package updates that wait (`npm run deps:sort`:
  the newest release in the pinned major version that is at least 7 days old, sorted into tools only, code that
  runs, and build steps and images). The AI's scheduled run takes them on the first Monday of a month with
  `npm run deps:apply` and opens one pull request, «Månadleg oppdatering YYYY-MM»; the
  owner's merge approves it. The command refuses a major version, a release younger than 7 days, the held
  packages (Lumi's H5P server library and its virus-scanner package, ltijs, H5P Core and its editor, the Ubuntu image)
  and the other cases `tools/dependency-update/README.md` lists.
- **Amended (D-239):** the weekly list of H5P libraries names each pin that has a newer release with the same major
  and minor version, and newer minor versions as not confirmed, because it reads tags and no files. The held libraries
  are named apart and are not in the counts. It says what is out; the tool that pins the libraries decides what may be
  taken (`H5P-003`). A tag of H5P Core counts only when it is a plain version number, not when it is one for H5P's
  Moodle or WordPress plug-in.

#### NFR-010 · SHOULD · S6 · Problem reports become tickets without personal data
A problem report that support turns into a ticket for the AI that helps maintain the service holds no personal data
when the AI reads it. Tickets live in a private place, never in this repository's issues; support files them with a
form that has no personal fields; and a fixed check reads every ticket first and refuses one that holds an e-mail
address, a Feide ID or something that can be a national identity number, one marked as a security problem, and one
that a person on the run's list has not accepted ([docs/ops/software-factory.md](../ops/software-factory.md) §2).
- **Acceptance:** each kind of personal data is refused, also when written to hide it; the real report text of
  `PROD-015` passes; the check's output names only the kinds it found, never the text; a ticket that is not accepted,
  accepted by someone not on the list, changed after it was accepted, closed, marked as a security problem, longer
  than 20 000 characters or handed over without all its comments is refused; the check runs in linear time; the form asks for no name or address.
- **Verify:** `tools/ticket-check`'s tests.
- **Added (D-186, 2026-12-02):** at the owner's request (the factory plan of 2026-11-30).
- **Amended (D-192, 2026-12-02):** an address whose domain starts with a digit is refused too, and a number whose
  parts are separated by a slash; the image naming `@2x.png` and a version such as `ltijs@7.0.7` still pass.

---

## 7. Scope boundaries

**In scope (v1):** the ten H5P content types; Feide portal; Canvas LTI 1.3 (launch, Deep Linking,
AGS, optionally NRPS); universal design theme and validator; læringsdesign studio; pedagogisk mappe
export; teacher insight; GDPR controls; Docker deployment.

**Out of scope (v1), with the reason:**

| Not in v1 | Why |
|---|---|
| Summative exams or proctoring | H5P scores in the browser and can be manipulated; HVL uses Wiseflow for exams. |
| Generative-AI authoring | Needs its own DPIA, quality and academic-integrity review. Revisit after the pilot. |
| Individual learner dashboards for teachers | Canvas already shows individual grades. Aggregates are enough for teaching decisions and are better for privacy. |
| Content types beyond the ten | Kept small on purpose (P10). Adding one is a decision log entry plus accessibility review. |
| Native mobile apps | The responsive web player is sufficient. |
| LMSs other than Canvas | Canvas is mandatory at HVL. LTI 1.3 keeps other LMSs possible later. |

---

## 8. Success measures for the pilot (Session 5 onwards, with Pedagogisk akademi and ALU)

| Measure | Target | How measured |
|---|---|---|
| Median time from *Create* to *Published* for a first activity | ≤ 30 min | Timestamps in the audit log (no content) |
| Published activities with zero validator errors and no acknowledgements | ≥ 90 % | Validator results |
| Activities whose wrong options all have feedback | ≥ 75 % | `PED-H05` results |
| Teacher-rated usability (SUS) | ≥ 75 | Survey of pilot teachers |
| Pilot teachers who opened *Før samlinga* before at least half of their seminars | ≥ 50 % | Audit log |
| Critical axe-core violations on any route or content type | 0 | CI |
