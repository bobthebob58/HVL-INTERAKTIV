/**
 * Browser tests for a chosen activity that is no longer offered when it is placed (D-210), with the real page,
 * scripts and policy: the refusal is shown in the error summary, which takes focus, as the picker's other problems
 * are. The page names the activity by the label of its own ticked choice, never by anything in the answer; with
 * several ticked it names none. It says to update the list where the page has «Oppdater lista» (Update the list),
 * after clearing the choices where several can be ticked (an update keeps a ticked activity), and to open the
 * window again from Canvas where it has not. A placing refused with 401 or 403 says that the visit from Canvas has
 * ended; any other refusal says that the choice could not be sent.
 *
 * Spec: LTI-005, UD-013
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { pageAssetRoutes } from '../../../src/http/pages/pageAssetRoutes.js';
import { t } from '../../../src/i18n/translate.js';
import { ltiPageCsp, setLtiPageHeaders } from '../../../src/lti/http/ltiPageHeaders.js';
import { pickerListRegion } from '../../../src/lti/pages/deepLinkPickerList.js';
import {
  DEEP_LINK_LIST_PATH,
  DEEP_LINK_MERGE_SCRIPT,
  DEEP_LINK_PICKER_SCRIPT,
  DEEP_LINK_REFRESH_SCRIPT,
  DEEP_LINK_RESPONSE_PATH,
  deepLinkPickerPage,
} from '../../../src/lti/pages/deepLinkPickerPage.js';
import { describeWithBrowser } from '../../support/browser.js';
import { closeLoopbackServers, listenOnLoopback } from '../../support/loopbackServers.js';

const TOKENS = createRequire(import.meta.url).resolve('@hvl-interaktiv/design-tokens/tokens.css');
const client = (name: string) =>
  fileURLToPath(new URL(`../../../src/lti/pages/client/${name}`, import.meta.url));
const ACTIVITIES = [
  { id: 'a1', title: 'Brøkar', mainLibrary: 'H5P.MultiChoice', selectable: true },
  { id: 'a2', title: 'Desimaltal', mainLibrary: 'H5P.Blanks', selectable: true },
];
/** The refusal as the server sends it: a code and the server's own message, which names nothing. */
const GONE = {
  success: false,
  errorCode: 'hvl:deep-link-choice-gone',
  httpStatusCode: 404,
  message: 'Ein tittel frå svaret',
};
const gone = (title?: string) => {
  const next = t('deepLink.gone.reopen', {}, 'nn');
  return title === undefined
    ? `${t('deepLink.gone.untitled', {}, 'nn')} ${next}`
    : `${t('deepLink.gone.titled', {}, 'nn').replace('{{title}}', title)} ${next}`;
};

