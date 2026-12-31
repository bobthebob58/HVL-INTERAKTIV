# Draft: H5P issue, a Column counts a report about one question as the whole task, and forgets its results after a reload

| | |
|---|---|
| **Recipient** | H5P Group, repository `h5p/h5p-column` |
| **Channel** | A public GitHub issue on that repository, with H5P's Bug Report form (see the README) |
| **Status** | Ready. Nothing has been sent to H5P |
| **Our records** | D-240 (what our player page does about it), D-115 (which activities send a score) |
| **Checked** | Column 1.22.0 (commit 9f559cfc, also the head of the default branch) read and played in Chromium; Column 1.18.8 (commit c8586b59) played after a reload; SingleChoiceSet 1.11.89 and Summary 1.10.22 read |

---

## Title

[Bug]: Column: a Single Choice Set or a Summary counts as finished at its first question, and after a reload `completed` waits for every task again

## Body

### Form fields

- **Environment:** Other (Lumi's Node.js H5P server, `@lumieducation/h5p-server` 11.0.40)
- **LMS:** Canvas (the same outside it)
- **Browsers:** Chrome (Chromium 161, through Playwright 1.66.1)
- **Operating system:** Linux, Ubuntu 24.04

### Versions

- H5P.Column 1.22.0 (commit 9f559cfc), with H5P.MultiChoice 1.16, H5P.SingleChoiceSet 1.11.89 (commit d570a968) and
  H5P.Summary 1.10.22 (commit 1f2d338f); H5P Core 1.28.0, saving the learner's state every 5 seconds.

### Steps to reproduce

Listen for xAPI statements in both cases:
`H5P.externalDispatcher.on('xAPI', (event) => console.log(event.data.statement))`.

**A report about a part counts as the whole task**

1. Create a Column with a Multiple Choice and, below it, a Summary with two groups of statements.
2. Answer the Multiple Choice right. In the Summary, choose the right statement in the first group, and a wrong one
   first in the second group.

**The results are gone after a reload**

1. Create a Column with two Multiple Choice tasks.
2. Answer the first and press "Check". Wait until the state is saved, and reload the page.
3. Answer the second and press "Check".

### Expected

- In the first case, one `completed` from the Column when the Summary is finished, with 2 of 3 points.
- In the second case, a `completed` with the points of both tasks: the page shows the first answer as given.

### Actual

- In the first case, three `completed` statements: 2 of 2 after the Summary's first group, 1 of 2 after its second,
  and 2 of 3 at the end. A learning platform that keeps the best score keeps 100 %.
- A Single Choice Set last in the Column does the same. Without automatic continue ("autoContinue") its last
  question can be reported after its total.
- In the second case, no `completed`. It comes only if the learner presses "Check" on the first task once more. A
  finished Summary, or a Single Choice Set with every answer right, has no button left to press; a set with a mistake
  must be taken again with "Retry".

### Cause

Both are in `scripts/h5p-column.js`, in `trackScoring`:

```js
if (event.getScore() === null) {
  return; // Skip, not relevant
}
if (tasksResultEvent[taskIndex] === undefined) {
  // Update number of completed tasks
  numTasksCompleted++;
}
```

- Single Choice Set and Summary trigger a scored `answered` on themselves for each question, with the question's own
  `subContentId` in the statement (`scripts/single-choice-set.js`, line 326; `js/summary.js`, line 805). The Column
  takes each of them for the result of the task.
- `tasksResultEvent` and `numTasksCompleted` are not in `getCurrentState`, so they start empty after a reload.

### Suggested fix

- Give `trackScoring` the task as well: `var trackScoring = function (taskIndex, task) {`, called with
  `task.on('xAPI', trackScoring(numTasks, task));`. After the check for `event.getScore() === null`, skip an event whose
  statement names another `subContentId` than the task's own:

  ```js
  const about = event.getVerifiedStatementValue([
    'object', 'definition', 'extensions', 'http://h5p.org/x-api/h5p-subContentId'
  ]);
  if (task.subContentId && about !== task.subContentId) {
    return; // About a part of the task
  }
  ```

- Save the score and the maximum score of each finished task in the Column's state, and count them again when the
  learner next finishes a task.

### Our workaround

A script on our player page (`packages/hvl-h5p-theme/src/columnResults.js`). It keeps the reports about parts from the
Column, saves each task's last result with the Column's state, and hands the saved results to the Column at the first
new result after a reload. Our tests: `apps/server/test/h5p/columnResults.browser.int.test.ts` and
`apps/server/test/h5p/columnResultsResumed.browser.int.test.ts`.
