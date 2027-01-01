# Spec 03 — HVL Visual Identity, Universal Design (WCAG 2.2 AA) and the Pre-Publish Validator

| | |
|---|---|
| **Status** | Approved for build (v1.1, 2026-10-21: brand tokens and typefaces aligned with HVL's design manual) |
| **Load in sessions** | S4 (all); S6 (§6 conformance report, and `UD-003`; widened by D-101) |
| **Owns requirement IDs** | `UD-*` |
| **Code location** | `packages/design-tokens/`, `packages/hvl-h5p-theme/`, `apps/web/src/app/`, `apps/web/src/components/`, `apps/web/src/features/`, `apps/web/src/styles/`, `apps/server/src/http/pages/` (server-rendered pages), `apps/server/src/validation/`, `apps/server/a11y/` (the axe suite, `UD-030`), `docs/accessibility/` (manual protocol and results, `UD-031`) |

---

## 1. Legal and institutional baseline

- **Statutory floor:** the Norwegian *forskrift om universell utforming av IKT-løysingar* requires
  the WCAG 2.1 success criteria it lists (based on EN 301 549). UUtilsynet supervises compliance.
  Public bodies must publish an accessibility statement (*tilgjengelegheitserklæring*) on uustatus.no.
- **Project target:** **WCAG 2.2 Level AA in full.** This adds 2.4.11 *Focus Not Obscured
  (Minimum)*, 2.5.7 *Dragging Movements*, 2.5.8 *Target Size (Minimum)*, 3.2.6 *Consistent Help*,
  3.3.7 *Redundant Entry* and 3.3.8 *Accessible Authentication (Minimum)*.
- **HVL house rules (ALU's universal design guidance):** line height ≥ 1.5; left-aligned, ragged-right
  text; no justified text; underline reserved for links; bold, not italics or capitals, for emphasis;
  no ALL-CAPS styling; links say where they go (external site, file type).

---

## 2. Design tokens (single source of truth)

Tokens live in `packages/design-tokens/tokens.json`. A build step generates CSS custom properties
(used by the web app and by `hvl-h5p-theme.css`) and a Tailwind preset. **No colour value may appear
anywhere else in the codebase.** A lint rule rejects hex literals outside the tokens package.

**Brand basis.** Brand colours come from HVL's design manual (*Visuell identitet / Profilmanual*,
v2.0, February 2017, page 16), as documented in
[`docs/reference/hvl-visual-identity.md`](../reference/hvl-visual-identity.md). HVL's own logo colours are
**Mørk blå 2** (PMS 3035 U, `#004357`) and **Sjøgrønn** (PMS 7710 U, `#00AFBA`). The manual was read
through search extracts and independent transcriptions, not opened directly, so HVL (profil@hvl.no)
must still confirm the values *(verify)*. Colour names in brackets follow a transcription of the manual
and are medium confidence; the manual itself calls the logo colours "sjøgrønn PMS 7710" and "mørkblå
PMS 3035". Neutral tokens that are not HVL colours are labelled *neutral* below. (D-017)

Contrast ratios below were **computed** with the WCAG 2.x relative-luminance formula. A unit test
recomputes them on every build (`UD-001`). If HVL confirms different values, the test decides
whether they may be used.

| Token | Value (HVL name) | Used for | Measured contrast | Requirement met |
|---|---|---|---|---|
| `--hvl-primary-dark` | `#004357` (Mørk blå 2) | Headings, navigation, primary buttons (white text), links | 10.82 : 1 on `#FFFFFF`; 9.98 : 1 on `#F4F6F7` | Text AAA |
| `--hvl-accent` | `#008AAF` (Mørk blå 1) | Non-text UI only: progress bars, selected-tab underline, chart marks | 4.00 : 1 on `#FFFFFF`; 3.69 : 1 on `#F4F6F7` | Non-text 3 : 1. **Never body text** |
| `--hvl-brand-sea-green` | `#00AFBA` (Sjøgrønn) | Decorative only on light surfaces (heading lines, the «Før du startar» edge); non-text accents on `#004357`; a fill only behind `#111111` text (none drawn yet) | 2.68 : 1 on `#FFFFFF` (fails); 4.04 : 1 on `#004357`; `#111111` on it 7.05 : 1 | Decorative; non-text 3 : 1 on dark only |
| `--hvl-brand-orange` | `#EB6851` (Oransje) | Decorative fills, tags and tile heads with `#111111` text | `#111111` on it 5.96 : 1; 3.17 : 1 on `#FFFFFF` | Never a state or focus indicator |
| `--hvl-signal-light-blue` / `--hvl-signal-yellow` / `--hvl-signal-green` | `#64D0DF` (Lys blå) / `#F9DE45` (Gul) / `#96DE99` (Grønn) | Tags and tile heads with `#111111` text; a card's band (decoration). The same in dark mode (D-199) | `#111111` on them 10.46 / 13.99 / 11.87 : 1; 1.81 / 1.35 / 1.59 : 1 on `#FFFFFF` | Text AAA on the fill; never text, and never a mark on its own |
| `--hvl-ink-on-signal` | `#111111` (neutral) | Text on any signal fill, in both modes (`--hvl-ink` turns light in dark mode) | 5.96 : 1 or more on the five signal fills | AA (AAA on all but Oransje) |
| `--hvl-band` | `#C9D5DA` (Blågrå lys) | Section bands, table headers | `#111111` on it 12.60 : 1; `#004357` on it 7.22 : 1 | AAA |
| `--hvl-ink` | `#111111` (neutral) | Body text (the HVL palette has no near-black) | 18.88 : 1 on `#FFFFFF`; 17.42 : 1 on `#F4F6F7` | AAA |
| `--hvl-ink-muted` | `#4A5560` (neutral) | Secondary text. HVL's own greys fail for text (Blågrå mørk 4.37 : 1, Grå mørk 3.43 : 1) | 7.61 : 1 on `#FFFFFF` | AAA |
| `--hvl-surface` / `--hvl-surface-alt` | `#FFFFFF` (Hvit) / `#F4F6F7` (neutral) | Cards / page background. The manual encourages active use of white | — | — |
| `--hvl-feedback-correct-fg` on `-bg` | `#0F5132` on `#D1E7DD` (neutral) | Correct-answer text | 7.21 : 1 | AAA |
| `--hvl-feedback-correct-border` | `#198754` (neutral) | 4 px left border (decorative; the text prefix carries the meaning) | 3.49 : 1 on its background | Non-text 3 : 1 |
| `--hvl-feedback-incorrect-fg` on `-bg` | `#6D2439` (Mørk rød) on `#F8D7DA` | Incorrect-answer text | 8.02 : 1 | AAA |
| `--hvl-feedback-incorrect-border` | `#DC3545` (neutral) | 4 px left border (decorative) | 3.39 : 1 on its background | Non-text 3 : 1 |
| `--hvl-feedback-info-fg` on `-bg` | `#004357` (Mørk blå 2) on `#CFF4FC` | Hints, notices | 9.28 : 1 | AAA |
| `--hvl-focus-outer` / `--hvl-focus-inner` | `#004357` / `#FFFFFF` | Two-tone focus ring (see `UD-004`) | outer ring 10.82 : 1 on white; inner ring 10.82 : 1 against dark fills | 1.4.11 and 2.4.7 on every surface |

> **Corrections to the development plan.** The plan's colours (`#003D4C` "deep fjord teal",
> `#005F6B`/`#007681` "coastal teal", orange `#FF9E1B`) do not appear in any HVL source and were
> replaced by the manual's palette (D-017). The plan's single orange focus outline measured
> **2.07 : 1 on white**, failing WCAG 1.4.11; it is replaced by the two-tone ring (D-007). The plan
> also overstated two feedback ratios (8.3 : 1 and 7.6 : 1; measured 7.21 : 1 and 7.08 : 1).

