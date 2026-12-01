/**
 * Browser integration test of the xAPI bridge on a page that is hidden and then discarded without `pagehide`, as a
 * phone does when its owner switches app or locks the screen (D-177): the learner's answer still reaches the server.
 *
 * Why: headless Chromium never hides a page and does not freeze a visible one, so the page is told it is hidden and
 *      its renderer is then crashed, which skips `pagehide` as a discarded page does. The bridge's 2-second timer is
 *      slowed, so only the flush on the hide can have sent the answer. To run it on a slow network, slow the network
 *      (CDP `Network.emulateNetworkConditions`): Playwright's request interception (`route`) holds the flush in the
 *      crashed page, where a real browser sends it on (as for the unloading frame in xapiBridge.browser.int.test.ts).
 * Spec: LTI-010, H5P-009
 */
import type { BrowserContext } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithFullChromium } from '../support/fullChromium.js';
import type { TestActor } from '../support/httpTestbed.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { describeWithServices } from '../support/services.js';
import {
  ACTOR_COOKIE,
  describeItems,
  itemsFrom,
  recordXapiBatches,
  waitForStatements,
  type ReceivedBatch,
} from './support/xapiBridgeEndpoint.js';
import { CHECK } from './support/xapiLearnerQuestions.js';

const PLAY_MS = 90_000;

/** The part of H5P's global the test listens on. */
interface H5pWindow {
  readonly externalDispatcher: { on(name: 'xAPI', listener: (event: { getVerb(): string }) => void): void };
}

/** A context whose pages run the bridge's 2-second timer once an hour, and that names the learner by a cookie too. */
async function slowTickContext(context: BrowserContext, server: RealTypesServer, learner: TestActor) {
  await context.setExtraHTTPHeaders({ [learner.header[0]]: learner.header[1] });
  // WHY: a keepalive request may leave without the test person's header; the cookie names the person as well.
  await context.addCookies([{ name: ACTOR_COOKIE, value: learner.header[1], url: server.base }]);
  await context.addInitScript(() => {
    const every = window.setInterval.bind(window);
    window.setInterval = ((handler: TimerHandler, ms?: number, ...rest: unknown[]) =>
      every(handler, ms === 2000 ? 3_600_000 : ms, ...rest)) as typeof window.setInterval;
  });
}

describeWithServices('[LTI-010] the xAPI bridge on a page that is hidden', () => {
  describeWithRealPackages('[LTI-010] with the real MultiChoice', () => {
    let server: RealTypesServer;
    let received: ReceivedBatch[];
    beforeAll(async () => {
      server = await openRealTypesServer();
      received = recordXapiBatches(server);
    }, 180_000);
    afterAll(() => server?.close());

    describeWithFullChromium('[LTI-010] played in full Chromium', (browser) => {
      it(
        '[LTI-010] an answer reaches the server from a page that is hidden and then discarded without pagehide',
        async () => {
          // Arrange
          const learner = await server.tb.actor('learner', {
            urlToken: { name: 'csrf', value: 'csrf-hidden' },
          });
          const context = await browser().newContext();
          await slowTickContext(context, server, learner);
          const page = await context.newPage();
          const contentId = server.ids.get('H5P.MultiChoice') ?? '';
          try {
            await page.goto(`${server.base}/h5p/play/${contentId}`);
            await page.evaluate(() => {
              const h5p = (window as { H5P?: H5pWindow }).H5P;
              h5p?.externalDispatcher.on('xAPI', (event) => {
                if (event.getVerb() === 'answered') (window as { answered?: boolean }).answered = true;
              });
            });
            await page.locator('.h5p-answer').nth(0).click();
            await page.locator(CHECK).first().click();
            await page.waitForFunction(() => (window as { answered?: boolean }).answered === true);
            // Act: the phone hides the page, then discards it once the flush has left; no pagehide
            const flush = page.waitForRequest(
              (request) => request.method() === 'POST' && /\/api\/h5p\/xapi$/.test(request.url()),
            );
            await page.evaluate(() => {
              Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
              document.dispatchEvent(new Event('visibilitychange'));
            });
            await flush;
            const cdp = await context.newCDPSession(page);
            const crashed = page.waitForEvent('crash');
            // WHY: the crash ends the page before CDP can answer, so the command's own promise never settles.
            void cdp.send('Page.crash').catch(() => undefined);
            await crashed;
            await waitForStatements(received, learner, 2);
            // Assert
            expect(describeItems(itemsFrom(received, learner), contentId)).toEqual([
              'attempted root 1',
              'answered root 1',
            ]);
          } finally {
            await context.close();
          }
        },
        PLAY_MS,
      );
    });
  });
});
