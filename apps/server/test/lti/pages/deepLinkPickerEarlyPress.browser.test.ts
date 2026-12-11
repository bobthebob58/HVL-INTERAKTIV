/**
 * Browser tests for presses made while the picker page is still arriving (D-218): the server sends the page up to the
 * form's closing tag and holds the rest, so the error summary, the box and the form show while the status region
 * after the form, and the end of the document, are still on their way. A press made then does what it does later,
 * once the rest has arrived: the choice is sent once with the ltik as a Bearer token and the page is not posted to
 * itself; «Oppdater lista» asks for the list and writes its status; the «Lag ny aktivitet» link is seen, so coming
 * back asks for the list. The server is ../../support/pickerPressStub.ts.
 *
 * Spec: LTI-005, LTI-003
 */
import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { DEEP_LINK_LIST_PATH, DEEP_LINK_RESPONSE_PATH } from '../../../src/lti/pages/deepLinkPickerPage.js';
import { describeWithBrowser } from '../../support/browser.js';
import { closeLoopbackServers } from '../../support/loopbackServers.js';
import { startPickerPressStub, type PickerPressStub } from '../../support/pickerPressStub.js';

describeWithBrowser(
  '[LTI-005] the picker’s controls pressed while the page is still arriving, in Chromium',
  (browser) => {
    let stub: PickerPressStub;
    const pages: Page[] = [];
    const of = (method: string, path: string) => stub.of(method, path);
    beforeAll(async () => {
      stub = await startPickerPressStub();
    });
    afterEach(async () => {
      await Promise.all(pages.splice(0).map((page) => page.close()));
      stub.reset();
    });
    afterAll(async () => {
      await closeLoopbackServers();
    });

    /**
     * Opens the picker with the rest of the page held back, and returns once the form has been drawn.
     * @returns The tab and the function that sends the rest of the page.
     */
    const openPicker = async (): Promise<{ tab: Page; sendRest: () => void }> => {
      const sendRest = stub.holdPage();
      const tab = await browser().newPage();
      pages.push(tab);
      await tab.goto(`${stub.base}/lti/deeplink?ltik=test-ltik`, { waitUntil: 'commit' });
      await tab.locator('#deep-link-form button[type="submit"]').waitFor({ timeout: 20_000 });
      return { tab, sendRest };
    };
    /** Whether the document is still being parsed, which shows a press came before the rest of the page. */
    const parsing = (tab: Page) => tab.evaluate(() => document.readyState === 'loading');

    it('[LTI-005] a submit before the rest arrives sends the choice once with the Bearer ltik, after it has arrived', async () => {
      // Arrange
      const { tab, sendRest } = await openPicker();
      const ownPosts: string[] = [];
      tab.on('request', (request) => {
        if (request.method() === 'POST' && new URL(request.url()).pathname === '/lti/deeplink')
          ownPosts.push(request.url());
      });
      await tab.check('#activity-a1');
      // Act
      await tab.click('#deep-link-form button[type="submit"]');
      const early = await parsing(tab);
      sendRest();
      // Assert: the stub refuses the choice, so the summary shows once the answer is in
      await tab.waitForSelector('#deep-link-errors:not([hidden])', { timeout: 20_000 });
      await tab.waitForLoadState('networkidle'); // WHY: a second send still on its way would be counted too
      expect(early).toBe(true);
      expect(of('POST', DEEP_LINK_RESPONSE_PATH).map((s) => s.authorization)).toEqual(['Bearer test-ltik']);
      expect(ownPosts).toEqual([]);
      expect(new URL(tab.url()).pathname).toBe('/lti/deeplink');
      expect(await tab.locator('#deep-link-form button[type="submit"]').isEnabled()).toBe(true);
    }, 60_000);

    it('[LTI-005] «Oppdater lista» pressed before the rest arrives asks for the list once it has, and writes the status', async () => {
      // Arrange
      const { tab, sendRest } = await openPicker();
      // Act
      await tab.click('#deep-link-refresh');
      const early = await parsing(tab);
      sendRest();
      // Assert
      await tab.waitForFunction(
        () => (document.getElementById('deep-link-refresh-status')?.textContent ?? '') !== '',
        undefined,
        { timeout: 20_000 },
      );
      expect(early).toBe(true);
      expect(of('GET', DEEP_LINK_LIST_PATH).map((s) => s.authorization)).toEqual(['Bearer test-ltik']);
    }, 60_000);

    it('[LTI-005] the create link pressed before the rest arrives is seen: coming back after it has asks for the list', async () => {
      // Arrange
      const { tab, sendRest } = await openPicker();
      const opened = tab.context().waitForEvent('page', { timeout: 20_000 });
      // WHY: while the first answer is held, one request at a time makes every way back (a real focus from closing
      //      the tab, and the events below) one request.
      const releaseList = stub.holdList();
      // Act
      await tab.click('a[data-create-link]');
      const early = await parsing(tab);
      await (await opened).close();
      sendRest();
      await tab.waitForLoadState('domcontentloaded');
      await tab.evaluate(() => {
        document.dispatchEvent(new Event('visibilitychange'));
        window.dispatchEvent(new Event('focus'));
      });
      // Assert
      await expect.poll(() => of('GET', DEEP_LINK_LIST_PATH).length, { timeout: 20_000 }).toBe(1);
      expect(early).toBe(true);
      expect(of('GET', DEEP_LINK_LIST_PATH)[0]?.authorization).toBe('Bearer test-ltik');
      releaseList();
    }, 60_000);
  },
);
