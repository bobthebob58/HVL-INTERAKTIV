/**
 * Browser tests for what the picker's list update keeps of the teacher's choice (D-201), with the real page, scripts
 * and policy: an activity the teacher chose stays chosen when the server's list no longer holds it (the list holds
 * the newest 200, so a new activity can push the oldest out), and nothing is chosen for them instead; it stays when
 * the server's answer has no activities at all, with its form; and the error summary's «nothing chosen» link still
 * takes focus to the first choice after an update rebuilt it, or to the first one that can be chosen when it is gone.
 *
 * Spec: LTI-005, UD-013
 */
import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { describeWithBrowser } from '../../support/browser.js';
import { closeLoopbackServers } from '../../support/loopbackServers.js';
import { draft, published, startPickerStub, type PickerStubState } from '../../support/pickerRefreshStub.js';

const ACTIVITY_A = published('a1', 'Brøkar');
const ACTIVITY_B = published('b1', 'Desimaltal');

describeWithBrowser(
  '[LTI-005] what the picker’s list update keeps of the teacher’s choice, in Chromium',
  (browser) => {
    let base: string;
    let state: PickerStubState;
    const pages: Page[] = [];
    beforeAll(async () => {
      ({ base, state } = await startPickerStub());
    });
    afterEach(async () => {
      await Promise.all(pages.splice(0).map((page) => page.close()));
    });
    afterAll(async () => {
      await closeLoopbackServers();
    });

    /** Opens the picker with `page` listed; the list route will answer `list`. */
    const openPicker = async (page: typeof state.page, list: typeof state.list): Promise<Page> => {
      state.page = page;
      state.list = list;
      const tab = await browser().newPage();
      pages.push(tab);
      await tab.goto(`${base}/lti/deeplink?ltik=test-ltik`);
      return tab;
    };
    /** Presses «Oppdater lista» by script, so focus stays where it is, and waits until the status says something. */
    const update = async (tab: Page): Promise<void> => {
      const before = state.listRequests.length;
      await tab.evaluate(() => document.getElementById('deep-link-refresh')?.click());
      await expect.poll(() => state.listRequests.length, { timeout: 15_000 }).toBe(before + 1);
      await tab.waitForFunction(
        () => document.getElementById('deep-link-refresh-status')?.textContent !== '',
      );
    };
    /** The chosen activities, in the list's order. */
    const chosen = (tab: Page) =>
      tab.$$eval('#deep-link-list input[name=contentId]:checked', (inputs) =>
        inputs.map((input) => (input as HTMLInputElement).value),
      );

    it('[LTI-005] a chosen activity the server no longer lists stays chosen, and nothing new is chosen', async () => {
      // Arrange: the teacher chose the oldest activity; the new one pushes it out of the server's list
      const tab = await openPicker([ACTIVITY_B, ACTIVITY_A], [published('n1', 'Laga i fana'), ACTIVITY_B]);
      await tab.check('#activity-a1');
      // Act
      await update(tab);
      // Assert
      expect(await chosen(tab)).toEqual(['a1']);
      expect(await tab.locator('#activity-n1').count()).toBe(1);
      expect(await tab.textContent('label[for="activity-a1"]')).toBe('Brøkar');
    }, 30_000);

    it('[UD-013] after an update rebuilt the first choice, the summary’s link still takes focus to it', async () => {
      // Arrange: «Legg inn i Canvas» with nothing chosen; then the first activity is renamed and the list updated
      const tab = await openPicker(
        [ACTIVITY_A, ACTIVITY_B],
        [published('a1', 'Brøkar, ny tittel'), ACTIVITY_B],
      );
      await tab.click('#deep-link-form button[type="submit"]');
      await tab.waitForSelector('#deep-link-error a');
      await update(tab);
      // Act
      await tab.click('#deep-link-error a');
      // Assert
      expect(await tab.textContent('label[for="activity-a1"]')).toBe('Brøkar, ny tittel');
      expect(await tab.evaluate(() => document.activeElement?.id)).toBe('activity-a1');
    }, 30_000);

    it('[LTI-005] a chosen activity stays chosen, with its form, when the server answers that there are none', async () => {
      // Arrange: the teacher chose one; meanwhile every activity was archived in the other tab
      const tab = await openPicker([ACTIVITY_A, ACTIVITY_B], []);
      await tab.check('#activity-a1');
      // Act
      await update(tab);
      // Assert
      expect(await chosen(tab)).toEqual(['a1']);
      expect(await tab.locator('#deep-link-list li').count()).toBe(1);
      expect(await tab.locator('#deep-link-form button[type="submit"]').count()).toBe(1);
    }, 30_000);

    it('[UD-013] when the first choice is gone, the summary’s link takes focus to the first that can be chosen', async () => {
      // Arrange: «Legg inn i Canvas» with nothing chosen; then the first activity goes, and a draft comes first
      const tab = await openPicker([ACTIVITY_A, ACTIVITY_B], [draft('d1', 'Under arbeid'), ACTIVITY_B]);
      await tab.click('#deep-link-form button[type="submit"]');
      await tab.waitForSelector('#deep-link-error a');
      await update(tab);
      // Act
      await tab.click('#deep-link-error a');
      // Assert
      expect(await tab.locator('#activity-a1').count()).toBe(0);
      expect(await tab.evaluate(() => document.activeElement?.id)).toBe('activity-b1');
    }, 30_000);
  },
);
