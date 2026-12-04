/**
 * The start page's pointer touches in a real browser (D-199): under the pointer, an activity card and a phase tile
 * rise and get a deeper shadow, and a grey button gets a Mørk blå 2 edge; a pressed button moves down a pixel. With
 * reduced motion emulated, nothing moves, though the shadow and the edge still change. A control run without the
 * preference must see the card rise and the button move, so the reduced-motion check can fail; there a tile reached
 * from the keyboard shows its focus ring, and nothing draws it through a transition. A pointer moved slowly up into a
 * card's lower edge does not make it bob. A press anywhere on a card, its coloured band included, opens the activity,
 * and so does a press on the lowest row of its place while it is raised; the same holds below a raised phase tile. A
 * phase tile reached from the keyboard keeps both rings of its focus indicator, also under the pointer, where it gets
 * the raised shadow too.
 *
 * Spec: UD-009, UD-005, UD-004, UD-003
 */
import { expect, it } from 'vitest';
import { describeA11y } from './support/a11ySuite.js';
import { recordedMotion, recordMotion } from './support/motionAndNetwork.js';
import { atRest, pointAt, ringOf, startPage, topOf, touches } from './support/pointerTouches.js';

describeA11y('[UD-009] the start page’s pointer touches', (env) => {
  it('[UD-009] with reduced motion, pointing at a card or a tile and pressing a button moves nothing', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ reducedMotion: 'reduce', storageState: app.authorStorage });
    await recordMotion(context);
    // Act
    const { page, cardRise, tileRise, shadows, restingEdge, hoverEdge, pressDrop } = await touches(
      context,
      app.base,
    );
    // Assert
    expect([cardRise, tileRise, pressDrop]).toEqual([0, 0, 0]);
    expect(shadows, 'a deeper shadow is no motion, so it shows under reduced motion too').toEqual([
      true,
      true,
    ]);
    expect([restingEdge === hoverEdge, hoverEdge], 'the edge is no motion either').toEqual([
      false,
      'rgb(0, 67, 87)',
    ]);
    expect(await recordedMotion(page)).toEqual([]);
    await context.close();
  });

  it('[UD-009] control: without the preference, the card and the tile rise, a pressed button moves down, and the focus ring shows at once', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({
      reducedMotion: 'no-preference',
      storageState: app.authorStorage,
    });
    await recordMotion(context);
    // Act
    const { page, cardRise, tileRise, shadows, restingEdge, hoverEdge, pressDrop, ringShown } = await touches(
      context,
      app.base,
    );
    const motion = await recordedMotion(page);
    // Assert
    console.info(`UD-009 control, the start page's touches:\n  ${motion.join('\n  ')}`);
    expect(cardRise).toBeCloseTo(2, 0);
    expect(tileRise).toBeCloseTo(2, 0);
    expect(pressDrop).toBeCloseTo(1, 0);
    expect(shadows).toEqual([true, true]);
    expect([restingEdge === hoverEdge, hoverEdge]).toEqual([false, 'rgb(0, 67, 87)']);
    expect(motion.some((line) => line.includes('transition translate'))).toBe(true);
    expect(ringShown, 'the tile reached from the keyboard draws its focus ring in this run').toBe(true);
    expect(
      motion.filter((line) => /transition (outline|box-shadow)/.test(line)),
      'the focus ring shows at once',
    ).toEqual([]);
    await context.close();
  });

  it('[UD-009] a pointer moved slowly up into a card’s lower edge does not make the card bob', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({
      reducedMotion: 'no-preference',
      storageState: app.authorStorage,
    });
    const { page, card } = await startPage(context, app.base);
    await atRest(page, card);
    const box = await card.boundingBox();
    if (!box) throw new Error('the card has no box');
    const tops: number[] = [];
    // Act: upward through its lower 3 px, a quarter of a pixel at a time, 60 ms apart
    for (let y = box.y + box.height + 1; y > box.y + box.height - 3; y -= 0.25) {
      await page.mouse.move(box.x + 50, y);
      await page.waitForTimeout(60);
      tops.push(Math.round((await topOf(card)) * 10) / 10);
    }
    // Assert: the card rises once and stays up; it never turns back down
    const steps = tops
      .slice(1)
      .map((top, i) => Math.sign(top - (tops[i] ?? top)))
      .filter(Boolean);
    expect(
      steps.filter((step, i) => i && step !== steps[i - 1]),
      tops.join(' '),
    ).toEqual([]);
    expect((tops[0] ?? 0) - (tops.at(-1) ?? 0)).toBeCloseTo(2, 0);
    await context.close();
  });

  it('[UD-005] a press anywhere on an activity card, away from its title, on its band or below it raised, opens the activity', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ storageState: app.authorStorage });
    const { page, card } = await startPage(context, app.base);
    const href = await card.getByRole('link').getAttribute('href');
    const box = await card.boundingBox();
    if (!box) throw new Error('the card has no box');
    // Act: near its lower corner; on the coloured band along its top; and on the lowest row of its place while it is
    // raised, which its list item under the pointer keeps (the card rises 2 px, the item does not move)
    const opened: string[] = [];
    for (const [x, y, raised] of [
      [box.x + box.width - 12, box.y + box.height - 12, false],
      [box.x + box.width / 2, box.y + 3, false],
      [box.x + box.width / 2, box.y + box.height - 1, true],
    ] as const) {
      if (raised) await pointAt(page, card);
      await page.mouse.click(x, y);
      await page.waitForURL((url) => url.pathname === href, { timeout: 30_000 });
      opened.push(new URL(page.url()).pathname);
      await page.goBack();
      await card.waitFor({ timeout: 60_000 });
    }
    // Assert
    expect(opened).toEqual([href, href, href]);
    await context.close();
  });

  it('[UD-005] a press on the strip a raised phase tile leaves below opens its page', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ storageState: app.authorStorage });
    const { page, tile } = await startPage(context, app.base);
    const target = new URL((await tile.getAttribute('href')) ?? '', page.url()).href;
    await atRest(page, tile);
    const box = await tile.boundingBox();
    if (!box) throw new Error('the tile has no box');
    // Act: raise it, then press on the lowest row of its place, which the tile has left (it rises 2 px)
    await pointAt(page, tile);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height - 1);
    await page.waitForURL((url) => url.href === target, { timeout: 30_000 });
    // Assert
    expect(page.url()).toBe(target);
    await context.close();
  });

  it('[UD-004] a phase tile reached from the keyboard keeps both rings of its focus indicator, also under the pointer, where it gets the deeper shadow', async () => {
    // Arrange
    const { app, browser } = env();
    const context = await browser.newContext({ storageState: app.authorStorage });
    const { page, tile } = await startPage(context, app.base);
    await tile.scrollIntoViewIfNeeded();
    // Act: reach the tile with Tab, as a keyboard user does
    await tile.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    const focused = await ringOf(tile);
    await pointAt(page, tile);
    const pointedAt = await ringOf(tile);
    // Assert: Mørk blå 2 outside, white inside (focus-outer, focus-inner)
    for (const ring of [focused, pointedAt]) {
      expect(ring.visible).toBe(true);
      expect(ring.outline).toBe('rgb(0, 67, 87)');
      expect(ring.shadow).toContain('rgb(255, 255, 255)');
    }
    expect(pointedAt.shadow, 'the raised shadow beside the rings, as an unfocused tile gets').toContain(
      '0px 6px 16px',
    );
    await context.close();
  });
});
