# Draft: H5P issue, a Summary opened again counts only the points of its first group of statements

| | |
|---|---|
| **Recipient** | H5P Group, repository `h5p/h5p-summary` |
| **Channel** | A public GitHub issue on that repository, with H5P's Bug Report form (see the README) |
| **Status** | Ready. Nothing has been sent to H5P |
| **Our records** | D-240 (what our player page does about it) |
| **Checked** | Summary 1.10.22 (commit 1f2d338f) read and played in Chromium; the default branch (commit 7e98e5a3) read, same two calls |

---

## Title

[Bug]: Summary: after a reload `getScore()` counts only the first group of statements, because `storeUserResponse` gets the place in the group instead of the statement's number

## Body

### Form fields

- **Environment:** Other (Lumi's Node.js H5P server, `@lumieducation/h5p-server` 11.0.40)
- **LMS:** Canvas (the same outside it)
- **Browsers:** Chrome (Chromium 161, through Playwright 1.66.1)
- **Operating system:** Linux, Ubuntu 24.04

### Versions

- H5P.Summary 1.10.22 (commit 1f2d338f), inside H5P.Column 1.22, H5P.InteractiveBook 1.15,
  H5P.CoursePresentation 1.28 and H5P.InteractiveVideo 1.28; H5P Core 1.28.0, saving the learner's state every
  5 seconds.

### Steps to reproduce

1. Create a Course Presentation with a Summary on the first slide and a Multiple Choice on the second. Give the
   Summary three groups of three statements.
2. Choose the right statement in each group. In the second group, choose a wrong one first.
3. Wait until the state is saved, and reload the page.
4. Answer the Multiple Choice right and go to the summary slide.

### Expected

The presentation sends `completed` with 3 of 4 points: 2 of 3 from the Summary and 1 of 1 from the Multiple Choice.

### Actual

It sends 2 of 4 points. The Summary counts its first group only. A book counts the same way, and so does the score of
a Summary that is finished after the reload, wherever it stands.

### Cause

`js/summary.js` numbers the statements on through all groups. `dataBitMap[panelIndex][id]` gives the place of
statement `id` in its group, and `storeUserResponse(panelIndex, id)` looks that place up. `selectedAlt` passes the
statement's number. `createQuestion`, which restores the saved answers, passes the place instead (lines 184 and 196):

```js
this.storeUserResponse(panelIndex, summaryIndex);
// …
this.storeUserResponse(panelIndex, 0);
```

The number and the place are the same in the first group only. For a later group, the lookup finds nothing or another
statement, so `correctOnFirstTry` is false for a right answer, or true for a wrong one.

### Suggested fix

Pass the statement's number, as `selectedAlt` does: `id` in the first call (before `id++`), and the number of the
group's first statement in the second.

### Our workaround

A script on our player page (`packages/hvl-h5p-theme/src/summaryRestore.js`) records the place that `createQuestion`
passes. Our test: `apps/server/test/h5p/summaryRestore.browser.int.test.ts`.
