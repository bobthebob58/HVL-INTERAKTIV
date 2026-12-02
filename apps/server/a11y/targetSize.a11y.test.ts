/**
 * Pointer targets of at least 24 × 24 CSS px (WCAG 2.5.8) on every web view, in the page and in every frame it holds
 * (the H5P player, and on the Rediger tab and /aktivitet/ny H5P's editor and content-type list, which must be
 * measured), and in the player of each content type, fresh and once its first task is answered
 * (./support/views.ts `startAndAnswer`), and CoursePresentation's also at phone sizes (320 × 640, 390 × 844), where
 * it sizes its bar and footer as a share of the player. A smaller target passes only through
 * one of 2.5.8's exceptions (spacing, a link inside a sentence) or as a slider, and every such target is printed,
 * so the H5P exceptions are on record. A button H5P shows as its icon alone on a phone is measured as a 48 px circle
 * (D-191).
 *
 * Spec: UD-005, UD-011
 */
import { expect, it } from 'vitest';
import { describeA11y } from './support/a11ySuite.js';
import { CONTENT_TYPES, viewName, WEB_VIEWS, type WebView } from './support/catalogue.js';
import { playerFrame } from './support/pages.js';
import { measureTargets, measureTargetsEverywhere, type MeasuredTarget } from './support/targetSizes.js';
import { openView, startAndAnswer, waitForStillness } from './support/views.js';

/** Prints the targets that pass only through an exception and returns the ones that fail. */
const failing = (label: string, targets: readonly MeasuredTarget[]): string[] => {
  const excepted = targets.filter((t) => t.verdict !== 'size' && t.verdict !== 'fails');
  if (excepted.length) {
    console.info(
      `UD-005 ${label}: smaller than 24 px by exception\n  ${excepted
        .map((t) => `${t.verdict}: ${t.name} ${t.width}×${t.height}`)
        .join('\n  ')}`,
    );
  }
  return targets.filter((t) => t.verdict === 'fails').map((t) => `${t.name} ${t.width}×${t.height}`);
};

/** Whether a view holds H5P's editor (or its content-type list), whose targets must then be among those measured. */
const holdsEditor = (view: WebView): boolean =>
  (view.kind === 'activity' && view.tab === 'edit') ||
  (view.kind === 'route' && view.path === '/aktivitet/ny');

describeA11y('[UD-005] target size', (env) => {
  it.each(WEB_VIEWS.map((view) => [viewName(view), view] as const))(
    '[UD-005] %s: every target of the page and its frames is 24 × 24 px or excepted',
    async (name, view) => {
      // Arrange
      const { app, browser } = env();
      const context = await browser.newContext({ storageState: app.authorStorage });
      const page = await openView(app, context, view, { signedIn: true });
      // Act
      const targets = await measureTargetsEverywhere(page);
      // Assert
      expect(targets.filter((t) => t.name.startsWith('page: ')).length).toBeGreaterThanOrEqual(2);
      if (holdsEditor(view)) expect(targets.some((t) => t.name.startsWith('H5P iframe: '))).toBe(true);
      expect(failing(name, targets)).toEqual([]);
      await context.close();
    },
  );

  it.each(CONTENT_TYPES)(
    '[UD-005] %s: every target of the player is 24 × 24 px or excepted',
    async (type) => {
      // Arrange
      const { app, browser } = env();
      const context = await browser.newContext();
      const page = await openView(app, context, { kind: 'canvas' }, { contentId: app.ids.get(type) ?? '' });
      const player = await playerFrame(page);
      // Act
      await waitForStillness(player);
      const fresh = await measureTargets(player);
      await startAndAnswer(player, type);
      await waitForStillness(player);
      const answered = await measureTargets(player);
      // Assert
      expect(failing(`${type} fresh`, fresh)).toEqual([]);
      expect(failing(`${type} started or answered`, answered)).toEqual([]);
      await context.close();
    },
  );

  it.each([
    [320, 640],
    [390, 844],
  ])(
    '[UD-005] H5P.CoursePresentation at %i × %i: every target of the player is 24 × 24 px or excepted',
    async (width, height) => {
      // Arrange
      const { app, browser } = env();
      const context = await browser.newContext({ viewport: { width, height } });
      const contentId = app.ids.get('H5P.CoursePresentation') ?? '';
      const player = await playerFrame(await openView(app, context, { kind: 'canvas' }, { contentId }));
      // Act
      await waitForStillness(player);
      const targets = await measureTargets(player);
      // Assert
      expect(targets.length).toBeGreaterThanOrEqual(4);
      expect(failing(`H5P.CoursePresentation ${width} × ${height}`, targets)).toEqual([]);
      await context.close();
    },
  );

  it('[UD-005] a button H5P shows as its icon alone is a 48 px circle on a phone, not a capsule (D-191)', async () => {
    // Arrange: Blanks 1.14 still uses JoubelUI's buttons, which H5P.Question shortens beside the score bar
    const { app, browser } = env();
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const contentId = app.ids.get('H5P.Blanks') ?? '';
    const player = await playerFrame(await openView(app, context, { kind: 'canvas' }, { contentId }));
    const button = player.locator('button.h5p-joubelui-button').filter({ visible: true }).first();
    await button.waitFor({ timeout: 30_000 });
    await waitForStillness(player);
    // Act: what question.js `removeButtonLabels` does when the buttons do not fit
    const box = await button.evaluate((element) => {
      element.setAttribute('aria-label', element.textContent ?? '');
      element.textContent = '';
      element.classList.add('truncated');
      const { width, height } = element.getBoundingClientRect();
      return { width, height, radius: Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) };
    });
    // Assert
    expect([Math.round(box.width), Math.round(box.height)]).toEqual([48, 48]);
    expect(box.radius).toBeGreaterThanOrEqual(24);
    await context.close();
  });
});
