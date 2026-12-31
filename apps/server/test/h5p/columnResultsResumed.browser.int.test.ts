/**
 * Tests that a «Kolonne» whose tasks are done in two visits sends its score, on the real content types in full
 * Chromium with the learner's state saved by the service. H5P.Column keeps what its tasks reported in memory only, so
 * without packages/hvl-h5p-theme/src/columnResults.js it waits, after the page is opened again, for every task to
 * report once more, also for a finished Summary, or a set with every answer right, that has no button left. Opening a
 * finished activity uses no saved result, a result judged by an earlier answer key is not used, a set that reports more
 * points than its maximum is not counted, and «Ting å sjå på att» (Things to look at again) does not call a score right
 * that is not full.
 *
 * Spec: LTI-012, H5P-005, H5P-009, PROD-019
 */
import type { Browser } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { asAccountUser } from '../../src/h5p/HvlH5pUser.js';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import {
  answerMultiChoice,
  answerSet,
  answerSummary,
  nextSlide,
  pieceAt,
  pressCheck,
} from '../support/scoredPiecePlay.js';
import {
  columnParams,
  multiChoice,
  type Piece,
  presentation,
  publishActivity,
  singleChoiceSet,
  summary,
} from '../support/scoredPieces.js';
import { describeWithServices } from '../support/services.js';
import { ownResults, scored, takeBreak } from './support/columnScores.js';
import { openXapiPlay, type XapiPlay } from './support/xapiCapture.js';
import { subSent } from './support/xapiLearnerQuestions.js';

const PLAY_MS = 120_000;

describeWithServices('[LTI-012] a «Kolonne» remembers its finished tasks after a break (D-240)', () => {
  describeWithRealPackages('[LTI-012] on the real content types', () => {
    let server: RealTypesServer;
    beforeAll(async () => {
      server = await openRealTypesServer();
    }, 180_000);
    afterAll(() => server?.close());

    /** Plays a new «Kolonne» with these pieces as the learner. */
    async function inColumn(
      browser: Browser,
      pieces: readonly Piece[],
      play: (p: XapiPlay) => Promise<void>,
      library = 'H5P.Column 1.22',
    ): Promise<void> {
      const author = asAccountUser(server.author.actor);
      const id = await publishActivity(server.tb, author, library, columnParams(pieces));
      const p = await openXapiPlay(browser, server, id);
      try {
        await play(p);
        expect(p.errors).toEqual([]);
      } finally {
        await p.close();
      }
    }

    describeWithFullChromium('[LTI-012] played in full Chromium', (browser) => {
      it.each(['H5P.Column 1.22', 'H5P.Column 1.18'])(
        '[LTI-012][H5P-005][PROD-019] two tasks of %s, one before and one after a break, give one result',
        async (library) => {
          await inColumn(
            browser(),
            [multiChoice(), multiChoice()],
            async (p) => {
              // Act
              await answerMultiChoice(pieceAt(p.frame(), 0), false);
              await p.until('the first answer', subSent('answered'));
              await takeBreak(p, server);
              await answerMultiChoice(pieceAt(p.frame(), 1));
              // Assert
              expect(await scored(p)).toEqual(['visit 2: 1/2']);
              // Assert: «Ting å sjå på att» knows this visit's answer only, and does not say that all was right
              expect(await p.frame().locator('.hvl-review:visible').count()).toBe(0);
            },
            library,
          );
        },
        PLAY_MS,
      );

      it(
        '[LTI-012][H5P-005] a set and a Summary finished before the break count with their own points after it',
        async () => {
          await inColumn(browser(), [singleChoiceSet(2), summary(3), multiChoice()], async (p) => {
            // Act
            await answerSet(pieceAt(p.frame(), 0), ['rett ein', 'rett to']);
            await answerSummary(pieceAt(p.frame(), 1), ['rett ein', 'gale to', 'rett to', 'rett tre']);
            await p.quiet();
            await takeBreak(p, server);
            await answerMultiChoice(pieceAt(p.frame(), 2));
            // Assert: 2 of 2, 2 of 3 and 1 of 1
            expect(await scored(p)).toEqual(['visit 2: 5/6']);
          });
        },
        PLAY_MS,
      );

      it(
        '[LTI-012][H5P-005] opening a finished activity sends no result; one task done again gives one',
        async () => {
          await inColumn(browser(), [presentation([multiChoice()]), multiChoice()], async (p) => {
            // Arrange: finished, with the presentation left on its summary slide
            await answerMultiChoice(pieceAt(p.frame(), 0).locator('.h5p-current'));
            await nextSlide(pieceAt(p.frame(), 0));
            await answerMultiChoice(pieceAt(p.frame(), 1), false);
            await scored(p);
            // Act: the presentation repeats its own result as it opens, before the learner has done anything
            await takeBreak(p, server);
            const onOpening = ownResults(p);
            const repeated = p.statements.filter((s) => s.view === 2).filter(subSent('completed'));
            p.step('again');
            await pressCheck(pieceAt(p.frame(), 1));
            // Assert
            expect(repeated).toHaveLength(1);
            expect(onOpening).toEqual(['visit 1: 1/2']);
            expect(await scored(p)).toEqual(['visit 1: 1/2', 'visit 2: 1/2']);
          });
        },
        PLAY_MS,
      );

      it(
        '[LTI-012] a set that counts an answer twice after a break gives no result above its maximum; taken again, it counts',
        async () => {
          await inColumn(browser(), [multiChoice(), singleChoiceSet(2, false)], async (p) => {
            // Arrange: left after an answer and before «Neste», the set asks the same question again
            const set = () => pieceAt(p.frame(), 1);
            await answerMultiChoice(pieceAt(p.frame(), 0), false);
            await set().locator('.h5p-sc-current-slide .h5p-sc-alternative', { hasText: 'rett ein' }).click();
            await takeBreak(p, server);
            // Act
            await answerSet(set(), ['rett ein', 'rett to'], true);
            const total = await p.until('the set’s own result', subSent('completed'));
            await p.quiet();
            const withTooMany = ownResults(p);
            await set().getByRole('button', { name: /Prøv/ }).first().click();
            await answerSet(set(), ['rett ein', 'rett to'], true);
            // Assert
            expect(total.statement.result?.score).toMatchObject({ raw: 3, max: 2 });
            expect(withTooMany).toEqual([]);
            expect(await scored(p)).toEqual(['visit 2: 2/3']);
          });
        },
        PLAY_MS,
      );

      it(
        '[LTI-012][PROD-013] a result from an earlier version of the activity is not used; «Sjekk» gives a new one',
        async () => {
          await inColumn(browser(), [multiChoice(), multiChoice()], async (p) => {
            // Arrange: a save that corrects an answer key raises the version and keeps the state (D-137)
            await answerMultiChoice(pieceAt(p.frame(), 0));
            await p.until('the first answer', subSent('answered'));
            await takeBreak(p, server);
            await server.tb.db.h5PContent.update({
              where: { id: p.contentId },
              data: { version: { increment: 1 } },
            });
            // Act
            await takeBreak(p, server);
            await answerMultiChoice(pieceAt(p.frame(), 1));
            await p.until('the second answer', subSent('answered'));
            await p.quiet();
            const withoutTheFirst = ownResults(p);
            await pressCheck(pieceAt(p.frame(), 0));
            // Assert
            expect(withoutTheFirst).toEqual([]);
            expect(await scored(p)).toEqual(['visit 3: 2/2']);
          });
        },
        PLAY_MS,
      );
    });
  });
});