> **Amendment (D-176): dark mode.** On a device set to dark, the web app (not H5P's frames, not print) uses each
> token's dark form from `tokens.json`: Blågrå lys `#C9D5DA` for headings, links and primary buttons, Mørk blå 2
> `#004357` for bands and the site header, Mørk blå 1 unchanged, neutral dark surfaces and light text. The focus ring
> keeps `#004357` and `#FFFFFF` with the rings swapped (white outside, against the dark page). The pairings the web
> app draws in dark mode are declared in `darkPairings` and their ratios tested like the table above (`UD-001`); a
> test checks that each pair of colours drawn together in one class list is declared. The light rose `#F5B5C0` for
> wrong-answer text is *neutral* and for HVL to confirm *(verify)*. H5P's documents declare the light scheme and
> paint their own light ground.

> **Amendment (D-199): signal colours.** HVL's signal colours Lys blå, Gul and Grønn join Oransje and Sjøgrønn as
> tokens. In small areas only, they fill a tag or a tile's head behind `--hvl-ink-on-signal` (`#111111`, the same in
> both modes) and mark a card's band, an edge or a short line as decoration. The name each colour marks is always
> written beside it (`UD-003`); on white the pale three measure 1.35–1.81 : 1, so they never mark anything on their
> own. In dark mode the tags keep their light fills, at least 5.10 : 1 against the dark surface. Each text pair is
> declared in `pairings` and `darkPairings`, the fills against the dark surface in `darkPairings`, and all are tested
> (`UD-001`).

