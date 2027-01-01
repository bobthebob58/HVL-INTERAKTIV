# Draft: comment on H5P's own repair, removing a list item takes the rows below it off the page

| | |
|---|---|
| **Recipient** | H5P Group, repository `h5p/h5p-editor-php-library` |
| **Channel** | A public comment on [H5P's own repair of the fault](https://github.com/h5p/h5p-editor-php-library/pull/404); no new issue |
| **Status** | Needs the owner's check: whether to comment at all, and whether the pull request is still open |
| **Our records** | D-234 |
| **Checked** | The pinned editor (commit ab2daa18) read and run; `master` (ae7fdd2) read: the same listener, without the repair; the pull request's commit 73df7d1d8f56513d3056ed4f840575cc1c57a322 read, not run. Whether the pull request is open or closed was not read |

---

## Comment

This fault also loses content, not only rows on the page. With `h5p-editor-php-library` at ab2daa18, H5P Core 1.28.0
and H5P.MultiChoice 1.16, in Chromium 159:

1. Open a question with four answers A, B, C and D, and remove B. The rows of C and D leave the page too, although both
   are still in the parameters.
2. Add an answer, and remove it again.
3. Save. The stored answers are A, D and the empty new one: C was deleted, although the author never saw it go.

The same happens in every list drawn by `H5PEditor.ListEditor` (we saw it in H5P.Column's content and
H5P.Blanks' text blocks). `scripts/h5peditor-list-editor.js` registers one `removedItem` listener for each row, and each
compares `event.data` with its own `$item.index()`. When the right row is gone, the next row has that index as its
listener runs. One listener for the whole list, as in this pull request, removes the cause.

A note on what depends on it: in H5PEditor.BranchingQuestion, the choice of next step is tied to an alternative's place
and is drawn again only on `addedItem`. Once the rows below a removed one stay on the page, a choice made there is stored
on another alternative, unless the choices are drawn again on `removedItem` and `movedItem` as well.

## Our workaround

`packages/hvl-h5p-theme/src/editorListRows.js` lets an empty, hidden row hold the removed row's place while the rows are
told. That part is removed when the pinned editor holds a repair. The same script gives the focus to the list after a row
is removed with the keyboard (D-245), which the repair does not do. `apps/server/test/h5p/editorListRows.browser.int.test.ts` makes
the clicks above in the real editor.
