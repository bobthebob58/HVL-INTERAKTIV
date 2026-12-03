/**
 * Tests how the list «Ting å sjå på att» (D-200) names a task and speaks: the teacher's question shown as plain text
 * only, cut when it is long, the task's title when there is no question, a task with neither left out, the content's
 * language on the task names, the interface language on the list's own words, and the one sentence said when it
 * appears.
 *
 * Spec: PROD-019, UD-003, UD-010
 */
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { activityCompleted, openReviewDocument, taskAnswer } from './support/reviewDocument.js';

/** A page where one task, named by `options`, was answered wrongly and the activity then finished. */
async function oneWrongTask(options: Parameters<typeof taskAnswer>[3], page = openReviewDocument()) {
  page.dispatch(taskAnswer('a', 0, 1, options));
  page.dispatch(activityCompleted(0, 1));
  await page.settle();
  return page;
}

describe('[PROD-019] a task’s name is the teacher’s question, as plain text (D-200)', () => {
  it.each([
    ['a script', '<p>Kva er rett?<script>window.ran = true</script></p>', 'Kva er rett?'],
    ['a style', '<p><style>p { color: red }</style>Kva er rett?</p>', 'Kva er rett?'],
    [
      'an image that runs code',
      '<p><img src="x" onerror="window.ran = true">Kva er rett?</p>',
      'Kva er rett?',
    ],
    ['markup written as text', '<p>&lt;b&gt;Kva&lt;/b&gt; er rett?</p>', '<b>Kva</b> er rett?'],
  ])(
    '[PROD-019] a question with %s shows only as text, and nothing in it runs',
    async (_, question, text) => {
      // Act
      const page = await oneWrongTask({ question });
      const box = page.document.querySelector('.hvl-review');
      // Assert
      expect(page.shown()?.tasks.map((task) => task.text)).toEqual([text]);
      expect([...(box?.querySelectorAll('li *') ?? [])]).toEqual([]);
      expect(page.document.querySelectorAll('img, script').length).toBe(0);
      expect((page.dom.window as unknown as { ran?: boolean }).ran).toBeUndefined();
    },
  );

  it.each([
    [
      'its spaces collapsed',
      '<p> </p><p>Fyll  inn\n orda.</p><p>Universell utforming er eit *krav*.</p>',
      'Fyll inn orda.',
    ],
    ['a line break read as a space', '<p>Kva er rett?<br>Vel eitt svar.</p>', 'Kva er rett? Vel eitt svar.'],
    ['its paragraphs apart', '<div><p>Første del.</p><p>Andre del.</p></div>', 'Første del. Andre del.'],
  ])(
    '[PROD-019] the name is the first part of the question that has text, with %s',
    async (_, question, text) => {
      // Act
      const page = await oneWrongTask({ question });
      // Assert
      expect(page.shown()?.tasks.map((task) => task.text)).toEqual([text]);
    },
  );

  it('[PROD-019] a comment between the question’s parts is never its name', async () => {
    // Act
    const page = await oneWrongTask({ question: '<p></p><!-- merknad til meg sjølv --><p>Kva er rett?</p>' });
    // Assert
    expect(page.shown()?.tasks.map((task) => task.text)).toEqual(['Kva er rett?']);
  });

  it('[PROD-019] a long question is cut at a space before 160 characters and ends with «…»', async () => {
    // Arrange
    const question = `<p>${'Kvifor '.repeat(30)}slutt</p>`;
    // Act
    const page = await oneWrongTask({ question });
    const [text] = page.shown()?.tasks.map((task) => task.text) ?? [];
    // Assert
    expect(text).toBe(`${'Kvifor '.repeat(22).trim()}…`);
    expect(Array.from(text ?? '').length).toBeLessThanOrEqual(161);
  });

  it('[PROD-019] without a question, the task’s title names it; with neither, it is not listed', async () => {
    // Arrange
    const page = openReviewDocument();
    page.dispatch(taskAnswer('a', 0, 1, { name: 'Oppgåve om fasane' }));
    page.dispatch(taskAnswer('b', 0, 1));
    page.dispatch(taskAnswer('c', 0, 1, { question: '<p>Kva er rett?</p>' }));
    // Act
    page.dispatch(activityCompleted(0, 3));
    // Assert
    expect(page.shown()?.tasks.map((task) => task.text)).toEqual(['Oppgåve om fasane', 'Kva er rett?']);
  });

  it('[PROD-019] a wrong task that has no name shows no list, and never «Alt var rett»', async () => {
    // Act
    const page = await oneWrongTask({});
    // Assert
    expect([page.shown(), page.announced()]).toEqual([null, '']);
  });
});