**Logo.** The official logo files (Norwegian, English, negative, square) are configured assets, not
token-derived. They are never recoloured, cropped or animated, and the
institution name and logo are configuration, because HVL has applied for university status under the
proposed name *Universitetet på Vestlandet*. The Norwegian (Nynorsk-name) logo serves both `nn` and `nb`.

---

## 3. Requirements — design system and theme

#### UD-001 · MUST · S4 · Tokens are the only source of colour, and contrast is tested
- **Acceptance:** `packages/design-tokens/test/contrast.test.ts` declares every foreground and background
  pairing actually used and asserts ≥ 4.5 : 1 for text, ≥ 3 : 1 for large text and non-text UI. A
  Stylelint rule fails on hex, `rgb()` or `hsl()` literals outside `packages/design-tokens/`. ESLint refuses the
  same literals in a string of application code, also inside a Tailwind class such as `text-[#ff9e1b]` (D-212).
- **Verify:** Unit test; lint in CI.

#### UD-002 · MUST · S4 · Typography and reading comfort
Typefaces follow the HVL design manual's office fonts (D-018): headings, UI controls and captions
use `Arial, "Helvetica Neue", Helvetica, sans-serif` (stand-in for NB Akademie Std); long-form body
text uses `Georgia, "Times New Roman", serif` (stand-in for Lyon Text). If HVL confirms web-font
licences for NB Akademie Std and Lyon Text, they may be self-hosted ahead of these stacks
(`DATA-011`). Text uses `font-size` ≥ 1rem, `line-height: 1.5` (1.55 inside H5P), `text-align: left`, and `max-width: 70ch`
for paragraphs. `text-transform: uppercase` and `text-align: justify` are forbidden by a Stylelint
rule. Underline is used only for links. All sizes are in `rem` or `em`. Layout survives 200 % text
resize (1.4.4) and the text-spacing overrides of 1.4.12.
- **Verify:** Stylelint rules; ESLint refuses the classes `uppercase` and `text-justify` in application code, and a
  unit test holds the body and H5P line-height tokens to 1.5 or more (D-212); a Playwright test applies the 1.4.12
  bookmarklet styles and checks for clipped text.
- **Amended (D-183, 2026-12-01):** the large page headings (`h1`) use Georgia through the token `font.display`, as
  the owner's mock-ups do; every other heading, control and caption keeps Arial. A deviation from D-018 until HVL's
  profile office and ALU agree (Q35); going back is that one token.

#### UD-003 · MUST · S4 · Feedback never relies on colour alone (WCAG 1.4.1)
Every correct or incorrect state shows an icon **and** a text prefix as well as colour:
**✓ Riktig:** / **✗ Feil:** (`nn`, `nb`), **✓ Correct:** / **✗ Incorrect:** (`en`). Prefixes are i18n
keys (`feedback.correctPrefix`, `feedback.incorrectPrefix`). In H5P iframes, the theme adds them with
CSS `::before` content **and** the xAPI bridge script adds a visually hidden text node, so screen
readers announce them consistently. Icons are `aria-hidden="true"`.
- **Acceptance:** Shown for MultiChoice, QuestionSet, Blanks, DragText and the answer states inside
  containers. Checked in greyscale screenshots.
- **Verify:** Playwright tests per content type, asserting the text prefix in the accessibility tree.
- **Amended (D-072, 2026-10-24):** the greyscale check is a manual step (`docs/accessibility/manual-test-protocol.md`
  §7); no automated test renders greyscale screenshots. The browser tests assert the drawn and the announced prefix.
- **Amended (D-102, 2026-10-30):** the visually hidden text node comes from the theme's `feedbackPrefixes.js` (D-072
  amendment (a)), never from the xAPI bridge. The bridge runs only in the top player document, for learners, and adds
  no text and no status to the page (`LTI-010` as amended); a second prefix from it would be announced twice.
