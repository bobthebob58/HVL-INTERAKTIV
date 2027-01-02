# packages/hvl-h5p-theme

## Purpose

HVL's theme inside every document H5P renders in (`UD-011`): the player page, the iframes H5P Core writes for
iframe content and the editor's iframe, which the web app's CSS never reaches. It is layered on H5P Core 1.28's
Daylight theme: the design tokens point Daylight's custom properties at HVL's colours, and this package adds HVL's
typography (`UD-002`), the two-tone focus ring (`UD-004`), 24 px targets (`UD-005`), reduced motion for CSS and for
H5P's jQuery animations (`UD-009`) and forced colours (`UD-012`), and shows every correct or incorrect answer with an
icon and a text prefix, not by colour alone (`UD-003`), also in the question types the containers offer. In H5P's
editor, each message H5P writes about a field starts with «✗ Feil:» («✗ Error:» in English), in the interface
language, and a new message is said once by a status region of the theme (`UD-013`, D-158). It also repairs, at run
time, H5P markup barriers that an attribute-only change can remove (`UD-030`, D-080). Under a finished activity of
several tasks it shows «Ting å sjå på att», the tasks the student did not get quite right, or that all were right
(`PROD-019`, D-200). Under each video that a «Kolonne» (H5P.Column) waits for, it says that the answers must be sent in
(`PROD-020`, D-243). Two scripts correct faults of H5P's editor that make an author change another item of a list than
the one on the page (`H5P-009`, D-234). Two more repair the points of an activity: a «Kolonne» counts each
task once, when it is finished, and remembers it after a break, and an «Oppsummering» (H5P.Summary) keeps all its
points when it is opened again (`LTI-012`, D-240).

## How to run

```bash
npm run build --workspace packages/hvl-h5p-theme       # regenerate dist/hvl-feedback-prefixes.css
npm run check --workspace packages/hvl-h5p-theme       # fail when it is out of date
npx vitest run --root packages/hvl-h5p-theme           # generator, structure and script tests
cd apps/server && npx vitest run test/h5p/hvlTheme test/h5p/hvlFeedback   # real types in Chromium
cd apps/server && npx vitest run test/h5p/a11yRepairs.browser.int.test.ts   # the repaired controls by keyboard
cd apps/server && npx vitest run test/h5p/editorErrors.browser.int.test.ts   # the editor's messages (D-158)
cd apps/server && npx vitest run test/h5p/editorListRows test/h5p/editorBranching test/h5p/editorCancelled   # the editor's lists (D-234, D-236)
cd apps/server && npx vitest run test/h5p/sendAnswersLine   # the line under a video a «Kolonne» waits for (D-243)
cd apps/server && npx vitest run test/h5p/columnResults test/h5p/columnWholePieces test/h5p/summaryRestore   # the points of a «Kolonne» and a Summary (D-240)
```

The server serves the files under `/h5p/theme/<name>?version=<content hash>` and lists them in Lumi's
`customization.global` (`apps/server/src/h5p/h5pAssets.ts`), in this order, after Core's own styles:
`tokens.css`, `h5p-daylight.css` (both from `@hvl-interaktiv/design-tokens`), `hvl-h5p-theme.css`,
`hvl-h5p-targets.css`, `hvl-h5p-feedback.css`, `hvl-h5p-indicators.css`, `hvl-feedback-prefixes.css`, and the
seventeen scripts `feedbackPrefixes.js`, `a11yRepairs.js`, `a11yEditorRepairs.js`, `editorErrors.js`,
`editorErrorLinks.js`, `editorListRows.js`, `editorBranchingChoices.js`, `editorTexts.js`, `playerTexts.js`,
`reducedMotion.js`, `columnReportRules.js`, `columnResults.js`, `summaryRestore.js`, `sendAnswersLine.js`,
`xapiSingleChoiceSet.js`, `taskReviewTasks.js` and `taskReview.js` (`HVL_THEME_FILES`; `test/themeStructure.test.ts` holds this list to the server's). `xapiSingleChoiceSet.js` comes before the list's rules, which read it; in the editor it only defines its
global. A learner's player page (never the editor, never an author's preview) then gets the xAPI bridge's five
scripts last: `xapiBranchingChoices.js`, `xapiStatements.js`, `xapiBatching.js`, `xapiSending.js` and
`xapiBridge.js` (`XAPI_BRIDGE_FILES`, D-102, D-115, D-154, D-177); the bridge reads the same correction (D-151).

## Folder structure

