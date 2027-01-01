/**
 * pickerCreateFlow — the steps of «Lag ny aktivitet» that the picker journeys share (D-201): the Deep Linking picker
 * in the mock Canvas's frame, a teacher of this run whose Canvas login ID is a Feide ID, and the new tab where that
 * teacher signs in with Feide, makes an activity from a pattern and publishes it.
 *
 * Why: the journey runs twice, for a teacher whose Canvas account is joined to Feide and for one whose is not yet;
 *      only what happens back in Canvas differs. The new tab is the portal's own making route, as a teacher meets it
 *      (PROD-001), not a shortcut through the API.
 * Spec: LTI-005, PROD-001, AUTH-005
 * Invariants:
 *   - The pattern is chosen by its shape from `GET /api/studio`, never by ALU's texts (D-082, Q17).
 *   - A new teacher keeps the demo author's realm, affiliations and groups, so the same roles apply (AUTH-002); its
 *     Feide ID and subject belong to this run, so the test bed's close removes the account.
 *   - The new tab's address is read as the teacher's browser opened it, before any navigation.
 *   - The picker is handed back once its list shows and the ltik has left the frame's address (LTI-003); its scripts
 *     run in the head, before the list is parsed, so every control works from the moment it shows (D-218).
 * Collaborators: ../pickerCreateNew.e2e.test.ts, ../../test/support/realWebApp.ts,
 *   ../../../../tools/mock-platform/mockPlatform.mjs.
 * Tests: apps/server/e2e/pickerCreateNew.e2e.test.ts
 */
import { randomBytes, randomUUID } from 'node:crypto';
import type { StudioOverview } from '@hvl-interaktiv/api-contract';
import type { FrameLocator, Page } from 'playwright-core';
import { expect } from 'vitest';
import { CANVAS_USERS, FEIDE_DEMO_USERS } from '../../../../tools/mock-platform/mockPlatform.mjs';
import { t } from '../../src/i18n/translate.js';
import type { RealWebApp } from '../../test/support/realWebApp.js';
import { AUTHOR_KEY } from '../../test/support/runFeideAuthor.js';
import { webText, webTextPattern } from '../../test/support/webAppTexts.js';
import { openCourse } from './launchHop.js';

/** The reason given for each placeholder left at publishing. */
const REASON = 'Teksten blir skriven ferdig saman med emneansvarleg før semesterstart.';

/** A Canvas teacher whose login ID is a Feide ID, as HVL's Canvas sends it (Q4). */
export interface CanvasTeacher {
  readonly sub: string;
  readonly roles: readonly string[];
  readonly loginId: string;
}

/**
 * The Canvas teacher of a mock Feide user, with a subject of this run.
 * @param app - The running server.
 * @param key - The mock Feide user.
 * @returns The teacher.
 */
export function canvasTeacherOf(app: RealWebApp, key: string): CanvasTeacher {
  const loginId = app.tb.mock.feide.users.get(key)?.feideId ?? '';
  return { sub: `e2e-picker-${randomUUID()}`, roles: CANVAS_USERS.teacher.roles, loginId };
}

/**
 * Adds a staff author who has never signed in, so their Canvas account cannot be joined at the first picker.
 * @param app - The running server.
 * @param key - The new mock Feide user's key.
 * @returns The key.
 */
export function addNewcomer(app: RealWebApp, key: string): string {
  const demo = FEIDE_DEMO_USERS.find((user) => user.key === AUTHOR_KEY);
  if (!demo) throw new Error('the mock Feide has no demo author');
  const { sub: _demoSubject, ...rest } = demo;
  const feideId = `${key}.${randomBytes(6).toString('hex')}@hvl.no`;
  app.tb.mock.feide.addUser({ ...rest, key, name: 'Nina Nykomar', email: feideId, feideId });
  return key;
}

/**
 * Opens the picker as Canvas's *Add item → External tool* does, and waits for its list and for the ltik to leave
 * the frame's address.
 * @param page - The Canvas tab.
 * @param app - The running server.
 * @param teacher - Who launches.
 * @returns The picker's frame, with its link and buttons ready to use.
 */
