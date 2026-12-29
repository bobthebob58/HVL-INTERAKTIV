/**
 * Browser test of a picture that is moved by copying in H5P's real editor: the author presses «Kopier» on the picture
 * of a «Kolonne», pastes it into a new row, removes the original and presses «Lagre» twice in the same open form. The
 * picture is still in the storage and in the player after the second save.
 *
 * Spec: H5P-006, PROD-003
 */
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { describeWithBrowser } from '../support/browser.js';
import {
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

/** The width of the picture in the example package, in pixels. */
const WIDTH = 960;

describeWithServices('a picture pasted in its own activity', () => {
  describeWithRealPackages('[H5P-006] in the real editor', () => {
    let tb: HttpTestbed;
    let author: TestActor;
    let base: string;
    let id: string;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author', { locale: 'nn' });
      id = await tb.importPackage(author, join(REAL_PACKAGES_DIR, 'H5P.Column.h5p'));
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    });

    describeWithBrowser('[H5P-006] in Chromium', (browser) => {
      it('[H5P-006] keeps the picture when the original is removed and «Lagre» is pressed twice', async () => {
        // Arrange
        const page = await browser().newPage();
        page.setDefaultTimeout(SLOW);
        await page.setExtraHTTPHeaders({ [author.header[0]]: author.header[1] });
        await page.goto(`${base}/h5p/edit/${id}`);
        const form = await builtEditor(page);
        await copyPicture(form);
        await pastePictureInNewRow(page, form);
        await removeFirstPicture(form);
        // Act
        await pressSave(page);
        await pressSave(page);
        // Assert
        const { params, files } = await tb.db.h5PContent.findUniqueOrThrow({
          where: { id },
          include: { files: true },
        });
        const pictures = files.map(({ filename }) => filename).filter((name) => name.startsWith('images/'));
        expect(pictures).toHaveLength(1);
        expect(JSON.stringify(params)).toContain(JSON.stringify(pictures[0]));
        expect(await pictureWidthInPlayer(page, `${base}/h5p/play/${id}`)).toBe(WIDTH);
        await page.close();
      }, 400_000);
    });
  });
});
