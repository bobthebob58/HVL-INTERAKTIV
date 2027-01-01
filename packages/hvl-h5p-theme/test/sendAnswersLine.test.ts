/**
 * Tests when the line under a video in a «Kolonne» comes and goes (D-243), in a simulated player document (jsdom):
 * with the star, until the video has reported, one line for each video, and never in H5P's editor or where the Kolonne says nothing. The real player: apps/server/test/h5p/sendAnswersLine.browser.int.test.ts.
 *
 * Spec: PROD-020
 */
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { openSendAnswers, type SendAnswersOptions } from './support/sendAnswersDocument.js';

const LINE =
  'Hugs «Send inn svar» når du har svart på oppgåvene i videoen. Knappen finn du bak stjerna «Oppsummering» i ' +
  'videoen. Aktiviteten er ikkje ferdig før du har sendt inn svara.';

/** Opens the activity, lets every clip load, and gives the lines. */
async function afterLoading(options: SendAnswersOptions) {
  const page = openSendAnswers(options);
  options.tasks.forEach((_task, index) => page.load(index));
  await page.settle();
  return page;
}

describe('[PROD-020] when the line under a video shows (D-243)', () => {
  it('[PROD-020] it comes right after the video’s box when the video has its star, and goes when it has reported', async () => {
    // Arrange
    const page = openSendAnswers({ tasks: [{}] });
    await page.settle();
    const seen = [page.lines()];
    // Act
    page.load();
    await page.settle();
    seen.push(page.lines());
    page.report();
    await page.settle();
    seen.push(page.lines());
    // Assert
    expect(seen).toEqual([[null], [LINE], [null]]);
    expect(page.document.querySelector('.hvl-send-answers')).toBeNull();
  });

  it('[PROD-020] with two videos, only the line of the one that reported goes', async () => {
    // Arrange
    const page = await afterLoading({ tasks: [{}, {}] });
    const before = page.lines();
    // Act
    page.report(0);
    await page.settle();
    // Assert
    expect([before, page.lines()]).toEqual([
      [LINE, LINE],
      [null, LINE],
    ]);
  });

  it('[PROD-020] a video without a star, or without a submit screen, has no line and keeps no other video from its own', async () => {
    // Act
    const { lines } = await afterLoading({
      tasks: [{ makes: 'nothing' }, { makes: 'star' }, { makes: 'screen' }, {}],
    });
    // Assert
    expect(lines()).toEqual([null, null, null, LINE]);
  });

  it('[PROD-020] a video that reported in an earlier visit has no line', async () => {
    expect((await afterLoading({ tasks: [{ reported: true }] })).lines()).toEqual([null]);
  });

  it('[PROD-020] another type that the Kolonne waits for has no line', async () => {
    const { lines } = await afterLoading({ tasks: [{ library: 'H5P.CoursePresentation' }, {}] });
    expect(lines()).toEqual([null, LINE]);
  });

  it('[PROD-020] H5P is asked to resize once when a line comes and once when it goes, and never otherwise', async () => {
    // Arrange
    const page = await afterLoading({ tasks: [{}] });
    const seen = [page.resizes()];
    // Act
    page.pieces[0]?.trigger('controls');
    await page.settle();
    seen.push(page.resizes());
    page.report();
    const insideTheEvent = page.lines();
    await page.settle();
    seen.push(page.resizes());
    // Assert
    expect(seen).toEqual([1, 1, 2]);
    expect(insideTheEvent, 'nothing is drawn inside H5P’s event').toEqual([LINE]);
  });

  it.each<[string, Partial<SendAnswersOptions>]>([
    ['H5P’s editor', { editor: true }],
    ['a frame H5P Core made', { frameClass: 'h5p-iframe' }],
    ['a page without the Kolonne’s record', { results: undefined }],
    ['a page where the record is only a mark', { results: true }],
    ['an activity of another main type', { results: { tasks: () => [] } }],
    ['a page without the stylesheet', { noStyles: true }],
  ])('[PROD-020] no line in %s', async (_where, options) => {
    expect((await afterLoading({ tasks: [{}], ...options })).lines()).toEqual([null]);
  });

  it('[PROD-020] nothing is thrown into H5P when the record or the video is not as expected', async () => {
    // Arrange
    const results = {
      tasks: () => {
        throw new Error('no record');
      },
    };
    // Act
    const open = () => openSendAnswers({ tasks: [{}], results });
    const broken = openSendAnswers({ tasks: [{}] });
    Object.assign(broken.pieces[0]!, { $star: [{}], endscreen: {} });
    broken.pieces[0]?.trigger('controls');
    await broken.settle();
    // Assert
    expect(open).not.toThrow();
    expect([broken.lines(), broken.errors()]).toEqual([[null], []]);
  });
});
