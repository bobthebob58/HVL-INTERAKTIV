/**
 * Tests the list «Ting å sjå på att» (D-200) in full Chromium, on the real content types: a student who gets one of
 * the two tasks in a «Kolonne» wrong finds that task's question under the activity, and a screen reader hears one
 * sentence; a «Spørsmålssett» lists its two wrong questions in the order answered; an author's preview shows the
 * list too; a run with every task right shows the one line «Alt var rett denne gongen.»; and the page makes no request
 * of a kind a played activity does not make without the list (support/taskReviewPlay.ts says what that leaves open).
 *
 * Spec: PROD-019, H5P-009, UD-010
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { describeWithServices } from '../support/services.js';
import { answerColumn, COLUMN_QUESTION, shownList, watchRequests } from './support/taskReviewPlay.js';
import { openXapiPlay } from './support/xapiCapture.js';
import { QUESTION_SCRIPTS } from './support/xapiLearnerQuestions.js';
import { createTwoTaskColumn } from './support/xapiTypeRun.js';

const PLAY_MS = 90_000;
const HEADING = 'Ting å sjå på att';
const INTRO = 'Desse oppgåvene var ikkje heilt rette. Sjå på dei ein gong til:';
const LIST_SHOWN = 'Under aktiviteten står no ei liste over oppgåver å sjå på att.';
const ALL_RIGHT = 'Alt var rett denne gongen.';

describeWithServices('[PROD-019] «Ting å sjå på att» under a finished activity (D-200)', () => {
  describeWithRealPackages('[PROD-019] on the real content types', () => {
    let server: RealTypesServer;
    let column: string;
    beforeAll(async () => {
      server = await openRealTypesServer();
      column = await createTwoTaskColumn(server);
    }, 180_000);
    afterAll(() => server?.close());

    describeWithFullChromium('[PROD-019] played in full Chromium', (browser) => {
      it(
        '[PROD-019] a student with one task wrong in a «Kolonne» finds its question under the activity, and hears one sentence',
        async () => {
          // Arrange
          const p = await openXapiPlay(browser(), server, column);
          try {
            const requestsBesidesH5p = await watchRequests(p.page);
            // Act
            await answerColumn(p, [0, 1]);
            const shown = await shownList(p);
            // Assert
            expect(shown).toEqual({
              heading: HEADING,
              line: INTRO,
              tasks: [COLUMN_QUESTION],
              lang: 'nn',
              afterActivity: true,
              said: LIST_SHOWN,
            });
            expect(await requestsBesidesH5p(p.frame()), 'requests besides H5P’s own').toEqual([]);
            expect(p.errors).toEqual([]);
          } finally {
            await p.close();
          }
        },
        PLAY_MS,
      );

      it(
        '[PROD-019] a «Spørsmålssett» lists its two wrong questions in the order they were answered',
        async () => {
          // Arrange
          const p = await openXapiPlay(browser(), server, server.ids.get('H5P.QuestionSet') ?? '');
          try {
            // Act: questions 1 and 4 right, 2 and 3 partly wrong (./support/xapiLearnerQuestions.ts)
            await QUESTION_SCRIPTS['H5P.QuestionSet']?.play(p, server);
            const shown = await shownList(p);
            // Assert
            expect([shown.heading, shown.line, shown.said]).toEqual([HEADING, INTRO, LIST_SHOWN]);
            expect(shown.tasks).toEqual([
              'Fyll inn orda som manglar i setningane om undervegsvurdering. Står du fast, kan du opne tipset ved feltet.',
              'Dra orda inn i dei rette lukene, slik at kvar setning beskriv eit tiltak for universell utforming. Eitt av orda passar ikkje nokon stad.',
            ]);
            expect(p.errors).toEqual([]);
          } finally {
            await p.close();
          }
        },
        PLAY_MS,
      );

      it(
        '[PROD-019] an author’s preview of the «Kolonne» shows the list too, as every viewer gets it',
        async () => {
          // Arrange
          const p = await openXapiPlay(browser(), server, column, server.author);
          try {
            // Act
            await answerColumn(p, [1, 0]);
            const shown = await shownList(p);
            // Assert
            expect([shown.heading, shown.tasks, shown.said]).toEqual([
              HEADING,
              [COLUMN_QUESTION],
              LIST_SHOWN,
            ]);
          } finally {
            await p.close();
          }
        },
        PLAY_MS,
      );

      it(
        '[PROD-019] a student with every task right sees and hears «Alt var rett denne gongen.», with no list',
        async () => {
          // Arrange
          const p = await openXapiPlay(browser(), server, column);
          try {
            // Act
            await answerColumn(p, [0, 0]);
            const shown = await shownList(p);
            // Assert
            expect([shown.heading, shown.line, shown.tasks, shown.said]).toEqual([
              HEADING,
              ALL_RIGHT,
              [],
              ALL_RIGHT,
            ]);
          } finally {
            await p.close();
          }
        },
        PLAY_MS,
      );
    });
  });
});
