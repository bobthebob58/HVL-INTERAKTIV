/**
 * End-to-end test of archiving an activity that is placed in Canvas (D-181), in full Chromium with third-party
 * cookies and frame storage blocked (D-065): a student opens the author's QuestionSet from the mock Canvas, fills two
 * gaps and the player saves the progress; the teacher archives the activity on its **Deling** tab, where the question
 * names the one Canvas course; the student's next open shows «Ikkje tilgjengeleg» (LTI-006); the teacher restores it
 * from «Arkivert» on the start page; and the student's next open is back at the Blanks question with both words, the
 * saved progress kept. The whole server with the built web app and the real content types. Each step runs in a flow
 * record, so a failed one names itself, keeps a screenshot and the server's last log lines, and says what each frame
 * of its page shows (D-214).
 *
 * Spec: PROD-016, LTI-006, PROD-008, UD-006
 */
import { randomUUID } from 'node:crypto';
import type { Browser, Frame, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { CANVAS_USERS, type LaunchSpec } from '../../../tools/mock-platform/mockPlatform.mjs';
import { browserTargets, canvasFrameFacts, frameAddress } from '../test/support/canvasFrameFacts.js';
import { recordFlow, redactTokens, type FlowRecord } from '../test/support/flowRecorder.js';
import { openRealWebApp, type BrowserStorage, type RealWebApp } from '../test/support/realWebApp.js';
import { describeWithRealWebApp } from '../test/support/realWebAppPrerequisites.js';
import { launchCookieTestChromium } from '../test/support/thirdPartyCookies.js';
import { startedPlayer } from './support/gradeBridgeFlow.js';
import { openCourse } from './support/launchHop.js';

/** The two gaps the student fills, as the example accepts them. */
const WORDS = ['undervegsvurdering', 'framover'] as const;

/** The values of the gaps the student sees. */
const gapValues = (player: Frame) =>
  player
    .locator('.h5p-text-input:visible')
    .evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));

/**
 * Each frame of the Canvas page with its first heading, so a poll that never sees «Ikkje tilgjengeleg» names the
 * page each frame is on.
 */
const framesSeen = async (page: Page): Promise<{ address: string; h1: string | null }[]> => {
  const seen: { address: string; h1: string | null }[] = [];
  for (const frame of page.frames()) {
    const heading = await frame
      .locator('h1')
      .first()
      .textContent({ timeout: 500 })
      .catch(() => null);
    seen.push({
      address: frameAddress(frame.url()),
      h1: heading === null ? null : redactTokens(heading.trim()),
    });
  }
  return seen;
};

