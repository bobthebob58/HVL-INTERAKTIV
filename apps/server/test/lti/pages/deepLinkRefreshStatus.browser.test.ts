/**
 * Browser tests for what the picker's update status says over several updates (D-201), with the real page, scripts
 * and policy: an automatic update that finds nothing leaves the last message in place, so the teacher can still read
 * which activity was chosen; a press of «Oppdater lista» while an automatic update runs is answered by that update,
 * with one request; the same message twice is emptied first, so a screen reader hears it again; and that repeat, which
 * comes a moment later, never overwrites a newer message or shows again after a press.
 *
 * Spec: UD-013, LTI-005
 */
import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { t } from '../../../src/i18n/translate.js';
import { describeWithBrowser } from '../../support/browser.js';
import { closeLoopbackServers } from '../../support/loopbackServers.js';
import {
  holdListAnswers,
  published,
  startPickerStub,
  type PickerStubState,
} from '../../support/pickerRefreshStub.js';

const ACTIVITY_A = published('a1', 'Brøkar');
const NEW = published('n1', 'Laga i fana');

describeWithBrowser(
  '[UD-013] what the picker’s update status says over several updates, in Chromium',
  (browser) => {
    let base: string;
    let state: PickerStubState;
    const pages: Page[] = [];
    beforeAll(async () => {
      ({ base, state } = await startPickerStub());
    });
    afterEach(async () => {
      await Promise.all(pages.splice(0).map((page) => page.close()));
      state.releaseList();
      state.listRequests.length = 0;
    });
    afterAll(async () => {
      await closeLoopbackServers();
    });

    /**
     * Opens the picker with `page` listed and the list route answering `list`. The page counts the answers it has
     * read (`window.hvliAnswers`) and keeps every text the status has had (`window.hvliSaid`).
     */
    const openPicker = async (page: typeof state.page, list: typeof state.list): Promise<Page> => {
      state.page = page;
      state.list = list;
      const tab = await browser().newPage();
      pages.push(tab);
      await tab.goto(`${base}/lti/deeplink?ltik=test-ltik`);
      await tab.evaluate(() => {
        const record = window as unknown as { hvliAnswers: number; hvliSaid: string[] };
        Object.assign(window, { hvliAnswers: 0, hvliSaid: [] });
        const status = document.getElementById('deep-link-refresh-status') as HTMLElement;
        new MutationObserver(() => record.hvliSaid.push(status.textContent ?? '')).observe(status, {
          childList: true,
          characterData: true,
          subtree: true,
        });
        const original = window.fetch.bind(window);
        // WHY: the script reads the answer, then merges it in the same turn; counting the read tells the test when.
        window.fetch = async (...args: Parameters<typeof fetch>) => {
          const response = await original(...args);
          const read = response.json.bind(response);
          response.json = async () => {
            const body: unknown = await read();
            record.hvliAnswers += 1;
            return body;
          };
          return response;
        };
      });
      return tab;
    };
    /** Waits until the page has read `count` answers of the list route. */
    const answered = (tab: Page, count: number) =>
      tab.waitForFunction((n) => (window as unknown as { hvliAnswers: number }).hvliAnswers === n, count, {
        timeout: 15_000,
      });
    /** The page comes back after the teacher used the link, as when they return to the Canvas tab. */
    const comeBack = (tab: Page) => tab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    const arm = (tab: Page) =>
      tab.evaluate(() =>
        document.querySelector('a[data-create-link]')?.dispatchEvent(new MouseEvent('auxclick')),
      );
    const status = (tab: Page) => tab.textContent('#deep-link-refresh-status');
    /** The page's timers wait until `runHeld` runs them, so the moment of a delayed write is the test's to choose. */
    const holdTimers = (tab: Page) =>
      tab.evaluate(() => {
        const held: Array<(() => void) | null> = [];
        Object.assign(window, {
          hvliHeld: held,
          setTimeout: (run: () => void) => held.push(run),
          clearTimeout: (id: number) => void (held[id - 1] = null),
        });
      });
    const runHeld = (tab: Page) =>
      tab.evaluate(() =>
        (window as unknown as { hvliHeld: Array<(() => void) | null> }).hvliHeld.forEach((run) => run?.()),
      );
    /** Two automatic updates that each find another title: the second «the list changed» waits as a repeat. */
    const repeatPending = async (tab: Page): Promise<void> => {
      await arm(tab);
      await comeBack(tab);
      await answered(tab, 1);
      await holdTimers(tab);
      state.list = [published('a1', 'Brøkar 3')];
      await comeBack(tab);
      await answered(tab, 2);
    };
    const chosenMessage = t('deepLink.refresh.chosen', { title: NEW.title }, 'nn');

    it('[UD-013] coming back to an unchanged list leaves the message that names the chosen activity', async () => {
      // Arrange: the first return finds the new activity and chooses it
      const tab = await openPicker([ACTIVITY_A], [NEW, ACTIVITY_A]);
      await arm(tab);
      await comeBack(tab);
      await answered(tab, 1);
      // Act: the teacher clicks elsewhere and comes back; nothing changed
      await comeBack(tab);
      await answered(tab, 2);
      // Assert
      expect(await status(tab)).toBe(chosenMessage);
      expect(await tab.isChecked('#activity-n1')).toBe(true);
    }, 30_000);

    it('[UD-013] a press while an automatic update runs is answered by it, with one request', async () => {
      // Arrange: the automatic update is held and finds nothing new
      const tab = await openPicker([ACTIVITY_A], [ACTIVITY_A]);
      await arm(tab);
      const release = holdListAnswers(state);
      await comeBack(tab);
      await expect.poll(() => state.listRequests.length, { timeout: 15_000 }).toBe(1);
      // Act: the teacher presses while it runs; then it answers
      await tab.click('#deep-link-refresh');
      release();
      await answered(tab, 1);
      // Assert
      expect(await status(tab)).toBe(t('deepLink.refresh.unchanged', {}, 'nn'));
      expect(state.listRequests).toHaveLength(1);
    }, 30_000);

    it('[UD-013] the same message twice is emptied first, so it is read out again', async () => {
      // Arrange: two automatic updates, each with another activity renamed: «the list changed» both times
      const tab = await openPicker([ACTIVITY_A], [published('a1', 'Brøkar 2')]);
      await arm(tab);
      await comeBack(tab);
      await answered(tab, 1);
      state.list = [published('a1', 'Brøkar 3')];
      // Act
      await comeBack(tab);
      await answered(tab, 2);
      await tab.waitForFunction(
        () => (window as unknown as { hvliSaid: string[] }).hvliSaid.length >= 3,
        undefined,
        { timeout: 15_000 },
      );
      // Assert
      const updated = t('deepLink.refresh.updated', {}, 'nn');
      expect(await tab.evaluate(() => (window as unknown as { hvliSaid: string[] }).hvliSaid)).toEqual([
        updated,
        '',
        updated,
      ]);
    }, 30_000);

    it('[UD-013] a newer message is not overwritten by the repeat of an older one', async () => {
      // Arrange: «the list changed» is due again
      const tab = await openPicker([ACTIVITY_A], [published('a1', 'Brøkar 2')]);
      await repeatPending(tab);
      // Act: the next update finds the activity just made, and only then the repeat's moment comes
      state.list = [NEW, published('a1', 'Brøkar 3')];
      await comeBack(tab);
      await answered(tab, 3);
      await runHeld(tab);
      // Assert
      expect(await status(tab)).toBe(chosenMessage);
    }, 30_000);

    it('[UD-013] after a press, the repeat of an older message does not show while the answer is awaited', async () => {
      // Arrange: «the list changed» is due again; the next answer is held
      const tab = await openPicker([ACTIVITY_A], [published('a1', 'Brøkar 2')]);
      await repeatPending(tab);
      const release = holdListAnswers(state);
      // Act
      await tab.click('#deep-link-refresh');
      await runHeld(tab);
      const whileWaiting = await status(tab);
      release();
      await answered(tab, 3);
      // Assert
      expect(whileWaiting).toBe('');
      expect(await status(tab)).toBe(t('deepLink.refresh.unchanged', {}, 'nn'));
    }, 30_000);
  },
);
