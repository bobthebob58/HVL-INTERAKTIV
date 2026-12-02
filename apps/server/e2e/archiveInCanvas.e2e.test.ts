/**
 * End-to-end test of archiving an activity that is placed in Canvas (D-181), in full Chromium with third-party
 * cookies and frame storage blocked (D-065): a student opens the author's QuestionSet from the mock Canvas, fills two
 * gaps and the player saves the progress; the teacher archives the activity on its **Deling** tab, where the question
 * names the one Canvas course; the student's next open shows «Ikkje tilgjengeleg» (LTI-006); the teacher restores it
 * from «Arkivert» on the start page; and the student's next open is back at the Blanks question with both words, the
 * saved progress kept. The whole server with the built web app and the real content types.
 *
 * Spec: PROD-016, LTI-006, PROD-008, UD-006
 */
import { randomUUID } from 'node:crypto';
import type { Browser, Frame, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { CANVAS_USERS, type LaunchSpec } from '../../../tools/mock-platform/mockPlatform.mjs';
import { openRealWebApp, type RealWebApp } from '../test/support/realWebApp.js';
import { describeWithRealWebApp } from '../test/support/realWebAppPrerequisites.js';
import { launchCookieTestChromium } from '../test/support/thirdPartyCookies.js';
import { startedPlayer } from './support/gradeBridgeFlow.js';

/** The two gaps the student fills, as the example accepts them. */
const WORDS = ['undervegsvurdering', 'framover'] as const;

/** The values of the gaps the student sees. */
const gapValues = (player: Frame) =>
  player
    .locator('.h5p-text-input:visible')
    .evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));

/** Whether a frame of the Canvas page shows the friendly «Ikkje tilgjengeleg» page. */
const showsUnavailable = async (page: Page): Promise<boolean> => {
  for (const frame of page.frames()) {
    const heading = await frame
      .locator('h1')
      .first()
      .textContent({ timeout: 500 })
      .catch(() => null);
    if (heading?.trim() === 'Ikkje tilgjengeleg') return true;
  }
  return false;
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

  /** The student's browser opens the activity from the course page in Canvas. */
  const openFromCanvas = async () => {
    const student = await browser.newContext();
    const page = await student.newPage();
    await page.goto(app.tb.mock.canvas.coursePageUrl(launch));
    return { student, page };
  };
  const state = () => app.tb.db.h5PUserData.findMany({ where: { contentId, dataType: 'state' } });

  it('[PROD-016][LTI-006] the student sees «Ikkje tilgjengeleg» while it is archived, and resumes after a restore', async () => {
    // Arrange: the student fills two gaps of the Blanks question, and the player saves the progress
    const first = await openFromCanvas();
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
    await first.student.close();
    // Act: the teacher archives it on the Deling tab; the question names the Canvas course
    const teacher = await browser.newContext({ storageState: app.authorStorage });
    const portal = await teacher.newPage();
    await portal.goto(`${app.base}/aktivitet/${contentId}?fane=sharing`);
    await portal.getByRole('button', { name: 'Arkiver' }).click({ timeout: 45_000 });
    const question = portal.getByRole('dialog', { name: /^Arkivere «/ });
    // WHY: the question opens at once and says Canvas is being checked; the count fills in when it answers (D-190).
    await expect
      .poll(() => question.getByRole('status').textContent(), { timeout: 30_000 })
      .toContain('emne');
    const asked = (await question.textContent()) ?? '';
    await question.getByRole('button', { name: 'Arkiver' }).click();
    await portal.getByRole('region', { name: 'Arkivert' }).waitFor({ timeout: 30_000 });
    // Act: the student opens it again from Canvas
    const archived = await openFromCanvas();
    await expect.poll(() => showsUnavailable(archived.page), { timeout: 45_000 }).toBe(true);
    await archived.student.close();
    // Act: the teacher restores it from «Arkivert»; the student opens it once more
    await portal
      .getByRole('region', { name: 'Arkivert' })
      .getByRole('button', { name: /^Hent fram att/ })
      .click();
    await portal.getByRole('region', { name: 'Arkivert' }).waitFor({ state: 'detached', timeout: 30_000 });
    const restored = await openFromCanvas();
    const resumedPlayer = await startedPlayer(restored.page, '/lti/play');
    await expect.poll(() => gapValues(resumedPlayer), { timeout: 30_000 }).toHaveLength(3);
    const resumed = await gapValues(resumedPlayer);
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
    await restored.student.close();
    await teacher.close();
  }, 300_000);
});
