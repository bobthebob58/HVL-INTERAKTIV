/**
 * Keyboard journeys through what «Lag ny aktivitet» and the pattern's guidance add (D-201, D-202), in Chromium with the
 * real server. In the picker, Tab reaches «Lag ny aktivitet», whose name says it opens a new tab, and then «Oppdater
 * lista», which Enter presses: the activity published meanwhile is chosen, and focus stays on the button. On
 * «Rediger», Tab reaches the guidance's summary before the editor's frame; Enter folds and unfolds it, and the editor
 * is not loaded again, so nothing typed in it is lost.
 *
 * Spec: UD-006, UD-004, LTI-005, PED-012
 */
import { expect, it } from 'vitest';
import { t } from '../src/i18n/translate.js';
import { webText } from '../test/support/webAppTexts.js';
import { describeA11y } from './support/a11ySuite.js';
import { focusIs, tabTo } from './support/focusWalk.js';
import { addNoScoreActivity } from './support/noScoreActivity.js';
import { editorFrame, openWebPage } from './support/pages.js';
import { openView } from './support/views.js';

const nn = (key: Parameters<typeof t>[0]) => t(key, {}, 'nn');

/** Where the top document's focus is: the guidance's summary, an editor frame, or elsewhere. */
const focusPlace = (): string => {
  const element = document.activeElement;
  if (element?.tagName === 'SUMMARY') return 'summary';
  return element?.tagName === 'IFRAME' ? 'frame' : 'other';
};

describeA11y('[UD-006] keyboard journeys through «Lag ny aktivitet» and the pattern’s guidance', (env) => {
  it('[UD-006][LTI-005] the picker’s link names its new tab; «Oppdater lista» works by keyboard and keeps focus', async () => {
    // Arrange: the picker is open; then the teacher publishes an activity elsewhere
    const { app, browser } = env();
    const ltik = await app.deepLink();
    const context = await browser.newContext();
    const page = await openWebPage(
      context,
      app.base,
      `/lti/deeplink?ltik=${encodeURIComponent(ltik)}`,
      false,
    );
    const added = await addNoScoreActivity(app, ltik);
    try {
      // Act: Tab to the link (not followed), then on to the button, which Enter presses
      await tabTo(page, 'a[data-create-link]');
      const linkName = `${nn('deepLink.create.link')} ${nn('page.help.newTab')}`;
      const named = await page.getByRole('link', { name: linkName, exact: true }).count();
      await tabTo(page, '#deep-link-refresh', 5);
      await page.keyboard.press('Enter');
      const choice = page.locator(`input[name=contentId][value="${added.id}"]`);
      await expect.poll(() => choice.isChecked(), { timeout: 15_000 }).toBe(true);
      // Assert
      expect(named).toBe(1);
      expect(await focusIs(page, '#deep-link-refresh')).toBe(true);
      expect(await page.locator('#deep-link-refresh-status').textContent()).not.toBe('');
    } finally {
      await context.close();
      await added.remove();
    }
  });

  it('[UD-006][PED-012] on «Rediger», Tab reaches the guidance before the editor; Enter folds it, and the editor stays', async () => {
    // Arrange: the editor is loaded, and its page carries a mark a reload would lose
    const { app, browser } = env();
    const context = await browser.newContext({ storageState: app.authorStorage });
    const page = await openView(app, context, { kind: 'activity', tab: 'edit' });
    const summary = page.getByText(webText('patternGuide.summary'), { exact: true });
    await summary.waitFor({ timeout: 15_000 });
    const editor = await editorFrame(page);
    await editor.evaluate(() => Object.assign(window, { hvliKept: true }));
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    // Act: Tab from the start until the summary or a frame has focus
    let first = 'other';
    for (let press = 0; press < 60 && first === 'other'; press += 1) {
      await page.keyboard.press('Tab');
      first = await page.evaluate(focusPlace);
    }
    const isOpen = () =>
      page.locator('details', { has: summary }).evaluate((d: HTMLDetailsElement) => d.open);
    const before = await isOpen();
    await page.keyboard.press('Enter');
    const afterOne = await isOpen();
    await page.keyboard.press('Enter');
    const afterTwo = await isOpen();
    // Assert: the summary comes first; Enter folds and unfolds; the editor's page was not loaded again
    expect(first).toBe('summary');
    expect([before, afterOne, afterTwo]).toEqual([true, false, true]);
    expect(await editor.evaluate(() => (window as { hvliKept?: boolean }).hvliKept)).toBe(true);
    await context.close();
  });
});
