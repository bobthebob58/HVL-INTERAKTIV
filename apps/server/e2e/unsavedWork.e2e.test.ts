/**
 * End-to-end test of leaving the portal's pages with an editor (D-248), on the built web app with H5P's real editor: with
 * unsaved work a menu link, Back and Forward all make the browser ask, and «no» keeps the text. That holds also where the
 * page was reached by a link of the web app, which would otherwise exchange the page's content without leaving the
 * document. Changing tab on the activity page, and its link to itself, ask nothing and lose nothing.
 *
 * Spec: UD-006, PROD-003, H5P-006
 */
import { chromium, type Browser, type Frame, type Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { leave } from '../test/support/leavingPage.js';
import { openRealWebApp, type RealWebApp } from '../test/support/realWebApp.js';
import { describeWithRealWebApp } from '../test/support/realWebAppPrerequisites.js';
import { webText } from '../test/support/webAppTexts.js';
import { editorFrames, frameAt } from './support/portalFrames.js';

const LONG = 60_000;
const TEXT = 'Ulagra tittel';
const titleIn = (form: Frame) => form.locator('.field-name-extraTitle input').first();
const back = (page: Page) => () => page.evaluate(() => history.back());
const forward = (page: Page) => () => page.evaluate(() => history.forward());
const menuLink = (page: Page) => page.getByRole('link', { name: webText('studio.navPlanner'), exact: true });
const pathOf = (page: Page) => new URL(page.url()).pathname;

describeWithRealWebApp('[UD-006] leaving a page with an editor in the portal', () => {
  let browser: Browser;
  let app: RealWebApp;
  beforeAll(async () => {
    browser = await chromium.launch();
    app = await openRealWebApp(browser);
  }, 240_000);
  afterAll(async () => {
    await app?.close();
    await browser?.close();
  }, 120_000);
  const portalPage = async (path: string): Promise<Page> => {
    const context = await browser.newContext({ storageState: app.authorStorage });
    const page = await context.newPage();
    await page.goto(`${app.base}${path}`);
    return page;
  };
  const tab = (page: Page, key: string) => page.getByRole('tab', { name: webText(key) });
  /** H5P's form on the activity page, with text in its title that is not saved. */
  const typed = async (page: Page) => {
    const { form } = await editorFrames(page, app.draftId);
    await titleIn(form).fill(TEXT);
    return titleIn(form);
  };

  it('[UD-006] a menu link and Back ask; another tab and the page’s link to itself do not', async () => {
    // Arrange: a page of the web app, then the activity page by its link
    const page = await portalPage('/');
    await page.locator(`a[href="/aktivitet/${app.draftId}"]`).click();
    await tab(page, 'activity.tabEdit').click({ timeout: LONG });
    const title = await typed(page);
    // Act
    await tab(page, 'activity.tabPlay').click();
    await tab(page, 'activity.tabEdit').click();
    const itself = await leave(page, () => page.locator('.breadcrumb [aria-current="page"]').click());
    const keptByTheseTwo = await title.inputValue();
    await menuLink(page).waitFor({ timeout: LONG });
    const byLink = await leave(page, () => menuLink(page).click());
    const byBack = await leave(page, back(page));
    const kept = await title.inputValue();
    // Assert
    expect([itself, keptByTheseTwo]).toEqual(['left', TEXT]);
    expect([byLink, byBack, kept]).toEqual(['asked', 'asked', TEXT]);
    expect(await leave(page, () => menuLink(page).click(), true)).toBe('asked');
    expect(pathOf(page)).toBe('/laeringsdesign/planlegg');
    await page.context().close();
  }, 240_000);

  it.each([
    ['the start page', '/', 'home.new'],
    ['the pattern catalogue', '/laeringsdesign', 'studio.blankActivity'],
  ])(
    '[UD-006] Back from a new activity asks when it was opened from %s',
    async (_what, from, link) => {
      // Arrange
      const page = await portalPage(from);
      await page.getByRole('link', { name: webText(link) }).click({ timeout: LONG });
      const editor = await frameAt(page, '/h5p/new');
      const form = editor.frameLocator('iframe.h5p-editor-iframe');
      await form.locator('#h5p-multichoice').press('Space', { timeout: LONG });
      const title = form.locator('.field-name-extraTitle input').first();
      await title.fill(TEXT, { timeout: LONG });
      // Act
      const asked = await leave(page, back(page));
      const kept = await title.inputValue();
      const then = await leave(page, back(page), true);
      // Assert
      expect([asked, kept, then]).toEqual(['asked', TEXT, 'asked']);
      expect(pathOf(page)).toBe(from);
      await page.context().close();
    },
    180_000,
  );

  it('[UD-006] Forward asks too, after the author has come back to the activity page', async () => {
    // Arrange: away by a link before the editor is opened, and back again
    const page = await portalPage(`/aktivitet/${app.draftId}`);
    await tab(page, 'activity.tabEdit').waitFor({ timeout: LONG });
    await menuLink(page).click({ timeout: LONG });
    await page.waitForURL('**/laeringsdesign/planlegg', { timeout: LONG });
    await page.goBack();
    await tab(page, 'activity.tabEdit').click({ timeout: LONG });
    const title = await typed(page);
    // Act
    const asked = await leave(page, forward(page));
    // Assert
    expect([asked, await title.inputValue()]).toEqual(['asked', TEXT]);
    await page.context().close();
  }, 180_000);
});
