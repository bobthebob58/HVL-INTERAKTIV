/**
 * End-to-end test of «Har du problem med HVL Interaktiv?» (PROD-015, D-156) on the whole server with the built web
 * app: from a portal page, the footer link names the page and its language; the form is answered with the keyboard
 * from the first option on; the e-mail names exactly the set address, the subject and the text shown, and the copy
 * button copies that text. From an English Canvas launch the link opens a new tab without the launch and in English,
 * and the report says the page was the Canvas page.
 *
 * Spec: PROD-015, UD-013, UD-007
 */
import type { Browser, BrowserContext, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { openLaunch, openWebPage } from '../a11y/support/pages.js';
import { openRealWebApp, type RealWebApp } from '../test/support/realWebApp.js';
import { describeWithRealWebApp } from '../test/support/realWebAppPrerequisites.js';
import { launchCookieTestChromium } from '../test/support/thirdPartyCookies.js';

/** The `mailto:` link's address and decoded parameters. */
const mailOf = (href: string) => {
  const [address, query = ''] = href.slice('mailto:'.length).split('?');
  return { address, params: Object.fromEntries(new URLSearchParams(query)) };
};

/**
 * Waits until React runs the report page: «Lag e-posten» loses its `aria-disabled` only then.
 * WHY: before that the button does nothing (D-156); `window.next` is set before hydration, so it is no sign.
 */
async function reportPageReady(page: Page): Promise<void> {
  await page.locator('main button.button-primary:not([aria-disabled])').waitFor({ timeout: 30_000 });
}

/** Answers the first two questions with the keyboard only, tabs past the other two and asks for the e-mail. */
async function answerByKeyboard(page: Page, task: string): Promise<void> {
  // WHY: the focus starts on the option to choose; from there on, only keys.
  await page.getByRole('radio', { name: task }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Knappen «Sjekk» gjer ingenting.');
  await page.keyboard.press('Tab'); // «Kva venta du skulle skje?», left empty
  await page.keyboard.press('Tab'); // «Skjer det kvar gong?», left unanswered
  await page.keyboard.press('Tab'); // «Lag e-posten»
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { level: 2, name: /Dette blir sendt|This is what will be sent/ }).waitFor();
}

describeWithRealWebApp('[PROD-015] the problem report, in Chromium', () => {
  let browser: Browser;
  let app: RealWebApp;
  let address: string;
  beforeAll(async () => {
    browser = await launchCookieTestChromium();
    app = await openRealWebApp(browser);
    address = app.tb.env.SUPPORT_EMAIL ?? '';
  }, 240_000);
  afterAll(async () => {
    await app?.close();
    await browser?.close();
  });

  it('[PROD-015] from a portal page: the link names the page, and the e-mail and the copy carry the text shown', async () => {
    // Arrange
    expect(address).toMatch(/@/);
    const context: BrowserContext = await browser.newContext();
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: app.base });
    const page = await openWebPage(context, app.base, '/personvern?lang=nb');
    const link = page
      .getByRole('contentinfo')
      .getByRole('link', { name: 'Har du problemer med HVL Interaktiv?' });
    // Act
    expect(await link.getAttribute('href')).toBe('/hjelp/problem?lang=nb&fra=%2Fpersonvern');
    await link.click();
    await reportPageReady(page);
    expect(await page.getByRole('heading', { level: 1 }).textContent()).toBe(
      'Har du problemer med HVL Interaktiv?',
    );
    await answerByKeyboard(page, 'Spille en aktivitet');
    // Assert: focus on the preview's heading, and the e-mail is exactly the text shown
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe('Dette blir sendt');
    const text = (await page.locator('section pre').textContent()) ?? '';
    expect(text).toContain('Side: /personvern');
    expect(text).toContain('Canvas-side: nei');
    const mail = mailOf((await page.getByRole('link', { name: 'Åpne e-post' }).getAttribute('href')) ?? '');
    expect(mail).toEqual({
      address,
      params: { subject: 'HVL Interaktiv: problem', body: text.replace(/\n/g, '\r\n') },
    });
    // Act: the copy button
    await page.getByRole('button', { name: 'Kopier teksten' }).click();
    // Assert
    await expect.poll(() => page.getByRole('status').textContent(), { timeout: 10_000 }).toContain('✓');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
    await context.close();
  });

  it('[UD-007] from an English Canvas launch: a new tab in English without the launch, naming the Canvas page', async () => {
    // Arrange: English, which is not the default, so a lost language would show
    const context = await browser.newContext();
    const page = await openLaunch(context, app, app.ids.get('H5P.MultiChoice') ?? '', { locale: 'en' });
    const link = page
      .getByRole('contentinfo')
      .getByRole('link', { name: /Having trouble with HVL Interaktiv\?/ });
    // Act
    expect(await link.getAttribute('target')).toBe('_blank');
    const [tab] = await Promise.all([context.waitForEvent('page'), link.click()]);
    await reportPageReady(tab);
    expect(await tab.getByRole('heading', { level: 1 }).textContent()).toBe(
      'Having trouble with HVL Interaktiv?',
    );
    await answerByKeyboard(tab, 'Play an activity');
    // Assert: the tab has neither the ltik nor the launch, and the report names the Canvas page
    expect(tab.url()).toBe(`${app.base}/hjelp/problem?lang=en&fra=%2Fapp%2Fplay`);
    const text = (await tab.locator('section pre').textContent()) ?? '';
    expect(text).toContain('Page: /app/play');
    expect(text).toContain('Canvas page: yes');
    expect(text).not.toMatch(/ltik/i);
    await context.close();
  });

  it('[PROD-015] the help page ends «Meir hjelp» with the way to the report', async () => {
    // Arrange
    const context = await browser.newContext();
    // Act
    const page = await openWebPage(context, app.base, '/hjelp?lang=nn');
    // Assert
    const links = page.getByRole('main').getByRole('link', { name: 'Har du problem med HVL Interaktiv?' });
    expect(await links.getAttribute('href')).toBe('/hjelp/problem?lang=nn&fra=%2Fhjelp');
    await context.close();
  });
});
