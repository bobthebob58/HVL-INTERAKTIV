/**
 * launchHop — opens the mock Canvas's course page, and holds the launch request its frame posts to the tool until the
 * browser driver has let go of the page the frame is leaving, so that the driver cannot lose the frame on the way.
 *
 * Why: the mock Canvas submits the launch form as soon as its page loads, so the tool's frame moves from one site to
 *      another within milliseconds. The driver can then forget the frame's new page: the browser loads and draws the
 *      activity, but every wait inside the frame runs out its time. A test of the launch should fail only when the
 *      launch does.
 * Spec: LTI-003, NFR-004
 * Invariants:
 *   - Every browser test that launches through the mock Canvas opens the course page with {@link openCourse}.
 *   - The request goes on unchanged: same method, cookies, headers and body.
 *   - A question to the page that fails is not hidden; the request then stays unsent and the flow fails.
 *   - A page that launches in Chromium has its browser cache turned off by Playwright (every page with a route has),
 *     so each launch in it fetches the player's files again, and a test about caching must not use this.
 *   - The hold can go when a Playwright release deletes only a session's own entry.
 * Collaborators: playwright-core 1.66.1 (`Page.route`), tools/mock-platform/canvasPages.mjs (the page that submits
 *   the launch form).
 * Tests: apps/server/test/support/courseLaunches.test.ts (no browser test opens the page without it); every
 *   end-to-end test that launches through the mock Canvas runs it.
 */
import type { Page } from 'playwright-core';
import type { LaunchSpec, MockPlatform } from '../../../../tools/mock-platform/mockPlatform.mjs';

/** The pages whose launches are held already. */
const held = new WeakSet<Page>();

/** Holds every launch POST of `page` until the page has answered one question from the driver. */
async function holdLaunchForDriver(page: Page, toolUrl: string): Promise<void> {
  await page.route(`${toolUrl}/lti/launch`, async (route) => {
    // UPSTREAM: https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/chromium/crPage.ts
    // (`FrameSession.dispose`): when a frame leaves a site, Playwright 1.66.1 drops the frame's earlier session only
    // when the main page has answered its `Page.enable`, and then deletes whatever session the frame has. A question
    // asked on the same page session is answered after that, so the frame's next session can no longer be the one
    // deleted. Remove the hold when a release deletes only a session's own entry.
    if (route.request().method() === 'POST') await page.evaluate(() => 0);
    await route.fallback();
  });
}

/**
 * Opens a course page of the mock Canvas, which launches the tool in its frame `tool_content`. The launch is held for
 * the driver, once for each page however many times the page launches.
 * @param page - The page to open it in.
 * @param canvas - The mock Canvas; its launches go to its own `toolUrl`.
 * @param spec - Who launches what, and from where.
 * @spec LTI-003
 */
export async function openCourse(
  page: Page,
  canvas: MockPlatform['canvas'],
  spec: LaunchSpec,
): Promise<void> {
  // WHY: the fault is in Playwright's code for Chromium alone; the other engines need no hold, and keep their cache.
  const engine = page.context().browser()?.browserType().name();
  if (engine !== 'firefox' && engine !== 'webkit' && !held.has(page)) {
    held.add(page);
    await holdLaunchForDriver(page, canvas.toolUrl);
  }
  await page.goto(canvas.coursePageUrl(spec));
}
