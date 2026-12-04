/**
 * Browser tests for when the picker asks for its list again, and how (D-201), with the real page, scripts and
 * policy: only after the «Lag ny aktivitet» link was used does the page's return (visible again, or focused) ask;
 * one request at a time; the ltik goes as a Bearer token and nowhere else; an answer that is not the list region is
 * refused and said to have failed; and a list that was empty can be chosen from after an update.
 *
 * Spec: LTI-005, LTI-003, UD-013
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

describeWithBrowser('[LTI-005] when the picker updates its list, in Chromium', (browser) => {
  let base: string;
  let state: PickerStubState;
  const pages: Page[] = [];
  beforeAll(async () => {
    ({ base, state } = await startPickerStub());
  });
  afterEach(async () => {
    await Promise.all(pages.splice(0).map((page) => page.close()));
    state.listBody = undefined;
    state.releaseList();
    state.listRequests.length = 0;
  });
  afterAll(async () => {
    await closeLoopbackServers();
  });

  const openPicker = async (page: typeof state.page, list: typeof state.list): Promise<Page> => {
    state.page = page;
    state.list = list;
    const tab = await browser().newPage();
    pages.push(tab);
    await tab.goto(`${base}/lti/deeplink?ltik=test-ltik`);
    return tab;
  };
  /** The page comes back: visible again and focused, as when the teacher returns to the Canvas tab. */
  const comeBack = (tab: Page) =>
    tab.evaluate(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('focus'));
    });
  /** Counts the page's calls of `fetch` in `window.hvliFetches`; the refresh script calls it when it asks. */
  const countFetches = (tab: Page) =>
    tab.evaluate(() => {
      const original = window.fetch.bind(window);
      Object.assign(window, { hvliFetches: 0 });
      window.fetch = (...args: Parameters<typeof fetch>) => {
        (window as unknown as { hvliFetches: number }).hvliFetches += 1;
        return original(...args);
      };
    });
  /** Uses the box's link as a teacher does; the new tab is closed again. */
  const useLink = async (tab: Page, button: 'left' | 'middle' = 'left') => {
    // WHY: a middle click may open a background tab or none, as the browser decides; the click is what counts.
    const opened = tab
      .context()
      .waitForEvent('page', { timeout: 5_000 })
      .catch(() => undefined);
    await tab.click('a[data-create-link]', { button });
    await (await opened)?.close();
  };

  it('[LTI-005] coming back asks for nothing until the link was used, then once', async () => {
    // Arrange
    const tab = await openPicker([ACTIVITY_A], [published('n1', 'Laga i fana'), ACTIVITY_A]);
    await countFetches(tab);
    // Act: the script asks at once when it asks at all, so the page's count after coming back is final
    await comeBack(tab);
    const beforeLink = await tab.evaluate(() => (window as { hvliFetches?: number }).hvliFetches);
    await useLink(tab);
    state.listRequests.length = 0;
    const release = holdListAnswers(state);
    await comeBack(tab);
    await comeBack(tab);
    release();
    // Assert
    await tab.waitForSelector('#activity-n1');
    expect(beforeLink).toBe(0);
    expect(state.listRequests).toHaveLength(1);
  }, 30_000);

  it('[LTI-005] a middle click on the link counts as using it', async () => {
    // Arrange
    const tab = await openPicker([ACTIVITY_A], [published('n1', 'Laga i fana'), ACTIVITY_A]);
    await useLink(tab, 'middle');
    // Act
    await comeBack(tab);
    // Assert
    await tab.waitForSelector('#activity-n1');
  }, 30_000);

  it('[LTI-003] asks with the ltik as a Bearer token only: no address, no cookie', async () => {
    // Arrange
    const tab = await openPicker([ACTIVITY_A], [ACTIVITY_A]);
    // Act
    await tab.click('#deep-link-refresh');
    await expect.poll(() => state.listRequests.length, { timeout: 15_000 }).toBe(1);
    // Assert
    expect(state.listRequests[0]).toEqual({
      authorization: 'Bearer test-ltik',
      cookie: undefined,
      url: '/lti/deeplink/list',
    });
    expect(tab.url()).toBe(`${base}/lti/deeplink`);
  }, 30_000);

  it.each([
    [
      'an answer that is not the list region',
      200,
      { html: '<div id="elsewhere"><form id="deep-link-form"></form></div>' },
    ],
    ['an answer without the region', 200, { html: 42 }],
    ['a refusal', 403, { errorCode: 'hvl:deep-link-not-allowed' }],
  ])(
    '[LTI-005] %s leaves the list as it was and says the update failed',
    async (_name, status, body) => {
      // Arrange
      const tab = await openPicker([ACTIVITY_A], []);
      const region = await tab.innerHTML('#deep-link-list');
      state.listBody = { status, body };
      // Act
      await tab.click('#deep-link-refresh');
      // Assert
      await tab.waitForFunction(
        () => document.getElementById('deep-link-refresh-status')?.textContent !== '',
      );
      expect(await tab.textContent('#deep-link-refresh-status')).toBe(t('deepLink.refresh.failed', {}, 'nn'));
      expect(await tab.innerHTML('#deep-link-list')).toBe(region);
      expect(await tab.locator('#elsewhere').count()).toBe(0);
    },
    30_000,
  );

  it('[LTI-005] a list that was empty can be chosen from after an update, with focus kept on the button', async () => {
    // Arrange
    const tab = await openPicker([], [published('n1', 'Laga i fana')]);
    // Act
    await tab.click('#deep-link-refresh');
    await tab.waitForSelector('#activity-n1:checked');
    const focused = await tab.evaluate(() => document.activeElement?.id);
    await tab.click('#deep-link-form button[type="submit"]');
    // Assert
    await expect.poll(() => state.chosen, { timeout: 15_000 }).toEqual([{ contentIds: ['n1'] }]);
    expect(focused).toBe('deep-link-refresh');
  }, 30_000);
});
