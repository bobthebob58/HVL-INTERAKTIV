# Draft: H5P accessibility report, the editor's field messages are not linked to their fields

| | |
|---|---|
| **Recipient** | H5P Group, repository `h5p/h5p-editor-php-library` |
| **Channel** | A public GitHub issue on that repository, with H5P's Bug Report form (see the README) |
| **Status** | Ready |
| **WCAG 2.2** | 1.3.1 Info and Relationships; 3.3.1 Error Identification; 4.1.2 Name, Role, Value |
| **Our records** | D-165 (amends D-158), D-112; manual test protocol §8 |
| **Checked** | 2026-11-30 against commit ab2daa18 |

---

## Title

[Bug]: Accessibility: a field's error message in the editor is not linked to the field, and the field is not marked invalid

## Body

### Form fields

- **Environment:** Other (Lumi's Node.js H5P server, `@lumieducation/h5p-server` 10.0.4)
- **LMS:** Canvas (the same outside it)
- **Browsers:** Chrome (Chromium 159, through Playwright 1.65.1)
- **Operating system:** Linux (Debian), Ubuntu 24.04

### Versions

- `h5p-editor-php-library` at commit ab2daa18 (`scripts/h5peditor.js`, `h5peditor-text.js`, `h5peditor-html.js` and the
  other field widgets), with H5P.ImageHotspots 1.11 and H5P.MultiChoice 1.16; H5P Core 1.28.0.
- Chromium 159 (Playwright 1.65.1). Our host runs Lumi's Node.js server; the markup comes from the editor client.

### Steps to reproduce

1. Open the editor for an Image Hotspots activity, empty the title and leave the field.
2. With a screen reader, move away and come back to the title.
3. In a Multiple Choice activity, empty the question (a rich-text field), click another rich-text field, and come back
   to the question.

### Expected

When the author comes back to a wrong field, the screen reader announces it as invalid and reads its message, as
WCAG's technique ARIA21 describes: the control points at the message with `aria-describedby` and has
`aria-invalid="true"` while the message shows.

### Actual

- `wrapFieldMarkup` writes the message box (`<div class="h5p-errors">`) as the last child of the field, with no `id`.
- The control's `aria-describedby` names only the field's description, when it has one, and no widget sets
  `aria-invalid`; the message is shown in red only next to the field.
- For a rich-text field, CKEditor's editable area has neither the description nor the message.

### Suggested fix

Give each field's box an `id` (for example `getDescriptionId(id)` with an `-errors` ending), add it to the control's
`aria-describedby` while the box holds a message and set `aria-invalid="true"`, and remove both when `checkErrors`
or a widget's `validate` empties the box. For a rich-text field, set them on CKEditor's editable area through
CKEditor's view (`editor.editing.view.change(writer => writer.setAttribute(…, editor.editing.view.document.getRoot()))`):
CKEditor removes from the area every DOM attribute its view does not hold, on each focus and blur.

### Our workaround

`packages/hvl-h5p-theme/src/editorErrorLinks.js` does this from outside, with attributes only: it finds the control by
the field's `label[for]` (else its own input), uses CKEditor's editable area while CKEditor runs, and writes the links
again when H5P rebuilds a file field, starts or stops CKEditor, or CKEditor's view removes them. A list's message,
which H5P puts in the list's widget wrapper, is not linked. Our tests: `editorErrorLinks.test.ts` and
`editorErrorLinks.browser.int.test.ts`, which reads Chromium's accessibility tree in the real editor.