describeWithRealWebApp('[PROD-016] archiving an activity that is placed in Canvas', () => {
  let browser: Browser;
  let app: RealWebApp;
  let contentId: string;
  const launch: LaunchSpec = {
    user: { sub: `e2e-archive-${randomUUID()}`, roles: CANVAS_USERS.student.roles },
    course: { id: `e2e-archive-${randomUUID()}`, label: 'PED101', title: 'Veke 49' },
    resourceLinkId: `e2e-archive-${randomUUID()}`,
    // WHY: Playwright's Chromium does not partition storage, so the blocked tool frame has no localStorage (D-065).
    platformStorage: true,
  };
  beforeAll(async () => {
    browser = await launchCookieTestChromium();
    app = await openRealWebApp(browser);
    contentId = app.ids.get('H5P.QuestionSet') ?? '';
    launch.custom = { contentId };
  }, 240_000);
  afterAll(async () => {
    await app?.close();
    await browser?.close();
  });

  /**
   * A new browser for `storage` (the student's when left out) with a flow record of its page; a failed step keeps a
   * screenshot, the server's last log lines and what each frame shows (D-214).
   */
  const recordedTab = async (storage?: BrowserStorage) => {
    const context = await browser.newContext(storage ? { storageState: storage } : {});
    const page = await context.newPage();
    const flow: FlowRecord = await recordFlow(page, app.base, { serverLogs: app.tb.logs });
    const facts = async () => ({
      frames: await canvasFrameFacts(page),
      browserLists: await browserTargets(page),
    });
    return { context, page, flow, facts };
  };
  const state = () => app.tb.db.h5PUserData.findMany({ where: { contentId, dataType: 'state' } });

  it('[PROD-016][LTI-006] the student sees «Ikkje tilgjengeleg» while it is archived, and resumes after a restore', async () => {
    // Arrange: the student fills two gaps of the Blanks question, and the player saves the progress
    const first = await recordedTab();
    await first.flow.run(async () => {
      first.flow.step = 'first play';
      await openCourse(first.page, app.tb.mock.canvas, launch);
      const player = await startedPlayer(first.page, '/lti/play');
      await player.getByRole('button', { name: 'Start' }).click();
      await player.locator('.h5p-answer:visible').first().click();
      await player.locator('.h5p-question-check-answer:visible, .h5p-theme-check:visible').first().click();
      await player.locator('.h5p-theme-next:visible').click();
      const gaps = player.locator('.h5p-text-input:visible');
      for (const [index, word] of WORDS.entries()) await gaps.nth(index).fill(word);
      await player.locator('.h5p-question-check-answer:visible, .h5p-theme-check:visible').first().click();
      await expect
        .poll(async () => (await state()).map((row) => row.data).join(''), { timeout: 20_000 })
        .toContain(WORDS[1]);
    }, first.facts);
    await first.context.close();
    // Act: the teacher archives it on the Deling tab; the question names the Canvas course
    const teacher = await recordedTab(app.authorStorage);
    const portal = teacher.page;
    const asked = await teacher.flow.run(async () => {
      teacher.flow.step = 'archive';
      await portal.goto(`${app.base}/aktivitet/${contentId}?fane=sharing`);
      await portal.getByRole('button', { name: 'Arkiver' }).click({ timeout: 45_000 });
      const question = portal.getByRole('dialog', { name: /^Arkivere «/ });
      // WHY: the question opens at once and says Canvas is being checked; the count fills in when it answers (D-190).
      await expect
        .poll(() => question.getByRole('status').textContent(), { timeout: 30_000 })
        .toContain('emne');
      const text = (await question.textContent()) ?? '';
      await question.getByRole('button', { name: 'Arkiver' }).click();
      await portal.getByRole('region', { name: 'Arkivert' }).waitFor({ timeout: 30_000 });
      return text;
    }, teacher.facts);
    // Act: the student opens it again from Canvas
    const archived = await recordedTab();
    await archived.flow.run(async () => {
      archived.flow.step = 'archived launch';
      await openCourse(archived.page, app.tb.mock.canvas, launch);
      await expect
        .poll(() => framesSeen(archived.page), { timeout: 45_000 })
        .toContainEqual(expect.objectContaining({ h1: 'Ikkje tilgjengeleg' }));
    }, archived.facts);
    await archived.context.close();
    // Act: the teacher restores it from «Arkivert»; the student opens it once more
    await teacher.flow.run(async () => {
      teacher.flow.step = 'restore';
      await portal
        .getByRole('region', { name: 'Arkivert' })
        .getByRole('button', { name: /^Hent fram att/ })
        .click();
      await portal.getByRole('region', { name: 'Arkivert' }).waitFor({ state: 'detached', timeout: 30_000 });
    }, teacher.facts);
    const restored = await recordedTab();
    const resumed = await restored.flow.run(async () => {
      restored.flow.step = 'resumed launch';
      await openCourse(restored.page, app.tb.mock.canvas, launch);
      const resumedPlayer = await startedPlayer(restored.page, '/lti/play');
      await expect.poll(() => gapValues(resumedPlayer), { timeout: 30_000 }).toHaveLength(3);
      return gapValues(resumedPlayer);
    }, restored.facts);
    // Assert
    expect(asked).toContain('Han er i bruk i minst eitt emne i Canvas.');
    expect(resumed).toEqual([...WORDS, '']);
    expect(await state()).toHaveLength(1);
    expect(
      await app.tb.db.auditEvent.findMany({
        where: { targetId: contentId, action: { in: ['content.archive', 'content.restore'] } },
        orderBy: { at: 'asc' },
        select: { action: true },
      }),
    ).toEqual([{ action: 'content.archive' }, { action: 'content.restore' }]);
    await restored.context.close();
    await teacher.context.close();
  }, 300_000);
});
