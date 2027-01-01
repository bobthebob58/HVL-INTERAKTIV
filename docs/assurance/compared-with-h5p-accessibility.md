# User interface and accessibility in HVL Interaktiv and in H5P as it comes

| | |
|---|---|
| **For** | HVL's management, ALU and HVL's accessibility contacts, who ask what the service adds to H5P for people who use a keyboard, a screen reader, zoom or a phone |
| **Compared with** | **The H5P software as it comes**: H5P Core 1.28 with its Daylight theme, its editor at the pinned commit (D-022), the ten content types at their newest installed versions, and the server library `@lumieducation/h5p-server` 11.0.40. What we say about them comes from our automated scans of their markup and the decisions that name the file |
| **Status** | Its figures were checked against the code under D-194, and a test checks that every `file:line` pointer still points at the text its sentence means (D-194). Written by the same AI that wrote the code. **No person has tested the service by hand yet**: all 56 WCAG 2.2 A and AA criteria are *Not yet determined* until HVL runs the manual protocol (`UD-031`) |
| **Keep it true** | A step that changes what a user sees or hears updates the row it touches. A row states only what a named file, decision or test shows |
| **Part of** | The assurance pack ([README.md](README.md)); the security and privacy comparison is [compared-with-h5p.md](compared-with-h5p.md), the Nynorsk one [compared-with-h5p-nynorsk.md](compared-with-h5p-nynorsk.md) |

## 1. In short

- **H5P as it comes is a player and an editor**, nothing around them. Our automated scans found serious and critical
  problems in their markup, mostly in the editor: buttons and links without a name, form fields not tied to their
  error messages, a picture without a text alternative. H5P's own colours and focus style are those of its Daylight
  theme.
- **HVL Interaktiv adds** the pages around H5P, built and tested for WCAG 2.2 AA; HVL's theme inside H5P (HVL's
  colours, a focus ring seen on every surface, feedback in words as well as colour); run-time repairs of H5P's
  markup; and a publish check that catches missing text alternatives, captions and more before students see an
  activity.
- **What is proven:** an automated suite in Chromium, which fails on any new serious or critical problem. The date,
  the number of tests and the result of its last recorded whole run are in `docs/accessibility/automated-run.json`.
  **What is not:** any test with a real screen reader, in Firefox or Safari, or by a person (D-079).

## 2. Area by area