describeWithBrowser('[LTI-005] a chosen activity that is no longer offered, in Chromium', (browser) => {
  let base: string;
  let answer: { status: number; body: unknown } = { status: 404, body: GONE };
  const pages: Page[] = [];
  beforeAll(async () => {
    const app = express();
    app.use(pageAssetRoutes());
    app.get('/h5p/theme/tokens.css', (_req, res) => res.sendFile(TOKENS));
    app.get(DEEP_LINK_PICKER_SCRIPT, (_req, res) => res.sendFile(client('deepLinkPicker.js')));
    app.get(DEEP_LINK_MERGE_SCRIPT, (_req, res) => res.sendFile(client('deepLinkListMerge.js')));
    app.get(DEEP_LINK_REFRESH_SCRIPT, (_req, res) => res.sendFile(client('deepLinkRefresh.js')));
    app.get('/lti/deeplink', (req, res) => {
      setLtiPageHeaders(res, ltiPageCsp(['https://hvl.instructure.com']));
      const input = { locale: 'nn' as const, activities: ACTIVITIES, graded: false };
      const create = req.query.box === '1' ? { joined: true } : undefined;
      res.type('html').send(deepLinkPickerPage({ ...input, multiple: req.query.multiple === '1', create }));
    });
    app.post(DEEP_LINK_RESPONSE_PATH, (_req, res) => void res.status(answer.status).json(answer.body));
    // The list as the server gives it once «Desimaltal» is archived: only «Brøkar» is left.
    app.get(DEEP_LINK_LIST_PATH, (_req, res) => {
      const region = pickerListRegion({ locale: 'nn', activities: ACTIVITIES.slice(0, 1), multiple: true });
      res.set('Cache-Control', 'no-store').json({ html: region.value });
    });
    base = await listenOnLoopback(app);
  });
  afterEach(async () => {
    answer = { status: 404, body: GONE };
    await Promise.all(pages.splice(0).map((page) => page.close()));
  });
  afterAll(async () => {
    await closeLoopbackServers();
  });

  /** Opens the picker, ticks the choices and places them; returns what the summary says and where focus is. */
  const place = async (query: string, ids: readonly string[]) => {
    const page = await browser().newPage();
    pages.push(page);
    await page.goto(`${base}/lti/deeplink?ltik=test-ltik${query}`);
    for (const id of ids) await page.check(`#activity-${id}`);
    await page.click('#deep-link-form button[type="submit"]');
    await page.waitForFunction(() => document.getElementById('deep-link-error')?.textContent !== '', null, {
      timeout: 15_000,
    });
    return page.evaluate(() => ({
      visible: !(document.getElementById('deep-link-errors') as HTMLElement).hidden,
      focused: document.activeElement?.id,
      icon: document.querySelector('#deep-link-errors li [aria-hidden="true"]')?.textContent,
      text: document.getElementById('deep-link-error')?.textContent,
      enabled: !(document.querySelector('#deep-link-form button[type="submit"]') as HTMLButtonElement)
        .disabled,
    }));
  };

  it('[LTI-005] names the ticked activity by its own label and says to open the window again from Canvas', async () => {
    // Act
    const state = await place('', ['a1']);
    // Assert
    expect(state).toEqual({
      visible: true,
      focused: 'deep-link-errors',
      icon: '✗ ',
      text: gone('Brøkar'),
      enabled: true,
    });
    expect(state.text).not.toContain(GONE.message);
  }, 30_000);

  it('[LTI-005] where the page has «Oppdater lista», says to update the list and choose again', async () => {
    // Act
    const state = await place('&box=1', ['a2']);
    // Assert
    const refresh = t('deepLink.gone.refresh', {}, 'nn');
    expect(state.text).toBe(
      `${t('deepLink.gone.titled', {}, 'nn').replace('{{title}}', 'Desimaltal')} ${refresh}`,
    );
    expect(state.text).toContain(`«${t('deepLink.create.refresh', {}, 'nn')}»`);
    expect(state.focused).toBe('deep-link-errors');
  }, 30_000);

  it('[LTI-005] with several ticked it names none', async () => {
    // Act
    const state = await place('&multiple=1', ['a1', 'a2']);
    // Assert
    expect(state.text).toBe(gone());
  }, 30_000);

  it('[LTI-005] where several can be ticked, an update keeps the refused one until the choices are cleared', async () => {
    // Act
    const state = await place('&box=1&multiple=1', ['a1', 'a2']);
    const page = pages[0] as Page;
    const updated = () => document.getElementById('deep-link-refresh-status')?.textContent !== '';
    await page.click('#deep-link-refresh');
    await page.waitForFunction(updated, null, { timeout: 15_000 });
    const keptWhileTicked = await page.isChecked('#activity-a2');
    await page.uncheck('#activity-a1');
    await page.uncheck('#activity-a2');
    await page.click('#deep-link-refresh');
    await page.waitForSelector('#activity-a2', { state: 'detached', timeout: 15_000 });
    // Assert
    expect(state.text).toBe(
      `${t('deepLink.gone.untitled', {}, 'nn')} ${t('deepLink.gone.refreshMultiple', {}, 'nn')}`,
    );
    expect(keptWhileTicked).toBe(true);
    expect(await page.$$eval('input[name="contentId"]', (inputs) => inputs.map((input) => input.id))).toEqual(
      ['activity-a1'],
    );
  }, 30_000);

  it('[LTI-005] where several can be ticked, one ticked activity is named and the advice is the same', async () => {
    // Act
    const state = await place('&box=1&multiple=1', ['a2']);
    // Assert
    expect(state.text).toBe(
      `${t('deepLink.gone.titled', {}, 'nn').replace('{{title}}', 'Desimaltal')} ${t('deepLink.gone.refreshMultiple', {}, 'nn')}`,
    );
  }, 30_000);

  it.each([
    [401, 'hvl:ltik-invalid', ''],
    [403, 'hvl:deep-link-not-allowed', '&box=1'],
  ])(
    '[LTI-005] a placing refused with %i says that the visit from Canvas has ended',
    async (status, errorCode, query) => {
      // Arrange
      answer = { status, body: { success: false, errorCode, httpStatusCode: status } };
      // Act
      const state = await place(query, ['a1']);
      // Assert
      expect(state.text).toBe(t('deepLink.visitEnded', {}, 'nn'));
      expect(state.focused).toBe('deep-link-errors');
      expect(state.enabled).toBe(true);
    },
    30_000,
  );

  it('[LTI-005] any other refusal says that the choice could not be sent', async () => {
    // Arrange
    answer = { status: 400, body: { success: false, errorCode: 'hvl:deep-link-choice-invalid' } };
    // Act
    const state = await place('', ['a1']);
    // Assert
    expect(state.text).toBe(t('deepLink.failed', {}, 'nn'));
  }, 30_000);
});
