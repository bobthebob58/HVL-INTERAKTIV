/**
 * Tests the guards that keep the list «Ting å sjå på att» (D-200) to one copy, one activity and its own tasks: the
 * scripts loaded a second time, a page with two activities, an answer worth no points, an answer of the activity
 * itself or of another activity, and the parts of a question that hold no text a student reads.
 *
 * Spec: PROD-019
 */
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CONTENT_ID, type Statement } from './support/bridgeDocument.js';
import {
  activityCompleted,
  openReviewDocument,
  REVIEW_SCRIPTS,
  taskAnswer,
} from './support/reviewDocument.js';

/** An `answered` with a wrong score whose object is `id`: no piece of this activity. */
function answerOf(id: string, question: string): Statement {
  const statement = taskAnswer('x', 0, 1, { question });
  return { ...statement, object: { id, definition: { description: { 'en-US': question } } } };
}

describe('[PROD-019] the list starts once, for one activity (D-200)', () => {
  it('[PROD-019] the scripts loaded a second time add no listener, no second list and no error', async () => {
    // Arrange
    const page = openReviewDocument();
    // Act
    for (const script of REVIEW_SCRIPTS) page.dom.window.eval(script);
    page.dispatch(taskAnswer('a', 0, 1, { question: '<p>Kva er rett?</p>' }));
    page.dispatch(activityCompleted(0, 1));
    await page.settle();
    // Assert
    expect([
      page.listening(),
      page.document.querySelectorAll('.hvl-review li').length,
      page.document.querySelectorAll('.hvl-review-announcer').length,
    ]).toEqual([1, 1, 1]);
  });

  it('[PROD-019] a page that holds two activities gets no list and no listener', () => {
    // Act
    const page = openReviewDocument({ secondContent: true });
    page.dispatch(taskAnswer('a', 0, 1, { question: '<p>Kva er rett?</p>' }));
    page.dispatch(activityCompleted(0, 1));
    // Assert
    expect([page.listening(), page.shown()]).toEqual([0, null]);
  });
});

describe('[PROD-019] what counts as a task (D-200)', () => {
  it('[PROD-019] an answer worth no points is no task: a finish after only such answers shows nothing', async () => {
    // Arrange
    const page = openReviewDocument();
    page.dispatch(taskAnswer('a', 0, 0, { question: '<p>Kva meiner du?</p>' }));
    // Act
    page.dispatch(activityCompleted());
    await page.settle();
    // Assert
    expect([page.shown(), page.announced()]).toEqual([null, '']);
  });

  it('[PROD-019] an answer of the activity itself or of another activity is never listed', () => {
    // Arrange
    const page = openReviewDocument();
    page.dispatch(answerOf(CONTENT_ID, '<p>Heile aktiviteten</p>'));
    page.dispatch(answerOf('other?subContentId=x', '<p>Ei anna aktivitet</p>'));
    page.dispatch(taskAnswer('a', 0, 1, { question: '<p>Kva er rett?</p>' }));
    // Act
    page.dispatch(activityCompleted(0, 3));
    // Assert
    expect(page.shown()?.tasks.map((task) => task.text)).toEqual(['Kva er rett?']);
  });

  it('[PROD-019] the words of a `noscript` in the question are never its name', () => {
    // Arrange
    const question = '<p><noscript>Slå på JavaScript.</noscript>Kva er rett?</p>';
    const page = openReviewDocument();
    page.dispatch(taskAnswer('a', 0, 1, { question }));
    // Act
    page.dispatch(activityCompleted(0, 1));
    // Assert
    expect(page.shown()?.tasks.map((task) => task.text)).toEqual(['Kva er rett?']);
  });
});
