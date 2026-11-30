# Draft: H5P accessibility report, the list editor's collapse button

| | |
|---|---|
| **Recipient** | H5P Group, repository `h5p/h5p-editor-php-library` |
| **Channel** | A public GitHub issue on that repository, with H5P's Bug Report form (see the README) |
| **Status** | Ready |
| **WCAG 2.2** | 4.1.2 Name, Role, Value |
| **Our records** | D-164 (repair (n) of D-080), D-159, D-112; manual test protocol §8 |
| **Checked** | 2026-11-30 against commit ab2daa18 |

---

## Title

[Bug]: Accessibility: the list editor's "Collapse all content" button has no accessible name when its label is hidden for lack of room

## Body

### Form fields

- **Environment:** Other (Lumi's Node.js H5P server, `@lumieducation/h5p-server` 10.0.4)
- **LMS:** Canvas (the same outside it)
- **Browsers:** Chrome (Chromium 159, through Playwright 1.65.1)
- **Operating system:** Linux (Debian), Ubuntu 24.04

### Versions

- `h5p-editor-php-library` at commit ab2daa18 (`scripts/h5peditor-list-editor.js`), with H5P.Column 1.18; H5P Core
  1.28.0.
- Chromium 159 (Playwright 1.65.1), axe-core 4.14.1. Our host runs Lumi's Node.js server; the markup comes from the
  editor client.

### Steps to reproduce

1. Open the editor for a Column at 390 px width (a phone), or at full width on a slow machine.
2. Find the button beside the list's own button that collapses or expands every item ("Collapse all content").
3. Run axe on the editor document, or move to the button with a screen reader.

### Expected

The button is announced by its action, "Collapse all content" or "Expand all content", whether its label shows or
not.

### Actual

- `handleResize` compares the room beside the list's button with `fixedMainButtonWidth`, and
  `toggleCollapseButtonMainLabel` adds the class `no-label`, which hides the `.label` element with `display: none`.
- The button has no `aria-label` and no other text, so it has no accessible name (axe `button-name`, critical).
- At 390 px this happens every time. At full width it happens when a resize comes before `document.fonts.ready` has
  set `fixedMainButtonWidth`: the comparison with `undefined` is false (our reading of the code; seen on a slowed
  machine).

### Suggested fix

Name the button by its label while the label is hidden: `aria-labelledby` pointing at the `.label` element (a hidden
element referenced this way still gives its text), or an `aria-label` that `setButtonsCollapsed` updates with the
text it writes. Setting `fixedMainButtonWidth` before the first resize would also stop the label hiding at full width.

### Our workaround

`packages/hvl-h5p-theme/src/a11yEditorRepairs.js` gives the button `aria-labelledby` pointing at its own `.label`
element, and leaves a button that has its own `aria-label` alone. Our tests: `a11yEditorRepairs.test.ts` and
`collapseButtonName.browser.int.test.ts`, which opens the real Column editor at 390 px and reads Chromium's
accessibility tree.

The button's text comes from the `core` keys `collapseAllContent` and `expandAllContent`, which `language/nb.js` and
`language/nn.js` leave in English.