| Area | H5P as it comes | HVL Interaktiv | Proof |
|---|---|---|---|
| **The pages around the activity** (start page, activity tabs, publish check, Innsikt, the studio, the admin page, help, privacy) | None: each integration builds its own | Built for WCAG 2.2 AA: skip link, headings and landmarks, tabs by the arrow keys, dialogs of the browser's own kind (D-173), errors listed at the top and tied to their fields, every page in three languages; when an action removes the button that was pressed, the focus is put on that row or on the table's caption (D-190); the notice that someone else has signed in is announced, also inside an open dialog (D-177, D-190) | `apps/server/a11y/axeWebRoutes.a11y.test.ts`, `keyboardJourneys.a11y.test.ts`, `dialogNative.a11y.test.ts`, `axeArchiveAdmin.a11y.test.ts`; `apps/web/test/components/SessionChangedAlert.test.tsx`; `apps/web/src/components/` |
| **Feedback on an answer** | Daylight's colours and icons, and whatever words each content type gives | Each right or wrong state also says ✓ Riktig: or ✗ Feil: (in the person's language), shown and read aloud (`UD-003`) | `packages/hvl-h5p-theme/src/feedbackPrefixes.js`, `hvl-h5p-feedback.css`; `apps/server/test/h5p/hvlFeedback.browser.int.test.ts` |
| **Focus** | Daylight's focus style | A two-tone ring, dark blue and white, visible on light and dark surfaces and never hidden under the sticky header (`UD-004`, D-007) | `apps/web/src/app/globals.css`, `packages/hvl-h5p-theme/src/hvl-h5p-theme.css`; `apps/server/a11y/keyboardFocus.a11y.test.ts` |
| **Colour and contrast** | Daylight's colours | HVL's palette, every text and control pairing tested for contrast (`UD-001`, D-017) | `packages/design-tokens/test/contrast.test.ts` |
| **Problems in H5P's markup** | Found by our scans: links without text, tabs in lists, fields without labels, drop zones without a role, a progress bar, a picture without alt text, editor buttons without a name (D-080, D-164) | Repaired at run time where an attribute is enough, without changing what H5P does; when an author removes a row of a list with the keyboard, the focus stays in the list (D-245); those that only H5P can fix are listed in a register and printed in every run | `packages/hvl-h5p-theme/src/a11yRepairs.js`, `a11yEditorRepairs.js`, `editorListRows.js`; `apps/server/test/h5p/editorListRows.browser.int.test.ts`; `apps/server/a11y/support/upstreamRegister.ts`; 18 drafts for H5P in `docs/upstream/h5p-accessibility/` |
| **The editor's error messages** | Red text in the field's box, not tied to the field, not announced (D-158, D-165) | ✗ and «Feil:» in the author's language, said once by screen readers, and the field points at its message; in a field with several inputs each input points at the message and none is called wrong alone, since H5P does not say which one is (D-191) | `packages/hvl-h5p-theme/src/editorErrors.js`, `editorErrorLinks.js`; `packages/hvl-h5p-theme/test/editorErrorLinksMulti.test.ts`; `apps/server/test/h5p/editorErrorLinks.browser.int.test.ts` |
| **Names read by screen readers** | Some buttons are read by another word than they show («Fasit» read as «Vis svar», WCAG 2.5.3) (D-169) | Each «Vis svar» button is read by the word it shows; the button that closes a message on the editor's upload tab has a name, where H5P's reads «Key not found in dictionary» (D-245) | `apps/server/test/learningDesign/content/solutionButtonNames.test.ts`; `packages/hvl-h5p-theme/src/editorTexts.js`, `apps/server/test/h5p/editorTexts.browser.int.test.ts` |
| **Before students see an activity** | Nothing checks it | The publish check finds missing text alternatives, captions and transcripts, unclear link texts, skipped heading levels, tables without headers, text that relies on colour, a missing language and more, and a video at an address the page will not play (13 rules, and 11 hints that only advise), and asks for a reason before an error is published (`UD-021`, `UD-022`) | `apps/server/src/validation/rules/`; `apps/web/src/components/PublishDialog.tsx` |
| **Zoom, phones and motion** | Depends on each content type | No sideways scrolling at 320 px; text at 200 % and with wider spacing not cut off; no animation with reduced motion; tables scroll in their own region with their first column in view (D-175); on Android Chrome, the phone's text size followed (D-174) | `apps/server/a11y/reflowAndMotion.a11y.test.ts`, `textSpacingZoom.a11y.test.ts`, `stickyTableColumn.a11y.test.ts`; `apps/server/test/web/webPageHead.int.test.ts` |
| **Target size** | Depends on each content type | Every pointer target at least 24 × 24 px or an allowed exception (`UD-005`); a button H5P shows as its icon alone beside the score on a phone is a 48 px circle (D-191) | `packages/hvl-h5p-theme/src/hvl-h5p-targets.css`; `apps/server/a11y/targetSize.a11y.test.ts` |
| **Windows contrast themes** | Not tested by us | Every scan also runs with forced colours emulated (`UD-012`) | `apps/server/a11y/` (each axe suite) |
| **Dark mode** | None: neither Core 1.28 nor the ten types has a dark rule (D-176) | The pages around H5P follow the device's dark mode, with HVL's blues and neutral greys, and the declared pairings contrast-tested; the focus ring keeps its two colours; H5P's frames and printouts stay light (D-176) | `packages/design-tokens/tokens.json` (`darkPairings`), `packages/design-tokens/test/darkTokens.test.ts`; `apps/server/a11y/darkMode.a11y.test.ts` |

## 3. What HVL Interaktiv does not do (yet)

- **No person has tested it.** No screen reader (NVDA, JAWS, VoiceOver), no Firefox or Safari, no real Windows
  contrast theme. The manual protocol and the browser matrix are written for HVL to run
  ([manual-test-protocol.md](../accessibility/manual-test-protocol.md),
  [nfr-003-matrix.md](../accessibility/nfr-003-matrix.md)).
- **Two problems in H5P's own markup remain**, which only H5P can fix: a faded «Paste» item in Branching Scenario's
  editor, and a nested control in the editor's list of content types (`upstreamRegister.ts`). The drafts for H5P are
  not yet filed.
- **What teachers make is theirs.** The publish check warns, but a teacher can publish an activity with a problem by
  giving a reason; videos without captions, pictures without good descriptions and unclear tasks are the author's to
  fix.
- **Automated checks do not see everything**: whether a text alternative is good, whether a task makes sense, how a
  screen reader announces a change. The conformance report lists what needs a person
  ([WCAG-CONFORMANCE-REPORT.md](../accessibility/WCAG-CONFORMANCE-REPORT.md)).

## 4. Not compared

H5P.com and H5P as a plug-in in Moodle or WordPress: we have not inspected them (as in
[compared-with-h5p.md](compared-with-h5p.md) §4). Their own accessibility statements answer for them.
