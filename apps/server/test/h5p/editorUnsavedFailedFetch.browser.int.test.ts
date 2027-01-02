/**
 * Browser test of unsaved work in a form for which one content type could not be fetched (D-248), in H5P's real editor:
 * either the request for a Question Set's Fill in the Blanks is cut off, or its answer comes and the scripts it names
 * do not. H5P goes on waiting as long as the page is open. A picture that the author uploads straight away, or an answer
 * dragged to another place, without typing anything, still makes the browser ask: at once, and when the ten seconds have
 * passed in which something more could have come.
 *
 * Spec: UD-006, H5P-006
 */
import type { Route } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { settled } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { describeWithBrowser } from '../support/browser.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { leave, reload } from '../support/leavingPage.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';
import { BLANKS_ASKED_FOR, dragAnswer, openUnfinished, uploadPicture } from '../support/unfinishedForm.js';

/** The scripts of Fill in the Blanks itself. */
const BLANKS_SCRIPTS = /\/H5P\.Blanks-[^/]+\/.*\.js/;
/** WHY: absence. Only time passes while H5P waits in vain; the page waits ten seconds and then reads the form twice. */
const WAITED_IN_VAIN_MS = 13_000;
const cutOff = (route: Route): Promise<void> => route.abort();

/** Runs in H5P's frame: the content types H5P asked for and has no answer for, and those whose scripts have not run. */
function neverCame(): { noAnswer: string[]; noScripts: string[] } | null {
  type Namespace = { $: { active: number }; libraryCache: object; libraryLoaded: Record<string, boolean> };
  const ns = (window as unknown as { H5PEditor: Namespace }).H5PEditor;
  const missing = Object.entries(ns.libraryCache).filter(([name]) => !ns.libraryLoaded[name]);
  const names = (answered: boolean) =>
    missing.filter(([, answer]) => (answer !== 0) === answered).map(([name]) => name);
  return ns.$.active > 0 ? null : { noAnswer: names(false), noScripts: names(true) };
}

describeWithServices('[UD-006] a form with a content type that never came', () => {
  describeWithRealPackages('[UD-006] of a Question Set', () => {
    let tb: HttpTestbed;
    let author: TestActor;
    let base: string;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author', { locale: 'nn' });
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    }, 120_000);

    describeWithBrowser('[UD-006] in Chromium', (browser) => {
      it('[UD-006] asks after an uploaded picture when the request for a content type has failed', async () => {
        // Arrange
        const { page, form } = await openUnfinished(
          { tb, author, base },
          browser(),
          BLANKS_ASKED_FOR,
          cutOff,
        );
        // WHY: other content types' scripts may still be on their way; the request has failed for good once they have run.
        const missing = await settled(async () => {
          const now = await form.evaluate(neverCame);
          return now?.noScripts.length === 0 ? now.noAnswer : null;
        }, 'the fetching');
        // Act
        await uploadPicture(page, form);
        const outcome = await leave(page, reload(page));
        // Assert
        expect(missing).toEqual([expect.stringContaining('H5P.Blanks')]);
        expect(outcome).toBe('asked');
        await page.context().close();
      }, 400_000);

      it.each([
        ['an uploaded picture', uploadPicture],
        ['a dragged answer', dragAnswer],
      ])(
        '[UD-006] asks after %s when a content type’s scripts never come, at once and later',
        async (_what, work) => {
          // Arrange
          const { page, form } = await openUnfinished(
            { tb, author, base },
            browser(),
            BLANKS_SCRIPTS,
            cutOff,
          );
          // Act
          await work(page, form);
          const atOnce = await leave(page, reload(page));
          await new Promise((resolve) => setTimeout(resolve, WAITED_IN_VAIN_MS));
          const missing = await form.evaluate(neverCame).catch(() => null);
          const later = await leave(page, reload(page));
          // Assert
          expect([atOnce, later]).toEqual(['asked', 'asked']);
          expect(missing?.noScripts).toEqual([expect.stringContaining('H5P.Blanks')]);
          await page.context().close();
        },
        400_000,
      );
    });
  });
});
