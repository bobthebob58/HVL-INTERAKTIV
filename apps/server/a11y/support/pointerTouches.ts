/**
 * pointerTouches — reads the start page's pointer touches in a real browser (D-199): where an element rests and how
 * far it rises under the pointer, whether its shadow changes, a grey button's edge and its press, and the focus
 * indicator a focused element draws.
 *
 * Why: the touches' tests (UD-009, UD-005, UD-004) state what a person sees; these helpers move the pointer and the
 *      keyboard focus and wait for what is drawn, so each test reads as one claim.
 * Spec: UD-009, UD-005, UD-004
 * Invariants:
 *   - The pointer is moved, never a script's `hover` or `click`: the page's `:hover` rules and its layers decide.
 *   - A reading waits two frames and for every animation on the element to end, so a transition's middle is never read.
 * Collaborators: ./pages.ts (`openWebPage`).
 * Tests: apps/server/a11y/pointerTouches.a11y.test.ts
 */
import type { BrowserContext, Locator, Page } from 'playwright-core';
import { openWebPage } from './pages.js';

/** Where an element's top edge is now, in CSS px. */
export const topOf = (target: Locator): Promise<number> =>
  target.evaluate((el) => el.getBoundingClientRect().top);

/** Waits two frames, so a change of state has been drawn, then for every animation on `target` to end. */
export const settled = (target: Locator): Promise<void> =>
  target.evaluate(async (el) => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    await Promise.all(el.getAnimations().map((animation) => animation.finished));
  });

/**
 * Moves the pointer to a point inside `target`, away from its middle, where a card's title is not.
 * @param page - The page the pointer is on.
 * @param target - The element to point at.
 */
export async function pointAt(page: Page, target: Locator): Promise<void> {
  const box = await target.boundingBox();
  if (!box) throw new Error('the element has no box');
  await page.mouse.move(box.x + box.width - 12, box.y + box.height - 12);
  await settled(target);
}

/**
 * Brings `target` into view with the pointer away from it.
 * @param page - The page the pointer is on.
 * @param target - The element to read.
 * @returns Where its top rests, in CSS px.
 */
export async function atRest(page: Page, target: Locator): Promise<number> {
  await target.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await settled(target);
  return topOf(target);
}

/** The shadow `target` draws now. */
export const shadowOf = (target: Locator): Promise<string> =>
  target.evaluate((el) => getComputedStyle(el).boxShadow);

/**
 * How far `target` rises while the pointer is on it, and whether its shadow changes.
 * @param page - The page the pointer is on.
 * @param target - The element to point at.
 * @returns The rise in CSS px, and whether the shadow under the pointer differs from the one at rest.
 */
export async function riseOf(page: Page, target: Locator): Promise<{ rise: number; shadowChanged: boolean }> {
  const resting = await atRest(page, target);
  const restingShadow = await shadowOf(target);
  await pointAt(page, target);
  return { rise: resting - (await topOf(target)), shadowChanged: restingShadow !== (await shadowOf(target)) };
}

/** The focus indicator a focused element draws. */
export const ringOf = (target: Locator) =>
  target.evaluate((el) => {
    const style = getComputedStyle(el);
    return { visible: el.matches(':focus-visible'), outline: style.outlineColor, shadow: style.boxShadow };
  });

/**
 * Opens the start page and finds its first activity card, first phase tile and the «Logg ut» button.
 * @param context - A browser context with an author's sign-in.
 * @param base - The web app's address.
 * @returns The page and the three elements.
 */
export async function startPage(context: BrowserContext, base: string) {
  const page = await openWebPage(context, base, '/');
  const phases = page
    .getByRole('heading', { name: 'Planlegg etter fasane' })
    .locator('xpath=ancestor::section');
  await phases.waitFor({ timeout: 60_000 });
  return {
    page,
    card: page.locator('main article').first(),
    tile: phases.getByRole('link').first(),
    button: page.getByRole('button', { name: 'Logg ut' }),
  };
}

/**
 * What each touch does: how far the card and the tile rise and whether their shadows change, the button's edge under
 * the pointer and its press; last, the tile is reached from the keyboard, so its focus ring is drawn in the run too.
 * @param context - A browser context with an author's sign-in.
 * @param base - The web app's address.
 * @returns The page, what each touch did, and whether the tile then showed its focus ring.
 */
export async function touches(context: BrowserContext, base: string) {
  const { page, card, tile, button } = await startPage(context, base);
  const { rise: cardRise, shadowChanged: cardShadow } = await riseOf(page, card);
  const { rise: tileRise, shadowChanged: tileShadow } = await riseOf(page, tile);
  const buttonAt = await atRest(page, button);
  const restingEdge = await button.evaluate((el) => getComputedStyle(el).borderTopColor);
  await pointAt(page, button);
  const hoverEdge = await button.evaluate((el) => getComputedStyle(el).borderTopColor);
  await page.mouse.down();
  await settled(button);
  const pressDrop = (await topOf(button)) - buttonAt;
  // WHY: release away from the button, so «Logg ut» is not pressed.
  await page.mouse.move(0, 0);
  await page.mouse.up();
  // WHY: the focus ring is drawn only for the keyboard; reached so, a transition on it would be recorded too.
  await tile.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await settled(tile);
  const ringShown = (await ringOf(tile)).visible;
  return {
    page,
    cardRise,
    tileRise,
    shadows: [cardShadow, tileShadow],
    restingEdge,
    hoverEdge,
    pressDrop,
    ringShown,
  };
}