- **Amended (D-200, 2026-12-03):** the list «Ting å sjå på att» under a finished activity (`PROD-019`) comes from
  theme scripts of its own, not the bridge. It marks the tasks to look at again with an icon and its heading's words, names
  each task in text, and uses no colour to say right or wrong.
- **Amended (D-239):** after «Sjekk» the score and the written feedback are also put in the live region a screen reader
  reads aloud. axe looks at a page at rest and cannot tell that an announcement never came, so a browser test records
  what the region holds for MultiChoice and Blanks. Test: `apps/server/test/h5p/spokenFeedback.browser.int.test.ts`.

#### UD-004 · MUST · S4 · Visible, unobscured focus (2.4.7, 2.4.11, 1.4.11)
`:focus-visible { outline: 3px solid var(--hvl-focus-outer); outline-offset: 2px; box-shadow: 0 0 0 2px var(--hvl-focus-inner); }`.
This is applied in the web app and inside H5P iframes. Sticky headers set `scroll-padding-top` so a
focused element is never hidden behind them.
- **Verify:** Playwright test tabs through each route and asserts that the focused element is in
  the viewport and not covered (by `elementFromPoint`). A unit test holds the web app's `:focus-visible` rule to
  both tones of the ring, and the H5P theme has its own (D-212).

#### UD-005 · MUST · S4 · Target size ≥ 24 × 24 CSS px (2.5.8) and no drag-only actions (2.5.7)
Every pointer target in the web app meets 2.5.8. Every drag interaction has a single-pointer
alternative. In H5P, DragText's keyboard and click mode counts as that alternative. DragQuestion is
excluded for this reason (`H5P-002`).
- **Verify:** Playwright measurement script over interactive elements.
- **Amended (D-199, 2026-12-03):** an activity card on the start page is one target: its title link's pointer area
  is stretched over the card, so a press anywhere on it opens the activity. It stays one link named by the title, and
  the card holds no other control. A card or a phase tile raised under the pointer leaves a 2 px strip of its place
  below it; its link reaches over that strip, so a press there opens its page too.

#### UD-006 · MUST · S4 · Fully keyboard operable
There is a skip link to `<main>`. Focus order is logical. There are no keyboard traps, including
modal dialogs, which return focus on close. All custom widgets follow the WAI-ARIA Authoring
Practices patterns.
- **Verify:** Keyboard-only Playwright scripts for J1–J4; manual check (`UD-031`).

#### UD-007 · MUST · S4 · Honest links
External links get a visible icon plus visually hidden text "(opnar ekstern nettstad)" or the
nb/en equivalent. File links show type and size ("PDF, 1.2 MB"). Link text never reads "klikk her"
or "click here".
- **Verify:** Component tests of `<ExternalLink>` and `<FileLink>`; validator rule `V-LINK-TEXT`.

#### UD-008 · MUST · S4 · Reflow, zoom and orientation
No horizontal scroll at 320 CSS px width (1.4.10), except for content that needs two dimensions,
such as images with hotspots, which may pan. Works in both orientations.
- **Verify:** Playwright at 320 × 640 for every route and content type.

#### UD-009 · MUST · S4 · Motion and media
Respect `prefers-reduced-motion`. No autoplay with sound. Nothing flashes more than 3 times per second.
- **Verify:** CSS review; Playwright with reduced motion emulated.
- **Amended (D-199, 2026-12-03):** the web app's small movements are opted into: a card or phase tile rises 2 px
  under the pointer and a pressed button moves down 1 px only under `prefers-reduced-motion: no-preference`. What
  moves nothing (a deeper shadow, a grey button's edge in the dark buttons' colour) shows everywhere. A card or tile
  follows the pointer on its list item, which does not move, so a pointer at its lower edge does not make it jump.
  Only `translate` is animated, never the focus ring. `apps/server/a11y/pointerTouches.a11y.test.ts` checks both
  settings, with a control run that must see the movement, and a focus ring drawn from the keyboard with nothing
  animated.

#### UD-010 · MUST · S4 · Language of page and parts
`<html lang>` follows the UI locale (`nn`, `nb`, `en`). Each H5P content item carries its own
`metadata.defaultLanguage`, and the player sets `lang` on the content container.
- **Verify:** Playwright assertions.
- **Amended (D-200, 2026-12-03):** the list «Ting å sjå på att» under an activity (`PROD-019`) is in the interface
  language; each task it quotes carries the content's language, as the content container does.
