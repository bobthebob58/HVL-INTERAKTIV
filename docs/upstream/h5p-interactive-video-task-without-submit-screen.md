# Draft: H5P issue, an Interactive Video without a submit screen counts as a task that can never be finished

| | |
|---|---|
| **Recipient** | H5P Group, repository `h5p/h5p-interactive-video` |
| **Channel** | A public GitHub issue on that repository, with H5P's Bug Report form (see the README) |
| **Status** | Ready. Nothing has been sent to H5P |
| **Our records** | D-241 (what the service does about it), D-242 (the service runs release 1.28.38), D-115 (which activities send a score) |
| **Checked** | InteractiveVideo 1.28.37 (commit bcfa06d2) and 1.28.38 (commit 7319be92), both read and played in Chromium; the default branch (238f0ef, 1.28.39) read, same lines |

---

## Title

[Bug]: Interactive Video: a video without a submit screen counts as a task (`endscreens: []`), so a Column that holds it never sends `completed`

## Body

### Form fields

- **Environment:** Other (Lumi's Node.js H5P server, `@lumieducation/h5p-server` 11.0.40)
- **LMS:** Canvas (the same outside it)
- **Browsers:** Chrome (Chromium 159, through Playwright 1.65.2)
- **Operating system:** Linux, Ubuntu 24.04

### Versions

- H5P.InteractiveVideo 1.28.37 (commit bcfa06d2) and 1.28.38 (commit 7319be92), inside H5P.Column 1.22.0;
  H5PEditor.InteractiveVideo 1.26; H5P Core 1.28.0.

### Steps to reproduce

1. Create a Column with an Interactive Video and, below it, a Multiple Choice. Give the video one Multiple Choice
   question, and remove the submit screen the editor has placed at the end of the video.
2. Listen for xAPI statements: `H5P.externalDispatcher.on('xAPI', (event) => console.log(event.data.statement))`.
3. Answer both questions and play the video to its end.
4. With 1.28.38, repeat with a Single Choice Set as the video's only question.

### Expected

The video is no task, because it has no submit screen: the comment in the code says so. The Column sends `completed`
with its score when the Multiple Choice below the video is answered.

### Actual

- The Column sends no `completed`, whatever the learner does, so a learning platform gets no score.
- With 1.28.37 this happens when the video holds a question with `showSolutions`, such as Multiple Choice. With 1.28.38
  it also happens when the video's only questions are Single Choice Sets; with 1.28.37 the Column then sends `completed`.
- When the content has no `endscreens` field at all, the Column sends `completed`, as expected.

### Cause

`src/scripts/interaction.js`, line 1495, asks whether the list of submit screens exists, not whether it holds one:

```js
if (!player.isTask && player.options.assets.endscreens !== undefined) {
  // IV is not a task by default, but it will be if one of the elements is a task or have a solution + there is a submit screen
```

The editor starts every video with an empty list (`endscreens: []`, `Scripts/interactive-video-editor.js`, line 63) and
adds a submit screen at the end when a new video has loaded in the interactions tab. The list is therefore stored empty
when the author has removed that submit screen, or has saved before opening the tab, and the condition is still true.
The video sends `completed` from its submit screen alone
(`src/scripts/endscreen.js`), and the Column waits until every task has sent a result
(`scripts/h5p-column.js`, `trackScoring`). A video without a submit screen never does.

### Suggested fix

Ask for a submit screen, as `hasStar` in `src/scripts/interactive-video.js` (line 735) already does:

```js
if (!player.isTask && player.options.assets.endscreens?.length > 0) {
```

One side effect to weigh: an Interactive Book and a Course Presentation count such a video as a task today and read its
points themselves (`getScore()`, `getMaxScore()`), without waiting for its `completed`. With this fix a book or a
presentation whose only task is a video without a submit screen would have no task left, and would send no score. We saw
that when we removed the empty list from the content of such a book and such a presentation.

### Our workaround

Before we hand a Column to the player, we leave the empty list out of each video that stands directly in it, on 1.28.38.
The Column then sends `completed` with the score of its other tasks. We do so only in a Column, because of the side
effect above, and the stored content keeps its list.
