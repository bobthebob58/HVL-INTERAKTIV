/**
 * Browser test of a pasted picture that is copied again in H5P's real editor: the author copies a picture in one
 * «Kolonne», pastes it into another, presses «Lagre», copies the pasted piece in the same open form, pastes it once
 * more and presses «Lagre» again. H5P then names the file through both activities; the save is stored all the same,
 * and both pieces have the picture.
 *
 * Spec: H5P-006, PROD-007
 */
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { describeWithBrowser } from '../support/browser.js';
import {
  copyPicture,
  pastePictureInNewRow,
  pressSave,
  removeFirstPicture,
  SLOW,
} from '../support/columnForm.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

/** The width of the picture in the example package, in pixels. */
const WIDTH = 960;

describeWithServices('a pasted picture that is copied again', () => {
  describeWithRealPackages('[H5P-006] in the real editor', () => {
    let tb: HttpTestbed;
    let author: TestActor;
    let base: string;
    let from: string;
    let to: string;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author', { locale: 'nn' });
      const column = join(REAL_PACKAGES_DIR, 'H5P.Column.h5p');
      [from, to] = [await tb.importPackage(author, column), await tb.importPackage(author, column)];
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    });

    describeWithBrowser('[H5P-006] in Chromium', (browser) => {
      it('[H5P-006] is saved, and both pieces have the picture', async () => {
        // Arrange: the picture comes from one activity and is stored in the other, whose own picture is removed
        const page = await browser().newPage();
        page.setDefaultTimeout(SLOW);
        await page.setExtraHTTPHeaders({ [author.header[0]]: author.header[1] });
        await page.goto(`${base}/h5p/edit/${from}`);
        await copyPicture(await builtEditor(page));
        await page.goto(`${base}/h5p/edit/${to}`);
        const form = await builtEditor(page);
        await pastePictureInNewRow(page, form);
        await removeFirstPicture(form);
        await pressSave(page);
        const sent = page.waitForRequest((r) => r.method() === 'PUT');
        // Act
        await copyPicture(form);
        await pastePictureInNewRow(page, form);
        await pressSave(page);
        // Assert: H5P sent the path this test is about, and both pieces name a file the activity has
        expect((await sent).postData()).toContain(`"../${to}/../${from}/images/`);
        const { params, files } = await tb.db.h5PContent.findUniqueOrThrow({
          where: { id: to },
          include: { files: { where: { removedAt: null } } },
        });
        const has = files.map(({ filename }) => filename);
        const named = [...JSON.stringify(params).matchAll(/"path":"([^"]+)"/g)].map(([, path]) => path);
        const pictures = named.filter((path) => path?.includes('images/'));
        expect(pictures).toHaveLength(2);
        expect(has).toEqual(expect.arrayContaining(pictures));
        await page.goto(`${base}/h5p/play/${to}`);
        const widths = () =>
          page
            .locator('.h5p-image img')
            .evaluateAll((all) => all.map((img) => (img as HTMLImageElement).naturalWidth));
        await expect.poll(widths, { timeout: SLOW }).toEqual([WIDTH, WIDTH]);
        await page.close();
      }, 600_000);
    });
  });
});