describe('[UD-010] the list’s languages (D-200)', () => {
  it('[UD-010] the task names carry the content’s language, the list’s own words the interface’s', async () => {
    // Act
    const page = await oneWrongTask(
      { question: '<p>Which phase comes first?</p>' },
      openReviewDocument({ uiLanguage: 'nn', contentLanguage: 'en' }),
    );
    const box = page.document.querySelector('.hvl-review');
    // Assert
    expect(page.shown()?.heading).toBe('Ting å sjå på att');
    expect(box?.closest('[lang]')?.getAttribute('lang')).toBe('nn');
    expect(page.shown()?.tasks).toEqual([{ text: 'Which phase comes first?', lang: 'en' }]);
  });

  it.each([
    [
      'nb',
      'Ting å se på igjen',
      'Disse oppgavene var ikke helt riktige. Se på dem en gang til:',
      'Under aktiviteten står det nå en liste over oppgaver å se på igjen.',
    ],
    [
      'en',
      'Things to look at again',
      'These tasks were not quite right. Have another look at them:',
      'Below the activity there is now a list of tasks to look at again.',
    ],
  ])(
    '[UD-010] in %s, the list and its sentence are in the interface language',
    async (language, heading, intro, said) => {
      // Act
      const page = await oneWrongTask(
        { question: '<p>Kva er rett?</p>' },
        openReviewDocument({ uiLanguage: language, contentLanguage: 'nn' }),
      );
      // Assert
      expect([page.shown()?.heading, page.shown()?.lines, page.announced()]).toEqual([
        heading,
        [intro],
        said,
      ]);
    },
  );

  it.each([
    ['nb', 'Alt var riktig denne gangen.'],
    ['en', 'Everything was right this time.'],
  ])(
    '[UD-010] in %s, an activity with every task right says so in the interface language',
    async (language, line) => {
      // Arrange
      const page = openReviewDocument({ uiLanguage: language });
      page.dispatch(taskAnswer('a', 1, 1, { question: '<p>Kva er rett?</p>' }));
      // Act
      page.dispatch(activityCompleted(1, 1));
      await page.settle();
      // Assert
      expect([page.shown()?.lines, page.announced()]).toEqual([[line], line]);
    },
  );
});

describe('[UD-003] the list is marked by an icon and words, never by colour alone (D-200)', () => {
  it('[UD-003] its heading has a drawn icon that screen readers skip, then the words', async () => {
    // Act
    const page = await oneWrongTask({ question: '<p>Kva er rett?</p>' });
    const heading = page.document.querySelector('.hvl-review h2');
    const icon = heading?.firstElementChild;
    // Assert
    expect([icon?.namespaceURI, icon?.localName, icon?.getAttribute('aria-hidden')]).toEqual([
      'http://www.w3.org/2000/svg',
      'svg',
      'true',
    ]);
    expect(heading?.textContent?.trim()).toBe('Ting å sjå på att');
  });

  it('[PROD-019] a finish that changes nothing says nothing again and leaves the page as it was', async () => {
    // Arrange
    const page = await oneWrongTask({ question: '<p>Kva er rett?</p>' });
    const box = page.document.querySelector('.hvl-review');
    const resizes = page.resizes();
    // Act
    page.dispatch(activityCompleted(0, 1));
    await page.settle();
    // Assert
    expect([page.document.querySelector('.hvl-review') === box, page.resizes(), page.announced()]).toEqual([
      true,
      resizes,
      'Under aktiviteten står no ei liste over oppgåver å sjå på att.',
    ]);
  });
});
