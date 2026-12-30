/**
 * Browser test of a piece that waits in H5P's clipboard for longer than its upload is kept, in H5P's real editor: the
 * author chooses a new picture in one «Kolonne», copies the piece, and pastes it into another activity after the upload
 * has been deleted. The save there is stored, and the page says which piece is without its file.
 *
 * Spec: H5P-004, H5P-006, UD-013
 */
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { describeWithBrowser } from '../support/browser.js';
import { chooseNewPicture, copyPicture, pastePictureInNewRow, SLOW } from '../support/columnForm.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

describeWithServices('a copied piece whose upload is over', () => {
  describeWithRealPackages('[H5P-006] in the real editor', () => {
    let tb: HttpTestbed;
    let author: TestActor;
    let base: string;
    let ids: string[];
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author', { locale: 'nn' });
      const column = join(REAL_PACKAGES_DIR, 'H5P.Column.h5p');
      ids = [await tb.importPackage(author, column), await tb.importPackage(author, column)];
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    });

    describeWithBrowser('[H5P-006] in Chromium', (browser) => {
      it('[H5P-006] [UD-013] is named after the save of the activity it was pasted into', async () => {
        // Arrange: the clipboard is the browser's own storage, so it outlives the page the piece was copied on
        const [name, value] = author.header;
        const context = await browser().newContext({ extraHTTPHeaders: { [name]: value } });
        context.setDefaultTimeout(SLOW);
        const page: Page = await context.newPage();
        await page.goto(`${base}/h5p/edit/${ids[0]}`);
        const form = await builtEditor(page);
        await chooseNewPicture(page, form);
        await copyPicture(form);
        const { temporaryStorage } = tb.runtime.editor;
        const uploads = (await temporaryStorage.listFiles()).filter(
          ({ ownedByUserId }) => ownedByUserId === author.actor.accountId,
        );
        expect(uploads).toHaveLength(1);
        for (const { filename } of uploads)
          await temporaryStorage.deleteFile(filename, author.actor.accountId);
        // Act
        await page.goto(`${base}/h5p/edit/${ids[1]}`);
        await pastePictureInNewRow(page, await builtEditor(page));
        await page.locator('#hvl-editor-save:enabled').press('Enter');
        const told = `${t('page.editor.saved', {}, 'nn')} ${t('page.lostFiles.saved', { count: 1 }, 'nn')}`;
        await expect.poll(() => page.textContent('#hvl-editor-status'), { timeout: SLOW }).toBe(told);
        // Assert: the pasted row is the last one, and the activity's own picture is not named
        const { params } = await tb.db.h5PContent.findUniqueOrThrow({ where: { id: ids[1] ?? '' } });
        const rows = (params as { content: unknown[] }).content.length;
        expect(await page.locator('#hvl-editor-lost li p').allTextContents()).toEqual([
          expect.stringMatching(new RegExp(`^⚠ Manglar: Biletfil i Bilete.* \\(del ${rows}\\)$`)),
        ]);
        await context.close();
      }, 400_000);
    });
  });
});
