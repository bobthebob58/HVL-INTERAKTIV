# Draft: H5P accessibility report, H5P.Question 1.5, the written feedback is no longer announced

| | |
|---|---|
| **Recipient** | H5P Group, repository `h5p/h5p-question` |
| **Channel** | A public GitHub issue on that repository, with H5P's Bug Report form (see the README) |
| **Status** | Needs the owner's check: somebody confirms the fault with a real screen reader first; it has been seen only in the text of the page's live region |
| **WCAG 2.2** | 4.1.3 Status Messages |
| **Our records** | D-239 (the release is held back) |
| **Checked** | 1.5.57 (commit bd6116ec) read and run; 1.5.47 (commit fffb3c86), which announces both, run for comparison |

---

## Title

[Bug]: Accessibility: after "Check" the written feedback is not announced to screen readers, and in some cases nothing is

## Body

### Form fields

- **Environment:** Other (Lumi's Node.js H5P server, `@lumieducation/h5p-server` 11.0.40)
- **LMS:** Canvas (the same outside it)
- **Browsers:** Chrome (Chromium 159, through Playwright 1.65.2)
- **Operating system:** Linux, Ubuntu 24.04

### Versions

- H5P.Question 1.5.57 (commit bd6116ec), seen through H5P.MultiChoice 1.16 and H5P.Blanks 1.14; H5P Core 1.28.0.
- We watched the text of the page's `aria-live` region. We have not listened to it with a screen reader.

### Steps to reproduce

1. Create a Multiple Choice with an overall feedback text, and a Fill in the Blanks with one.
2. Record every text that the activity's `aria-live` region holds (a `MutationObserver` on the document is enough).
3. In the Multiple Choice, choose the right alternative and press "Check". Do it again in a new view with a wrong one.
4. In Fill in the Blanks, fill in one blank correctly and press "Check".

### Expected

The region receives the score and the written feedback, as with 1.5.47: "You got 1 of 1 points. Good! …".

### Actual

- **Fill in the Blanks:** the region receives the score without the feedback, also when every blank is right.
- **Multiple Choice, a button left after the answer** (a wrong answer, with "Retry" and "Show solution" turned on): the
  region receives the score without the feedback.
- **Multiple Choice, no button left after the answer** (the right answer): the region receives nothing, neither the
  score nor the feedback.

`setFeedback` in `scripts/question.js` leaves the feedback out of the text it reads
(`self.read(scoreBarLabel.replace(':num', score).replace(':total', maxScore))`, where 1.5.47 added `content`), and does
not read at all when `focusScorebar` is set, which is the case when the pressed button had the focus and no button is
left to take it. The focus is then given to the score bar, but Multiple Choice moves it on to its first alternative in
the same click handler (`js/multichoice.js`, line 683), so the score bar does not keep it. Fill in the Blanks moves the
focus away from the button first, so its score is always read.
A learner who cannot see the page is not told that a feedback text came.

### Suggested fix

Read the feedback text in both cases: together with the score as before, or alone when the score bar takes the focus and
keeps it. That keeps the score from being said twice, which the change set out to repair.

### Our workaround

None in code: we stay at 1.5.47. Our test `apps/server/test/h5p/spokenFeedback.browser.int.test.ts` answers a
Multiple Choice right and wrong and fills in one blank, and fails with 1.5.57.
