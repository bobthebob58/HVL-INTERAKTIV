/**
 * memoryGamePlay — plays the «Minnespel» of ./memoryGameActivity.ts in Chromium: with the keyboard alone, as H5P's
 * own instructions say (arrow keys, then Enter), or with the pointer; and reads which cards show the same picture.
 *
 * Why: D-204 offers Memory Game because a learner can play it to the end with the keyboard. The browser test and the
 *      accessibility file play it the same way, so both use these steps.
 * Spec: H5P-002, UD-030
 * Invariants:
 *   - The keyboard run presses keys only; it reads the page to know where focus is and which cards match, as a
 *     person sees and remembers the pictures.
 *   - A pair counts as found when both cards carry H5P's `h5p-matched`; each step waits for that, not for a time.
 *   - `where` is the document that holds the game: the player page itself, or the player frame of a Canvas view.
 * Collaborators: ./memoryGameActivity.ts, playwright-core.
 * Tests: apps/server/test/h5p/memoryGame.browser.int.test.ts, apps/server/a11y/memoryGame.a11y.test.ts
 */
import type { Frame, Page } from 'playwright-core';

/** One card: H5P's focusable wrapper around the card. */
export const CARD = '.h5p-memory-wrap';
const MATCHED = '.h5p-memory-card.h5p-matched';
const TURNED = '.h5p-memory-card.h5p-flipped';

/**
 * Turns the card at `index` with the pointer, once the card has stopped turning.
 * UPSTREAM: https://github.com/h5p/h5p-memory-game/blob/8f3591a2df181d71e4b6c5ca1a606134204e489f/src/styles/memory-game.css#L59-L74
 * WHY: a card turns back in a 0.6 s rotation. A click during it reaches the card yet turns nothing, and Playwright
 *      cannot tell, so the step waits until the card's own animations have ended, as a person waits to see it.
 */
async function turn(where: Page | Frame, index: number): Promise<void> {
  const card = where.locator(CARD).nth(index);
  await card.evaluate(
    (wrapper) =>
      new Promise<void>((done) => {
        const moving = () => wrapper.getAnimations({ subtree: true }).some((a) => a.playState === 'running');
        const check = () => (moving() ? requestAnimationFrame(check) : done());
        check();
      }),
  );
  await card.locator('.h5p-front').click();
}

/** For each card, the index of the other card with the same picture. */
async function partners(where: Page | Frame): Promise<number[]> {
  const pictures = await where
    .locator(`${CARD} .h5p-back img`)
    .evaluateAll((images) => images.map((image) => image.getAttribute('src') ?? ''));
  return pictures.map((src, i) => pictures.findIndex((other, j) => j !== i && other === src));
}

/** The index of the focused card, or -1. */
const focusedCard = (where: Page | Frame) =>
  where.evaluate(
    (selector) => [...document.querySelectorAll(selector)].indexOf(document.activeElement as Element),
    CARD,
  );

/** Whether the card at `index` has been matched. */
const isMatched = (where: Page | Frame, index: number) =>
  where
    .locator(CARD)
    .nth(index)
    .locator(MATCHED)
    .count()
    .then((n) => n > 0);

/** Whether the card at `index` shows its picture. */
const isTurned = (where: Page | Frame, index: number) =>
  where
    .locator(CARD)
    .nth(index)
    .locator(TURNED)
    .count()
    .then((n) => n > 0);

/** Moves focus to the card at `index` with Home and the right arrow, from a focused card. */
async function arrowTo(page: Page, where: Page | Frame, index: number, cards: number): Promise<void> {
  await page.keyboard.press('Home');
  for (let presses = 0; presses < cards && (await focusedCard(where)) !== index; presses++)
    await page.keyboard.press('ArrowRight');
  const at = await focusedCard(where);
  if (at !== index) throw new Error(`the arrow keys reached card ${at + 1}, not card ${index + 1}`);
}

/**
 * Tabs to the first card, then finds every pair with the arrow keys and Enter.
 * @param page - The page whose keyboard is pressed.
 * @param where - The document that holds the game.
 * @returns How many cards are matched at the end, and how many there are.
 */
export async function playByKeyboard(
  page: Page,
  where: Page | Frame,
): Promise<{ matched: number; cards: number }> {
  for (let presses = 0; presses < 25 && (await focusedCard(where)) < 0; presses++)
    await page.keyboard.press('Tab');
  const pairs = await partners(where);
  for (const [i, j] of pairs.entries()) {
    if (j < i || (await isMatched(where, i))) continue;
    await arrowTo(page, where, i, pairs.length);
    await page.keyboard.press('Enter');
    await arrowTo(page, where, j, pairs.length);
    await page.keyboard.press('Enter');
    await where.locator(CARD).nth(j).locator(MATCHED).waitFor();
  }
  return { matched: await where.locator(MATCHED).count(), cards: pairs.length };
}

/**
 * Turns two cards that do not match with the pointer; they stay turned until the next card is turned.
 * @param where - The document that holds the game.
 */
export async function turnTwoWrongCards(where: Page | Frame): Promise<void> {
  const pairs = await partners(where);
  const other = pairs.findIndex((j, i) => i > 0 && j !== 0);
  await turn(where, 0);
  await turn(where, other);
  await where.waitForFunction((selector) => document.querySelectorAll(selector).length === 2, TURNED);
}

/**
 * Finds every pair with the pointer. A turned card is disabled, so of each pair the card not turned goes first.
 * @param where - The document that holds the game.
 */
export async function finishByPointer(where: Page | Frame): Promise<void> {
  const pairs = await partners(where);
  for (const [i, j] of pairs.entries()) {
    if (j < i || (await isMatched(where, i))) continue;
    // UPSTREAM: https://github.com/h5p/h5p-memory-game/blob/8f3591a2df181d71e4b6c5ca1a606134204e489f/src/scripts/memory-game.js#L234-L256
    // a third turned card turns the others back, its mate too; so the second card may need turning after the first.
    for (const card of (await isTurned(where, i)) ? [j, i] : [i, j])
      if (!(await isTurned(where, card))) await turn(where, card);
    await where.locator(CARD).nth(j).locator(MATCHED).waitFor();
  }
}
