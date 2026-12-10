/**
 * axe and the sizes of the warmer look (D-183) on the four screens its design mock-ups drew: the start page
 * with its welcome band and phase tiles, an activity page with its breadcrumb and badges, the Innsikt
 * (Insight) tab, and a learner's Canvas page with the note under the player; in the light theme, in dark mode
 * and with forced colours, at desktop and phone width: no serious or critical violation beyond H5P's recorded
 * ones; no page is wider than the screen; the band's pill links and the tabs are at least 48 px high, and a
 * focused pill has a white ring outside; the Innsikt bars are at most 24 px thick. In H5P's player on a
 * phone, answer rows and buttons (not the navigation's) are at least 48 px high and Question Set's progress
 * dots 16 px wide, 24 px apart, the current one ringed.
 * Spec: UD-030, UD-001, UD-003, UD-005, UD-012, INS-008, LTI-012
 */
import type { BrowserContextOptions, Locator, Page } from 'playwright-core';
import { describe, expect, it } from 'vitest';
import { describeA11y } from './support/a11ySuite.js';
import { scanPage } from './support/axeScan.js';
import { openPortalInsight } from './support/insightViews.js';
import { openWebPage, playerFrame } from './support/pages.js';
import { expectOnlyRecorded, recordedFor } from './support/upstreamFindings.js';
import { openView, waitForStillness } from './support/views.js';

const WIDTHS = [
  ['desktop', { width: 1280, height: 900 }],
  ['phone', { width: 390, height: 844 }],
] as const;

/** The three ways the pages are drawn: the light theme, the device set to dark (D-176), and forced colours. */
const MODES = [
  ['light', { colorScheme: 'light', forcedColors: 'none' }],
  ['dark', { colorScheme: 'dark', forcedColors: 'none' }],
  ['forced colours', { colorScheme: 'light', forcedColors: 'active' }],
] as const satisfies readonly (readonly [string, BrowserContextOptions])[];

/** A rendered box's height or width may be a fraction of a pixel under the 48 or 24 px it is set to. */
const ROUNDING = 0.5;

/** The heights (or widths) of every visible element a locator finds. */
const sizesOf = (locator: Locator, side: 'height' | 'width'): Promise<number[]> =>
  locator.evaluateAll(
    (elements, which) =>
      elements
        .map((element) => element.getBoundingClientRect()[which as 'height' | 'width'])
        .filter((size) => size > 0),
    side,
  );

/** How far the page reaches past the screen's right edge, in px (0 when nothing scrolls sideways, WCAG 1.4.10). */
const overflowOf = (page: Page): Promise<number> =>
  page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));

