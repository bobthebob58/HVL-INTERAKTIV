/**
 * Browser test of a fresh upload that is copied from one open form into another in H5P's real editor: the author
 * chooses a new picture in one «Kolonne», copies it, presses «Lagre», pastes it into a second activity that is open in
 * another tab, and presses «Lagre» there. Both activities show the new picture to a learner.
 *
 * Spec: H5P-004, H5P-006
 */
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { describeWithBrowser } from '../support/browser.js';
import {
  chooseNewPicture,
  copyPicture,
  pastePictureInNewRow,
  pictureWidthInPlayer,
  pressSave,
  removeFirstPicture,
  SLOW,
} from '../support/columnForm.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';
import { PNG_1X1 } from '../support/uploadFixtures.js';

/** The width of the new picture, in pixels; the example's own is 960. */
const NEW_WIDTH = 1;

describeWithServices('a fresh upload pasted in another activity', () => {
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
      it('[H5P-006] both activities show it when the one it was uploaded in is saved first', async () => {
        // Arrange: both forms are open, in two tabs of one browser, which share H5P's clipboard
        const context = await browser().newContext({
          extraHTTPHeaders: { [author.header[0]]: author.header[1] },
        });
        context.setDefaultTimeout(SLOW);
        const opened = async (id: string | undefined): Promise<Page> => {
          const page = await context.newPage();
          await page.goto(`${base}/h5p/edit/${id}`);
          await builtEditor(page);
          return page;
        };
        const [one, other] = [await opened(ids[0]), await opened(ids[1])];
        const [form, otherForm] = [await builtEditor(one), await builtEditor(other)];
        await one.bringToFront();
        await chooseNewPicture(one, form);
        // Act
        await copyPicture(form);
        await pressSave(one);
        await other.bringToFront();
        await pastePictureInNewRow(other, otherForm);
        await removeFirstPicture(otherForm);
        await pressSave(other);
        // Assert: the new file is stored in both, and shown
        const pictures = await tb.db.h5PContentFile.findMany({
          where: { contentId: { in: ids }, filename: { startsWith: 'images/' }, removedAt: null },
          select: { contentId: true, size: true },
          orderBy: { contentId: 'asc' },
        });
        expect(pictures).toEqual(ids.toSorted().map((contentId) => ({ contentId, size: PNG_1X1.length })));
        for (const [at, page] of [one, other].entries()) {
          await page.bringToFront();
          expect(await pictureWidthInPlayer(page, `${base}/h5p/play/${ids[at]}`)).toBe(NEW_WIDTH);
        }
        await context.close();
      }, 600_000);
    });
  });
});
