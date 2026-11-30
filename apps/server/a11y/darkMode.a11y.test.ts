/**
 * The web app in dark mode (D-176): with the device set to dark, every view of the web app is dark and has no serious
 * or critical axe violation beyond the recorded ones of H5P's frames; H5P's player and editor keep the light tokens
 * and paint their own light ground; the
 * focus ring is white outside and Mørk blå 2 inside, and the site header stays Mørk blå 2; printing is light; under
 * forced colours the system colours apply, not the dark forms.
 *
 * Spec: UD-030, UD-001, UD-004, UD-012
 */
import { expect, it } from 'vitest';
import { describeA11y } from './support/a11ySuite.js';
import { scanPage } from './support/axeScan.js';
import { viewName, WEB_VIEWS } from './support/catalogue.js';
import { luminanceOf, recordedInView, schemeOf, tokenValue } from './support/darkScheme.js';
import { noticeRegion } from './support/formativeNotice.js';
import { editorFrame, openWebPage, playerFrame } from './support/pages.js';
import { expectOnlyRecorded } from './support/upstreamFindings.js';
import { openView } from './support/views.js';

/** Darker than this is a dark page: the dark page background is about 0.008, the light one 0.92. */
const DARK = 0.05;

describeA11y('[UD-030] the web app with the device set to dark', (env) => {
  it.each(WEB_VIEWS.map((view) => [viewName(view), view] as const))(
    '[UD-030] %s is dark and has only recorded upstream problems',
    async (name, view) => {
      // Arrange
      const { app, browser } = env();
      const context = await browser.newContext({ colorScheme: 'dark', storageState: app.authorStorage });
      const page = await openView(app, context, view, { signedIn: true });
      if (view.kind === 'activity' && view.tab === 'edit')
        await noticeRegion(page).waitFor({ timeout: 15_000 });
      // Act
      const scheme = await schemeOf(page);
      const report = await scanPage(page, `dark: ${name}`);
      // Assert
      expect(scheme.colorScheme).toBe('light dark');
      expect(luminanceOf(scheme.background)).toBeLessThan(DARK);
      expectOnlyRecorded(report, recordedInView(view));
      await context.close();
    },
  );

  it('[UD-030] the publish dialog in dark mode has no serious or critical violation', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ colorScheme: 'dark', storageState: app.authorStorage });
    const page = await openView(app, context, { kind: 'activity', tab: 'check' });
    await page.getByRole('button', { name: 'Publiser', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Publiser aktiviteten' });
    await dialog.waitFor();
    // Act
    const report = await scanPage(page, 'dark: the publish dialog');
    const background = await dialog.evaluate((element) => getComputedStyle(element).backgroundColor);
    // Assert
    expect(luminanceOf(background)).toBeLessThan(DARK);
    expectOnlyRecorded(report, []);
    await context.close();
  });

  it.each(['play', 'edit'] as const)(
    '[UD-001] the H5P frame of the %s tab keeps the light tokens and paints its own light ground in a dark page',
    async (tab) => {
      // Arrange
      const { app, browser } = env();
      const context = await browser.newContext({ colorScheme: 'dark', storageState: app.authorStorage });
      const page = await openView(app, context, { kind: 'activity', tab });
      // Act
      const frame = tab === 'play' ? await playerFrame(page) : await editorFrame(page);
      const inFrame = [await tokenValue(frame, '--hvl-surface'), await tokenValue(frame, '--hvl-ink')];
      const ground = await frame.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        return { background: root.backgroundColor, colorScheme: root.colorScheme };
      });
      // Assert: light tokens, a light ground of its own whatever the browser paints, and the light scheme
      expect(inFrame).toEqual(['#ffffff', '#111111']);
      expect(luminanceOf(ground.background)).toBeGreaterThan(0.9);
      expect(ground.colorScheme).toBe('light');
      expect(await tokenValue(page, '--hvl-surface')).toBe('#1a2226');
      await context.close();
    },
  );

  it('[UD-004] the focus ring is white outside and Mørk blå 2 inside, in a header that stays Mørk blå 2', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ colorScheme: 'dark' });
    const page = await openWebPage(context, app.base, '/');
    // Act
    await page.keyboard.press('Tab');
    const ring = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement ?? document.body);
      return { outline: style.outlineColor, shadow: style.boxShadow };
    });
    const header = await page
      .locator('.site-header')
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    // Assert
    expect(ring.outline).toBe('rgb(255, 255, 255)');
    expect(ring.shadow).toContain('rgb(0, 67, 87)');
    expect(header).toBe('rgb(0, 67, 87)');
    await context.close();
  });

  it('[UD-001] a page printed from a dark device is light', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ colorScheme: 'dark' });
    const page = await openWebPage(context, app.base, '/hjelp');
    const onScreen = await schemeOf(page);
    // Act
    await page.emulateMedia({ media: 'print' });
    const printed = await schemeOf(page);
    // Assert: dark on the screen, light on paper
    expect(luminanceOf(onScreen.background)).toBeLessThan(DARK);
    expect(luminanceOf(printed.background)).toBeGreaterThan(0.8);
    expect(printed.colorScheme).toBe('light');
    await context.close();
  });

  it('[UD-012] under forced colours a dark device gets the system colours, not the dark forms', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ colorScheme: 'dark', forcedColors: 'active' });
    const page = await openWebPage(context, app.base, '/');
    // Act
    const values = [
      await tokenValue(page, '--hvl-focus-outer'),
      await tokenValue(page, '--hvl-primary-dark'),
    ];
    // Assert: the forced-colours ring, and the light token (the browser's forced colours paint over it)
    expect(values).toEqual(['highlight', '#004357']);
    await context.close();
  });
});
