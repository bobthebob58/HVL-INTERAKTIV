/**
 * The web app's dialogs in Chromium, on the activity page's publish dialog: it is the browser's own modal dialog
 * (D-173), so the page behind it can be neither reached nor scrolled (the same input scrolls the page once the dialog
 * is closed); Escape, the close button and a close request from the browser (the way Android's back gesture closes
 * it) all close it, and focus returns to the button that opened it. Run on a short phone screen, with a long page
 * behind; and at 400 % zoom (320 × 256), where the dialog keeps nearly the whole height and Tab reaches its last
 * button.
 *
 * Spec: UD-006, UD-004, UD-008
 */
import type { BrowserContext, Locator, Page } from 'playwright-core';
import { expect, it } from 'vitest';
import { describeA11y, type A11yEnv } from './support/a11ySuite.js';
import { focusIs } from './support/focusWalk.js';
import { exposedInPage } from './support/inertPage.js';
import { openView } from './support/views.js';

const OPENER = '[role=tabpanel]:not([hidden]) button.button-primary';
const PHONE = { width: 390, height: 640 };

/** What a test works with: the page, its open dialog and the context to close. */
interface Opened {
  readonly context: BrowserContext;
  readonly page: Page;
  readonly dialog: Locator;
}

/** Opens **Sjekk og publiser** on a phone-sized screen, then the publish dialog, and waits for its notice. */
async function openPublishDialog(env: A11yEnv, viewport = PHONE): Promise<Opened> {
  const context = await env.browser.newContext({ storageState: env.app.authorStorage, viewport });
  const page = await openView(env.app, context, { kind: 'activity', tab: 'check' });
  await page.locator(OPENER).first().click();
  const dialog = page.getByRole('dialog', { name: 'Publiser aktiviteten' });
  await dialog.waitFor();
  // WHY: the dialog fetches its learning-design notice when it opens (the test activity has none, so the notice
  // comes). Arriving after the test has tabbed to «Publiser no», it pushed the button below a 256 px screen on
  // GitHub's slower runner; the tests measure the dialog once it is complete, as a person reads it.
  await dialog.getByRole('link', { name: 'Fyll ut læringsdesignet' }).waitFor();
  return { context, page, dialog };
}

/** The text of the element that has focus. */
const focusedText = (page: Page) => page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');

describeA11y('[UD-006] the web app’s dialogs are the browser’s own modal dialogs', (env) => {
  it('[UD-006] the publish dialog is a modal dialog of the browser and hides the page from assistive technology', async () => {
    // Arrange
    const { context, page, dialog } = await openPublishDialog(env());
    // Act
    const modal = await dialog.evaluate((element) => element.matches('dialog:modal'));
    const exposed = await exposedInPage(page);
    // Assert: the footer and the tabs behind the dialog are not given to a screen reader
    expect(modal).toBe(true);
    expect(exposed).toContain('heading "Publiser aktiviteten"');
    expect(exposed.filter((line) => /"(Personvern|Spel|Sjekk og publiser)"/.test(line))).toEqual([]);
    await context.close();
  });

  it('[UD-008] the page behind the dialog does not scroll, by wheel or by keys', async () => {
    // Arrange
    const { context, page, dialog } = await openPublishDialog(env());
    // WHY: the check tab fits the screen; a long page behind it (as an activity's other tabs are) is what can scroll.
    await page.evaluate(() =>
      document.body.append(Object.assign(document.createElement('div'), { id: 'long' })),
    );
    await page.locator('#long').evaluate((spacer) => void ((spacer as HTMLElement).style.height = '2000px'));
    const scrollable = await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 100);
    // WHY: the click that opened the dialog scrolled its button into view; the page must stay where it is now.
    const opened = await page.evaluate(() => scrollY);
    /** The wheel over the middle and near the edge, then the scroll keys; the same input with and without dialog. */
    const scrollInput = async () => {
      for (const [x, y] of [
        [PHONE.width / 2, PHONE.height / 2],
        [4, PHONE.height - 4],
      ] as const) {
        await page.mouse.move(x, y);
        await page.mouse.wheel(0, 1200);
      }
      for (const key of ['PageDown', 'End', 'ArrowDown']) await page.keyboard.press(key);
      await page.waitForTimeout(500);
    };
    // Act: with focus on the dialog; then, as a control, the same input once the dialog is closed
    await dialog.focus();
    await scrollInput();
    const withDialog = await page.evaluate(() => scrollY);
    await page.keyboard.press('Escape');
    await expect.poll(() => page.getByRole('dialog').count()).toBe(0);
    await scrollInput();
    // Assert: the input scrolls the page, but not while the dialog is open
    expect(scrollable).toBe(true);
    expect(withDialog).toBe(opened);
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 5_000 }).toBeGreaterThan(opened);
    await context.close();
  });

  it('[UD-006] Tab stays in the dialog or goes to the browser’s own controls, never to the page behind', async () => {
    // Arrange
    const { context, page } = await openPublishDialog(env());
    const reached: boolean[] = [];
    // Act
    for (let press = 0; press < 16; press += 1) {
      await page.keyboard.press(press % 5 === 4 ? 'Shift+Tab' : 'Tab');
      // WHY: a headless browser has no address bar; the document itself stands for the browser's own controls.
      reached.push(await focusIs(page, '[role=dialog], [role=dialog] *, dialog, dialog *, body'));
    }
    // Assert
    expect(reached.every(Boolean)).toBe(true);
    await context.close();
  });

  it('[UD-006] Escape, the close button and a close request from the browser close it; focus returns', async () => {
    // Arrange
    const { context, page, dialog } = await openPublishDialog(env());
    const closings: string[] = [];
    // Act: Escape; the close button «Lukk»; the browser's close request, as Android's back gesture sends it
    await page.keyboard.press('Escape');
    await expect.poll(() => page.getByRole('dialog').count()).toBe(0);
    closings.push(await focusedText(page));
    await page.locator(OPENER).first().click();
    await dialog.getByRole('button', { name: 'Lukk' }).click();
    await expect.poll(() => page.getByRole('dialog').count()).toBe(0);
    closings.push(await focusedText(page));
    await page.locator(OPENER).first().click();
    await dialog.evaluate((element) => (element as HTMLDialogElement).requestClose());
    await expect.poll(() => page.getByRole('dialog').count()).toBe(0);
    closings.push(await focusedText(page));
    // Assert
    expect(closings).toEqual(['Publiser', 'Publiser', 'Publiser']);
    await context.close();
  });

  it('[UD-008] at 400 % zoom (320 × 256) the dialog keeps nearly the whole height, and Tab reaches its last button', async () => {
    // Arrange
    const { context, page, dialog } = await openPublishDialog(env(), { width: 320, height: 256 });
    // Act
    const height = (await dialog.boundingBox())?.height ?? 0;
    for (let press = 0; press < 20 && !(await focusIs(page, 'dialog button[type=submit]')); press += 1)
      await page.keyboard.press('Tab');
    const submit = await page.locator('dialog button[type=submit]').boundingBox();
    // Assert: room to read and scroll, and the focused button inside the screen
    expect(height).toBeGreaterThan(256 * 0.85);
    expect(await focusIs(page, 'dialog button[type=submit]')).toBe(true);
    expect(submit !== null && submit.y >= 0 && submit.y + submit.height <= 256).toBe(true);
    await context.close();
  });
});
