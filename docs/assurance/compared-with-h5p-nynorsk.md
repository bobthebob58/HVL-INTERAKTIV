# Nynorsk in HVL Interaktiv and in H5P as it comes

| | |
|---|---|
| **For** | HVL's management, ALU, HVL's language advisers, and teachers who ask whether the service works in Nynorsk |
| **Compared with** | **The H5P software as it comes**: H5P Core 1.28, its editor at the pinned commit (D-022), the ten content types at their newest installed versions, and the server library `@lumieducation/h5p-server` 11.0.40 with its own Nynorsk files. The numbers about the editor and the content types were counted from the installed files on 2026-11-30 and are recorded in the decision they name; those about the server library were counted from the files of 11.0.40 |
| **Status** | Written by the same AI that wrote the code, from the code and the decisions |
| **Keep it true** | A step that changes what a Nynorsk author or learner sees updates the row it touches. A row states only what a named file, decision or test shows |
| **Part of** | The assurance pack ([README.md](README.md)); the security and privacy comparison is [compared-with-h5p.md](compared-with-h5p.md), the accessibility one [compared-with-h5p-accessibility.md](compared-with-h5p-accessibility.md) |

## 1. In short

- **H5P as it comes** lets an author choose Nynorsk, but much of what a Nynorsk author or learner then sees is English
  or Bokmål: the editor's own words, the content types' fields, the licence names in the server library's forms, the
  type names, some buttons and messages a learner meets, and a few words written in the program code.
- **HVL Interaktiv** is Nynorsk unless the person chose Bokmål or English. Its own pages exist in all three languages,
  and HVL's Nynorsk texts lie over H5P's wherever H5P is English or Bokmål.
- **All of HVL's H5P texts are drafts** until HVL's language advisers and ALU have read them (open questions Q2 and
  Q17). They are checked by machine, not yet by a language adviser.

## 2. Area by area

| Area | H5P as it comes, in Nynorsk | HVL Interaktiv | Proof |
|---|---|---|---|
| **Default language** | No pages of its own around the player and the editor; each integration chooses | Nynorsk, unless the person chose Bokmål or English (`PROD-012`) | `apps/web/src/i18n/requestLocale.ts`; `apps/web/test/i18n/translate.test.ts` (`[UD-010]`), `apps/server/test/web/webRoutes.int.test.ts` (`[PROD-012]`) |
| **The pages around H5P** (start page, activity tabs, publish check, Innsikt, the læringsdesign studio, mappe, help, privacy) | None | 747 texts, the same set in Nynorsk, Bokmål and English; the studio's guide, patterns and mappe template in all three | `apps/web/src/i18n/locales/`; `tools/doc-lint/checks/localeParity.mjs` (`DOC-009`); `content/`, `npm run content:check` |
| **The editor's own words** (buttons, dialogs, messages) | Of 255 texts in the editor's `nn.js`, 155 are English («Use», «Add title») and about 59 Bokmål («Fjern bilde») (D-166) | 206 in Nynorsk from HVL's file; the 46 the editor already has in Nynorsk are kept | D-166; `content/h5p-tekstar/editor-texts.nn.yaml`; `apps/server/test/h5p/editorTexts.browser.int.test.ts` |
| **The content types' fields** (field names, help texts, item names, placeholders, choices) | 1,277 texts of the ten types and their 41 pieces English or Bokmål, and 220 words of the editor widgets (D-168) | In Nynorsk from HVL's file, which now holds 1,807 entries for the ten types and their pieces | D-168; `content/h5p-tekstar/library-texts.nn.yaml`; `apps/server/test/learningDesign/content/h5pTextsCoverage.test.ts`, `apps/server/test/h5p/editorFieldTexts.browser.int.test.ts` |
| **The server library's forms and words** (licence and metadata forms, core words, type names) | Its own Nynorsk files cover all 169 core words and the forms. What is English there is mostly the names of the licences («Attribution», «4.0 International»): 16 of the 32 texts of the licence form and 13 of the 45 of the metadata form have a Nynorsk wording in HVL's file only. The type list shows English names («Multiple Choice»), because the library translates only what the Hub lists (D-168) | 291 texts in Nynorsk, licence names and type names included, laid over the library's own, so that the same thing has the same word in every form | D-168; `content/h5p-tekstar/h5p-server-texts.nn.yaml`; `apps/server/test/h5p/hvlServerTextResources.test.ts`, `contentTypeTitles.test.ts` |
| **What a learner sees** (buttons, messages, names read by screen readers) | 228 default texts with no checked Nynorsk; most right, some English or Bokmål («Retry the task …», «Previous», «Bekreft») (D-169) | 234 checked entries; 65 change what a learner sees, and each «Vis svar» button is read out by the word it shows | D-169; `apps/server/test/learningDesign/content/solutionButtonNames.test.ts` |
| **Words in H5P's program code** | Seven texts English in every language: the type list's search field, «Additional information», three help texts of the text editors, and «Data Reset» and «OK» when an activity has changed (D-171) | All seven in Nynorsk, put in through H5P's own widget and dialog | D-171; `apps/server/test/h5p/editorFieldTexts.browser.int.test.ts`, `apps/server/test/learningDesign/safeEditing/learnerStateAfterEdit.browser.int.test.ts` |
| **The language a screen reader uses** | H5P marks an activity's language from its language field; nothing asks the author to fill it in | The publish check warns when an activity states no language (`V-LANG`); our pages mark a part in another language | `apps/server/src/validation/rules/languageRule.ts`; `apps/server/a11y/language.a11y.test.ts` (`UD-010`) |
| **Keeping the texts right** | — | Each text is checked when the server starts and in CI: its English must match the library's, it keeps the library's placeholders and holds no markup; a library update that changes the English is noticed | `npm run content:check`; `apps/server/src/learningDesign/content/h5pTextsYaml.ts`, `textPlaceholders.ts` |

## 3. What HVL Interaktiv does not do (yet)

- **No language adviser has read the texts.** They are drafts (Q2, Q17); the machine checks catch broken texts, not
  bad Nynorsk.
- **Activities saved before a text changed keep their old text.** H5P stores the texts with each activity; the author
  changes the field to get the new one (D-111).
- **Three learner texts stay English**, because the content types write them in their program code: H5P.Video's
  «Video source is missing.», ImageHotspots' «Missing required background image» and one sentence of InteractiveVideo
  (`apps/server/a11y/support/upstreamRegister.ts`, `UPSTREAM_ENGLISH_TEXTS`).
- **A few editor texts have no place in a language file** (two texts whose English holds markup, two «important» boxes, some dropdown
  choices, one MemoryGame field), and **older installed versions** of a type, which only old imported
  activities use, are not covered (D-168, D-169).
- **What teachers write is their own.** The service cannot make a teacher's activity Nynorsk. The studio's patterns
  hold their texts in Nynorsk, Bokmål and English (`content/laeringsdesign/patterns/`).

## 4. Not compared

H5P.com and H5P as a plug-in in Moodle or WordPress: we have not inspected them (as in
[compared-with-h5p.md](compared-with-h5p.md) §4). A hosted service may have its own Nynorsk.
