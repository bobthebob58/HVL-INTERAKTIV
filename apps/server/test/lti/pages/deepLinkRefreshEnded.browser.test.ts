/**
 * Browser tests for the picker's update when the visit from Canvas has ended (D-210), with the real page, scripts
 * and policy: the list route answers 401 or 403 then, and trying again cannot help. The status says that the visit
 * has ended and that the window is to be opened again from Canvas; the page stops asking on its own; a press of
 * «Oppdater lista» (Update the list) gets the same answer; every other failure keeps «Prøv igjen» (Try again).
 *
 * Spec: LTI-005, UD-013
 */
import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { t } from '../../../src/i18n/translate.js';
import { describeWithBrowser } from '../../support/browser.js';
import { closeLoopbackServers } from '../../support/loopbackServers.js';
import { published, startPickerStub, type PickerStubState } from '../../support/pickerRefreshStub.js';

const ACTIVITY_A = published('a1', 'Brøkar');
const ENDED = t('deepLink.refresh.ended', {}, 'nn');

describeWithBrowser(
  '[LTI-005] the picker’s update when the visit from Canvas has ended, in Chromium',
  (browser) => {
    let base: string;
    let state: PickerStubState;
    const pages: Page[] = [];
    beforeAll(async () => {
      ({ base, state } = await startPickerStub());
    });
    afterEach(async () => {
      await Promise.all(pages.splice(0).map((page) => page.close()));
      state.listBody = undefined;
      state.listRequests.length = 0;
    });
    afterAll(async () => {
      await closeLoopbackServers();
    });

    const openPicker = async (): Promise<Page> => {
      state.page = [ACTIVITY_A];
      state.list = [ACTIVITY_A];
      const tab = await browser().newPage();
      pages.push(tab);
      await tab.goto(`${base}/lti/deeplink?ltik=test-ltik`);
      return tab;
    };
    const statusText = (tab: Page) => tab.textContent('#deep-link-refresh-status');
    const said = (tab: Page) =>
      tab.waitForFunction(
        () => document.getElementById('deep-link-refresh-status')?.textContent !== '',
        null,
        {
          timeout: 15_000,
        },
      );

    it.each([
      [401, 'hvl:ltik-invalid'],
      [403, 'hvl:deep-link-not-allowed'],
    ])(
      '[LTI-005] a %s answer says the visit has ended and leaves the list as it was',
      async (status, errorCode) => {
        // Arrange
        const tab = await openPicker();
        const region = await tab.innerHTML('#deep-link-list');
        state.listBody = { status, body: { errorCode } };
        // Act
        await tab.click('#deep-link-refresh');
        await said(tab);
        // Assert
        expect(await statusText(tab)).toBe(ENDED);
        expect(await tab.innerHTML('#deep-link-list')).toBe(region);
      },
      30_000,
    );

    it('[LTI-005] any other failure still says to try again', async () => {
      // Arrange
      const tab = await openPicker();
      state.listBody = { status: 500, body: { errorCode: 'hvl:internal' } };
      // Act
      await tab.click('#deep-link-refresh');
      await said(tab);
      // Assert
      expect(await statusText(tab)).toBe(t('deepLink.refresh.failed', {}, 'nn'));
      expect(ENDED).not.toBe(t('deepLink.refresh.failed', {}, 'nn'));
    }, 30_000);

    it('[LTI-005] after the visit ended the page stops asking on its own, and a press gets the same answer', async () => {
      // Arrange: the link was used, so coming back would ask; the page counts its calls of `fetch`
      const tab = await openPicker();
      state.listBody = { status: 401, body: { errorCode: 'hvl:ltik-invalid' } };
      await tab.evaluate(() => {
        const original = window.fetch.bind(window);
        Object.assign(window, { hvliFetches: 0 });
        window.fetch = (...args: Parameters<typeof fetch>) => {
          (window as unknown as { hvliFetches: number }).hvliFetches += 1;
          return original(...args);
        };
        const link = document.querySelector('a[data-create-link]') as HTMLAnchorElement;
        link.addEventListener('click', (event) => event.preventDefault());
        link.click();
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await said(tab);
      expect(await statusText(tab)).toBe(ENDED);
      // Act: the script asks at once when it asks at all, so the count after these events is final
      const fetches = await tab.evaluate(() => {
        document.dispatchEvent(new Event('visibilitychange'));
        window.dispatchEvent(new Event('focus'));
        (document.getElementById('deep-link-refresh-status') as HTMLElement).textContent = '';
        (document.getElementById('deep-link-refresh') as HTMLButtonElement).click();
        return (window as unknown as { hvliFetches: number }).hvliFetches;
      });
      await said(tab);
      // Assert
      expect(fetches).toBe(1);
      expect(await statusText(tab)).toBe(ENDED);
    }, 30_000);
  },
);