- **Amended (D-243):** the same holds for the line under a video that a Kolonne waits for (`PROD-020`): the sentence is
  in the interface language, and the names of the button and the star it quotes carry the content's language, or English
  where the activity holds no text and H5P's own default is shown.

#### UD-011 · MUST · S4 · HVL theme inside H5P iframes
`packages/hvl-h5p-theme/src/hvl-h5p-theme.css` is layered **on top of** H5P Core 1.28's Daylight
theme. It overrides Daylight's custom properties where possible and selectors only where necessary.
Every `!important` has a `/* WHY: … */` comment naming the H5P selector it beats. The theme covers:
tokens, typography (`UD-002`), feedback states (`UD-003`), focus (`UD-004`) and target size (`UD-005`).
- **Verify:** Playwright and axe inside the iframe for one seed activity of each of the ten types (`UD-030`).

#### UD-012 · SHOULD · S4 · Windows high-contrast and forced colours
Under `@media (forced-colors: active)`, focus rings and feedback borders use system colours
(`Highlight`, `CanvasText`), and no information is lost.
- **Verify:** Playwright with forced colours emulated.

#### UD-013 · MUST · S4 · Consistent help and accessible errors (3.2.6, 3.3.1, 3.3.3, 3.3.7)
A **Hjelp** link appears in the same place on every page. Form errors are listed in a summary at
the top and linked to their fields with `aria-describedby`. Data the user has already entered is not
asked for again (3.3.7). Login uses Feide or Canvas only, with no cognitive tests (3.3.8).
- **Verify:** Component tests; axe.
- **Amended (D-156, 2026-11-28):** the footer of every page of the web app also has «Har du problem med HVL
  Interaktiv?», in the same place everywhere, when a support address is set (`PROD-015`).
- **Amended (D-158, 2026-11-29):** inside H5P's editor, each message H5P writes about a field (its `.h5p-errors`
  box, `.libwrap.errors`, InteractiveVideo's time conflict) shows «✗ Feil:» (`nn`, `nb`) or «✗ Error:» (`en`) in
  front, never colour alone. A screen reader reads «Feil:» without the icon. The box carries the interface language,
  and a status region of the theme says each new message once, not again when H5P checks the field again. The link
  from an error to its field with `aria-describedby` applies to our own forms, not to H5P's editor. Verify: the
  theme's CSS and script tests, and a browser test in the real editor.
- **Amended (D-165, 2026-11-30):** inside H5P's editor too, a field's control points at its message with
  `aria-describedby` while the message shows, after H5P's link to the field's description, and is marked
  `aria-invalid="true"`; both go when the message goes. A message whose box is not a child of a field (a list's,
  the content-type picker's, InteractiveVideo's time conflict) keeps D-158's status region only. Verify: the theme's script tests, and a browser
  test in the real editor that reads Chromium's accessibility tree.

---

## 4. Requirements — pre-publish validator

#### UD-020 · MUST · S4 · Validator engine
`apps/server/src/validation/validateContent.ts` exports a **pure function**:

```ts
/**
 * Inspects authored H5P parameters for universal design and pedagogical problems.
 * Pure and deterministic: no I/O, so it can run on save, on publish, and in tests.
 */
function validateContent(input: {
  mainLibrary: string;            // e.g. "H5P.InteractiveVideo 1.28"
  params: unknown;                // content.json
  metadata: H5PMetadata;          // h5p.json-style metadata
  locale: 'nn' | 'nb' | 'en';
}): Finding[];

interface Finding {
  ruleId: string;                 // e.g. "V-IMG-ALT"
  severity: 'error' | 'warning' | 'hint';
  requirement: string;            // spec ID, e.g. "UD-021"
  path: string;                   // JSON path into params, for "Go to field"
  message: string;                // localised, plain language, says what to do
}
```

