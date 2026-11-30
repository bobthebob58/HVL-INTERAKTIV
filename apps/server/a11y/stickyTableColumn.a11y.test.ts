/**
 * Tables that scroll sideways on a phone, in Chromium: after the planner's table and an insight table are scrolled to
 * their far right at 390 px, each row's header cell, the column header above it and the table's caption are still in
 * view, in line and not covered by the cells that scrolled under them, so a reader always knows which table and which
 * row a value belongs to (D-175); the insight table has a number column before its row headers. The page itself still
 * never scrolls sideways (UD-008), and at 320 px no control that Tab reaches in the planner's table is hidden under
 * the sticky column (WCAG 2.4.11).
 *
 * Spec: UD-008, UD-004, UD-002
 */
import type { BrowserContext, Page } from 'playwright-core';
import { expect, it } from 'vitest';
import { describeA11y, type A11yEnv } from './support/a11ySuite.js';
import { openPortalInsight } from './support/insightViews.js';
import { openStudioView } from './support/studioViews.js';

/** What the far-right scroll leaves in view. */
interface ScrolledTable {
  readonly overflowing: boolean;
  readonly scrolled: boolean;
  readonly rowHeads: number;
  readonly rowHeadsInView: number;
  /** Row headers whose column header (the cell above them) is in view and starts where they start. */
  readonly rowHeadsUnderTheirHeader: number;
  readonly captionInView: boolean;
  readonly pageScrollsSideways: boolean;
  /** The column of the first row header: more than 0 when a column (a number, a time) comes before it. */
  readonly rowHeadColumn: number;
}

/** Scrolls the first table that is wider than its region to its far right and reads what stays in view. */
const scrollFirstWideTable = (page: Page): Promise<ScrolledTable> =>
  page.evaluate(() => {
    const regions = [...document.querySelectorAll<HTMLElement>('main [role=region]')];
    const region = regions.find((candidate) => candidate.scrollWidth > candidate.clientWidth + 20);
    const pageScrollsSideways = document.documentElement.scrollWidth > innerWidth;
    if (!region)
      return {
        overflowing: false,
        scrolled: false,
        rowHeads: 0,
        rowHeadsInView: 0,
        rowHeadsUnderTheirHeader: 0,
        captionInView: false,
        pageScrollsSideways,
        rowHeadColumn: -1,
      };
    region.scrollIntoView({ block: 'start' });
    region.scrollLeft = region.scrollWidth;
    const box = region.getBoundingClientRect();
    const inView = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.left >= box.left - 1 && rect.right <= box.right + 1;
    };
    // WHY: a cell is readable when the point just inside its left edge is the cell itself, not a cell over it.
    const onTop = (element: Element) => {
      const rect = element.getBoundingClientRect();
      window.scrollTo(0, scrollY + rect.top - innerHeight / 2);
      const now = element.getBoundingClientRect();
      const hit = document.elementFromPoint(now.left + 4, now.top + now.height / 2);
      return hit !== null && element.contains(hit);
    };
    const heads = [...region.querySelectorAll<HTMLTableCellElement>('tbody th')];
    const columnHeads = [...(region.querySelector('thead tr')?.children ?? [])];
    // WHY: a column before the row headers (a number, a time) must not leave their header behind or out of line.
    const underTheirHeader = (head: HTMLTableCellElement) => {
      const above = columnHeads[head.cellIndex];
      return (
        above !== undefined &&
        inView(above) &&
        Math.abs(above.getBoundingClientRect().left - head.getBoundingClientRect().left) < 1.5
      );
    };
    const caption = region.querySelector('caption > span') ?? region.querySelector('caption');
    return {
      overflowing: true,
      scrolled: region.scrollLeft > 0,
      rowHeads: heads.length,
      rowHeadsInView: heads.filter((head) => inView(head) && onTop(head)).length,
      rowHeadsUnderTheirHeader: heads.filter(underTheirHeader).length,
      captionInView: caption !== null && inView(caption),
      pageScrollsSideways,
      rowHeadColumn: heads[0]?.cellIndex ?? -1,
    };
  });

/** Tabs through the first wide table's controls from its region; returns each one hidden entirely (WCAG 2.4.11). */
async function hiddenFocusStops(page: Page): Promise<string[]> {
  const region = page
    .locator('main [role=region]')
    .filter({ has: page.locator('table') })
    .first();
  await region.focus();
  const hidden: string[] = [];
  for (let press = 0; press < 40; press += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const focused = document.activeElement;
      const scroller = focused?.closest<HTMLElement>('main [role=region]');
      if (!focused || !scroller?.querySelector('table')?.contains(focused)) return null;
      const rect = focused.getBoundingClientRect();
      const box = scroller.getBoundingClientRect();
      const sticky = focused.closest('tr')?.querySelector('th[scope=row]')?.getBoundingClientRect();
      // WHY: hidden means no part of it shows: all of it under the row's sticky header, or outside the region.
      const covered = rect.right <= (sticky?.right ?? box.left) + 1 || rect.left >= box.right - 1;
      const offScreen = rect.bottom <= 0 || rect.top >= innerHeight;
      return { name: focused.textContent?.trim() ?? '', hidden: covered || offScreen };
    });
    if (stop === null) break;
    if (stop.hidden) hidden.push(stop.name);
  }
  return hidden;
}

/** A phone-sized, signed-in context. */
const phone = (env: A11yEnv): Promise<BrowserContext> =>
  env.browser.newContext({ storageState: env.app.authorStorage, viewport: { width: 390, height: 900 } });

describeA11y('[UD-008] a table that scrolls sideways keeps its caption and first column in view', (env) => {
  it('[UD-008] the planner’s table: each outcome and the caption stay in view at the far right', async () => {
    // Arrange
    const context = await phone(env());
    const page = await openStudioView(env().app, context, 'planner');
    // Act
    const table = await scrollFirstWideTable(page);
    // Assert
    expect(table).toMatchObject({
      overflowing: true,
      scrolled: true,
      captionInView: true,
      pageScrollsSideways: false,
    });
    expect(table.rowHeads).toBeGreaterThan(0);
    expect([table.rowHeadsInView, table.rowHeadsUnderTheirHeader]).toEqual([table.rowHeads, table.rowHeads]);
    await context.close();
  });

  it('[UD-008] an insight table: each question and the caption stay in view at the far right', async () => {
    // Arrange
    const context = await phone(env());
    const page = await openPortalInsight(env().app, context, env().app.ids.get('H5P.QuestionSet') ?? '');
    await page.locator('main [role=region] table').first().waitFor({ timeout: 30_000 });
    // Act
    const table = await scrollFirstWideTable(page);
    // Assert: the table measured is «Spørsmåla, vanskelegast først», with its number column before the questions
    expect(table).toMatchObject({
      overflowing: true,
      scrolled: true,
      captionInView: true,
      pageScrollsSideways: false,
      rowHeadColumn: 1,
    });
    expect(table.rowHeads).toBeGreaterThan(0);
    expect([table.rowHeadsInView, table.rowHeadsUnderTheirHeader]).toEqual([table.rowHeads, table.rowHeads]);
    await context.close();
  });

  it('[UD-008] at 320 px, Tab through the planner’s table never puts focus under the sticky column (WCAG 2.4.11)', async () => {
    // Arrange
    const context = await env().browser.newContext({
      storageState: env().app.authorStorage,
      viewport: { width: 320, height: 640 },
    });
    const page = await openStudioView(env().app, context, 'planner');
    // Act
    const hidden = await hiddenFocusStops(page);
    // Assert
    expect(hidden).toEqual([]);
    await context.close();
  });
});
