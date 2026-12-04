/**
 * Browser tests for how the picker's list update changes the page (D-201), with the real page, scripts and policy:
 * activities not listed when the page opened are marked «Ny»; if nothing was chosen, the newest that just became
 * choosable is chosen and the status says which; what the teacher chose stays chosen; focus stays on its element,
 * which is moved without losing it, or on the same activity's new input; unchanged items are the same elements,
 * moved, not rebuilt; a removed
 * activity goes; a title with markup is text, and a title with `$&` in it is named as written.
 *
 * Spec: LTI-005, UD-013
 */
import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { t } from '../../../src/i18n/translate.js';
import { describeWithBrowser } from '../../support/browser.js';
import { closeLoopbackServers } from '../../support/loopbackServers.js';
import { draft, published, startPickerStub, type PickerStubState } from '../../support/pickerRefreshStub.js';

const ACTIVITY_A = published('a1', 'Brøkar');
const ACTIVITY_B = published('b1', 'Desimaltal');

describeWithBrowser('[LTI-005] the picker’s list update in Chromium', (browser) => {
  let base: string;
  let state: PickerStubState;
  const pages: Page[] = [];
  beforeAll(async () => {
    ({ base, state } = await startPickerStub());
  });
  afterEach(async () => {
    await Promise.all(pages.splice(0).map((page) => page.close()));
    state.listBody = undefined;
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
  /**
   * Presses «Oppdater lista» by script (focus stays where it is) and waits for what the status says. The script
   * empties the status before it asks, so a request the stub received means the old text is gone.
   */
  const update = async (tab: Page): Promise<string> => {
    const before = state.listRequests.length;
    await tab.evaluate(() => document.getElementById('deep-link-refresh')?.click());
    await expect.poll(() => state.listRequests.length, { timeout: 15_000 }).toBe(before + 1);
    await tab.waitForFunction(() => document.getElementById('deep-link-refresh-status')?.textContent !== '');
    return (await tab.textContent('#deep-link-refresh-status')) ?? '';
  };
  /** The region's items: activity, chosen, «Ny» tag and what the input is described by. */
  const items = (tab: Page) =>
    tab.$$eval('#deep-link-list li', (lis) =>
      lis.map((li) => {
        const input = li.querySelector('input');
        return {
          id: input?.value,
          checked: input?.checked,
          tag: li.querySelector('.hvl-new-tag')?.textContent ?? null,
          describedBy: input?.getAttribute('aria-describedby') ?? null,
        };
      }),
    );

  it('[LTI-005] marks a new activity «Ny», chooses it when nothing was chosen, and says so', async () => {
    // Arrange
    const tab = await openPicker([ACTIVITY_A], [published('n1', 'Laga i fana'), ACTIVITY_A]);
    // Act
    const status = await update(tab);
    // Assert
    expect(await items(tab)).toEqual([
      { id: 'n1', checked: true, tag: t('deepLink.newTag', {}, 'nn'), describedBy: 'activity-n1-new' },
      { id: 'a1', checked: false, tag: null, describedBy: null },
    ]);
    expect(status).toBe(t('deepLink.refresh.chosen', {}, 'nn').replace('{{title}}', 'Laga i fana'));
  }, 30_000);

  it('[LTI-005] keeps what the teacher chose, and chooses nothing for them', async () => {
    // Arrange
    const tab = await openPicker([ACTIVITY_A], [published('n1', 'Laga i fana'), ACTIVITY_A]);
    await tab.check('#activity-a1');
    // Act
    const status = await update(tab);
    // Assert
    expect((await items(tab)).map((item) => [item.id, item.checked])).toEqual([
      ['n1', false],
      ['a1', true],
    ]);
    expect(status).toBe(t('deepLink.refresh.updatedNew', {}, 'nn'));
  }, 30_000);

  it('[LTI-005] a new draft is marked but not chosen; chosen once it is published', async () => {
    // Arrange
    const tab = await openPicker([], [draft('n1', 'Under arbeid')]);
    const first = await update(tab);
    state.list = [published('n1', 'Under arbeid')];
    // Act
    const second = await update(tab);
    // Assert
    expect(first).toBe(t('deepLink.refresh.updatedNew', {}, 'nn'));
    expect(second).toBe(t('deepLink.refresh.chosen', {}, 'nn').replace('{{title}}', 'Under arbeid'));
    expect(await items(tab)).toEqual([
      { id: 'n1', checked: true, tag: t('deepLink.newTag', {}, 'nn'), describedBy: 'activity-n1-new' },
    ]);
  }, 30_000);

  it('[UD-013] a focused item that is moved keeps its focus, as the same element, and focus never moves', async () => {
    // Arrange: B is the item the update moves; every focus change on the page is recorded
    const tab = await openPicker([ACTIVITY_A, ACTIVITY_B], [ACTIVITY_B, ACTIVITY_A]);
    await tab.focus('#activity-b1');
    await tab.evaluate(() => {
      Object.assign(document.getElementById('activity-b1') as object, { kept: true });
      const moves: string[] = [];
      Object.assign(window, { hvliFocusMoves: moves });
      for (const type of ['focusin', 'focusout'])
        document.addEventListener(
          type,
          (event) => moves.push(`${type} ${(event.target as Element).id}`),
          true,
        );
    });
    // Act
    const status = await update(tab);
    // Assert: moved in place (`moveBefore`), not taken out and focused again
    expect((await items(tab)).map((item) => item.id)).toEqual(['b1', 'a1']);
    expect(await tab.evaluate(() => (document.activeElement as unknown as { kept?: boolean }).kept)).toBe(
      true,
    );
    expect(
      await tab.evaluate(() => (window as unknown as { hvliFocusMoves: string[] }).hvliFocusMoves),
    ).toEqual([]);
    expect(status).toBe(t('deepLink.refresh.updated', {}, 'nn'));
  }, 30_000);

  it('[UD-013] a changed item is rebuilt with its choice, and focus goes to the same activity’s input', async () => {
    // Arrange
    const tab = await openPicker([ACTIVITY_A], [published('a1', 'Brøkar, ny tittel')]);
    await tab.check('#activity-a1');
    await tab.focus('#activity-a1');
    // Act
    await update(tab);
    // Assert
    expect(await tab.textContent('label[for="activity-a1"]')).toBe('Brøkar, ny tittel');
    expect(await tab.evaluate(() => document.activeElement?.id)).toBe('activity-a1');
    expect(await tab.isChecked('#activity-a1')).toBe(true);
  }, 30_000);

  it('[UD-013] a removed activity goes; focus that was on it goes to the heading', async () => {
    // Arrange
    const tab = await openPicker([ACTIVITY_A, ACTIVITY_B], [ACTIVITY_B]);
    await tab.focus('#activity-a1');
    // Act
    await update(tab);
    // Assert
    expect((await items(tab)).map((item) => item.id)).toEqual(['b1']);
    expect(await tab.evaluate(() => document.activeElement?.tagName)).toBe('H1');
  }, 30_000);

  it('[UD-013] with nothing new, a pressed button says so', async () => {
    const tab = await openPicker([ACTIVITY_A], [ACTIVITY_A]);
    expect(await update(tab)).toBe(t('deepLink.refresh.unchanged', {}, 'nn'));
  }, 30_000);

  it('[LTI-005] a title with markup in the update is shown as text, and nothing in it runs', async () => {
    // Arrange
    const title = '<img src=x onerror="window.pwned=1">';
    const tab = await openPicker([], [published('x1', title)]);
    // Act
    await update(tab);
    // Assert
    expect(await tab.textContent('label[for="activity-x1"]')).toBe(title);
    expect(await tab.locator('#deep-link-list img').count()).toBe(0);
    expect(await tab.evaluate(() => 'pwned' in window)).toBe(false);
  }, 30_000);

  it('[LTI-005] a title with a dollar sign is named as written in the status', async () => {
    // Arrange: `$&` and `$'` are what a string replacement would read as patterns
    const title = "Pris $& og $' i praksis";
    const tab = await openPicker([], [published('d1', title)]);
    // Act
    const status = await update(tab);
    // Assert
    expect(status).toBe(t('deepLink.refresh.chosen', { title }, 'nn'));
  }, 30_000);
});
