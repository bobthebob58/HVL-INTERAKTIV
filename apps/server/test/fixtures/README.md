# Test fixtures (apps/server)

Files that tests read as input. Some are **faulty on purpose**. Never copy them into content, and
never serve them outside a test. doc-lint skips this folder in its source checks (DOC-006).

| Folder | What it holds | Used by |
|---|---|---|
| `h5p-libraries/` | Tiny H5P libraries with and without `language/nn.json`, used to test the nn → nb → en fallback (`H5P-008`, D-046). | `test/h5p/LanguageFallbackLibraryStorage.test.ts` |
| `content/` | One folder per validator rule (V-*, PED-H*): whole H5P activities in the real parameter shape, `positive-*.json` (the rule fires, with exactly the hits in `expected`) and `negative-*.json` (the rule stays silent); see `content/README.md` (`UD-021`, `PED-020`) | `test/validation/rules/*.test.ts`, `test/validation/contentFixtures.test.ts` |
| `studio-content/` | Content folders laid out like the repository's `content/`: one valid with a renamed phase label, and one per defect the studio content loader must refuse by file, line and key (missing language, unknown key, repeated key, wrong phase key, problems in two files); see `studio-content/README.md` (`PED-001`, D-082) | `test/learningDesign/content/*.test.ts`, `test/support/renamedPhaseLabels.ts` |
| `xapi/` | One JSON file per real content type: the xAPI statements H5P sends in our player for a scripted learner path (load, answer, check or submit; DragText and CoursePresentation also after a reload), recorded by probe P1 in Chromium, with the content ID as `{{contentId}}` and no personal data (H5P's anonymous actor); see `xapi/README.md` (`H5P-009`, `LTI-010`, `DATA-012`, D-102, D-115). The tests rewrite them only with `XAPI_FIXTURES_WRITE=1`. | written and checked by `test/h5p/xapiQuestionTypes.browser.int.test.ts` and `xapiContainerTypes.browser.int.test.ts`; read through `readXapiFixture` in `test/support/xapiFixtures.ts` by the xAPI mapper tests in `test/xapi/`; read directly from the folder by the schema test `packages/api-contract/test/xapiSchemas.test.ts` and the bridge tests in `packages/hvl-h5p-theme/test/` |

The three libraries in `h5p-libraries/` differ only in their language files:

- `H5P.LanguageFixtureNn-1.0` — `nn`, `nb` and `en`: `nn` is served as it is.
- `H5P.LanguageFixture-1.0` — `nb` and `en`, no `nn`: a request for `nn` gets the `nb` file.
- `H5P.LanguageFixtureEn-1.0` — `en` only: a request for `nn` or `nb` gets the `en` file.

Most other tests build their H5P libraries and packages at run time instead: see
`test/support/syntheticLibraries.ts` and the zip builders in `test/support/`.
