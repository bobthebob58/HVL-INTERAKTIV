/**
 * Integration tests of what the Deep Linking picker reads about a «Kolonne» (Column) in the database: cut down there to
 * the settings that decide, it gives the same answer as the rule gives on the whole activity, for every kind of piece,
 * and a long Kolonne with much text costs no more than a few of its pieces' settings.
 *
 * Spec: LTI-012
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { noScoreReasonOf } from '../../../src/h5p/scores/noScoreReason.js';
import { noScoreReasons } from '../../../src/lti/deepLinking/noScoreActivities.js';
import { openAppTestbed, type AppTestbed } from '../../support/appTestbed.js';
import { countingDatabase } from '../../support/fetchedSize.js';
import { describeWithServices } from '../../support/services.js';

const LONG = 'Lang tekst. '.repeat(400);
const piece = (library: string, params: object = {}) => ({
  content: { library, params: { ...params, text: LONG }, subContentId: randomUUID() },
  useSeparator: 'auto',
});
const video = (endscreens?: unknown) =>
  piece('H5P.InteractiveVideo 1.28', {
    interactiveVideo: { assets: { endscreens, interactions: [{ label: LONG }] } },
  });
const presentation = (override?: object) => piece('H5P.CoursePresentation 1.27', { override });
const submitScreen = () => ({ time: Math.random() * 60, label: LONG });

const COLUMNS: Record<string, unknown> = {
  texts: { content: [piece('H5P.AdvancedText 1.1'), piece('H5P.Image 1.1')] },
  task: { content: [piece('H5P.AdvancedText 1.1'), piece('H5P.TrueFalse 1.8')] },
  'video without a submit screen': { content: [video([])] },
  'video without the list': { content: [video()] },
  'video with a list of another shape': { content: [video({ time: 5 }), video('x')] },
  'video with a submit screen': { content: [video([submitScreen()])] },
  'video beside a task': { content: [video([]), piece('H5P.MultiChoice 1.16')] },
  presentation: { content: [presentation()] },
  'presentation with its summary hidden': { content: [presentation({ hideSummarySlide: true })] },
  'presentation in active surface': { content: [presentation({ activeSurface: true })] },
  'presentation with both off': {
    content: [presentation({ activeSurface: false, hideSummarySlide: false })],
  },
  'no pieces': { content: [] },
  'no list': {},
  'pieces of another shape': { content: [null, 'x', { content: 'x' }, { content: { library: 7 } }] },
};

describeWithServices('[LTI-012] what the picker reads about a «Kolonne»', () => {
  let tb: AppTestbed;
  let ownerUserId: string;
  const stored = async (params: unknown) => {
    const data = { mainLibrary: 'H5P.Column', title: 'Kolonne', metadata: {}, status: 'published' as const };
    const row = await tb.db.h5PContent.create({
      data: { ...data, ownerUserId, params: params as object },
      select: { id: true },
    });
    return { id: row.id, mainLibrary: 'H5P.Column' };
  };
  beforeAll(async () => {
    tb = await openAppTestbed();
    ownerUserId = await tb.staffAccount();
  }, 60_000);
  afterAll(() => tb?.close());

  it('[LTI-012] gives each Kolonne the reason the rule gives on its whole parameters', async () => {
    // Arrange
    const kinds = Object.keys(COLUMNS);
    const activities: { id: string; mainLibrary: string }[] = [];
    for (const kind of kinds) activities.push(await stored(COLUMNS[kind]));
    // Act
    const reasons = await noScoreReasons(tb.db, activities);
    // Assert
    const read = kinds.map((kind, index) => [kind, reasons.get(activities[index]?.id ?? '')]);
    expect(read).toEqual(kinds.map((kind) => [kind, noScoreReasonOf('H5P.Column', COLUMNS[kind])]));
    expect(new Set(reasons.values())).toEqual(new Set(['noScoredTask']));
    expect(reasons.size).toBeLessThan(kinds.length);
  });

  it('[LTI-012] fetches only the deciding settings of a Kolonne of 300 pieces, each different kind once', async () => {
    // Arrange: 100 texts, 100 videos without a submit screen and 100 videos with one of their own (about 2 MB)
    const of100 = (make: () => object) => Array.from({ length: 100 }, make);
    const pieces = [...of100(() => piece('H5P.AdvancedText 1.1')), ...of100(() => video([]))];
    const silent = await stored({ content: pieces });
    const scoring = await stored({ content: [...pieces, ...of100(() => video([submitScreen()]))] });
    const { db, size } = countingDatabase(tb.db);
    // Act
    const reasons = await noScoreReasons(db, [silent, scoring]);
    // Assert
    expect([reasons.get(silent.id), reasons.get(scoring.id)]).toEqual(['noScoredTask', undefined]);
    expect(size()).toBeLessThan(2_000);
  });
});