describeA11y('[UD-030] axe and the sizes of the warmer look', (env) => {
  describe.each(MODES)('%s', (mode, colours) => {
    const forced = colours.forcedColors === 'active';
    const contextAt = (viewport: { width: number; height: number }, signedIn = true) => {
      const { app, browser } = env();
      return browser.newContext({
        ...colours,
        viewport,
        ...(signedIn ? { storageState: app.authorStorage } : {}),
      });
    };

    it.each(WIDTHS)(
      '[UD-001] the start page with its welcome band and phase tiles, %s',
      async (width, viewport) => {
        // Arrange
        const { app } = env();
        const context = await contextAt(viewport);
        const page = await openWebPage(context, app.base, '/');
        await page.getByRole('heading', { name: 'Planlegg etter fasane' }).waitFor({ timeout: 30_000 });
        // Act
        const pills = await sizesOf(
          page.getByRole('region', { name: 'Velkomen tilbake' }).getByRole('link'),
          'height',
        );
        const report = await scanPage(page, `${mode}, ${width}: the start page`);
        const start = page.getByRole('link', { name: 'Lag ny aktivitet' });
        await start.focus();
        const ring = await start.evaluate((element) => getComputedStyle(element).outlineColor);
        // Assert
        expectOnlyRecorded(report, []);
        expect(await overflowOf(page)).toBe(0);
        if (!forced) expect(ring).toBe('rgb(255, 255, 255)');
        expect(pills).toHaveLength(2);
        expect(Math.min(...pills)).toBeGreaterThanOrEqual(48 - ROUNDING);
        await context.close();
      },
    );

    it.each(WIDTHS)(
      '[UD-006] an activity page with its breadcrumb and badges, %s',
      async (width, viewport) => {
        // Arrange
        const { app } = env();
        const context = await contextAt(viewport);
        const page = await openView(app, context, { kind: 'activity', tab: 'play' });
        await page.getByRole('navigation', { name: 'Her er du' }).waitFor({ timeout: 30_000 });
        // Act
        const tabs = await sizesOf(page.getByRole('tab'), 'height');
        const report = await scanPage(page, `${mode}, ${width}: an activity page`);
        // Assert
        expectOnlyRecorded(report, recordedFor('player', 'H5P.MultiChoice', { forced }));
        expect(await overflowOf(page)).toBe(0);
        expect(Math.min(...tabs)).toBeGreaterThanOrEqual(48 - ROUNDING);
        await context.close();
      },
    );

    it.each(WIDTHS)(
      '[INS-008] the Innsikt tab with its tiles and rounded bars, %s',
      async (width, viewport) => {
        // Arrange
        const { app } = env();
        const context = await contextAt(viewport);
        const page = await openPortalInsight(app, context, app.ids.get('H5P.QuestionSet') ?? '');
        await page.locator('main [role=region] table').first().waitFor({ timeout: 30_000 });
        // Act
        const bars = await sizesOf(page.locator('[aria-hidden="true"] li svg'), 'height');
        const report = await scanPage(page, `${mode}, ${width}: the Innsikt tab`);
        // Assert
        expectOnlyRecorded(report, []);
        expect(await overflowOf(page)).toBe(0);
        expect(bars.length).toBeGreaterThan(0);
        expect(Math.max(...bars)).toBeLessThanOrEqual(24);
        await context.close();
      },
    );

    it.each(WIDTHS)(
      '[LTI-012] a learner’s Canvas page with the note under the player, %s',
      async (width, viewport) => {
        // Arrange
        const { app } = env();
        const context = await contextAt(viewport, false);
        const page = await openView(app, context, { kind: 'canvas' });
        await page.getByText('Til øving:').waitFor({ timeout: 30_000 });
        // Act
        const report = await scanPage(page, `${mode}, ${width}: a learner's Canvas page`);
        // Assert
        expectOnlyRecorded(report, recordedFor('player', 'H5P.MultiChoice', { forced }));
        expect(await overflowOf(page)).toBe(0);
        await context.close();
      },
    );
  });

  it('[UD-005] on a phone, answer rows and buttons are 48 px, a chosen row stands out, dots are 24 px apart', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await openView(
      app,
      context,
      { kind: 'canvas' },
      { contentId: app.ids.get('H5P.QuestionSet') ?? '' },
    );
    const player = await playerFrame(page);
    await player.locator('.h5p-theme-primary-cta.h5p-theme-quiz').filter({ visible: true }).first().click();
    const rows = player
      .locator('.h5p-multichoice .h5p-answer .h5p-alternative-container')
      .filter({ visible: true });
    await rows.first().waitFor({ timeout: 15_000 });
    await waitForStillness(player);
    // Act
    const rowHeights = await sizesOf(rows, 'height');
    const buttons = await sizesOf(
      player
        .locator('.h5p-joubelui-button, .h5p-theme-button:not(.h5p-theme-nav-button)')
        .filter({ visible: true }),
      'height',
    );
    const dots = await player.locator('.h5p-progress-dot').evaluateAll((elements) =>
      elements.map((element) => {
        const box = element.getBoundingClientRect();
        return {
          width: box.width,
          centre: box.left + box.width / 2,
          ring: element.classList.contains('current')
            ? getComputedStyle(element, '::before').borderTopWidth
            : null,
        };
      }),
    );
    await rows.first().click();
    await page.mouse.move(1, 1);
    const fills = await rows.evaluateAll((all) =>
      all.slice(0, 2).map((row) => getComputedStyle(row).backgroundColor),
    );
    // Assert
    expect(fills[0]).not.toBe(fills[1]);
    expect(Math.min(...rowHeights)).toBeGreaterThanOrEqual(48 - ROUNDING);
    expect(buttons.length).toBeGreaterThan(0);
    expect(Math.min(...buttons)).toBeGreaterThanOrEqual(48 - ROUNDING);
    expect(dots.length).toBeGreaterThan(1);
    expect(Math.min(...dots.map((dot) => dot.width))).toBeGreaterThanOrEqual(16 - ROUNDING);
    const gaps = dots.slice(1).map((dot, index) => dot.centre - (dots[index]?.centre ?? 0));
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(24 - ROUNDING);
    expect(dots.flatMap((dot) => (dot.ring ? [dot.ring] : []))).toEqual(['3px']);
    await context.close();
  });
});
