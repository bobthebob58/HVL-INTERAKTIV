/**
 * Browser tests for the picker's first moment (D-218): with its three scripts held back for about two seconds, each
 * control is pressed as soon as it shows, without waiting for any script, and still does what it does later: the
 * choice is sent with the ltik as a Bearer token and the page is not posted to itself; the formative-use notice
 * closes; the «Lag ny aktivitet» link is seen, so coming back asks for the list; «Oppdater lista» asks and answers;
 * and the ltik has left the address before anything shows. The server is ../../support/pickerPressStub.ts; presses
 * made while the page itself is still arriving are ./deepLinkPickerEarlyPress.browser.test.ts.
 *
 * Spec: LTI-005, LTI-003, PROD-011
 */
import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { DEEP_LINK_LIST_PATH, DEEP_LINK_RESPONSE_PATH } from '../../../src/lti/pages/deepLinkPickerPage.js';
import { describeWithBrowser } from '../../support/browser.js';
import { closeLoopbackServers } from '../../support/loopbackServers.js';
import { startPickerPressStub, type PickerPressStub } from '../../support/pickerPressStub.js';

/** How long each of the picker's scripts is held back. */
const HOLD_MS = 2_000;

describeWithBrowser('[LTI-005] the picker’s controls from the moment they show, in Chromium', (browser) => {
  let base: string;
  let stub: PickerPressStub;
  const pages: Page[] = [];
  const of = (method: string, path: string) => stub.of(method, path);
  beforeAll(async () => {
    stub = await startPickerPressStub();
    base = stub.base;
  });
  afterEach(async () => {
    await Promise.all(pages.splice(0).map((page) => page.close()));
    stub.reset();
  });
  afterAll(async () => {
    await closeLoopbackServers();
  });

  /** Opens the picker with its scripts held back, and returns as soon as the server's answer has begun to arrive. */
  const openPicker = async (): Promise<Page> => {
    const tab = await browser().newPage();
    pages.push(tab);
    await tab.route('**/static/lti/*.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, HOLD_MS));
      await route.continue().catch(() => undefined);
    });
    // WHY: 'commit', not 'load': a test that waited for the page to load would wait for the scripts too.
    await tab.goto(`${base}/lti/deeplink?ltik=test-ltik`, { waitUntil: 'commit' });
    return tab;
  };
  /** Waits until the picker's scripts have run and the document is parsed. */
  const scriptsRan = async (tab: Page) => {
    await tab.waitForFunction(() => 'hvliDeepLinkRefresh' in window, undefined, { timeout: 20_000 });
    await tab.waitForLoadState('domcontentloaded');
  };

  it('[LTI-005] the submit button sends the choice with the Bearer ltik, and the page is not posted to itself', async () => {
    // Arrange
    const tab = await openPicker();
    const ownPosts: string[] = [];
    tab.on('request', (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname === '/lti/deeplink')
        ownPosts.push(request.url());
    });
    // Act
    await tab.check('#activity-a1');
    await tab.click('#deep-link-form button[type="submit"]');
    // Assert: the stub refuses the choice, so the script shows the summary once it has the answer
    await expect.poll(() => of('POST', DEEP_LINK_RESPONSE_PATH).length, { timeout: 20_000 }).toBe(1);
    await tab.waitForSelector('#deep-link-errors:not([hidden])', { timeout: 20_000 });
    expect(of('POST', DEEP_LINK_RESPONSE_PATH)[0]?.authorization).toBe('Bearer test-ltik');
    expect(ownPosts).toEqual([]);
    expect(of('POST', '/lti/deeplink')).toEqual([]);
    expect(new URL(tab.url()).pathname).toBe('/lti/deeplink');
  }, 60_000);

  it('[PROD-011] the notice’s button hides the notice, moves focus to the heading and records the dismissal', async () => {
    // Arrange
    const tab = await openPicker();
    // Act
    await tab.click('#formative-notice button[data-notice-version]');
    // Assert
    await expect.poll(() => of('PUT', '/api/me/notices/formative-use').length, { timeout: 20_000 }).toBe(1);
    expect(of('PUT', '/api/me/notices/formative-use')[0]?.authorization).toBe('Bearer test-ltik');
    expect(await tab.locator('#formative-notice').isHidden()).toBe(true);
    expect(await tab.evaluate(() => document.activeElement?.tagName)).toBe('H1');
  }, 60_000);

  it('[LTI-005] the create link pressed at once is seen: coming back to the page asks for the list', async () => {
    // Arrange
    const tab = await openPicker();
    const opened = tab.context().waitForEvent('page', { timeout: 20_000 });
    // WHY: closing the tab may also focus the picker; while the first answer is held, one request at a time means
    //      that focus and the events below make one request, however they fall.
    const releaseList = stub.holdList();
    // Act
    await tab.click('a[data-create-link]');
    await (await opened).close();
    await scriptsRan(tab);
    await tab.evaluate(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('focus'));
    });
    // Assert
    await expect.poll(() => of('GET', DEEP_LINK_LIST_PATH).length, { timeout: 20_000 }).toBe(1);
    expect(of('GET', DEEP_LINK_LIST_PATH)[0]?.authorization).toBe('Bearer test-ltik');
    releaseList();
  }, 60_000);

  it('[LTI-005] «Oppdater lista» pressed at once asks for the list and writes the status', async () => {
    // Arrange
    const tab = await openPicker();
    // Act
    await tab.click('#deep-link-refresh');
    // Assert
    await expect.poll(() => of('GET', DEEP_LINK_LIST_PATH).length, { timeout: 20_000 }).toBe(1);
    await tab.waitForFunction(
      () => (document.getElementById('deep-link-refresh-status')?.textContent ?? '') !== '',
      undefined,
      { timeout: 20_000 },
    );
  }, 60_000);

  it('[LTI-003] the ltik has left the address by the time the first control shows', async () => {
    // Arrange
    const tab = await openPicker();
    // Act: the address read in the page at the first frame in which the button is drawn
    const address = await tab.waitForFunction(
      () => {
        const button = document.getElementById('deep-link-refresh');
        return button !== null && button.getBoundingClientRect().height > 0 ? window.location.href : false;
      },
      undefined,
      { polling: 'raf', timeout: 20_000 },
    );
    // Assert
    expect(await address.jsonValue()).toBe(`${base}/lti/deeplink`);
  }, 60_000);
});
