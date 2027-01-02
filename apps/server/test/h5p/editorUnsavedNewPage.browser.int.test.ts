/**
 * Browser test of the saves after which the page around the editor opens another page (D-248): the first save of a new
 * activity and «Lagre som ny versjon» (Save as a new version) open it without a question, while what was typed after the
 * save was sent makes the browser ask. In a new activity the first click shows no error in the fields that are
 * still empty. The page around is a stand-in that goes where the web app's page goes.
 *
 * Spec: UD-006, PROD-013, H5P-002
 */
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { saveChoiceMessages } from '../../src/learningDesign/safeEditing/saveChoiceMessages.js';
import { describeWithBrowser } from '../support/browser.js';
import { SLOW } from '../support/columnForm.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { leave } from '../support/leavingPage.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

/** A page around the editor that opens the stored activity, as the web app's two pages do. */
const around = (editor: string) => `<!doctype html><script>addEventListener('message', (e) => {
  if (['hvli:content-saved', 'hvli:content-copied'].includes(e.data?.type)) location.assign('/opened');
})</script><iframe src="${editor}" width="1200" height="900"></iframe>`;

describeWithServices('[UD-006] a save that opens another page', () => {
  describeWithRealPackages('[UD-006] from the editor of a Multiple Choice', () => {
    let tb: HttpTestbed;
    let author: TestActor;
    let base: string;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author', { locale: 'nn' });
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    }, 120_000);

    describeWithBrowser('[UD-006] in Chromium', (browser) => {
      /** The editor at `path` in the page around it. */
      const framed = async (path: string) => {
        const [name, value] = author.header;
        const context = await browser().newContext({ extraHTTPHeaders: { [name]: value } });
        context.setDefaultTimeout(SLOW);
        const page = await context.newPage();
        const html = (body: string) => ({ contentType: 'text/html', body });
        await page.route(`${base}/around`, (route) => route.fulfill(html(around(path))));
        await page.route(`${base}/opened`, (route) => route.fulfill(html('<!doctype html>')));
        await page.goto(`${base}/around`);
        const editor = page.frameLocator('iframe');
        const form = editor.frameLocator('iframe.h5p-editor-iframe');
        const save = () => editor.locator('#hvl-editor-save:enabled').press('Enter');
        return { page, editor, form, save, title: form.locator('.field-name-extraTitle input').first() };
      };
      /** Holds the answers to requests for `address` back until the returned function is called. */
      const hold = async (page: Page, address: RegExp) => {
        let letThrough = (): void => undefined;
        const held = new Promise<void>((resolve) => (letThrough = resolve));
        await page.route(address, (route) => held.then(() => route.continue()));
        return () => letThrough();
      };

      it.each([
        ['is silent at the first save of a new activity', false],
        ['asks when something was typed while the first save ran', true],
      ])(
        '[UD-006] %s',
        async (_what, typesMeanwhile) => {
          // Arrange
          const { page, editor, form, save, title } = await framed('/h5p/new');
          await form.locator('#h5p-multichoice').press('Space');
          await title.click();
          const errorsAfterClick = await form.locator('.h5p-errors > *').count();
          await title.fill('Ny aktivitet');
          const letThrough = await hold(page, /\/h5p\/content$/);
          // Act
          const outcome = await leave(page, async () => {
            await save();
            await editor.getByText(t('page.editor.saving')).waitFor();
            if (typesMeanwhile) await title.fill('Ny aktivitet, endra');
            letThrough();
          });
          // Assert
          expect(outcome).toBe(typesMeanwhile ? 'asked' : 'left');
          expect(errorsAfterClick).toBe(0);
          await page.context().close();
        },
        400_000,
      );

      it('[PROD-013] opens the new version without a question after «Lagre som ny versjon»', async () => {
        // Arrange: the server answers as it does when the save would reset a learner's progress, and stores the copy
        const contentId = await tb.importPackage(author, join(REAL_PACKAGES_DIR, 'H5P.MultiChoice.h5p'));
        const { page, editor, save, title } = await framed(`/h5p/edit/${contentId}`);
        await page.route(/\/h5p\/content\/[^/]+$/, (route) =>
          route.fulfill({ status: 409, json: { errorCode: 'hvl:learner-state-reset-needed', message: 'x' } }),
        );
        await page.route(/\/h5p\/content\/[^/]+\/copy$/, (route) =>
          route.fulfill({ json: { contentId: '0f9e8d7c-6b5a-4c3d-8e2f-1a0b9c8d7e6f' } }),
        );
        await title.fill('Ny versjon');
        const copy = editor.getByRole('button', { name: saveChoiceMessages('nn', false).saveAsCopy ?? '' });
        // Act
        await save();
        await copy.waitFor();
        const whileAsked = await leave(page, () => page.evaluate(() => location.reload()));
        const opening = await leave(page, () => copy.click());
        // Assert
        expect([whileAsked, opening]).toEqual(['asked', 'left']);
        expect(new URL(page.url()).pathname).toBe('/opened');
        await page.context().close();
      }, 400_000);
    });
  });
});
