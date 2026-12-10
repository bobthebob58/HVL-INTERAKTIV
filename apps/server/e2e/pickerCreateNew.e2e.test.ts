/**
 * End-to-end test of journey J1 whole from the Canvas picker (D-201, LTI-005), in full Chromium with third-party
 * cookies and frame storage blocked (D-065). A teacher opens *Add item → External tool* and uses «Lag ny aktivitet»:
 * a new tab of the portal opens on the pattern catalogue, without the ltik in its address, and says it came from
 * Canvas. There the teacher signs in with Feide, makes an activity from a pattern, finds the pattern's guidance on
 * **Rediger** and publishes. Back in the Canvas tab, the list updates itself, marks the activity «Ny» and chooses it;
 * the teacher places it, and the mock Canvas checks the signed answer. From the placed link, Canvas's **Rediger**
 * shows the pattern's guidance too (D-202). A teacher whose Canvas account is not yet joined to Feide is told so;
 * after publishing, an update finds nothing, and opening the picker again once joins the accounts and lists it.
 * The whole server with the built web app and the real content types (../test/support/realWebApp.ts).
 *
 * Spec: LTI-005, PROD-001, AUTH-005, LTI-003, PED-012
 */
import type { Browser, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t, type MessageKey } from '../src/i18n/translate.js';
import { browserTargets, canvasFrameFacts } from '../test/support/canvasFrameFacts.js';
import { recordFlow, type FlowRecord } from '../test/support/flowRecorder.js';
import { openRealWebApp, type RealWebApp } from '../test/support/realWebApp.js';
import { describeWithRealWebApp } from '../test/support/realWebAppPrerequisites.js';
import { AUTHOR_KEY } from '../test/support/runFeideAuthor.js';
import { launchCookieTestChromium } from '../test/support/thirdPartyCookies.js';
import { webText } from '../test/support/webAppTexts.js';
import { addNewcomer, canvasTeacherOf, makeInNewTab, openPicker } from './support/pickerCreateFlow.js';

const nn = (key: MessageKey, params: Record<string, string> = {}) => t(key, params, 'nn');

