/**
 * Browser tests of «Minnespel» (H5P.MemoryGame 1.3) inside a «Kolonne», as D-204 offers it: saved through the
 * editor, a learner plays it to the end with the keyboard alone; H5P then reports the finished game with full score
 * for the piece and the «Kolonne», and «Ting å sjå på att» says all was right. The game fetches nothing from another
 * origin, the page policy refuses nothing, and the page throws no error.
 *
 * Spec: H5P-002, UD-030, PROD-019, DATA-011
 */
import type { Browser, BrowserContext, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { recordRequests, thirdPartyRequests, type RequestLog } from '../../a11y/support/motionAndNetwork.js';
import { asAccountUser } from '../../src/h5p/HvlH5pUser.js';
import { describeWithBrowser } from '../support/browser.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { describeWithServices } from '../support/services.js';
import { memoryGameActivity } from './support/memoryGameActivity.js';
import { playByKeyboard } from './support/memoryGamePlay.js';

const PLAY_MS = 90_000;

/** An open game with what it recorded. */
interface OpenGame {
  readonly context: BrowserContext;
  readonly page: Page;
  readonly requests: RequestLog;
  readonly errors: string[];
}

/** Opens the game as a new learner, recording requests and H5P's statements from the first load. */
async function openGame(browser: Browser, server: RealTypesServer, id: string): Promise<OpenGame> {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  // WHY: H5P keeps a learner's progress, so each run is a new learner who meets a fresh game.
  const learner = await server.tb.actor('learner');
  await context.setExtraHTTPHeaders({ [learner.header[0]]: learner.header[1] });
  const requests = recordRequests(context);
  await context.addInitScript(() => {
    const w = window as unknown as {
      __statements?: object[];
      H5P?: {
        externalDispatcher?: { on(type: string, f: (e: { data: { statement: object } }) => void): void };
      };
    };
    w.__statements = [];
    const listen = () => {
      if (!w.H5P?.externalDispatcher) return void setTimeout(listen, 20);
      w.H5P.externalDispatcher.on('xAPI', (e) => w.__statements?.push(e.data.statement));
    };
    listen();
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${server.base}/h5p/play/${id}`);
  await page.locator('.h5p-memory-wrap').first().waitFor();
  return { context, page, requests, errors };
}

/** H5P's statements so far, as `root|piece verb[ raw/max]`. */
const statements = (page: Page) =>
  page.evaluate(() =>
    ((window as unknown as { __statements: object[] }).__statements ?? []).map((s) => {
      const st = s as {
        verb: { display: Record<string, string> };
        object: { id: string };
        result?: { score?: { raw: number; max: number } };
      };
      const where = st.object.id.includes('subContentId=') ? 'piece' : 'root';
      const score = st.result?.score ? ` ${st.result.score.raw}/${st.result.score.max}` : '';
      return `${where} ${st.verb.display['en-US']}${score}`;
    }),
  );

describeWithServices('«Minnespel» inside a «Kolonne» (D-204)', () => {
  describeWithRealPackages('[H5P-002] Memory Game from the «Kolonne» seed package', () => {
    let server: RealTypesServer;
    let id = '';
    beforeAll(async () => {
      server = await openRealTypesServer();
      id = await memoryGameActivity(server.tb, asAccountUser(server.author.actor));
    }, 180_000);
    afterAll(() => server?.close());

    describeWithBrowser('[H5P-002] in Chromium', (browser) => {
      it(
        '[H5P-002][UD-030] a learner finds every pair with the keyboard alone; H5P reports the finished game',
        async () => {
          // Arrange
          const game = await openGame(browser(), server, id);
          // Act
          const played = await playByKeyboard(game.page, game.page);
          await game.page.locator('.hvl-review').waitFor();
          const review = (await game.page.locator('.hvl-review').innerText()).replace(/\s+/g, ' ').trim();
          // Assert: four turns, then the piece and the «Kolonne» complete with full score
          expect(played).toEqual({ matched: 4, cards: 4 });
          await expect
            .poll(() => statements(game.page))
            .toEqual([
              'piece attempted',
              'piece interacted',
              'piece interacted',
              'piece interacted',
              'piece interacted',
              'root progressed',
              'piece completed 1/1',
              'root completed 1/1',
            ]);
          expect(review).toBe('Ting å sjå på att Alt var rett denne gongen.');
          expect(game.errors).toEqual([]);
          await game.context.close();
        },
        PLAY_MS,
      );

      it(
        '[DATA-011] the game fetches nothing from another origin, and the page policy refuses nothing',
        async () => {
          // Arrange
          const game = await openGame(browser(), server, id);
          // Act
          await playByKeyboard(game.page, game.page);
          await game.page.locator('.hvl-review').waitFor();
          // Assert
          expect(thirdPartyRequests(game.requests, { base: server.base, filesBase: server.base })).toEqual(
            [],
          );
          expect(game.requests.refused).toEqual([]);
          expect(game.errors).toEqual([]);
          await game.context.close();
        },
        PLAY_MS,
      );
    });
  });
});