| Path | What it holds |
|---|---|
| `src/hvl-h5p-theme.css` | Typography, colours of pre-Daylight libraries, focus ring, target sizes, reduced motion, forced colours |
| `src/hvl-h5p-targets.css` | Room for 24 px targets where a library's layout leaves none: CoursePresentation's progress bar and footer (outside full screen; the footer above the bar in full screen), QuestionSet's progress-dot spacing; and the warmer look's larger targets (D-183): answer rows and buttons at least 3 rem high, a button H5P shows as its icon alone as a 3 rem circle (D-191), larger progress dots |
| `src/hvl-h5p-feedback.css` | Correct/incorrect colours for MultiChoice, Blanks and ImageHotspotQuestion, the hidden and the shown label, and where labels outside the text flow sit |
| `src/hvl-h5p-indicators.css` | DragText's empty drop-zone border and CoursePresentation's answered-task dots at 3 : 1, the dots also in forced colours |
| `src/feedbackPrefixes.js` | Browser script: adds the prefix label to each answer state (hidden, or shown where the library uses the pseudo-elements) and puts it in front of an `aria-label` name |
| `src/feedbackTargets.json` | Per library: which element shows a state, where the visible prefix goes (`::before`, `::after` or `"label"`), whether it has its own icon |
| `src/reducedMotion.js` | Browser script: turns H5P's jQuery animations off (`H5P.jQuery.fx.off`) while the reader asks for reduced motion |
| `src/columnReportRules.js` | Browser script, loaded before `columnResults.js`: its checks, which change nothing. The version on the page, whether a report is about a part of a piece, and whether a saved report can be used (`window.hvliColumnReportRules`) |
| `src/columnResults.js` | Browser script, only when the activity itself is a «Kolonne», in the player only: keeps a report about a part of a piece (a question of a Single Choice Set, a group of a Summary) from the Column, saves the last report of each finished piece with the Column's own saved state (points, maximum, the piece's ID, the activity's version), and gives the saved reports to the Column at the learner's first new report after a break (a video's when it has loaded). A piece's report above its own maximum is not counted (`LTI-012`, `H5P-005`, D-240). The Column adds up and sends the score itself. `window.hvliColumnResults.tasks()` answers which pieces the Column counts and whether each has reported (D-243) |
| `src/summaryRestore.js` | Browser script, in the player only: while a Summary restores its saved answers, the number it hands to its own record is taken as the statement's place in its group, so every group keeps its point (`LTI-012`, D-240) |
| `src/sendAnswersLine.js` | Browser script, for every viewer, in the player document only: under each Interactive Video that `columnResults.js` says the Column waits for, draws a line that the answers must be sent in, from when the video has its star until it has reported. The sentence is in the interface language, the names of the button and the star are the video's own; sends and stores nothing (`PROD-020`, D-243) |
| `src/a11yRepairs.js` | Browser script: names, roles and levels the content types' own markup (what a learner sees) lacks (D-080; documented in its header) |
| `src/a11yEditorRepairs.js` | Browser script: names, roles and labels H5P's editor, its widgets and the hub's list lack, and `inert` on the parts BranchingScenario's tour fades (D-080; documented in its header) |
| `src/editorErrors.js` | Browser script: gives each message box of H5P's editor (`.h5p-errors`, `.libwrap.errors`, InteractiveVideo's time conflict) the interface language (`lang` of the page that holds the frame), and says each new message once, «Feil: …», in a visually hidden `role="status"` region of its own, made only in a document that holds H5P's editor (D-191); it adds nothing inside H5P's boxes, since H5P judges a field valid by its empty box (D-158) |
| `src/editorErrorLinks.js` | Browser script: links each field of H5P's editor to its message while the message shows (`aria-describedby`, and `aria-invalid` when the field has one control; a field with several inputs gets the link on each and no `aria-invalid`, D-165, D-191) |
| `src/editorListRows.js` | Browser script: when an author removes an item from a list in H5P's editor, only that item's row leaves the page (`H5P-009`, D-234). Each of H5P's rows compares its own place with the removed one while the rows move up, so the rows below would leave too although their items stay in the activity; an empty hidden row holds the place while H5P tells the rows. When the removed row held the keyboard's focus, the focus goes to the next row's remove button, else the row before it, else the button that adds a row (`UD-006`, D-245); a list drawn as vertical tabs is another widget and not touched |
| `src/editorBranchingChoices.js` | Browser script: in a branching question, has H5P draw the choices of next step again after an alternative is removed or moved, so that a choice is stored on the alternative it was made for, and keeps the choices reading the stored alternatives after all of them were removed (`H5P-009`, D-234). When the author cancels the removal of an alternative and then gives it another next step, the script has H5P draw the choices instead of carrying the removal out (D-236) |
| `src/editorTexts.js` | Browser script: gives H5P's editor HVL's texts for its own words in the author's interface language, from the integration object the editor page carries, and for two words the editor writes in its program code (D-166, D-171); in every language it names the button that closes a message on the upload tab by the editor's own word for closing (D-245) |
| `src/playerTexts.js` | Browser script: HVL's heading and button, in the learner's language, for the message H5P shows when an activity has changed (D-171) |
| `src/taskReviewTasks.js` | Browser script: the rules of «Ting å sjå på att» (D-200): the activity's own end (the bridge's root test, repeated), which answers are tasks, a Single Choice Set's question judged by the set's own record (`xapiSingleChoiceSet.js`, D-209), a task's name from its question as plain text, and what the list shows, with «Alt var rett denne gongen.» (Everything was right this time) for a Kolonne (Column) only when no piece with points was left out of the score it sent (D-241) (`window.hvlTaskReviewTasks`) |
| `src/taskReview.js` | Browser script, for every viewer of a Kolonne, Spørsmålssett, Kurspresentasjon, Interaktiv bok or Interaktiv video, in the player document only (not in Core's iframes or the editor): draws the list «Ting å sjå på att» under the finished activity, its words in the interface language and the task names in the content's, and says one sentence in a `role="status"` region; sends and stores nothing (`PROD-019`) |
| `src/xapiSingleChoiceSet.js` | Browser script, one of the theme's, loaded in every player page before the list's rules: the answer of a SingleChoiceSet's question as the set itself recorded it (the stored index of the chosen alternative), which the bridge sends instead of the library's answer (D-151) and by which the list «Ting å sjå på att» judges the question (D-209); it sends, stores and draws nothing (`window.hvliXapiSingleChoiceSet`) |
| `src/xapiBranchingChoices.js` | Player-only browser script: hands the bridge the `answered` statement a BranchingScenario keeps for each choice at a decision and does not dispatch (D-154; `window.hvliXapiBranchingChoices`) |
| `src/xapiStatements.js` | Player-only browser script: D-115's root and gradable-result tests and the cut of a statement to what the server stores (`window.hvliXapiStatements`) |
| `src/xapiBatching.js` | Player-only browser script: batch sizes (50 items, 60 000 bytes), fitting, the answer's outcome by status, back-off (`window.hvliXapiBatching`) |
| `src/xapiSending.js` | Player-only browser script: the bridge's sender. One batch at a time every 2 s with the Bearer ltik or the CSRF token, and a `keepalive` flush on `pagehide` or when the page is hidden, within the 64 KiB a browser lets `keepalive` bodies carry together (D-177); an answer that settles a batch ends the pause after failures (D-191); no storage, cookies or console (LTI-003, ESLint; `window.hvliXapiSending`) |
| `src/xapiBridge.js` | Player-only browser script, last on the page: registers on H5P's dispatcher in the player document (not in Core's iframe), reads the inert `#hvl-xapi-bridge` configuration, picks and cuts the statements and hands them to the sender; no storage, cookies or console (LTI-003, ESLint) |
| `src/locales/{nn,nb,en}.json` | `feedback.correctPrefix` and `feedback.incorrectPrefix` (`✓ Riktig:` / `✗ Feil:`, `✓ Correct:` / `✗ Incorrect:`), `editor.errorPrefix` for the editor's messages (`✗ Feil:`, `✗ Error:`), `taskReview` for the four texts of «Ting å sjå på att» (D-200), and `sendAnswers.line` for the line under a video, with `{button}` and `{star}` where the two names go (D-243) |
| `scripts/buildFeedbackPrefixes.mjs` | Generates `dist/hvl-feedback-prefixes.css` from the locales and targets; `--check` for drift |
| `scripts/feedbackTargetList.mjs` | Reads and checks `src/feedbackTargets.json` for the generator |
| `scripts/editorErrorPrefix.mjs` | The generator's part for the editor's messages: the prefix and label per language, one `::before` rule for each place H5P writes a message, and the status region's hidden style (D-158) |
| `scripts/taskReviewTexts.mjs` | The generator's part for «Ting å sjå på att»: its four texts per language as custom properties, the box's look from the design tokens, and its status region's hidden style (D-200) |
| `scripts/sendAnswersTexts.mjs` | The generator's part for the line under a video a «Kolonne» waits for: its text per language, refused without `{button}` and `{star}`, and its look from the design tokens (D-243) |
| `dist/hvl-feedback-prefixes.css` | Generated: `:lang()` prefix texts, the target lists for the script, the `::before` and `::after` prefixes, the editor messages' prefix, and the texts and look of «Ting å sjå på att» and of the line under a video |
| `test/` | Generator, theme structure and script (jsdom) tests; `test/support/` opens the jsdom documents (`prefixDocument.ts` for the prefixes, `repairDocument.ts` for both repair scripts, `branchingQuestionDocument.ts` for the choices of a branching question, `bridgeDocument.ts` for the xAPI bridge with P1's fixtures, `reviewDocument.ts` for «Ting å sjå på att», `columnDocument.ts` for the reports a «Kolonne» counts, `sendAnswersDocument.ts` for the line under a video) |
| `.gitignore` | Re-includes `dist/` (the root ignores every `dist/`) |

## Key flows

```mermaid
sequenceDiagram
  participant L as Learner
  participant P as Player page /h5p/play/:id (html lang = UI locale)
  participant C as H5P Core and the library (e.g. MultiChoice)
  participant T as Theme CSS (tokens, Daylight mapping, theme, prefixes)
  participant S as feedbackPrefixes.js
  participant AT as Screen reader
  P->>T: load after Core's styles, before the libraries' styles
  P->>S: load after Core's scripts (same origin, no inline code)
  C->>P: render the activity (or write an iframe with H5PIntegration.core styles and scripts)
  L->>C: answer and press Check
  C->>P: add .h5p-wrong to the answer
  T->>P: ::before shows "✗ Feil:" (or "Feil:" beside the library's own ✗), alt text ""
  S->>P: MutationObserver sees the class; adds <span class="hvl-feedback-sr">Feil: </span>
  AT->>P: reads "Feil: <answer>" once; the icon is not announced
  L->>C: Retry
  C->>P: remove .h5p-wrong
  S->>P: remove the hidden label
```

**Language.** The prefix follows the language of the element, through `:lang()` rules generated from the locale
files; the script reads its label from the same custom properties, so the visible and the announced text agree. On
our player page `<html lang>` is the UI locale (`nn` when unknown). In an iframe H5P Core writes itself, Core sets
`<html lang>` to the activity's `metadata.defaultLanguage` (or `en`). A `lang` attribute on the content container
(`UD-010`) takes precedence for everything inside it. `nb` also answers to `no`; any other language gets the
document's prefix, and `nn` when the document has none.

**Icons.** MultiChoice 1.16, Blanks 1.14, DragText 1.10, TrueFalse 1.8, MarkTheWords 1.11, SingleChoiceSet 1.11 (the
chosen alternative), Summary 1.10, MultiMediaChoice 0.3 and ImageHotspotQuestion 1.8 draw their own ✓/✗ icon for a
state, so their visible prefix is the label alone ("Feil:") and the icon is not doubled. States without a ✓/✗ get the
full prefix ("✗ Feil:"): Question 1.5's explanation list, MultiChoice's solution (a filled or empty radio), a word
MarkTheWords shows as missed and the alternatives SingleChoiceSet reveals. DragText's dropzones have a fixed width, so
its visible prefix stands before the dropzone, and the hidden label is inside the word. SingleChoiceSet styles the
answer's first paragraph as `:first-child`, so the label goes into that paragraph, not before it.
ImageHotspotQuestion marks the learner's click with a fixed 32 px circle inside an image that clips it: the hidden
label is in the circle, and the visible one is the image's `::after` (`prefixPseudo: "after"`), anchored beside the
circle on the side where the image has room (CSS anchor positioning; without it, in the image's top corner).

**Shown labels and names.** TrueFalse, Summary and MultiMediaChoice use the pseudo-elements of the answer themselves,
so `prefixOn: "label"` lets the script show its label as text (`.hvl-feedback-text`), which is then both the visible
and the announced prefix. A radio, checkbox, option or button named by `aria-label` does not read its content
(Summary's wrong claim, MultiMediaChoice's option), so the script also puts the label in front of that name, unless
the name already states it as H5P writes it (the word and a full stop: Summary's "Feil. …"; an alt text that merely
begins with the word, such as "Riktig handplassering", still gets the label), and gives the name back when the state
ends.

## Configuration

None at run time; see the [server's .env.example](../../apps/server/.env.example) for the server. Texts are i18n keys
in `src/locales` (key parity checked by `npm run doc:lint`); after changing them run the build. To cover a new
library, add an entry to `src/feedbackTargets.json` (choose an element whose `::before` (or `::after`, with
`prefixPseudo`) the library does not use and whose children it neither counts nor selects by position, or
`prefixOn: "label"` when there is none; an entry may name one state only) and extend
`apps/server/test/h5p/hvlFeedbackContainers.browser.int.test.ts`.

## Implements

- `UD-011` — the theme on top of Daylight in every H5P document; every `!important` names the H5P selector it beats.
- `UD-003` — icon and text prefix for answer states in MultiChoice, Blanks, DragText, QuestionSet (its questions and
  explanations) and the question types the containers offer (TrueFalse, MarkTheWords, SingleChoiceSet, Summary,
  MultiMediaChoice, ImageHotspotQuestion); the prefix is in the accessibility tree. The visually hidden text node
  comes from `src/feedbackPrefixes.js` (D-072 amendment (a)). The spec first named the xAPI bridge for it; `UD-003`
  as amended by D-102 rules that out, so that no prefix is announced twice.
- `UD-002`, `UD-004`, `UD-005`, `UD-009`, `UD-012` — inside H5P, with the values of `@hvl-interaktiv/design-tokens`;
  `UD-009` also for jQuery's animations (`src/reducedMotion.js`).
- `UD-001` — non-text contrast of what Daylight draws below 3 : 1 (DragText's empty drop zones, CoursePresentation's
  answered-task dots, `src/hvl-h5p-indicators.css`); the pairs are declared in `@hvl-interaktiv/design-tokens`'
  `tokens.json`. Under forced colours an answered dot stays filled (`UD-012`).
- `UD-010` — the prefix language follows `lang`.
- `H5P-009` — faults of H5P's editor that made an author change another item than the one on the page (D-234): the rows
  of a list (`src/editorListRows.js`) and the choices of next step in a branching question, which could also not be made
  at all after every alternative was removed (`src/editorBranchingChoices.js`). The same script keeps an alternative
  whose removal the author cancelled, which H5P could remove later (D-236). `src/editorListRows.js` also keeps the
  keyboard's focus in the list after a removal (`UD-006`, D-245). Tested in jsdom (`test/editorListRows.test.ts`,
  `test/editorBranchingChoices.test.ts`) and with clicks in the real editor
  (`apps/server/test/h5p/editorListRows.browser.int.test.ts`,
  `apps/server/test/h5p/editorBranchingChoices.browser.int.test.ts`,
  `apps/server/test/h5p/editorCancelledRemoval.browser.int.test.ts`).
- `LTI-012`, `H5P-005` — the points of a «Kolonne» and of a Summary in it, in a book, in a presentation or at the end of
  a video (`src/columnResults.js`, `src/summaryRestore.js`, D-240). Tested in jsdom (`test/columnResults.test.ts`,
  `test/columnResultsSaved.test.ts`, `test/summaryRestore.test.ts`) and with the real libraries
  (`apps/server/test/h5p/columnResults.browser.int.test.ts`,
  `apps/server/test/h5p/columnWholePieces.browser.int.test.ts`,
  `apps/server/test/h5p/columnResultsResumed.browser.int.test.ts`,
  `apps/server/test/h5p/summaryRestore.browser.int.test.ts`, `apps/server/e2e/columnScoreToCanvas.e2e.test.ts`).
- `PROD-020` — the line under a video a «Kolonne» waits for (`src/sendAnswersLine.js`, D-243). Tested in jsdom
  (`test/sendAnswersLine.test.ts`, `test/sendAnswersButton.test.ts`, `test/sendAnswersCss.test.ts`,
  `test/columnResultsTasks.test.ts`), with the real libraries
  (`apps/server/test/h5p/sendAnswersLine.browser.int.test.ts`) and in the accessibility suite
  (`apps/server/a11y/sendAnswersLine.a11y.test.ts`).
- `LTI-010`, `H5P-009` — the xAPI bridge in the learner's player document (D-102, D-115): only the first root
  `attempted`, every `answered` and a root `completed`, cut down, each once, with a `statementId` and an `attemptId`;
  tested in jsdom (`test/xapi*.test.ts`) and in the real player
  (`apps/server/test/h5p/xapiBridge.browser.int.test.ts`, `apps/server/e2e/xapiToCanvas.e2e.test.ts`). The flow from
  the bridge to Canvas is drawn in the [server README](../../apps/server/README.md#key-flows).
