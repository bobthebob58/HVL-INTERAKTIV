/**
 * Tests that a Summary keeps the points of every group of statements when a learner opens the activity again, on the
 * real content types in full Chromium: in a «Kolonne» with a group left, in a book, in a presentation and at the end of
 * a video. Without packages/hvl-h5p-theme/src/summaryRestore.js H5P.Summary finds only its first group's answer
 * again, so all four send a score that is too low. A video draws its end summary only when it is shown, so the
 * learner opens it once more before sending the answers.
 *
 * Spec: LTI-012, H5P-005, H5P-009
 */
import type { Readable } from 'node:stream';
import type { Browser } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { asAccountUser } from '../../src/h5p/HvlH5pUser.js';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { describeWithRealPackages, packageExamples } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { answerMultiChoice, answerSummary, nextSlide, pieceAt } from '../support/scoredPiecePlay.js';
import {
  columnParams,
  multiChoice,
  presentation,
  publishActivity,
  summary,
  text,
} from '../support/scoredPieces.js';
import { describeWithServices } from '../support/services.js';
import { scored, takeBreak } from './support/columnScores.js';
import {
  answerVideoQuestion,
  closeDialog,
  openEndSummary,
  sendVideoAnswers,
  videoPiece,
} from './support/videoPiece.js';
import { openXapiPlay, type XapiPlay } from './support/xapiCapture.js';

const PLAY_MS = 120_000;
const COLUMN = 'H5P.Column 1.22';
/** Three groups: right, wrong at the first try, right. */
const TWO_OF_THREE = ['rett ein', 'gale to', 'rett to', 'rett tre'];

/** The parameters of the example book with a Summary on its first page and a MultiChoice on its second. */
async function bookParams(): Promise<Record<string, unknown>> {
  const example = (await packageExamples()).find((e) => e.library.startsWith('H5P.InteractiveBook '));
  const params = structuredClone(example?.params ?? {}) as {
    showCoverPage: boolean;
    bookCover?: object;
    chapters: { params: object }[];
  };
  delete params.bookCover;
  const pages = [columnParams([summary(3)]), columnParams([text('Side to'), multiChoice()])];
  const chapters = params.chapters.slice(0, 2).map((chapter, i) => ({ ...chapter, params: pages[i] }));
  return { ...params, showCoverPage: false, chapters };
}

describeWithServices('[LTI-012] a Summary keeps its points after a break (D-240)', () => {
  describeWithRealPackages('[LTI-012] on the real content types', () => {
    let server: RealTypesServer;
    beforeAll(async () => {
      server = await openRealTypesServer();
    }, 180_000);
    afterAll(() => server?.close());

    async function inActivity(
      browser: Browser,
      library: string,
      params: Record<string, unknown>,
      play: (p: XapiPlay) => Promise<void>,
      files: Readonly<Record<string, Readable>> = {},
    ): Promise<void> {
      const author = asAccountUser(server.author.actor);
      const id = await publishActivity(server.tb, author, library, params, files);
      const p = await openXapiPlay(browser, server, id);
      try {
        await play(p);
        expect(p.errors).toEqual([]);
      } finally {
        await p.close();
      }
    }

    describeWithFullChromium('[LTI-012] played in full Chromium', (browser) => {
      it(
        '[LTI-012][H5P-005] in a «Kolonne», the groups done before the break and the group done after it all count',
        async () => {
          await inActivity(browser(), COLUMN, columnParams([summary(3)]), async (p) => {
            // Act
            await answerSummary(pieceAt(p.frame(), 0), ['rett ein', 'rett to']);
            await takeBreak(p, server);
            await answerSummary(pieceAt(p.frame(), 0), ['rett tre']);
            // Assert
            expect(await scored(p)).toEqual(['visit 2: 3/3']);
          });
        },
        PLAY_MS,
      );

      it(
        '[LTI-012][H5P-005] in a book, a Summary finished before the break counts with all its groups',
        async () => {
          await inActivity(browser(), 'H5P.InteractiveBook 1.15', await bookParams(), async (p) => {
            // Act: the Summary, a break, then the second page and the report
            await answerSummary(p.frame().locator('.h5p-summary'), TWO_OF_THREE);
            await takeBreak(p, server);
            const next = () =>
              p.frame().getByRole('button', { name: 'Neste' }).filter({ visible: true }).first();
            await next().click();
            await answerMultiChoice(p.frame().locator('.h5p-multichoice'));
            await p.frame().waitForFunction(() => !document.querySelector('.h5p-interactive-book-animate'));
            const report = p.frame().getByRole('button', { name: 'Lag samandrag og send inn' });
            await report.filter({ visible: true }).first().click();
            await p
              .frame()
              .getByRole('button', { name: /Send inn rapport/ })
              .first()
              .click();
            // Assert: 2 of 3 and 1 of 1
            expect(await scored(p)).toEqual(['visit 2: 3/4']);
          });
        },
        PLAY_MS,
      );

      it(
        '[LTI-012][H5P-005] in a presentation, a Summary finished before the break counts with all its groups',
        async () => {
          const { params } = presentation([summary(3), multiChoice()]);
          await inActivity(browser(), 'H5P.CoursePresentation 1.28', params, async (p) => {
            // Act
            await answerSummary(p.frame().locator('.h5p-summary'), TWO_OF_THREE);
            await takeBreak(p, server);
            const player = () => p.frame().locator('.h5p-content');
            await nextSlide(player());
            await answerMultiChoice(player().locator('.h5p-current'));
            await nextSlide(player());
            // Assert: 2 of 3 and 1 of 1
            expect(await scored(p)).toEqual(['visit 2: 3/4']);
          });
        },
        PLAY_MS,
      );

      it(
        '[LTI-012][H5P-005] at the end of a video, a Summary shown again after the break counts with all its groups',
        async () => {
          const { piece, files } = await videoPiece(server, summary(3));
          await inActivity(
            browser(),
            COLUMN,
            columnParams([piece]),
            async (p) => {
              // Act
              const video = () => pieceAt(p.frame(), 0);
              await answerVideoQuestion(video());
              await openEndSummary(video());
              await answerSummary(video(), TWO_OF_THREE);
              await takeBreak(p, server);
              await openEndSummary(video());
              await closeDialog(video());
              await sendVideoAnswers(video());
              // Assert: 1 of 1 and 2 of 3
              expect(await scored(p)).toEqual(['visit 2: 3/4']);
            },
            files,
          );
        },
        PLAY_MS,
      );
    });
  });
});
