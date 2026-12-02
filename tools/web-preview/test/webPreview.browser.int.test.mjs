/**
 * Browser test of the preview on the built web app (D-184), as a reviewer uses it: the chooser signs the teacher in,
 * the start page shows the welcome band and the activities, an activity's «Innsikt» tab shows numbers and a small
 * group as «< 5», and a student in Canvas sees the activity page with the note under the player and the placeholder
 * in H5P's place. Outside CI it is skipped when the web app is not built (`npm run build`); in CI it must run.
 *
 * Spec: NFR-008
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WEB_APP_DIR } from '../../../apps/server/src/web/nextWebApp.ts';
import { startPreview } from '../previewServer.mjs';
import { ACTIVITIES } from '../samples/activities.mjs';
import { loadPreviewWebApp } from '../webApp.mjs';

const built = existsSync(join(WEB_APP_DIR, '.next', 'BUILD_ID'));
if (!built && process.env.CI === 'true')
  throw new Error('CI must run the preview browser test: build the web app');
const describeBuilt = built ? describe : describe.skip;

/** The activity whose sample has Innsikt figures. */
const INSIGHT_ACTIVITY = ACTIVITIES.find((activity) => activity.mainLibrary.startsWith('H5P.QuestionSet'));

// WHY: a page in a fresh browser context compiles nothing but can take seconds on a slow runner (EVALUATOR-GUIDE §5.1).
describeBuilt('[NFR-008] the preview in a browser', { timeout: 60_000 }, () => {
  let preview;
  let web;
  let browser;

  beforeAll(async () => {
    web = await loadPreviewWebApp({ dev: false });
    preview = await startPreview({ port: 0, pages: web });
    browser = await chromium.launch();
  }, 120_000);
  afterAll(async () => {
    await browser?.close();
    await preview?.close();
    await web?.close();
  });

  /** A fresh page that has made the given choice on the chooser. */
  const chosen = async (persona) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto(`${preview.url}/__preview?as=${persona}&lang=nn`);
    return page;
  };

  it('[NFR-008] the teacher sees the welcome band and the sample activities', async () => {
    // Act
    const page = await chosen('author');
    await page.getByRole('heading', { level: 1, name: 'Velkomen tilbake' }).waitFor();
    // WHY: the list of activities arrives after the band, from its own request; wait for it, never count at once.
    const firstActivity = page.getByRole('link', { name: ACTIVITIES[0].title }).first();
    await firstActivity.waitFor();
    // Assert
    expect(await firstActivity.getAttribute('href')).toBe(`/aktivitet/${ACTIVITIES[0].id}`);
    await page.context().close();
  });

  it('[NFR-008] an activity’s «Innsikt» tab shows numbers and a small group as «< 5»', async () => {
    // Arrange
    const page = await chosen('author');
    await page.getByRole('heading', { level: 1, name: 'Velkomen tilbake' }).waitFor();
    // Act
    await page.goto(`${preview.url}/aktivitet/${INSIGHT_ACTIVITY.id}`);
    await page.getByRole('tab', { name: 'Innsikt' }).click();
    const started = page.getByRole('term').filter({ hasText: 'Starta' });
    await started.waitFor();
    // Assert
    // WHY: the tab's privacy note also writes «< 5»; only a table cell shows a hidden group (its name also holds the
    // reason for screen readers, so the cell is matched by its text).
    const hidden = page.getByRole('cell').filter({ hasText: '< 5' });
    await hidden.first().waitFor();
    expect(await hidden.count()).toBeGreaterThan(0);
    await page.context().close();
  });

  it('[NFR-008] a student in Canvas sees the note under the player and the placeholder in H5P’s place', async () => {
    // Act
    const page = await chosen('canvasStudent');
    await page.getByText('Til øving:').waitFor();
    const frame = page.frameLocator('iframe').first();
    // Assert
    await frame.getByText('H5P-spelaren er ikkje med i førehandsvisinga').waitFor();
    expect(page.url()).toContain('/app/play');
    await page.context().close();
  });
});
