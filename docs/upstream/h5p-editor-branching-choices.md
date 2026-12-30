# Draft: H5P issue, a branching question stores the next step on another alternative after one is moved

| | |
|---|---|
| **Recipient** | H5P Group, repository `h5p/h5p-editor-branching-question` (the drawing itself is in `h5p/h5p-editor-branching-scenario`) |
| **Channel** | A public GitHub issue on that repository, with H5P's Bug Report form (see the README) |
| **Status** | Ready |
| **Our records** | D-234, D-236 |
| **Checked** | H5PEditor.BranchingQuestion 1.0.5 and H5PEditor.BranchingScenario 1.5.13 (pinned) read and run. The default branches read, not run: BranchingQuestion cded891 (also 1.0.5, the same `index.js`) and BranchingScenario d32757d (1.6.0, the same `EditorOverlay.js`). The two related faults below (`handleCancel` and `handleDelete`, and the lost picture) were read and run in BranchingScenario 1.5.13 only |

---

## Title

[Bug]: Branching Question editor: after an alternative is moved, the choice of next step is stored on another alternative

## Body

### Form fields

- **Environment:** Other (Lumi's Node.js H5P server, `@lumieducation/h5p-server` 11.0.40)
- **LMS:** Other (the fault is in the editor, outside any LMS)
- **Browsers:** Chrome (Chromium 159, through Playwright 1.65.2)
- **Operating system:** Linux, Ubuntu 24.04

### Versions

- H5PEditor.BranchingQuestion 1.0.5 and H5PEditor.BranchingScenario 1.5.13, in H5P.BranchingScenario 1.10.
- H5P Core 1.28.0; `h5p-editor-php-library` at ab2daa18.

### Steps to reproduce

1. In a Branching Scenario, open a branching question with the alternatives A, B, C and D, none with a next step.
2. Press "Order item down" on A, so that the order is B, A, C, D.
3. In A, open "Advanced branching options", choose "Jump to another branch" and a piece of content.
4. Press "Done" and save.

A second case, in the same question: remove every alternative, the last one first each time (which keeps the other rows on
the page, see below), add one, and choose a next step for it.

### Expected

The next step is stored on A. In the second case it is stored on the new alternative.

### Actual

- The next step is stored on B, and A has none. No message is shown.
- In the second case nothing is stored, and the browser's console shows
  `Cannot read properties of undefined (reading 'nextContentId')`.
- When an alternative is removed, the list also takes the rows below it off the page. A branch of
  `h5p-editor-php-library` repairs that (https://github.com/h5p/h5p-editor-php-library/pull/404). We repaired it in our
  own way, and then a next step chosen for a row below the removed one was stored on the row after it.

### Cause

`addBranchingOptionsToEditor` in `src/scripts/components/EditorOverlay.js` ties each picker to the row number and the
array it had when it was drawn:

```js
const branchingUpdated = (value) => {
  this.props.onNextContentChange(alternatives[listIndex], parseInt(value), render);
};
```

Of the changes to the list, only an addition makes `setAlternatives` in H5PEditor.BranchingQuestion's `index.js` draw the
pickers again. (They are also drawn when the question is opened, and when the number of pieces in the scenario changes.)

```js
list.on('addedItem', function () {
  this.replaceContentIdWithSelector(addHtmlCallback);
  this.addFeedbackGroupDescription();
}.bind(this));
```

The second case has another cause in the same place: `H5PEditor.List` drops its parameter array when the last item is
removed and makes a new one for the next item, while `alternatives` in `EditorOverlay.js` is still the old array.

### Suggested fix

Draw the pickers again on `removedItem` and `movedItem` too, after the row has moved or left the page, and read the
alternatives from the question's current parameters when a picker changes, not from the array it was drawn with.
`setAlternatives` also adds a new `addedItem` listener each time the question is opened; one listener that uses the latest
callback is enough.

### A related fault: a cancelled removal is carried out later

1. The alternative B is the only one that leads to a certain piece of content, and that piece comes after the question.
   Press "Remove item" on B, and "Cancel" in the dialog "Delete alternative".
2. In B, under "Advanced branching options", choose another piece as the next step. The dialog "Delete content" asks
   about deleting the first piece. Press "Delete".

Expected: the first piece is deleted, and B leads to the new one. Actual: the alternative B is deleted as well.

Cause: when an alternative that leads to content is removed, `EditorOverlay.js` puts the removal in the place of the
function that draws the picker, `this.renderBranchingOptions[index] = confirm`. `handleCancel` does not put the drawing
function back, and `handleDelete` calls whatever is there. Suggested fix: keep the pending removal in a variable of its
own, and forget it on cancel.

### A second related fault: the feedback's picture is removed before the author has answered

1. The alternative B is the only one that leads to a certain piece of content, and that piece comes after the question.
   B has feedback with a title, a text and a picture.
2. In B, under "Advanced branching options", choose " - " under "Special action if selected". The dialog "Delete
   content" asks about deleting the piece. Press "Cancel", then "Done", and save.

Expected: nothing has changed. Actual: B still leads to the piece, and the title and the text are still there, but the
picture is gone, from the form and from the saved content. No message is shown.

Cause: `handleMainOptionChange` in the component that draws the picker calls `onChangeContent(-1)`, which only opens the
dialog, and then, without waiting for the answer, `feedbackGroup.children[2].removeImage()`.

The same lines mean to empty the title and the text (`children[0]` and `children[1]`, `$input.val("").change()`), but
have no effect on them: both fields use the `html` widget, whose `$input` is a `div`. So when the author presses
"Delete" instead, only the picture goes. The title, the text and the score stay in the saved content, and a learner who
chooses B gets an end screen with them. Suggested fix: change the feedback only after the author has confirmed, and
decide there whether the title and the text should go too; `forceValue('')` empties an `html` field.

### Our workaround

`packages/hvl-h5p-theme/src/editorBranchingChoices.js` calls `replaceContentIdWithSelector` with the latest callback after
`removeItem` and `moveItem`, and keeps the arrays the pickers read equal to the stored one. For the cancelled removal, it
wraps `setConfirmHandler` of the list of alternatives: when `handleDelete` hands the pending removal a next step (a number
from -1 up) and not -2, the script draws the pickers instead of removing the alternative, which also puts the drawing
functions back. A removal the author confirms is handed -2 and runs unchanged. We have no workaround for the lost
picture. `apps/server/test/h5p/editorBranchingChoices.browser.int.test.ts` and
`apps/server/test/h5p/editorCancelledRemoval.browser.int.test.ts` make the clicks above in the real editor, except those
of the lost picture.