describeWithRealWebApp('[LTI-005] a teacher makes a new activity from the Canvas picker (J1)', () => {
  let browser: Browser;
  let app: RealWebApp;
  beforeAll(async () => {
    browser = await launchCookieTestChromium();
    app = await openRealWebApp(browser);
  }, 240_000);
  afterAll(async () => {
    await app?.close();
    await browser?.close();
  });

  /**
   * A Canvas tab with its flow record; the mock Canvas's own console is not the tool's. A failed step keeps the
   * server's last log lines beside its screenshot (D-214).
   */
  const canvasTab = async (): Promise<{ page: Page; flow: FlowRecord }> => {
    const page = await (await browser.newContext()).newPage();
    const canvasOrigin = new URL(app.tb.mock.canvas.coursePageUrl()).origin;
    const flow = await recordFlow(page, app.base, {
      ignoreConsole: (m) =>
        m.location().url.startsWith(canvasOrigin) || m.text().includes('fullscreen is not allowed'),
      serverLogs: app.tb.logs,
    });
    return { page, flow };
  };

  /**
   * Where each tab of the flow is, what the newest one says, what each frame of the Canvas tab shows to the driver,
   * and where the browser itself lists the pages and frames.
   */
  const tabFacts = (page: Page) => async () => {
    const tabs = page.context().pages();
    const text = await tabs
      .at(-1)
      ?.locator('main')
      .textContent({ timeout: 1_000 })
      .catch(() => 'unreadable');
    const [frames, browserLists] = await Promise.all([canvasFrameFacts(page), browserTargets(page)]);
    const places = tabs.map((tab) => new URL(tab.url()).pathname);
    return { tabs: places, text: text?.slice(0, 600), frames, browserLists };
  };

  it('[LTI-005][PROD-001][PED-012] a joined teacher makes, publishes and places a new activity, and edits it in Canvas', async () => {
    // Arrange: the run author, whose Canvas login ID is their Feide ID
    const teacher = canvasTeacherOf(app, AUTHOR_KEY);
    const { page, flow } = await canvasTab();
    const seen = await flow.run(async () => {
      // Act: the picker, then «Lag ny aktivitet» in a new tab
      flow.step = 'picker';
      const picker = await openPicker(page, app, teacher);
      const firstTimeLine = await picker.locator('#deep-link-first-time').count();
      flow.step = 'new tab';
      const made = await makeInNewTab(page, picker, app, AUTHOR_KEY);
      // Act: back to the Canvas tab, which updates its list
      flow.step = 'back in Canvas';
      await page.bringToFront();
      const choice = picker.locator(`input[value="${made.contentId}"]`);
      await expect.poll(() => choice.isChecked(), { timeout: 20_000 }).toBe(true);
      const row = await picker.locator('li', { has: choice }).textContent();
      const status = await picker.locator('#deep-link-refresh-status').textContent();
      // Act: place it
      flow.step = 'place';
      await picker.getByRole('button', { name: nn('deepLink.submit') }).click();
      await expect.poll(() => app.tb.mock.canvas.deepLinkResponses.length, { timeout: 15_000 }).toBe(1);
      const [record] = app.tb.mock.canvas.deepLinkResponses;
      const item = record?.items[0] as { custom: Record<string, string> };
      // Act: the placed link, as the teacher; Rediger in Canvas
      flow.step = 'edit in Canvas';
      await page.goto(
        app.tb.mock.canvas.coursePageUrl({
          user: teacher,
          resourceLinkId: `e2e-picker-${made.contentId}`,
          custom: item.custom,
          platformStorage: true,
        }),
      );
      const tool = page.frameLocator('#tool_content');
      await tool.getByRole('tab', { name: webText('activity.tabEdit') }).click();
      // WHY: Canvas's frame is narrower than a wide screen, so the guidance starts folded there (D-202).
      const summary = tool.getByText(webText('patternGuide.summary'), { exact: true });
      await summary.waitFor({ timeout: 30_000 });
      const guide = tool.locator('details', { has: summary });
      const startedOpen = await guide.evaluate((details: HTMLDetailsElement) => details.open);
      if (!startedOpen) await summary.click();
      await guide.getByRole('heading', { level: 2, name: made.patternName }).waitFor({ timeout: 10_000 });
      await made.tab.close();
      return { firstTimeLine, made, row, status, record, item };
    }, tabFacts(page));
    await flow.settled();
    const title = (await app.tb.db.h5PContent.findUniqueOrThrow({ where: { id: seen.made.contentId } }))
      .title;
    // Assert: the new tab opened the catalogue in the picker's language, marked as from Canvas, without the ltik
    expect(seen.firstTimeLine).toBe(0);
    expect(seen.made.opened.pathname).toBe('/laeringsdesign');
    expect(Object.fromEntries(seen.made.opened.searchParams)).toEqual({ lang: 'nn', kjelde: 'canvas' });
    expect(seen.made.lines).toEqual(['catalogue', 'after login', 'published']);
    expect(seen.made.guidance).toBe(true);
    // Assert: back in Canvas, the new activity is marked «Ny» and chosen, and the status says so
    expect(seen.row).toContain(nn('deepLink.newTag'));
    expect(seen.status).toBe(nn('deepLink.refresh.chosen', { title }));
    // Assert: Canvas accepted one link to the new activity
    expect(seen.record?.problems).toEqual([]);
    expect(seen.item.custom).toEqual({ contentId: seen.made.contentId });
    expect(flow.problems).toEqual([]);
    await page.context().close();
  }, 300_000);

  it('[LTI-005][AUTH-005] a first-time teacher is told to reopen the picker once, and then finds the activity', async () => {
    // Arrange: a staff author who has never signed in to the portal
    const key = addNewcomer(app, 'newcomer');
    const teacher = canvasTeacherOf(app, key);
    const { page, flow } = await canvasTab();
    const seen = await flow.run(async () => {
      // Act: the picker, then «Lag ny aktivitet»; the new tab signs the teacher in for the first time
      flow.step = 'picker';
      const picker = await openPicker(page, app, teacher);
      const firstTime = await picker.locator('#deep-link-first-time').textContent();
      flow.step = 'new tab';
      const made = await makeInNewTab(page, picker, app, key);
      await made.tab.close();
      // Act: back in Canvas, «Oppdater lista» finds nothing: the Canvas account is not joined yet
      flow.step = 'update';
      await page.bringToFront();
      await picker.getByRole('button', { name: nn('deepLink.create.refresh') }).click();
      const status = picker.locator('#deep-link-refresh-status');
      await expect.poll(() => status.textContent(), { timeout: 15_000 }).not.toBe('');
      const updateStatus = await status.textContent();
      const afterUpdate = await picker.locator(`input[value="${made.contentId}"]`).count();
      // Act: the picker is closed and opened again from Canvas
      flow.step = 'reopen';
      const again = await openPicker(page, app, teacher);
      const choice = again.locator(`input[value="${made.contentId}"]`);
      await choice.waitFor({ timeout: 15_000 });
      return {
        firstTime,
        made,
        updateStatus,
        afterUpdate,
        listedAfterReopen: await choice.isEnabled(),
        firstTimeAfterReopen: await again.locator('#deep-link-first-time').count(),
      };
    }, tabFacts(page));
    const joined = await app.tb.db.authAuditEvent.count({
      where: { event: 'link.feide-lti', actorUserId: await app.tb.feideAccount(key) },
    });
    // Assert: the first picker said what the first time needs; the update could not list the activity
    expect(seen.firstTime).toBe(nn('deepLink.create.firstTime'));
    expect(seen.made.lines).toEqual(['catalogue', 'after login', 'published']);
    expect([seen.updateStatus, seen.afterUpdate]).toEqual([nn('deepLink.refresh.unchanged'), 0]);
    // Assert: opening the picker again joined the accounts once, listed the activity and dropped the line
    expect(joined).toBe(1);
    expect(seen.listedAfterReopen).toBe(true);
    expect(seen.firstTimeAfterReopen).toBe(0);
    expect(flow.problems).toEqual([]);
    await page.context().close();
  }, 300_000);
});