export async function openPicker(page: Page, app: RealWebApp, teacher: CanvasTeacher): Promise<FrameLocator> {
  await openCourse(page, app.tb.mock.canvas, {
    messageType: 'LtiDeepLinkingRequest',
    user: teacher,
    placement: 'assignment_selection',
    custom: { feide_login: '$Canvas.user.loginId', hvl_placement: 'assignment_selection' },
    platformStorage: true,
  });
  const picker = page.frameLocator('#tool_content');
  // WHY: an empty list has no form; the list region is always there.
  await picker.locator('#deep-link-list').waitFor({ timeout: 30_000 });
  // WHY: the picker's scripts run in the head, before the list is parsed, so the list update notes a use of «Lag ny
  // aktivitet» from the moment the link shows (D-218). This wait shows that the ltik has left the frame's address
  // (LTI-003).
  const toolAddress = () => page.frame({ name: 'tool_content' })?.url() ?? 'ltik=';
  await expect.poll(toolAddress, { timeout: 15_000 }).not.toContain('ltik=');
  return picker;
}

/** What the new tab showed and made. */
export interface MadeInNewTab {
  readonly tab: Page;
  readonly contentId: string;
  readonly patternName: string;
  /** The new tab's first address, as the picker's link opened it. */
  readonly opened: URL;
  /** The Canvas line on the catalogue, after the Feide login, and after publishing. */
  readonly lines: readonly string[];
  /** Whether «Rediger» showed the pattern's guidance in the portal (D-202). */
  readonly guidance: boolean;
}

/**
 * Uses the picker's «Lag ny aktivitet»; in the new tab, signs in with Feide, makes an activity from a pattern and
 * publishes it with a reason for each placeholder.
 * @param page - The Canvas tab.
 * @param picker - The picker's frame.
 * @param app - The running server.
 * @param feideKey - The mock Feide user who signs in.
 * @returns The new tab, the activity and what the tab showed.
 */
export async function makeInNewTab(
  page: Page,
  picker: FrameLocator,
  app: RealWebApp,
  feideKey: string,
): Promise<MadeInNewTab> {
  const overview = (await (await fetch(`${app.base}/api/studio`)).json()) as StudioOverview;
  const single = overview.patterns.filter((p) => p.available && p.contentTypes.length === 1);
  const target = single.find((p) => p.contentTypes[0] === 'H5P.MultiChoice') ?? single[0];
  if (!target) throw new Error('content/ has no available single-type pattern');
  const opening = page.context().waitForEvent('page');
  await picker.getByRole('link', { name: new RegExp(`^${t('deepLink.create.link', {}, 'nn')}`) }).click();
  const tab = await opening;
  const opened = new URL(tab.url());
  // WHY: the line starts with its icon, so its text is matched as a part.
  const line = (key: string) => tab.getByText(webText(key));
  const lines: string[] = [];
  // The catalogue, with the Canvas line; the pattern; the Feide login, which comes back to the pattern.
  await line('canvasReturn.line').waitFor({ timeout: 30_000 });
  lines.push('catalogue');
  const catalogue = tab.getByRole('region', { name: webText('studio.catalogueHeading') });
  await catalogue.getByRole('link', { name: target.name.nn, exact: true }).click();
  app.tb.mock.feide.nextLogin(feideKey);
  await tab.getByRole('link', { name: webText('login.action') }).click();
  await tab.getByRole('button', { name: webText('patterns.submit') }).waitFor({ timeout: 30_000 });
  // WHY: `isVisible` does not wait; the line comes when the page's script has run, so it is waited for.
  const afterLogin = await line('canvasReturn.line')
    .waitFor({ timeout: 15_000 })
    .then(() => true)
    .catch(() => false);
  if (afterLogin) lines.push('after login');
  // Create: the draft opens on Rediger with the pattern's guidance.
  await tab.getByRole('button', { name: webText('patterns.submit') }).click();
  await tab.waitForURL(/\/aktivitet\/[0-9a-f-]{36}\?fane=edit$/, { timeout: 60_000 });
  const contentId = new URL(tab.url()).pathname.split('/').pop() ?? '';
  const guidance = await tab
    .getByText(webText('patternGuide.summary'), { exact: true })
    .waitFor({ timeout: 30_000 })
    .then(() => true)
    .catch(() => false);
  // Publish, with a reason for each placeholder left.
  await tab.getByRole('tab', { name: webText('activity.tabCheck') }).click();
  await tab.getByRole('button', { name: webText('publish.open'), exact: true }).click();
  const dialog = tab.getByRole('dialog', { name: webText('publish.title') });
  await dialog.waitFor();
  const reasons = dialog.getByRole('textbox', { name: webTextPattern('publish.reasonLabel') });
  for (const field of await reasons.all()) await field.fill(REASON);
  await dialog.getByRole('button', { name: webText('publish.submit') }).click();
  await tab.getByRole('status').getByText(webText('publish.published'), { exact: true }).waitFor();
  await line('canvasReturn.published').waitFor({ timeout: 10_000 });
  lines.push('published');
  return { tab, contentId, patternName: target.name.nn, opened, lines, guidance };
}