The walker visits nested sub-content recursively (any object with `library: "H5P.X a.b"` and
`params`). Each rule is a separate file under `validation/rules/`, ≤ 100 lines, with its own test.
Pedagogical hint rules (`PED-H*`) are specified in [04 §5](04-laeringsdesign-page.md#5-pedagogical-hint-rules)
and plug into the same engine.
- **Amended (D-127, 2026-11-21):** the validator is given only content within the limits for one activity (SEC-005,
  D-126). Parameters or metadata past a limit are answered with one error finding, `V-SIZE` (requirement
  `SEC-005`, the path of the activity as a whole), which no rule file produces, and nothing of them is read. One
  validation run parses each distinct text once.

#### UD-021 · MUST · S4 · Rule set (universal design)

| Rule ID | Checks | Severity |
|---|---|---|
| `V-IMG-ALT` | `H5P.Image` (and images inside `ImageHotspots`, `CoursePresentation`, `InteractiveBook`) have non-empty `alt`. The alt text must not look like a filename (`/\.(jpe?g\|png\|gif\|webp\|svg)$/i`, `image1`, `bilde`, `IMG_1234`), unless the image is marked decorative. | error |
| `V-IMG-ALT-LENGTH` | Alt text is longer than 250 characters. Suggest a long description in the text instead. | warning |
| `V-VID-CAPTIONS` | `H5P.InteractiveVideo` and `H5P.Video` have at least one text track (`.vtt`), **or** the source is a Panopto URL listed as captioned. | error |
| `V-VID-TRANSCRIPT` | There is no transcript or text alternative linked. | warning |
| `V-HOTSPOT-ORDER` | `ImageHotspots` hotspots are not numbered or ordered, or a hotspot has no header text. | warning |
| `V-TABLE-HEADERS` | Tables in `AdvancedText` or `Table` have no `<th>` row or column. | warning |
| `V-HEADING-ORDER` | Rich text headings skip levels (e.g. h2 → h4). | warning |
| `V-LINK-TEXT` | Link text is "klikk her", "her", "click here", "les meir" or a bare URL. | warning |
| `V-LANG` | `metadata.defaultLanguage` is missing. | warning |
| `V-COLOUR-WORDS` | The text refers to colour alone ("the red option", "det grøne feltet"). | hint |
| `V-BRANCH-COLOUR` | A BranchingScenario choice relies on colour coding without text. | warning |

- **Acceptance:** Each rule has positive and negative fixtures under `apps/server/test/fixtures/content/`.
- **Verify:** Unit tests `[UD-021][V-IMG-ALT] …` etc.
- **Note (D-196, 2026-12-03):** the validator also runs the error rule `V-VID-SOURCE` (a video whose address the page
  will not play). It is not a universal-design rule and stands under `DATA-011` (spec 05), with fixtures in the
  same folder.

#### UD-022 · MUST · S4 · Acknowledgements are recorded
When an author publishes despite an *error* (`PROD-003`), a `ValidationAcknowledgement`
`(contentId, ruleId, path, reason, userId, at)` is stored. Acknowledgements are listed in insight and
in the portfolio export.
- **Verify:** Integration test.
- **Amended (D-142, 2026-11-25):** a reason is typed text (no control character other than a tab or a line break,
  no U+2028 or U+2029, no bidirectional control), and its rule ID and path are one line each; the dialog takes
  these out of a pasted reason before it checks and sends it.

---

## 5. Requirements — verification

#### UD-030 · MUST · S4 · Automated accessibility tests
`@axe-core/playwright` runs with the tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa` on every
web route and inside the iframe of one seed activity per content type, in both light theme and
forced-colours mode. CI fails on any violation with impact `serious` or `critical`. Lower-impact
findings are listed in the report.
- **Verify:** `npm run test:a11y`.

#### UD-031 · MUST · S4 · Manual assistive-technology protocol
Automated tools find only part of the barriers. `docs/accessibility/manual-test-protocol.md` (written
in Session 4) defines scripted tasks for J1–J4. They are run with NVDA + Firefox, JAWS + Chrome,
VoiceOver + Safari on iOS, keyboard only, and 400 % zoom. Results are recorded per release in
`docs/accessibility/results/`.
- **Verify:** Evaluator checks that a dated result file exists for the release.

---

## 6. Conformance documentation (Session 6)

#### UD-040 · MUST · S6 · WCAG conformance report
`docs/accessibility/WCAG-CONFORMANCE-REPORT.md` maps every WCAG 2.2 A/AA criterion to: *Supports /
Partially supports / Does not support / Not applicable*, the evidence (test file, manual protocol
result), and known H5P upstream limitations with links to the issues. It is the input HVL needs for
its uustatus.no statement.
- **Verify:** Evaluator review; the script `npm run a11y:report` regenerates the automated parts.
