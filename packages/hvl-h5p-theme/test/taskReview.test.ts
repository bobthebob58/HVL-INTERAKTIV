/**
 * Tests the list «Ting å sjå på att» (D-200) on what H5P reports in our player: P1's recorded statements of each type
 * it serves, a task inside a task, a task answered again, and the types and documents it leaves alone.
 *
 * Spec: PROD-019, UD-003
 */
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CONTENT_ID, p1Fixture } from './support/bridgeDocument.js';
import { activityCompleted, openReviewDocument, taskAnswer } from './support/reviewDocument.js';

const HEADING = 'Ting å sjå på att';
const INTRO = 'Desse oppgåvene var ikkje heilt rette. Sjå på dei ein gong til:';
const ALL_RIGHT = 'Alt var rett denne gongen.';
const LISTED = 'Under aktiviteten står no ei liste over oppgåver å sjå på att.';

/** Plays one view of a P1 fixture in a fresh page and gives back what the page shows. */
async function play(type: string, view = 1) {
  const fixture = p1Fixture(type);
  const page = openReviewDocument({ mainLibrary: fixture.library });
  for (const entry of fixture.statements.filter((e) => e.view === view)) page.dispatch(entry.statement);
  await page.settle();
  return page;
}

describe('[PROD-019] the list after H5P’s recorded statements of each type (D-200)', () => {
  it('[PROD-019] a Kolonne with one wrong task lists that task by its question', async () => {
    // Act
    const page = await play('H5P.Column');
    // Assert
    expect(page.shown()).toEqual({
      heading: HEADING,
      lines: [INTRO],
      tasks: [
        {
          text: 'Kvifor er det lurt å leggje førebuinga med video og quiz til fasen før samlinga?',
          lang: 'nn',
        },
      ],
    });
    expect(page.announced()).toBe(LISTED);
    expect(page.resizes()).toBeGreaterThan(0);
  });

  it('[PROD-019] a Spørsmålssett lists its two tasks not quite right, in the order they were answered', async () => {
    // Act
    const page = await play('H5P.QuestionSet');
    // Assert
    expect(page.shown()?.tasks.map((task) => task.text)).toEqual([
      'Fyll inn orda som manglar i setningane om undervegsvurdering. Står du fast, kan du opne tipset ved feltet.',
      'Dra orda inn i dei rette lukene, slik at kvar setning beskriv eit tiltak for universell utforming. Eitt av ' +
        'orda passar ikkje nokon stad.',
    ]);
  });

  it('[PROD-019] a Kurspresentasjon with every task right says so, and so does its reload with a full score', async () => {
    // Act
    const first = await play('H5P.CoursePresentation', 1);
    const reload = await play('H5P.CoursePresentation', 2);
    // Assert
    for (const page of [first, reload]) {
      expect(page.shown()).toEqual({ heading: HEADING, lines: [ALL_RIGHT], tasks: [] });
      expect(page.announced()).toBe(ALL_RIGHT);
    }
  });

  it('[PROD-019] an Interaktiv bok sent in with tasks unanswered, and a video without an ending, show nothing', async () => {
    // Act
    const pages = [await play('H5P.InteractiveBook'), await play('H5P.InteractiveVideo')];
    // Assert
    expect(pages.map((page) => [page.shown(), page.announced()])).toEqual([
      [null, ''],
      [null, ''],
    ]);
  });

  it('[PROD-019] a Forgreina scenario and a type that is one task get no list and no listener', async () => {
    // Act
    const pages = [await play('H5P.BranchingScenario'), await play('H5P.MultiChoice')];
    // Assert
    expect(pages.map((page) => [page.listening(), page.shown(), page.announced()])).toEqual([
      [0, null, null],
      [0, null, null],
    ]);
  });
});

describe('[PROD-019] which tasks are listed (D-200)', () => {
  it('[PROD-019] a task answered again in full leaves the list when the activity is finished again', async () => {
    // Arrange
    const page = openReviewDocument();
    page.dispatch(taskAnswer('a', 0, 1, { question: '<p>Første</p>' }));
    page.dispatch(taskAnswer('b', 1, 2, { question: '<p>Andre</p>' }));
    page.dispatch(activityCompleted(1, 3));
    const before = page.shown()?.tasks.map((task) => task.text);
    // Act
    page.dispatch(taskAnswer('a', 1, 1, { question: '<p>Første</p>' }));
    page.dispatch(activityCompleted(2, 3));
    // Assert
    expect(before).toEqual(['Første', 'Andre']);
    expect(page.shown()?.tasks.map((task) => task.text)).toEqual(['Andre']);
  });

  it.each([
    ['before', true],
    ['after', false],
  ])(
    '[PROD-019] a task that holds tasks is not listed, its own tasks are (holder answered %s them)',
    async (_, first) => {
      // Arrange
      const page = openReviewDocument();
      const holder = taskAnswer('set', 1, 3, { question: '<p>Spørsmålssettet</p>' });
      const inner = [
        taskAnswer('inner-1', 0, 1, {
          question: '<p>Indre ein</p>',
          parent: `${CONTENT_ID}?subContentId=set`,
        }),
        taskAnswer('inner-2', 1, 2, {
          question: '<p>Indre to</p>',
          parent: `${CONTENT_ID}?subContentId=set`,
        }),
      ];
      // Act
      for (const statement of first ? [holder, ...inner] : [...inner, holder]) page.dispatch(statement);
      page.dispatch(activityCompleted(1, 3));
      // Assert
      expect(page.shown()?.tasks.map((task) => task.text)).toEqual(['Indre ein', 'Indre to']);
    },
  );

  it('[PROD-019] nothing shows before the activity is finished, and a score below full with no wrong task shows none', async () => {
    // Arrange
    const page = openReviewDocument();
    page.dispatch(taskAnswer('a', 0, 1, { question: '<p>Første</p>' }));
    const unfinished = page.shown();
    // Act
    page.dispatch(taskAnswer('a', 1, 1, { question: '<p>Første</p>' }));
    page.dispatch(activityCompleted(1, 4));
    await page.settle();
    // Assert
    expect([unfinished, page.shown(), page.announced()]).toEqual([null, null, '']);
  });

  it('[PROD-019] the list is taken away when a later finish has nothing to show', async () => {
    // Arrange
    const page = openReviewDocument();
    page.dispatch(taskAnswer('a', 0, 1, { question: '<p>Første</p>' }));
    page.dispatch(activityCompleted(0, 2));
    const before = page.shown()?.tasks.length;
    // Act
    page.dispatch(taskAnswer('a', 1, 1, { question: '<p>Første</p>' }));
    page.dispatch(activityCompleted(1, 2));
    // Assert
    expect([before, page.shown()]).toEqual([1, null]);
  });
});

describe('[PROD-019] where the list never shows (D-200)', () => {
  it.each([
    ['in H5P’s editor', { editor: true }],
    ['in a frame Core made', { frameClass: 'h5p-iframe' }],
    ['where Core marks the page as its own frame', { externalEmbed: false }],
  ])('[PROD-019] %s', (_, options) => {
    // Act
    const page = openReviewDocument(options);
    page.dispatch(taskAnswer('a', 0, 1, { question: '<p>Første</p>' }));
    page.dispatch(activityCompleted(0, 1));
    // Assert
    expect([page.listening(), page.shown(), page.announced()]).toEqual([0, null, null]);
  });
});
